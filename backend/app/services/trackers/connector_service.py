"""Admin-managed tracker connector lifecycle (TR-19, C3/C7).

Create/update/pause/resume/revoke/test use encrypted envelopes. Responses never
include credential material. Bot writes use installation credentials from the
admin-managed record, never ``GITHUB_TOKEN`` from the process environment.
"""

from __future__ import annotations

import json
from contextlib import contextmanager
from datetime import datetime, timezone
from typing import Any, Callable, Mapping, Optional
from uuid import uuid4

from app.core.config import settings as default_settings
from app.services.trackers.credential_sidecars import (
    clear_sidecars,
    oauth_client_configured,
    store_oauth_client,
    store_webhook_secret,
    webhook_configured,
)
from app.services.trackers.connector_runtime import (
    WRITE_BLOCKING_REASONS,
    connector_status,
    credential_context as _context,
    decrypt_material,
)
from app.services.trackers.errors import ProviderError
from app.services.trackers.providers import (
    effective_provider,
    host_kit,
    host_kits,
    is_issue_connector,
    is_issue_provider,
    issue_adapter_for,
    kit_for,
)
from app.services.trackers.secrets import encrypt_secret
from app.services.trackers.store import TrackerStore
from app.services.trackers._shared import qual_checked as _qual
from app.services.trackers.health import iso8601_duration as _iso8601_duration

BOOTSTRAP_ENV_FIELDS = ("GITHUB_TOKEN",)
# Hosts and their instance kinds come from ``providers`` (one kit each). Hosts
# whose kit cannot publish exist so people can link their accounts, and report
# ``capabilities.issues`` false.
INSTANCE_KINDS_BY_PROVIDER = {kit.provider: set(kit.instance_kinds) for kit in host_kits()}
ALLOWED_PROVIDERS = set(INSTANCE_KINDS_BY_PROVIDER)
ALLOWED_INSTANCE_KINDS = set().union(*INSTANCE_KINDS_BY_PROVIDER.values())


class ConnectorNotFound(KeyError):
    """No connector row for this id."""


