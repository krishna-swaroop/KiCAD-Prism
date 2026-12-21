"""Compact text for the comparison and history tools: ``compare_revisions``, ``get_changes``, ``get_comparison_review``, ``list_revisions``.

A comparison group is identified by its ``id`` (the group id ``add_comment`` can
anchor to), and its ``changes`` are the semantic item ids inside it. A revision is
its full commit hash, spelled as ``get_*`` tools accept it.
"""

from __future__ import annotations

from typing import Any

from app.services.mcp import compact
from app.services.mcp.compact import Output, items


def _compare(arguments: dict[str, Any], structured: dict[str, Any]) -> Output:
    out = Output()
    out.scalar("job_id", structured.get("jobId"))
    out.scalar("status", structured.get("status"))
    out.scalar("link", structured.get("link"))
    return out


compact.renders("compare_revisions", _compare)


def _groups(out: Output, name: str, rows: list[dict[str, Any]], *, changes: bool) -> None:
    header = ["id", "kind", "impact", "section", "title", "refs", "summary"] + (["changes"] if changes else [])
    body = [
        [
            row.get("groupId") or row.get("id"),
            row.get("kind"),
            row.get("impact"),
            row.get("section"),
            row.get("title") if row.get("title") != row.get("summary") else None,
            items(row.get("references") or [], cap=30),
            row.get("summary"),
        ]
        + ([items(row.get("changeIds") or [], cap=12)] if changes else [])
        for row in rows
    ]
    live = [index for index in range(len(header)) if index == 0 or any(not compact.empty(line[index]) for line in body)]
    out.table(name, [header[index] for index in live], [[line[index] for index in live] for line in body])


def _changes(arguments: dict[str, Any], structured: dict[str, Any]) -> Output:
    out = Output()
    out.scalar("job_id", structured.get("jobId"))
    out.scalar("domain", structured.get("domain"))
    rows = [row for row in structured.get("rows") or [] if isinstance(row, dict)]
    _groups(out, "changes", rows, changes=False)
    total = structured.get("total")
    out.blocks[-1].total = total if isinstance(total, int) else None
    out.more = compact.page_more("get_changes", "changes", arguments, structured.get("next"))
    return out


compact.renders("get_changes", _changes)


def _review(arguments: dict[str, Any], structured: dict[str, Any]) -> Output:
    out = Output()
    out.scalar("job_id", structured.get("jobId"))
    out.scalar("domain", structured.get("domain"))
    groups = [row for row in structured.get("groups") or [] if isinstance(row, dict)]
    _groups(out, "groups", groups, changes=True)
    out.more = "get_changes(job_id, domain, limit, cursor) pages the groups"
    return out


compact.renders("get_comparison_review", _review)


def _kicad_changes(entry: Any) -> str:
    if not isinstance(entry, dict):
        return ""
    return ",".join(f"{kind}:{count}" for kind, count in entry.items() if count)


def _revisions(arguments: dict[str, Any], structured: dict[str, Any]) -> Output:
    out = Output()
    out.scalar("head", structured.get("head"))
    out.scalar("resolved", structured.get("resolved_ref_sha"))
    commits = [entry for entry in structured.get("commits") or [] if isinstance(entry, dict)]
    rows = [
        [entry.get("full_hash") or entry.get("hash"), entry.get("author"), entry.get("date"), _kicad_changes(entry.get("kicad_changes")), entry.get("message")]
        for entry in commits
    ]
    keep = [index for index in range(5) if index in (0, 4) or any(not compact.empty(row[index]) for row in rows)]
    header = ["commit", "author", "date", "changes", "message"]
    out.table("commits", [header[index] for index in keep], [[row[index] for index in keep] for row in rows], total=structured.get("total") if structured.get("has_more") else None)
    if structured.get("has_more"):
        out.more = lambda shaped: f"list_revisions(limit={min(200, max(len(commits) * 2, 60))}) reads further back"
    return out


compact.renders("list_revisions", _revisions)
