---
title: Operate Prism
description: Back up and restore a Prism installation, watch its capacity, and diagnose failed jobs and common faults.
sidebar:
  order: 9
---

This page is the day-to-day runbook: backups, restores, disk and memory, logs
and the faults you are most likely to meet. Upgrades have their own page,
[Upgrade Prism](/KiCAD-Prism/admin/upgrades/).

Run every command from the deployment directory, the one holding `compose.yml`
(release bundle) or `docker-compose.yml` (source build).

## What to keep

Four things hold work you cannot recreate:

| What | Where | Holds |
| --- | --- | --- |
| PostgreSQL | Docker volume `prism-postgres-data` | Users, roles, projects, comments, jobs, audit records and the component catalog. |
| Component files | `data/projects/.kicad-prism/components` | The symbols, footprints and 3D models the catalog points to. |
| Project storage | the rest of `data/projects` | Imported repositories. |
| Git identity | `data/ssh` | The SSH key your Git hosts trust. |

Also keep the environment file, the Caddy data volume (certificate authority
account and certificates; public authorities rate-limit reissuing), the
installer's `generated/` and `sites/`, and `data/secrets` on a source
deployment.

A database dump on its own is not a backup of Prism. Restored without the
component files, every part in the catalog points at a file that is not there.

`data/projects/.kicad-prism` also holds work that exists nowhere else:

| Folder | Holds |
| --- | --- |
| `components` | The library's symbols, footprints and 3D models. |
| `comment-attachments` | Files attached to comments. The comments themselves are in PostgreSQL. |
| `artifacts` | Release Studio's released files and build evidence, beside job outputs that can be rebuilt. |
| `derived/thumbnails` | Project thumbnails, including the ones people uploaded. |
| `git` | Repositories that Prism hosts itself. |
| `sim` | Simulation results and uploaded model files. |
| `validation` | The report files of past library checks. |

Design bundles, library exports and caches are rebuilt on demand.

## Back up

`scripts/prism_backup.py` captures everything above as one consistent set. It is
in the release bundle and in the source checkout, and needs only Python 3 and
Docker.

:::caution
Archives made with the backup tool of v5.4.0-alpha or older do not contain
`artifacts` or `validation`. Take a new backup with the current tool. Always
restore with the current tool too: the older one deletes both folders from the
installation it restores over.
:::

1. Create the archive:

   ```bash
   python3 scripts/prism_backup.py create
   ```

2. Check every file in it against its recorded checksum, and that each packed
   one unpacks without damage:

   ```bash
   python3 scripts/prism_backup.py verify prism-backup-<timestamp>.tar.gz
   ```

3. Encrypt the archive and move it off the host.

`create` first copies project storage while Prism runs. Then it stops `frontend`,
`backend`, `prism-worker` and `catalog-worker`, leaves PostgreSQL running, dumps
the database, copies what changed since, and starts the application again. It
compresses the files after that. The pause makes the database and the files
describe the same moment. Besides stopping and starting the services, it covers
the database dump, one look at every file's size and date, and the keys, so it
grows with the number of files, not their size. The tool prints how long Prism
was stopped. On Windows, run it while nobody works: Prism can fail to replace a
file at the moment the tool reads it, and the sync or upload that does so then
fails. The archive leaves out design bundles, library
exports and caches. After a restore Prism rebuilds them, so
the first 3D view or comparison of a large board is slow.

| Option | Effect |
| --- | --- |
| `--output <path>` | Where to write the archive. Files are staged beside it, so that disk needs free space for twice the size of project storage without its caches, twice the size of the database and 1 GB more. The tool refuses to start with less. Not inside project storage itself. |
| `--quick` | For just before an upgrade. Saves the database, the library, comment attachments, released files, simulation files, library check reports and project thumbnails without a pause. Leaves out project and hosted repositories, SSH keys, the signing key, certificates, job logs and caches, so it restores only over the installation it came from. Refuses to run when a setting keeps attachments or artifacts outside their default folder. |
| `--hot` | Skips the pause, so a repository can be caught in the middle of a change. Don't rely on it for an upgrade, nor as the full backup beside a quick one. |
| `--root <dir>` | The deployment directory, when you run the tool from elsewhere. |
| `--env-file`, `--compose-file` | The environment and Compose files, when the tool cannot find them. |

The tool reads where `data/projects` and `data/ssh` really are from your Compose
files. They must be separate bind mounts inside the deployment directory; a
named volume, a mount elsewhere or one directory inside the other stops the
backup before anything is written.

The archive's manifest records the running images, the Prism release and
commit, the schema versions and a checksum of every file in it. The manifest holds
no secrets. The archive also holds `projects.sha256`, the checksum of each file in
project storage. To check unpacked files against it:

