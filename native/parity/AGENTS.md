# native/parity/ — goldens and the parity runner

Start with `README.md`.

- `goldens/` were captured from the removed Python producers and are frozen: capture runs only from a checkout of the baseline commit.
- The runner (`prism_parity`) stays stdlib only.
- The private corpus's manifests and goldens never enter the repository.
- The HLR harness (`hlr/`) needs Cruncher, which this tree no longer installs; it runs only from the baseline checkout, and the committed HLR goldens are the reference.
