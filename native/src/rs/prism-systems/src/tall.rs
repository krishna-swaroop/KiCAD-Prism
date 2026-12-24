//! The parts of a board a bundle has to go round: those that stand well off it, as the boxes
//! round their 3D models.
//!
//! They come from the board's `viewer/models/components.glb`: metres, Y up, a node per part
//! under the root, and the board's underside at zero. Only the glTF's JSON is read, which has
//! the box of every shape.

use crate::out::Bounds;
use crate::pose::Vec3;
use serde::{Deserialize, Serialize};
use std::collections::BTreeMap;
use std::io::Read;

/// Parts that stand less than this off their board are no hindrance, mm.
pub const TALL_MM: f64 = 5.0;
/// More JSON than any board's parts have.
const MAX_JSON_BYTES: u32 = 256 << 20;
/// Deeper than any part's shapes sit.
const MAX_DEPTH: usize = 32;

/// A part, and the box round it in its board's frame but for z, which is from the underside.
#[derive(Clone, Debug, Deserialize, Serialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct TallPart {
    pub name: String,
    #[serde(rename = "boundsMm")]
    pub bounds: Bounds,
}

#[derive(Deserialize)]
struct Gltf {
    #[serde(default)]
    scene: usize,
    #[serde(default)]
    scenes: Vec<Scene>,
    #[serde(default)]
    nodes: Vec<Node>,
    #[serde(default)]
    meshes: Vec<Mesh>,
    #[serde(default)]
    accessors: Vec<Accessor>,
}

#[derive(Deserialize)]
struct Scene {
    #[serde(default)]
    nodes: Vec<usize>,
}

#[derive(Deserialize)]
struct Node {
    name: Option<String>,
    #[serde(default)]
    children: Vec<usize>,
    mesh: Option<usize>,
    matrix: Option<[f64; 16]>,
    translation: Option<Vec3>,
    rotation: Option<[f64; 4]>,
    scale: Option<Vec3>,
}

#[derive(Deserialize)]
struct Mesh {
    #[serde(default)]
    primitives: Vec<Primitive>,
}

#[derive(Deserialize)]
struct Primitive {
    attributes: Attributes,
}

#[derive(Deserialize)]
struct Attributes {
    #[serde(rename = "POSITION")]
    position: Option<usize>,
}

#[derive(Deserialize)]
struct Accessor {
    #[serde(default)]
    min: Vec<f64>,
    #[serde(default)]
    max: Vec<f64>,
}

/// A 4 × 4 matrix by columns.
type Matrix = [f64; 16];

const IDENTITY: Matrix = [
    1.0, 0.0, 0.0, 0.0, 0.0, 1.0, 0.0, 0.0, 0.0, 0.0, 1.0, 0.0, 0.0, 0.0, 0.0, 1.0,
];

fn times(a: &Matrix, b: &Matrix) -> Matrix {
    std::array::from_fn(|i| (0..4).map(|k| a[k * 4 + i % 4] * b[i / 4 * 4 + k]).sum())
}

impl Node {
    fn local(&self) -> Matrix {
        if let Some(matrix) = self.matrix {
            return matrix;
        }
        let [x, y, z, w] = self.rotation.unwrap_or([0.0, 0.0, 0.0, 1.0]);
        let s = self.scale.unwrap_or([1.0; 3]);
        let t = self.translation.unwrap_or([0.0; 3]);
        [
            (1.0 - 2.0 * (y * y + z * z)) * s[0],
            2.0 * (x * y + z * w) * s[0],
            2.0 * (x * z - y * w) * s[0],
            0.0,
            2.0 * (x * y - z * w) * s[1],
            (1.0 - 2.0 * (x * x + z * z)) * s[1],
            2.0 * (y * z + x * w) * s[1],
            0.0,
            2.0 * (x * z + y * w) * s[2],
            2.0 * (y * z - x * w) * s[2],
            (1.0 - 2.0 * (x * x + y * y)) * s[2],
            0.0,
            t[0],
            t[1],
            t[2],
            1.0,
        ]
    }
}

/// Where a corner of a shape is on the board: Z up, mm.
fn on_board(m: &Matrix, p: Vec3) -> Vec3 {
    let at = |row: usize| m[row] * p[0] + m[4 + row] * p[1] + m[8 + row] * p[2] + m[12 + row];
    [at(0), -at(2), at(1)].map(|c| c * 1000.0)
}

