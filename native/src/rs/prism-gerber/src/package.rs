//! Directory discovery, board outline extraction, parallel multi-layer
//! comparison (`compare_directories`), and single-revision package view
//! (`view_directory`).

use std::collections::{BTreeMap, BTreeSet, HashMap, HashSet};
use std::fs;
use std::path::{Path, PathBuf};

use serde::Serialize;

use crate::classify::{
    classify, display_names, is_drill_map, layer_colour, layer_sort_key, unique_ids,
};
use crate::diff::{BoardDifferenceRegion, diff_layer};
use crate::excellon::parse_excellon;
use crate::gerber::parse_gerber;
use crate::svg::{
    BASE_COLOUR, COMPARE_COLOUR, RENDER_BACKGROUND, render_compare_svg, render_view_svg,
};
use crate::types::{
    ApertureShape, Bounds, FabricationLayer, GerberLayer, GerberParseError, LayerKind, OpKind,
    RENDER_VERSION, round_dp, safe_name,
};

const JOB_SUFFIX: &str = "-job.gbrjob";
const GERBER_SUFFIXES: [&str; 14] = [
    ".gbr", ".gbl", ".gtl", ".gbs", ".gts", ".gbo", ".gto", ".gba", ".gta", ".gbp", ".gtp", ".gm1",
    ".gm2", ".gko",
];

/// Board profile segments and bounding box in KiCad board millimetres.
#[derive(Debug, Clone, Serialize)]
pub struct BoardOutline {
    pub segments: Vec<Vec<[f64; 2]>>,
    pub bounds: [f64; 4],
}

/// File names for one compared layer.
#[derive(Debug, Clone, Serialize)]
pub struct LayerFiles {
    pub base: Option<String>,
    pub compare: Option<String>,
}

/// Rendered SVG file paths for one compared layer.
#[derive(Debug, Clone, Serialize)]
pub struct LayerRenderPaths {
    pub base: String,
    pub compare: String,
}

/// One layer entry in `CompareResult`.
#[derive(Debug, Clone, Serialize)]
pub struct ComparedLayerEntry {
    pub function: String,
    pub name: String,
    pub file: LayerFiles,
    pub status: String,
    pub regions: Vec<BoardDifferenceRegion>,
    pub warnings: Vec<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub render: Option<LayerRenderPaths>,
}

/// Aggregate summary of `CompareResult`.
#[derive(Debug, Clone, Serialize)]
pub struct CompareSummary {
    pub layers: usize,
    #[serde(rename = "changedLayers")]
    pub changed_layers: usize,
    pub regions: usize,
    #[serde(rename = "addedRegions")]
    pub added_regions: usize,
    #[serde(rename = "removedRegions")]
    pub removed_regions: usize,
    #[serde(rename = "changedRegions")]
    pub changed_regions: usize,
}

/// JSON output of `compare_directories`, matching `fabrication_compare_service.compare_layers`.
#[derive(Debug, Clone, Serialize)]
pub struct CompareResult {
    pub present: bool,
    pub outline: Option<BoardOutline>,
    pub bounds: Option<[f64; 4]>,
    pub board: Option<[f64; 4]>,
    pub summary: CompareSummary,
    pub layers: Vec<ComparedLayerEntry>,
    pub warnings: Vec<String>,
}

/// Board width and height in millimetres.
#[derive(Debug, Clone, Serialize)]
pub struct BoardSize {
    pub width: f64,
    pub height: f64,
}

/// One layer entry in `ViewResult`.
#[derive(Debug, Clone, Serialize)]
pub struct ViewLayerEntry {
    pub id: String,
    pub name: String,
    pub function: String,
    pub role: String,
    pub side: String,
    pub colour: String,
    pub file: String,
    pub kind: String,
    pub warnings: Vec<String>,
}

/// One drill tool row in `DrillSummary`.
#[derive(Debug, Clone, Serialize)]
pub struct DrillToolRow {
    pub diameter: f64,
    pub plated: bool,
    pub function: String,
    pub hits: usize,
    pub slots: usize,
    pub file: String,
}

/// Drill summary in `ViewResult`.
#[derive(Debug, Clone, Serialize)]
pub struct DrillSummary {
    pub tools: Vec<DrillToolRow>,
    pub holes: usize,
    pub slots: usize,
    pub smallest: Option<f64>,
}

