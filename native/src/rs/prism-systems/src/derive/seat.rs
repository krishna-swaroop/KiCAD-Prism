//! Where a connector is in 3D, and the way its mating part comes off it.
//!
//! In order: its catalog datum, the spot someone marked on its shape, then, for a board's
//! connector, its footprint: a body that lies to one side of its contacts opens that way, and any
//! other opens out of its side of the board, over the middle of its pads. Anything else has no seat: a guess would give wire lengths
//! nobody could tell from real ones.

use super::harness::EndPin;
use super::{Context, datum};
use crate::connector::{Connector, Datum, OnBoard, Owner, Pad, takes_cavity};
use crate::harness::HarnessEnd;
use crate::out::{BodyPose, Housing, Seat, SeatSource};
use crate::patch::Half;
use crate::pose::{Pose, Vec3, cross};
use std::collections::{BTreeMap, HashMap, HashSet};

/// Seats in the system's frame.
pub(super) struct Seats<'a> {
    cx: &'a Context<'a>,
    poses: HashMap<&'a str, Pose>,
}

impl<'a> Seats<'a> {
    pub fn new(cx: &'a Context<'a>, places: &'a [BodyPose]) -> Self {
        let poses = places.iter().map(|p| (p.id.as_str(), p.pose)).collect();
        Self { cx, poses }
    }

    pub fn end(&self, end: &HarnessEnd) -> Option<Seat> {
        if let Some(id) = end.patch.as_deref() {
            let at = self.cx.document.patch(id)?.at.as_ref()?;
            // The marked face is half `a`'s; the other faces away from it.
            let way = if end.half == Some(Half::B) { -1.0 } else { 1.0 };
            let own = Seat {
                point_mm: at.point_mm,
                normal: at.normal.map(|v| v * way),
                source: SeatSource::Marked,
                pins: BTreeMap::new(),
                housing: None,
            };
            let mut seat = moved(own, self.poses.get(id)?);
            seat.housing = Some(housing(
                &seat,
                self.cx.document.patch(id)?.pin_count as usize,
                None,
            ));
            return Some(seat);
        }
        let (occ, name) = (end.occ.as_deref()?, end.conn.as_deref()?);
        let conn = self.cx.connector(occ, name)?;
        let mut seat = self.connector(occ, name)?;
        let key = datum(conn, self.cx.part(conn)).map(|d| d.key);
        let own = match (&conn.owner, &conn.board) {
            (_, Some(board)) => key.map(|k| board.vector(k)),
            // How it is turned inside its package its contacts say, where they are known.
            (Owner::Package, _) if !seat.pins.is_empty() => None,
            _ => key.map(|[x, y, z]| [x, -y, z]),
        };
        let key = own.and_then(|k| Some(self.poses.get(occ)?.vector(k)));
        seat.housing = Some(housing(&seat, conn.pins.len(), key));
        Some(seat)
    }

    pub fn connector(&self, occ: &str, name: &str) -> Option<Seat> {
        let conn = self.cx.connector(occ, name)?;
        let own = match conn.owner {
            Owner::Board => {
                let seat = self.on_board(occ, conn)?;
                let pins = contacts(&seat, conn.board.as_ref()?);
                Seat { pins, ..seat }
            }
            Owner::Device => self.on_device(occ, conn)?,
            Owner::Package => conn.seat.clone()?,
        };
        Some(moved(own, self.poses.get(occ)?))
    }

