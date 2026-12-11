"""Catalog and mutation coverage for the Release Studio schema migration."""

from __future__ import annotations

import sys
import unittest
import uuid
from dataclasses import replace
from unittest import mock
from pathlib import Path


sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

try:
    import psycopg
    from psycopg.rows import dict_row
except ImportError:  # pragma: no cover - dependency guard for host-only checks
    psycopg = None  # type: ignore[assignment]
    dict_row = None  # type: ignore[assignment]

from app.services.workspace_migrations.m008_release_studio import migrate as _release_studio  # noqa: E402
from app.services.schema_ledger import Step  # noqa: E402
from app.services.workspace_schema_migrations import MIGRATIONS, WORKSPACE_LEDGER  # noqa: E402
from support.postgres import (  # noqa: E402
    open_scratch_schema, requires_scratch_postgres, seed_job, seed_project, seed_repository,
)


@requires_scratch_postgres("Release Studio PostgreSQL schema tests")
class ReleaseStudioPostgresSchemaTests(unittest.TestCase):
    """Run Release Studio Migrations 8 through 9 against isolated PostgreSQL."""

    @classmethod
    def setUpClass(cls) -> None:
        cls._schema_cm = open_scratch_schema("release_r3", ledgers=(WORKSPACE_LEDGER,))
        cls._shared_scratch = cls._schema_cm.__enter__()
        rows = cls._shared_scratch.conn.execute(
            "SELECT tablename FROM pg_tables WHERE schemaname = %s AND tablename NOT LIKE '%%schema_migrations%%'",
            (cls._shared_scratch.name,),
        ).fetchall()
        cls._tables = [str(r["tablename"]) for r in rows]

    @classmethod
    def tearDownClass(cls) -> None:
        cls._schema_cm.__exit__(None, None, None)

    def setUp(self) -> None:
        self.scratch = self._shared_scratch
        self.scratch.reset_path()
        self.schema, self.conn = self.scratch.name, self.scratch.conn
        if self._tables:
            quoted = ", ".join(f'"{self.schema}"."{t}"' for t in self._tables)
            self.conn.execute(f"TRUNCATE {quoted} RESTART IDENTITY CASCADE")
            self.conn.commit()

    def _assert_rejected(self, sql: str, params: tuple = ()) -> None:
        savepoint = f"release_probe_{uuid.uuid4().hex}"
        self.conn.execute(f'SAVEPOINT "{savepoint}"')
        try:
            self.conn.execute(sql, params)
        except Exception:
            self.conn.execute(f'ROLLBACK TO SAVEPOINT "{savepoint}"')
            self.conn.execute(f'RELEASE SAVEPOINT "{savepoint}"')
            return
        self.conn.execute(f'ROLLBACK TO SAVEPOINT "{savepoint}"')
        self.conn.execute(f'RELEASE SAVEPOINT "{savepoint}"')
        self.fail(f"SQL unexpectedly succeeded: {sql}")






    def test_trigger_definitions_are_present_and_recreated_safely(self) -> None:
        # Applied twice: the migration is idempotent, and a re-run must not
        # leave a table without the guard it dropped a moment earlier.
        _release_studio(self.conn)
        _release_studio(self.conn)
        self.conn.commit()

        rows = self.conn.execute(
            """
            SELECT trigger_name, pg_get_triggerdef(pg_trigger.oid) AS definition
            FROM information_schema.triggers
            JOIN pg_trigger
              ON pg_trigger.tgname = information_schema.triggers.trigger_name
            JOIN pg_class
              ON pg_class.oid = pg_trigger.tgrelid
            JOIN pg_namespace
              ON pg_namespace.oid = pg_class.relnamespace
            WHERE information_schema.triggers.trigger_schema = %s
              AND pg_namespace.nspname = %s
              AND NOT pg_trigger.tgisinternal
            """,
            (self.schema, self.schema),
        ).fetchall()
        definitions = {str(row["trigger_name"]): str(row["definition"]) for row in rows}

        self.assertIn("trg_ws_release_waivers_no_delete", definitions)
        self.assertIn("BEFORE DELETE", definitions["trg_ws_release_waivers_no_delete"])
        self.assertNotIn("BEFORE UPDATE", definitions["trg_ws_release_waivers_no_delete"])
        for trigger in (
            "trg_ws_release_approvals_immutable",
            "trg_ws_release_approval_invalidations_immutable",
            "trg_ws_release_audit_events_immutable",
        ):
            self.assertIn(trigger, definitions)
            self.assertIn("BEFORE DELETE OR UPDATE", definitions[trigger])
        self.assertIn("trg_ws_release_policy_versions_guard", definitions)
        self.assertIn("trg_ws_release_records_guard", definitions)
        self.assertIn("trg_ws_release_candidates_snapshot_guard", definitions)

    def _seed_release_graph(self) -> dict[str, str]:
        suffix = uuid.uuid4().hex
        ids = {
            "project": f"project-{suffix}",
            "repository": f"repository-{suffix}",
            "job": f"job-{suffix}",
            "candidate": f"candidate-{suffix}",
            "build": f"build-{suffix}",
            "evaluation": f"evaluation-{suffix}",
            "waiver": f"waiver-{suffix}",
            "approval": f"approval-{suffix}",
            "invalidation": f"invalidation-{suffix}",
            "audit": f"audit-{suffix}",
            "artifact_dossier": f"artifact-dossier-{suffix}",
            "artifact_evidence": f"artifact-evidence-{suffix}",
            "artifact_attestation": f"artifact-attestation-{suffix}",
            "key": f"key-{suffix}",
        }
        seed_repository(self.conn, ids["repository"])
        seed_project(self.conn, ids["project"], ids["repository"])
        seed_job(self.conn, ids["job"], "release-build", "queued")
        for artifact_id, kind in (
            (ids["artifact_dossier"], "release-dossier"),
            (ids["artifact_evidence"], "release-evidence"),
            (ids["artifact_attestation"], "release-attestation"),
        ):
            self.conn.execute(
                """
                INSERT INTO ws_artifacts(id, kind, artifact_key, digest, object_path)
                VALUES (%s, %s, %s, %s, %s)
                """,
                (artifact_id, kind, artifact_id, f"digest-{artifact_id}", f"objects/{artifact_id}"),
            )
        self.conn.execute(
            """
            INSERT INTO ws_release_candidates(
                id, project_id, repository_id, config_key, commit_sha, variant,
                technical_config_digest, input_closure_digest, toolchain_digest,
                generator_build, build_key, status
            )
            VALUES (%s, %s, %s, 'default', 'commit-1', 'standard',
                    'technical-1', 'closure-1', 'toolchain-1', 'generator-1',
                    %s, 'built')
            """,
            (ids["candidate"], ids["project"], ids["repository"], f"build-key-{suffix}"),
        )
        self.conn.execute(
            """
            INSERT INTO ws_release_builds(
                id, candidate_id, job_id, status, manifest_digest, dossier_digest,
                dossier_artifact_id, evidence_artifact_id
            )
            VALUES (%s, %s, %s, 'succeeded', 'manifest-1', 'dossier-1', %s, %s)
            """,
            (
                ids["build"],
                ids["candidate"],
                ids["job"],
                ids["artifact_dossier"],
                ids["artifact_evidence"],
            ),
        )
        self.conn.execute(
            """
            INSERT INTO ws_release_evaluations(
                id, build_id, policy_binding, policy_binding_digest,
                outcome, evaluator_build
            )
            VALUES (%s, %s, '{"policy":"v1"}', 'policy-binding-1', 'pass', 'evaluator-1')
            """,
            (ids["evaluation"], ids["build"]),
        )
        self.conn.execute(
            """
            INSERT INTO ws_release_waivers(
                id, project_id, config_key, rule_id, domain, subject_pattern,
                finding_key, reason, owner
            )
            VALUES (%s, %s, 'default', 'rule-1', 'bare_board', '*',
                    'finding-1', 'temporary lab exception', 'owner@example.test')
            """,
            (ids["waiver"], ids["project"]),
        )
        self.conn.execute(
            """
            INSERT INTO ws_release_approvals(
                id, project_id, config_key, candidate_id, build_id, role,
                domains, decision, approver, policy_binding_digest, evaluation_id
            )
            VALUES (%s, %s, 'default', %s, %s, 'engineering',
                    ARRAY['bare_board']::text[], 'approved', 'approver@example.test',
                    'policy-binding-1', %s)
            """,
            (ids["approval"], ids["project"], ids["candidate"], ids["build"], ids["evaluation"]),
        )
        self.conn.execute(
            """
            INSERT INTO ws_release_approval_invalidations(
                id, approval_id, reason, stale_component, changed_domains, created_by
            )
            VALUES (%s, %s, 'scope changed', 'technical',
                    ARRAY['bare_board']::text[], 'system@example.test')
            """,
            (ids["invalidation"], ids["approval"]),
        )
        self.conn.execute(
            """
            INSERT INTO ws_release_audit_events(
                id, project_id, config_key, sequence, event_type, actor,
                subject_kind, subject_id, previous_hash, event_hash, created_at_iso
            )
            VALUES (%s, %s, 'default', 1, 'approval.created', 'system@example.test',
                    'approval', %s, NULL, 'event-hash-1', '2026-01-01T00:00:00Z')
            """,
            (ids["audit"], ids["project"], ids["approval"]),
        )
        self.conn.execute(
            """
            INSERT INTO ws_release_signing_keys(
                key_id, algorithm, public_key, valid_from, created_by
            )
            VALUES (%s, 'ed25519', 'public-key-material', NOW(), 'security@example.test')
            """,
            (ids["key"],),
        )
        return ids

    def _insert_release_record(
        self,
        ids: dict[str, str],
        release_id: str,
        release_label: str,
        *,
        config_key: str = "default",
        signature: str | None = "signature-1",
        signing_key_id: str | None = None,
        use_default_signing_key: bool = True,
    ) -> None:
        self.conn.execute(
            """
            INSERT INTO ws_release_records(
                id, project_id, config_key, candidate_id, build_id, release_label,
                dossier_digest, manifest_digest, attestation_digest, signature,
                signing_key_id, attestation_artifact_id, commit_sha, released_by
            )
            VALUES (%s, %s, %s, %s, %s, %s, 'same-dossier', 'manifest-1',
                    'attestation-1', %s, %s, %s, 'commit-1', 'release@example.test')
            """,
            (
                release_id,
                ids["project"],
                config_key,
                ids["candidate"],
                ids["build"],
                release_label,
                signature,
                ids["key"] if use_default_signing_key else signing_key_id,
                ids["artifact_attestation"],
            ),
        )

    def test_checks_and_mutation_boundaries_hold_in_real_postgres(self) -> None:
        ids = self._seed_release_graph()

        candidate_values = (
            f"candidate-invalid-{uuid.uuid4().hex}",
            ids["project"],
            ids["repository"],
            f"invalid-build-key-{uuid.uuid4().hex}",
        )
        self._assert_rejected(
            """
            INSERT INTO ws_release_candidates(
                id, project_id, repository_id, config_key, commit_sha,
                technical_config_digest, input_closure_digest, toolchain_digest,
                generator_build, build_key, status
            )
            VALUES (%s, %s, %s, 'default', 'commit-invalid', 'technical',
                    'closure', 'toolchain', 'generator', %s, 'released')
            """,
            candidate_values,
        )
        self._assert_rejected(
            """
            INSERT INTO ws_release_closure_inputs(id, candidate_id, kind, path)
            VALUES (%s, %s, 'unknown', 'repo')
            """,
            (f"closure-invalid-{uuid.uuid4().hex}", ids["candidate"]),
        )
        member_id = f"member-{uuid.uuid4().hex}"
        self._assert_rejected(
            """
            INSERT INTO ws_release_members(
                id, build_id, path, member_kind, media_type, released_digest
            )
            VALUES (%s, %s, 'board.kicad_pcb', 'board', 'application/octet-stream', 'released')
            """,
            (f"member-no-raw-{uuid.uuid4().hex}", ids["build"]),
        )
        self.conn.execute(
            """
            INSERT INTO ws_release_members(
                id, build_id, path, member_kind, media_type,
                released_digest, source_raw_digest
            )
            VALUES (%s, %s, 'board.kicad_pcb', 'board', 'application/octet-stream',
                    'released', 'raw')
            """,
            (member_id, ids["build"]),
        )
        other_build_id = f"build-other-{uuid.uuid4().hex}"
        self.conn.execute(
            """
            INSERT INTO ws_release_builds(id, candidate_id, status)
            VALUES (%s, %s, 'queued')
            """,
            (other_build_id, ids["candidate"]),
        )
        self._assert_rejected(
            """
            INSERT INTO ws_release_member_domains(member_id, build_id, domain)
            VALUES (%s, %s, 'bare_board')
            """,
            (member_id, other_build_id),
        )
        self.conn.execute(
            """
            INSERT INTO ws_release_member_domains(member_id, build_id, domain)
            VALUES (%s, %s, 'bare_board')
            """,
            (member_id, ids["build"]),
        )
        self._assert_rejected(
            """
            INSERT INTO ws_release_builds(id, candidate_id, status)
            VALUES (%s, %s, 'released')
            """,
            (f"build-invalid-{uuid.uuid4().hex}", ids["candidate"]),
        )
        self._assert_rejected(
            """
            INSERT INTO ws_release_evaluations(
                id, build_id, policy_binding_digest, outcome
            )
            VALUES (%s, %s, %s, 'released')
            """,
            (f"evaluation-invalid-{uuid.uuid4().hex}", ids["build"], f"digest-{uuid.uuid4().hex}"),
        )
        self._assert_rejected(
            """
            INSERT INTO ws_release_approval_invalidations(
                id, approval_id, reason, stale_component
            )
            VALUES (%s, %s, 'bad component', 'released')
            """,
            (f"invalidation-invalid-{uuid.uuid4().hex}", ids["approval"]),
        )

        # Waivers are lifecycle records: updates remain available to R15, but
        # deleting history is a database error.
        self.conn.execute(
            """
            UPDATE ws_release_waivers
            SET status = 'approved', approver = 'approver@example.test', approved_at = NOW()
            WHERE id = %s
            """,
            (ids["waiver"],),
        )
        waiver = self.conn.execute(
            "SELECT status FROM ws_release_waivers WHERE id = %s",
            (ids["waiver"],),
        ).fetchone()
        self.assertEqual(waiver["status"], "approved")
        self._assert_rejected(
            "DELETE FROM ws_release_waivers WHERE id = %s",
            (ids["waiver"],),
        )

        self._assert_rejected(
            "UPDATE ws_release_approvals SET note = 'changed' WHERE id = %s",
            (ids["approval"],),
        )
        self._assert_rejected(
            "DELETE FROM ws_release_approvals WHERE id = %s",
            (ids["approval"],),
        )
        self._assert_rejected(
            "UPDATE ws_release_approval_invalidations SET reason = 'changed' WHERE id = %s",
            (ids["invalidation"],),
        )
        self._assert_rejected(
            "DELETE FROM ws_release_approval_invalidations WHERE id = %s",
            (ids["invalidation"],),
        )
        self._assert_rejected(
            "UPDATE ws_release_audit_events SET event_type = 'changed' WHERE id = %s",
            (ids["audit"],),
        )
        self._assert_rejected(
            "DELETE FROM ws_release_audit_events WHERE id = %s",
            (ids["audit"],),
        )

    def test_model_inputs_are_one_row_per_reference_of_a_candidate(self) -> None:
        ids = self._seed_release_graph()
        insert = """
            INSERT INTO ws_release_model_inputs(id, candidate_id, source_path, reference, location)
            VALUES (%s, %s, 'board.kicad_pcb', '$(MODELS)/part.step', 'unreadable')
        """
        self.conn.execute(insert, (f"model-{uuid.uuid4().hex}", ids["candidate"]))
        self._assert_rejected(insert, (f"model-{uuid.uuid4().hex}", ids["candidate"]))
        candidate = self.conn.execute(
            "SELECT self_contained FROM ws_release_candidates WHERE id = %s", (ids["candidate"],)
        ).fetchone()
        # Unknown, not false, on a candidate made before it was recorded.
        self.assertIsNone(candidate["self_contained"])

    def test_a_captured_candidate_policy_snapshot_cannot_be_rewritten(self) -> None:
        """The snapshot is what every evaluation of this candidate is about.

        In-code writes only touch `status`, so before this trigger the
        immutability of the thing approvals bind to held by convention.
        """

        ids = self._seed_release_graph()
        candidate_id = ids["candidate"]
        self.conn.execute(
            """
            UPDATE ws_release_candidates
            SET policy_snapshot_captured = TRUE,
                policy_document = %s::jsonb
            WHERE id = %s
            """,
            ('{"rules": []}', candidate_id),
        )

        # A status transition is ordinary work and must still be allowed.
        self.conn.execute(
            "UPDATE ws_release_candidates SET status = 'built' WHERE id = %s",
            (candidate_id,),
        )

        self._assert_rejected(
            "UPDATE ws_release_candidates SET policy_document = %s::jsonb WHERE id = %s",
            ('{"rules": [{"id": "drc.clean"}]}', candidate_id),
        )
        self._assert_rejected(
            "UPDATE ws_release_candidates SET policy_snapshot_captured = FALSE WHERE id = %s",
            (candidate_id,),
        )
        self._assert_rejected(
            "UPDATE ws_release_candidates SET commit_sha = %s WHERE id = %s",
            ("f" * 40, candidate_id),
        )
        self._assert_rejected(
            "UPDATE ws_release_candidates SET build_key = %s WHERE id = %s",
            ("f" * 64, candidate_id),
        )

    def test_a_captured_candidate_configuration_snapshot_cannot_be_rewritten(self) -> None:
        ids = self._seed_release_graph()
        candidate_id = ids["candidate"]
        self.conn.execute(
            """
            UPDATE ws_release_candidates
            SET configuration_snapshot_captured = TRUE,
                configuration_document = %s::jsonb
            WHERE id = %s
            """,
            ('{"schema": "prism.release-studio.configuration/1"}', candidate_id),
        )
        self._assert_rejected(
            "UPDATE ws_release_candidates SET configuration_document = %s::jsonb WHERE id = %s",
            ('{"schema": "changed"}', candidate_id),
        )

    def test_parent_deletions_are_blocked_by_restrict_history_fks(self) -> None:
        ids = self._seed_release_graph()
        for statement, value in (
            ("DELETE FROM ws_projects WHERE id = %s", ids["project"]),
            ("DELETE FROM ws_release_candidates WHERE id = %s", ids["candidate"]),
            ("DELETE FROM ws_release_builds WHERE id = %s", ids["build"]),
        ):
            self._assert_rejected(statement, (value,))

        finding_id = f"finding-waiver-{uuid.uuid4().hex}"
        self.conn.execute(
            """
            INSERT INTO ws_release_findings(
                id, evaluation_id, rule_id, rule_version, severity, status,
                domain, subject, message, finding_key, waiver_id
            )
            VALUES (%s, %s, 'rule-1', '1', 'warning', 'open', 'bare_board',
                    'board', 'waived finding', %s, %s)
            """,
            (finding_id, ids["evaluation"], finding_id, ids["waiver"]),
        )
        self._assert_rejected(
            "DELETE FROM ws_release_waivers WHERE id = %s",
            (ids["waiver"],),
        )


    def test_release_signature_key_pair_and_audit_genesis_checks(self) -> None:
        ids = self._seed_release_graph()
        self._insert_release_record(
            ids,
            f"release-no-signature-{uuid.uuid4().hex}",
            "unsigned",
            signature=None,
            use_default_signing_key=False,
        )
        self._assert_rejected(
            """
            INSERT INTO ws_release_records(
                id, project_id, config_key, candidate_id, build_id, release_label,
                dossier_digest, manifest_digest, attestation_digest, signature,
                attestation_artifact_id, commit_sha, released_by
            )
            VALUES (%s, %s, 'default', %s, %s, 'signature-only', 'dossier',
                    'manifest', 'attestation', 'signature', %s, 'commit', 'release')
            """,
            (
                f"release-signature-only-{uuid.uuid4().hex}",
                ids["project"],
                ids["candidate"],
                ids["build"],
                ids["artifact_attestation"],
            ),
        )
        self._assert_rejected(
            """
            INSERT INTO ws_release_records(
                id, project_id, config_key, candidate_id, build_id, release_label,
                dossier_digest, manifest_digest, attestation_digest, signing_key_id,
                attestation_artifact_id, commit_sha, released_by
            )
            VALUES (%s, %s, 'default', %s, %s, 'key-only', 'dossier',
                    'manifest', 'attestation', %s, %s, 'commit', 'release')
            """,
            (
                f"release-key-only-{uuid.uuid4().hex}",
                ids["project"],
                ids["candidate"],
                ids["build"],
                ids["key"],
                ids["artifact_attestation"],
            ),
        )
        self._insert_release_record(
            ids,
            f"release-signed-{uuid.uuid4().hex}",
            "signed",
        )

        self.conn.execute(
            """
            INSERT INTO ws_release_audit_events(
                id, project_id, config_key, sequence, event_type, actor,
                subject_kind, subject_id, previous_hash, event_hash, created_at_iso
            )
            VALUES (%s, %s, 'default', 2, 'release.created', 'system@example.test',
                    'release', %s, 'event-hash-1', 'event-hash-2', '2026-01-01T00:00:01Z')
            """,
            (f"audit-second-{uuid.uuid4().hex}", ids["project"], ids["audit"]),
        )
        for sequence, previous_hash in ((0, None), (1, "not-genesis"), (2, None), (2, "")):
            self._assert_rejected(
                """
                INSERT INTO ws_release_audit_events(
                    id, project_id, config_key, sequence, event_type, actor,
                    subject_kind, subject_id, previous_hash, event_hash, created_at_iso
                )
                VALUES (%s, %s, 'other', %s, 'invalid', 'system', 'release',
                        %s, %s, %s, '2026-01-01T00:00:02Z')
                """,
                (
                    f"audit-invalid-{sequence}-{uuid.uuid4().hex}",
                    ids["project"],
                    sequence,
                    ids["audit"],
                    previous_hash,
                    f"invalid-hash-{uuid.uuid4().hex}",
                ),
            )

    def test_published_policy_content_is_frozen_but_retirement_is_legal(self) -> None:
        ids = self._seed_release_graph()
        policy_id = f"policy-{uuid.uuid4().hex}"
        version_id = f"policy-version-{uuid.uuid4().hex}"
        self.conn.execute(
            """
            INSERT INTO ws_release_policies(id, policy_key, title)
            VALUES (%s, 'quality', 'Quality policy')
            """,
            (policy_id,),
        )
        self.conn.execute(
            """
            INSERT INTO ws_release_policy_versions(
                id, policy_id, version, rules, content_digest, created_by
            )
            VALUES (%s, %s, 1, '{"rules":["drc"]}', 'content-1', 'policy@example.test')
            """,
            (version_id, policy_id),
        )
        self._assert_rejected(
            "UPDATE ws_release_policy_versions SET status = 'published' WHERE id = %s",
            (version_id,),
        )
        self.conn.execute(
            """
            UPDATE ws_release_policy_versions
            SET status = 'published',
                published_at = TIMESTAMPTZ '2026-01-02 00:00:00+00',
                published_by = 'publisher@example.test'
            WHERE id = %s
            """,
            (version_id,),
        )
        self._assert_rejected(
            "UPDATE ws_release_policy_versions SET rules = '{\"rules\":[\"erc\"]}' WHERE id = %s",
            (version_id,),
        )
        self._assert_rejected(
            "UPDATE ws_release_policy_versions SET content_digest = 'content-2' WHERE id = %s",
            (version_id,),
        )
        self._assert_rejected(
            "UPDATE ws_release_policy_versions SET published_by = 'other@example.test' WHERE id = %s",
            (version_id,),
        )
        self._assert_rejected(
            "UPDATE ws_release_policy_versions SET status = 'retired' WHERE id = %s",
            (version_id,),
        )
        self.conn.execute(
            """
            UPDATE ws_release_policy_versions
            SET status = 'retired', retired_at = NOW(), retired_by = 'policy@example.test'
            WHERE id = %s
            """,
            (version_id,),
        )
        row = self.conn.execute(
            "SELECT status, retired_by FROM ws_release_policy_versions WHERE id = %s",
            (version_id,),
        ).fetchone()
        self.assertEqual((row["status"], row["retired_by"]), ("retired", "policy@example.test"))

    def test_release_record_allows_only_superseded_by_update_and_duplicate_dossier(self) -> None:
        ids = self._seed_release_graph()
        first_id = f"release-first-{uuid.uuid4().hex}"
        cross_config_id = f"release-cross-config-{uuid.uuid4().hex}"
        second_id = f"release-second-{uuid.uuid4().hex}"
        self._insert_release_record(ids, first_id, "v1")
        # The dossier digest is intentionally duplicated; only the release label
        # is unique for a project/configuration.
        self._insert_release_record(ids, cross_config_id, "v-cross", config_key="other")
        self._assert_rejected(
            "UPDATE ws_release_records SET superseded_by = %s WHERE id = %s",
            (cross_config_id, first_id),
        )
        self._insert_release_record(ids, second_id, "v2")
        self.conn.execute(
            "UPDATE ws_release_records SET superseded_by = %s WHERE id = %s",
            (second_id, first_id),
        )
        row = self.conn.execute(
            "SELECT superseded_by FROM ws_release_records WHERE id = %s",
            (first_id,),
        ).fetchone()
        self.assertEqual(row["superseded_by"], second_id)
        self._assert_rejected(
            "UPDATE ws_release_records SET release_label = 'v1-changed' WHERE id = %s",
            (first_id,),
        )
        self._assert_rejected(
            "DELETE FROM ws_release_records WHERE id = %s",
            (first_id,),
        )



