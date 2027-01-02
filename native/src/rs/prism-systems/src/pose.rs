//! Rigid poses: where a body sits, in millimetres.
//!
//! A body's own frame is right-handed: X right, Y up the board, Z out of its top
//! copper, with the board's origin at KiCad's page origin and z = 0 halfway through it.
//! `a.then(b)` is `a ∘ b`: b first.

use serde::{Deserialize, Serialize};

pub type Vec3 = [f64; 3];

/// A translation and a unit quaternion `x, y, z, w`.
#[derive(Clone, Copy, Debug, Deserialize, Serialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct Pose {
    pub translation_mm: Vec3,
    pub rotation: [f64; 4],
}

impl Pose {
    pub const IDENTITY: Pose = Pose {
        translation_mm: [0.0; 3],
        rotation: [0.0, 0.0, 0.0, 1.0],
    };

    /// Turned by `radians` about Z, after turning over about Y when `flipped`.
    pub fn planar(translation_mm: Vec3, radians: f64, flipped: bool) -> Pose {
        let (s, c) = (radians / 2.0).sin_cos();
        // Rz · Ry(180°): (0,0,s,c) · (0,1,0,0).
        let rotation = if flipped {
            [-s, c, 0.0, 0.0]
        } else {
            [0.0, 0.0, s, c]
        };
        Pose {
            translation_mm,
            rotation,
        }
    }

    pub fn vector(&self, v: Vec3) -> Vec3 {
        let [x, y, z, w] = self.rotation;
        let t = cross([x, y, z], v).map(|c| 2.0 * c);
        let u = cross([x, y, z], t);
        [0, 1, 2].map(|i| v[i] + w * t[i] + u[i])
    }

    pub fn point(&self, p: Vec3) -> Vec3 {
        let v = self.vector(p);
        [0, 1, 2].map(|i| v[i] + self.translation_mm[i])
    }

    /// `self ∘ other`: `other` first.
    pub fn then(&self, other: &Pose) -> Pose {
        let ([ax, ay, az, aw], [bx, by, bz, bw]) = (self.rotation, other.rotation);
        Pose {
            translation_mm: self.point(other.translation_mm),
            rotation: [
                aw * bx + ax * bw + ay * bz - az * by,
                aw * by - ax * bz + ay * bw + az * bx,
                aw * bz + ax * by - ay * bx + az * bw,
                aw * bw - ax * bx - ay * by - az * bz,
            ],
        }
    }

    pub fn inverse(&self) -> Pose {
        let [x, y, z, w] = self.rotation;
        let turn = Pose {
            translation_mm: [0.0; 3],
            rotation: [-x, -y, -z, w],
        };
        Pose {
            translation_mm: turn.vector(self.translation_mm).map(|c| -c),
            ..turn
        }
    }

    /// Unit length, w ≥ 0 and without float dust, so that equal poses are stored equal.
    /// None when it is not finite, has no direction or is farther than `limit` mm.
    pub fn canonical(&self, limit: f64) -> Option<Pose> {
        let n = self.rotation.iter().map(|c| c * c).sum::<f64>().sqrt();
        let near = |v: &f64| v.is_finite() && v.abs() <= limit;
        if !n.is_finite() || n < 1e-6 || !self.translation_mm.iter().all(near) {
            return None;
        }
        let round = |v: f64, to: f64| {
            let r = (v * to).round() / to;
            if r == 0.0 { 0.0 } else { r }
        };
        let q = self.rotation.map(|c| round(c / n, 1e9));
        let lead = [q[3], q[2], q[1], q[0]].into_iter().find(|c| *c != 0.0);
        let sign = if lead.is_some_and(|c| c < 0.0) {
            -1.0
        } else {
            1.0
        };
        let translation_mm = self.translation_mm.map(|v| round(v, 1e6));
        if !translation_mm.iter().all(|v| v.is_finite()) {
            return None;
        }
        Some(Pose {
            translation_mm,
            rotation: q.map(|c| if c == 0.0 { 0.0 } else { c * sign }),
        })
    }
}

pub(crate) fn cross(a: Vec3, b: Vec3) -> Vec3 {
    [
        a[1] * b[2] - a[2] * b[1],
        a[2] * b[0] - a[0] * b[2],
        a[0] * b[1] - a[1] * b[0],
    ]
}

#[cfg(test)]
mod tests {
    use super::*;

    fn close(a: Vec3, b: Vec3) {
        assert!((0..3).all(|i| (a[i] - b[i]).abs() < 1e-9), "{a:?} != {b:?}");
    }

    #[test]
    fn a_flip_turns_the_board_over_before_it_is_turned() {
        let p = Pose::planar([10.0, 0.0, 5.0], std::f64::consts::FRAC_PI_2, true);
        close(p.vector([0.0, 0.0, 1.0]), [0.0, 0.0, -1.0]);
        close(p.point([1.0, 0.0, 0.0]), [10.0, -1.0, 5.0]);
        close(p.point([0.0, 1.0, 0.0]), [9.0, 0.0, 5.0]);
    }

    #[test]
    fn an_inverse_undoes_a_pose() {
        let p = Pose::planar([1.0, 2.0, 3.0], 0.7, true).then(&Pose::planar(
            [4.0, 0.0, 1.0],
            -0.2,
            false,
        ));
        close(p.then(&p.inverse()).point([7.0, 8.0, 9.0]), [7.0, 8.0, 9.0]);
    }

    #[test]
    fn the_same_turn_is_stored_the_same_way() {
        let p = Pose {
            translation_mm: [0.1 + 0.2, -0.0, 0.0],
            rotation: [0.0, 0.0, -2.0, -2.0],
        };
        let q = p.canonical(1e5).unwrap();
        assert_eq!(q.translation_mm, [0.3, 0.0, 0.0]);
        assert!(q.rotation[3] > 0.0);
        assert_eq!(q.canonical(1e5), Some(q));
        assert!(p.canonical(0.1).is_none());
        // Too far to round.
        let far = Pose {
            translation_mm: [1e308, 0.0, 0.0],
            ..p
        };
        assert!(far.canonical(f64::MAX).is_none());
    }
}