class ConnectorService:
    def __init__(
        self,
        *,
        connect: Callable[[], Any] | None = None,
        settings: Any | None = None,
        tester: Callable[..., dict] | None = None,
        container_observer: Callable[..., dict[str, Any]] | None = None,
        repository_lister: Callable[..., list[dict[str, Any]]] | None = None,
        comments_schema: str = "comments",
        workspace_schema: str = "workspace",
    ) -> None:
        self._connect = connect
        self.settings = settings or default_settings
        self._tester = tester
        self._container_observer = container_observer
        self._repository_lister = repository_lister
        self.comments_schema = comments_schema
        self.workspace_schema = workspace_schema

    @contextmanager
    def connection(self):
        if self._connect is not None:
            with self._connect() as conn:
                yield conn
            return
        from app.services.postgres_database import database

        with database.connection() as conn:
            conn.execute("SET search_path TO workspace, public")
            yield conn

    def list_connectors(self) -> list[dict[str, Any]]:
        with self.connection() as conn:
            rows = conn.execute(
                "SELECT id FROM tracker_connectors ORDER BY created_at ASC, id ASC"
            ).fetchall()
            store = TrackerStore(conn)
            return [self._public(store.get_connector(str(row["id"])), conn) for row in rows]

    def get(self, connector_id: str) -> dict[str, Any]:
        with self.connection() as conn:
            try:
                row = TrackerStore(conn).get_connector(connector_id)
            except KeyError as exc:
                raise ConnectorNotFound(connector_id) from exc
            return self._public(row, conn)

    def health(self, connector_id: str) -> dict[str, Any]:
        """Secret-free ConnectorHealth: op counts plus worker checkpoints (TR-34).

        The admin route used to answer from op counts alone, so the settings
        card showed "Never" for polls that had been running for hours (TR-46).
        """

        from app.services.trackers.health import aggregate_connector_health

        with self.connection() as conn:
            self._require(conn, connector_id)
            return aggregate_connector_health(
                conn,
                connector_id,
                comments_schema=self.comments_schema,
                workspace_schema=self.workspace_schema,
            )

    def _sync_op_metrics(self, conn: Any, connector_id: str) -> dict[str, Any]:
        ops = _qual(self.comments_schema, "sync_ops")
        threads = _qual(self.comments_schema, "tracked_threads")
        row = conn.execute(
            f"""
            SELECT
                COUNT(*) FILTER (WHERE o.state = 'pending')::int AS pending_ops,
                COUNT(*) FILTER (WHERE o.state IN ('sent', 'recovering'))::int AS sent_ops,
                COUNT(*) FILTER (WHERE o.state = 'quarantine')::int AS quarantined_ops,
                COUNT(*) FILTER (WHERE o.state = 'failed')::int AS failed_ops,
                MIN(o.created_at) FILTER (WHERE o.state = 'pending') AS oldest_pending
            FROM {ops} o
            JOIN {threads} t ON t.id = o.tracked_thread_id
            WHERE t.connector_id = %s
            """,
            (connector_id,),
        ).fetchone()
        oldest_pending = (row or {}).get("oldest_pending")
        oldest_age = None
        if isinstance(oldest_pending, datetime):
            oldest_age = _iso8601_duration(datetime.now(timezone.utc) - oldest_pending.astimezone(timezone.utc))
        return {
            "pendingOps": int((row or {}).get("pending_ops") or 0),
            "sentOps": int((row or {}).get("sent_ops") or 0),
            "quarantinedOps": int((row or {}).get("quarantined_ops") or 0),
            "failedOps": int((row or {}).get("failed_ops") or 0),
            "oldestPendingOpAge": oldest_age,
        }

    def create(
        self,
        *,
        actor_user_id: str,
        provider: str,
        instance_kind: str,
        display_name: str = "",
        base_url: str = "",
        credentials: Mapping[str, str] | None = None,
        connector_id: str | None = None,
    ) -> dict[str, Any]:
        self._validate_identity(provider, instance_kind, base_url)
        cid = (connector_id or f"cn_{uuid4().hex[:12]}").strip()
        envelope = None
        if credentials:
            self._reject_disallowed_bot_credentials(provider, instance_kind, credentials)
        if (
            credentials
            and is_issue_provider(provider, instance_kind=instance_kind)
            and kit_for(provider, instance_kind=instance_kind).has_credentials(credentials)
        ):
            envelope = self._encrypt(provider, cid, credentials, instance_kind=instance_kind)
        with self.connection() as conn:
            store = TrackerStore(conn)
            if connector_id:
                try:
                    store.get_connector(cid)
                except KeyError:
                    pass
                else:
                    raise ProviderError("invalid_request", "Connector id already exists.")
            store.upsert_connector(
                connector_id=cid,
                provider=provider,
                instance_kind=instance_kind,
                display_name=display_name,
                base_url=base_url,
                credential_envelope=envelope,
            )
            if credentials:
                self._apply_credential_sidecars(conn, cid, credentials)
            store.audit(
                action="connector.create",
                actor_user_id=actor_user_id,
                connector_id=cid,
                detail={"provider": provider, "instanceKind": instance_kind, "credentialConfigured": bool(envelope)},
            )
            conn.commit()
            return self._public(store.get_connector(cid), conn)

    def update(
        self,
        connector_id: str,
        *,
        actor_user_id: str,
        display_name: str | None = None,
        base_url: str | None = None,
        credentials: Mapping[str, str] | None = None,
        instance_kind: str | None = None,
    ) -> dict[str, Any]:
        with self.connection() as conn:
            store = TrackerStore(conn)
            envelope_row = conn.execute(
                "SELECT credential_envelope FROM tracker_connectors WHERE id = %s FOR UPDATE",
                (connector_id,),
            ).fetchone()
            if envelope_row is None:
                raise ConnectorNotFound(connector_id)
            current = store.get_connector(connector_id)
            kind = instance_kind if instance_kind is not None else str(current["instance_kind"])
            url = base_url if base_url is not None else str(current.get("base_url") or "")
            self._validate_identity(str(current["provider"]), kind, url)
            if current["provider"] == "gitea" and current["instance_kind"] == "forgejo" and kind != "forgejo":
                raise ProviderError(
                    "invalid_request",
                    "A Forgejo connection cannot be downgraded. Remove the unused connection to start over.",
                )
            envelope = None
            if credentials:
                self._reject_disallowed_bot_credentials(str(current["provider"]), kind, credentials)
            if credentials and is_issue_provider(str(current["provider"]), instance_kind=kind):
                envelope = self._merge_envelope(
                    str(current["provider"]),
                    connector_id,
                    credentials,
                    envelope_row["credential_envelope"],
                    instance_kind=kind,
                )
            if credentials:
                self._apply_credential_sidecars(conn, connector_id, credentials)
            store.upsert_connector(
                connector_id=connector_id,
                provider=str(current["provider"]),
                instance_kind=kind,
                display_name=display_name if display_name is not None else str(current.get("display_name") or ""),
                base_url=url,
                credential_envelope=envelope,
            )
            installation_changed = (
                envelope is not None
                or kind != str(current["instance_kind"])
                or url != str(current.get("base_url") or "")
            )
            if (
                not is_issue_provider(str(current["provider"]), instance_kind=kind)
                and current.get("paused_reason") == "revoked"
                and oauth_client_configured(conn, connector_id)
            ):
                # Revocation erased the OAuth sidecar. A newly saved app restores linking.
                conn.execute(
                    "UPDATE tracker_connectors SET paused = FALSE, paused_reason = NULL WHERE id = %s",
                    (connector_id,),
                )
            elif installation_changed:
                # The old probe says nothing about new credentials or an API
                # endpoint. Require a new test before allowing writes.
                conn.execute(
                    """
                    UPDATE tracker_connectors
                    SET paused = TRUE, paused_reason = 'test_failed',
                        bot_forge_user_id = NULL, bot_login = NULL
                    WHERE id = %s
                    """,
                    (connector_id,),
                )
            store.audit(
                action="connector.update",
                actor_user_id=actor_user_id,
                connector_id=connector_id,
                detail={"rotatedCredentials": bool(credentials)},
            )
            conn.commit()
            return self._public(store.get_connector(connector_id), conn)

    def pause(self, connector_id: str, *, actor_user_id: str, reason: str = "admin") -> dict[str, Any]:
        return self._set_paused(connector_id, actor_user_id, paused=True, reason=reason, action="connector.pause")

    def resume(self, connector_id: str, *, actor_user_id: str) -> dict[str, Any]:
        with self.connection() as conn:
            row = self._require(conn, connector_id)
            reason = str(row.get("paused_reason") or "")
            if reason in {"revoked", "test_failed", "auth_lost", "permissions", "visibility_unknown"}:
                raise ProviderError(
                    "forbidden",
                    "Test connection must succeed before this connector can publish.",
                )
            conn.execute(
                """
                UPDATE tracker_connectors
                SET paused = FALSE, paused_reason = NULL, updated_at = NOW()
                WHERE id = %s
                """,
                (connector_id,),
            )
            TrackerStore(conn).audit(
                action="connector.resume",
                actor_user_id=actor_user_id,
                connector_id=connector_id,
                detail={},
            )
            conn.commit()
            return self._public(TrackerStore(conn).get_connector(connector_id), conn)

    def revoke(self, connector_id: str, *, actor_user_id: str) -> dict[str, Any]:
        with self.connection() as conn:
            self._require(conn, connector_id)
            conn.execute(
                """
                UPDATE tracker_connectors
                SET credential_envelope = NULL,
                    paused = TRUE,
                    paused_reason = 'revoked',
                    updated_at = NOW()
                WHERE id = %s
                """,
                (connector_id,),
            )
            clear_sidecars(conn, connector_id)
            TrackerStore(conn).audit(
                action="connector.revoke",
                actor_user_id=actor_user_id,
                connector_id=connector_id,
                detail={"credentialErased": True},
            )
            conn.commit()
            return self._public(TrackerStore(conn).get_connector(connector_id), conn)

    def delete(self, connector_id: str, *, actor_user_id: str) -> dict[str, Any]:
        """Remove a connection outright.

        Refused while any project still targets it or any thread is still
        linked through it: those are the only durable references whose loss
        would be surprising. Credentials, webhook secret, OAuth client and
        member identities go with it; the audit trail keeps the connector id.
        """

        with self.connection() as conn:
            self._require(conn, connector_id)
            projects = conn.execute(
                "SELECT COUNT(*) AS n FROM project_trackers WHERE connector_id = %s",
                (connector_id,),
            ).fetchone()
            threads = _qual(self.comments_schema, "tracked_threads")
            linked = conn.execute(
                f"SELECT COUNT(*) AS n FROM {threads} WHERE connector_id = %s AND unlinked_at IS NULL",
                (connector_id,),
            ).fetchone()
            project_count = int((projects or {}).get("n") or 0)
            linked_count = int((linked or {}).get("n") or 0)
            if project_count or linked_count:
                raise ProviderError(
                    "invalid_request",
                    f"Connection is still in use by {project_count} project(s) and {linked_count} linked thread(s). "
                    "Point those projects elsewhere or unlink the threads first.",
                    retryable=False,
                )
            clear_sidecars(conn, connector_id)
            conn.execute("DELETE FROM user_identities WHERE connector_id = %s", (connector_id,))
            conn.execute("DELETE FROM destination_acks WHERE connector_id = %s", (connector_id,))
            # Inbound state keyed by the connector: without this the scheduler
            # keeps enqueuing dispatch for hints nothing can ever apply.
            for table in ("remote_hints", "remote_deliveries"):
                conn.execute(
                    f"DELETE FROM {_qual(self.comments_schema, table)} WHERE connector_id = %s",
                    (connector_id,),
                )
            conn.execute(
                f"DELETE FROM {_qual(self.comments_schema, 'sync_checkpoints')} WHERE scope_key LIKE %s",
                (f"{connector_id}:%",),
            )
            TrackerStore(conn).audit(
                action="connector.delete",
                actor_user_id=actor_user_id,
                connector_id=connector_id,
                detail={"deleted": True},
            )
            conn.execute("DELETE FROM tracker_connectors WHERE id = %s", (connector_id,))
            conn.commit()
            return {"deleted": connector_id}

    def observe_container(
        self,
        connector_id: str,
        *,
        container_kind: str,
        container_path: str,
        remote_container_id: str,
        generation: int = 1,
        visibility_hint: str | None = None,
    ) -> dict[str, Any]:
        """Resolve destination visibility via ``IssueTracker.get_container`` (D7)."""

        if self._container_observer is not None:
            return self._container_observer(
                connector_id,
                container_kind=container_kind,
                container_path=container_path,
                remote_container_id=remote_container_id,
                generation=generation,
                visibility_hint=visibility_hint,
            )
        with self.connection() as conn:
            row, _, material = self._installation_material(conn, connector_id)
        if material is None:
            return {
                "visibility": "unknown",
                "containerPath": container_path,
                "remoteContainerId": remote_container_id,
            }
        from app.services.trackers.contracts import Destination

        adapter = issue_adapter_for(row, material)
        dest = Destination(
            connectorId=connector_id,
            containerKind=container_kind,  # type: ignore[arg-type]
            containerPath=container_path,
            remoteContainerId=remote_container_id,
            generation=max(1, int(generation)),
            visibility=visibility_hint if visibility_hint in {"public", "private", "unknown"} else None,
        )
        try:
            container = adapter.get_container(dest)
        except ProviderError:
            return {
                "visibility": "unknown",
                "containerPath": container_path,
                "remoteContainerId": remote_container_id,
            }
        return {
            "visibility": str(container.visibility),
            "containerPath": str(container.path),
            "remoteContainerId": str(container.remoteContainerId),
        }

    def require_issue_capable(self, conn: Any, connector_id: str) -> None:
        """Issue publication, tests and repository pickers need an issue-capable provider."""

        row = self._require(conn, connector_id)
        kit_for(str(row["provider"]), instance_kind=str(row.get("instance_kind") or ""))

    def test_connection(self, connector_id: str, *, actor_user_id: str) -> dict[str, Any]:
        # Never hold a database connection open during a provider request.
        with self.connection() as conn:
            self.require_issue_capable(conn, connector_id)
            row, blob, material = self._installation_material(conn, connector_id)
            if material is None:
                raise ProviderError("auth_lost", "Connector has no installation credentials.")
            if self._uses_env_bootstrap(material):
                raise ProviderError("invalid_request", "Admin-managed connectors cannot use process environment tokens.")
        probe = self._run_test(row, material)
        with self.connection() as conn:
            current = conn.execute(
                """
                SELECT credential_envelope, instance_kind, base_url
                FROM tracker_connectors WHERE id = %s FOR UPDATE
                """,
                (connector_id,),
            ).fetchone()
            if current is None:
                raise ConnectorNotFound(connector_id)
            if (
                current["credential_envelope"] != blob
                or current["instance_kind"] != row["instance_kind"]
                or current["base_url"] != row["base_url"]
            ):
                raise ProviderError("invalid_request", "Connector changed during the test. Retry with current credentials.")
            writes = bool(probe.get("writesEnabled"))
            bot = probe.get("bot") or {}
            paused_reason = probe.get("pausedReason")
            connected = not paused_reason and (writes or (
                probe.get("destinationCheckRequired") is True and probe.get("ok") is True and bool(bot.get("id"))
            ))
            if not connected:
                conn.execute(
                    """
                    UPDATE tracker_connectors
                    SET paused = TRUE,
                        paused_reason = COALESCE(%s, paused_reason, 'test_failed'),
                        bot_forge_user_id = COALESCE(%s, bot_forge_user_id),
                        bot_login = COALESCE(%s, bot_login),
                        updated_at = NOW()
                    WHERE id = %s
                    """,
                    (
                        paused_reason,
                        str(bot.get("id") or "") or None,
                        str(bot.get("login") or "") or None,
                        connector_id,
                    ),
                )
            else:
                conn.execute(
                    """
                    UPDATE tracker_connectors
                    SET bot_forge_user_id = %s,
                        bot_login = %s,
                        paused_reason = CASE
                            WHEN paused_reason = ANY(%s) THEN NULL
                            WHEN paused THEN paused_reason ELSE NULL
                        END,
                        updated_at = NOW()
                    WHERE id = %s
                    """,
                    (
                        str(bot.get("id") or "") or None,
                        str(bot.get("login") or "") or None,
                        sorted(WRITE_BLOCKING_REASONS),
                        connector_id,
                    ),
                )
            TrackerStore(conn).audit(
                action="connector.test",
                actor_user_id=actor_user_id,
                connector_id=connector_id,
                detail={"ok": connected, "pausedReason": paused_reason, "writesEnabled": writes},
            )
            conn.commit()
            public = self._public(TrackerStore(conn).get_connector(connector_id), conn)
            public["test"] = {
                "ok": connected,
                "writesEnabled": writes,
                "pausedReason": paused_reason,
                "visibility": probe.get("visibility"),
                "permissions": probe.get("permissions") or {},
            }
            return public

    def list_repositories(self, connector_id: str) -> list[dict[str, Any]]:
        """Repositories the connector's installation can publish to (admin picker)."""

        with self.connection() as conn:
            self.require_issue_capable(conn, connector_id)
            row, _, material = self._installation_material(conn, connector_id)
            if material is None:
                raise ProviderError("auth_lost", "Connector has no installation credentials.")
        if self._repository_lister is not None:
            return self._repository_lister(row, material)
        return kit_for(str(row["provider"]), instance_kind=str(row.get("instance_kind") or "")).list_repositories(
            row, material
        )

    def _run_test(self, row: Mapping[str, Any], material: Mapping[str, str]) -> dict[str, Any]:
        if self._tester is not None:
            return self._tester(row, material)
        return kit_for(str(row["provider"]), instance_kind=str(row.get("instance_kind") or "")).test_connection(
            row, material
        )

    def _installation_material(
        self, conn: Any, connector_id: str
    ) -> tuple[dict[str, Any], str | None, dict[str, Any] | None]:
        row = self._require(conn, connector_id)
        envelope = conn.execute(
            "SELECT credential_envelope FROM tracker_connectors WHERE id = %s",
            (connector_id,),
        ).fetchone()
        blob = (envelope or {}).get("credential_envelope")
        if not blob:
            return row, None, None
        return row, blob, decrypt_material(connector_id, blob, settings=self.settings)

    def _reject_disallowed_bot_credentials(
        self, provider: str, instance_kind: str, credentials: Mapping[str, Any]
    ) -> None:
        if is_issue_provider(provider, instance_kind=instance_kind):
            return
        host = host_kit(provider)
        if host.issues is not None and host.issues.has_credentials(credentials):
            # Trigger the canonical capability_missing error for linking-only instances.
            kit_for(provider, instance_kind=instance_kind)

    def _encrypt(
        self,
        provider: str,
        connector_id: str,
        credentials: Mapping[str, str],
        *,
        instance_kind: str | None = None,
    ) -> str:
        kit = kit_for(provider, instance_kind=instance_kind)
        payload = kit.credential_payload(credentials)
        kit.require_complete(payload)
        if self._uses_env_bootstrap(payload):
            raise ProviderError("invalid_request", "Do not store process environment tokens as connector credentials.")
        return encrypt_secret(json.dumps(payload), _context(connector_id), settings=self.settings)

    def _merge_envelope(
        self,
        provider: str,
        connector_id: str,
        credentials: Mapping[str, str],
        existing_blob: str | None,
        *,
        instance_kind: str | None = None,
    ) -> str | None:
        """Rotate only the envelope fields the admin filled in; keep the rest."""

        kit = kit_for(provider, instance_kind=instance_kind)
        if not kit.has_credentials(credentials):
            return None
        payload = kit.credential_payload(credentials)
        if existing_blob:
            merged = decrypt_material(connector_id, existing_blob, settings=self.settings)
            for key in kit.credential_fields:
                if payload[key]:
                    merged[key] = payload[key]
            payload = merged
        return self._encrypt(provider, connector_id, payload, instance_kind=instance_kind)

    def _apply_credential_sidecars(self, conn: Any, connector_id: str, credentials: Mapping[str, str]) -> None:
        webhook_secret = str(credentials.get("webhookSecret") or credentials.get("webhook_secret") or "").strip()
        if webhook_secret:
            store_webhook_secret(conn, connector_id, webhook_secret, settings=self.settings)
        oauth_client_id = str(credentials.get("oauthClientId") or credentials.get("oauth_client_id") or "").strip()
        oauth_client_secret = str(
            credentials.get("oauthClientSecret") or credentials.get("oauth_client_secret") or ""
        ).strip()
        if oauth_client_id or oauth_client_secret:
            store_oauth_client(
                conn,
                connector_id,
                client_id=oauth_client_id,
                client_secret=oauth_client_secret,
                settings=self.settings,
            )

    def _uses_env_bootstrap(self, material: Mapping[str, str]) -> bool:
        """True when an envelope secret is the process's own GITHUB_TOKEN."""

        token = str(getattr(self.settings, "GITHUB_TOKEN", "") or "")
        return bool(token) and any(str(value) == token for value in material.values())

    def _validate_identity(self, provider: str, instance_kind: str, base_url: str) -> None:
        if provider not in ALLOWED_PROVIDERS:
            raise ProviderError("invalid_request", "Unsupported tracker provider.")
        if instance_kind not in INSTANCE_KINDS_BY_PROVIDER[provider]:
            raise ProviderError("invalid_request", f"Unsupported {provider} instance kind.")
        host_kit(provider).validate_instance(instance_kind, base_url)

    def _require(self, conn: Any, connector_id: str) -> dict[str, Any]:
        try:
            return TrackerStore(conn).get_connector(connector_id)
        except KeyError as exc:
            raise ConnectorNotFound(connector_id) from exc

    def _set_paused(
        self,
        connector_id: str,
        actor_user_id: str,
        *,
        paused: bool,
        reason: str,
        action: str,
    ) -> dict[str, Any]:
        with self.connection() as conn:
            self._require(conn, connector_id)
            conn.execute(
                """
                UPDATE tracker_connectors
                SET paused = %s, paused_reason = %s, updated_at = NOW()
                WHERE id = %s
                """,
                (paused, reason if paused else None, connector_id),
            )
            TrackerStore(conn).audit(
                action=action,
                actor_user_id=actor_user_id,
                connector_id=connector_id,
                detail={"reason": reason} if paused else {},
            )
            conn.commit()
            return self._public(TrackerStore(conn).get_connector(connector_id), conn)

    def webhook_url(self, connector_id: str, *, provider: str = "github") -> str | None:
        """Inbound webhook URL the forge must be given, derived from ``PUBLIC_BASE_URL``.

        ``None`` when no public origin is configured: the browser origin is not
        a substitute, because the forge — not the admin's browser — has to reach it.
        """

        base = str(getattr(self.settings, "PUBLIC_BASE_URL", "") or "").strip().rstrip("/")
        if not base:
            return None
        return f"{base}/api/trackers/webhooks/{provider}/{connector_id}"

    def _public(self, row: Mapping[str, Any], conn: Any) -> dict[str, Any]:
        dumped = json.dumps(dict(row), default=str)
        lowered = dumped.casefold()
        if "begin " in lowered or "privatekey" in lowered or "credential_envelope" in lowered:
            raise RuntimeError("connector public DTO leaked credential material")
        audit_count = conn.execute(
            "SELECT COUNT(*) AS n FROM tracker_audit WHERE connector_id = %s",
            (row["id"],),
        ).fetchone()
        status = connector_status(row)
        return {
            "id": row["id"],
            "provider": row["provider"],
            "displayName": row.get("display_name") or "",
            "instanceKind": row["instance_kind"],
            "baseUrl": row.get("base_url") or "",
            "status": status,
            "paused": bool(row.get("paused")),
            "pausedReason": row.get("paused_reason"),
            "bot": {
                "id": row.get("bot_forge_user_id"),
                "login": row.get("bot_login"),
            },
            "credentialConfigured": bool(row.get("credentialConfigured")),
            "webhookConfigured": webhook_configured(conn, str(row["id"])),
            "webhookUrl": self.webhook_url(
                str(row["id"]),
                provider=effective_provider(str(row["provider"]), str(row.get("instance_kind") or "")),
            ),
            "oauthClientConfigured": oauth_client_configured(conn, str(row["id"])),
            "writesEnabled": status == "ready",
            "auditCount": int((audit_count or {}).get("n") or 0),
            "host": connector_host(row),
            "capabilities": {
                "issues": is_issue_connector(row),
                "accountLinking": oauth_client_configured(conn, str(row["id"])),
            },
        }


def connector_host(row: Mapping[str, Any]) -> str:
    """The hostname people recognise, e.g. ``github.com`` or ``gitlab.acme.io``."""

    from urllib.parse import urlsplit

    base = str(row.get("base_url") or "").strip()
    if base:
        return urlsplit(base).hostname or base
    provider = str(row.get("provider") or "")
    return host_kit(provider).default_host if provider in INSTANCE_KINDS_BY_PROVIDER else ""
