//! Rigid transforms for 3D placement (PHASE3-DESIGN §8).
//!
//! A [`Pose`] maps a point `p` to `r·p + t` (mm). `a.then(b)` is `a ∘ b`: b first,
//! then a, so a chain reads left to right from the root, as in the design note:
//! `pose(child) = pose(parent) ∘ C_a ∘ M(gap, s) ∘ C_b⁻¹`.
//!
//! Frames are right-handed. KiCad's footprint library frame (X right, Y down,
//! Z up) is not, so library points and vectors go through [`library`] first.

use crate::connector::{Datum, Placement};

pub type Vec3 = [f64; 3];
pub type Mat3 = [[f64; 3]; 3];

/// A rigid transform: rotation `r` (row-major, proper) and translation `t`, mm.
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct Pose {
    pub r: Mat3,
    pub t: Vec3,
}

/// The largest |key · normal| of unit vectors the catalog accepts (`connector_datum.py`).
pub const DATUM_SKEW: f64 = 0.01;

const IDENTITY: Mat3 = [[1.0, 0.0, 0.0], [0.0, 1.0, 0.0], [0.0, 0.0, 1.0]];

fn mul(a: &Mat3, b: &Mat3) -> Mat3 {
    let mut out = [[0.0; 3]; 3];
    for (i, row) in out.iter_mut().enumerate() {
        for (j, cell) in row.iter_mut().enumerate() {
            *cell = (0..3).map(|k| a[i][k] * b[k][j]).sum();
        }
    }
    out
}

fn apply(a: &Mat3, v: Vec3) -> Vec3 {
    [0, 1, 2].map(|i| a[i][0] * v[0] + a[i][1] * v[1] + a[i][2] * v[2])
}

fn transpose(a: &Mat3) -> Mat3 {
    [0, 1, 2].map(|i| [a[0][i], a[1][i], a[2][i]])
}

pub(crate) fn add(a: Vec3, b: Vec3) -> Vec3 {
    [a[0] + b[0], a[1] + b[1], a[2] + b[2]]
}

