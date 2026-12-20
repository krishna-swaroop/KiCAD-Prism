//! Layer classification, naming, colour assignment, and natural ordering.
//! Matches `fabrication_view_service.py` rules exactly.

use std::collections::HashMap;
use std::path::Path;

use crate::types::{FabricationLayer, LayerKind, safe_name};

const ROLES: [&str; 7] = [
    "silk", "paste", "mask", "copper", "outline", "drill", "other",
];

/// Return `true` if the file name or first 4096 bytes identify a Gerber drill map.
#[must_use]
pub fn is_drill_map(filename: &str, data: &[u8]) -> bool {
    let base = Path::new(filename)
        .file_name()
        .and_then(|s| s.to_str())
        .unwrap_or(filename);
    if has_drill_map_name(base) {
        return true;
    }
    let header_len = data.len().min(4096);
    contains_ascii_icase(&data[..header_len], b"%TF.FileFunction,Drillmap")
}

fn has_drill_map_name(name: &str) -> bool {
    let lower = name.to_ascii_lowercase();
    let b = lower.as_bytes();
    for needle in [b"drill" as &[u8], b"drl"] {
        let mut start = 0;
        while let Some(pos) = find_subslice(&b[start..], needle) {
            let after = start + pos + needle.len();
            let rest = &b[after..];
            let rest = match rest.first() {
                Some(b'-' | b'_') => &rest[1..],
                _ => rest,
            };
            if rest.starts_with(b"map") {
                return true;
            }
            start = start + pos + 1;
        }
    }
    false
}

fn find_subslice(haystack: &[u8], needle: &[u8]) -> Option<usize> {
    if needle.is_empty() || needle.len() > haystack.len() {
        return None;
    }
    haystack.windows(needle.len()).position(|w| w == needle)
}

fn contains_ascii_icase(haystack: &[u8], needle: &[u8]) -> bool {
    if needle.is_empty() || needle.len() > haystack.len() {
        return false;
    }
    haystack
        .windows(needle.len())
        .any(|w| w.eq_ignore_ascii_case(needle))
}

/// Role and side of a layer from its Gerber X2 file function, falling back to file name.
#[must_use]
pub fn classify(
    function: &str,
    kind: LayerKind,
    filename: &str,
    name: &str,
) -> (&'static str, &'static str) {
    if kind == LayerKind::Excellon {
        return ("drill", "both");
    }
    if function.starts_with("Unknown") {
        let target = if name.is_empty() { filename } else { name };
        if let Some(guessed) = classify_by_name(filename, target) {
            return guessed;
        }
    }
    let parts: Vec<&str> = function.split(',').map(str::trim).collect();
    let head = parts.first().copied().unwrap_or("").to_ascii_lowercase();
    let tail = parts.last().copied().unwrap_or("").to_ascii_lowercase();
    let side = match tail.as_str() {
        "top" => "top",
        "bot" => "bottom",
        "inr" => "inner",
        _ => "both",
    };
    match head.as_str() {
        "copper" => ("copper", side),
        "soldermask" => ("mask", side),
        "legend" => ("silk", side),
        "paste" | "solderpaste" => ("paste", side),
        "profile" => ("outline", "both"),
        _ => ("other", if side == "inner" { "both" } else { side }),
    }
}

fn classify_by_name(filename: &str, name: &str) -> Option<(&'static str, &'static str)> {
    let suffix = Path::new(filename)
        .extension()
        .and_then(|s| s.to_str())
        .unwrap_or("")
        .to_ascii_lowercase();
    if let Some(ext_match) = extension_role(&suffix) {
        return Some(ext_match);
    }
    if is_inner_copper_ext(&suffix) {
        return Some(("copper", "inner"));
    }
    let tokens = tokenize_name(name);
    let joined: String = tokens.iter().map(String::as_str).collect();
    if joined.contains("edge") || joined.contains("outline") || joined.contains("profile") {
        return Some(("outline", "both"));
    }
    let side = if tokens
        .iter()
        .any(|t| matches!(t.as_str(), "top" | "front" | "f"))
    {
        "top"
    } else if tokens
        .iter()
        .any(|t| matches!(t.as_str(), "bottom" | "bot" | "back" | "b"))
    {
        "bottom"
    } else {
        "both"
    };
    for (word, role) in [
        ("mask", "mask"),
        ("paste", "paste"),
        ("silk", "silk"),
        ("legend", "silk"),
    ] {
        if joined.contains(word) {
            return Some((role, side));
        }
    }
    if tokens.iter().any(|t| t == "cu" || t == "copper") {
        let inner = has_inner_token(&joined);
        return Some((
            "copper",
            if inner && side == "both" {
                "inner"
            } else {
                side
            },
        ));
    }
    None
}

