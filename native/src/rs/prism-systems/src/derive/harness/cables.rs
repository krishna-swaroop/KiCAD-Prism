//! Cables (F7) in the view: each wire's cable and core, each cable's cores and length, and a
//! shield that nothing terminates.

use super::super::findings::Findings;
use crate::harness::{Harness, SHIELD_CORE, Wire};
use crate::out::{CableOut, CoreOut, Severity, WireCableOut, WireOut};

/// The wire's cable and core, when it is in one.
pub(super) fn wire_cable(h: &Harness, wire: &Wire) -> Option<WireCableOut> {
    let core = wire.cable.as_ref()?;
    let cable = h.cable(&core.cable)?;
    Some(WireCableOut {
        id: cable.id.clone(),
        name: cable.name.clone(),
        core: core.core.clone(),
        label: format!("{}.{}", cable.name, core.core),
        jacket: cable.jacket,
    })
}

/// Number order, the shield last.
fn order(core: &str) -> (bool, u32) {
    (core == SHIELD_CORE, core.parse().unwrap_or(u32::MAX))
}

pub(super) fn cables(h: &Harness, wires: &[WireOut], findings: &mut Findings<'_>) -> Vec<CableOut> {
    h.cables
        .iter()
        .map(|cable| {
            let mut cores: Vec<CoreOut> = h
                .cores(&cable.id)
                .filter_map(|w| {
                    let core = w.cable.as_ref()?.core.clone();
                    Some(CoreOut {
                        core,
                        wire: w.id.clone(),
                    })
                })
                .collect();
            cores.sort_by_key(|c| order(&c.core));
            if cable.shield && !cores.iter().any(|c| c.core == SHIELD_CORE) {
                findings.add(
                    "harness.shield-open",
                    Severity::Warning,
                    &format!("{}/{}", h.id, cable.id),
                    format!("{}: {}'s shield is not terminated", h.name, cable.name),
                    [h.id.as_str()],
                );
            }
            let length_mm = wires
                .iter()
                .filter(|w| cores.iter().any(|c| c.wire == w.id))
                .filter_map(|w| w.length_mm)
                .reduce(f64::max);
            CableOut {
                id: cable.id.clone(),
                name: cable.name.clone(),
                jacket: cable.jacket,
                shield: cable.shield,
                mpn: cable.mpn.clone(),
                cores,
                length_mm,
            }
        })
        .collect()
}
