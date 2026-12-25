//! Conductor slices and KiCad copper-layer resolution.
//!
//! Copper layers in physical order with their slice keys; the full stack
//! is built in `layers`.

use crate::pcb::PcbLayer;
use std::collections::BTreeMap;

/// Copper layers of one board in physical order with their slice keys.
pub(crate) struct CopperStack {
    /// KiCad layer names, front to back.
    pub names: Vec<String>,
    /// KiCad layer name to slice key.
    pub keys: BTreeMap<String, String>,
}

/// Physical position of a KiCad copper layer: front, inner by number, back.
fn physical_rank(name: &str) -> Option<u32> {
    match name {
        "F.Cu" => Some(0),
        "B.Cu" => Some(u32::MAX),
        _ => name
            .strip_prefix("In")
            .and_then(|rest| rest.strip_suffix(".Cu"))
            .and_then(|number| number.parse().ok()),
    }
}

pub(crate) fn slice_key(name: &str) -> String {
    match name {
        "F.Cu" => "copper.front".to_owned(),
        "B.Cu" => "copper.back".to_owned(),
        _ => format!(
            "copper.{}",
            name.trim_end_matches(".Cu").to_ascii_lowercase()
        ),
    }
}

impl CopperStack {
    pub(crate) fn from_layers(layers: &[PcbLayer]) -> Self {
        let mut ranked: Vec<(u32, String)> = layers
            .iter()
            .filter_map(|layer| physical_rank(&layer.name).map(|rank| (rank, layer.name.clone())))
            .collect();
        ranked.sort();
        ranked.dedup();
        let names: Vec<String> = ranked.into_iter().map(|(_, name)| name).collect();
        let keys = names
            .iter()
            .map(|name| (name.clone(), slice_key(name)))
            .collect();
        Self { names, keys }
    }

    pub(crate) fn key(&self, name: &str) -> Option<&str> {
        self.keys.get(name).map(String::as_str)
    }

    pub(crate) fn front_key(&self) -> Option<&str> {
        self.names.first().and_then(|name| self.key(name))
    }

    pub(crate) fn back_key(&self) -> Option<&str> {
        self.names.last().and_then(|name| self.key(name))
    }

    /// Expand a KiCad copper layer set (`*.Cu`, `F&B.Cu`, or explicit layer
    /// names) into concrete copper layer names, front to back.
    pub(crate) fn expand(&self, requested: &[String]) -> Vec<String> {
        if requested.iter().any(|name| name == "*.Cu") {
            return self.names.clone();
        }
        let has_front_and_back = requested.iter().any(|name| name == "F&B.Cu");
        self.names
            .iter()
            .filter(|name| {
                requested.contains(name)
                    || (has_front_and_back && matches!(name.as_str(), "F.Cu" | "B.Cu"))
            })
            .cloned()
            .collect()
    }

    /// Expand a KiCad via layer span (`[start, stop]`) into every copper layer
    /// between the endpoints, inclusive, front to back. Falls back to
    /// [`Self::expand`] for wildcards or non-pair requests.
    pub(crate) fn expand_span(&self, requested: &[String]) -> Vec<String> {
        if let [first, last] = requested
            && first != last
            && let (Some(a), Some(b)) = (self.position(first), self.position(last))
        {
            return self.names[a.min(b)..=a.max(b)].to_vec();
        }
        self.expand(requested)
    }

    /// Explicit copper layers in `requested` that this board does not
    /// declare (wildcards are always known).
    pub(crate) fn unknown<'a>(&self, requested: &'a [String]) -> Vec<&'a str> {
        requested
            .iter()
            .map(String::as_str)
            .filter(|name| name.ends_with(".Cu") && !matches!(*name, "*.Cu" | "F&B.Cu"))
            .filter(|name| self.key(name).is_none())
            .collect()
    }

    fn position(&self, name: &str) -> Option<usize> {
        self.names.iter().position(|candidate| candidate == name)
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn six_layer_stack() -> CopperStack {
        let layers: Vec<PcbLayer> = ["F.Cu", "In1.Cu", "In2.Cu", "In3.Cu", "In4.Cu", "B.Cu"]
            .into_iter()
            .enumerate()
            .map(|(ordinal, name)| PcbLayer {
                ordinal: ordinal as i64,
                name: name.to_owned(),
                kind: "signal".to_owned(),
                user_name: None,
                source_range: 0..0,
            })
            .collect();
        CopperStack::from_layers(&layers)
    }

    #[test]
    fn expand_treats_layer_lists_as_sets_while_expand_span_fills_vias() {
        let stack = six_layer_stack();
        let pair = vec!["In1.Cu".to_owned(), "In4.Cu".to_owned()];

        assert_eq!(stack.expand(&pair), vec!["In1.Cu", "In4.Cu"]);
        assert_eq!(
            stack.expand_span(&pair),
            vec!["In1.Cu", "In2.Cu", "In3.Cu", "In4.Cu"]
        );
        assert_eq!(
            stack.expand_span(&["In4.Cu".to_owned(), "In1.Cu".to_owned()]),
            vec!["In1.Cu", "In2.Cu", "In3.Cu", "In4.Cu"]
        );
        assert_eq!(
            stack.expand(&["*.Cu".to_owned()]),
            vec!["F.Cu", "In1.Cu", "In2.Cu", "In3.Cu", "In4.Cu", "B.Cu"]
        );
        assert_eq!(stack.expand(&["F&B.Cu".to_owned()]), vec!["F.Cu", "B.Cu"]);
        assert_eq!(
            stack.expand(&["F&B.Cu".to_owned(), "In2.Cu".to_owned()]),
            vec!["F.Cu", "In2.Cu", "B.Cu"]
        );
    }
}