fn extension_role(suffix: &str) -> Option<(&'static str, &'static str)> {
    match suffix {
        "gtl" => Some(("copper", "top")),
        "gbl" => Some(("copper", "bottom")),
        "gts" => Some(("mask", "top")),
        "gbs" => Some(("mask", "bottom")),
        "gto" => Some(("silk", "top")),
        "gbo" => Some(("silk", "bottom")),
        "gtp" => Some(("paste", "top")),
        "gbp" => Some(("paste", "bottom")),
        "gm1" | "gko" => Some(("outline", "both")),
        _ => None,
    }
}

fn is_inner_copper_ext(suffix: &str) -> bool {
    let b = suffix.as_bytes();
    b.len() >= 2 && b[0] == b'g' && b[1..].iter().all(u8::is_ascii_digit)
}

/// Tokenise `name` identically to Python's `re.compile(r"[A-Z]+(?![a-z])|[A-Z]?[a-z]+|\d+")`.
fn tokenize_name(name: &str) -> Vec<String> {
    let b = name.as_bytes();
    let mut tokens = Vec::new();
    let mut i = 0;
    while i < b.len() {
        if b[i].is_ascii_digit() {
            let start = i;
            while i < b.len() && b[i].is_ascii_digit() {
                i += 1;
            }
            tokens.push(name[start..i].to_ascii_lowercase());
        } else if b[i].is_ascii_uppercase() {
            let start = i;
            while i < b.len() && b[i].is_ascii_uppercase() {
                i += 1;
            }
            let run = i - start;
            if i < b.len() && b[i].is_ascii_lowercase() {
                if run > 1 {
                    i -= 1;
                    tokens.push(name[start..i].to_ascii_lowercase());
                } else {
                    while i < b.len() && b[i].is_ascii_lowercase() {
                        i += 1;
                    }
                    tokens.push(name[start..i].to_ascii_lowercase());
                }
            } else {
                tokens.push(name[start..i].to_ascii_lowercase());
            }
        } else if b[i].is_ascii_lowercase() {
            let start = i;
            while i < b.len() && b[i].is_ascii_lowercase() {
                i += 1;
            }
            tokens.push(name[start..i].to_ascii_lowercase());
        } else {
            i += 1;
        }
    }
    tokens
}

/// Match `(?<![a-z])(in|inner|l)\d+` on lowercased `joined`.
fn has_inner_token(joined: &str) -> bool {
    let b = joined.as_bytes();
    for i in 0..b.len() {
        if i > 0 && b[i - 1].is_ascii_lowercase() {
            continue;
        }
        for prefix in [b"inner" as &[u8], b"in", b"l"] {
            if b[i..].starts_with(prefix) && b.get(i + prefix.len()).is_some_and(u8::is_ascii_digit)
            {
                return true;
            }
        }
    }
    false
}

/// Assign the KiCad palette hex colour for a layer.
#[must_use]
pub fn layer_colour(role: &str, side: &str, layer_id: &str) -> &'static str {
    if role == "other" {
        return match layer_id {
            "f.adhesive" => "#840084",
            "b.adhesive" => "#000084",
            "f.fab" => "#afafaf",
            "b.fab" => "#585d84",
            "f.courtyard" | "margin" => "#ff26e2",
            "b.courtyard" => "#26e9ff",
            "user.drawings" | "user.1" | "user.5" => "#c2c2c2",
            "user.comments" | "user.2" | "user.6" => "#5994dc",
            "user.eco1" | "user.3" | "user.7" => "#b4dbd2",
            "user.eco2" | "user.4" | "user.8" => "#d8c852",
            "user.9" => "#e8b2a7",
            _ => "#afafaf",
        };
    }
    match (role, side) {
        ("copper", "top") => "#c83434",
        ("copper", "bottom") => "#4d7fc4",
        ("copper", "inner") => "#7fc87f",
        ("mask", "top") => "#d864ff",
        ("mask", "bottom") => "#02ffee",
        ("silk", "top") => "#f2eda1",
        ("silk", "bottom") => "#e8b2a7",
        ("paste", "top") => "#b4a09a",
        ("paste", "bottom") => "#00c2c2",
        ("outline", _) => "#d0d2cd",
        ("drill", _) => "#e3b72e",
        _ => "#afafaf",
    }
}

/// Unique URL-safe lowercase IDs for each layer, matching `_unique_ids`.
#[must_use]
pub fn unique_ids(layers: &[FabricationLayer]) -> Vec<String> {
    let mut seen: HashMap<String, usize> = HashMap::new();
    let mut ids = Vec::with_capacity(layers.len());
    for layer in layers {
        let base = safe_name(&layer.name).to_lowercase();
        let count = seen.entry(base.clone()).or_insert(0);
        *count += 1;
        if *count == 1 {
            ids.push(base);
        } else {
            ids.push(format!("{base}-{count}"));
        }
    }
    ids
}

