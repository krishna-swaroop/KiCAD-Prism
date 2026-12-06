//! 3D placement (PHASE3-DESIGN §8, D49–D52): each occurrence's pose in the root's body frame.
//!
//! A mate whose two connectors have datums and whose pair has a gap and a
//! definite key relation is an edge `pose(b) = pose(a) ∘ C_a ∘ M(gap, s) ∘ C_b⁻¹`.
//! Breadth-first from the root over those edges, in mate-id order, places every
//! occurrence a chain reaches; each other cluster hangs from its first
//! occurrence, at its free pose or unplaced. Mates outside the tree are loops,
//! checked at the closing connector against the pair tolerance. Missing data
//! places nothing and is named, never guessed: as info, since the mate's own
//! findings already warn about the missing catalog data.

use super::findings::Findings;
use super::{Context, datum};
use crate::connector::{Connector, Owner};
use crate::document::{Connection, End, FreePose};
use crate::out::{LoopOut, PlacementOut, PlacementView, PoseOut, Severity};
use crate::pose::{Pose, body_frame, datum_frame, footprint, mate};
use std::collections::{BTreeMap, VecDeque};

/// The loop tolerance when the pair gives none, mm.
const LOOP_TOL_MM: f64 = 0.1;
/// The loop tolerance on angle, degrees.
const LOOP_TOL_DEG: f64 = 0.5;

/// Float dust allowed over a tolerance, so an exact loop with a zero tolerance closes.
const EPS: f64 = 1e-6;

/// A usable mate: `b`'s body in `a`'s body, and the pair's tolerance.
struct Edge<'a> {
    id: &'a str,
    a: &'a str,
    b: &'a str,
    /// The mated connector frame `C_a ∘ M` in `a`'s body: where `b`'s connector frame must sit.
    a_mate: Pose,
    /// `b`'s connector frame `C_b` in `b`'s body.
    fb: Pose,
    a_to_b: Pose,
    tol_mm: f64,
}

/// The placement view, and each occurrence's pose for the exports to freeze (P3-02b).
pub(crate) fn placement<'a>(
    cx: &Context<'a>,
    findings: &mut Findings<'_>,
) -> Option<(PlacementView, Poses<'a>)> {
    let doc = cx.document;
    let root = doc
        .root_occurrence
        .as_deref()
        .filter(|r| doc.occurrence(r).is_some())
        .or_else(|| doc.occurrences.first().map(|o| o.id.as_str()))?;
    let mut mates: Vec<&Connection> = doc.connections.iter().filter(|c| c.kind == "b2b").collect();
    mates.sort_by(|x, y| x.id.cmp(&y.id));
    let edges: Vec<Edge<'_>> = mates.iter().filter_map(|c| edge(cx, c, findings)).collect();

    let (placed, tree) = walk(doc, root, &edges);
    let loops = loops(cx, &edges, &placed, &tree, findings);
    ignored(cx, &placed, findings);

    let occurrences = doc
        .occurrences
        .iter()
        .filter_map(|o| {
            let (pose, source, via) = placed.get(o.id.as_str())?;
            let stored = doc.layout3d.get(&o.id).filter(|_| *source == "free");
            Some(PlacementOut {
                occ: o.id.clone(),
                source,
                via: via.map(str::to_owned),
                pose: pose_out(pose, stored),
            })
        })
        .collect();
    let view = PlacementView {
        root: root.to_owned(),
        occurrences,
        loops,
    };
    let poses = placed
        .into_iter()
        .map(|(occ, (pose, source, _))| (occ, (pose, source)))
        .collect();
    Some((view, poses))
}

/// Where each occurrence is: `(pose, source, via)`.
type Placed<'a> = BTreeMap<&'a str, (Pose, &'static str, Option<&'a str>)>;

