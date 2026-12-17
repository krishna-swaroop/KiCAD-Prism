//! `projections/design-block-groups.json` (`prism.design_block_groups.a0`):
//! the groups KiCad made when it placed a design block (issue #1374). The
//! rules are `native/contracts/prism/field-maps/design-block-groups.md`.
//!
//! KiCad writes `(group "<name>" (uuid "<uuid>") (lib_id "<nick>:<block>")
//! (members "<uuid>" …))` at the top level of the schematic sheet and of the
//! board. Only those top-level `group` forms are read, with the structural
//! scanner, so no file is parsed as a whole: each schematic file of the
//! hierarchy once (the source bundle holds each file once) and the board.

use crate::{Produced, ProjectionError, ProjectionInput};
use prism_kicad_contracts::generated::prism_design_block_groups_a0::DesignBlockGroupsA0;
use prism_kicad_contracts::generated::source_bundle_manifest::SourceKind;
use prism_kicad_core::Sexp;
use prism_kicad_core::sexpr_projection::{Selector, parse_form, scan_form_spans};
use serde_json::{Value, json};

/// The member's schema id.
pub const SCHEMA: &str = "prism.design_block_groups.a0";
const NAME: &str = "projections/design-block-groups.json";

/// One design-block group, before it becomes JSON.
#[derive(Debug, PartialEq, Eq, PartialOrd, Ord)]
struct Group {
    document: &'static str,
    document_path: String,
    uuid: String,
    name: String,
    lib_id: String,
    member_uuids: Vec<String>,
}

/// Build `projections/design-block-groups.json` from the single parse of the revision.
pub fn produce(
    input: &ProjectionInput<'_>,
) -> Result<Produced<DesignBlockGroupsA0>, ProjectionError> {
    let mut groups = Vec::new();
    if let Some(board) = input.board {
        groups.extend(groups_in("board", board.path, board.text)?);
    }
    if let Some(schematic) = input.schematic {
        for source in schematic.bundle.sources() {
            if source.kind() != SourceKind::Schematic {
                continue;
            }
            let text = source
                .text()
                .map_err(|error| ProjectionError::new(format!("{NAME}: {error}")))?;
            groups.extend(groups_in("schematic", source.path(), text)?);
        }
    }
    groups.sort();
    let value = json!({
        "schema": SCHEMA,
        "groups": groups.into_iter().map(group_json).collect::<Vec<_>>(),
    });
    serde_json::from_value(value)
        .map(Produced::new)
        .map_err(|error| {
            ProjectionError::new(format!("{NAME}: the document does not decode: {error}"))
        })
}

fn group_json(group: Group) -> Value {
    json!({
        "document": group.document,
        "documentPath": group.document_path,
        "uuid": group.uuid,
        "name": group.name,
        "libId": group.lib_id,
        "memberUuids": group.member_uuids,
    })
}

/// The design-block groups among the top-level `group` forms of one file.
fn groups_in(
    document: &'static str,
    path: &str,
    text: &str,
) -> Result<Vec<Group>, ProjectionError> {
    let selector = Selector {
        heads: Some(std::iter::once("group".to_owned()).collect()),
        min_depth: Some(1),
        max_depth: Some(1),
        ..Selector::default()
    };
    let error =
        |error: prism_kicad_core::Error| ProjectionError::new(format!("{NAME}: {path}: {error}"));
    let mut groups = Vec::new();
    for span in scan_form_spans(text, &selector).map_err(error)? {
        let form = parse_form(text, &span).map_err(error)?;
        if let Some(group) = design_block_group(document, path, &form) {
            groups.push(group);
        }
    }
    Ok(groups)
}

