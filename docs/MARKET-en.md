# dsh-ar-aging Marketplace Overview

Local-only accounts receivable aging plugin for DeepSeek Harness. It ingests single-currency AR CSV ledgers (≤ 20 MB), computes five fixed aging buckets (`0-30`, `31-60`, `61-90`, `91-180`, `180+`) from `invoice_date`, tracks overdue status strictly from `due_date < as_of`, ranks top overdue customers, and exports SHA-256 verified `summary` or `detail` CSVs.

## Highlights

- **Dual-clock five-bucket aging**: Separates invoice-date aging from due-date delinquency while excluding settled invoices from open buckets.
- **Customer totals & top overdue rankings**: Ranks customers by outstanding balance and highlights top overdue accounts (`top_n` default `5`, range `1–50`).
- **Two CSV export layouts**: Outputs either a customer × bucket matrix with a `TOTAL` row (`summary`) or one row per open invoice (`detail`), each with a `sha256` digest.
- **Zero runtime dependencies & offline execution**: No network calls, no model calls, and source CSVs are never modified; writes only under `$DSH_HOME/dsh-ar-aging/exports/`.

## Tools

| Tool | Risk | Purpose |
|---|---|---|
| `ar_ingest` | R0 read-only | Validates and normalizes an AR CSV ledger, returning totals and a 5-row preview |
| `ar_aging` | R0 read-only | Computes five aging buckets, customer totals, overdue ratio, and top overdue list |
| `ar_export` | R1 local write | Exports `summary` or `detail` CSV locally and returns path plus `sha256` |

## Quick Start

```sh
dsh plugin --profile <profile> add dsh-ar-aging
```

Sample prompt (using `samples/quickstart/input/ar-ledger.csv`):

> Generate an AR aging report as of 2026-06-30 with five buckets, customer summary, and top overdue customers, then export CSV.

## Security & Scope

- Reads only the user-specified CSV (≤ 20 MB) and writes only to `$DSH_HOME/dsh-ar-aging/exports/` (overrideable via `DSH_AR_AGING_HOME`).
- Single currency per file only; excludes FX conversion, negative credit memos, bad-debt provisions, write-offs, and direct PDF/Excel parsing.
- Currently `alpha` and verified on public synthetic fixtures only; makes no audit-opinion or production claims.
