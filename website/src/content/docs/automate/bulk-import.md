---
title: Import a code-host organization
description: Import every KiCad repository of a Gitea organization into Prism with a Python script or an AI assistant, skipping the ones already imported.
sidebar:
  order: 10
---

Prism imports one repository at a time. To bring in a whole organization, list its repositories with the code host's own API, CLI or MCP server, then ask Prism to import each one. This page shows the same loop as a Python script and as an AI assistant prompt, using a Gitea organization as the example. GitLab, Forgejo and other hosts work the same way: only the listing call changes.

Prism doesn't connect to a code host to browse it, and it never takes a code-host token from a script or an assistant. It clones with its own SSH key or with the HTTPS tokens an administrator configured.

## Before you start

- You have a [personal access token](/KiCAD-Prism/automate/api-and-tokens/#create-a-personal-access-token) with `api:read` and `design:write`, for an account with the designer or admin role. Those are the roles that can import in the web app.
- Prism can read the repositories. For private repositories on a self-hosted server over HTTPS, an administrator sets `PRISM_GIT_CREDENTIALS` with a token for that server. See [Git credentials](/KiCAD-Prism/admin/configuration/#git-credentials). For SSH, register Prism's key as described in **Settings → Git & SSH**.
- You have a token for the code host that can read the organization's repositories. In Gitea, this is an access token with the `read:organization` and `read:repository` scopes.

:::caution
Keep both tokens out of scripts and prompts. Read them from the environment or a secret store.
:::

## Let Prism read the server

The administrator adds one entry per server to `PRISM_GIT_CREDENTIALS`, and the token in a variable named by the entry:

```env
PRISM_GIT_CREDENTIALS='[{"url_prefix":"https://git.example.test/","token_name":"EXAMPLE_GIT_TOKEN"}]'
```

Restart Prism after changing it. A token is sent only to URLs that start with the prefix, so use the clone URLs Gitea reports (`clone_url`), written the way the prefix is. If a clone fails because Prism has no access, the import fails with the error code `git_access`, and the import dialog's **Grant Prism access** guidance applies.

## Script it with the SDK

Install the [Python SDK](/KiCAD-Prism/automate/sdk-and-cli/), then set the variables the script reads:

```bash
export PRISM_URL=https://prism.example.com
```

```bash
export PRISM_TOKEN=<your Prism token>
```

```bash
export GITEA_URL=https://git.example.test
```

```bash
export GITEA_TOKEN=<your Gitea token>
```

This script lists the organization's repositories through Gitea's REST API, one page at a time, analyzes each one and imports the KiCad projects that aren't registered yet:

```python
import json
import os
import sys
from urllib.request import Request, urlopen

from prism import Client

org = sys.argv[1]
gitea = os.environ["GITEA_URL"].rstrip("/")
headers = {"Authorization": "token " + os.environ["GITEA_TOKEN"]}
prism = Client()


def org_repos():
    page = 1
    while True:
        request = Request(f"{gitea}/api/v1/orgs/{org}/repos?page={page}&limit=50", headers=headers)
        with urlopen(request) as response:
            repos = json.load(response)
        yield from repos
        if not repos:
            return
        page += 1


for repo in org_repos():
    name, url = repo["full_name"], repo["clone_url"]
    if repo["empty"] or repo["archived"]:
        continue
    job = prism.wait_for_job(prism.analyze_repository(body={"url": url})["job_id"])
    if job["status"] != "completed":
        print(f"{name}: analysis {job['status']} ({job.get('error_code')}): {job.get('error_message')}")
        continue
    analysis = job["result_metadata"]["result"]
    done = set(analysis["imported_paths"])
    todo = [p["project_key"] for p in analysis["projects"] if p["project_key"] not in done and p["relative_path"] not in done]
    if not todo:
        print(f"{name}: nothing to import ({len(analysis['projects'])} found)")
        continue
    body = {"url": url, "import_type": analysis["import_type"], "selected_paths": todo, "ref": analysis["ref"]}
    job = prism.wait_for_job(prism.import_project(body=body)["job_id"])
    print(f"{name}: import {job['status']}: {job.get('message') or job.get('error_message')}")
```

Run it with the organization's name:

```bash
python import_org.py my-org
```

How it works:

- `analyze_repository` starts a job that clones the repository without its files and lists the KiCad projects in it. `wait_for_job` returns the finished job, and the list is in `result_metadata.result`.
- A repository can hold several KiCad projects. Each has a `project_key`, which names its directory and its `.kicad_pro` file. Import the keys, not the directories.
- `imported_paths` lists what Prism already has from that repository. The script imports only the rest, so you can run it again after the organization adds a repository. A second run changes nothing for a repository that is fully imported.
- Prism refuses an import that selects nothing new, so the script doesn't call `import_project` when `todo` is empty.
- A repository with no KiCad files completes the analysis with an empty `projects` list. The script reports it as nothing to import.
- Pass `"ref": "<branch>"` to `analyze_repository` to import a branch other than the default one.

## Ask an assistant to do it

Connect the assistant to Prism's [MCP server](/KiCAD-Prism/automate/mcp/) and to the code host's own tools, such as its MCP server or CLI. The first time the assistant calls `import_repository`, Prism asks you to grant `design:write`.

`import_repository` takes the repository's clone URL, plus optionally `projects` (keys or directories to import) and `ref` (a branch). It runs the analysis and the import, waits for both jobs, and answers with the projects it found:

```text
status: imported
repo: board-a
ref: main
type: type2
analyze_job: job-analyze-1
import_job: job-import-1
projects 2
key|path|id|imported
power::power.kicad_pro|power|proj-1|1
main::main.kicad_pro|main|proj-2|1
```

Prompt:

```text
Import the KiCad repositories of the Gitea organization "my-org" into Prism.

1. List the organization's repositories with Gitea's own tools. Read every page.
   Skip empty and archived repositories.
2. For each repository, call Prism's import_repository with its clone URL.
3. Read each result:
   - "status: imported" or "status: already-imported" is done.
   - "status: analyzing" or "status: importing" means the job is still running.
     Call get_job with the job id from the result until it completes, then call
     import_repository for that repository again.
   - "error: no-projects" means the repository has no KiCad files. It is not a failure.
   - "error: git_access" means Prism can't read the repository. Don't retry it and don't
     look for a token. Report the repository and the access help text.
4. Finish with a table: repository, status, projects imported, and any error.
```

The result's statuses:

| Status | Means |
| --- | --- |
| `imported` | The projects listed with `imported` 1 are registered. `id` is the Prism project id of each one this call registered. |
| `already-imported` | Every selected project was registered before. Prism started no import job. |
| `analyzing` | The analysis outlived the call, which waits 90 seconds for both jobs. Follow `analyze_job` with `get_job`, then call the tool again. |
| `importing` | The import outlived the call. Follow `import_job` with `get_job`. Calling the tool again is safe. |

Projects the call left out appear in a `skipped` list with a reason: `already imported`, or `not selected` when `projects` named others.

## What this doesn't do

- Prism doesn't list or watch an organization. A repository added later needs another run.
- Prism doesn't take a code-host token from a script or assistant. Access to private repositories is the administrator's setting.
- An import registers projects at their current head of the branch. It doesn't pick a revision.