/// JSON output of `view_directory`, matching `FabricationPackage.view()`.
#[derive(Debug, Clone, Serialize)]
pub struct ViewResult {
    pub present: bool,
    #[serde(rename = "renderVersion")]
    pub render_version: u32,
    pub bounds: Option<[f64; 4]>,
    pub board: Option<[f64; 4]>,
    pub size: Option<BoardSize>,
    #[serde(rename = "copperLayers")]
    pub copper_layers: usize,
    pub layers: Vec<ViewLayerEntry>,
    pub drill: DrillSummary,
}

/// Discover every Gerber and Excellon file in one flat export directory.
#[must_use]
pub fn read_layers(directory: &Path, skip_drill_maps: bool) -> Vec<FabricationLayer> {
    if !directory.is_dir() {
        return Vec::new();
    }
    let mut entries: Vec<PathBuf> = match fs::read_dir(directory) {
        Ok(rd) => rd.filter_map(Result::ok).map(|e| e.path()).collect(),
        Err(_) => return Vec::new(),
    };
    entries.sort();

    let (stem, functions) = read_job_metadata(&entries);
    let mut layers = Vec::new();
    for path in entries {
        if !path.is_file() {
            continue;
        }
        let Some(filename) = path.file_name().and_then(|s| s.to_str()) else {
            continue;
        };
        let suffix = path
            .extension()
            .and_then(|s| s.to_str())
            .map(|s| format!(".{}", s.to_ascii_lowercase()))
            .unwrap_or_default();
        let drill = suffix == ".drl";
        if !(drill || is_gerber_file(filename, &suffix, &functions)) {
            continue;
        }
        let Ok(bytes) = fs::read(&path) else {
            continue;
        };
        if skip_drill_maps && is_drill_map(filename, &bytes) {
            continue;
        }
        let text = String::from_utf8_lossy(&bytes).into_owned();
        let file_stem = path.file_stem().and_then(|s| s.to_str()).unwrap_or("");
        let (name, function) = derive_layer_identity(filename, file_stem, &stem, &functions, drill);
        layers.push(FabricationLayer {
            function,
            name,
            filename: filename.to_owned(),
            text,
            kind: if drill {
                LayerKind::Excellon
            } else {
                LayerKind::Gerber
            },
        });
    }
    layers
}

fn read_job_metadata(entries: &[PathBuf]) -> (String, HashMap<String, String>) {
    let mut stem = String::new();
    let mut functions = HashMap::new();
    for path in entries {
        let Some(name) = path.file_name().and_then(|s| s.to_str()) else {
            continue;
        };
        if !name.ends_with(JOB_SUFFIX) {
            continue;
        }
        if stem.is_empty() {
            stem = name[..name.len() - JOB_SUFFIX.len()].to_owned();
        }
        if let Ok(bytes) = fs::read(path)
            && let Ok(val) = serde_json::from_slice::<serde_json::Value>(&bytes)
            && let Some(attrs) = val.get("FilesAttributes").and_then(|v| v.as_array())
        {
            for item in attrs {
                let p = item.get("Path").and_then(|v| v.as_str()).unwrap_or("");
                let f = item
                    .get("FileFunction")
                    .and_then(|v| v.as_str())
                    .unwrap_or("");
                if !p.is_empty() && !f.is_empty() {
                    functions.insert(p.to_owned(), f.to_owned());
                }
            }
        }
        break;
    }
    (stem, functions)
}

fn is_gerber_file(filename: &str, suffix: &str, functions: &HashMap<String, String>) -> bool {
    if suffix == ".drl" || filename.ends_with(JOB_SUFFIX) {
        return false;
    }
    if functions.contains_key(filename) {
        return true;
    }
    if GERBER_SUFFIXES.contains(&suffix) {
        return true;
    }
    let b = suffix.as_bytes();
    b.len() >= 3 && b[0] == b'.' && b[1] == b'g' && b[2..].iter().all(u8::is_ascii_digit)
}