/// Each occurrence's pose in the root body frame and its source (`root`, `mate`, `free`, `unplaced`).
pub(crate) type Poses<'a> = BTreeMap<&'a str, (Pose, &'static str)>;

/// Breadth-first from the root, then from each unreached cluster's first occurrence
/// with a free pose, then from the first of each cluster still left.
fn walk<'a>(
    doc: &'a crate::document::Document,
    root: &'a str,
    edges: &[Edge<'a>],
) -> (Placed<'a>, Vec<&'a str>) {
    let mut placed: Placed<'a> = BTreeMap::new();
    let mut tree: Vec<&str> = Vec::new();
    let ids = || doc.occurrences.iter().map(|o| o.id.as_str());
    let posed = ids().filter(|id| doc.layout3d.contains_key(*id));
    let anchors = std::iter::once(root).chain(posed).chain(ids());
    for anchor in anchors {
        if placed.contains_key(anchor) {
            continue;
        }
        // The root sits at its stored pose (the origin without one), so it moves like any free body.
        let stored = doc.layout3d.get(anchor).map(free_pose);
        let start = match (anchor == root, stored) {
            (true, pose) => (pose.unwrap_or(Pose::IDENTITY), "root"),
            (false, Some(pose)) => (pose, "free"),
            (false, None) => (Pose::IDENTITY, "unplaced"),
        };
        placed.insert(anchor, (start.0, start.1, None));
        let mut queue = VecDeque::from([anchor]);
        while let Some(at) = queue.pop_front() {
            let here = placed[at].0;
            for (e, next, step) in edges.iter().filter_map(|e| across(e, at)) {
                if placed.contains_key(next) {
                    continue;
                }
                placed.insert(next, (here.then(&step), "mate", Some(e.id)));
                tree.push(e.id);
                queue.push_back(next);
            }
        }
    }
    (placed, tree)
}

/// The far end of `e` seen from `at`, and the step to it; None when `e` does not touch `at`.
fn across<'e, 'a>(e: &'e Edge<'a>, at: &str) -> Option<(&'e Edge<'a>, &'a str, Pose)> {
    if e.a == at {
        Some((e, e.b, e.a_to_b))
    } else if e.b == at {
        Some((e, e.a, e.a_to_b.inverse()))
    } else {
        None
    }
}

/// Each mate outside the tree, and `place.loop-mismatch` when it misses beyond tolerance.
fn loops(
    cx: &Context<'_>,
    edges: &[Edge<'_>],
    placed: &Placed<'_>,
    tree: &[&str],
    findings: &mut Findings<'_>,
) -> Vec<LoopOut> {
    let mut out = Vec::new();
    for e in edges.iter().filter(|e| !tree.contains(&e.id)) {
        let (Some(pa), Some(pb)) = (placed.get(e.a), placed.get(e.b)) else {
            continue;
        };
        // Measured at the connector, not the body origin, so a small twist on a
        // connector far from its board's origin is not read as a large offset.
        let (offset_mm, angle_deg) = pa.0.then(&e.a_mate).residual(&pb.0.then(&e.fb));
        if offset_mm > e.tol_mm + EPS || angle_deg > LOOP_TOL_DEG + EPS {
            findings.add(
                "place.loop-mismatch",
                Severity::Error,
                e.id,
                format!(
                    "{}: closes a loop {offset_mm:.3} mm and {angle_deg:.2}° away from where the other mates put {}",
                    e.id,
                    cx.name(e.b)
                ),
                [e.id],
            );
        }
        out.push(LoopOut {
            connection: e.id.to_owned(),
            offset_mm: round(offset_mm),
            angle_deg: round(angle_deg),
        });
    }
    out
}

/// `place.pose-ignored` for a stored free pose on an occurrence a mate places.
fn ignored(cx: &Context<'_>, placed: &Placed<'_>, findings: &mut Findings<'_>) {
    for occ in cx.document.layout3d.keys() {
        if placed
            .get(occ.as_str())
            .is_some_and(|p| p.1 == "mate")
        {
            findings.add(
                "place.pose-ignored",
                Severity::Info,
                occ,
                format!(
                    "{}: its free pose is not used; mates place it",
                    cx.name(occ)
                ),
                [occ.clone()],
            );
        }
    }
}

fn free_pose(f: &FreePose) -> Pose {
    Pose::from_euler([f.x, f.y, f.z], [f.rx, f.ry, f.rz])
}

fn round(v: f64) -> f64 {
    (v * 1e6).round() / 1e6
}

/// The pose as output; a free pose echoes the stored angles, which the matrix
/// agrees with even where they are not the normalised ones.
fn pose_out(p: &Pose, stored: Option<&FreePose>) -> PoseOut {
    let [rx, ry, rz] = stored.map_or_else(|| p.euler(), |f| [f.rx, f.ry, f.rz]);
    PoseOut {
        x: round(p.t[0]),
        y: round(p.t[1]),
        z: round(p.t[2]),
        rx: round(rx),
        ry: round(ry),
        rz: round(rz),
        matrix: p.matrix().to_vec(),
    }
}

/// The connector's datum frame in its occurrence's body, or the finding that says why not.
///
/// A package port's frame is the one its release froze in the package's root body
/// frame (P3-02b): already right-handed, so `P = I` and no library mirror. A release
/// made before P3-02b froze none, and the port is `place.datum-missing`: its library
/// datum says nothing about where the connector sits in the package.
pub(crate) fn frame(
    cx: &Context<'_>,
    end: &End,
    conn: &Connector,
) -> Result<Pose, (&'static str, String)> {
    let part = cx.part(conn);
    let label = || format!("{} {}", cx.name(&end.occ), conn.name);
    if conn.owner == Owner::Package {
        return conn
            .body_datum
            .as_ref()
            .and_then(body_frame)
            .ok_or_else(|| {
                (
                    "place.datum-missing",
                    format!(
                        "{}: its release froze no datum in the package's frame",
                        label()
                    ),
                )
            });
    }
    let Some(d) = datum(conn, part) else {
        let what = part.map_or_else(
            || conn.mpn.clone().unwrap_or_else(|| conn.name.clone()),
            |p| p.mpn.clone(),
        );
        let detail = part
            .filter(|_| conn.owner == Owner::Board)
            .and_then(|p| super::datum_error(conn, p))
            .unwrap_or_else(|| "no datum".to_owned());
        return Err((
            "place.datum-missing",
            format!("{}: {what} has {detail}", label()),
        ));
    };
    let Some(d) = datum_frame(d) else {
        return Err((
            "place.datum-skew",
            format!(
                "{}: its datum's key is not at right angles to its normal",
                label()
            ),
        ));
    };
    if conn.owner == Owner::Device {
        return Ok(d);
    }
    let Some(placement) = conn.placement else {
        return Err((
            "place.footprint-missing",
            format!("{}: no footprint on the board", label()),
        ));
    };
    let thickness = cx.interface(&end.occ).and_then(|i| i.thickness_mm);
    let Some(p) = footprint(&placement, thickness) else {
        return Err((
            "place.thickness-missing",
            format!("{}: on the back of a board with no thickness", label()),
        ));
    };
    Ok(p.then(&d))
}

fn edge<'a>(cx: &Context<'a>, c: &'a Connection, findings: &mut Findings<'_>) -> Option<Edge<'a>> {
    if c.a.occ == c.b.occ {
        return None;
    }
    let ca = cx.connector(&c.a.occ, &c.a.conn)?;
    let cb = cx.connector(&c.b.occ, &c.b.conn)?;
    let mut problem = |(code, message): (&'static str, String)| {
        findings.add(
            code,
            Severity::Info,
            &c.id,
            format!("{}: {message}", c.id),
            [c.id.as_str()],
        );
    };
    let (fa, fb) = match (frame(cx, &c.a, ca), frame(cx, &c.b, cb)) {
        (Ok(fa), Ok(fb)) => (fa, fb),
        (fa, fb) => {
            fa.err().into_iter().chain(fb.err()).for_each(&mut problem);
            return None;
        }
    };
    let pair = cx.part(ca).zip(cx.part(cb)).and_then(|(pa, pb)| {
        cx.catalog
            .pairs
            .get(&format!("{}|{}", pa.component_id, pb.component_id))
    });
    let Some(pair) = pair else {
        problem((
            "place.pair-missing",
            "the two parts are not paired".to_owned(),
        ));
        return None;
    };
    let Some(gap) = pair.mated_gap_mm else {
        problem(("place.gap-missing", "the pair has no mated gap".to_owned()));
        return None;
    };
    let s = match pair.key_relation.as_deref() {
        Some("aligned") => 1.0,
        Some("opposite") => -1.0,
        _ => {
            problem((
                "place.key-open",
                "the pair's key relation is not aligned or opposite".to_owned(),
            ));
            return None;
        }
    };
    let a_mate = fa.then(&mate(gap, s));
    Some(Edge {
        id: &c.id,
        a: &c.a.occ,
        b: &c.b.occ,
        a_mate,
        fb,
        a_to_b: a_mate.then(&fb.inverse()),
        tol_mm: pair.mated_gap_tol_mm.unwrap_or(LOOP_TOL_MM),
    })
}

/// A connector's datum frame in its occurrence's body, for harness anchors (D54); None
/// without a usable datum.
pub(crate) fn connector_frame(cx: &Context<'_>, occ: &str, conn: &str) -> Option<Pose> {
    let end = End {
        occ: occ.to_owned(),
        conn: conn.to_owned(),
        subport: None,
    };
    frame(cx, &end, cx.connector(occ, conn)?).ok()
}
