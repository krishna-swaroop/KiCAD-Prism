"""Sign-off over what is stored: gathers a setup's runs, board and readiness for the pure functions beside it."""

from __future__ import annotations

from typing import TYPE_CHECKING, Any, Optional

from app.core import errors, preconditions
from app.sim_studio import board_source, readiness, run_all, signoff, signoff_compare
from app.sim_studio.run_store import RunStore
from app.sim_studio.signoff_models import (
    RunAllResult, Side, SignoffComparison, SignoffReport, SignoffRevision, SkippedRun, StartedRun,
)
from app.sim_studio.store import ETAG_KIND

if TYPE_CHECKING:
    from app.sim_studio.service import SimStudioService


def _with_geometry(rows: list[dict[str, Any]], now: signoff.BoardVersion) -> list[dict[str, Any]]:
    """The copper digest of runs made on another commit; the same commit needs none."""

    for row in rows:
        same = now.commit is not None and (row.get("solved_commit") or row.get("source_commit")) == now.commit
        row["geometry"] = now.geometry if same else board_source.run_geometry(row)
    return rows


class SignoffService:
    def __init__(self, studio: "SimStudioService") -> None:
        self.studio = studio
        self.runs: RunStore = studio.runs

    def _read(self, project: Any, setup_id: str, *, document: Any, revision: int, commit: Optional[str],
              runs: list[dict[str, Any]], now: signoff.BoardVersion) -> tuple[SignoffReport, readiness.SetupReadiness, list[signoff.Answer]]:
        facts = self.studio.facts(project, commit)
        ready = readiness.read(document, facts, self.studio.power_tree(project, commit), setup_id=setup_id, revision=revision,
                               etag=preconditions.etag(ETAG_KIND, setup_id, revision))
        report, found = signoff.read_with_answers(document, facts, ready, _with_geometry(runs, now), now)
        return report, ready, found

    def _current(self, project: Any, setup_id: str) -> tuple[SignoffReport, readiness.SetupReadiness, list[signoff.Answer]]:
        row = self.studio.store.read(str(project.id), setup_id)
        commit = row.get("source_commit")
        return self._read(project, setup_id, document=row["document"], revision=int(row["revision"]), commit=commit,
                          runs=self.runs.for_signoff(str(project.id), setup_id),
                          now=signoff.BoardVersion(*board_source.board_version(str(project.id), commit)))

    def report(self, project: Any, setup_id: str) -> SignoffReport:
        return self._current(project, setup_id)[0]

    # ------------------------------------------------------------ comparison

    def _stored(self, project: Any, runs: list[dict[str, Any]]) -> SignoffReport:
        """The report as it stood when ``runs`` ran: on their board, against the setup the newest one froze."""

        newest = runs[0]
        commit = newest.get("solved_commit") or newest.get("source_commit")
        return self._read(project, str(newest["setup_id"]), document=newest["setup_document"], revision=int(newest["setup_revision"]),
                          commit=commit, runs=runs, now=signoff.BoardVersion(commit, board_source.run_geometry(newest)))[0]

    def _side(self, project: Any, setup_id: str, commit: Optional[str], run_id: Optional[str]) -> tuple[SignoffReport, Side]:
        project_id = str(project.id)
        if run_id is not None:
            run = self.runs.read(run_id, project_id)
            if run["status"] != "succeeded" or run.get("parent_run_id"):
                raise errors.Invalid("Only a succeeded run of a setup can be compared.", code="sim_run_not_comparable")
            report = self._stored(project, [run])
        elif commit is not None:
            self.studio.store.read(project_id, setup_id)
            rows = self.runs.for_signoff(project_id, setup_id, commit)
            if not rows:
                raise errors.NotFound("The setup has no results at that revision.", code="sim_signoff_no_results")
            report = self._stored(project, rows)
        else:
            report = self.report(project, setup_id)
        return report, Side(setup_id=report.setup_id, name=report.name, commit=report.commit, run_id=run_id, state=report.state)

    def compare(self, project: Any, setup_id: str, *, base_setup: Optional[str], base_commit: Optional[str], base_run: Optional[str],
                head_run: Optional[str]) -> SignoffComparison:
        if not (base_setup or base_commit or base_run):
            raise errors.Invalid("Name the setup, revision or run to compare with.", code="sim_signoff_no_base")
        base, base_side = self._side(project, base_setup or setup_id, base_commit, base_run)
        head, head_side = self._side(project, setup_id, None, head_run)
        if base.board_id != head.board_id:
            raise errors.Invalid("The two setups are of different boards.", code="sim_signoff_other_board")
        return signoff_compare.compare(base, head, base_side, head_side)

    def revisions(self, project_id: str, setup_id: str) -> list[SignoffRevision]:
        self.studio.store.read(project_id, setup_id)
        return [SignoffRevision(**{**row, "ran_at": row["ran_at"].isoformat()}) for row in self.runs.solved_revisions(project_id)]

    # --------------------------------------------------------------- run all

    def run_all(self, project: Any, setup_id: str, expected_revision: Optional[int], actor: str) -> RunAllResult:
        """Queue every analysis that can run and has no result of today's setup and board."""

        from app.sim_studio import runs
        from app.sim_studio.service import cached_engine_descriptors

        runs.require_board(str(project.id), self.studio.store.read(str(project.id), setup_id).get("source_commit"), actor)
        # Saving the setup as it is adds the analyses its tree gives rise to, for one drafted before they existed.
        saved = self.studio.resave(project, setup_id, expected_revision)
        revision = int(saved["revision"])
        _report, ready, found = self._current(project, setup_id)
        kinds = {str(kind) for item in cached_engine_descriptors(runs.engine_descriptors) for kind in item.get("analyses") or []}
        todo = run_all.plan(found, ready, kinds or None)
        out = RunAllResult(setup_id=setup_id, revision=revision, started=[], skipped=todo.skip, current=todo.current)
        for answer in todo.start:
            state = answer.state
            try:
                started = self.studio.submit(project, setup_id, revision, state.analysis_id, actor)
            except runs.SetupNotReady as exc:
                out.skipped.append(SkippedRun(analysis_id=state.analysis_id, question=state.question, rails=state.rails, reason=_refusal(exc)))
                continue
            out.started.append(StartedRun(analysis_id=state.analysis_id, question=state.question, rails=state.rails, run_id=started["run_id"]))
        return out


def _refusal(exc: errors.Invalid) -> str:
    """The first problem preflight named, which says more than the refusal itself."""

    report = getattr(exc, "extra", {}).get("report") or {}
    first = next((issue["message"] for issue in report.get("issues") or [] if issue.get("severity") == "error"), None)
    return first or str(exc)