fn derive_layer_identity(
    filename: &str,
    file_stem: &str,
    board_stem: &str,
    functions: &HashMap<String, String>,
    drill: bool,
) -> (String, String) {
    let mut label = file_stem;
    if !board_stem.is_empty()
        && let Some(rest) = label.strip_prefix(board_stem)
        && let Some(stripped) = rest.strip_prefix('-')
    {
        label = stripped;
    } else if board_stem.is_empty()
        && !drill
        && let Some((_, tail)) = label.rsplit_once('-')
    {
        label = tail;
    }
    let mut name = label.replace('_', ".");
    let function = if drill {
        let suffixed = if !board_stem.is_empty() && label != file_stem {
            label
        } else {
            ""
        };
        name = if suffixed.is_empty() {
            "Drill".to_owned()
        } else {
            format!("Drill ({suffixed})")
        };
        "NCDrill".to_owned()
    } else {
        functions
            .get(filename)
            .cloned()
            .unwrap_or_else(|| format!("Unknown,{name}"))
    };
    (name, function)
}

/// Extract board outline segments and bounds in KiCad board millimetres.
#[must_use]
pub fn board_outline(layers: &[FabricationLayer]) -> Option<BoardOutline> {
    for layer in layers {
        if !matches!(layer.name.as_str(), "Edge.Cuts" | "Edge_Cuts") {
            continue;
        }
        let parsed = parse_gerber(&layer.text).ok()?;
        let mut segments = Vec::new();
        let mut min_x = f64::INFINITY;
        let mut min_y = f64::INFINITY;
        let mut max_x = f64::NEG_INFINITY;
        let mut max_y = f64::NEG_INFINITY;
        let mut any = false;
        for op in &parsed.ops {
            if op.points.is_empty() {
                continue;
            }
            let (x0, y0, x1, y1) = op.bounds((0.0, 0.0));
            min_x = min_x.min(x0);
            max_x = max_x.max(x1);
            min_y = min_y.min(-y1);
            max_y = max_y.max(-y0);
            any = true;
            let pts: Vec<[f64; 2]> = op
                .points
                .iter()
                .map(|pt| [round_dp(pt.x_mm(), 4), round_dp(-pt.y_mm(), 4)])
                .collect();
            if pts.len() >= 2 {
                segments.push(pts);
            }
        }
        if !any {
            return None;
        }
        return Some(BoardOutline {
            segments,
            bounds: [
                round_dp(min_x, 4),
                round_dp(min_y, 4),
                round_dp(max_x, 4),
                round_dp(max_y, 4),
            ],
        });
    }
    None
}

fn parse_one_layer(layer: &FabricationLayer) -> Result<GerberLayer, GerberParseError> {
    match layer.kind {
        LayerKind::Excellon => Ok(parse_excellon(&layer.text)),
        LayerKind::Gerber => parse_gerber(&layer.text),
    }
}

/// Execute `work` across up to `threads` scoped worker threads, returning results in order.
fn parallel_map<T, R, F>(items: &[T], threads: usize, work: F) -> Vec<R>
where
    T: Sync,
    R: Send,
    F: Fn(&T) -> R + Sync,
{
    if items.is_empty() {
        return Vec::new();
    }
    let worker_count = threads.clamp(1, 64).min(items.len());
    if worker_count <= 1 {
        return items.iter().map(&work).collect();
    }
    let chunk_size = items.len().div_ceil(worker_count);
    let mut results: Vec<Vec<R>> = std::thread::scope(|scope| {
        let handles: Vec<_> = items
            .chunks(chunk_size)
            .map(|chunk| scope.spawn(|| chunk.iter().map(&work).collect::<Vec<R>>()))
            .collect();
        handles
            .into_iter()
            .map(|h| h.join().expect("prism-gerber worker thread panicked"))
            .collect()
    });
    let mut flat = Vec::with_capacity(items.len());
    for mut chunk in results.drain(..) {
        flat.append(&mut chunk);
    }
    flat
}

/// Compare two fabrication export directories in parallel.
pub fn compare_directories(
    base_dir: &Path,
    head_dir: &Path,
    render_dir: Option<&Path>,
    threads: usize,
) -> Result<CompareResult, String> {
    let base_layers = read_layers(base_dir, false);
    let head_layers = read_layers(head_dir, false);
    compare_layers(&base_layers, &head_layers, render_dir, threads)
}

struct PairedTask<'a> {
    name: String,
    before: Option<&'a FabricationLayer>,
    after: Option<&'a FabricationLayer>,
}

struct PairedOutcome {
    entry: ComparedLayerEntry,
    warning: Option<String>,
    parsed: Option<(GerberLayer, GerberLayer)>,
    added_regions: usize,
    removed_regions: usize,
    changed_regions: usize,
}

