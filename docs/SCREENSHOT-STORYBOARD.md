# dsh-ar-aging Screenshot Storyboard

- **Target surface**: DeepSeek Harness Web UI (`1440x900`, light theme, sanitized synthetic data from `samples/quickstart/input/ar-ledger.csv`).
- **Existing assets**:
  - `docs/assets/dsh-ar-aging-tool-card-2026-12-13.png` — real tool result card in DSH Web UI.
  - `docs/assets/quickstart.png` — quickstart aging output preview.
  - `docs/assets/dsh-ar-aging-flow-v5-light.svg` — three-tool local workflow diagram.
  - `docs/social-preview.png` — repository social preview card.

## Shot List

1. **Shot 1 — Ingest & Bucket Summary**: Run the quickstart prompt (`as_of=2026-06-30`) on `samples/quickstart/input/ar-ledger.csv`, capturing the `ar_ingest` 5-row preview and the `ar_aging` five-bucket breakdown (`0-30`, `31-60`, `61-90`, `91-180`, `180+`) plus overdue ratio.
2. **Shot 2 — Customer Summary & Top Overdue**: Highlight the ranked customer table and `top_n=5` overdue customer list in the tool result card.
3. **Shot 3 — SHA-256 CSV Export**: Show the `ar_export` result card confirming `summary`/`detail` CSV creation under `$DSH_HOME/dsh-ar-aging/exports/` with `sha256` digest and zero outbound network calls.