/// The group when it has a canonical uuid and a non-empty `lib_id`.
///
/// KiCad 10 writes the group's id as `(uuid …)`; boards from KiCad 6 to 8
/// wrote `(id …)`. A member that is not a canonical uuid is left out.
fn design_block_group(document: &'static str, path: &str, form: &Sexp) -> Option<Group> {
    let Sexp::List(items) = form else {
        return None;
    };
    let name = items.get(1).and_then(text).unwrap_or_default().to_owned();
    let mut uuid = None;
    let mut lib_id = None;
    let mut members = Vec::new();
    for item in items.iter().skip(1) {
        let Sexp::List(child) = item else {
            continue;
        };
        match child.first().and_then(text) {
            Some("uuid" | "id") => uuid = child.get(1).and_then(text),
            Some("lib_id") => lib_id = child.get(1).and_then(text),
            Some("members") => members.extend(
                child
                    .iter()
                    .skip(1)
                    .filter_map(text)
                    .filter(|member| is_canonical_uuid(member))
                    .map(str::to_owned),
            ),
            _ => {}
        }
    }
    let uuid = uuid.filter(|uuid| is_canonical_uuid(uuid))?;
    let lib_id = lib_id.filter(|lib_id| !lib_id.is_empty())?;
    Some(Group {
        document,
        document_path: path.to_owned(),
        uuid: uuid.to_owned(),
        name,
        lib_id: lib_id.to_owned(),
        member_uuids: members,
    })
}

fn text(value: &Sexp) -> Option<&str> {
    match value {
        Sexp::Atom(text) | Sexp::Quoted(text) => Some(text),
        _ => None,
    }
}

/// `8-4-4-4-12` lowercase hexadecimal, as `KIID::AsString` writes it.
fn is_canonical_uuid(value: &str) -> bool {
    let bytes = value.as_bytes();
    bytes.len() == 36
        && bytes.iter().enumerate().all(|(index, byte)| match index {
            8 | 13 | 18 | 23 => *byte == b'-',
            _ => byte.is_ascii_digit() || (b'a'..=b'f').contains(byte),
        })
}

#[cfg(test)]
mod tests {
    use super::*;

    // Written by KiCad 10.0.8 when it placed the design block
    // `Prism_proto:synth` as a group (issue #1374 prototype).
    const SCHEMATIC: &str = include_str!("design_block_groups/host.kicad_sch");
    const BOARD: &str = include_str!("design_block_groups/host.kicad_pcb");

    #[test]
    fn the_empty_form_decodes() {
        crate::test_support::with_bare_project(|input| {
            let produced = super::produce(input).unwrap();
            let value = serde_json::to_value(&produced.document).unwrap();
            assert_eq!(value, json!({"schema": SCHEMA, "groups": []}));
        });
    }

    #[test]
    fn reads_the_groups_kicad_writes_when_it_places_a_design_block() {
        let schematic = groups_in("schematic", "p/host.kicad_sch", SCHEMATIC).unwrap();
        assert_eq!(
            schematic,
            [Group {
                document: "schematic",
                document_path: "p/host.kicad_sch".to_owned(),
                uuid: "df76331b-26ae-407e-8c27-faad259b9316".to_owned(),
                name: "synth".to_owned(),
                lib_id: "Prism_proto:synth".to_owned(),
                member_uuids: vec![
                    "55555555-5555-4555-8555-555555555555".to_owned(),
                    "77777777-7777-4777-8777-777777777777".to_owned(),
                ],
            }]
        );
        let board = groups_in("board", "p/host.kicad_pcb", BOARD).unwrap();
        assert_eq!(board.len(), 1);
        assert_eq!(
            (board[0].uuid.as_str(), board[0].lib_id.as_str()),
            ("3102a70f-5759-4fc4-9b12-55518d63f490", "Prism_proto:synth")
        );
        assert_eq!(board[0].member_uuids.len(), 9);
    }

    #[test]
    fn lists_only_groups_placed_from_a_design_block() {
        let text = r#"(kicad_pcb (version 20260206)
            (group "plain" (uuid "11111111-1111-4111-8111-111111111111") (members "22222222-2222-4222-8222-222222222222"))
            (group "" (id "33333333-3333-4333-8333-333333333333") (lib_id "Lib:block") (members "not-a-uuid"))
            (group "empty" (uuid "44444444-4444-4444-8444-444444444444") (lib_id "") (members))
            (footprint "R" (group "nested" (uuid "55555555-5555-4555-8555-555555555555") (lib_id "Lib:x"))))"#;
        let groups = groups_in("board", "b.kicad_pcb", text).unwrap();
        assert_eq!(groups.len(), 1);
        assert_eq!(
            (
                groups[0].uuid.as_str(),
                groups[0].name.as_str(),
                groups[0].lib_id.as_str()
            ),
            ("33333333-3333-4333-8333-333333333333", "", "Lib:block")
        );
        assert!(groups[0].member_uuids.is_empty());
    }
}