/// Compare two in-memory layer sets, optionally rendering both revisions to `render_dir`.
pub fn compare_layers(
    base: &[FabricationLayer],
    head: &[FabricationLayer],
    render_dir: Option<&Path>,
    threads: usize,
) -> Result<CompareResult, String> {
    let by_name_base: HashMap<&str, &FabricationLayer> =
        base.iter().map(|l| (l.name.as_str(), l)).collect();
    let by_name_head: HashMap<&str, &FabricationLayer> =
        head.iter().map(|l| (l.name.as_str(), l)).collect();

    let mut order: Vec<&str> = Vec::with_capacity(head.len() + base.len());
    let mut seen: HashSet<&str> = HashSet::new();
    for layer in head {
        if seen.insert(layer.name.as_str()) {
            order.push(layer.name.as_str());
        }
    }
    for layer in base {
        if seen.insert(layer.name.as_str()) {
            order.push(layer.name.as_str());
        }
    }

    let tasks: Vec<PairedTask<'_>> = order
        .into_iter()
        .map(|name| PairedTask {
            name: name.to_owned(),
            before: by_name_base.get(name).copied(),
            after: by_name_head.get(name).copied(),
        })
        .collect();

    let outcomes = parallel_map(&tasks, threads, run_paired_task);

    let mut entries = Vec::with_capacity(outcomes.len());
    let mut warnings = Vec::new();
    let mut parsed_map: HashMap<String, (GerberLayer, GerberLayer)> = HashMap::new();
    let mut added_regions = 0;
    let mut removed_regions = 0;
    let mut changed_regions = 0;

    for outcome in outcomes {
        if let Some(w) = outcome.warning {
            warnings.push(w);
        }
        added_regions += outcome.added_regions;
        removed_regions += outcome.removed_regions;
        changed_regions += outcome.changed_regions;
        if let Some(pair) = outcome.parsed {
            parsed_map.insert(outcome.entry.name.clone(), pair);
        }
        entries.push(outcome.entry);
    }

    entries.sort_by(|a, b| {
        (a.status == "unchanged")
            .cmp(&(b.status == "unchanged"))
            .then_with(|| a.name.cmp(&b.name))
    });

    let outline = board_outline(head).or_else(|| board_outline(base));
    let bounds = compute_compare_bounds(outline.as_ref(), &parsed_map);

    if let (Some(dir), Some(b)) = (render_dir, bounds) {
        render_compare_pairs(dir, b, &mut entries, &parsed_map, threads)?;
    }

    let region_count: usize = entries.iter().map(|e| e.regions.len()).sum();
    let changed_layers = entries.iter().filter(|e| e.status != "unchanged").count();
    let board = outline.as_ref().map(|o| o.bounds).or(bounds);

    Ok(CompareResult {
        present: !entries.is_empty(),
        outline,
        bounds,
        board,
        summary: CompareSummary {
            layers: entries.len(),
            changed_layers,
            regions: region_count,
            added_regions,
            removed_regions,
            changed_regions,
        },
        layers: entries,
        warnings,
    })
}

