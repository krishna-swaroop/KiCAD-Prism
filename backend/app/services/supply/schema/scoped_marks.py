"""Change marks for catalog writes, scoped to the projects and parts they can change (catalog ledger step ``supply_scoped_catalog_marks``).

A project's rollup reads the catalog through its BOM lines: the component a line places by Prism ID (its identity, its approved
alternates, its stock), whether the library has the line's part number at all, and, for a line that places nothing, the component
whose main part it is. Step 20 marked every rollup (``*``) on any write to ``components``, ``component_parts`` or
``inventory_levels``, so one catalog edit made every kept rollup stale and the next refresh worked all of them out again.

These triggers mark only what the written rows can reach (kind ``catalog``, see ``freshness.READS``):

* the projects with a BOM line that names the component (``supply_bom_usage.prism_id``) or has its part number in compact form
  (``match_key``, the same compact form the catalog compares: ``component_identity.compact_number_sql``);
* the parts the component counts for (``component_parts``) and the parts of the rows written, which are the keys a rollup lists in
  ``part_ids``.

Statement triggers with transition tables, so a bulk write (a stock sync, an import) looks the projects up once. An update marks
only when it changes what a rollup reads. Two writes still mark every rollup, because they can change every line's answer: the
first stock row appearing or the last one going (the stores' "not connected" state is global) and ``TRUNCATE``.
"""

from __future__ import annotations

from app.services.catalog.component_identity import compact_number_sql

TABLES = ("components", "component_parts", "inventory_levels")

_COMPONENT_NUMBER = compact_number_sql("{alias}.normalized_part_number")

