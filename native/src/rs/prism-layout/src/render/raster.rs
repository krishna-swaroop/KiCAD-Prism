//! The picture as a PNG, for a reader that cannot draw SVG. The renderer
//! reads the very SVG `render-copper` writes, so both show the same thing.
//! Its one font is built in: a host's fonts are never looked at.

use crate::error::LayoutError;
use png::{BitDepth, ColorType, Compression, Encoder, Filter};
use resvg::tiny_skia::{Pixmap, Transform};
use resvg::usvg::{Font, FontData, FontKey, FontResolver, Options, Resolvers, Tree};

/// Geist Mono SemiBold (OFL-1.1): legible at label size, and its glyphs are
/// as wide as the label layout assumes.
static LABEL_FONT: &[u8] = include_bytes!("../../../../../assets/fonts/GeistMono-SemiBold.ttf");

/// The most pixels of one picture.
pub const MAX_PIXELS: u64 = 16_000_000;
/// The least rows worth a thread, and the most threads.
const BAND_ROWS: u32 = 64;
const MAX_BANDS: u32 = 8;

struct LabelFont;

impl FontResolver for LabelFont {
    fn select_font(&self, _: &Font) -> Option<FontKey> {
        Some(FontKey(0))
    }

    fn select_fallback(&self, _: char, _: &Font, _: &[FontKey]) -> Option<FontKey> {
        None
    }

    fn load(&self, _: FontKey) -> Option<FontData> {
        Some(FontData::new(LABEL_FONT, 0))
    }
}

fn failed(what: impl std::fmt::Display) -> LayoutError {
    LayoutError {
        kind: crate::ErrorKind::Internal,
        code: "render-failed",
        message: format!("the picture could not be drawn: {what}"),
    }
}

/// Rows `from..from + rows` as RGB. The background covers the whole picture,
/// so no pixel is transparent.
fn band(tree: &Tree, width: u32, from: u32, rows: u32) -> Option<Vec<u8>> {
    let mut pixels = Pixmap::new(width, rows)?;
    let shift = Transform::from_translate(0.0, -(from as f32));
    resvg::render(tree, shift, &mut pixels.as_mut());
    let mut rgb = Vec::with_capacity(pixels.data().len() / 4 * 3);
    for pixel in pixels.data().as_chunks::<4>().0 {
        rgb.extend_from_slice(&pixel[..3]);
    }
    Some(rgb)
}

/// `svg`, a picture of `width` by `height` pixels, as a PNG file.
pub fn png(svg: &str, width: u32, height: u32) -> Result<Vec<u8>, LayoutError> {
    let resolvers = Resolvers {
        font: &LabelFont,
        ..Resolvers::default()
    };
    let tree = Tree::from_str(svg, &Options::default(), &resolvers).map_err(failed)?;
    let rows = height.div_ceil(MAX_BANDS).max(BAND_ROWS);
    let starts: Vec<u32> = (0..height).step_by(rows as usize).collect();
    let bands = crate::parallel::map(&starts, |from| {
        band(&tree, width, *from, rows.min(height - from))
    });
    let mut out = Vec::new();
    let mut encoder = Encoder::new(&mut out, width, height);
    encoder.set_color(ColorType::Rgb);
    encoder.set_depth(BitDepth::Eight);
    encoder.set_compression(Compression::Fast);
    encoder.set_filter(Filter::Adaptive);
    let mut data = Vec::with_capacity(width as usize * height as usize * 3);
    for rows in bands {
        data.extend(rows.ok_or_else(|| failed("no memory for its pixels"))?);
    }
    let mut writer = encoder.write_header().map_err(failed)?;
    writer.write_image_data(&data).map_err(failed)?;
    writer.finish().map_err(failed)?;
    Ok(out)
}
