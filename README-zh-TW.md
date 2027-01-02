# dsh-ar-aging

[简体中文](README.md) · [繁體中文](README-zh-TW.md) · [English](README-en.md) · [日本語](README-ja.md) · [한국어](README-ko.md) · [हिन्दी](README-hi.md) · [Español](README-es.md) · [Português](README-pt.md) · [Français](README-fr.md) · [Deutsch](README-de.md) · [Русский](README-ru.md)

**面向 DeepSeek Harness 的純本地應收帳齡外掛：讀取應收明細 CSV，依開票日計算固定五桶帳齡、依到期日計算逾期狀態，輸出客戶彙總與 Top 逾期客戶排名，並匯出附帶 SHA-256 校驗值的 CSV。**

![dsh-ar-aging 在 DeepSeek Harness Web UI 中的工具結果卡片](docs/assets/dsh-ar-aging-tool-card-2026-12-13.png)

DSH `>=0.4.0-rc.1 <0.5.0-0` · Node `^24.22.3 || >=26.13.1` · Apache-2.0 · 零執行期相依套件

## 簡介

`dsh-ar-aging` 透過三個本地工具離線處理單幣別應收帳款 CSV 明細（≤ 20 MB）。它將依 `invoice_date` 計算的五桶帳齡（`0-30`、`31-60`、`61-90`、`91-180`、`180+`）與依 `due_date < as_of` 計算的逾期狀態嚴格分離，排名 Top 逾期客戶，並匯出彙總或明細 CSV；全程不聯網、不呼叫外部模型，也不會修改來源 CSV 檔案。

> **狀態說明**：目前為 `alpha` 版本，僅在公開合成樣例上驗證；不含真實客戶資料，亦不構成生產環境或審計意見承諾。

## 快速上手

1. 安裝外掛：

```sh
dsh plugin --profile <profile> add dsh-ar-aging
```

2. 確認外掛已註冊並執行黃金快速開始樣例：

```sh
# macOS / Linux
dsh --profile <profile> --dump-config | grep dsh-ar-aging
# Windows PowerShell
dsh --profile <profile> --dump-config | Select-String dsh-ar-aging
node samples/quickstart/run.mjs --check
```

3. 使用你的應收明細對代理下達提示詞：

```text
我有這份應收明細，按 2026-06-30 出帳齡表：分桶、客戶彙總和 Top 逾期客戶，再匯出 CSV。
```

![dsh-ar-aging 快速開始輸出](docs/assets/quickstart.png)

如需解除安裝，請執行 `dsh plugin --profile <profile> remove dsh-ar-aging`。

## 核心能力

- **雙時鐘五桶帳齡**：依 `invoice_date` 劃分 `0-30`、`31-60`、`61-90`、`91-180` 與 `180+` 五個帳齡分桶，並嚴格依 `due_date < as_of` 判定逾期金額與逾期占比。
- **客戶彙總與 Top 逾期排名**：依未結餘額排序客戶，並輸出 Top 逾期帳戶排名（`top_n` 預設 `5`，範圍 `1–50`）。
- **雙模式 CSV 匯出**：支援 `layout=summary`（客戶 × 分桶矩陣，含 `TOTAL` 列）與 `layout=detail`（每張未結發票一列），並回傳 `sha256` 雜湊值。
- **零相依與可操作錯誤碼**：支援 RFC 4180 CSV、中文欄位別名、GBK 編碼回退，以及附帶下一步建議的結構化錯誤碼（`E_AR_XXX`）。

## 運作原理

![dsh-ar-aging 架構流程圖](docs/assets/dsh-ar-aging-flow-v5-light.svg)

`ar_ingest` 會驗證 CSV 標頭、單幣別一致性與整數分金額（回傳 5 列預覽）。`ar_aging` 依明確的 `as_of` 日期計算帳齡分桶與逾期占比（已結清發票不計入未結分桶）。`ar_export` 將結果 CSV 寫入 `$DSH_HOME/dsh-ar-aging/exports/`。

## 指令、工具與介面

| 工具 | 風險等級 | 用途 |
|---|---|---|
| `ar_ingest` | R0 唯讀 | 驗證並正規化應收明細 CSV，回傳合計指標與 5 列預覽 |
| `ar_aging` | R0 唯讀 | 計算五桶帳齡、客戶彙總、逾期占比與 Top 逾期名單 |
| `ar_export` | R1 本地寫入 | 本地匯出 `summary` 或 `detail` CSV 並回傳路徑與 `sha256` |

## 配置

無須額外 Cordis 配置鍵，所有參數均於呼叫工具時傳入。詳見 [docs/configuration.md](docs/configuration.md) 了解參數說明、表頭別名、核算規則與 `DSH_AR_AGING_HOME`。

```yaml
- insert:
    - id: dsh-ar-aging
      name: dsh-ar-aging
```

## 安全邊界、權限與已知限制

- **讀寫邊界**：僅讀取使用者指定的 CSV（≤ 20 MB），僅寫入 `$DSH_HOME/dsh-ar-aging/exports/`；絕不修改來源 CSV。
- **純離線執行**：不發起網路請求、不呼叫外部服務或模型 API。
- **功能邊界**：單一檔案僅限單一幣別（不支援匯率換算）；不處理負金額貸項憑證、壞帳準備、核銷，也不直接解析 PDF/Excel。

## 相容性

- **DeepSeek Harness**：`>=0.4.0-rc.1 <0.5.0-0`
- **Node.js**：`^24.22.3 || >=26.13.1`（零執行期相依套件）
- **Peer Dependencies**：`@deepseek-ai/cordis`、`@deepseek-ai/dsh-tools`

## 擴充與進階用法

測試期間可透過 `DSH_AR_AGING_HOME` 覆寫本地寫入根目錄，或執行 `pnpm run quickstart` 驗證內建 13 列合成黃金樣例（`samples/quickstart/expected/result.json`）。

## FAQ

- **帳齡是按開票日還是到期日計算？**
  帳齡依 `invoice_date` 計算（`as_of - invoice_date`），而逾期狀態依 `due_date` 計算（`due_date < as_of`）。一張開票 100 天但尚未到期的發票會出現在 `91-180` 分桶，逾期金額為 `0`。
- **如何處理多幣別檔案？**
  單一 CSV 僅允許一個 3 碼幣別；混用幣別會回報 `E_AR_CSV_ROW`。請先按幣別拆分檔案或於 ERP 端完成折算。
- **金額是以元還是分為單位？**
  工具輸入與 JSON 輸出均採用整數分（`128000000` = 1,280,000.00），匯出的 CSV 則格式化為兩位小數。

## 生態與互通

可與 PerryLink 財務外掛家族中的 `dsh-ar-collection`、`dsh-ap-three-way` 與 `dsh-bankrec` 直接搭配使用。完整外掛目錄請見 [docs/family.md](docs/family.md)。

## 開發與授權條款

- 本地驗證：`pnpm run check`（執行 `lint`、`typecheck`、`test`、`check:readmes` 與 `gate`）
- 授權條款：Apache-2.0（詳見 [LICENSE](LICENSE)）

© PerryLink · Apache-2.0
