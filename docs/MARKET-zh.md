# dsh-ar-aging 市场详情页

面向 DeepSeek Harness 的纯本地应收账龄插件：读取单币种应收明细 CSV（≤ 20 MB），按 `invoice_date` 计算固定五桶账龄（`0-30`、`31-60`、`61-90`、`91-180`、`180+`），按 `due_date < as_of` 计算逾期状态，输出客户汇总、逾期占比与 Top 逾期客户排名，并导出带 SHA-256 校验值的 `summary` 或 `detail` CSV。

## 核心亮点

- **双时钟五桶账龄**：开票日算账龄、到期日算逾期，已结清票据自动排除在未结分桶之外。
- **客户汇总与 Top 逾期排名**：按未结余额排序客户明细，支持 `top_n`（默认 `5`，范围 `1–50`）快速聚焦高风险客户。
- **双模式 CSV 导出**：支持客户×分桶汇总矩阵（含 `TOTAL` 行）与逐票明细两种导出布局，返回输出路径与 `sha256`。
- **零运行依赖、纯本地执行**：不联网、不调用外部模型、不修改源 CSV，仅写入 `$DSH_HOME/dsh-ar-aging/exports/`。

## 工具清单

| 工具 | 风险级别 | 用途 |
|---|---|---|
| `ar_ingest` | R0 只读 | 校验并规范化单币种应收 CSV，返回汇总指标与前 5 行预览 |
| `ar_aging` | R0 只读 | 按指定 `as_of` 日期计算五桶账龄、客户汇总、逾期占比与 Top 逾期列表 |
| `ar_export` | R1 本地写入 | 导出 `summary` 或 `detail` CSV 并返回路径与 `sha256` |

## 快速体验

```sh
dsh plugin --profile <profile> add dsh-ar-aging
```

示例提示词（基于 `samples/quickstart/input/ar-ledger.csv`）：

> 我有这份应收明细，按 2026-06-30 出账龄表：分桶、客户汇总和 Top 逾期客户，再导出 CSV。

## 安全与边界

- 仅读取用户指定 CSV（≤ 20 MB），仅写入 `$DSH_HOME/dsh-ar-aging/exports/`（可通过 `DSH_AR_AGING_HOME` 覆盖测试目录）。
- 仅支持单币种账龄核算，不提供汇率换算、负金额贷项凭证、坏账计提、核销或 PDF/Excel 直读。
- 当前为 `alpha` 版本，仅通过公开合成样例验证，不构成审计意见或生产承诺。
