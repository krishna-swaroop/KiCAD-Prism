"""Command line: ``python -m prism_parity <command>`` (run from ``native/parity``).

Commands:
  compare   diff bundles (or directories of projection JSON) against goldens
  selftest  prove the runner on hand-made bundles built from the goldens
  inputs    check that the committed fixtures still hash to their goldens' inputs
  oracle    check nets and counts against kicad-cli (KiCad 10.0.6)
"""

from __future__ import annotations

import argparse
import sys

from . import fixtures as fx


def cmd_compare(args) -> int:
    from . import compare

    return compare.main(args)


def cmd_bundles(args) -> int:
    from . import build

    return build.main(args)


def cmd_selftest(args) -> int:
    from . import selftest

    return selftest.main(args)


def cmd_inputs(args) -> int:
    from . import compare

    return compare.check_inputs(args)


def cmd_oracle(args) -> int:
    from . import oracle

    return oracle.main(args)


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(prog="prism_parity", description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = parser.add_subparsers(dest="command", required=True)

    p = sub.add_parser("compare", help="diff bundles against goldens")
    p.add_argument("target", nargs="?", help="one bundle: a .prism file, a directory with projections/, or a directory of <member>.json")
    p.add_argument("--case", help="the fixture or corpus id the single target is a bundle of")
    p.add_argument("--bundles", help="a directory holding <case>.prism or <case>/ for many cases")
    p.add_argument("--cases", default="all", help="comma-separated case ids (with --bundles)")
    p.add_argument("--members", default="all", help="comma-separated member stems")
    p.add_argument("--goldens", default=str(fx.GOLDENS_DIR), help="golden directory (default: native/parity/goldens)")
    p.add_argument("--divergences", default=str(fx.PARITY_DIR / "divergences"), help="accepted divergences directory")
    p.add_argument("--require-all", action="store_true", help="fail when a case or member is missing from the bundles")
    p.add_argument("--max-diffs", type=int, default=20, help="differences listed per member (all are counted)")
    p.add_argument("--json", help="write the full report as JSON to this path")
    p.add_argument("--quiet", action="store_true", help="print only failures and the summary")
    p.add_argument("--validate", action="store_true", help="also validate each member against its schema (needs node and native/node_modules)")
    p.set_defaults(func=cmd_compare)

    p = sub.add_parser("bundles", help="build every fixture's parse-stage bundle with prism-kicad")
    p.add_argument("--prism-kicad", required=True, help="the prism-kicad binary")
    p.add_argument("--out", required=True, help="directory for <case>.prism")
    p.add_argument("--cases", default="all", help="comma-separated case ids")
    p.add_argument("--no-upgrade", action="store_true", help="do not look for KiCad: skip cases whose sources need its upgrade")
    p.set_defaults(func=cmd_bundles)

    p = sub.add_parser("selftest", help="run the runner on the goldens themselves and on a deliberate change")
    p.add_argument("--goldens", default=str(fx.GOLDENS_DIR))
    p.add_argument("--work", help="where to build the hand-made bundles (default: a temporary directory)")
    p.set_defaults(func=cmd_selftest)

    p = sub.add_parser("inputs", help="check the committed fixtures against their goldens' recorded inputs")
    p.add_argument("--goldens", default=str(fx.GOLDENS_DIR))
    p.add_argument("--cases", default="all")
    p.set_defaults(func=cmd_inputs)

    p = sub.add_parser("oracle", help="kicad-cli netlist and board-stats checks")
    p.add_argument("--cases", default="all")
    p.add_argument("--corpus", help="a corpus manifest instead of the committed fixtures")
    p.add_argument("--goldens", default=str(fx.GOLDENS_DIR))
    p.add_argument("--scratch")
    p.add_argument("--json", help="write the report as JSON")
    p.set_defaults(func=cmd_oracle)

    args = parser.parse_args(argv)
    return args.func(args)


if __name__ == "__main__":
    sys.exit(main())