fn run_paired_task(task: &PairedTask<'_>) -> PairedOutcome {
    let source = task.after.or(task.before).expect("paired task has a side");
    let file = LayerFiles {
        base: task.before.map(|l| l.filename.clone()),
        compare: task.after.map(|l| l.filename.clone()),
    };
    let (Some(before), Some(after)) = (task.before, task.after) else {
        let status = if task.before.is_none() {
            "added"
        } else {
            "removed"
        };
        let side_word = if task.before.is_none() {
            "compare"
        } else {
            "base"
        };
        return PairedOutcome {
            entry: ComparedLayerEntry {
                function: source.function.clone(),
                name: source.name.clone(),
                file,
                status: status.to_owned(),
                regions: Vec::new(),
                warnings: Vec::new(),
                render: None,
            },
            warning: Some(format!(
                "{} is only in the {side_word} fabrication output",
                source.name
            )),
            parsed: None,
            added_regions: 0,
            removed_regions: 0,
            changed_regions: 0,
        };
    };

    let (parsed_base, parsed_head) = match (parse_one_layer(before), parse_one_layer(after)) {
        (Ok(b), Ok(h)) => (b, h),
        (Err(err), _) | (_, Err(err)) => {
            return PairedOutcome {
                entry: ComparedLayerEntry {
                    function: source.function.clone(),
                    name: source.name.clone(),
                    file,
                    status: "unreadable".to_owned(),
                    regions: Vec::new(),
                    warnings: vec![err.message.clone()],
                    render: None,
                },
                warning: Some(format!("{}: {}", source.name, err.message)),
                parsed: None,
                added_regions: 0,
                removed_regions: 0,
                changed_regions: 0,
            };
        }
    };

    let merged_warnings: Vec<String> = parsed_base
        .warnings
        .iter()
        .chain(parsed_head.warnings.iter())
        .cloned()
        .collect::<BTreeSet<_>>()
        .into_iter()
        .collect();

    let regions = diff_layer(&parsed_base, &parsed_head);
    let mut added = 0;
    let mut removed = 0;
    let mut changed = 0;
    for r in &regions {
        match r.kind() {
            "added" => added += 1,
            "removed" => removed += 1,
            _ => changed += 1,
        }
    }
    let board_regions: Vec<BoardDifferenceRegion> =
        regions.iter().map(|r| r.to_board_dict()).collect();
    let status = if board_regions.is_empty() {
        "unchanged"
    } else {
        "changed"
    };

    PairedOutcome {
        entry: ComparedLayerEntry {
            function: source.function.clone(),
            name: task.name.clone(),
            file,
            status: status.to_owned(),
            regions: board_regions,
            warnings: merged_warnings,
            render: None,
        },
        warning: None,
        parsed: Some((parsed_base, parsed_head)),
        added_regions: added,
        removed_regions: removed,
        changed_regions: changed,
    }
}

fn compute_compare_bounds(
    outline: Option<&BoardOutline>,
    parsed: &HashMap<String, (GerberLayer, GerberLayer)>,
) -> Option<[f64; 4]> {
    let mut boxes: Vec<[f64; 4]> = Vec::new();
    if let Some(o) = outline {
        boxes.push(o.bounds);
    }
    for (base, head) in parsed.values() {
        for layer in [base, head] {
            if let Some((x0, y0, x1, y1)) = layer.bounds() {
                boxes.push([x0, -y1, x1, -y0]);
            }
        }
    }
    union_bounds(&boxes)
}

fn union_bounds(boxes: &[[f64; 4]]) -> Option<[f64; 4]> {
    let first = *boxes.first()?;
    let mut acc = first;
    for b in &boxes[1..] {
        acc[0] = acc[0].min(b[0]);
        acc[1] = acc[1].min(b[1]);
        acc[2] = acc[2].max(b[2]);
        acc[3] = acc[3].max(b[3]);
    }
    Some([
        clean_zero(acc[0]),
        clean_zero(acc[1]),
        clean_zero(acc[2]),
        clean_zero(acc[3]),
    ])
}

fn clean_zero(v: f64) -> f64 {
    if v == 0.0 { 0.0 } else { v }
}

fn render_compare_pairs(
    render_dir: &Path,
    bounds: [f64; 4],
    entries: &mut [ComparedLayerEntry],
    parsed_map: &HashMap<String, (GerberLayer, GerberLayer)>,
    threads: usize,
) -> Result<(), String> {
    fs::create_dir_all(render_dir).map_err(|err| format!("could not create render dir: {err}"))?;
    let b: Bounds = (bounds[0], bounds[1], bounds[2], bounds[3]);
    let jobs: Vec<(usize, String, &GerberLayer, &GerberLayer)> = entries
        .iter()
        .enumerate()
        .filter_map(|(idx, entry)| {
            parsed_map
                .get(&entry.name)
                .map(|(base, head)| (idx, entry.name.clone(), base, head))
        })
        .collect();

    let rendered: Vec<Result<(usize, LayerRenderPaths), String>> =
        parallel_map(&jobs, threads, |&(idx, ref name, base, head)| {
            let safe = safe_name(name);
            let base_path = render_dir.join(format!("{safe}.base.svg"));
            let head_path = render_dir.join(format!("{safe}.compare.svg"));
            let base_svg = render_compare_svg(base, b, BASE_COLOUR, RENDER_BACKGROUND);
            let head_svg = render_compare_svg(head, b, COMPARE_COLOUR, RENDER_BACKGROUND);
            fs::write(&base_path, base_svg.as_bytes()).map_err(|err| {
                format!("failed to write base comparison SVG for layer {name}: {err}")
            })?;
            fs::write(&head_path, head_svg.as_bytes()).map_err(|err| {
                format!("failed to write head comparison SVG for layer {name}: {err}")
            })?;
            Ok((
                idx,
                LayerRenderPaths {
                    base: base_path.to_string_lossy().into_owned(),
                    compare: head_path.to_string_lossy().into_owned(),
                },
            ))
        });

    for item in rendered {
        let (idx, paths) = item?;
        entries[idx].render = Some(paths);
    }
    Ok(())
}

