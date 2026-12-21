//! A cache of finished answers. An answer depends only on the bundle, the
//! request and this crate, so those three are its key. A cache that cannot be
//! read or written costs time, never an answer.

use crate::Command;
use serde_json::Value;
use sha2::{Digest, Sha256};
use std::path::{Path, PathBuf};

/// Raised with every change that can alter an answer.
const REVISION: u32 = 1;

/// Where one answer is kept.
pub struct Entry {
    path: PathBuf,
}

impl Entry {
    /// The entry of `request` on the bundle whose manifest is `manifest`,
    /// which lists the digest of every member.
    #[must_use]
    pub fn new(dir: &Path, manifest: &[u8], command: Command, request: &Value) -> Self {
        let mut hasher = Sha256::new();
        hasher.update(REVISION.to_be_bytes());
        hasher.update(Sha256::digest(manifest));
        hasher.update(command.as_str().as_bytes());
        hasher.update([0]);
        hasher.update(request.to_string().as_bytes());
        let name: String = hasher
            .finalize()
            .iter()
            .map(|b| format!("{b:02x}"))
            .collect();
        Self {
            path: dir.join(format!("layout-{name}.json")),
        }
    }

    /// The kept answer, if there is a whole one.
    #[must_use]
    pub fn read(&self) -> Option<Value> {
        serde_json::from_slice(&std::fs::read(&self.path).ok()?).ok()
    }

    /// Keep `answer`, through a temporary file so that a reader never sees
    /// half of one.
    pub fn write(&self, answer: &Value) {
        let Some(dir) = self.path.parent() else {
            return;
        };
        let temporary = self
            .path
            .with_extension(format!("{}.tmp", std::process::id()));
        let written = std::fs::create_dir_all(dir)
            .and_then(|()| std::fs::write(&temporary, answer.to_string()))
            .and_then(|()| std::fs::rename(&temporary, &self.path));
        if written.is_err() {
            let _ = std::fs::remove_file(&temporary);
        }
    }
}
