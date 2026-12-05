//! Connector configurations (F6) in the view: an end's accessories, a bundle's covering, and
//! a sealed end with open cavities and no plugs.

use super::super::findings::Findings;
use crate::harness::{AccessoryKind, Covering, Harness, HarnessEnd};
use crate::out::{AccessoryOut, CoveringOut, HarnessEndOut, Severity};

/// An end's accessories; a cavity plug counts the unwired cavities.
pub(super) fn accessories(end: &HarnessEnd, unwired: usize) -> Vec<AccessoryOut> {
    end.accessories
        .iter()
        .map(|a| AccessoryOut {
            kind: a.kind.name(),
            mpn: a.mpn.clone(),
            qty: if a.kind == AccessoryKind::CavityPlug {
                u32::try_from(unwired).unwrap_or(u32::MAX)
            } else {
                a.qty.unwrap_or(1)
            },
        })
        .collect()
}

pub(super) fn covering(c: &Covering) -> CoveringOut {
    CoveringOut {
        kind: c.kind.name(),
        mpn: c.mpn.clone(),
    }
}

/// A sealed end (one with a seal) needs a plug in each unwired cavity.
pub(super) fn plugs(h: &Harness, ends: &[HarnessEndOut], findings: &mut Findings) {
    for end in ends {
        let has = |kind: AccessoryKind| end.accessories.iter().any(|a| a.kind == kind.name());
        let open = end.cavities.iter().filter(|c| c.wire.is_none()).count();
        if open == 0 || !has(AccessoryKind::Seal) || has(AccessoryKind::CavityPlug) {
            continue;
        }
        let label = format!("{} {}", end.occurrence, end.conn);
        findings.add(
            "harness.plug-missing",
            Severity::Warning,
            &format!("{}/{}", h.id, end.id),
            format!(
                "{}: {label} is sealed and has {open} open cavities with no plug",
                h.name
            ),
            [h.id.as_str()],
        );
    }
}
