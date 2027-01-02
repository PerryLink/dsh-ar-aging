# dsh-ar-aging

[简体中文](README.md) · [繁體中文](README-zh-TW.md) · [English](README-en.md) · [日本語](README-ja.md) · [한국어](README-ko.md) · [हिन्दी](README-hi.md) · [Español](README-es.md) · [Português](README-pt.md) · [Français](README-fr.md) · [Deutsch](README-de.md) · [Русский](README-ru.md)

**DeepSeek Harness 向けの完全ローカル売掛金エイジングプラグイン：請求日から5つの固定エイジング区分を算出し、支払期日から延滞状況・顧客別集計・延滞上位顧客ランキングを生成して SHA-256 検証済み CSV を出力します。**

![DeepSeek Harness Web UI での dsh-ar-aging ツール結果カード](docs/assets/dsh-ar-aging-tool-card-2026-12-13.png)

DSH `>=0.4.0-rc.1 <0.5.0-0` · Node `^24.22.3 || >=26.13.1` · Apache-2.0 · ランタイム依存関係ゼロ

## 概要

`dsh-ar-aging` は、単一通貨の売掛金 CSV 台帳（20 MB 以下）を3つのツールで完全オフライン処理します。`invoice_date` 基準のエイジング（`0-30`、`31-60`、`61-90`、`91-180`、`180+`）と `due_date < as_of` 基準の延滞判定を明確に分離し、延滞上位顧客をランキングしてサマリーまたは明細 CSV を書き出します。ネットワーク通信、外部モデル呼び出し、元 CSV の変更は一切行いません。

> **ステータス注記**：現在は `alpha` 版であり、公開合成フィクスチャのみで検証されています。実顧客データは含まず、本番保証や監査意見の表明は行いません。

## クイックスタート

1. プラグインをインストールします：

```sh
dsh plugin --profile <profile> add dsh-ar-aging
```

2. 登録確認とゴールデンフィクスチャ検証を実行します：

```sh
# macOS / Linux
dsh --profile <profile> --dump-config | grep dsh-ar-aging
# Windows PowerShell
dsh --profile <profile> --dump-config | Select-String dsh-ar-aging
node samples/quickstart/run.mjs --check
```

3. 台帳を指定してエージェントにプロンプトを実行します：

```text
2026-06-30 基準で売掛金エイジング表（5区分・顧客別集計・延滞上位顧客）を作成し、CSV にエクスポートしてください。
```

![dsh-ar-aging クイックスタート出力](docs/assets/quickstart.png)

アンインストールは `dsh plugin --profile <profile> remove dsh-ar-aging` を実行してください。

## 主な機能

- **デュアルクロック5区分エイジング**：`invoice_date` から `0-30`、`31-60`、`61-90`、`91-180`、`180+` を計算し、`due_date < as_of` から延滞金額・延滞率を厳密に算出します。
- **顧客別集計と延滞上位ランキング**：未回収残高順に顧客を並べ替え、延滞上位顧客を抽出します（`top_n` は既定 `5`、範囲 `1–50`）。
- **2種類の CSV エクスポート形式**：`layout=summary`（`TOTAL` 行付き顧客×区分マトリクス）と `layout=detail`（未回収請求書1件1行）に対応し、`sha256` ダイジェストを返します。
- **ゼロ依存＆対処可能なエラー**：RFC 4180 CSV、中国語ヘッダー別名、GBK フォールバック、次アクション付きの構造化エラーコード（`E_AR_XXX`）に対応します。

## 仕組み

![dsh-ar-aging アーキテクチャ図](docs/assets/dsh-ar-aging-flow-v5-light.svg)

`ar_ingest` が CSV ヘッダー、単一通貨整合性、整数セント金額を検証して5行プレビューを返します。`ar_aging` が明示的な `as_of` 日付に対してエイジング区分と延滞率を算出します（決済済み請求書は未回収区分から除外）。`ar_export` が結果 CSV を `$DSH_HOME/dsh-ar-aging/exports/` に書き出します。

## コマンド・ツール・UI

| ツール | リスク | 用途 |
|---|---|---|
| `ar_ingest` | R0 読み取り専用 | 売掛金 CSV 台帳を検証・正規化し、合計値と5行プレビューを返す |
| `ar_aging` | R0 読み取り専用 | 5区分エイジング、顧客別合計、延滞率、延滞上位リストを算出 |
| `ar_export` | R1 ローカル書き込み | `summary` または `detail` CSV をローカル出力し、パスと `sha256` を返す |

## 設定

Cordis の設定キーは不要です。すべてのオプションはツール呼び出し時の引数として渡します。パラメータ、ヘッダー別名、ルール、`DSH_AR_AGING_HOME` の詳細は [docs/configuration.md](docs/configuration.md) を参照してください。

```yaml
- insert:
    - id: dsh-ar-aging
      name: dsh-ar-aging
```

## セキュリティ境界・権限・既知の制限

- **読み書き境界**：ユーザー指定の CSV（20 MB 以下）のみを読み取り、`$DSH_HOME/dsh-ar-aging/exports/` のみに書き込みます。元 CSV は一切変更しません。
- **完全オフライン実行**：ネットワーク通信、外部サービス、モデル呼び出しを行いません。
- **対象範囲の制限**：1ファイル単一通貨のみ（為替換算非対応）。マイナス金額のクレジットメモ、貸倒引当金、償却処理、PDF/Excel の直接読み込みは対象外です。

## 互換性

- **DeepSeek Harness**：`>=0.4.0-rc.1 <0.5.0-0`
- **Node.js**：`^24.22.3 || >=26.13.1`（ランタイム依存関係ゼロ）
- **Peer Dependencies**：`@deepseek-ai/cordis`、`@deepseek-ai/dsh-tools`

## 拡張と高度な使い方

テスト時は `DSH_AR_AGING_HOME` でローカル出力先を上書きできます。また `pnpm run quickstart` で同梱の13行合成ゴールデンフィクスチャ（`samples/quickstart/expected/result.json`）と照合できます。

## FAQ

- **エイジングは請求日と支払期日のどちら基準ですか？**
  エイジングは `invoice_date`（`as_of - invoice_date`）、延滞判定は `due_date`（`due_date < as_of`）基準です。発行100日経過でも未到来の請求書は `91-180` に分類され、延滞額は `0` となります。
- **複数通貨ファイルはどう扱われますか？**
  1つの CSV に含められる通貨コードは1種類のみです。混在すると `E_AR_CSV_ROW` が返るため、通貨ごとに分割するか ERP 側で換算してください。
- **金額の単位は通貨単位ですか、セントですか？**
  ツール入出力の JSON では整数セント（`128000000` = 1,280,000.00）を使用し、出力 CSV では小数点第2位表記に整形されます。

## エコシステムと相互運用

PerryLink 財務プラグイン群の `dsh-ar-collection`、`dsh-ap-three-way`、`dsh-bankrec` と直接連携できます。全カタログは [docs/family.md](docs/family.md) をご覧ください。

## 開発とライセンス

- ローカル検証：`pnpm run check`（`lint`、`typecheck`、`test`、`check:readmes`、`gate` を実行）
- ライセンス：Apache-2.0（詳細は [LICENSE](LICENSE)）

© PerryLink · Apache-2.0