/// Build the single-revision `FabricationView` for `directory` and optionally
/// render layer SVGs into `render_dir` in parallel.
pub fn view_directory(
    directory: &Path,
    render_dir: Option<&Path>,
    filter_layers: &[String],
    threads: usize,
) -> Result<ViewResult, ViewError> {
    let layers = read_layers(directory, true);
    if layers.is_empty() {
        return Err(ViewError::EmptyPackage);
    }
    let (infos, parsed_by_id) = parse_view_layers(&layers, threads);
    let outline = view_outline(&layers, &infos);
    let bounds = compute_view_bounds(outline.as_ref(), &parsed_by_id);

    if let (Some(dir), Some(b)) = (render_dir, bounds) {
        render_view_layers(dir, b, &infos, &parsed_by_id, filter_layers, threads)
            .map_err(ViewError::Io)?;
    }

    let board = outline.as_ref().map(|o| o.bounds).or(bounds);
    let size = board.map(|b| BoardSize {
        width: round_dp(b[2] - b[0], 3),
        height: round_dp(b[3] - b[1], 3),
    });
    let tools = collect_drill_tools(&infos, &parsed_by_id);
    let holes: usize = tools.iter().map(|t| t.hits).sum();
    let slots: usize = tools.iter().map(|t| t.slots).sum();
    let smallest = tools.iter().map(|t| t.diameter).reduce(f64::min);
    let copper_layers = infos.iter().filter(|i| i.role == "copper").count();

    Ok(ViewResult {
        present: true,
        render_version: RENDER_VERSION,
        bounds,
        board,
        size,
        copper_layers,
        layers: infos,
        drill: DrillSummary {
            tools,
            holes,
            slots,
            smallest,
        },
    })
}

fn parse_view_layers(
    layers: &[FabricationLayer],
    threads: usize,
) -> (Vec<ViewLayerEntry>, HashMap<String, GerberLayer>) {
    let ids = unique_ids(layers);
    let names = display_names(layers);
    let parsed_results: Vec<Result<GerberLayer, GerberParseError>> =
        parallel_map(layers, threads, parse_one_layer);

    let mut parsed_by_id: HashMap<String, GerberLayer> = HashMap::new();
    let mut entries: Vec<(crate::classify::LayerSortKey, ViewLayerEntry)> =
        Vec::with_capacity(layers.len());

    for (((layer, id), name), result) in layers.iter().zip(ids).zip(names).zip(parsed_results) {
        let (role, side) = classify(&layer.function, layer.kind, &layer.filename, &layer.name);
        let colour = layer_colour(role, side, &id);
        let warnings = match result {
            Ok(parsed) => {
                let w: Vec<String> = parsed
                    .warnings
                    .iter()
                    .cloned()
                    .collect::<BTreeSet<_>>()
                    .into_iter()
                    .collect();
                parsed_by_id.insert(id.clone(), parsed);
                w
            }
            Err(err) => vec![err.message],
        };
        let sort_key = layer_sort_key(role, side, &name);
        entries.push((
            sort_key,
            ViewLayerEntry {
                id,
                name,
                function: layer.function.clone(),
                role: role.to_owned(),
                side: side.to_owned(),
                colour: colour.to_owned(),
                file: layer.filename.clone(),
                kind: layer.kind.as_str().to_owned(),
                warnings,
            },
        ));
    }

    entries.sort_by(|a, b| a.0.cmp(&b.0));
    let infos = entries.into_iter().map(|(_, entry)| entry).collect();
    (infos, parsed_by_id)
}

fn view_outline(layers: &[FabricationLayer], infos: &[ViewLayerEntry]) -> Option<BoardOutline> {
    let by_file: HashMap<&str, &FabricationLayer> =
        layers.iter().map(|l| (l.filename.as_str(), l)).collect();
    let candidates: Vec<FabricationLayer> = infos
        .iter()
        .filter(|info| info.role == "outline")
        .filter_map(|info| {
            by_file.get(info.file.as_str()).map(|orig| {
                let mut cloned = (*orig).clone();
                cloned.name = "Edge.Cuts".to_owned();
                cloned
            })
        })
        .collect();
    board_outline(&candidates)
}