class _LedgerOnlyConnection:
    """Just the ws_schema_migrations ledger; migration bodies are stubbed out."""

    def __init__(self, ledger: dict[int, str]) -> None:
        self.ledger = dict(ledger)

    def execute(self, sql: str, params: tuple = ()):
        statement = " ".join(sql.split())
        rows: list[dict] = []
        if statement.startswith("UPDATE ws_schema_migrations SET version"):
            new_version, old_version, name = params
            if self.ledger.get(old_version) == name:
                self.ledger[new_version] = self.ledger.pop(old_version)
        elif statement.startswith("SELECT version FROM ws_schema_migrations"):
            rows = [{"version": version} for version in self.ledger]
        elif statement.startswith("INSERT INTO ws_schema_migrations"):
            version, name = params
            if version in self.ledger or name in self.ledger.values():
                raise AssertionError(f"migration {version} ({name}) recorded twice")
            self.ledger[version] = name
        return mock.Mock(fetchall=mock.Mock(return_value=rows))


class WorkspaceMigrationRenumberTests(unittest.TestCase):
    def test_branch_database_keeps_repository_origin_under_its_new_number(self) -> None:
        """repository_origin was 26 on the agent branch; 26-40 belong to System Builder."""
        stubbed = tuple((version, name, lambda conn: None) for version, name, _ in MIGRATIONS)
        ledger = {version: name for version, name, _ in MIGRATIONS if version <= 25}
        ledger[26] = "repository_origin"
        conn = _LedgerOnlyConnection(ledger)

        replace(WORKSPACE_LEDGER, steps=tuple(Step(version, name, body) for version, name, body in stubbed)).apply(conn)

        self.assertEqual(conn.ledger[41], "repository_origin")
        self.assertEqual(list(conn.ledger.values()).count("repository_origin"), 1)
        # 26 is free again for the migration that owns it.
        self.assertNotEqual(conn.ledger.get(26), "repository_origin")
        self.assertEqual(sorted(conn.ledger), [version for version, _, _ in MIGRATIONS])

    def test_early_sim_studio_database_keeps_its_migrations_under_their_new_numbers(self) -> None:
        """Simulation Studio's first deployment recorded 120-122 as 9056-9058."""
        stubbed = tuple((version, name, lambda conn: None) for version, name, _ in MIGRATIONS)
        ledger = {version: name for version, name, _ in MIGRATIONS if version <= 57}
        ledger.update({9056: "sim_studio_setups", 9057: "sim_studio_runs", 9058: "sim_studio_layouts"})
        conn = _LedgerOnlyConnection(ledger)

        replace(WORKSPACE_LEDGER, steps=tuple(Step(version, name, body) for version, name, body in stubbed)).apply(conn)

        for version, name in ((120, "sim_studio_setups"), (121, "sim_studio_runs"), (122, "sim_studio_layouts")):
            self.assertEqual(conn.ledger[version], name)
        self.assertEqual(sorted(conn.ledger), [version for version, _, _ in MIGRATIONS])


if __name__ == "__main__":
    unittest.main()