impl Gltf {
    fn walk(
        &self,
        index: usize,
        above: &Matrix,
        part: Option<&str>,
        depth: usize,
        found: &mut BTreeMap<String, Bounds>,
    ) {
        let Some(node) = self.nodes.get(index).filter(|_| depth < MAX_DEPTH) else {
            return;
        };
        let here = times(above, &node.local());
        let part = part.or(node.name.as_deref().filter(|_| depth > 0));
        let shapes = node.mesh.and_then(|m| self.meshes.get(m));
        for shape in shapes.iter().flat_map(|m| &m.primitives) {
            let accessor = shape
                .attributes
                .position
                .and_then(|a| self.accessors.get(a));
            let (Some(part), Some([x0, y0, z0]), Some([x1, y1, z1])) = (
                part,
                accessor.map(|a| a.min.as_slice()),
                accessor.map(|a| a.max.as_slice()),
            ) else {
                continue;
            };
            let bounds = found.entry(part.to_owned()).or_insert(Bounds::EMPTY);
            for corner in 0..8 {
                let pick = |bit: usize, low: f64, high: f64| {
                    if corner >> bit & 1 == 0 { low } else { high }
                };
                let p = on_board(
                    &here,
                    [pick(0, *x0, *x1), pick(1, *y0, *y1), pick(2, *z0, *z1)],
                );
                *bounds = bounds.with(&Bounds {
                    min_mm: p,
                    max_mm: p,
                });
            }
        }
        for child in &node.children {
            self.walk(*child, &here, part, depth + 1, found);
        }
    }
}

/// The tall parts in a board's `components.glb`, by name.
pub fn tall_parts(mut glb: impl Read) -> Result<Vec<TallPart>, String> {
    let mut head = [0_u8; 20];
    glb.read_exact(&mut head)
        .map_err(|e| format!("not a GLB file: {e}"))?;
    let length = u32::from_le_bytes([head[12], head[13], head[14], head[15]]);
    if &head[..4] != b"glTF" || &head[16..] != b"JSON" || length > MAX_JSON_BYTES {
        return Err("not a GLB file".to_owned());
    }
    let mut json = Vec::new();
    glb.take(u64::from(length))
        .read_to_end(&mut json)
        .map_err(|e| format!("the GLB file ends early: {e}"))?;
    let gltf: Gltf =
        serde_json::from_slice(&json).map_err(|e| format!("the GLB file cannot be read: {e}"))?;
    let mut found = BTreeMap::new();
    for root in gltf.scenes.get(gltf.scene).iter().flat_map(|s| &s.nodes) {
        gltf.walk(*root, &IDENTITY, None, 0, &mut found);
    }
    let round = |c: f64| (c * 100.0).round() / 100.0 + 0.0;
    Ok(found
        .into_iter()
        .filter(|(_, b)| b.max_mm[2] > TALL_MM || b.min_mm[2] < -TALL_MM)
        .map(|(name, b)| TallPart {
            name,
            bounds: Bounds {
                min_mm: b.min_mm.map(round),
                max_mm: b.max_mm.map(round),
            },
        })
        .collect())
}

#[cfg(test)]
mod tests {
    use super::*;

    fn glb(json: &serde_json::Value) -> Vec<u8> {
        let text = json.to_string();
        let mut file = b"glTF\x02\0\0\0\0\0\0\0".to_vec();
        file.extend(u32::try_from(text.len()).unwrap().to_le_bytes());
        file.extend(b"JSON");
        file.extend(text.as_bytes());
        file
    }

    #[test]
    fn a_part_is_the_box_round_its_shapes_on_the_board() {
        // A unit cube in metres, shrunk to 10 × 20 × 30 mm. KiCad's page has Y down, so glTF's Z is.
        let file = glb(&serde_json::json!({
            "scene": 0, "scenes": [{ "nodes": [0] }],
            "nodes": [
                { "children": [1, 3] },
                { "name": "J1", "children": [2], "translation": [0.1, 0.0016, 0.05] },
                { "name": "body", "mesh": 0, "scale": [0.01, 0.02, 0.03] },
                { "name": "R1", "mesh": 0, "scale": [0.001, 0.001, 0.001] },
            ],
            "meshes": [{ "primitives": [{ "attributes": { "POSITION": 0 } }] }],
            "accessors": [{ "min": [0, 0, 0], "max": [1, 1, 1] }],
        }));
        let expected = TallPart {
            name: "J1".to_owned(),
            bounds: Bounds {
                min_mm: [100.0, -80.0, 1.6],
                max_mm: [110.0, -50.0, 21.6],
            },
        };
        assert_eq!(tall_parts(file.as_slice()), Ok(vec![expected]));
        assert!(tall_parts(&b"no such file"[..]).is_err());
    }

    #[test]
    fn a_turned_shape_keeps_its_box() {
        let half = std::f64::consts::FRAC_1_SQRT_2;
        let file = glb(&serde_json::json!({
            "scenes": [{ "nodes": [0] }],
            "nodes": [
                { "children": [1] },
                { "name": "C1", "mesh": 0, "rotation": [0.0, 0.0, half, half] },
            ],
            "meshes": [{ "primitives": [{ "attributes": { "POSITION": 0 } }] }],
            "accessors": [{ "min": [0, 0, 0], "max": [0.012, 0.002, 0.003] }],
        }));
        // Lying along X, it stands up when turned a quarter about glTF's Z.
        let found = tall_parts(file.as_slice()).unwrap();
        assert_eq!(found[0].bounds.max_mm, [0.0, 0.0, 12.0]);
        assert_eq!(found[0].bounds.min_mm, [-2.0, -3.0, 0.0]);
    }
}
