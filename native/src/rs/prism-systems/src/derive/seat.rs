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
use crate::out::{BodyPose, Seat, SeatSource};
use crate::patch::Half;
use crate::pose::{Pose, Vec3};
use std::collections::{BTreeMap, HashMap};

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
            };
            return Some(moved(own, self.poses.get(id)?));
        }
        self.connector(end.occ.as_deref()?, end.conn.as_deref()?)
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
            });
        }
        let side = if board.bottom { -1.0 } else { 1.0 };
        if let Some(face) = board.side_face() {
            return Some(Seat {
                point_mm: [face.at[0], face.at[1], side * (half + face.height)],
                normal: [face.out[0], face.out[1], 0.0],
                source: SeatSource::Body,
                pins: BTreeMap::new(),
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

impl Seat {
    /// With the contacts that have a wire, which are all a harness needs.
    pub(super) fn of(mut self, pins: &[EndPin]) -> Self {
        self.pins.retain(|number, _| {
            pins.iter()
                .any(|p| p.number == *number && !p.wires.is_empty())
        });
        self
    }
}