    fn on_board(&self, occ: &str, conn: &Connector) -> Option<Seat> {
        let board = conn.board.as_ref()?;
        let box_ = self.cx.interface(occ)?.bounds?;
        let half = (box_.max_mm[2] - box_.min_mm[2]) / 2.0;
        if let Some(d) = datum(conn, self.cx.part(conn)) {
            let [x, y, z] = board.vector(d.origin);
            let face = if board.bottom { -half } else { half };
            return Some(Seat {
                point_mm: [board.at[0] + x, board.at[1] + y, face + z],
                normal: board.vector(d.normal),
                source: SeatSource::Catalog,
                pins: BTreeMap::new(),
                housing: None,
            });
        }
        let side = if board.bottom { -1.0 } else { 1.0 };
        if let Some(face) = board.side_face() {
            return Some(Seat {
                point_mm: [face.at[0], face.at[1], side * (half + face.height)],
                normal: [face.out[0], face.out[1], 0.0],
                source: SeatSource::Body,
                pins: BTreeMap::new(),
                housing: None,
            });
        }
        let n = board.pads.len() as f64;
        let mean =
            |of: fn(&crate::connector::Pad) -> f64| board.pads.iter().map(of).sum::<f64>() / n;
        (n > 0.0).then(|| Seat {
            point_mm: [mean(|p| p.x), mean(|p| p.y), side * half],
            normal: [0.0, 0.0, side],
            source: SeatSource::Pads,
            pins: BTreeMap::new(),
            housing: None,
        })
    }

    fn on_device(&self, occ: &str, conn: &Connector) -> Option<Seat> {
        // A spot is on the shape as it is drawn here, so it says more than the catalog.
        let typed = self.cx.document.occurrence(occ)?.connectors.as_deref();
        let spot = typed
            .unwrap_or_default()
            .iter()
            .find(|c| c.name == conn.name)
            .and_then(|c| c.at.as_ref());
        if let Some(at) = spot {
            return Some(Seat {
                point_mm: at.point_mm,
                normal: at.normal,
                source: SeatSource::Marked,
                pins: BTreeMap::new(),
                housing: None,
            });
        }
        let Datum { origin, normal, .. } = datum(conn, self.cx.part(conn))?;
        // Written in KiCad's frame, where Y runs down.
        let up = |[x, y, z]: Vec3| [x, -y, z];
        Some(Seat {
            point_mm: up(*origin),
            normal: up(*normal),
            source: SeatSource::Catalog,
            pins: BTreeMap::new(),
            housing: None,
        })
    }
}

fn moved(own: Seat, pose: &Pose) -> Seat {
    // −0 and the last digits of a turn are noise to whoever compares two views.
    let tidy = |v: Vec3, by: f64| v.map(|c| (c * by).round() / by + 0.0);
    Seat {
        point_mm: tidy(pose.point(own.point_mm), 1e4),
        normal: tidy(pose.vector(own.normal), 1e6),
        source: own.source,
        pins: own
            .pins
            .into_iter()
            .map(|(pin, at)| (pin, tidy(pose.point(at), 1e2)))
            .collect(),
        housing: None,
    }
}

/// Where a board connector's contacts come to its mating face. An upright one's are over their
/// pads; those of one that lies on its board bend over, so the row farthest back is the highest.
fn contacts(seat: &Seat, board: &OnBoard) -> BTreeMap<String, Vec3> {
    let pads: Vec<_> = board.pads.iter().filter(|p| takes_cavity(&p.pin)).collect();
    let [px, py, pz] = seat.point_mm;
    let [nx, ny, nz] = seat.normal;
    let lies = nz.abs() < 0.5;
    let behind = |p: &Pad| (px - p.x) * nx + (py - p.y) * ny;
    let (near, far) = pads
        .iter()
        .map(|p| behind(p))
        .fold((f64::INFINITY, f64::NEG_INFINITY), |(low, high), d| {
            (low.min(d), high.max(d))
        });
    let up = if board.bottom { -1.0 } else { 1.0 };
    pads.iter()
        .map(|p| {
            let at = if lies {
                let back = behind(p);
                let height = back - f64::midpoint(near, far);
                [p.x + nx * back, p.y + ny * back, pz + up * height]
            } else {
                [p.x, p.y, pz]
            };
            (p.pin.clone(), at)
        })
        .collect()
}

/// Between contacts nobody has placed, mm.
const PITCH_MM: f64 = 1.5;

