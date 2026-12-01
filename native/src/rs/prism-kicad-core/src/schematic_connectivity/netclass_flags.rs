//! Netclass flags and `Netclass` fields (ADR amendment S): flags join the
//! wire or bus they sit on without driving a name, and a subgraph collects
//! the classes its labels and flags name.

use super::*;
use std::collections::BTreeSet;

impl<'a> OccurrenceBuilder<'a> {
    /// A netclass flag joins the wire or bus it sits on, as a label does, but
    /// never drives a name.
    pub(super) fn attach_flags(
        &mut self,
        union: &mut WirePointUnion,
        geometry: &SchematicConnectivityGeometry,
    ) -> Result<(), SourceBundleError> {
        for flag in &self.definition.flags {
            union.add(flag.at, self.limits.max_graph_points, self.definition)?;
            self.attach_point(union, flag.at, geometry.wire_index())?;
            self.attach_point(union, flag.at, geometry.bus_index())?;
        }
        Ok(())
    }

    /// The classes the `Netclass` fields of a subgraph's labels and flags
    /// name (`CONNECTION_SUBGRAPH::GetNetclassesForDriver`), sorted, unique.
    pub(super) fn subgraph_netclasses(
        classes_by_uuid: &HashMap<&str, &[String]>,
        labels: &[SchematicLabelDriver],
        graphical: &SchematicGraphicalIds,
    ) -> Vec<String> {
        if classes_by_uuid.is_empty() {
            return Vec::new();
        }
        let mut classes = BTreeSet::new();
        for uuid in labels
            .iter()
            .map(|driver| driver.source_uuid.as_str())
            .chain(graphical.flags.iter().map(String::as_str))
        {
            if let Some(named) = classes_by_uuid.get(uuid) {
                classes.extend(named.iter().cloned());
            }
        }
        classes.into_iter().collect()
    }

    /// Only the few labels and flags that carry a `Netclass` field.
    pub(super) fn netclasses_by_uuid(&self) -> HashMap<&'a str, &'a [String]> {
        let definition = self.definition;
        definition
            .labels
            .iter()
            .map(|label| (label.uuid.as_str(), label.netclasses.as_slice()))
            .chain(
                definition
                    .flags
                    .iter()
                    .map(|flag| (flag.uuid.as_str(), flag.netclasses.as_slice())),
            )
            .filter(|(uuid, classes)| !uuid.is_empty() && !classes.is_empty())
            .collect()
    }
}
