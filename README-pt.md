<div align="center">

<picture>
  <img src="https://raw.githubusercontent.com/PerryLink/dsh-ar-aging/main/docs/assets/dsh-ar-aging-tool-card-2026-12-13.png" width="100%" alt="Cartões reais do resultado das ferramentas dsh-ar-aging: as chamadas ar_ingest, ar_aging e ar_export na interface web do DeepSeek Harness">
</picture>

<sub>Captura real (2026-12-13, DSH <code>dsh-v0.3.0-rc.1</code>): renderização da interface web dos resultados de <code>ar_ingest</code> / <code>ar_aging</code> / <code>ar_export</code>; o cartão expandido é o relatório de aging (71,1% vencido). A sessão é um fixture construído a partir da saída real e carregado pelo host, não um mockup.</sub>

# dsh-ar-aging

**Transforma um razão de contas a receber em CSV em um relatório de aging: faixas, resumo por cliente, índice vencido e principais clientes vencidos, e exporta o resultado em CSV.**

Uma ferramenta de aging de contas a receber puramente local para DeepSeek Harness: três ferramentas leem um CSV local, calculam a idade a partir da data da fatura e o vencimento a partir da data de vencimento — sem rede, sem chamada de modelo, sem upload.

Última verificação: DeepSeek Harness `dsh-v0.3.0-rc.4` (2026-12-18).

