//! Source UIDs that are unique across one board.
//!
//! A source UID is the object's KiCad UUID. Legacy boards can carry a nil
//! UUID, or the same UUID on several objects (KiCad reassigns repeats when
//! it loads them). Such an object falls back to `<kind>@<byte offset>`, the
//! form [`source_uid`] already gives an object with no UUID; in file order,
//! the first object with a UUID keeps it.
//!
//! Zones keep their UID in [`ZoneIds`]. Pads and footprints are owned and
//! decoded once, so [`unique_pad_footprint_uuids`] clears the UUID of the
//! ones that lose it and every later [`source_uid`] call (geometry, binding,
//! design facts) falls back to the offset consistently.

use super::emit::source_uid;
use crate::pcb::{PcbFootprint, PcbPad, PcbZone};
use std::collections::BTreeSet;

/// Board-wide zone UIDs (board and footprint zones together).
#[derive(Default)]
pub(crate) struct ZoneIds {
    /// Source offsets of zones whose UUID is nil or repeats an earlier one.
    fallback: BTreeSet<usize>,
}

fn is_nil(uuid: &str) -> bool {
    uuid.bytes().all(|byte| matches!(byte, b'0' | b'-'))
}

/// Source offsets of the objects among `objects` (`(offset, uuid)` pairs,
/// every object of one UID space in any order) whose UUID is nil or repeats
/// an earlier one. Objects without a UUID already fall back.
fn fallback_offsets<'a>(
    objects: impl IntoIterator<Item = (usize, Option<&'a str>)>,
) -> BTreeSet<usize> {
    let mut all: Vec<(usize, &str)> = objects
        .into_iter()
        .filter_map(|(start, uuid)| Some((start, uuid.filter(|uuid| !uuid.is_empty())?)))
        .collect();
    all.sort_unstable();
    let mut seen = BTreeSet::new();
    all.into_iter()
        .filter(|(_, uuid)| is_nil(uuid) || !seen.insert(*uuid))
        .map(|(start, _)| start)
        .collect()
}

/// Make pad and footprint UUIDs unique across the board: a nil or repeated
/// UUID is cleared so [`source_uid`] gives that object `pad@<offset>` or
/// `footprint@<offset>`. Pads and footprints share one space, in file
/// order.
pub(crate) fn unique_pad_footprint_uuids(footprints: &mut [PcbFootprint], pads: &mut [PcbPad]) {
    let fallback = fallback_offsets(
        footprints
            .iter()
            .map(|item| (item.source_range.start, item.uuid.as_deref()))
            .chain(
                pads.iter()
                    .map(|item| (item.source_range.start, item.uuid.as_deref())),
            ),
    );
    if fallback.is_empty() {
        return;
    }
    for item in footprints {
        if fallback.contains(&item.source_range.start) {
            item.uuid = None;
        }
    }
    for item in pads {
        if fallback.contains(&item.source_range.start) {
            item.uuid = None;
        }
    }
}

impl ZoneIds {
    /// UIDs for `zones`, every zone of the board in any order.
    pub(crate) fn new<'a>(zones: impl IntoIterator<Item = &'a PcbZone>) -> Self {
        let fallback = fallback_offsets(
            zones
                .into_iter()
                .map(|zone| (zone.source_range.start, zone.uuid.as_deref())),
        );
        Self { fallback }
    }

    /// The source UID of `zone`.
    pub(crate) fn uid(&self, zone: &PcbZone) -> String {
        let start = zone.source_range.start;
        let uuid = zone
            .uuid
            .as_deref()
            .filter(|_| !self.fallback.contains(&start));
        source_uid("zone", uuid, start)
    }
}

#[cfg(test)]
mod tests {
    use super::ZoneIds;
    use crate::pcb::PcbView;

    const BOARD: &str = r#"(kicad_pcb (version 20241229) (generator "pcbnew")
  (layers (0 "F.Cu" signal) (2 "B.Cu" signal))
  (zone (net 0) (layer "F.Cu") (uuid "11111111-1111-4111-8111-111111111111")
    (polygon (pts (xy 0 0) (xy 1 0) (xy 1 1))))
  (zone (net 0) (layer "F.Cu") (uuid "11111111-1111-4111-8111-111111111111")
    (polygon (pts (xy 0 0) (xy 2 0) (xy 2 2))))
  (zone (net 0) (layer "B.Cu") (uuid "00000000-0000-0000-0000-000000000000")
    (polygon (pts (xy 0 0) (xy 3 0) (xy 3 3))))
  (zone (net 0) (layer "B.Cu")
    (polygon (pts (xy 0 0) (xy 4 0) (xy 4 4))))
)"#;

    #[test]
    fn nil_and_repeated_uuids_fall_back_to_the_offset() {
        let view = PcbView::parse(BOARD, Default::default()).unwrap();
        let zones: Vec<_> = view.zones().map(Result::unwrap).collect();
        let ids = ZoneIds::new(&zones);
        let uids: Vec<String> = zones.iter().map(|zone| ids.uid(zone)).collect();
        assert_eq!(uids[0], "11111111-1111-4111-8111-111111111111");
        for (uid, zone) in uids.iter().zip(&zones).skip(1) {
            assert_eq!(uid, &format!("zone@{}", zone.source_range.start));
        }
        let distinct: std::collections::BTreeSet<_> = uids.iter().collect();
        assert_eq!(distinct.len(), uids.len());
    }
}
