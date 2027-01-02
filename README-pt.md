# dsh-ar-aging

[![License](https://img.shields.io/badge/license-Apache%202.0-blue.svg)](LICENSE) [![DSH plugin](https://img.shields.io/badge/dsh--plugin-✅-green)](https://github.com/topics/dsh-plugin)

[简体中文](README.md) · [繁體中文](README-zh-TW.md) · [English](README-en.md) · [日本語](README-ja.md) · [한국어](README-ko.md) · [हिन्दी](README-hi.md) · [Español](README-es.md) · [Português](README-pt.md) · [Français](README-fr.md) · [Deutsch](README-de.md) · [Русский](README-ru.md)

**Plugin local de aging de contas a receber para DeepSeek Harness: calcula cinco faixas fixas de antiguidade a partir da data da fatura, inadimplência a partir da data de vencimento, resumos por cliente e ranking de maiores atrasos, exportando CSVs verificados com SHA-256.**

![dsh-ar-aging tool result card in DeepSeek Harness Web UI](docs/assets/dsh-ar-aging-tool-card-2026-12-13.png)

<!-- automd:compat -->
DSH `>=0.4.0-rc.1 <0.5.0-0` · Node `>=24.9.0 <25 || >=26.13.1` · Apache-2.0 · Zero runtime dependencies
<!-- /automd:compat -->

<!-- automd:npm-downloads -->
> Downloads acumulados no npm: **2,990** (2026-11-02 a 2026-12-21, [API oficial](https://api.npmjs.org/downloads/point/2026-11-02:2026-12-21/dsh-ar-aging); contagem bruta do npm incl. CI/espelhos/bots)
<!-- /automd:npm-downloads -->

## Visão geral

`dsh-ar-aging` processa livros CSV de contas a receber em moeda única (≤ 20 MB) totalmente offline por meio de três ferramentas. Separa o aging por data da fatura (`0-30`, `31-60`, `61-90`, `91-180`, `180+`) da inadimplência por vencimento (`due_date < as_of`), classifica os clientes mais atrasados e gera CSVs resumidos ou detalhados sem chamadas de rede, chamadas a modelos ou alterações nos arquivos de origem.

> **Aviso de status**: Atualmente `alpha` e verificado apenas em conjuntos sintéticos públicos; não contém dados de clientes e não faz afirmações de produção ou parecer de auditoria.

## Início rápido

1. Instale o plugin:

```sh
dsh plugin --profile <profile> add dsh-ar-aging
```

2. Verifique o registro e execute a amostra padrão de início rápido:

```sh
dsh --profile <profile> --dump-config | grep dsh-ar-aging
# Windows PowerShell
dsh --profile <profile> --dump-config | Select-String dsh-ar-aging
node samples/quickstart/run.mjs --check
```

3. Solicite ao agente com o seu arquivo:

```text
Generate an AR aging report as of 2026-06-30 with five buckets, customer summary, and top overdue customers, then export CSV.
```

![dsh-ar-aging quickstart output](docs/assets/quickstart.png)

Para desinstalar, execute `dsh plugin --profile <profile> remove dsh-ar-aging`.

## Recursos principais

- **Aging de relógio duplo em cinco faixas**: Calcula a idade a partir de `invoice_date` em `0-30`, `31-60`, `61-90`, `91-180` e `180+`, enquanto avalia atraso estritamente por `due_date < as_of`.
- **Resumos por cliente e maiores atrasos**: Ordena clientes por saldo em aberto e lista os principais inadimplentes (`top_n` padrão `5`, faixa `1–50`).
- **Dois layouts de exportação CSV**: Suporta `layout=summary` (matriz cliente × faixa com linha `TOTAL`) e `layout=detail` (uma linha por fatura em aberto) com hashes `sha256`.
- **Zero dependências e erros acionáveis**: Suporta CSV RFC 4180, aliases de cabeçalhos em chinês, fallback GBK e códigos de erro estruturados (`E_AR_XXX`) com orientações de próximo passo.

## Como funciona

![dsh-ar-aging architecture diagram](docs/assets/dsh-ar-aging-flow-v5-light.svg)

`ar_ingest` valida cabeçalhos CSV, integridade de moeda única e valores em centavos inteiros (retornando uma prévia de 5 linhas). `ar_aging` calcula faixas de aging e índices de atraso em relação à data explícita `as_of` (excluindo faturas liquidadas). `ar_export` grava o CSV final em `$DSH_HOME/dsh-ar-aging/exports/`.

## Comandos, ferramentas e interface

| Ferramenta | Risco | Finalidade |
|---|---|---|
| `ar_ingest` | R0 somente leitura | Valida e normaliza um CSV de contas a receber, retornando totais e prévia de 5 linhas |
| `ar_aging` | R0 somente leitura | Calcula cinco faixas de aging, totais por cliente, taxa de atraso e ranking de inadimplentes |
| `ar_export` | R1 escrita local | Exporta CSV `summary` ou `detail` localmente e retorna caminho e `sha256` |

## Configuração

Nenhuma chave de configuração do Cordis é necessária; todas as opções são passadas na chamada da ferramenta. Veja [docs/configuration.md](docs/configuration.md) para parâmetros, aliases de cabeçalho, regras e `DSH_AR_AGING_HOME`.

```yaml
- insert:
    - id: dsh-ar-aging
      name: dsh-ar-aging
```

## Limites de segurança, permissões e limitações conhecidas

- **Limites de leitura/escrita**: Lê apenas o CSV especificado pelo usuário (≤ 20 MB) e grava apenas em `$DSH_HOME/dsh-ar-aging/exports/`. Os CSVs originais nunca são modificados.
- **Execução offline**: Sem chamadas de rede, serviços externos ou chamadas de modelo.
- **Limites de escopo**: Moeda única por arquivo (sem conversão cambial); não trata notas de crédito negativas, provisões para devedores duvidosos, baixas ou leitura direta de PDF/Excel.

## Compatibilidade

- **DeepSeek Harness**: `>=0.4.0-rc.1 <0.5.0-0`
- **Node.js**: `>=24.9.0 <25 || >=26.13.1` (zero dependências de runtime)
- **Peer Dependencies**: `@deepseek-ai/cordis`, `@deepseek-ai/dsh-tools`

## Extensões e uso avançado

Substitua o diretório de gravação local em testes com `DSH_AR_AGING_HOME`, ou execute `pnpm run quickstart` para validar a saída contra a amostra sintética de 13 linhas (`samples/quickstart/expected/result.json`).

## Perguntas frequentes

- **O aging é calculado pela data da fatura ou pela data de vencimento?**
  O aging usa `invoice_date` (`as_of - invoice_date`), enquanto o atraso usa `due_date` (`due_date < as_of`). Uma fatura de 100 dias ainda não vencida aparece em `91-180` com valor vencido `0`.
- **Como múltiplas moedas são tratadas?**
  Cada arquivo CSV deve conter um único código de moeda de 3 letras; moedas misturadas disparam `E_AR_CSV_ROW`. Divida por moeda ou converta primeiro no seu ERP.
- **Os valores estão em unidades monetárias inteiras ou em centavos?**
  As entradas de ferramenta e saídas JSON usam centavos inteiros (`128000000` = 1,280,000.00), enquanto os CSVs exportados formatam os valores com duas casas decimais.

## Ecossistema e interoperabilidade

Integra-se diretamente com `dsh-ar-collection`, `dsh-ap-three-way` e `dsh-bankrec` na família de plugins financeiros da PerryLink. Veja o catálogo completo de 99 plugins em [docs/family.md](docs/family.md).

## Desenvolvimento e licença

- Verificação local: `pnpm run check` (executa `lint`, `typecheck`, `test` e `gate`)
- Licença: Apache-2.0 (veja [LICENSE](LICENSE))

<!-- automd:footer -->
© PerryLink · Apache-2.0 · [GitHub](https://github.com/PerryLink/dsh-ar-aging)
<!-- /automd:footer -->
