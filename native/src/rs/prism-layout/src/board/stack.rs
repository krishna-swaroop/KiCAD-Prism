//! The conductor slices of the stack, their depths and their neighbours.

use prism_kicad_contracts::generated::materialization_document::{SliceRole, Stack};

/// Relative permittivity assumed when the stack states none.
pub const DEFAULT_EPS_R: f64 = 4.5;

/// The nearest conductor on one side and the dielectric between.
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct Neighbor {
    /// Conductor index.
    pub conductor: usize,
    /// Dielectric thickness between the two, millimetres.
    pub height_mm: f64,
    /// Thickness-weighted relative permittivity.
    pub eps_r: f64,
}

/// One copper layer.
#[derive(Clone, Debug, PartialEq)]
pub struct Conductor {
    /// Slice key (`copper.in1`).
    pub key: String,
    /// KiCad layer name (`In1.Cu`).
    pub name: String,
    pub thickness_mm: f64,
    /// Depth of the copper's middle below the front face of the front copper.
    pub z_mm: f64,
    pub above: Option<Neighbor>,
    pub below: Option<Neighbor>,
}

#[derive(Default)]
struct Dielectric {
    height: f64,
    weighted: f64,
}

/// The conductors of `stack`, front to back, with adjacency.
#[must_use]
pub fn conductors(stack: &Stack) -> Vec<Conductor> {
    let mut slices: Vec<_> = stack.slices.iter().collect();
    slices.sort_by_key(|s| s.order);
    let mut conductors: Vec<Conductor> = Vec::new();
    let mut gap = Dielectric::default();
    let mut depth = 0.0;
    for slice in slices {
        let thickness = slice
            .thickness_nm
            .as_ref()
            .map_or(0.0, |t| super::lower::mm(t.0));
        match slice.role {
            SliceRole::Conductor => {
                let position = conductors.len();
                let above = position.checked_sub(1).map(|previous| Neighbor {
                    conductor: previous,
                    height_mm: gap.height,
                    eps_r: if gap.height > 0.0 {
                        gap.weighted / gap.height
                    } else {
                        DEFAULT_EPS_R
                    },
                });
                if let (Some(neighbor), Some(previous)) = (above, conductors.last_mut()) {
                    previous.below = Some(Neighbor {
                        conductor: position,
                        ..neighbor
                    });
                }
                conductors.push(Conductor {
                    key: slice.key.clone(),
                    name: slice
                        .kicad_layer
                        .clone()
                        .unwrap_or_else(|| slice.key.clone()),
                    thickness_mm: thickness,
                    z_mm: depth + thickness / 2.0,
                    above,
                    below: None,
                });
                depth += thickness;
                gap = Dielectric::default();
            }
            SliceRole::Dielectric if !conductors.is_empty() => {
                let eps = slice.relative_permittivity.filter(|e| *e >= 1.0);
                gap.height += thickness;
                gap.weighted += thickness * eps.unwrap_or(DEFAULT_EPS_R);
                depth += thickness;
            }
            _ => {}
        }
    }
    conductors
}
