"""Design Comparison review queue route, sidecar serving, ETag/304, and fixture parity."""

from __future__ import annotations

import hashlib
import json
from pathlib import Path
from types import SimpleNamespace
from unittest import mock

import pytest
from fastapi import FastAPI, HTTPException
from fastapi.testclient import TestClient

from app.api import design_compare_review as api
from app.core.security import require_viewer
from app.services.design_query.review_groups import REVIEW_GROUPS_VERSION, review_groups

FIXTURE_DIR = Path(__file__).resolve().parents[2] / "fixtures" / "review-groups"


class _User:
    def __init__(self, role: str = "viewer") -> None:
        self.email = "viewer@example.com"
        self.name = "Viewer"
        self.role = role


def _make_client() -> TestClient:
    app = FastAPI()
    app.include_router(api.router, prefix="/api/projects")
    app.dependency_overrides[require_viewer] = _User
    return TestClient(app, raise_server_exceptions=False)


def _write_sidecar(root: Path, name: str, payload: object) -> tuple[str, Path]:
    raw = json.dumps(payload, separators=(",", ":"), ensure_ascii=False).encode("utf-8")
    digest = hashlib.sha256(raw).hexdigest()
    path = root / f"{name}-{digest[:12]}.json"
    path.write_bytes(raw)
    return digest, path


class _FakeStore:
    def __init__(self, paths: dict[str, Path]) -> None:
        self._paths = paths

    def contains(self, object_path: str) -> Path | None:
        return self._paths.get(object_path)


# --------------------------------------------------------------- fixture parity


def test_python_review_groups_matches_shared_fixture() -> None:
    input_doc = json.loads((FIXTURE_DIR / "input.json").read_text(encoding="utf-8"))
    expected = json.loads((FIXTURE_DIR / "expected.json").read_text(encoding="utf-8"))
    assert review_groups(input_doc, "sch") == expected["sch"]
    assert review_groups(input_doc, "pcb") == expected["pcb"]


# --------------------------------------------------------- precomputed sidecars