[Instalar](#instalação-em-três-passos) · [Configuração](#configuração) · [FAQ](#faq) · [简体中文](README.md) · [English](README-en.md) · [Español](README-es.md) · [Português](README-pt.md) · [हिन्दी](README-hi.md)

[![License](https://img.shields.io/badge/license-Apache--2.0-3366CC?style=flat-square&labelColor=2B3245)](LICENSE)
[![DSH](https://img.shields.io/badge/DSH-%3E%3D0.2.1--rc.3%20%3C0.4.0%20%7C%7C%20%3E%3D0.2.3--0%20%3C0.3.0--0-4B67B4?style=flat-square&labelColor=2B3245)](#compatibilidade)
[![npm](https://img.shields.io/npm/v/dsh-ar-aging?style=flat-square&labelColor=2B3245&color=CB3837)](https://www.npmjs.com/package/dsh-ar-aging)
[![CI](https://img.shields.io/github/actions/workflow/status/PerryLink/dsh-ar-aging/ci.yml?branch=main&label=CI&style=flat-square&labelColor=2B3245)](https://github.com/PerryLink/dsh-ar-aging/actions/workflows/ci.yml)
[![Node](https://img.shields.io/badge/node-%3E%3D24.9.0%20%3C25-339933?style=flat-square&labelColor=2B3245)](#compatibilidade)

[![Stars](https://img.shields.io/github/stars/PerryLink/dsh-ar-aging?style=flat-square&labelColor=2B3245)](https://github.com/PerryLink/dsh-ar-aging/stargazers)
[![npm downloads](https://img.shields.io/npm/dm/dsh-ar-aging?style=flat-square&labelColor=2B3245&color=CB3837)](https://www.npmjs.com/package/dsh-ar-aging)
[![dshfind](https://dshfind.com/api/badge/PerryLink/dsh-ar-aging?metric=downloads)](https://dshfind.com/plugins/PerryLink/dsh-ar-aging?ref=badge)
[![Gitee](https://img.shields.io/badge/Gitee-mirror-C71D23?style=flat-square&labelColor=2B3245&logo=gitee)](https://gitee.com/perrylink/dsh-ar-aging)

```sh
dsh plugin --profile <profile> add dsh-ar-aging
```

</div>

<sub>Plugin da comunidade, não afiliado à DeepSeek. Repositório canônico: <https://github.com/PerryLink/dsh-ar-aging> (Gitee é um espelho).</sub>

<sub>Status: alpha / público-sintético / partial / not counted / não GA — sem dados de clientes, sem evidência de clientes e sem declaração de prontidão para produção nem de conclusão de auditoria.</sub>

## O que é

Em uma frase: lê um CSV local de contas a receber, calcula a idade a partir da data da fatura (`as_of - invoice_date`) e o vencimento a partir da data de vencimento (`due_date < as_of`), e produz uma tabela de cinco faixas fixas, um resumo por cliente, o índice vencido e a lista dos principais clientes vencidos, exportável em CSV.

- **Serve para**: dezenas a milhares de linhas exportadas de um ERP ou sistema contábil; uma tabela de aging 0-30 / 31-60 / 61-90 / 91-180 / 180+; um índice vencido e uma lista de principais vencidos para uma revisão de cobrança; um CSV para entregar ao financeiro ou arquivar.
- **Não serve para**: converter várias moedas em uma (não há FX aqui); baixas, provisão para devedores duvidosos, impairment ou conselhos de cobrança; PDF, digitalizações ou Excel como entrada direta (exporte CSV primeiro); substituir um auditor, consultor fiscal ou decisão de crédito; notas de crédito / faturas negativas.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/PerryLink/dsh-ar-aging/main/docs/assets/dsh-ar-aging-flow-v5-dark.svg">
  <img src="https://raw.githubusercontent.com/PerryLink/dsh-ar-aging/main/docs/assets/dsh-ar-aging-flow-v5-light.svg" width="100%" alt="Estrutura do dsh-ar-aging: ar-ledger.csv (7 colunas) → validação ar_ingest (R0) → dois relógios em paralelo, invoice_date dá age_days e a faixa fixa, due_date dá days_past_due e a marca de vencido; o resultado é projetado nos campos do relatório e ar_export (R1, summary ou detail) grava em $DSH_HOME/dsh-ar-aging/exports/">
</picture>

## Instalação em três passos

1. **Instale** (escolha um canal):

   ```sh
   # canal npm (recomendado; versões publicadas)
   dsh plugin --profile <profile> add dsh-ar-aging
   # canal git (main mais recente; equivalente a git+https://github.com/PerryLink/dsh-ar-aging.git)
   dsh plugin --profile <profile> add github:PerryLink/dsh-ar-aging
   # canal tarball: pnpm pack neste repo e depois
   dsh plugin --profile <profile> add ./dsh-ar-aging-<version>.tgz
   ```

2. **Configuração mínima** (não há nenhuma chave de Config; o `cordis.patch.yml` apenas insere esta linha):

   ```yaml
   - insert:
       - id: dsh-ar-aging
         name: dsh-ar-aging
   ```

3. **Verifique que montou**:

   ```sh
   dsh --profile <profile> --dump-config | grep dsh-ar-aging
   node samples/quickstart/run.mjs --check
   ```

**Desinstalar**: `dsh plugin --profile <profile> remove dsh-ar-aging` (ou remova a linha do patch do perfil).

## Capacidades principais

Os nomes das ferramentas são API estável; as descrições permanecem em inglês para corresponder à saída em tempo de execução.

| Ferramenta | Finalidade | Risco |
|---|---|---|
| `ar_ingest` | Valida e normaliza o CSV de contas a receber; devolve totais, contagens de liquidadas/abertas e uma prévia de 5 linhas | R0 |
| `ar_aging` | Constrói as cinco faixas de aging, o resumo por cliente, o índice vencido e os principais clientes vencidos em `as_of` | R0 |
| `ar_export` | Grava a tabela de aging por cliente (`summary`) ou o detalhe por fatura (`detail`) em CSV, devolvendo caminho + sha256 | R1 escrita local |

- **Cinco faixas fixas** — `0-30` / `31-60` / `61-90` / `91-180` / `180+`; a idade conta a partir da data da fatura e o vencimento a partir da data de vencimento, e as duas medidas nunca se misturam.
- **Resumo por cliente e top vencidos** — clientes ordenados por valor em aberto decrescente; o top vencido ordena por valor vencido e depois pelos dias máximos de atraso; `top_n` aceita 1–50 (padrão 5).
- **Dois layouts de exportação** — `layout=summary` é cliente × faixa mais uma linha `TOTAL`, `layout=detail` é uma linha por fatura em aberto; toda exportação devolve um `sha256`.
- **Somente local, zero dependências de runtime** — sem rede, sem chamada de modelo, sem upload; o CSV de origem é somente leitura e nunca é modificado.
- **Erros com próxima ação** — todo erro tem o formato `<uma frase>（E_AR_XXX）｜下一步：<uma ação>`; veja «Códigos de erro».

## Entrada

- CSV UTF-8 com linha de cabeçalho e separadores de vírgula. Vírgulas entre aspas, quebras de linha embutidas e aspas dobradas (RFC 4180) são suportadas, assim como CRLF e BOM UTF-8; se a decodificação UTF-8 falhar, há fallback para GBK (sem modificar o arquivo original).
- Cabeçalho (aliases chineses também funcionam; colunas extras são ignoradas):

  ```text
  customer,invoice_no,invoice_date,due_date,amount_cents,currency,paid_cents
  客户 / 发票号 / 开票日 / 到期日 / 金额分 / 币种 / 已收金额分
  ```

- Datas: `YYYY-MM-DD`; `due_date` não pode ser anterior a `invoice_date`.
- Valores: **centavos** inteiros; `amount_cents > 0` e `0 <= paid_cents <= amount_cents`.
- Moeda: um código de 3 letras como `CNY`. **Um CSV deve usar uma única moeda**; misturar gera `E_AR_CSV_ROW`.
- Os números de fatura devem ser únicos dentro do arquivo.
- Tamanho: até 20 MB por arquivo; além disso, divida por cliente ou por mês.
- Origem: o CSV local que o usuário indica; é somente leitura e nunca é modificado.

## Saída

- `ar_ingest`: `{ source_sha256, rows, customers, currency, invoice_date_min, invoice_date_max, due_date_min, due_date_max, total_cents, paid_cents, outstanding_cents, settled_rows, open_rows, preview }`. `preview` contém as cinco primeiras linhas normalizadas.
- `ar_aging`: `{ as_of, currency, totals, buckets, customers, top_overdue }`. `totals` traz em aberto, vencido, não vencido e `overdue_ratio`; `buckets` são sempre as cinco faixas; `customers` é ordenado por valor em aberto; `top_overdue` traz por padrão cinco clientes (`top_n` aceita 1–50).
- `ar_export`: grava a tabela de aging em `$DSH_HOME/dsh-ar-aging/exports/` e devolve caminho, `sha256`, bytes e linhas. `layout=summary` (padrão) é cliente × faixa mais uma linha `TOTAL`; `layout=detail` é uma linha por fatura em aberto. O CSV de origem não é tocado.

### Regras de aging

1. Idade = `as_of - invoice_date` em dias UTC inteiros. Um `as_of` anterior a qualquer data de fatura gera `E_AR_DATE_INVALID`.
2. Faixas: `0-30` (0–30), `31-60` (31–60), `61-90` (61–90), `91-180` (91–180), `180+` (181+).
3. Vencido: `due_date < as_of` e em aberto > 0; vencer hoje não é estar vencido.
4. Índice vencido = valor vencido em aberto ÷ valor total em aberto, arredondado a 4 casas decimais (0.7113 = 71.13%).
5. Clientes ordenados por valor em aberto decrescente e, em empate, por nome ascendente. O top vencido ordena por valor vencido e depois pelos dias máximos de atraso.
6. O CSV summary termina com uma linha `TOTAL`; o CSV detail contém apenas faturas em aberto, ordenadas por cliente, data de vencimento e número da fatura.

Uma fatura totalmente paga (`paid_cents = amount_cents`) conta em `settled_rows`, mas fica excluída das faixas e das exportações de detalhe.

## Exemplo

Cole esta linha no agente:

```text
我有这份应收明细，按 2026-06-30 出账龄表：分桶、客户汇总和 Top 逾期客户，再导出 CSV。
```

Reproduza o exemplo incluído e compare com o arquivo dourado:

```sh
node samples/quickstart/run.mjs --check
```

![Saída real em terminal do quickstart do dsh-ar-aging](https://raw.githubusercontent.com/PerryLink/dsh-ar-aging/main/docs/assets/quickstart.png)

![Saída real em terminal do quickstart do dsh-ar-aging](https://raw.githubusercontent.com/PerryLink/dsh-ar-aging/main/docs/assets/dsh-ar-aging-demo.gif)

*Mockup ilustrativo: quadros renderizados a partir da saída real do comando; não é uma captura de tela.*

*A versão animada da mesma execução.*

O exemplo é um razão sintético de 13 linhas com 6 clientes em uma única moeda (CNY). Cobre as cinco faixas, um pagamento parcial, duas faturas liquidadas e um nome de cliente com vírgula, entre aspas conforme RFC 4180 (texto literal de `samples/quickstart/input/ar-ledger.csv`):

```text
"江南纺织, 苏州",INV-2026-0031,2026-01-18,2026-02-17,88000000,CNY,88000000
```

`samples/quickstart/expected/result.json` é a saída real de `node samples/quickstart/run.mjs --json`, não escrita à mão. A captura acima é a saída genuína desse comando (log bruto em [`docs/assets/quickstart.log`](docs/assets/quickstart.log)).

## Configuração

Este plugin **não tem chaves de Config** — tudo se ajusta pelos parâmetros de chamada das três ferramentas:

| Ferramenta | Parâmetro | Obrigatório | Significado |
|---|---|---|---|
| `ar_ingest` | `path` | sim | Caminho absoluto do CSV de contas a receber |
| `ar_aging` | `path`, `as_of` | sim | `as_of` é a data de referência do aging (`YYYY-MM-DD`); passe-a explicitamente para um «hoje» reproduzível |
| `ar_aging` | `top_n` | não | Número de principais clientes vencidos, 1–50, padrão 5 |
| `ar_export` | `path`, `as_of` | sim | Igual ao acima |
| `ar_export` | `layout` | não | `summary` (padrão) ou `detail` |
| `ar_export` | `filename` | não | Nome do arquivo exportado, apenas `[A-Za-z0-9._-]`; padrão `ar-aging-<as_of>-<layout>.csv` |

Exemplos de chamada (superfície das ferramentas):

```sh
# 1) validar e ver totais
#    superfície: ar_ingest({ path: "/abs/path/ar-ledger.csv" })

# 2) construir o relatório de aging
#    superfície: ar_aging({ path: "/abs/path/ar-ledger.csv", as_of: "2026-06-30", top_n: 5 })

# 3) exportar CSV
#    superfície: ar_export({ path: "/abs/path/ar-ledger.csv", as_of: "2026-06-30", layout: "summary" })
```

Os testes podem sobrescrever a raiz de escrita local com a variável de ambiente `DSH_AR_AGING_HOME`; o padrão é exatamente `$DSH_HOME/dsh-ar-aging`.

## FAQ

<details>
<summary>A idade é medida a partir da data da fatura ou da data de vencimento?</summary>

A partir da **data da fatura** (`as_of - invoice_date`). O vencimento é medido separadamente, a partir da **data de vencimento** (`due_date < as_of`). Uma fatura com 100 dias de idade mas ainda não vencida cai em `91-180` com valor vencido zero.

</details>

<details>
<summary>E quanto a várias moedas?</summary>

Um CSV deve usar uma única moeda; misturar gera `E_AR_CSV_ROW`. Não há conversão FX nem totais entre moedas aqui. Divida o arquivo por moeda, ou converta antes no sistema de origem.

</details>

<details>
<summary>Como pagamentos parciais e faturas liquidadas são tratados?</summary>

Em aberto = `amount_cents - paid_cents`. Pagamentos parciais entram no aging pelo saldo em aberto. Uma fatura totalmente paga conta em `settled_rows`, mas fica excluída das faixas, do resumo por cliente e das exportações de detalhe. `paid_cents > amount_cents` gera `E_AR_AMOUNT`.

</details>

<details>
<summary>Os valores estão em yuanes ou em centavos?</summary>

A API das ferramentas usa **centavos** inteiros em todo lugar. `128000000` significa 1.280.000,00. O CSV exportado é formatado com duas casas decimais para abrir diretamente em uma planilha.

</details>

<details>
<summary>Ele modifica ou envia o meu arquivo?</summary>

Não. Lê o CSV indicado, grava apenas em `$DSH_HOME/dsh-ar-aging/exports/` e nunca usa a rede, nem chamada de modelo, nem upload.

</details>

## Permissões

Leitura: o CSV de contas a receber que o usuário indica (exemplo: `samples/quickstart/input/ar-ledger.csv`); nada mais.
Escrita: apenas `$DSH_HOME/dsh-ar-aging/exports/`; o CSV de origem não é modificado.
Rede: não.
Sistemas externos: nenhum.

`ar_ingest` e `ar_aging` são **R0** (somente leitura). `ar_export` é **R1** (escrita local em `$DSH_HOME/dsh-ar-aging/exports/`). `DSH_AR_AGING_HOME` pode sobrescrever a raiz de escrita local para testes; o padrão é exatamente `$DSH_HOME/dsh-ar-aging`.

## Códigos de erro

| Código | Quando | Próxima ação |
|---|---|---|
| `E_AR_CSV_ROW` | Contagem de colunas errada, cabeçalho ausente, cliente/fatura vazios, fatura duplicada, moeda misturada, arquivo vazio ou >20 MB | Corrija a linha indicada, divida por moeda ou por mês |
| `E_AR_DATE_INVALID` | Não é `YYYY-MM-DD`, data impossível, vencimento anterior à fatura, `as_of` anterior a uma fatura | Use datas ISO e verifique a ordem |
| `E_AR_AMOUNT` | Não é um inteiro de centavos não negativo, valor zero, pago acima do valor | Use centavos inteiros e `0 <= paid <= amount` |
| `E_AR_PATH_INVALID` | Entrada ausente / é um diretório / ilegível, diretório de exportação não gravável, ou nome de exportação inseguro | Passe um CSV existente; exporte apenas com nomes `[A-Za-z0-9._-]` |

O formato da mensagem é:

```text
<uma frase>（E_AR_XXX）｜下一步：<uma ação>
```

Mais diagnóstico em [TROUBLESHOOTING.md](TROUBLESHOOTING.md).

## Evidência de aceitação

Os fixtures públicos/sintéticos ficam em `samples/quickstart/`; o `ACCEPTANCE.csv` registra as verificações. Todas as linhas são `counted=false`, exceto a do quickstart.

| req_id | metric | threshold | actual | pass | source | counted |
|---|---|---|---|---|---|---|
| AR-A01 | ingest totals | rows=13 customers=6 | rows=13 customers=6 | true | public/synthetic | false |
| AR-A02 | aging buckets | counts=4/2/2/1/2 | counts=4/2/2/1/2 | true | public/synthetic | false |
| AR-A03 | overdue ratio | overdue=549500000 ratio=0.7113 | overdue=549500000 ratio=0.7113 | true | public/synthetic | false |
| PS1-QS01 | quickstart golden | 1/1 | 1 | true | synthetic/quickstart | true |

*Linhas respaldadas por fixtures, não uma execução de cliente; nenhuma saída é inventada.*

## Limites e limitações conhecidas

- **Uma única moeda**: sem conversão FX; divida os arquivos por moeda.
- **Sem notas de crédito**: `amount_cents` deve ser > 0. Compense primeiro as faturas retificativas no sistema de origem.
- Apenas estatísticas de aging e vencimento: sem baixa, provisão para devedores duvidosos, impairment, estratégia de cobrança ou opinião de auditoria.
- Apenas CSV: nada de PDF, digitalizações ou Excel, e sem OCR. Exporte primeiro o CSV do sistema de origem.
- A precisão dos valores é de um centavo; as datas usam dias corridos UTC. Passe `as_of` explicitamente para um «hoje» reproduzível.
- O CSV exportado aplica aspas RFC 4180 e neutraliza prefixos de fórmula do Excel com um `'` inicial (números simples permanecem numéricos).
- Somente local: sem rede, sem chamada de modelo, sem upload.
- Apenas exemplos públicos/sintéticos; alpha/partial, not counted, sem declaração de GA nem de prontidão para produção.

## Compatibilidade

| Superfície | Status |
|---|---|
| Harness | `dsh >=0.2.1-rc.3 <0.4.0 \|\| >=0.2.3-0 <0.3.0-0` |
| Node | `>=24.9.0 <25` |
| Plataformas | Todas; apenas arquivos locais |
| Dados | Sem rede, sem chamada de modelo, sem upload |

## Ecossistema e qualidade

- [Espelho no Gitee](https://gitee.com/perrylink/dsh-ar-aging) (espelho sincronizado; o GitHub é o canônico)
- [Página do plugin no dshfind](https://dshfind.com/plugins/PerryLink/dsh-ar-aging) (instalações e ranking)
- **Canal da loja 1024**: `npm i -g dsh1024` uma vez e depois `dsh1024 plugin --profile <profile> add dsh-ar-aging` (conta para o ranking de instalações do [deepseek1024.com](https://deepseek1024.com))
- [Base de conhecimento do ecossistema](https://perrylink.github.io/dsh-plugin-guide/) — guia de desenvolvimento de plugins · dados medidos de seleção · critérios de manutenção

## Projetos relacionados

- [dsh-bankrec](https://github.com/PerryLink/dsh-bankrec) (conciliação de extratos bancários)
- [dsh-fin-invoice-core](https://github.com/PerryLink/dsh-fin-invoice-core) (lógica central de faturas)
- [Índice de domínios](https://perrylink.github.io/dsh-plugins/)

## Desenvolvimento

```sh
pnpm install --frozen-lockfile
pnpm build && pnpm lint && pnpm typecheck
node --test test/*.test.mjs
node scripts/gate.mjs
```

Versão atual `0.2.14`; 54 testes passando (`node --test test/*.test.mjs`). Portão de publicação: `node scripts/gate.mjs` (lint de metadados + todas as linhas públicas de aceitação passando + os quatro códigos de erro estáveis exercitados). O **hero é agora uma captura real**: `docs/assets/dsh-ar-aging-tool-card-2026-12-13.png`, obtida com Playwright depois de a interface web do DSH v0.3.0-rc.1 renderizar uma sessão com saída real das ferramentas criada pela pipeline em `00-live/fleet-2026-12-13/assets/toolview-capture/` num `DSH_HOME` isolado (2026-12-13). Os banners legados (quatro webp 1440x576) e o diagrama 1100x660 continuam em `docs/assets/` para ligações externas e continuam reproduzíveis por [`scripts/gen-readme-assets.py`](scripts/gen-readme-assets.py); `docs/assets/quickstart.png` é uma captura real, mantida junto com `docs/assets/quickstart.log`.

Topics: `dsh`, `dsh-plugin`, `deepseek-harness`, `accounts-receivable`, `ar-aging`, `aging-report`, `finance`, `csv`, `perrylink`

## Família e agradecimentos

Este projeto faz parte da família de plugins do DeepSeek Harness da [PerryLink](https://github.com/PerryLink) (todos Apache-2.0). Se for útil, **uma estrela ajuda a próxima pessoa a encontrá-lo** — nada fica bloqueado atrás dela.

- [@PerryLink](https://github.com/PerryLink) — criador e mantenedor: o motor de aging, o analisador e exportador de CSV, as três superfícies de ferramentas, o exemplo dourado do quickstart e a documentação em cinco idiomas.

<details>
<summary>Expandir todos os plugins</summary>

| Plugin | Estado |
|---|---|
| **[dsh-aqua-input-check](https://github.com/PerryLink/dsh-aqua-input-check)** |  |
| **[dsh-archive-check](https://github.com/PerryLink/dsh-archive-check)** |  |
| **[dsh-auto-review](https://github.com/PerryLink/dsh-auto-review)** |  |
| **[dsh-autotier](https://github.com/PerryLink/dsh-autotier)** | 🧊 CONGELADO — ver o README do repositório |
| **[dsh-background-agents](https://github.com/PerryLink/dsh-background-agents)** | 🚫 RETIRADO — ver o README do repositório |
| **[dsh-bid-ca-precheck](https://github.com/PerryLink/dsh-bid-ca-precheck)** |  |
| **[dsh-bid-qual-check](https://github.com/PerryLink/dsh-bid-qual-check)** |  |
| **[dsh-budget](https://github.com/PerryLink/dsh-budget)** | 🧊 CONGELADO — ver o README do repositório |
| **[dsh-cert-mcp](https://github.com/PerryLink/dsh-cert-mcp)** | 🧊 CONGELADO — ver o README do repositório |
| **[dsh-check-pack](https://github.com/PerryLink/dsh-check-pack)** |  |
| **[dsh-checkpoint-rewind](https://github.com/PerryLink/dsh-checkpoint-rewind)** |  |
| **[dsh-claude-move](https://github.com/PerryLink/dsh-claude-move)** | 🧊 CONGELADO — ver o README do repositório |
| **[dsh-click](https://github.com/PerryLink/dsh-click)** |  |
| **[dsh-clinic](https://github.com/PerryLink/dsh-clinic)** |  |
| **[dsh-codemod](https://github.com/PerryLink/dsh-codemod)** |  |
| **[dsh-community-bench](https://github.com/PerryLink/dsh-community-bench)** | 🧊 CONGELADO — ver o README do repositório |
| **[dsh-composer-history](https://github.com/PerryLink/dsh-composer-history)** |  |
| **[dsh-contract-stance](https://github.com/PerryLink/dsh-contract-stance)** |  |
| **[dsh-customs-doc-check](https://github.com/PerryLink/dsh-customs-doc-check)** |  |
| **[dsh-data-quality](https://github.com/PerryLink/dsh-data-quality)** | 🧊 CONGELADO — ver o README do repo |
| **[dsh-defend](https://github.com/PerryLink/dsh-defend)** | 🧊 CONGELADO — ver o README do repositório |
| **[dsh-demurrage-ledger](https://github.com/PerryLink/dsh-demurrage-ledger)** |  |
| **[dsh-dida](https://github.com/PerryLink/dsh-dida)** |  |
| **[dsh-doublecheck](https://github.com/PerryLink/dsh-doublecheck)** |  |
| **[dsh-draw](https://github.com/PerryLink/dsh-draw)** | 🧊 CONGELADO — ver o README do repositório |
| **[dsh-drill-script-check](https://github.com/PerryLink/dsh-drill-script-check)** |  |
| **[dsh-eia-guide-check](https://github.com/PerryLink/dsh-eia-guide-check)** |  |
| **[dsh-emergency-plan](https://github.com/PerryLink/dsh-emergency-plan)** |  |
| **[dsh-essay-rubric-check](https://github.com/PerryLink/dsh-essay-rubric-check)** |  |
| **[dsh-evidence-check](https://github.com/PerryLink/dsh-evidence-check)** |  |
| **[dsh-export-ctl-check](https://github.com/PerryLink/dsh-export-ctl-check)** |  |
| **[dsh-fast](https://github.com/PerryLink/dsh-fast)** |  |
| **[dsh-fmea-table-check](https://github.com/PerryLink/dsh-fmea-table-check)** |  |
| **[dsh-forecast-penalty](https://github.com/PerryLink/dsh-forecast-penalty)** |  |
| **[dsh-fund-research](https://github.com/PerryLink/dsh-fund-research)** |  |
| **[dsh-github-bot](https://github.com/PerryLink/dsh-github-bot)** |  |
| **[dsh-gongwen-flow-check](https://github.com/PerryLink/dsh-gongwen-flow-check)** |  |
| **[dsh-gongwen-word-check](https://github.com/PerryLink/dsh-gongwen-word-check)** |  |
| **[dsh-guard-plan-qc](https://github.com/PerryLink/dsh-guard-plan-qc)** |  |
| **[dsh-hazchem-check](https://github.com/PerryLink/dsh-hazchem-check)** |  |
| **[dsh-hazplan-check](https://github.com/PerryLink/dsh-hazplan-check)** |  |
| **[dsh-hidden-risk-map](https://github.com/PerryLink/dsh-hidden-risk-map)** |  |
| **[dsh-hs-classify](https://github.com/PerryLink/dsh-hs-classify)** |  |
| **[dsh-icd-rule-check](https://github.com/PerryLink/dsh-icd-rule-check)** |  |
| **[dsh-industry-research](https://github.com/PerryLink/dsh-industry-research)** |  |
| **[dsh-lawcite-adapter](https://github.com/PerryLink/dsh-lawcite-adapter)** |  |
| **[dsh-laya](https://github.com/PerryLink/dsh-laya)** |  |
| **[dsh-lc-doc-check](https://github.com/PerryLink/dsh-lc-doc-check)** |  |
| **[dsh-learning-gap-check](https://github.com/PerryLink/dsh-learning-gap-check)** |  |
| **[dsh-library](https://github.com/PerryLink/dsh-library)** |  |
| **[dsh-local-ai](https://github.com/PerryLink/dsh-local-ai)** |  |
| **[dsh-lsp-actions](https://github.com/PerryLink/dsh-lsp-actions)** |  |
| **[dsh-mask](https://github.com/PerryLink/dsh-mask)** |  |
| **[dsh-mcp-panel](https://github.com/PerryLink/dsh-mcp-panel)** |  |
| **[dsh-medrec-qc](https://github.com/PerryLink/dsh-medrec-qc)** |  |
| **[dsh-memento](https://github.com/PerryLink/dsh-memento)** | 🧊 CONGELADO — ver o README do repo |
| **[dsh-nsfc-form-check](https://github.com/PerryLink/dsh-nsfc-form-check)** |  |
| **[dsh-nurse-record-check](https://github.com/PerryLink/dsh-nurse-record-check)** |  |
| **[dsh-observe](https://github.com/PerryLink/dsh-observe)** |  |
| **[dsh-origin-rvc-check](https://github.com/PerryLink/dsh-origin-rvc-check)** |  |
| **[dsh-ota-review-check](https://github.com/PerryLink/dsh-ota-review-check)** |  |
| **[dsh-output-styles](https://github.com/PerryLink/dsh-output-styles)** |  |
| **[dsh-paper-doc-adapter](https://github.com/PerryLink/dsh-paper-doc-adapter)** |  |
| **[dsh-param-repair](https://github.com/PerryLink/dsh-param-repair)** |  |
| **[dsh-permission-rules](https://github.com/PerryLink/dsh-permission-rules)** |  |
| **[dsh-permit-report-check](https://github.com/PerryLink/dsh-permit-report-check)** |  |
| **[dsh-phocinae](https://github.com/PerryLink/dsh-phocinae)** |  |
| **[dsh-phone-inbox](https://github.com/PerryLink/dsh-phone-inbox)** |  |
| **[dsh-pipeline-check](https://github.com/PerryLink/dsh-pipeline-check)** |  |
| **[dsh-pleading-draft](https://github.com/PerryLink/dsh-pleading-draft)** |  |
| **[dsh-policy-brief-draft](https://github.com/PerryLink/dsh-policy-brief-draft)** |  |
| **[dsh-power-loss-split](https://github.com/PerryLink/dsh-power-loss-split)** |  |
| **[dsh-power-ticket-check](https://github.com/PerryLink/dsh-power-ticket-check)** |  |
| **[dsh-ppap-check](https://github.com/PerryLink/dsh-ppap-check)** |  |
| **[dsh-primer](https://github.com/PerryLink/dsh-primer)** |  |
| **[dsh-protest-deadline](https://github.com/PerryLink/dsh-protest-deadline)** |  |
| **[dsh-railway-window](https://github.com/PerryLink/dsh-railway-window)** |  |
| **[dsh-reach](https://github.com/PerryLink/dsh-reach)** | 🧊 CONGELADO — ver o README do repositório |
| **[dsh-repair-order-qc](https://github.com/PerryLink/dsh-repair-order-qc)** |  |
| **[dsh-research-report](https://github.com/PerryLink/dsh-research-report)** |  |
| **[dsh-review-reply-check](https://github.com/PerryLink/dsh-review-reply-check)** |  |
| **[dsh-rulefile-check](https://github.com/PerryLink/dsh-rulefile-check)** |  |
| **[dsh-safety-brief-check](https://github.com/PerryLink/dsh-safety-brief-check)** |  |
| **[dsh-scaffold](https://github.com/PerryLink/dsh-scaffold)** |  |
| **[dsh-score](https://github.com/PerryLink/dsh-score)** | 🧊 CONGELADO — ver o README do repo |
| **[dsh-security-pack](https://github.com/PerryLink/dsh-security-pack)** |  |
| **[dsh-session-pin](https://github.com/PerryLink/dsh-session-pin)** | 🚫 RETIRADO — ver o README do repositório |
| **[dsh-session-sync](https://github.com/PerryLink/dsh-session-sync)** |  |
| **[dsh-site-log-check](https://github.com/PerryLink/dsh-site-log-check)** |  |
| **[dsh-soe-decision-check](https://github.com/PerryLink/dsh-soe-decision-check)** |  |
| **[dsh-soilwater-check](https://github.com/PerryLink/dsh-soilwater-check)** |  |
| **[dsh-sop-sync-check](https://github.com/PerryLink/dsh-sop-sync-check)** |  |
| **[dsh-spc-gbt-adapter](https://github.com/PerryLink/dsh-spc-gbt-adapter)** |  |
| **[dsh-talk](https://github.com/PerryLink/dsh-talk)** |  |
| **[dsh-team-rooms](https://github.com/PerryLink/dsh-team-rooms)** | 🚫 RETIRADO — ver o README do repositório |
| **[dsh-tender-extract](https://github.com/PerryLink/dsh-tender-extract)** |  |
| **[dsh-tender-matrix](https://github.com/PerryLink/dsh-tender-matrix)** |  |
| **[dsh-test-drive](https://github.com/PerryLink/dsh-test-drive)** |  |
| **[dsh-warranty-calc](https://github.com/PerryLink/dsh-warranty-calc)** |  |

</details>

## Licença

[LICENSE](LICENSE) (Apache License 2.0) © 2026 dsh-ar-aging contributors. Veja também `NOTICE` e `THIRD-PARTY-NOTICES`.

<p align="center"><sub>Apache-2.0 · Plugin da comunidade, não afiliado à DeepSeek.</sub></p>