pub(crate) fn sub(a: Vec3, b: Vec3) -> Vec3 {
    [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
}

pub(crate) fn dot(a: Vec3, b: Vec3) -> f64 {
    a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
}

pub fn cross(a: Vec3, b: Vec3) -> Vec3 {
    [
        a[1] * b[2] - a[2] * b[1],
        a[2] * b[0] - a[0] * b[2],
        a[0] * b[1] - a[1] * b[0],
    ]
}

pub(crate) fn norm(v: Vec3) -> f64 {
    dot(v, v).sqrt()
}

pub(crate) fn dist(a: Vec3, b: Vec3) -> f64 {
    norm(sub(a, b))
}

fn unit(v: Vec3) -> Option<Vec3> {
    let n = norm(v);
    (n > 1e-9).then(|| v.map(|c| c / n))
}

/// Rotation about X by `deg` degrees.
pub fn rx(deg: f64) -> Mat3 {
    let (s, c) = deg.to_radians().sin_cos();
    [[1.0, 0.0, 0.0], [0.0, c, -s], [0.0, s, c]]
}

/// Rotation about Y by `deg` degrees.
pub fn ry(deg: f64) -> Mat3 {
    let (s, c) = deg.to_radians().sin_cos();
    [[c, 0.0, s], [0.0, 1.0, 0.0], [-s, 0.0, c]]
}

/// Rotation about Z by `deg` degrees.
pub fn rz(deg: f64) -> Mat3 {
    let (s, c) = deg.to_radians().sin_cos();
    [[c, -s, 0.0], [s, c, 0.0], [0.0, 0.0, 1.0]]
}

impl Pose {
    pub const IDENTITY: Pose = Pose {
        r: IDENTITY,
        t: [0.0; 3],
    };

    /// `self ∘ other`: `other` first.
    pub fn then(&self, other: &Pose) -> Pose {
        Pose {
            r: mul(&self.r, &other.r),
            t: add(apply(&self.r, other.t), self.t),
        }
    }

    pub fn inverse(&self) -> Pose {
        let r = transpose(&self.r);
        let t = apply(&r, self.t).map(|c| -c);
        Pose { r, t }
    }

    pub fn point(&self, p: Vec3) -> Vec3 {
        add(apply(&self.r, p), self.t)
    }

    pub fn vector(&self, v: Vec3) -> Vec3 {
        apply(&self.r, v)
    }

    /// A free pose: `R = Rz(rz)·Ry(ry)·Rx(rx)` (fixed axes X, then Y, then Z), degrees.
    pub fn from_euler(t: Vec3, [ax, ay, az]: Vec3) -> Pose {
        Pose {
            r: mul(&rz(az), &mul(&ry(ay), &rx(ax))),
            t,
        }
    }

    /// The angles [`Pose::from_euler`] takes, degrees; ry in [−90, 90].
    pub fn euler(&self) -> Vec3 {
        let r = &self.r;
        let ay = (-r[2][0]).clamp(-1.0, 1.0).asin();
        let (ax, az) = if ay.cos().abs() > 1e-9 {
            (r[2][1].atan2(r[2][2]), r[1][0].atan2(r[0][0]))
        } else {
            // Gimbal lock: fold X into Z.
            (0.0, (-r[0][1]).atan2(r[1][1]))
        };
        [ax, ay, az].map(|a| clean(a.to_degrees()))
    }

    /// Column-major 4×4, as WebGPU and three.js take it.
    pub fn matrix(&self) -> [f64; 16] {
        let r = &self.r;
        let t = self.t;
        [
            r[0][0], r[1][0], r[2][0], 0.0, //
            r[0][1], r[1][1], r[2][1], 0.0, //
            r[0][2], r[1][2], r[2][2], 0.0, //
            t[0], t[1], t[2], 1.0,
        ]
        .map(clean)
    }

    /// How far `other` is from `self`: translation mm and rotation degrees.
    pub fn residual(&self, other: &Pose) -> (f64, f64) {
        let d = self.inverse().then(other);
        let trace = d.r[0][0] + d.r[1][1] + d.r[2][2];
        let angle = ((trace - 1.0) / 2.0).clamp(-1.0, 1.0).acos().to_degrees();
        (norm(d.t), angle)
    }
}

/// −0 and float dust as 0, so outputs and goldens are stable.
fn clean(v: f64) -> f64 {
    if v.abs() < 1e-9 {
        0.0
    } else {
        (v * 1e9).round() / 1e9
    }
}

/// A library-frame point or vector (KiCad: Y down) in the right-handed frame: Y negated.
pub fn library(v: Vec3) -> Vec3 {
    [v[0], -v[1], v[2]]
}

/// The datum's frame in its connector's (right-handed) library frame: x = key, z = normal,
/// origin at the datum origin. None when a direction is zero or the key is further
/// from ⟂ the normal than the catalog accepts ([`DATUM_SKEW`]); within it, the key is squared up.
///
/// For a datum written in KiCad's left-handed library frame (catalog parts, devices).
pub fn datum_frame(datum: &Datum) -> Option<Pose> {
    frame(
        library(datum.origin),
        library(datum.normal),
        library(datum.key),
    )
}

/// The frame of a datum already written in a right-handed body frame: a package
/// port's datum as its release froze it ([`body_datum`]). Not mirrored.
pub fn body_frame(datum: &Datum) -> Option<Pose> {
    frame(datum.origin, datum.normal, datum.key)
}

/// A connector frame as a datum in the same (right-handed) frame: origin, normal = z, key = x.
/// [`body_frame`] reads it back.
pub fn body_datum(frame: &Pose) -> Datum {
    let col = |j: usize| [0, 1, 2].map(|i| clean(frame.r[i][j]));
    Datum {
        origin: frame.t.map(clean),
        normal: col(2),
        key: col(0),
    }
}

fn frame(origin: Vec3, normal: Vec3, key: Vec3) -> Option<Pose> {
    let z = unit(normal)?;
    let k = unit(key)?;
    let dot = k[0] * z[0] + k[1] * z[1] + k[2] * z[2];
    if dot.abs() > DATUM_SKEW {
        return None;
    }
    // The key's part along the normal, within the catalog's tolerance, is dropped.
    let x = unit([k[0] - dot * z[0], k[1] - dot * z[1], k[2] - dot * z[2]])?;
    let y = cross(z, x);
    Some(Pose {
        r: [[x[0], y[0], z[0]], [x[1], y[1], z[1]], [x[2], y[2], z[2]]],
        t: origin,
    })
}

/// A footprint's library frame in its board body frame (Y up, z = 0 on the top
/// surface). A back-side footprint needs the board thickness.
pub fn footprint(placement: &Placement, thickness: Option<f64>) -> Option<Pose> {
    let [x, y] = placement.position;
    if placement.bottom {
        Some(Pose {
            r: mul(&rz(placement.rotation_deg), &rx(180.0)),
            t: [x, y, -thickness?],
        })
    } else {
        Some(Pose {
            r: rz(placement.rotation_deg),
            t: [x, y, 0.0],
        })
    }
}

/// Where a mated partner's datum frame sits in this datum frame: `gap` along the
/// normal, facing back, key turned by `s` (+1 aligned, −1 opposite).
pub fn mate(gap: f64, s: f64) -> Pose {
    Pose {
        r: [[s, 0.0, 0.0], [0.0, -s, 0.0], [0.0, 0.0, -1.0]],
        t: [0.0, 0.0, gap],
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn close(a: Vec3, b: Vec3) {
        for i in 0..3 {
            assert!((a[i] - b[i]).abs() < 1e-9, "{a:?} != {b:?}");
        }
    }

    fn datum(origin: Vec3, normal: Vec3, key: Vec3) -> Datum {
        Datum {
            origin,
            normal,
            key,
        }
    }

    #[test]
    fn inverse_and_composition_round_trip() {
        let p = Pose::from_euler([1.0, 2.0, 3.0], [10.0, 20.0, 30.0]);
        let back = p.then(&p.inverse());
        assert!(Pose::IDENTITY.residual(&back).0 < 1e-9);
        close(p.inverse().point(p.point([4.0, 5.0, 6.0])), [4.0, 5.0, 6.0]);
    }

    #[test]
    fn euler_angles_round_trip() {
        for angles in [
            [10.0, 20.0, 30.0],
            [-45.0, 0.0, 90.0],
            [0.0, 0.0, -170.0],
            [90.0, -30.0, 0.0],
        ] {
            let p = Pose::from_euler([0.0; 3], angles);
            close(p.euler(), angles);
        }
    }

    #[test]
    fn the_library_frame_is_mirrored_in_y() {
        // An M22 datum: origin −29 3 0, normal +Z, key +X (gate checklist).
        let d = datum_frame(&datum([-29.0, 3.0, 0.0], [0.0, 0.0, 1.0], [1.0, 0.0, 0.0])).unwrap();
        close(d.t, [-29.0, -3.0, 0.0]);
        close(d.vector([0.0, 0.0, 1.0]), [0.0, 0.0, 1.0]);
        close(d.vector([1.0, 0.0, 0.0]), [1.0, 0.0, 0.0]);
        // A key along library +Y points to −Y once right-handed.
        let k = datum_frame(&datum([0.0; 3], [0.0, 0.0, 1.0], [0.0, 1.0, 0.0])).unwrap();
        close(k.vector([1.0, 0.0, 0.0]), [0.0, -1.0, 0.0]);
    }

    #[test]
    fn a_body_datum_reads_back_without_a_second_mirror() {
        let placed = Pose::from_euler([10.0, -20.0, 3.0], [0.0, 0.0, 90.0]);
        let c = placed
            .then(&datum_frame(&datum([1.0, 2.0, 0.0], [0.0, 0.0, 1.0], [0.0, 1.0, 0.0])).unwrap());
        let frozen = body_datum(&c);
        assert!(c.residual(&body_frame(&frozen).unwrap()).0 < 1e-9);
        // The library datum read as if it were a body datum is the mirror image.
        let wrong = datum_frame(&frozen).unwrap();
        assert!(c.residual(&wrong).0 > 1.0);
    }

    #[test]
    fn a_key_not_perpendicular_to_the_normal_has_no_frame() {
        assert!(datum_frame(&datum([0.0; 3], [0.0, 0.0, 1.0], [0.0, 1.0, 1.0])).is_none());
        assert!(datum_frame(&datum([0.0; 3], [0.0, 0.0, 0.0], [1.0, 0.0, 0.0])).is_none());
    }

    #[test]
    fn a_back_side_footprint_faces_down_from_the_bottom_surface() {
        let placed = Placement {
            position: [10.0, 20.0],
            rotation_deg: 90.0,
            bottom: true,
        };
        assert!(footprint(&placed, None).is_none());
        let f = footprint(&placed, Some(1.6)).unwrap();
        close(f.point([0.0; 3]), [10.0, 20.0, -1.6]);
        close(f.vector([0.0, 0.0, 1.0]), [0.0, 0.0, -1.0]);
    }

    #[test]
    fn back_side_pads_match_the_board_projection() {
        // board::footprint_frame inverts v1's board coordinates; placing the library pad
        // back must land on the board pad, top and bottom, any rotation.
        for (bottom, rot) in [(false, 0.0), (false, 30.0), (true, 0.0), (true, 135.0)] {
            let anchor = [12.0, -7.0];
            let pad = [14.5, -3.25];
            let side = if bottom { "bottom" } else { "top" };
            let [lx, ly] = crate::board::footprint_frame(pad, anchor, rot, side);
            let placed = Placement {
                position: anchor,
                rotation_deg: rot,
                bottom,
            };
            let body = footprint(&placed, Some(1.6))
                .unwrap()
                .point(library([lx, ly, 0.0]));
            assert!(
                (body[0] - pad[0]).abs() < 1e-3 && (body[1] - pad[1]).abs() < 1e-3,
                "{side} {rot}: {body:?}"
            );
        }
    }

    #[test]
    fn mating_puts_the_partner_gap_along_the_normal_facing_back() {
        for s in [1.0, -1.0] {
            let m = mate(5.0, s);
            close(m.point([0.0; 3]), [0.0, 0.0, 5.0]);
            close(m.vector([0.0, 0.0, 1.0]), [0.0, 0.0, -1.0]);
            close(m.vector([1.0, 0.0, 0.0]), [s, 0.0, 0.0]);
            let det = m.r[0][0] * m.r[1][1] * m.r[2][2];
            assert!((det - 1.0).abs() < 1e-12);
        }
    }

    #[test]
    fn two_top_side_connectors_stack_the_child_upside_down_above_the_parent() {
        // Parent connector at the origin facing +Z; child connector facing +Z in its own body.
        let c = datum_frame(&datum([0.0; 3], [0.0, 0.0, 1.0], [1.0, 0.0, 0.0])).unwrap();
        let child = c.then(&mate(5.0, 1.0)).then(&c.inverse());
        close(child.point([0.0; 3]), [0.0, 0.0, 5.0]);
        close(child.vector([0.0, 0.0, 1.0]), [0.0, 0.0, -1.0]);
        // A bottom-side child connector keeps the child upright.
        let under = footprint(
            &Placement {
                position: [0.0, 0.0],
                rotation_deg: 0.0,
                bottom: true,
            },
            Some(1.6),
        )
        .unwrap()
        .then(&c);
        let upright = c.then(&mate(5.0, 1.0)).then(&under.inverse());
        close(upright.vector([0.0, 0.0, 1.0]), [0.0, 0.0, 1.0]);
        close(upright.point([0.0, 0.0, -1.6]), [0.0, 0.0, 5.0]);
    }

    #[test]
    fn the_matrix_is_column_major() {
        let p = Pose {
            r: rz(90.0),
            t: [1.0, 2.0, 3.0],
        };
        let m = p.matrix();
        assert_eq!(&m[12..15], &[1.0, 2.0, 3.0]);
        assert_eq!([m[0], m[1]], [0.0, 1.0]);
    }
}
