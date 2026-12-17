import "@typespec/json-schema";
import "./common.tsp";

using TypeSpec.JsonSchema;
using Prism.Contracts.Common;

/**
 * Bundle member `projections/design-block-groups.json`
 * (`prism.design_block_groups.a0`), written in stage `parse`: the groups that
 * KiCad made when it placed a design block. Library Manager's design blocks
 * (issue #1374) read it to show which projects placed a block. Field-by-field
 * sources are in `field-maps/design-block-groups.md`.
 *
 * KiCad 10 places a design block as a group by default and writes the
 * block's library identifier on it:
 * `(group "<name>" (uuid "<uuid>") (lib_id "<nickname>:<block>") (members …))`,
 * in the schematic sheet the block was placed on and in the board. A group
 * without `lib_id` was not made from a design block and is not listed.
 */
namespace Prism.Contracts.DesignBlockGroupsA0;

/**
 * Every design-block group of the project's schematic hierarchy and board.
 * The document only reports what the files say: whether the `lib_id` names
 * a block that exists anywhere is the reader's question.
 */
@jsonSchema
@id("urn:prism:schema:prism.design_block_groups:a0")
@extension("title", "Design block groups a0")
model DesignBlockGroupsA0 {
  /** Schema id of this document. */
  schema: "prism.design_block_groups.a0";

  /**
   * One entry per top-level `group` form with a non-empty `lib_id`, in each
   * schematic file of the hierarchy (each file once, however many sheet
   * instances use it) and in the project's board. Sorted by `document`
   * (`board` before `schematic`), then `documentPath`, then `uuid`, all in
   * code point order. Empty when no group carries a `lib_id`, or when the
   * project has no schematic and no board.
   */
  groups: DesignBlockGroup[];
}

/** The file a group is written in. */
enum DesignBlockGroupDocument {
  /** The project's board, `config.board`. */
  board,

  /** A schematic file of the hierarchy. */
  schematic,
}

/** One group that KiCad made when it placed a design block. */
model DesignBlockGroup {
  /** Whether the group is in the board or in a schematic file. */
  document: DesignBlockGroupDocument;

  /** Repository path of the `.kicad_pcb` or `.kicad_sch` that holds the group. */
  documentPath: RepoPath;

  /** The group's `(uuid …)`, as written. */
  uuid: KiCadUuid;

  /** The group's name, the string after `group`, as written; may be empty. */
  name: string;

  /**
   * The group's `(lib_id …)`, as written: `<library nickname>:<block name>`
   * of the design block it was placed from.
   */
  libId: LibId;

  /**
   * The `(members …)` uuids, in file order, as written. A member is a
   * symbol, wire, label or other item of the same file (schematic), or a
   * footprint, track, via, zone or other item (board).
   */
  memberUuids: KiCadUuid[];
}