```bash
tar -xzf prism-backup-<timestamp>.tar.gz projects.tar.gz projects.sha256
mkdir unpacked && tar -xzf projects.tar.gz -C unpacked
cd unpacked && sha256sum -c --quiet ../projects.sha256
```

A backup that is killed leaves a folder named `.prism-backup-` and some letters
beside `--output`, as large as project storage, and perhaps a file ending in
`.partial`. Delete both. If it was killed during
the pause, start Prism again with `docker compose start`.

### Back up every night

Prism has no built-in backup schedule. Use cron, or Task Scheduler on Windows, at
a time when nobody works:

1. Run `create` with `--output` on a disk other than the one Prism runs from.
2. Run `verify` on the new archive.
3. Only if that passes, delete the older archives. Keeping the last two is enough
   for most teams.

On Linux, save this as `nightly-backup.sh`, set the two folders, and run it from cron as
a user who may use Docker:

```bash
#!/bin/bash
set -euo pipefail
prism=/path/to/prism
backups=/path/to/backup-disk
archive="$backups/prism-nightly-$(date +%Y%m%d-%H%M%S).tar.gz"
tool() { python3 "$prism/scripts/prism_backup.py" --root "$prism" "$@" >> "$backups/nightly.log" 2>&1; }

if ! tool create --output "$archive" || ! tool verify "$archive"; then
  if [ -e "$archive" ]; then mv -- "$archive" "$archive.failed"; fi
  echo "The Prism backup failed. See $backups/nightly.log, and check that Prism is running." >&2
  exit 1
fi
ls -1t "$backups"/prism-nightly-*.tar.gz | tail -n +3 | while IFS= read -r old; do rm -- "$old"; done
```

```text
30 2 * * * /path/to/nightly-backup.sh
```

It deletes only its own archives, and only after the new one has passed. It prints
something only when the backup fails, which cron then mails to `MAILTO` if the host can
send mail. Otherwise look at `nightly.log` now and then. Delete `.failed` files yourself. On Windows,
run the same commands from Task Scheduler. Docker Desktop starts when someone
signs in, so after a restart no backup runs, and Prism stays down, until then.

Don't let it overlap an upgrade: while the database is being saved, schema changes
wait, and Prism can wait behind them.

A second disk in the same machine survives a failed disk, but not a lost or
stolen machine. Copy an archive to another machine now and then if that matters
to you.

:::caution
The archive contains source repositories, SSH private keys, tokens and the
environment file as it is. Encrypt it and store it away from the host.
:::

On Windows, set `PYTHONUTF8=1` for full output. Docker Desktop keeps volumes
inside its own disk image, so check free space there as well as beside
`--output`.

## Restore

