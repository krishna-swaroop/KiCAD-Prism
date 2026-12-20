"""Process-local wakeups for the durable event log (ADR §3.10).

Each API process owns one PostgreSQL ``LISTEN`` connection, regardless of how
many sockets are connected. The listener runs on its own thread, so neither the
connection nor PostgreSQL I/O can occupy the event loop. A notification carries
nothing but a hint: the socket wakes, reads the committed rows after its own
cursor in a worker thread, and applies the caller's policy and folder
visibility there. Coalescing hints is safe for the same reason — a full queue
already means "read the log".
"""

from __future__ import annotations

import asyncio
from collections import defaultdict
from collections.abc import Iterable
import json
import logging
import threading

from app.services.event_log import CHANNEL
from app.services.postgres_database import connection_kwargs, postgres_dsn


logger = logging.getLogger(__name__)

# How long one LISTEN read waits before the thread checks for shutdown. Short
# enough that stop() returns promptly, long enough to cost no measurable idle.
_LISTEN_TIMEOUT_SECONDS = 1.0
_RECONNECT_MAX_SECONDS = 30.0


def _parse_notification(payload: str | None) -> tuple[str | None, str | None]:
    """Extract ``(topic, project_id)`` from a ``prism_events`` notification.

    Empty, plain-integer legacy, or unparseable payloads return ``(None, None)``
    so the broker falls back to waking every subscriber.
    """
    if not payload:
        return None, None
    try:
        parsed = json.loads(payload)
    except (TypeError, ValueError):
        return None, None
    if not isinstance(parsed, dict):
        return None, None
    raw_topic = parsed.get("topic")
    raw_project = parsed.get("projectId")
    topic = raw_topic if isinstance(raw_topic, str) and raw_topic else None
    project_id = raw_project if isinstance(raw_project, str) and raw_project else None
    return topic, project_id