def test_precomputed_sidecar_serves_200_and_304_without_legacy_computation(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    sch_groups = [
        {
            "id": "schematic:components:part>1k~>10k~",
            "kind": "changed",
            "title": "1k → 10k",
            "summary": "Value: 1k → 10k",
            "impact": "assembly",
            "section": "components",
            "changeIds": ["c-1", "c-2"],
            "references": ["R2", "R10"],
        }
    ]
    digest, sidecar_path = _write_sidecar(tmp_path, "reviewSch", sch_groups)
    manifest = {
        "schema": api.V2_MANIFEST_SCHEMA,
        "sidecars": {
            "reviewSch": {
                "digest": digest,
                "sizeBytes": sidecar_path.stat().st_size,
                "mediaType": "application/json",
                "groupsVersion": api.REVIEW_GROUPS_VERSION,
            },
        },
    }
    store = _FakeStore({"obj/reviewSch": sidecar_path})
    monkeypatch.setattr(api, "get_project_for_role_or_404", lambda pid, role: SimpleNamespace(id=pid))
    monkeypatch.setattr(
        api.design_compare_service,
        "get_job_status",
        lambda jid: {"job_id": jid, "project_id": "p1", "status": "completed"},
    )
    monkeypatch.setattr(api.design_compare_service, "get_job_result", lambda jid: manifest)
    monkeypatch.setattr(
        api.design_compare_service,
        "get_job_sidecar",
        lambda jid, d: {"object_path": "obj/reviewSch"} if d == digest else None,
    )
    monkeypatch.setattr(api.job_artifacts, "store", store)
    # Must never fall back to Python review_groups when precomputed sidecar is valid.
    monkeypatch.setattr(
        api,
        "review_groups",
        mock.Mock(side_effect=AssertionError("legacy review_groups must not run on fast path")),
    )

    client = _make_client()
    first = client.get("/api/projects/p1/design-compare/job-1/review", params={"domain": "sch"})
    assert first.status_code == 200
    assert first.headers["etag"] == f'"{digest}"'
    assert first.headers["cache-control"] == "private, max-age=300"
    assert first.json() == {"jobId": "job-1", "domain": "sch", "groups": sch_groups}

    # Conditional 304 validates the precomputed sidecar without touching legacy review_groups.
    second = client.get(
        "/api/projects/p1/design-compare/job-1/review",
        params={"domain": "sch"},
        headers={"If-None-Match": f'"{digest}"'},
    )
    assert second.status_code == 304
    assert second.headers["etag"] == f'"{digest}"'
    assert second.headers["cache-control"] == "private, max-age=300"
    assert second.content == b""


_STALE_SIDECAR_GROUPS = [
    {
        "id": "schematic:components:stale",
        "kind": "changed",
        "title": "from an older grouping",
        "summary": "",
        "impact": "assembly",
        "section": "components",
        "changeIds": ["gone"],
        "references": [],
    }
]


def _serve_job(
    monkeypatch: pytest.MonkeyPatch, tmp_path: Path, review_metadata: dict[str, object] | None
) -> tuple[str, dict[str, object]]:
    """A job whose reviewSch sidecar is stale-able, plus real tabs for the Python port."""

    review_digest, review_path = _write_sidecar(tmp_path, "reviewSch", _STALE_SIDECAR_GROUPS)
    sch_digest, sch_path = _write_sidecar(
        tmp_path,
        "schematic",
        {
            "changes": [
                {
                    "id": "sch-1",
                    "domain": "schematic",
                    "kind": "changed",
                    "category": "components",
                    "objectKind": "symbol",
                    "reference": "R7",
                    "fields": {"Value": {"old": "1k", "new": "4.7k"}},
                }
            ]
        },
    )
    pcb_digest, pcb_path = _write_sidecar(tmp_path, "pcb", {"changes": []})
    bom_digest, bom_path = _write_sidecar(tmp_path, "bom", {"changes": []})
    sidecars: dict[str, object] = {
        "schematic": {"digest": sch_digest},
        "pcb": {"digest": pcb_digest},
        "bom": {"digest": bom_digest},
    }
    if review_metadata is not None:
        sidecars["reviewSch"] = {"digest": review_digest, **review_metadata}
    manifest = {"schema": api.V2_MANIFEST_SCHEMA, "sidecars": sidecars}
    paths = {review_digest: review_path, sch_digest: sch_path, pcb_digest: pcb_path, bom_digest: bom_path}
    monkeypatch.setattr(api, "get_project_for_role_or_404", lambda pid, role: SimpleNamespace(id=pid))
    monkeypatch.setattr(
        api.design_compare_service,
        "get_job_status",
        lambda jid: {"job_id": jid, "project_id": "p1", "status": "completed"},
    )
    monkeypatch.setattr(api.design_compare_service, "get_job_result", lambda jid: manifest)
    monkeypatch.setattr(
        api.design_compare_service,
        "get_job_sidecar",
        lambda jid, d: {"object_path": d} if d in paths else None,
    )
    monkeypatch.setattr(api.job_artifacts, "store", _FakeStore(paths))
    return review_digest, paths


@pytest.mark.parametrize(
    "review_metadata",
    [
        pytest.param({}, id="absent"),
        pytest.param({"groupsVersion": api.REVIEW_GROUPS_VERSION - 1}, id="older"),
        pytest.param({"groupsVersion": api.REVIEW_GROUPS_VERSION + 1}, id="newer"),
        pytest.param({"groupsVersion": str(api.REVIEW_GROUPS_VERSION)}, id="string"),
        pytest.param({"groupsVersion": True}, id="bool"),
    ],
)
def test_sidecar_from_another_grouping_version_is_ignored(
    review_metadata: dict[str, object], tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    review_digest, _paths = _serve_job(monkeypatch, tmp_path, review_metadata)
    client = _make_client()
    for headers in ({}, {"If-None-Match": f'"{review_digest}"'}):
        resp = client.get(
            "/api/projects/p1/design-compare/job-stale/review", params={"domain": "sch"}, headers=headers
        )
        assert resp.status_code == 200
        groups = resp.json()["groups"]
        assert [group["references"] for group in groups] == [["R7"]]
        assert resp.headers["etag"] != f'"{review_digest}"'


def test_sidecar_of_the_current_grouping_version_is_served_with_its_digest(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    review_digest, _paths = _serve_job(monkeypatch, tmp_path, {"groupsVersion": api.REVIEW_GROUPS_VERSION})
    client = _make_client()
    first = client.get("/api/projects/p1/design-compare/job-fresh/review", params={"domain": "sch"})
    assert first.status_code == 200
    assert first.headers["etag"] == f'"{review_digest}"'
    assert first.json()["groups"] == _STALE_SIDECAR_GROUPS
    second = client.get(
        "/api/projects/p1/design-compare/job-fresh/review",
        params={"domain": "sch"},
        headers={"If-None-Match": f'"{review_digest}"'},
    )
    assert second.status_code == 304


def test_grouping_version_is_pinned_to_the_shared_fixture() -> None:
    """The Rust constant is pinned to the same file in its own test."""

    pinned = int((FIXTURE_DIR / "groups-version.txt").read_text(encoding="utf-8").strip())
    assert pinned == REVIEW_GROUPS_VERSION


def test_corrupt_precomputed_sidecar_falls_back_to_legacy_computation(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    bad_path = tmp_path / "corrupt.json"
    bad_path.write_text("{not-json", encoding="utf-8")
    bad_digest = hashlib.sha256(b"{not-json").hexdigest()

    sch_digest, sch_path = _write_sidecar(
        tmp_path,
        "schematic",
        {
            "changes": [
                {
                    "id": "sch-1",
                    "domain": "schematic",
                    "kind": "changed",
                    "category": "components",
                    "objectKind": "symbol",
                    "reference": "R2",
                    "fields": {"Value": {"old": "1k", "new": "2k"}},
                }
            ]
        },
    )
    pcb_digest, pcb_path = _write_sidecar(tmp_path, "pcb", {"changes": []})
    bom_digest, bom_path = _write_sidecar(tmp_path, "bom", {"changes": []})

    manifest = {
        "schema": api.V2_MANIFEST_SCHEMA,
        "sidecars": {
            "reviewSch": {"digest": bad_digest, "groupsVersion": api.REVIEW_GROUPS_VERSION},
            "schematic": {"digest": sch_digest},
            "pcb": {"digest": pcb_digest},
            "bom": {"digest": bom_digest},
        },
    }
    paths = {
        bad_digest: bad_path,
        sch_digest: sch_path,
        pcb_digest: pcb_path,
        bom_digest: bom_path,
    }
    monkeypatch.setattr(api, "get_project_for_role_or_404", lambda pid, role: SimpleNamespace(id=pid))
    monkeypatch.setattr(
        api.design_compare_service,
        "get_job_status",
        lambda jid: {"job_id": jid, "project_id": "p1", "status": "completed"},
    )
    monkeypatch.setattr(api.design_compare_service, "get_job_result", lambda jid: manifest)
    monkeypatch.setattr(
        api.design_compare_service,
        "get_job_sidecar",
        lambda jid, d: {"object_path": d} if d in paths else None,
    )
    monkeypatch.setattr(api.job_artifacts, "store", _FakeStore(paths))

    client = _make_client()
    resp = client.get("/api/projects/p1/design-compare/job-corrupt/review", params={"domain": "sch"})
    assert resp.status_code == 200
    body = resp.json()
    assert len(body["groups"]) == 1
    assert body["groups"][0]["references"] == ["R2"]
    assert resp.headers["etag"] != f'"{bad_digest}"'

    # Even with matching If-None-Match for the corrupt sidecar digest, must NOT return bogus 304.
    resp_matching = client.get(
        "/api/projects/p1/design-compare/job-corrupt/review",
        params={"domain": "sch"},
        headers={"If-None-Match": f'"{bad_digest}"'},
    )
    assert resp_matching.status_code == 200
    assert resp_matching.json() == body
    assert resp_matching.headers["etag"] == resp.headers["etag"]

    # Wildcard If-None-Match falls back and returns 304 with the valid recomputed ETag, not bad_digest.
    resp_wildcard = client.get(
        "/api/projects/p1/design-compare/job-corrupt/review",
        params={"domain": "sch"},
        headers={"If-None-Match": "*"},
    )
    assert resp_wildcard.status_code == 304
    assert resp_wildcard.headers["etag"] == resp.headers["etag"]
    assert resp_wildcard.headers["etag"] != f'"{bad_digest}"'


@pytest.mark.parametrize("bad_payload", [[123], [{"id": "x"}]])
def test_schema_invalid_precomputed_sidecar_falls_back_without_500(
    bad_payload: list[object], tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    bad_digest, bad_path = _write_sidecar(tmp_path, "reviewSchBad", bad_payload)
    sch_digest, sch_path = _write_sidecar(
        tmp_path,
        "schematic",
        {
            "changes": [
                {
                    "id": "sch-1",
                    "domain": "schematic",
                    "kind": "changed",
                    "category": "components",
                    "objectKind": "symbol",
                    "reference": "R7",
                    "fields": {"Value": {"old": "1k", "new": "4.7k"}},
                }
            ]
        },
    )
    pcb_digest, pcb_path = _write_sidecar(tmp_path, "pcb", {"changes": []})
    bom_digest, bom_path = _write_sidecar(tmp_path, "bom", {"changes": []})

    manifest = {
        "schema": api.V2_MANIFEST_SCHEMA,
        "sidecars": {
            "reviewSch": {"digest": bad_digest, "groupsVersion": api.REVIEW_GROUPS_VERSION},
            "schematic": {"digest": sch_digest},
            "pcb": {"digest": pcb_digest},
            "bom": {"digest": bom_digest},
        },
    }
    paths = {
        bad_digest: bad_path,
        sch_digest: sch_path,
        pcb_digest: pcb_path,
        bom_digest: bom_path,
    }
    monkeypatch.setattr(api, "get_project_for_role_or_404", lambda pid, role: SimpleNamespace(id=pid))
    monkeypatch.setattr(
        api.design_compare_service,
        "get_job_status",
        lambda jid: {"job_id": jid, "project_id": "p1", "status": "completed"},
    )
    monkeypatch.setattr(api.design_compare_service, "get_job_result", lambda jid: manifest)
    monkeypatch.setattr(
        api.design_compare_service,
        "get_job_sidecar",
        lambda jid, d: {"object_path": d} if d in paths else None,
    )
    monkeypatch.setattr(api.job_artifacts, "store", _FakeStore(paths))

    client = _make_client()
    for headers in ({}, {"If-None-Match": f'"{bad_digest}"'}):
        resp = client.get(
            "/api/projects/p1/design-compare/job-bad-schema/review",
            params={"domain": "sch"},
            headers=headers,
        )
        assert resp.status_code == 200
        body = resp.json()
        assert len(body["groups"]) == 1
        assert body["groups"][0]["references"] == ["R7"]
        assert resp.headers["etag"] != f'"{bad_digest}"'


def test_corrupt_fallback_schematic_sidecar_returns_409_not_500(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    bad_sch_path = tmp_path / "schematic-corrupt.json"
    bad_sch_path.write_text("{truncated", encoding="utf-8")
    bad_sch_digest = hashlib.sha256(b"{truncated").hexdigest()
    pcb_digest, pcb_path = _write_sidecar(tmp_path, "pcb", {"changes": []})
    bom_digest, bom_path = _write_sidecar(tmp_path, "bom", {"changes": []})

    manifest = {
        "schema": api.V2_MANIFEST_SCHEMA,
        "sidecars": {
            "schematic": {"digest": bad_sch_digest},
            "pcb": {"digest": pcb_digest},
            "bom": {"digest": bom_digest},
        },
    }
    paths = {bad_sch_digest: bad_sch_path, pcb_digest: pcb_path, bom_digest: bom_path}
    monkeypatch.setattr(api, "get_project_for_role_or_404", lambda pid, role: SimpleNamespace(id=pid))
    monkeypatch.setattr(
        api.design_compare_service,
        "get_job_status",
        lambda jid: {"job_id": jid, "project_id": "p1", "status": "completed"},
    )
    monkeypatch.setattr(api.design_compare_service, "get_job_result", lambda jid: manifest)
    monkeypatch.setattr(
        api.design_compare_service,
        "get_job_sidecar",
        lambda jid, d: {"object_path": d} if d in paths else None,
    )
    monkeypatch.setattr(api.job_artifacts, "store", _FakeStore(paths))

    client = _make_client()
    for headers in ({}, {"If-None-Match": "*"}):
        resp = client.get(
            "/api/projects/p1/design-compare/job-corrupt-sch/review",
            params={"domain": "sch"},
            headers=headers,
        )
        assert resp.status_code == 409
        assert resp.json()["detail"] == "comparison-not-ready"


# -------------------------------------------------------------- legacy fallback


def test_inline_legacy_result_computes_with_references_and_etag_304(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    inline_result = {
        "schema": api.RESULT_SCHEMA,
        "schematic": {
            "changes": [
                {
                    "id": "sch-r10",
                    "domain": "schematic",
                    "kind": "changed",
                    "category": "components",
                    "objectKind": "symbol",
                    "reference": "R10",
                    "fields": {"Value": {"old": "10k", "new": "4.7k"}},
                },
                {
                    "id": "sch-r2",
                    "domain": "schematic",
                    "kind": "changed",
                    "category": "components",
                    "objectKind": "symbol",
                    "reference": "R2",
                    "fields": {"Value": {"old": "10k", "new": "4.7k"}},
                },
            ]
        },
        "pcb": {"changes": []},
        "bom": {"changes": []},
    }
    monkeypatch.setattr(api, "get_project_for_role_or_404", lambda pid, role: SimpleNamespace(id=pid))
    monkeypatch.setattr(
        api.design_compare_service,
        "get_job_status",
        lambda jid: {"job_id": jid, "project_id": "p1", "status": "completed"},
    )
    monkeypatch.setattr(api.design_compare_service, "get_job_result", lambda jid: inline_result)

    client = _make_client()
    first = client.get("/api/projects/p1/design-compare/job-legacy/review", params={"domain": "sch"})
    assert first.status_code == 200
    etag = first.headers["etag"]
    assert etag.startswith('"') and etag.endswith('"')
    assert first.headers["cache-control"] == "private, max-age=300"
    body = first.json()
    assert len(body["groups"]) == 1
    assert body["groups"][0]["references"] == ["R2", "R10"]

    second = client.get(
        "/api/projects/p1/design-compare/job-legacy/review",
        params={"domain": "sch"},
        headers={"If-None-Match": etag},
    )
    assert second.status_code == 304
    assert second.headers["etag"] == etag


# -------------------------------------------- auth & readiness before ETag/304


def test_if_none_match_wildcard_never_bypasses_auth_404_or_409(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    client = _make_client()

    # 1. Hidden/missing project -> 404 even with If-None-Match: *
    def deny_project(pid: str, role: str) -> None:
        raise HTTPException(status_code=404, detail="Project not found")

    monkeypatch.setattr(api, "get_project_for_role_or_404", deny_project)
    resp = client.get(
        "/api/projects/secret/design-compare/job-1/review",
        params={"domain": "sch"},
        headers={"If-None-Match": "*"},
    )
    assert resp.status_code == 404

    # 2. Wrong project / unknown job -> 404 even with If-None-Match: *
    monkeypatch.setattr(api, "get_project_for_role_or_404", lambda pid, role: SimpleNamespace(id=pid))
    monkeypatch.setattr(
        api.design_compare_service,
        "get_job_status",
        lambda jid: {"job_id": jid, "project_id": "other-project", "status": "completed"},
    )
    resp = client.get(
        "/api/projects/p1/design-compare/job-1/review",
        params={"domain": "sch"},
        headers={"If-None-Match": "*"},
    )
    assert resp.status_code == 404

    # 3. Job still running -> 409 comparison-not-ready even with If-None-Match: *
    monkeypatch.setattr(
        api.design_compare_service,
        "get_job_status",
        lambda jid: {"job_id": jid, "project_id": "p1", "status": "running"},
    )
    resp = client.get(
        "/api/projects/p1/design-compare/job-1/review",
        params={"domain": "sch"},
        headers={"If-None-Match": "*"},
    )
    assert resp.status_code == 409
    assert resp.json()["detail"] == "comparison-not-ready"

    # 4. Completed job without readable result -> 409 comparison-not-ready even with If-None-Match: *
    monkeypatch.setattr(
        api.design_compare_service,
        "get_job_status",
        lambda jid: {"job_id": jid, "project_id": "p1", "status": "completed"},
    )
    monkeypatch.setattr(api.design_compare_service, "get_job_result", lambda jid: None)
    resp = client.get(
        "/api/projects/p1/design-compare/job-1/review",
        params={"domain": "sch"},
        headers={"If-None-Match": "*"},
    )
    assert resp.status_code == 409
    assert resp.json()["detail"] == "comparison-not-ready"
