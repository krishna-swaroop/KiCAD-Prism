//! A board cut down to what its bare laminate is made from: outline, holes and thickness.

use crate::sexpr::Error;
use crate::sexpr_projection::{FormSpan, Selector, scan_form_spans};

const EDGE: &str = "Edge.Cuts";
/// The forms that give the board's layers, thickness and origin.
const KEPT: [&str; 7] = [
    "version",
    "generator",
    "generator_version",
    "general",
    "paper",
    "layers",
    "setup",
];

/// The board's direct children, in source order, and the root itself first.
fn children(source: &str) -> Result<Vec<FormSpan>, Error> {
    scan_form_spans(
        source,
        &Selector {
            min_depth: Some(0),
            max_depth: Some(1),
            ..Selector::default()
        },
    )
}

/// `source` without its copper, silkscreen, text and parts. What is left makes the same solid:
/// everything drawn on `Edge.Cuts`, and every drilled pad.
pub fn bare_board(source: &str) -> Result<String, Error> {
    let mut out = String::from("(kicad_pcb\n");
    for form in children(source)?.iter().filter(|form| form.depth == 1) {
        let text = form.text(source)?;
        match form.head.as_deref().unwrap_or_default() {
            head if KEPT.contains(&head) => line(&mut out, text),
            head if head.starts_with("gr_") && text.contains(EDGE) => line(&mut out, text),
            "footprint" | "module" if text.contains(EDGE) || text.contains("(drill") => {
                footprint(&mut out, text)?;
            }
            _ => {}
        }
    }
    out.push_str(")\n");
    Ok(out)
}

/// A footprint's place, with only its outlines and drilled pads.
fn footprint(out: &mut String, source: &str) -> Result<(), Error> {
    let forms = children(source)?;
    let inside = || forms.iter().filter(|form| form.depth == 1);
    let Some(first) = inside().next() else {
        return Ok(());
    };
    let mut cut = false;
    let mut kept = String::new();
    for form in inside() {
        let text = form.text(source)?;
        let head = form.head.as_deref().unwrap_or_default();
        let cuts = (head.starts_with("fp_") && text.contains(EDGE))
            || (head == "pad" && text.contains("(drill"));
        if cuts || matches!(head, "layer" | "at") {
            line(&mut kept, text);
        }
        cut |= cuts;
    }
    if cut {
        line(out, source[..first.range.start].trim_end());
        out.push_str(&kept);
        out.push_str(")\n");
    }
    Ok(())
}

fn line(out: &mut String, text: &str) {
    out.push_str(text);
    out.push('\n');
}

#[cfg(test)]
mod tests {
    use super::*;

    const BOARD: &str = r#"(kicad_pcb (version 20241229) (general (thickness 1.6)) (layers (0 "F.Cu" signal) (25 "Edge.Cuts" user))
  (net 1 "VIN")
  (footprint "Lib:Hole (M3)" (layer "F.Cu") (uuid "a") (at 10 20 90)
    (property "Reference" "H1" (at 0 0) (layer "F.SilkS"))
    (fp_line (start 0 0) (end 1 0) (layer "F.SilkS"))
    (fp_circle (center 0 0) (end 2 0) (layer "Edge.Cuts"))
    (pad "1" thru_hole circle (at 0 0) (size 6 6) (drill 3.2) (layers "*.Cu"))
    (pad "2" smd rect (at 3 0) (size 1 1) (layers "F.Cu")))
  (footprint "Lib:R" (layer "F.Cu") (at 1 1) (pad "1" smd rect (at 0 0) (size 1 1) (layers "F.Cu")))
  (gr_rect (start 0 0) (end 50 40) (layer "Edge.Cuts"))
  (gr_text "Edge" (at 1 1) (layer "F.SilkS"))
  (segment (start 0 0) (end 1 1) (width 0.2) (layer "F.Cu") (net 1))
  (zone (net 1) (layer "F.Cu") (polygon (pts (xy 0 0) (xy 1 0) (xy 1 1)))))"#;

    #[test]
    fn keeps_the_outline_and_the_holes_and_nothing_else() {
        let bare = bare_board(BOARD).unwrap();
        for kept in [
            "(thickness 1.6)",
            r#"(footprint "Lib:Hole (M3)""#,
            "(at 10 20 90)",
            "(end 2 0)",
            "(drill 3.2)",
            "(end 50 40)",
        ] {
            assert!(bare.contains(kept), "lost {kept}");
        }
        for gone in [
            "segment",
            "zone",
            "smd",
            "SilkS\"))",
            "Lib:R\"",
            "VIN",
            "Reference",
            "gr_text",
        ] {
            assert!(!bare.contains(gone), "still has {gone}");
        }
        // It is a board again, and cutting it down twice changes nothing.
        assert_eq!(bare_board(&bare).unwrap(), bare);
    }

    #[test]
    fn refuses_a_broken_file() {
        assert!(bare_board("(kicad_pcb (general").is_err());
    }
}
