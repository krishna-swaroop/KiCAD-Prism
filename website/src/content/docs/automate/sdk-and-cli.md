---
title: Python SDK and CLI
description: Install the kicad-prism package, script Prism from Python, and use the prism command in a terminal or CI.
sidebar:
  order: 3
---

The `kicad-prism` package gives you a Python client for every `/api/v1` operation and a `prism` command for the common tasks. It needs Python 3.10 or newer and nothing beyond the standard library.

## Install

The package isn't on PyPI. Install it from a checkout of the Prism repository:

```bash
pip install ./sdk/python
```

Or straight from GitHub, pinned to a release tag or commit:

```bash
pip install "kicad-prism @ git+https://github.com/krishna-swaroop/KiCAD-Prism@<tag-or-sha>#subdirectory=sdk/python"
```

## Configure

The client and the CLI read two environment variables.

1. Set the address of your Prism server:

   ```bash
   export PRISM_URL=https://prism.example.com
   ```

2. Set a [personal access token](/KiCAD-Prism/automate/api-and-tokens/#create-a-personal-access-token):

   ```bash
   export PRISM_TOKEN=prism_pat_...
   ```

In Python, `Client(base_url, token=...)` takes both explicitly; an argument wins over the environment. A base URL ending in `/api/v1` is accepted too.

## Use the library

Every API operation is a method on `Client`, named after its `operationId` in `/api/v1/openapi.json`. Path parameters are positional, query parameters are keyword-only, and an operation with a JSON body takes `body=`.

```python
from prism import Client, PrismError

prism = Client()  # PRISM_URL and PRISM_TOKEN from the environment

projects = prism.list_projects()
component = prism.get_design_component("my-board", "U3", revision="main")
net = prism.get_design_net("my-board", "/USB_D+")

try:
    prism.get_project_detail("missing")
except PrismError as error:
    print(error.status, error.code, error.detail)
```

The client adds three things the generated methods don't:

- Every write carries a fresh `Idempotency-Key`, so a write is safe to retry. See [Retry a write safely](/KiCAD-Prism/automate/api-and-tokens/#retry-a-write-safely).
- `wait_for_job(job_id, timeout=600, poll=2)` polls a job until it is `completed`, `failed` or `cancelled`, and raises `PrismError` with the code `timeout` if it takes longer than `timeout` seconds.
- `iter_events(after=0)` yields the event log from a cursor, following `next` until the end.

A refused request raises `PrismError` with Prism's `status`, `code` and `detail`.

## Example: export a BOM

This script writes the engineering BOM of one commit to a CSV file. It pins the commit Prism read, so the file always matches one revision.

```python
import csv
import sys

from prism import Client

project_id = sys.argv[1]
revision = sys.argv[2] if len(sys.argv) > 2 else None

prism = Client()
bom = prism.get_project_bom(project_id, commit=revision, assembly="assembly")

with open(f"bom-{bom['commit'][:12]}.csv", "w", newline="") as handle:
    writer = csv.writer(handle)
    writer.writerow(["References", "Quantity", *bom["columns"]])
    for line in bom["lines"]:
        writer.writerow(
            [
                ", ".join(line["references"]),
                line["quantity"],
                *(line["fields"].get(column, "") for column in bom["columns"]),
            ]
        )

print(f"Wrote {len(bom['lines'])} lines at {bom['commit']}")
```

Run it with a project id and, optionally, a commit, branch or tag:

```bash
python export_bom.py my-board v1.2.0
```

`assembly="assembly"` keeps only parts placed in the assembly; `"all"` keeps every line. The CLI's `prism bom --csv` does the same in one command.

## Example: comment on every changed part

This script compares two revisions and leaves one comment on each component a changed review group names. It needs a token with `comments:write`.

```python
import sys

from prism import Client

project_id, base, head = sys.argv[1:4]
prism = Client()

job_id = prism.start_design_compare(project_id, body={"base": base, "head": head})["job_id"]
job = prism.wait_for_job(job_id)
if job["status"] != "completed":
    sys.exit(f"comparison {job['status']}")

review = prism.get_comparison_review(project_id, job_id, domain="sch")
for group in review["groups"]:
    if group["kind"] != "changed":
        continue
    for reference in group["references"]:
        prism.create_anchored_comment(
            project_id,
            body={
                "component": reference,
                "commit": head,
                "content": f"Changed since {base}: {group['title']}. Please check.",
                "commentClass": "question",
            },
        )
```

## Use the CLI

Tables are the default output. Add `--json` to print the API's response instead, or `--compact` for short text (see below).

| Command | Does |
| --- | --- |
| `prism projects list` | lists projects |
| `prism project <id>` | shows one project |
| `prism bom <project> [--revision R] [--assembly all\|assembly] [--csv]` | prints the engineering BOM, or CSV with `--csv` |
| `prism design search <project> <query> [--revision R]` | finds components and nets |
| `prism design component <project> <ref> [--revision R]` | shows a component and its pins |
| `prism design net <project> <name> [--revision R]` | shows a net and its pins |
| `prism comment add <project> (--component REF \| --net NAME \| --sheet PATH) [--commit SHA] [--severity S] [--class C] <text>` | adds a comment anchored to a component, net or sheet |
| `prism comment reply <project> <comment_id> <text>` | replies to a thread |
| `prism comment list <project>` | lists comment threads |
| `prism sync <project> [--wait]` | queues a sync with the remote |
| `prism release build <project> --commit SHA [--config KEY] [--variant V] [--wait]` | queues a Release Studio build of a full 40-character commit |
| `prism compare <project> <base> <head> [--wait]` | compares two revisions; with `--wait`, prints the schematic and PCB review groups |
| `prism supply push-offers <connector> <file> [--replace]` | pushes offers from a JSON file (or `-` for stdin) to a CSV, LCSC or JLCPCB connector; see [Push offers and stock](/KiCAD-Prism/automate/supply-push/) |
| `prism supply push-levels <source> <file>` | pushes the whole stock of a push inventory source from a JSON file |
| `prism systems list`, `show`, `view`, `parts`, `changes`, `addables` | read System Builder systems, when `PRISM_SYSTEMS_ENABLED` is on |
| `prism systems view <system> --harness H` | lists a harness's wires with their cut lengths, and its BOM |
| `prism systems nets <system> <query>`, `trace <system> <board> --net N` | finds a net by its name on any board, or by a wire (`H1-W7`) or patch connector pin (`PC1 12`), and follows it from board to board; `trace <system> --item h1/w7` starts from a wire |
| `prism systems placements <project>` | lists the systems a board is placed in |
| `prism systems mates <component>`, `set-pair`, `datums` | reads or sets how connectors mate |
| `prism systems device <file> [--component ID]` | creates a bought-out device from a JSON file (or `-` for stdin), or replaces the connectors of one that exists |
| `prism systems release-device <component> [--to STAGE] [--note N] [--override REASON]` | moves a device through review to released, as far as your role allows |
| `prism systems create <name>`, `delete <system>` | creates or deletes a system |
| `prism systems apply <system> <plan> [--dry-run] [--etag E]` | applies a JSON file of [ops](/KiCAD-Prism/automate/system-ops/) (or `-` for stdin) to a system's working copy, all or nothing |
| `prism systems ops [op]` | lists the [ops](/KiCAD-Prism/automate/system-ops/) such a file holds, or shows the ones you name with their fields and an example |
| `prism systems export <system> [--label L]` | exports a system as its next revision; `prism systems revisions <system>` lists them |
| `prism systems output <system> <harness> <file> [--revision N] [--paper a4\|a3\|single] [--label connectors\|bundles\|wires] [--label-size small\|large] [--to-scale] [-o FILE]` | downloads a harness's `drawing.pdf` (with `--to-scale`, each bundle in proportion to its length), `formboard.pdf` (1:1, on the paper given), `labels.pdf` (A4 label sheets with QR codes) or `labels.csv` (for a label printer), `continuity.pdf` or `continuity.csv` (what to check on the harness unplugged: what joins, what resistors and diodes read, and what stays open), `wires.csv`, `connectors.csv`, `bom.csv`, `matings.csv` (what plugs into what), `cut-list.csv` (for a cutting machine), `tester.csv` (for a cable tester), or `all.zip` with every file; without `--revision`, the working copy marked as a draft |
| `prism systems bom <system> [--revision N] [-o FILE]` | downloads what to buy and cut for all the system's harnesses together, with feed-throughs and connector savers |
| `prism systems scene <system>` | lists where each board and part sits in 3D |
| `prism systems add-model <system> <file>` | brings in a GLB or STEP file for viewing; an `add-body` edit places it |
| `prism systems assembly <system> [file] [--design NAME] [--follow]` | brings in a CAD assembly to take boards, devices and patch connectors from: a STEP file, or without one the design open in SolidCraft. `--follow` sends it again whenever it changes. **CAD assembly** in Prism's 3D tab then shows its parts and what moved, for you to accept. In SolidCraft, turn on **Preferences > Assistant > Agents through MCP > Let AI agents connect** first |
| `prism systems cad <system> [harness]` | shows where the linked CAD design has things, or a harness's lengths in it |
| `prism systems link <system> [--design NAME] [--read-only] [--once]` | keeps where everything sits in step with an open SolidCraft design. Prism's boards and parts go in as components, and moving one in Prism moves it in SolidCraft. A move in SolidCraft, and any part you add there, shows in Prism's 3D tab for you to accept. In SolidCraft, turn on **Preferences > Assistant > Agents through MCP > Let AI agents connect** first |
| `prism systems link <system> <harness> [--design NAME] [--read-only] [--redraw] [--once]` | keeps a harness and an open SolidCraft design in step. With `--harnesses` instead of a harness, one link does this for every harness of the system in the same design, those added later included. It draws the harness as one 3D sketch with a tube per bundle, starting each end on its connector where Prism knows where that is: from the catalog's connector datum, from the place someone marked on the shape in the 3D tab, or from a board connector's pads. When a part moves, in Prism or in the design, its harness ends go with it and the shape you gave the rest stays. It resizes the tubes when wires change, and shows a bundle's length in Prism once you have moved it, for you to accept. Meanwhile Prism's 3D tab draws the harness along your curves, and keeps them once you accept. Move a leg so that it leaves a bundle somewhere else, or draw a bundle again from other curves, and Prism shows the new branches in Layout for you to accept; your curves stay as you drew them. Shape a bundle in Prism's 3D tab and its curve is drawn again through the same points; if you had changed it in the design too, it waits until you choose in Prism which to keep. A 3D sketch or cable route named after a bundle, such as `B4`, is read too. `--redraw` replaces bundles whose ends have changed. In SolidCraft, turn on **Preferences > Assistant > Agents through MCP > Let AI agents connect** first |
| `prism events [--after N] [--follow]` | prints the event log; `--follow` keeps polling |
| `prism job <id> [--wait]` | shows a job |

## Print less for agents

Agents and logs pay for every token, so the read commands (`projects list`, `bom`, `design search`, `design component`, `design net`, `comment list`, `events`, `job`) can print the compact text the [MCP tools](/KiCAD-Prism/automate/mcp/) answer with: add `--compact`, or set `PRISM_OUTPUT=compact` once for a session (the CLI reads it; the library never does). Compact output is `key: value` lines and `|` tables that say `shown/total`, with one last `more:` line holding the command that continues a cut list. The list commands take `--limit N` (compact mode shows a small page unless you pass one) and `--cursor` for the page after it; `--json` and `--csv` stay complete and win over `--compact`. A script gets the same text with `compact.render("bom", bom, project="my-board")` from `prism.compact`; the `Client` methods still return the full models. In short: agents use `--compact` or MCP, programs use the SDK. `--json` is not indented when standard output is not a terminal.

Some examples:

```bash
prism bom my-board --revision v1.2.0 --assembly assembly --csv > bom.csv
```

```bash
prism comment add my-board --component U3 --severity major "Check the decoupling on this regulator."
```

```bash
git log -1 --format=%B | prism comment add my-board --sheet /Power/ -
```

```bash
prism compare my-board v1.1.0 v1.2.0 --wait --json > comparison.json
```

Behaviour to know:

- A text argument of `-` reads the text from standard input.
- `--severity` is one of `info`, `minor`, `major` or `critical`. `--class` is one of `general`, `observation`, `question` or `task`.
- `prism sync`, `prism release build` and `prism compare` with `--wait` follow the job and exit with status 1 if it fails or is cancelled. `prism job --wait` waits but doesn't change its exit status.
- A refused request exits with status 1 and prints `code: detail` on standard error. A missing `PRISM_URL` exits with status 2.

The write commands need a token with `comments:write` (`comment add`, `comment reply`) or `design:write` (`sync`, `release build`). `compare` only needs `api:read`.
