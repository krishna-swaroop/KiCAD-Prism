use crate::{
    SchematicPinDriver, SchematicWireDriverKind, SchematicWireSubgraph, SourceBundleError,
    SourceBundleErrorKind,
};

pub(crate) fn name_schematic_subgraph(
    source_path: &str,
    sheet_path: &str,
    subgraph: &SchematicWireSubgraph,
    max_name_bytes: usize,
) -> Result<(String, bool), SourceBundleError> {
    NetNamer {
        source_path,
        sheet_path,
        max_name_bytes,
    }
    .name_net(subgraph)
}

struct NetNamer<'a> {
    source_path: &'a str,
    sheet_path: &'a str,
    max_name_bytes: usize,
}

impl NetNamer<'_> {
    fn name_net(
        &self,
        subgraph: &SchematicWireSubgraph,
    ) -> Result<(String, bool), SourceBundleError> {
        match subgraph.chosen_kind {
            Some(SchematicWireDriverKind::GlobalLabel)
            | Some(SchematicWireDriverKind::GlobalPowerPin) => {
                Ok((self.escaped_name(&subgraph.chosen_name)?, false))
            }
            // A local power port names a sheet-local net, prefixed by its sheet path
            // as a local label's is (KiCad's `SCH_CONNECTION` for a local driver).
            Some(SchematicWireDriverKind::LocalLabel)
            | Some(SchematicWireDriverKind::HierarchicalLabel)
            | Some(SchematicWireDriverKind::SheetPin)
            | Some(SchematicWireDriverKind::LocalPowerPin) => {
                let escaped_bytes = self.escaped_name_bytes(&subgraph.chosen_name)?;
                let separator = usize::from(!self.sheet_path.ends_with('/'));
                let output_bytes = self
                    .sheet_path
                    .len()
                    .checked_add(separator)
                    .and_then(|bytes| bytes.checked_add(escaped_bytes))
                    .ok_or_else(|| self.limit_error("local net name bytes overflow"))?;
                self.ensure_name_bytes(output_bytes)?;
                let mut output = String::with_capacity(output_bytes);
                output.push_str(self.sheet_path);
                if separator != 0 {
                    output.push('/');
                }
                push_escaped_name(&mut output, &subgraph.chosen_name);
                Ok((output, false))
            }
            _ if !subgraph.pin_drivers.is_empty() => Ok((self.auto_name(subgraph)?, true)),
            _ => Ok(("unconnected".to_owned(), true)),
        }
    }

    fn auto_name(&self, subgraph: &SchematicWireSubgraph) -> Result<String, SourceBundleError> {
        // KiCad names a net whose only driver is one pin `unconnected-(…)`, whatever
        // the pin's type (`CONNECTION_GRAPH::buildConnectionGraph`, weakly-driven
        // single-pin nets); a no-connect flag forces it for every pin.
        let weak_isolated = subgraph.pin_drivers.len() == 1 && subgraph.label_drivers.is_empty();
        let forced_unconnected = subgraph.no_connect || weak_isolated;
        let has_component_pin = subgraph
            .pin_drivers
            .iter()
            .any(|pin| !pin.reference.starts_with('#'));
        let mut best: Option<AutoNameCandidate<'_>> = None;
        for (order, pin) in subgraph
            .pin_drivers
            .iter()
            .filter(|pin| !has_component_pin || !pin.reference.starts_with('#'))
            .enumerate()
        {
            let candidate = self.pin_name_candidate(pin, forced_unconnected, order)?;
            if best
                .as_ref()
                .is_none_or(|current| candidate.precedes(current))
            {
                best = Some(candidate);
            }
        }
        let best = best.ok_or_else(|| self.error("auto-named net has no pin candidate"))?;
        let prefix = if best.unconnected {
            "unconnected-("
        } else {
            "Net-("
        };
        let output_bytes = prefix
            .len()
            .checked_add(best.full_segment.len())
            .and_then(|bytes| bytes.checked_add(1))
            .ok_or_else(|| self.limit_error("local net name bytes overflow"))?;
        self.ensure_name_bytes(output_bytes)?;
        let mut output = String::with_capacity(output_bytes);
        output.push_str(prefix);
        output.push_str(&best.full_segment);
        output.push(')');
        Ok(output)
    }

    fn pin_name_candidate<'a>(
        &self,
        pin: &'a SchematicPinDriver,
        forced_unconnected: bool,
        order: usize,
    ) -> Result<AutoNameCandidate<'a>, SourceBundleError> {
        let unconnected = forced_unconnected || pin.electrical_type == "no_connect";
        // KiCad drops the pin name when it is empty or the number; `~` is a name
        // except in a file old enough to mean no name by it.
        let bare_pad =
            pin.pin_name.is_empty() || pin.pin_name == pin.pin_number || pin.legacy_unnamed;
        let suffix = if bare_pad {
            self.compose_escaped("Pad", &pin.pin_number, "")?
        } else if unconnected || pin.has_multiple {
            self.compose_escaped(&pin.pin_name, &pin.pin_number, "-Pad")?
        } else {
            self.escaped_name(&pin.pin_name)?
        };
        let low_quality = suffix.contains("-Pad") || suffix.starts_with("Pad");
        let reference = if bare_pad || pin.designator_with_unit.is_empty() {
            &pin.reference
        } else {
            &pin.designator_with_unit
        };
        let full_bytes = reference
            .len()
            .checked_add(1)
            .and_then(|bytes| bytes.checked_add(suffix.len()))
            .ok_or_else(|| self.limit_error("auto-name candidate bytes overflow"))?;
        self.ensure_name_bytes(full_bytes)?;
        let mut full_segment = String::with_capacity(full_bytes);
        full_segment.push_str(reference);
        full_segment.push('-');
        full_segment.push_str(&suffix);
        Ok(AutoNameCandidate {
            low_quality,
            full_segment,
            reference,
            pin_number: &pin.pin_number,
            order,
            unconnected,
        })
    }

    fn compose_escaped(
        &self,
        name: &str,
        pin: &str,
        middle: &str,
    ) -> Result<String, SourceBundleError> {
        let name_bytes = self.escaped_name_bytes(name)?;
        let pin_bytes = self.escaped_name_bytes(pin)?;
        let output_bytes = name_bytes
            .checked_add(middle.len())
            .and_then(|bytes| bytes.checked_add(pin_bytes))
            .ok_or_else(|| self.limit_error("auto-name suffix bytes overflow"))?;
        self.ensure_name_bytes(output_bytes)?;
        let mut output = String::with_capacity(output_bytes);
        push_escaped_name(&mut output, name);
        output.push_str(middle);
        push_escaped_name(&mut output, pin);
        Ok(output)
    }

    fn escaped_name(&self, value: &str) -> Result<String, SourceBundleError> {
        let bytes = self.escaped_name_bytes(value)?;
        self.ensure_name_bytes(bytes)?;
        let mut output = String::with_capacity(bytes);
        push_escaped_name(&mut output, value);
        Ok(output)
    }

    fn ensure_name_bytes(&self, bytes: usize) -> Result<(), SourceBundleError> {
        if bytes > self.max_name_bytes {
            return Err(self.limit_error("local net name bytes exceed their limit"));
        }
        Ok(())
    }

    fn escaped_name_bytes(&self, value: &str) -> Result<usize, SourceBundleError> {
        escaped_name_bytes(value)
            .ok_or_else(|| self.limit_error("escaped local net name bytes overflow"))
    }

    fn error(&self, message: &str) -> SourceBundleError {
        SourceBundleError::new(
            SourceBundleErrorKind::Schematic,
            Some(self.source_path),
            message,
        )
    }

    fn limit_error(&self, message: &str) -> SourceBundleError {
        SourceBundleError::new(
            SourceBundleErrorKind::ResourceLimit,
            Some(self.source_path),
            message,
        )
    }
}

struct AutoNameCandidate<'a> {
    low_quality: bool,
    full_segment: String,
    reference: &'a str,
    pin_number: &'a str,
    order: usize,
    unconnected: bool,
}

impl AutoNameCandidate<'_> {
    fn precedes(&self, other: &Self) -> bool {
        (
            self.low_quality,
            &self.full_segment,
            &self.reference,
            &self.pin_number,
            self.order,
        ) < (
            other.low_quality,
            &other.full_segment,
            &other.reference,
            &other.pin_number,
            other.order,
        )
    }
}

fn escaped_name_bytes(value: &str) -> Option<usize> {
    value.bytes().try_fold(0_usize, |bytes, value| {
        let added = match value {
            b'/' => 7,
            b'\r' | b'\n' => 0,
            _ => 1,
        };
        bytes.checked_add(added)
    })
}

fn push_escaped_name(output: &mut String, value: &str) {
    for character in value.chars() {
        match character {
            '/' => output.push_str("{slash}"),
            '\r' | '\n' => {}
            _ => output.push(character),
        }
    }
}
