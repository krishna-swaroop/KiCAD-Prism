//! Running independent producer stages side by side.
//!
//! Only stages that read the source and return a value run concurrently;
//! emission stays sequential, so output is byte-identical whatever the
//! scheduling. On `wasm32`, which has no threads here, stages run in order.

/// Run `background` alongside `foreground` and return both results.
pub(crate) fn join<F, B, RF, RB>(foreground: F, background: B) -> (RF, RB)
where
    F: FnOnce() -> RF,
    B: FnOnce() -> RB + Send,
    RB: Send,
{
    #[cfg(not(target_arch = "wasm32"))]
    {
        std::thread::scope(|scope| {
            let handle = scope.spawn(background);
            let foreground = foreground();
            let background = handle
                .join()
                .unwrap_or_else(|panic| std::panic::resume_unwind(panic));
            (foreground, background)
        })
    }
    #[cfg(target_arch = "wasm32")]
    {
        let background = background();
        (foreground(), background)
    }
}

/// Map `items` in order, splitting across up to 4 worker threads when
/// `items.len() >= min_parallel` on non-wasm targets.
pub(crate) fn map_in_order<T, U, F>(items: &[T], min_parallel: usize, f: F) -> Vec<U>
where
    T: Sync,
    U: Send,
    F: Fn(&T) -> U + Sync,
{
    #[cfg(not(target_arch = "wasm32"))]
    {
        if items.len() >= min_parallel {
            let workers = std::thread::available_parallelism()
                .map_or(1, std::num::NonZero::get)
                .clamp(1, 4)
                .min(items.len());
            if workers > 1 {
                let chunk_size = items.len().div_ceil(workers);
                let mut out = Vec::with_capacity(items.len());
                std::thread::scope(|scope| {
                    let handles: Vec<_> = items
                        .chunks(chunk_size)
                        .map(|chunk| {
                            let f = &f;
                            scope.spawn(move || chunk.iter().map(f).collect::<Vec<U>>())
                        })
                        .collect();
                    for handle in handles {
                        let part = handle
                            .join()
                            .unwrap_or_else(|panic| std::panic::resume_unwind(panic));
                        out.extend(part);
                    }
                });
                return out;
            }
        }
    }
    let _ = min_parallel;
    items.iter().map(f).collect()
}