class EventLiveBroker:
    def __init__(self) -> None:
        self._subscribers: set[asyncio.Queue[None]] = set()
        self._wildcard_subscribers: set[asyncio.Queue[None]] = set()
        self._topic_subscribers: dict[str, set[asyncio.Queue[None]]] = defaultdict(set)
        self._prefix_subscribers: dict[str, set[asyncio.Queue[None]]] = defaultdict(set)
        # Tracks each queue's registered (wildcard, exact_topics, prefixes) for O(k) cleanup.
        self._queue_registrations: dict[
            asyncio.Queue[None], tuple[bool, frozenset[str], frozenset[str]]
        ] = {}
        self._loop: asyncio.AbstractEventLoop | None = None
        self._thread: threading.Thread | None = None
        self._stop = threading.Event()
        self.ready = threading.Event()
        self._listener_reconnects = 0

    def metrics_snapshot(self) -> dict[str, float | int | bool]:
        return {
            "connections": len(self._subscribers),
            "listenerConnected": self.ready.is_set(),
            "listenerReconnects": self._listener_reconnects,
        }

    def subscribe(self, topics: Iterable[str] | None = None) -> asyncio.Queue[None]:
        queue: asyncio.Queue[None] = asyncio.Queue(maxsize=1)
        self._subscribers.add(queue)
        self.set_topics(queue, topics)
        return queue

    def set_topics(self, queue: asyncio.Queue[None], topics: Iterable[str] | None) -> None:
        """Update which topics wake ``queue``.

        ``topics=None`` subscribes to every event (wildcard). An empty iterable
        registers the socket without subscribing to any topic (e.g. before the
        initial subscribe frame or when every requested topic was forbidden).
        """
        if queue not in self._subscribers:
            return
        self._clear_queue_topics(queue)
        if topics is None:
            self._wildcard_subscribers.add(queue)
            self._queue_registrations[queue] = (True, frozenset(), frozenset())
            return

        wildcard = False
        exact: set[str] = set()
        prefixes: set[str] = set()
        for raw_topic in topics:
            if not raw_topic:
                continue
            if raw_topic == "*":
                wildcard = True
            elif raw_topic.endswith("*"):
                prefixes.add(raw_topic[:-1])
            else:
                exact.add(raw_topic)

        if wildcard:
            self._wildcard_subscribers.add(queue)
        else:
            for topic in exact:
                self._topic_subscribers[topic].add(queue)
            for prefix in prefixes:
                self._prefix_subscribers[prefix].add(queue)
        self._queue_registrations[queue] = (
            wildcard,
            frozenset() if wildcard else frozenset(exact),
            frozenset() if wildcard else frozenset(prefixes),
        )

    def _clear_queue_topics(self, queue: asyncio.Queue[None]) -> None:
        previous = self._queue_registrations.pop(queue, None)
        if previous is None:
            return
        wildcard, exact, prefixes = previous
        if wildcard:
            self._wildcard_subscribers.discard(queue)
        for topic in exact:
            group = self._topic_subscribers.get(topic)
            if group is not None:
                group.discard(queue)
                if not group:
                    self._topic_subscribers.pop(topic, None)
        for prefix in prefixes:
            group = self._prefix_subscribers.get(prefix)
            if group is not None:
                group.discard(queue)
                if not group:
                    self._prefix_subscribers.pop(prefix, None)

    def unsubscribe(self, queue: asyncio.Queue[None]) -> None:
        self._clear_queue_topics(queue)
        self._subscribers.discard(queue)

    def wake(self, topic: str | None = None, *, project_id: str | None = None) -> None:
        resolved_topic = topic or (f"project:{project_id}" if project_id else None)
        if resolved_topic is None:
            targets: Iterable[asyncio.Queue[None]] = tuple(self._subscribers)
        else:
            matched: set[asyncio.Queue[None]] = set(self._wildcard_subscribers)
            exact = self._topic_subscribers.get(resolved_topic)
            if exact:
                matched.update(exact)
            if self._prefix_subscribers:
                for prefix, queues in self._prefix_subscribers.items():
                    if resolved_topic.startswith(prefix):
                        matched.update(queues)
            targets = tuple(matched)
        for queue in targets:
            if not queue.full():
                queue.put_nowait(None)

    def start(self) -> None:
        if self._thread is not None:
            return
        self._loop = asyncio.get_running_loop()
        self._stop.clear()
        self.ready.clear()
        self._thread = threading.Thread(
            target=self._listen, name="event-live-listener", daemon=True
        )
        self._thread.start()

    async def stop(self) -> None:
        thread, self._thread = self._thread, None
        self._stop.set()
        if thread is not None:
            # The LISTEN read wakes at least once a second, so the join is short.
            await asyncio.to_thread(thread.join, _LISTEN_TIMEOUT_SECONDS * 5)
        self._subscribers.clear()
        self._wildcard_subscribers.clear()
        self._topic_subscribers.clear()
        self._prefix_subscribers.clear()
        self._queue_registrations.clear()
        self._loop = None
        self.ready.clear()

    def _wake_from_listener(
        self,
        topic: str | None = None,
        project_id: str | None = None,
    ) -> None:
        loop = self._loop
        if loop is None or loop.is_closed():
            return
        try:
            loop.call_soon_threadsafe(
                lambda: self.wake(topic, project_id=project_id)
            )
        except RuntimeError:
            # The loop closed between the check and the call; nobody is listening.
            pass

    def _listen(self) -> None:
        import psycopg

        delay = 1.0
        connected_once = False
        while not self._stop.is_set():
            try:
                dsn = postgres_dsn()
                kwargs = connection_kwargs(dsn)
                kwargs["autocommit"] = True
                with psycopg.connect(dsn, **kwargs) as conn:
                    conn.execute(f"LISTEN {CHANNEL}")
                    if connected_once:
                        self._listener_reconnects += 1
                        self._wake_from_listener()
                    connected_once = True
                    delay = 1.0
                    self.ready.set()
                    while not self._stop.is_set():
                        # Ends after the timeout with no notification, which is
                        # when the loop re-checks for shutdown.
                        for notification in conn.notifies(timeout=_LISTEN_TIMEOUT_SECONDS):
                            topic, project_id = _parse_notification(notification.payload)
                            self._wake_from_listener(topic, project_id)
            except Exception:
                if self._stop.is_set():
                    break
                logger.exception(
                    "Event change listener disconnected; sockets still replay the durable log"
                )
                self.ready.clear()
            if self._stop.wait(delay):
                break
            delay = min(delay * 2, _RECONNECT_MAX_SECONDS)
        self.ready.clear()


broker = EventLiveBroker()