FUNCTIONS: tuple[str, ...] = (
    """
    CREATE OR REPLACE FUNCTION supply_mark_catalog(ids TEXT[], numbers TEXT[], part_ids TEXT[]) RETURNS void LANGUAGE plpgsql AS $$
    DECLARE
        compact TEXT[];
    BEGIN
        compact := ARRAY(
            SELECT DISTINCT n FROM unnest(COALESCE(numbers, '{}'::text[]) || ARRAY(
                SELECT __NUMBER__ FROM components c WHERE c.id = ANY(COALESCE(ids, '{}'::text[]))
            )) AS n WHERE n <> ''
        );
        INSERT INTO supply_dirty (kind, key)
        SELECT 'catalog', q.k FROM (
            SELECT u.project_id AS k FROM supply_bom_usage u WHERE u.prism_id = ANY(COALESCE(ids, '{}'::text[]))
            UNION SELECT u.project_id FROM supply_bom_usage u WHERE u.match_key = ANY(compact)
            UNION SELECT cp.part_id FROM component_parts cp WHERE cp.component_id = ANY(COALESCE(ids, '{}'::text[]))
            UNION SELECT p FROM unnest(COALESCE(part_ids, '{}'::text[])) AS p
        ) q
        WHERE q.k IS NOT NULL AND NOT EXISTS (
            SELECT 1 FROM supply_dirty d WHERE d.kind = 'catalog' AND d.key = q.k AND d.xid = ((pg_current_xact_id())::text)::bigint
        );
    END;
    $$;
    """.replace("__NUMBER__", _COMPONENT_NUMBER.format(alias="c")),
    """
    CREATE OR REPLACE FUNCTION supply_mark_catalog_rows() RETURNS trigger LANGUAGE plpgsql AS $$
    DECLARE
        ids TEXT[] := '{}';
        numbers TEXT[] := '{}';
        part_ids TEXT[] := '{}';
        everything BOOLEAN := FALSE;
        written BIGINT;
    BEGIN
        IF TG_TABLE_NAME = 'components' THEN
            -- Not ``updated_at`` alone: no rollup reads it.
            IF TG_OP = 'INSERT' THEN
                SELECT COALESCE(array_agg(id), '{}'), COALESCE(array_agg(__NEW__), '{}') INTO ids, numbers FROM new_rows;
            ELSIF TG_OP = 'DELETE' THEN
                SELECT COALESCE(array_agg(id), '{}'), COALESCE(array_agg(__OLD__), '{}') INTO ids, numbers FROM old_rows;
            ELSE
                -- Full join: a row whose id changed has no partner on one side, and both of its ids are affected.
                SELECT COALESCE(array_agg(x.id), '{}'), COALESCE(array_agg(x.num), '{}') INTO ids, numbers FROM (
                    SELECT o.id AS id, __OLD_O__ AS num FROM old_rows o FULL JOIN new_rows n ON n.id = o.id
                    WHERE o.id IS NULL OR n.id IS NULL OR (to_jsonb(o) - 'updated_at') IS DISTINCT FROM (to_jsonb(n) - 'updated_at')
                    UNION ALL
                    SELECT n.id, __NEW_N__ FROM old_rows o FULL JOIN new_rows n ON n.id = o.id
                    WHERE o.id IS NULL OR n.id IS NULL OR (to_jsonb(o) - 'updated_at') IS DISTINCT FROM (to_jsonb(n) - 'updated_at')
                ) x;
            END IF;
        ELSIF TG_TABLE_NAME = 'component_parts' THEN
            IF TG_OP = 'INSERT' THEN
                SELECT COALESCE(array_agg(component_id), '{}'), COALESCE(array_agg(part_id), '{}') INTO ids, part_ids FROM new_rows;
            ELSIF TG_OP = 'DELETE' THEN
                SELECT COALESCE(array_agg(component_id), '{}'), COALESCE(array_agg(part_id), '{}') INTO ids, part_ids FROM old_rows;
            ELSE
                -- Full join on the key: a changed component_id or part_id leaves rows without a partner, and both sides are affected.
                SELECT COALESCE(array_agg(x.cid), '{}'), COALESCE(array_agg(x.pid), '{}') INTO ids, part_ids FROM (
                    SELECT o.component_id AS cid, o.part_id AS pid FROM old_rows o FULL JOIN new_rows n ON (n.component_id, n.part_id) = (o.component_id, o.part_id)
                    WHERE o.component_id IS NULL OR n.component_id IS NULL OR (o.role, o.approval) IS DISTINCT FROM (n.role, n.approval)
                    UNION ALL
                    SELECT n.component_id, n.part_id FROM old_rows o FULL JOIN new_rows n ON (n.component_id, n.part_id) = (o.component_id, o.part_id)
                    WHERE o.component_id IS NULL OR n.component_id IS NULL OR (o.role, o.approval) IS DISTINCT FROM (n.role, n.approval)
                ) x;
            END IF;
        ELSE
            -- A stock row's fetch time and bookkeeping change on every read; what a rollup reads is the quantity and where it counts.
            IF TG_OP = 'INSERT' THEN
                SELECT COALESCE(array_agg(component_id), '{}'), count(*) INTO ids, written FROM new_rows;
                everything := written > 0 AND NOT EXISTS (
                    SELECT 1 FROM inventory_levels l WHERE NOT EXISTS (
                        SELECT 1 FROM new_rows n WHERE (n.source, n.component_id, n.location_key) = (l.source, l.component_id, l.location_key)));
            ELSIF TG_OP = 'DELETE' THEN
                SELECT COALESCE(array_agg(component_id), '{}'), count(*) INTO ids, written FROM old_rows;
                everything := written > 0 AND NOT EXISTS (SELECT 1 FROM inventory_levels);
            ELSE
                -- Full join on the key: moving a stock row to another component (or source/location) affects both components.
                SELECT COALESCE(array_agg(x.cid), '{}') INTO ids FROM (
                    SELECT o.component_id AS cid FROM old_rows o FULL JOIN new_rows n ON (n.source, n.component_id, n.location_key) = (o.source, o.component_id, o.location_key)
                    WHERE o.component_id IS NULL OR n.component_id IS NULL OR (o.quantity, o.allocated, o.uom, o.inventory_status, o.external, o.source_id)
                          IS DISTINCT FROM (n.quantity, n.allocated, n.uom, n.inventory_status, n.external, n.source_id)
                    UNION ALL
                    SELECT n.component_id FROM old_rows o FULL JOIN new_rows n ON (n.source, n.component_id, n.location_key) = (o.source, o.component_id, o.location_key)
                    WHERE o.component_id IS NULL OR n.component_id IS NULL OR (o.quantity, o.allocated, o.uom, o.inventory_status, o.external, o.source_id)
                          IS DISTINCT FROM (n.quantity, n.allocated, n.uom, n.inventory_status, n.external, n.source_id)
                ) x;
            END IF;
        END IF;
        IF everything THEN
            INSERT INTO supply_dirty (kind, key)
            SELECT 'rollup', '*' WHERE NOT EXISTS (
                SELECT 1 FROM supply_dirty d WHERE d.kind = 'rollup' AND d.key = '*' AND d.xid = ((pg_current_xact_id())::text)::bigint);
        END IF;
        IF cardinality(ids) > 0 OR cardinality(part_ids) > 0 THEN
            PERFORM supply_mark_catalog(ids, numbers, part_ids);
        END IF;
        RETURN NULL;
    END;
    $$;
    """
    .replace("__NEW_N__", _COMPONENT_NUMBER.format(alias="n"))
    .replace("__OLD_O__", _COMPONENT_NUMBER.format(alias="o"))
    .replace("__NEW__", compact_number_sql("normalized_part_number"))
    .replace("__OLD__", compact_number_sql("normalized_part_number")),
)


def _triggers(table: str) -> tuple[str, ...]:
    call = "FOR EACH STATEMENT EXECUTE FUNCTION supply_mark_catalog_rows()"
    return (
        f"CREATE OR REPLACE TRIGGER trg_supply_mark_catalog_{table}_insert AFTER INSERT ON {table} REFERENCING NEW TABLE AS new_rows {call}",
        f"CREATE OR REPLACE TRIGGER trg_supply_mark_catalog_{table}_update AFTER UPDATE ON {table} "
        f"REFERENCING OLD TABLE AS old_rows NEW TABLE AS new_rows {call}",
        f"CREATE OR REPLACE TRIGGER trg_supply_mark_catalog_{table}_delete AFTER DELETE ON {table} REFERENCING OLD TABLE AS old_rows {call}",
        # Step 20's trigger of this name marked every rollup on any write; it keeps only the one write that still must.
        f"CREATE OR REPLACE TRIGGER trg_supply_mark_rollup_{table} AFTER TRUNCATE ON {table} FOR EACH STATEMENT EXECUTE FUNCTION supply_mark_all('rollup')",
    )


TRIGGERS: tuple[str, ...] = tuple(statement for table in TABLES for statement in _triggers(table))