fn compute_view_bounds(
    outline: Option<&BoardOutline>,
    parsed_by_id: &HashMap<String, GerberLayer>,
) -> Option<[f64; 4]> {
    let mut boxes: Vec<[f64; 4]> = Vec::new();
    if let Some(o) = outline {
        boxes.push(o.bounds);
    }
    for parsed in parsed_by_id.values() {
        if let Some((x0, y0, x1, y1)) = parsed.bounds() {
            boxes.push([x0, -y1, x1, -y0]);
        }
    }
    union_bounds(&boxes)
}

/// Errors returned by `view_directory`.
#[derive(Debug, Clone)]
pub enum ViewError {
    EmptyPackage,
    Io(String),
}

fn render_view_layers(
    render_dir: &Path,
    bounds: [f64; 4],
    infos: &[ViewLayerEntry],
    parsed_by_id: &HashMap<String, GerberLayer>,
    filter_layers: &[String],
    threads: usize,
) -> Result<(), String> {
    fs::create_dir_all(render_dir).map_err(|err| format!("could not create render dir: {err}"))?;
    let b: Bounds = (bounds[0], bounds[1], bounds[2], bounds[3]);
    let jobs: Vec<(&ViewLayerEntry, &GerberLayer)> = infos
        .iter()
        .filter(|info| filter_layers.is_empty() || filter_layers.iter().any(|id| id == &info.id))
        .filter_map(|info| parsed_by_id.get(&info.id).map(|parsed| (info, parsed)))
        .collect();

    let results: Vec<Result<(), String>> = parallel_map(&jobs, threads, |&(info, parsed)| {
        let holes = info.kind == "excellon";
        let svg = render_view_svg(parsed, b, &info.colour, holes);
        let target = render_dir.join(format!("{}.svg", info.id));
        fs::write(&target, svg.as_bytes())
            .map_err(|err| format!("failed to write view SVG for layer {}: {err}", info.id))
    });
    for r in results {
        r?;
    }
    Ok(())
}

fn collect_drill_tools(
    infos: &[ViewLayerEntry],
    parsed_by_id: &HashMap<String, GerberLayer>,
) -> Vec<DrillToolRow> {
    let mut rows = Vec::new();
    for info in infos {
        if info.kind != "excellon" {
            continue;
        }
        let Some(parsed) = parsed_by_id.get(&info.id) else {
            continue;
        };
        let mut hits: HashMap<&str, usize> = HashMap::new();
        let mut slots: HashMap<&str, usize> = HashMap::new();
        for op in &parsed.ops {
            let bucket = if op.kind == OpKind::Flash {
                &mut hits
            } else {
                &mut slots
            };
            *bucket.entry(op.aperture.as_ref()).or_insert(0) += 1;
        }
        // Iterate apertures in deterministic key order.
        let ordered: BTreeMap<&str, &crate::types::Aperture> = parsed
            .apertures
            .iter()
            .map(|(k, v)| (k.as_str(), v))
            .collect();
        for (key, aperture) in ordered {
            if aperture.shape != ApertureShape::Drill {
                continue;
            }
            let h = hits.get(key).copied().unwrap_or(0);
            let s = slots.get(key).copied().unwrap_or(0);
            if h == 0 && s == 0 {
                continue;
            }
            let func_raw = aperture.macro_name.as_deref().unwrap_or("");
            let func_lower = func_raw.to_ascii_lowercase();
            let label = if func_lower.is_empty() || func_lower == "drill" {
                info.file.to_ascii_lowercase()
            } else {
                func_lower
            };
            let plated = !label.contains("nonplated") && !label.contains("npth");
            rows.push(DrillToolRow {
                diameter: aperture.params.first().copied().unwrap_or(0.0),
                plated,
                function: func_raw.to_owned(),
                hits: h,
                slots: s,
                file: info.file.clone(),
            });
        }
    }
    rows.sort_by(|a, b| {
        (!a.plated)
            .cmp(&(!b.plated))
            .then_with(|| a.diameter.total_cmp(&b.diameter))
    });
    rows
}
