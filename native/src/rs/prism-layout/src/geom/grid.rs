//! A uniform grid over item extents: the spatial index of every query.

use super::BBox;

/// Items covering more cells than this are kept in one always-checked list,
/// so that a board-sized zone fill does not fill every cell.
const LARGE_CELLS: usize = 64;
const MAX_SIDE: usize = 512;

/// A grid over `(id, extent)` items.
#[derive(Debug, Default)]
pub struct Grid {
    bounds: Option<BBox>,
    cell: f64,
    columns: usize,
    rows: usize,
    cells: Vec<Vec<u32>>,
    large: Vec<u32>,
    items: Vec<(u32, BBox)>,
}

impl Grid {
    /// Index `items`; `id`s are returned by queries.
    #[must_use]
    pub fn build(items: Vec<(u32, BBox)>) -> Self {
        let mut bounds = BBox::empty();
        for (_, item) in &items {
            bounds.include_box(item);
        }
        if bounds.is_empty() {
            return Self::default();
        }
        let area = (bounds.width() * bounds.height()).max(1.0);
        let cell = (area / items.len().max(1) as f64).sqrt().clamp(0.25, 8.0) * 1.5;
        let columns = ((bounds.width() / cell).ceil() as usize).clamp(1, MAX_SIDE);
        let rows = ((bounds.height() / cell).ceil() as usize).clamp(1, MAX_SIDE);
        let cell = (bounds.width() / columns as f64)
            .max(bounds.height() / rows as f64)
            .max(1.0e-3);
        let mut grid = Self {
            bounds: Some(bounds),
            cell,
            columns,
            rows,
            cells: vec![Vec::new(); columns * rows],
            large: Vec::new(),
            items,
        };
        for position in 0..grid.items.len() {
            grid.insert(position);
        }
        grid
    }

    fn insert(&mut self, position: usize) {
        let extent = self.items[position].1;
        let (x0, x1, y0, y1) = self.range(&extent);
        let local = position as u32;
        if (x1 - x0 + 1) * (y1 - y0 + 1) > LARGE_CELLS {
            self.large.push(local);
            return;
        }
        for row in y0..=y1 {
            for column in x0..=x1 {
                self.cells[row * self.columns + column].push(local);
            }
        }
    }

    fn range(&self, extent: &BBox) -> (usize, usize, usize, usize) {
        let origin = self.bounds.map_or((0.0, 0.0), |b| (b.min_x, b.min_y));
        let index = |value: f64, base: f64, limit: usize| {
            (((value - base) / self.cell).floor().max(0.0) as usize).min(limit - 1)
        };
        (
            index(extent.min_x, origin.0, self.columns),
            index(extent.max_x, origin.0, self.columns),
            index(extent.min_y, origin.1, self.rows),
            index(extent.max_y, origin.1, self.rows),
        )
    }

    /// The ids of items whose extent meets `query`, ascending.
    #[must_use]
    pub fn query(&self, query: &BBox) -> Vec<u32> {
        let Some(bounds) = self.bounds else {
            return Vec::new();
        };
        if !bounds.intersects(query) {
            return Vec::new();
        }
        let (x0, x1, y0, y1) = self.range(query);
        let mut found = Vec::new();
        if (x1 - x0 + 1) * (y1 - y0 + 1) >= self.items.len() {
            found.extend(0..self.items.len() as u32);
        } else {
            for row in y0..=y1 {
                for column in x0..=x1 {
                    found.extend_from_slice(&self.cells[row * self.columns + column]);
                }
            }
            found.extend_from_slice(&self.large);
            found.sort_unstable();
            found.dedup();
        }
        let mut ids: Vec<u32> = found
            .into_iter()
            .filter_map(|local| {
                let (id, extent) = self.items[local as usize];
                extent.intersects(query).then_some(id)
            })
            .collect();
        ids.sort_unstable();
        ids
    }

    /// The extent of everything indexed.
    #[must_use]
    pub fn bounds(&self) -> Option<BBox> {
        self.bounds
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn a_query_returns_exactly_the_intersecting_items() {
        let mut items: Vec<(u32, BBox)> = (0..200)
            .map(|i| {
                (
                    i,
                    BBox::from_xywh(f64::from(i % 20), f64::from(i / 20), 0.5, 0.5),
                )
            })
            .collect();
        items.push((999, BBox::from_xywh(0.0, 0.0, 20.0, 10.0)));
        let grid = Grid::build(items.clone());
        let query = BBox::from_xywh(3.1, 2.1, 1.2, 0.2);
        let expected: Vec<u32> = items
            .iter()
            .filter(|(_, b)| b.intersects(&query))
            .map(|(id, _)| *id)
            .collect();
        assert_eq!(grid.query(&query), expected);
    }
}
