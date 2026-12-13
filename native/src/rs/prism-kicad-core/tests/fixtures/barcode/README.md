# zint 2.15.0 barcode fixtures

`zint-2.15.0-modules.jsonl` holds the module matrices zint 2.15.0 produces when
it is called the way KiCad 10 calls it (`pcbnew/pcb_barcode.cpp`,
`PCB_BARCODE::ComputeBarcode`). `tests/barcode_zint_parity.rs` checks the port in
`src/barcode/` against every line.

One JSON object per line:

- `kind`: `qr`, `microqr`, `datamatrix`, `code39` or `code128`;
- `ecc`: `L`, `M`, `Q` or `H` for QR and Micro QR, otherwise `null`;
- `text`: the barcode text;
- either `width`, `rows` and `modules`, or `"error": true` where zint rejects
  the input.

Each `modules` entry is one row, as its bits written most significant first
(dark = 1), right-padded with zeros to whole hex digits.

## Regenerating

`zprobe.c` reads `kind<TAB>ecc<TAB>text` lines and prints `width rows row...`
(or `ERR message`). Build it against the zint backend that KiCad vendors, where
`ZINT` is `kicad/thirdparty/zint/backend`:

```bash
cc -O1 -w -DZINT_NO_PNG -I"$ZINT" -o zprobe zprobe.c $(ls "$ZINT"/*.c | grep -v /png.c) -lm
```

The cases are random texts from fixed character pools: digits, the QR
alphanumeric set, lower case, mixed punctuation, printable ASCII and non-ASCII
including CJK. Lengths run up to the symbol limits, at every ECC level. A few
hand-picked cases are added, such as Code 128 digits before a Latin-1
character. The parity test needs only the fixture, not zint.
