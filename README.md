# dsh-ar-aging

[![License](https://img.shields.io/badge/license-Apache%202.0-blue.svg)](LICENSE) [![DSH plugin](https://img.shields.io/badge/dsh--plugin-✅-green)](https://github.com/topics/dsh-plugin)

[简体中文](README.md) · [繁體中文](README-zh-TW.md) · [English](README-en.md) · [日本語](README-ja.md) · [한국어](README-ko.md) · [हिन्दी](README-hi.md) · [Español](README-es.md) · [Português](README-pt.md) · [Français](README-fr.md) · [Deutsch](README-de.md) · [Русский](README-ru.md)

**面向 DeepSeek Harness 的纯本地应收账龄插件：读取应收明细 CSV，按开票日算账龄、按到期日算逾期，输出固定五桶账龄表、客户汇总、逾期占比与 Top 逾期客户，并导出带 SHA-256 的 CSV。**

![dsh-ar-aging 在 DeepSeek Harness Web UI 中的真实工具结果卡片](docs/assets/dsh-ar-aging-tool-card-2026-12-13.png)

<!-- automd:compat -->
DSH `>=0.4.0-rc.1 <0.5.0-0`（已适配 `0.4.1-alpha.1` PTC 默认模式） · Node `^24.22.3 || >=26.13.1` · Apache-2.0 · Zero runtime dependencies · 轴1 执行隔离：Plugin Local-Only（插件零外联） · 轴2 端到端数据边界：`Egress: Unknown (Host-Managed)`（非 `E2E-Airgapped` 自证，取决于宿主机模型端点）
<!-- /automd:compat -->

<!-- automd:npm-downloads -->
> npm 累计下载量：**2,990**（2026-11-02 至 2026-12-21，[官方 API 核验](https://api.npmjs.org/downloads/point/2026-11-02:2026-12-21/dsh-ar-aging)；npm 官方口径，含 CI/镜像/爬虫）
<!-- /automd:npm-downloads -->


### 装完后第一句试试

> 我有这份应收明细，按 2026-06-30 出账龄表：分桶、客户汇总和 Top 逾期客户，再导出 CSV。

## 简介

`dsh-ar-aging` 通过三个本地工具处理单币种应收明细 CSV（≤ 20 MB）：采用“开票日算账龄、到期日算逾期”的双时钟口径，将未收余额归入固定五桶（`0-30` / `31-60` / `61-90` / `91-180` / `180+`），生成客户汇总与 Top 逾期客户榜单，并支持导出汇总表或逐票明细 CSV。全程不联网、不调用模型、不上传、不改写源文件。

> **状态声明**：当前版本处于 `alpha` / 公开合成样本验证阶段，不含真实客户数据，也不作生产可用或审计结论声明。

## 快速上手

1. 安装插件：

```sh
dsh plugin --profile <profile> add dsh-ar-aging
```

2. 验证挂载并运行自带样例核对金标：

```sh
# macOS / Linux
dsh --profile <profile> --dump-config | grep dsh-ar-aging
# Windows PowerShell
dsh --profile <profile> --dump-config | Select-String dsh-ar-aging
node samples/quickstart/run.mjs --check
```

3. 在对话中发送样例指令：

```text
我有这份应收明细，按 2026-06-30 出账龄表：分桶、客户汇总和 Top 逾期客户，再导出 CSV。
```

![dsh-ar-aging 快速上手真实运行输出](docs/assets/quickstart.png)

卸载请执行 `dsh plugin --profile <profile> remove dsh-ar-aging`。


### 从 DSH Desktop 市场安装

所有 PerryLink 插件均可在 DSH Desktop 内置市场中浏览：**市场 → 来源 → 添加来源 → 粘贴** `https://perrylink-dsh-catalog.perrylink.workers.dev/catalog-source.json` **→ 选中**。安装仍需通过市场的 npm 身份校验与你的确认。

## 核心能力

- **固定五桶账龄与双时钟口径**：按 `as_of - invoice_date` 归入 `0-30`、`31-60`、`61-90`、`91-180`、`180+` 五桶，按 `due_date < as_of` 判定逾期，账龄与逾期互不混淆。
- **客户汇总与 Top 逾期排序**：客户按未收金额降序，Top 逾期按逾期金额与最长逾期天数排序（`top_n` 默认 5，范围 1–50）。
- **双布局 CSV 导出与校验**：支持 `layout=summary`（客户 × 分桶 + `TOTAL` 行）与 `layout=detail`（未收发票逐票明细），返回导出路径与 `sha256`。
- **兼容中文表头与编码回退**：支持 RFC 4180 引号/换行与中文表头别名，UTF-8 解码失败自动回退 GBK；报错遵循 `<一句人话>（E_AR_XXX）｜下一步：<一个动作>`。

## 工作原理

![dsh-ar-aging 处理流程图](docs/assets/dsh-ar-aging-flow-v5-light.svg)

`ar_ingest` 只读校验 CSV 表头、币种一致性与金额（整数分）后输出前 5 行预览；`ar_aging` 基于显式传入的 `as_of` 日期并行计算账龄桶与逾期指标（已结清发票仅计入 `settled_rows`）；`ar_export` 将汇总或明细 CSV 落盘至 `$DSH_HOME/dsh-ar-aging/exports/`。

## 命令、工具与界面

| 工具名 | 风险等级 | 用途 |
|---|---|---|
| `ar_ingest` | R0 只读 | 校验并规范化应收明细 CSV，返回统计汇总与前 5 行预览 |
| `ar_aging` | R0 只读 | 按 `as_of` 生成五桶账龄表、客户汇总、逾期占比与 Top 逾期客户 |
| `ar_export` | R1 本地写 | 导出 `summary` 或 `detail` 布局 CSV 至本地目录，返回路径与 `sha256` |

## 配置

插件无 Cordis Config 键，所有选项均通过工具参数传入。完整参数表、CSV 表头别名、错误码与环境变量 `DSH_AR_AGING_HOME` 见 [docs/configuration.md](docs/configuration.md)。

```yaml
- insert:
    - id: dsh-ar-aging
      name: dsh-ar-aging
```

## 安全边界、权限与已知限制

- **只读输入与受限输出**：仅读取用户指定的 CSV（≤ 20 MB），仅向 `$DSH_HOME/dsh-ar-aging/exports/` 写入导出文件，永不改动原 CSV。
- **零联网与零运行时依赖**：不发起网络请求、不调用外部系统或大模型。
- **业务边界**：单文件仅支持单一币种（不做汇率折算）；不支持负金额红字发票/贷记单、核销、坏账准备计提或 PDF/Excel 直接输入（请先导出为 CSV）。

## 兼容性

- **DeepSeek Harness**：`>=0.4.0-rc.1 <0.5.0-0`（已适配 `0.4.1-alpha.1` PTC 默认模式）
- **Node.js**：`^24.22.3 || >=26.13.1`（零运行时依赖）
- **Peer Dependencies**：`@deepseek-ai/cordis`、`@deepseek-ai/dsh-tools`

## 扩展与进阶

测试或 CI 环境中可通过设置环境变量 `DSH_AR_AGING_HOME` 覆盖本地导出根目录；执行 `pnpm run quickstart` 可用内置 13 行合成样例复跑并核对金标 `samples/quickstart/expected/result.json`。

## FAQ

- **账龄按开票日还是到期日算？**
  按开票日算账龄（`as_of - invoice_date`），按到期日算逾期（`due_date < as_of`）；因此一张开票 100 天但尚未到期的发票会落在 `91-180` 桶且逾期金额为 0。
- **多币种明细怎么处理？**
  单份 CSV 仅允许一种 3 位字母币种，混用会报 `E_AR_CSV_ROW`；请按币种拆分文件或在源系统折算后再运行。
- **金额单位是元还是分？**
  输入与工具返回均为整数分（如 `128000000` 代表 1,280,000.00 元），导出的 CSV 会自动格式化为两位小数。

## 生态与互操作

可与 `dsh-ar-collection`（催收计划与函稿）、`dsh-ap-three-way`（应付三单匹配）及 `dsh-bankrec` 协同使用。完整 99 个 PerryLink 插件清单见 [docs/family.md](docs/family.md)。

## 开发与许可证

- 本地验证：`pnpm run check`（依次执行 `lint`、`typecheck`、`test` 与 `gate`）
- 许可证：Apache-2.0（见 [LICENSE](LICENSE)）

<!-- automd:footer -->
© PerryLink · Apache-2.0 · [GitHub](https://github.com/PerryLink/dsh-ar-aging)
<!-- /automd:footer -->