/// The body of the part that mates what is at `seat`, round its contacts, or round `count` in two
/// rows when nobody has said where they are.
fn housing(seat: &Seat, count: usize, key: Option<Vec3>) -> Housing {
    let n = seat.normal;
    let flat = |v: Vec3| {
        let v = minus(v, n.map(|c| c * dot(v, n)));
        let long = dot(v, v).sqrt();
        (long > 1e-6).then(|| v.map(|c| c / long))
    };
    let at: Vec<Vec3> = seat
        .pins
        .values()
        .map(|p| minus(*p, seat.point_mm))
        .collect();
    let span = |along: Vec3| {
        at.iter()
            .map(|p| dot(*p, along))
            .fold((f64::INFINITY, f64::NEG_INFINITY), |(low, high), v| {
                (low.min(v), high.max(v))
            })
    };
    let wide = |along: Vec3| span(along).1 - span(along).0;
    // Its rows run the way that boxes its contacts in least; pin 1 is at an end of them.
    let boxed = |along: &Vec3| (wide(*along) + 1.0) * (wide(cross(n, *along)) + 1.0);
    let rows = at
        .iter()
        .skip(1)
        .filter_map(|p| flat(minus(*p, at[0])))
        .min_by(|a, b| boxed(a).total_cmp(&boxed(b)))
        .map(|along| {
            let across = cross(n, along);
            if wide(along) >= wide(across) {
                along
            } else {
                across
            }
        })
        .map(|along| {
            let (low, high) = span(along);
            let first = dot(at[0], along) - f64::midpoint(low, high);
            if first < 0.0 {
                along.map(|c| -c)
            } else {
                along
            }
        });
    let any = if n[2].abs() < 0.9 {
        [0.0, 0.0, 1.0]
    } else {
        [1.0, 0.0, 0.0]
    };
    let along = key
        .and_then(flat)
        .or(rows)
        .or_else(|| flat(cross(any, n)))
        .unwrap_or([1.0, 0.0, 0.0]);
    let across = cross(n, along);
    let tidy = |v: Vec3, by: f64| v.map(|c| (c * by).round() / by + 0.0);
    let (middle, spread, pitch) = if at.len() > 1 {
        let mid = |v: Vec3| f64::midpoint(span(v).0, span(v).1);
        let gaps = at.iter().enumerate().flat_map(|(i, p)| {
            at[i + 1..].iter().map(|q| {
                let d = minus(*p, *q);
                dot(d, d).sqrt()
            })
        });
        let pitch = gaps.filter(|g| *g > 0.1).fold(f64::INFINITY, f64::min);
        (
            [mid(along), mid(across)],
            [wide(along), wide(across)],
            pitch.min(5.0),
        )
    } else {
        let rows = if count > 4 { 2 } else { 1 };
        let gaps = |n: usize| n.saturating_sub(1) as f64 * PITCH_MM;
        ([0.0; 2], [gaps(count.div_ceil(rows)), gaps(rows)], PITCH_MM)
    };
    let point = [0, 1, 2].map(|i| seat.point_mm[i] + along[i] * middle[0] + across[i] * middle[1]);
    let [w, h] = spread.map(|s| (s + 2.4 * pitch).max(4.0));
    Housing {
        at_mm: tidy(point, 1e2),
        key: tidy(along, 1e6),
        size_mm: tidy([w, h, (5.0 * pitch).clamp(6.0, 14.0)], 1e2),
    }
}

fn minus(a: Vec3, b: Vec3) -> Vec3 {
    [0, 1, 2].map(|i| a[i] - b[i])
}

fn dot(a: Vec3, b: Vec3) -> f64 {
    a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
}

impl Seat {
    /// With the contacts of the pins its reader is shown, and no others.
    pub(super) fn of(mut self, pins: &[EndPin]) -> Self {
        let shown: HashSet<&str> = pins.iter().map(|p| p.number.as_str()).collect();
        self.pins
            .retain(|number, _| shown.contains(number.as_str()));
        self
    }
}