/// Compute unambiguous display names, matching `fabrication_view_service.display_names`.
#[must_use]
pub fn display_names(layers: &[FabricationLayer]) -> Vec<String> {
    let prefix = board_prefix(layers);
    let label_of = |layer: &FabricationLayer| -> String {
        let stem = Path::new(&layer.filename)
            .file_stem()
            .and_then(|s| s.to_str())
            .unwrap_or(&layer.filename);
        if !prefix.is_empty() && stem.starts_with(&prefix) {
            stem[prefix.len()..].to_owned()
        } else {
            stem.to_owned()
        }
    };

    let mut names: Vec<String> = layers
        .iter()
        .map(|layer| {
            if layer.kind == LayerKind::Excellon
                && let Some(plating) = find_plating(&label_of(layer))
            {
                return format!("Drill ({plating})");
            }
            layer.name.clone()
        })
        .collect();

    // First disambiguation fallback: label without shared board prefix.
    let counts = count_names(&names);
    names = layers
        .iter()
        .zip(names)
        .map(|(layer, name)| {
            if counts.get(&name).copied().unwrap_or(0) > 1 {
                let lbl = label_of(layer);
                if layer.kind == LayerKind::Excellon {
                    format!("Drill ({lbl})")
                } else {
                    lbl.replace('_', ".")
                }
            } else {
                name
            }
        })
        .collect();

    // Second disambiguation fallback: whole filename.
    let counts = count_names(&names);
    layers
        .iter()
        .zip(names)
        .map(|(layer, name)| {
            if counts.get(&name).copied().unwrap_or(0) > 1 {
                layer.filename.clone()
            } else {
                name
            }
        })
        .collect()
}

fn count_names(names: &[String]) -> HashMap<String, usize> {
    let mut counts = HashMap::new();
    for name in names {
        *counts.entry(name.clone()).or_insert(0) += 1;
    }
    counts
}

fn board_prefix(layers: &[FabricationLayer]) -> String {
    if layers.len() < 2 {
        return String::new();
    }
    let stems: Vec<&str> = layers
        .iter()
        .map(|l| {
            Path::new(&l.filename)
                .file_stem()
                .and_then(|s| s.to_str())
                .unwrap_or(&l.filename)
        })
        .collect();
    let mut shared = stems[0];
    for stem in &stems[1..] {
        let common_len = shared
            .char_indices()
            .zip(stem.chars())
            .take_while(|((_, a), b)| a == b)
            .last()
            .map_or(0, |((idx, ch), _)| idx + ch.len_utf8());
        shared = &shared[..common_len];
    }
    let cut = shared.rfind('-').into_iter().chain(shared.rfind('_')).max();
    match cut {
        Some(idx) => shared[..=idx].to_owned(),
        None => String::new(),
    }
}

/// Match `(?<![a-z])(n?pth)(?![a-z])` case-insensitively.
fn find_plating(text: &str) -> Option<&'static str> {
    let lower = text.to_ascii_lowercase();
    let b = lower.as_bytes();
    for i in 0..b.len() {
        if i > 0 && b[i - 1].is_ascii_alphabetic() {
            continue;
        }
        if b[i..].starts_with(b"npth") && !b.get(i + 4).is_some_and(u8::is_ascii_alphabetic) {
            return Some("NPTH");
        }
        if b[i..].starts_with(b"pth") && !b.get(i + 3).is_some_and(u8::is_ascii_alphabetic) {
            return Some("PTH");
        }
    }
    None
}

/// Sort key for layer stack display order (top-to-bottom through board).
#[derive(Debug, Clone, PartialEq, Eq, PartialOrd, Ord)]
pub struct LayerSortKey {
    pub primary: usize,
    pub secondary: usize,
    pub natural: Vec<NaturalPart>,
}

#[derive(Debug, Clone, PartialEq, Eq, PartialOrd, Ord)]
pub enum NaturalPart {
    Text(String),
    Number(u64),
}

#[must_use]
pub fn layer_sort_key(role: &str, side: &str, name: &str) -> LayerSortKey {
    let role_rank = match role {
        "silk" => Some(0),
        "paste" => Some(1),
        "mask" => Some(2),
        "copper" => Some(3),
        _ => None,
    };
    let (primary, secondary) = match role_rank {
        Some(r) => {
            let side_rank = match side {
                "top" => 0,
                "inner" => 1,
                "bottom" => 2,
                _ => 3,
            };
            (side_rank, r)
        }
        None => {
            let idx = ROLES.iter().position(|&r| r == role).unwrap_or(ROLES.len());
            (10 + idx, 0)
        }
    };
    LayerSortKey {
        primary,
        secondary,
        natural: natural_key(name),
    }
}

fn natural_key(name: &str) -> Vec<NaturalPart> {
    let mut parts = Vec::new();
    let b = name.as_bytes();
    let mut i = 0;
    while i < b.len() {
        let start = i;
        if b[i].is_ascii_digit() {
            while i < b.len() && b[i].is_ascii_digit() {
                i += 1;
            }
            if let Ok(num) = name[start..i].parse::<u64>() {
                parts.push(NaturalPart::Number(num));
            } else {
                parts.push(NaturalPart::Text(name[start..i].to_lowercase()));
            }
        } else {
            while i < b.len() && !b[i].is_ascii_digit() {
                i += 1;
            }
            parts.push(NaturalPart::Text(name[start..i].to_lowercase()));
        }
    }
    parts
}
