# dsh-ar-aging

[![License](https://img.shields.io/badge/license-Apache%202.0-blue.svg)](LICENSE) [![DSH plugin](https://img.shields.io/badge/dsh--plugin-✅-green)](https://github.com/topics/dsh-plugin)

[简体中文](README.md) · [繁體中文](README-zh-TW.md) · [English](README-en.md) · [日本語](README-ja.md) · [한국어](README-ko.md) · [हिन्दी](README-hi.md) · [Español](README-es.md) · [Português](README-pt.md) · [Français](README-fr.md) · [Deutsch](README-de.md) · [Русский](README-ru.md)

**Local-only accounts receivable aging plugin for DeepSeek Harness: computes five fixed aging buckets from invoice date, overdue status from due date, customer summaries, and top overdue rankings, then exports SHA-256 verified CSVs.**

![dsh-ar-aging tool result card in DeepSeek Harness Web UI](docs/assets/dsh-ar-aging-tool-card-2026-12-13.png)

<!-- automd:compat -->
DSH `>=0.4.0-rc.1 <0.5.0-0` · Node `^24.22.3 || >=26.13.1` · Apache-2.0 · Zero runtime dependencies
<!-- /automd:compat -->

<!-- automd:npm-downloads -->
> npm total downloads: **2,990** (2026-11-02 to 2026-12-21, [official API](https://api.npmjs.org/downloads/point/2026-11-02:2026-12-21/dsh-ar-aging); raw npm count incl. CI/mirrors/bots)
<!-- /automd:npm-downloads -->

## Overview

`dsh-ar-aging` processes single-currency accounts receivable CSV ledgers (≤ 20 MB) completely offline using three tools. It separates invoice-date aging (`0-30`, `31-60`, `61-90`, `91-180`, `180+`) from due-date delinquency (`due_date < as_of`), ranks top overdue customers, and writes summary or detail CSV exports without network calls, model calls, or edits to source files.

> **Status notice**: Currently `alpha` and verified on public synthetic fixtures only; contains no customer data and makes no production or audit-opinion claims.

## Quick Start

1. Install the plugin:

```sh
dsh plugin --profile <profile> add dsh-ar-aging
```

2. Verify registration and run the golden quickstart fixture:

```sh
# macOS / Linux
dsh --profile <profile> --dump-config | grep dsh-ar-aging
# Windows PowerShell
dsh --profile <profile> --dump-config | Select-String dsh-ar-aging
node samples/quickstart/run.mjs --check
```

3. Prompt the agent with your ledger:

```text
Generate an AR aging report as of 2026-06-30 with five buckets, customer summary, and top overdue customers, then export CSV.
```

![dsh-ar-aging quickstart output](docs/assets/quickstart.png)

To uninstall, run `dsh plugin --profile <profile> remove dsh-ar-aging`.

## Core Capabilities

- **Dual-clock five-bucket aging**: Computes age from `invoice_date` into `0-30`, `31-60`, `61-90`, `91-180`, and `180+`, while computing overdue status strictly from `due_date < as_of`.
- **Customer summaries & top overdue**: Sorts customers by outstanding balance and ranks top overdue accounts (`top_n` default `5`, range `1–50`).
- **Dual CSV export layouts**: Supports `layout=summary` (customer × bucket matrix with `TOTAL` row) and `layout=detail` (one row per open invoice) with `sha256` digests.
- **Zero dependencies & actionable errors**: Supports RFC 4180 CSV, Chinese header aliases, GBK fallback, and structured error codes (`E_AR_XXX`) with next-step guidance.

## How It Works

![dsh-ar-aging architecture diagram](docs/assets/dsh-ar-aging-flow-v5-light.svg)

`ar_ingest` validates CSV headers, single-currency integrity, and integer-cent amounts (returning a 5-row preview). `ar_aging` evaluates aging buckets and overdue ratios against an explicit `as_of` date (excluding settled invoices from open buckets). `ar_export` writes the resulting CSV under `$DSH_HOME/dsh-ar-aging/exports/`.

## Commands, Tools & UI

| Tool | Risk | Purpose |
|---|---|---|
| `ar_ingest` | R0 read-only | Validates and normalizes an AR CSV ledger, returning totals and a 5-row preview |
| `ar_aging` | R0 read-only | Computes five aging buckets, customer totals, overdue ratio, and top overdue list |
| `ar_export` | R1 local write | Exports `summary` or `detail` CSV locally and returns path plus `sha256` |

## Configuration

No Cordis config keys are needed; all options are passed per tool call. See [docs/configuration.md](docs/configuration.md) for parameters, header aliases, rules, and `DSH_AR_AGING_HOME`.

```yaml
- insert:
    - id: dsh-ar-aging
      name: dsh-ar-aging
```

## Security Boundaries, Permissions & Known Limitations

- **Read/write boundaries**: Reads only the user-specified CSV (≤ 20 MB) and writes only to `$DSH_HOME/dsh-ar-aging/exports/`. Source CSVs are never modified.
- **Offline execution**: No network requests, external services, or model calls.
- **Scope limits**: Single currency per file (no FX conversion); does not handle negative credit memos, bad-debt provisions, write-offs, or direct PDF/Excel input.

## Compatibility

- **DeepSeek Harness**: `>=0.4.0-rc.1 <0.5.0-0`
- **Node.js**: `^24.22.3 || >=26.13.1` (zero runtime dependencies)
- **Peer Dependencies**: `@deepseek-ai/cordis`, `@deepseek-ai/dsh-tools`

## Extensions & Advanced Usage

Override the local write root during testing via `DSH_AR_AGING_HOME`, or run `pnpm run quickstart` to validate output against the bundled 13-row synthetic golden fixture (`samples/quickstart/expected/result.json`).

## FAQ

- **Is aging calculated from invoice date or due date?**
  Aging uses `invoice_date` (`as_of - invoice_date`), whereas overdue status uses `due_date` (`due_date < as_of`). A 100-day-old invoice that is not yet due appears in `91-180` with `0` overdue amount.
- **How are multiple currencies handled?**
  One CSV file must contain a single 3-letter currency code; mixed currencies raise `E_AR_CSV_ROW`. Split files by currency or convert in your ERP first.
- **Are amounts in whole currency units or cents?**
  Tool inputs and JSON outputs use integer cents (`128000000` = 1,280,000.00), while exported CSVs format values to two decimal places.

## Ecosystem & Interoperability

Pairs directly with `dsh-ar-collection`, `dsh-ap-three-way`, and `dsh-bankrec` in the PerryLink finance plugin family. See the full 99-plugin catalog in [docs/family.md](docs/family.md).

## Development & License

- Local verification: `pnpm run check` (runs `lint`, `typecheck`, `test`, and `gate`)
- License: Apache-2.0 (see [LICENSE](LICENSE))

<!-- automd:footer -->
© PerryLink · Apache-2.0 · [GitHub](https://github.com/PerryLink/dsh-ar-aging)
<!-- /automd:footer -->
