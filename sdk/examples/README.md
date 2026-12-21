# Examples

Small, copy-paste starting points for automating KiCAD Prism.

| Example | What it does |
| --- | --- |
| [`ci/github-actions/prism-design-review.yml`](ci/github-actions/prism-design-review.yml) | Syncs a project, compares a pull request's base and head, exports the head BOM, and uploads both as artifacts. |
| [`ci/forgejo/prism-design-review.yml`](ci/forgejo/prism-design-review.yml) | The same review on a Forgejo pull request using Forgejo-compatible action sources and artifact upload. |
| [`ci/gitlab/prism-design-review.gitlab-ci.yml`](ci/gitlab/prism-design-review.gitlab-ci.yml) | The same review on a GitLab merge request. |
| [`webhooks/verify_prism_webhook.py`](webhooks/verify_prism_webhook.py) | Verifies `webhook-signature` on an incoming delivery (Standard Webhooks, HMAC-SHA256), with a tiny local receiver. |

The examples print for people and agents with `--compact` (or `prism.compact.render`) and keep `--json` and `--csv` only where a program reads the file.
