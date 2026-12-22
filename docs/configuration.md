# dsh-ar-aging 配置、工具参数与账龄规则参考

本文档汇总 `dsh-ar-aging` 的 Cordis 挂载、三个工具的入参与返回字段、CSV 输入格式、固定五桶账龄规则与环境变量。

## 1. Cordis 挂载配置

`dsh-ar-aging` 无需 Config 键，`cordis.patch.yml` 仅挂载插件本体：

```yaml
- insert:
    - id: dsh-ar-aging
      name: dsh-ar-aging
```

## 2. 工具参数一览

| 工具 | 参数 | 必填 | 默认值 | 说明 |
|---|---|---|---|---|
| `ar_ingest` | `path` | 是 | — | 应收明细 CSV 的本地绝对路径（只读，≤ 20 MB） |
| `ar_aging` | `path` | 是 | — | 应收明细 CSV 的本地绝对路径 |
| `ar_aging` | `as_of` | 是 | — | 账龄基准日（`YYYY-MM-DD`），显式传入以保证复现 |
| `ar_aging` | `top_n` | 否 | `5` | Top 逾期客户数量（1–50） |
| `ar_export` | `path`、`as_of` | 是 | — | 同 `ar_aging` |
| `ar_export` | `layout` | 否 | `summary` | `summary`（客户 × 分桶 + `TOTAL` 行）或 `detail`（未收发票逐票明细） |
| `ar_export` | `filename` | 否 | `ar-aging-<as_of>-<layout>.csv` | 导出文件名，仅允许 `[A-Za-z0-9._-]` |

## 3. CSV 输入与账龄规则

- **编码与格式**：UTF-8 CSV（RFC 4180 引号、嵌入换行、CRLF/BOM），UTF-8 解码失败自动回退 GBK（不改写原文件）。
- **表头**：`customer,invoice_no,invoice_date,due_date,amount_cents,currency,paid_cents`（支持中文别名：`客户 / 发票号 / 开票日 / 到期日 / 金额分 / 币种 / 已收金额分`；多余列自动忽略）。
- **校验约束**：日期为 `YYYY-MM-DD` 且 `due_date >= invoice_date`；金额为整数分（`amount_cents > 0`，`0 <= paid_cents <= amount_cents`）；单文件仅允许单一 3 位字母币种（混用报 `E_AR_CSV_ROW`）；发票号文件内不可重复。
- **双时钟口径**：账龄按开票日算（`as_of - invoice_date`，UTC 日历日），落入固定五桶：`0-30`、`31-60`、`61-90`、`91-180`、`180+`；逾期按到期日算（`due_date < as_of` 且未收 > 0，到期日当天算未到期）。已结清发票计入 `settled_rows`，不进分桶与明细导出。
- **错误码格式**：`<一句人话>（E_AR_XXX）｜下一步：<一个动作>`（如 `E_AR_CSV_ROW`、`E_AR_DATE_INVALID`、`E_AR_AMOUNT`）。

## 4. 环境变量与本地路径

- **默认导出目录**：`$DSH_HOME/dsh-ar-aging/exports/`
- **测试覆盖变量**：`DSH_AR_AGING_HOME`（覆盖本地写根目录，默认严格等于 `$DSH_HOME/dsh-ar-aging`）