Practise a restore before you need one, on another host or as a
[separate copy beside the live installation](#try-a-restore-beside-the-live-installation).

1. Install the release recorded in the backup into an empty directory.
2. Take the `env` file out of the archive and adapt it to the new host. Do not
   reuse a host name or certificate that the live installation still uses.
3. Start PostgreSQL alone:

   ```bash
   docker compose up -d postgres
   ```

4. Restore the archive:

   ```bash
   python3 scripts/prism_backup.py restore prism-backup-<timestamp>.tar.gz
   ```

   It starts the application when it is done.

5. Sign in, open a project, check comments and a comparison, search the
   Library Manager and place a part in KiCad.

`restore` replaces the database, project storage and SSH keys, and asks before
it does. From a `--quick` archive it replaces only the database, and puts back files
that are missing. Use a tool that knows `--quick`: an older one refuses the archive,
but only after it has stopped Prism. If the archive has no `artifacts` or `validation`, it keeps
the ones already there. It also puts back `data/secrets` and the Caddy data volume when the
archive has them. It leaves the environment file, `generated/` and `sites/`
alone unless you add `--with-config`, which writes the archived `generated/`
and `sites/` over yours. Leave that off when the new host needs a different
name or certificate, and run the installer again instead. `--yes` skips the
question.

`restore` refuses an archive whose schema is newer than the build you restore
into. On an empty database it cannot compare and warns instead; stop and check
before you continue. It unpacks into the deployment directory first, so that
disk needs room for the unpacked archive as well as the data it replaces. It compares
every unpacked file with the archive before it replaces anything, and writes a damaged one again. If
it reports one, check the host's memory and disk: other files written there may be
damaged too.

`restore` stops before it changes anything if the containers of the same Compose
project were started from another folder, because it would replace that installation's
database. Add `--moved` only if you moved the installation to the folder you are in.
After `docker compose down` there are no containers to tell by. `restore` then only
warns that a database exists, so check the project name it prints. A restore that
was killed can be run again. It leaves a `.prism-restore-` folder; delete it.

### Try a restore beside the live installation

This starts a second Prism from a backup on the same machine. It has its own names,
database and files, and no way out to the internet, so that it cannot sync, publish or
call suppliers with the live credentials in the backup. It needs the memory of a second
Prism and disk space for about three times the archive.

1. Make an empty folder outside the live installation. Copy `docker-compose.yml`
   into it, from a bundle `compose.yml` under the name `docker-compose.yml`, and the
   backup's `env` file as `.env`:

   ```bash
   tar -xzOf /path/to/prism-backup-<timestamp>.tar.gz env > .env
   ```

2. In that `.env`, delete `COMPOSE_PROJECT_NAME` and `PRISM_ENV_FILE`, and set
   `PUBLIC_BASE_URL` and `CORS_ORIGINS_STR` to `http://127.0.0.1:18080`. Single
   sign-on cannot work in the copy. If you have no password in Prism, also set
   `PASSWORD_AUTH_ENABLED=true`, `BOOTSTRAP_ADMIN_USERS_STR` to your address and
   `BOOTSTRAP_ADMIN_PASSWORD` to a new one-time password. If sign-in does not last,
   set `SESSION_COOKIE_SECURE=false`, because the copy has no HTTPS.
   `PRISM_WORKER_MEMORY_BUDGET_MIB` below 3328 keeps the workers from starting.
3. Save this as `trial.yml` beside it, with the images the live installation runs
   (`docker compose images` there lists them):

   ```yaml
   name: prism-trial
   services:
     postgres: {container_name: prism-trial-postgres, networks: !override [inside]}
     backend: {container_name: prism-trial-backend, image: "<backend image>", pull_policy: never, ports: !reset [], networks: !override [inside]}
     catalog-worker: {container_name: prism-trial-catalog-worker, image: "<backend image>", pull_policy: never, networks: !override [inside]}
     prism-worker: {container_name: prism-trial-worker, image: "<backend image>", pull_policy: never, networks: !override [inside]}
     frontend: {container_name: prism-trial-frontend, image: "<frontend image>", pull_policy: never, ports: !reset [], networks: !override [inside]}
     door:
       image: caddy:2
       container_name: prism-trial-door
       command: caddy reverse-proxy --from :8080 --to frontend:80
       ports: ["127.0.0.1:18080:8080"]
       networks: [inside, default]
   networks:
     inside: {internal: true}
   ```

4. Check the merged configuration. The name must be `prism-trial`, every folder must be
   inside the trial's, and only `door` may publish a port:

   ```bash
   docker compose -p prism-trial --env-file .env -f docker-compose.yml -f trial.yml config
   ```

5. Restore the full backup, then the quick one if you have a newer one. The project it
   prints must be `prism-trial`; if not, answer no and run `unset COMPOSE_PROJECT_NAME`:

   ```bash
   python3 /path/to/prism_backup.py --root . --env-file .env --compose-file docker-compose.yml --compose-file trial.yml restore /path/to/prism-backup-<timestamp>.tar.gz
   ```

6. Open `http://127.0.0.1:18080` on that machine and check a project, comments with
   pictures, released files and the library.
7. Remove the copy, with its database, from inside the trial folder. Then delete the folder:

   ```bash
   docker compose -p prism-trial --env-file .env -f docker-compose.yml -f trial.yml down -v
   ```

### Restore tracker connections

Code host credentials are stored in the database, encrypted with
`TRACKER_CREDENTIAL_ROOT_KEY`, which lives only in the environment file. A
restored database can decrypt them only with the same key.

1. Put back the environment file from the same backup, or at least the same
   root key and key name, before you start `backend` and `prism-worker`.
2. After the restore, open each connection under **Settings → Code hosts** and
   click **Test connection**.
3. Check that each one shows **Ready** before people publish again.

With a wrong or missing key, local comments stay readable, the encrypted
credentials stay in the database, and the connection settings answer `503`
until the right key is back. Do not delete those credentials or reset the
database to get past it.

Changes that were already being sent when the backup was taken are never resent
blindly. Prism quarantines any whose outcome it cannot confirm, so a restore
does not create duplicate issues.

## Check the logs

```bash
docker compose ps
```

```bash
docker compose logs --tail=200 backend prism-worker catalog-worker
```

For a failed job, note its ID, kind, project or component and attempt logs,
along with the worker log, the Prism release and the project's commit, before
you retry it.

If an import finished but its thumbnail or project details did not, a
`designer` can retry just those steps:

```text
POST /api/projects/{project_id}/import-follow-ups/retry
```

It does not import the project again, and reuses work that is still running.
Design data that failed to build is built again; a step with nothing left to do
is reported as `skipped`.

## Watch capacity

Watch:

- free disk on the host and in Docker;
- growth of the PostgreSQL volume and of `data/projects/.kicad-prism`;
- worker memory on your largest projects;
- jobs that stay queued or keep retrying;
- PostgreSQL connections against its limit.

### Design bundles

Every viewer reads a project's design bundle. An hourly pass on `prism-worker`
keeps the bundles of branch heads, each branch's newest commits, every tagged
commit and every released Release Studio commit, and removes the rest after
`PRISM_DESIGN_BUNDLE_RETENTION_DAYS` without use. It also trims the unpacked
copies to their size caps. Each pass logs a `Design bundle retention:` line with
its counts. The settings are under
[Design bundles](/KiCAD-Prism/admin/configuration/#design-bundles).

Plan about 47 MB per bundled revision of a large board (about 55 MB of
`.kicad_pcb`): twenty prebuilt revisions of one such design take about 1 GB,
plus its unpacked copy.

After a first deployment the worker does not rebuild every project at once. It
queues bundles as slots free up, newest commits first, one project at a time.

A bundle that fails in a KiCad step (zone refill, 3D export, upgrading an older
file) is retried, then marked failed. Viewers show the failure instead of
waiting. The next request after `PRISM_DESIGN_BUNDLE_FAILED_RETRY_SECONDS`
queues it again, and **Regenerate** on the 3D tab retries at once.

If a project's board or schematic can no longer be found through its project
file, set the paths in the project's settings. The next build picks them up.

Do not delete files under `.kicad-prism` by hand. Lower the retention settings
instead.

## Check library files

`scripts/check_catalog_asset_files.py` lists every component file that is
missing or whose content no longer matches the catalog:

```bash
docker compose run --rm --no-deps backend python scripts/check_catalog_asset_files.py
```

It groups problems as `placement_broken` (the released version of an active
part; KiCad placement fails), `history_broken` (older releases and retired
parts) and `draft_only`, and exits `1` while `placement_broken` is not empty.

To recover missing files, add `--restore` and one `--search <dir>` for each
place an exact copy may be, such as a volume backup, the source library or a
KiCad project's `RemoteLibrary` folder. Mount those directories into the
container. The command only reports until you add `--apply`. It writes only
inside the catalog store and never overwrites an existing file.

Daily maintenance moves a replaced, never-released draft STEP file to
`quarantine/` in the catalog store instead of deleting it, and deletes it after
`CATALOG_DRAFT_MODEL_QUARANTINE_DAYS`. Until then, `--restore --apply` moves it
back. Back up `quarantine/` with the rest of the store.

`scripts/report_unpinned_board_models.py` lists board footprints whose 3D model
still points at the shared remote-library folder instead of being embedded, so
a fresh clone of that project opens without it. It only reads. Place such a part
again in KiCad to embed its model.

## Common faults

### The frontend answers 502

Check `/api/health/ready` and the backend log. Usual causes: an invalid OIDC or
session setting (the log names it), PostgreSQL unreachable, or project storage
not writable.

### A release starts with the old version

Check `PRISM_BACKEND_IMAGE` and `PRISM_FRONTEND_IMAGE` in `.env`. Copying an old
environment file during an upgrade copies its old image digests too.

### Imported projects have disappeared

Check that you are in the right deployment directory and that `data/projects`
is mounted. Both the files and the database rows must be there.

### Sign-in loops

Check the OIDC redirect URIs, `PUBLIC_BASE_URL`, `CORS_ORIGINS_STR`, the proxy's
`Host` and `X-Forwarded-Proto` headers, and the server's clock.

### Jobs stay queued

Check that both workers are healthy and reach the same database. Read the worker
logs before you restart anything.

### Issue publishing has stopped

See [Troubleshooting](/KiCAD-Prism/admin/issue-trackers/#troubleshooting) for
issue trackers.

### Release Studio refuses to publish

Check that `GITHUB_TOKEN` or `GITLAB_TOKEN` is set with write access, that the
repository's remote is GitHub or a known GitLab host, and that the tag is not
already used. Tags are never overwritten. See
[Release Studio](/KiCAD-Prism/admin/configuration/#release-studio).

### A part cannot be placed in KiCad

Run the library file check above, and check that
`/.well-known/kicad-remote-provider` shows your public `https://` address.

### The disk is full

Stop imports and generation. Back up PostgreSQL and the component files before
you remove anything. Lower the retention settings rather than deleting
directories.
