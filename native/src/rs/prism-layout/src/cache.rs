//! A cache of finished answers. An answer depends only on the bundle, the
//! request and the build of this program, so those three are its key. A cache
//! that cannot be read or written costs time, never an answer. Nothing is
//! evicted here: whoever owns the directory bounds it, and a hit renews the
//! entry's modification time so that they can tell what is in use.

use crate::{Answer, Cache, Command};
use serde_json::Value;
use sha2::{Digest, Sha256};
use std::path::PathBuf;

/// Where one answer is kept.
pub struct Entry {
    path: PathBuf,
    png: bool,
}

impl Entry {
    /// The entry of `request` on the bundle whose manifest is `manifest`,
    /// which lists the digest of every member.
    #[must_use]
    pub fn new(
        cache: Cache<'_>,
        manifest: &[u8],
        command: Command,
        request: &Value,
        png: bool,
    ) -> Self {
        let mut hasher = Sha256::new();
        for part in [
            cache.build,
            manifest,
            command.as_str().as_bytes(),
            request.to_string().as_bytes(),
            if png { b"png" } else { b"" },
        ] {
            // Digests are of one length, so parts cannot run together.
            hasher.update(Sha256::digest(part));
        }
        let name: String = hasher
            .finalize()
            .iter()
            .map(|b| format!("{b:02x}"))
            .collect();
        Self {
            path: cache.dir.join(format!("layout-{name}.json")),
            png,
        }
    }

    fn png_path(&self) -> PathBuf {
        self.path.with_extension("png")
    }

    /// The kept answer, if there is a whole one.
    #[must_use]
    pub fn read(&self) -> Option<Answer> {
        let document = serde_json::from_slice(&std::fs::read(&self.path).ok()?).ok()?;
        let png = if self.png {
            Some(std::fs::read(self.png_path()).ok()?)
        } else {
            None
        };
        renew(&self.path);
        if self.png {
            renew(&self.png_path());
        }
        Some(Answer { document, png })
    }

    /// Keep `answer`. Its document goes last: an entry is there once that is.
    pub fn write(&self, answer: &Answer) {
        if let Some(png) = &answer.png
            && !store(&self.png_path(), png)
        {
            return;
        }
        store(&self.path, answer.document.to_string().as_bytes());
    }
}

fn renew(path: &std::path::Path) {
    if let Ok(file) = std::fs::File::options().append(true).open(path) {
        let _ = file.set_modified(std::time::SystemTime::now());
    }
}

/// Write through a temporary file, so that a reader never sees half of one.
fn store(path: &std::path::Path, bytes: &[u8]) -> bool {
    let Some(dir) = path.parent() else {
        return false;
    };
    let mut temporary = path.as_os_str().to_owned();
    temporary.push(format!(".{}.tmp", std::process::id()));
    let written = std::fs::create_dir_all(dir)
        .and_then(|()| std::fs::write(&temporary, bytes))
        .and_then(|()| std::fs::rename(&temporary, path));
    if written.is_err() {
        let _ = std::fs::remove_file(&temporary);
    }
    written.is_ok()
}
