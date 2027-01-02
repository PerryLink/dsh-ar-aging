# dsh-ar-aging

[![License](https://img.shields.io/badge/license-Apache%202.0-blue.svg)](LICENSE) [![DSH plugin](https://img.shields.io/badge/dsh--plugin-✅-green)](https://github.com/topics/dsh-plugin)

[简体中文](README.md) · [繁體中文](README-zh-TW.md) · [English](README-en.md) · [日本語](README-ja.md) · [한국어](README-ko.md) · [हिन्दी](README-hi.md) · [Español](README-es.md) · [Português](README-pt.md) · [Français](README-fr.md) · [Deutsch](README-de.md) · [Русский](README-ru.md)

**Complemento local de antigüedad de cuentas por cobrar para DeepSeek Harness: calcula cinco tramos fijos de antigüedad desde la fecha de factura, morosidad desde la fecha de vencimiento, resúmenes por cliente y ranking de principales vencidos, y exporta CSV verificados con SHA-256.**

![dsh-ar-aging tool result card in DeepSeek Harness Web UI](docs/assets/dsh-ar-aging-tool-card-2026-12-13.png)

<!-- automd:compat -->
DSH `>=0.4.0-rc.1 <0.5.0-0` · Node `>=24.9.0 <25 || >=26.13.1` · Apache-2.0 · Zero runtime dependencies
<!-- /automd:compat -->

<!-- automd:npm-downloads -->
> Descargas acumuladas en npm: **2,990** (2026-11-02 a 2026-12-21, [API oficial](https://api.npmjs.org/downloads/point/2026-11-02:2026-12-21/dsh-ar-aging); conteo bruto de npm incl. CI/espejos/bots)
<!-- /automd:npm-downloads -->

## Descripción general

`dsh-ar-aging` procesa libros auxiliares CSV de cuentas por cobrar en moneda única (≤ 20 MB) completamente sin conexión mediante tres herramientas. Separa la antigüedad por fecha de factura (`0-30`, `31-60`, `61-90`, `91-180`, `180+`) del vencimiento por fecha límite (`due_date < as_of`), clasifica a los clientes con mayor saldo vencido y exporta CSV de resumen o detalle sin llamadas de red, llamadas a modelos ni ediciones de los archivos de origen.

> **Aviso de estado**: Actualmente en estado `alpha` y verificado solo con datos sintéticos públicos; no contiene datos de clientes ni ofrece garantías de producción u opinión de auditoría.

## Inicio rápido

1. Instala el complemento:

```sh
dsh plugin --profile <profile> add dsh-ar-aging
```

2. Verifica el registro y ejecuta el caso de prueba dorado de inicio rápido:

```sh
dsh --profile <profile> --dump-config | grep dsh-ar-aging
# Windows PowerShell
dsh --profile <profile> --dump-config | Select-String dsh-ar-aging
node samples/quickstart/run.mjs --check
```

3. Pide al agente que analice tu libro auxiliar:

```text
Generate an AR aging report as of 2026-06-30 with five buckets, customer summary, and top overdue customers, then export CSV.
```

![dsh-ar-aging quickstart output](docs/assets/quickstart.png)

Para desinstalarlo, ejecuta `dsh plugin --profile <profile> remove dsh-ar-aging`.

## Capacidades principales

- **Antigüedad de doble reloj en cinco tramos**: Calcula la edad desde `invoice_date` en `0-30`, `31-60`, `61-90`, `91-180` y `180+`, mientras calcula la morosidad estrictamente según `due_date < as_of`.
- **Resúmenes por cliente y principales vencidos**: Ordena clientes por saldo pendiente y clasifica las principales cuentas vencidas (`top_n` predeterminado `5`, rango `1–50`).
- **Dos diseños de exportación CSV**: Admite `layout=summary` (matriz cliente × tramo con fila `TOTAL`) y `layout=detail` (una fila por factura abierta) con resúmenes `sha256`.
- **Cero dependencias y errores accionables**: Admite CSV RFC 4180, alias de encabezados en chino, respaldo GBK y códigos de error estructurados (`E_AR_XXX`) con guía de pasos siguientes.

## Cómo funciona

![dsh-ar-aging architecture diagram](docs/assets/dsh-ar-aging-flow-v5-light.svg)

`ar_ingest` valida los encabezados CSV, la integridad de moneda única y los importes en centavos enteros (devolviendo una vista previa de 5 filas). `ar_aging` evalúa los tramos de antigüedad y los ratios de morosidad frente a una fecha `as_of` explícita (excluyendo facturas liquidadas). `ar_export` guarda el CSV resultante en `$DSH_HOME/dsh-ar-aging/exports/`.

## Comandos, herramientas e interfaz

| Herramienta | Riesgo | Propósito |
|---|---|---|
| `ar_ingest` | R0 solo lectura | Valida y normaliza un CSV de cuentas por cobrar, devolviendo totales y vista previa de 5 filas |
| `ar_aging` | R0 solo lectura | Calcula cinco tramos de antigüedad, totales por cliente, tasa de morosidad y top de vencidos |
| `ar_export` | R1 escritura local | Exporta CSV `summary` o `detail` localmente y devuelve ruta y `sha256` |

## Configuración

No se requieren claves de configuración de Cordis; todas las opciones se pasan por llamada de herramienta. Consulta [docs/configuration.md](docs/configuration.md) para parámetros, alias de encabezados, reglas y `DSH_AR_AGING_HOME`.

```yaml
- insert:
    - id: dsh-ar-aging
      name: dsh-ar-aging
```

## Límites de seguridad, permisos y limitaciones conocidas

- **Límites de lectura/escritura**: Lee solo el CSV especificado por el usuario (≤ 20 MB) y escribe únicamente en `$DSH_HOME/dsh-ar-aging/exports/`. Los CSV de origen nunca se modifican.
- **Ejecución sin conexión**: Sin solicitudes de red, servicios externos ni llamadas a modelos.
- **Límites de alcance**: Una sola moneda por archivo (sin conversión de divisas); no gestiona notas de crédito negativas, provisiones de incobrables, castigos ni entrada directa PDF/Excel.

## Compatibilidad

- **DeepSeek Harness**: `>=0.4.0-rc.1 <0.5.0-0`
- **Node.js**: `>=24.9.0 <25 || >=26.13.1` (cero dependencias de ejecución)
- **Peer Dependencies**: `@deepseek-ai/cordis`, `@deepseek-ai/dsh-tools`

## Extensiones y uso avanzado

Sobrescribe la raíz de escritura local durante las pruebas mediante `DSH_AR_AGING_HOME`, o ejecuta `pnpm run quickstart` para validar la salida frente al archivo dorado sintético de 13 filas (`samples/quickstart/expected/result.json`).

## Preguntas frecuentes

- **¿La antigüedad se calcula desde la fecha de factura o desde la fecha de vencimiento?**
  La antigüedad usa `invoice_date` (`as_of - invoice_date`), mientras que la morosidad usa `due_date` (`due_date < as_of`). Una factura de 100 días aún no vencida aparece en `91-180` con importe vencido `0`.
- **¿Cómo se gestionan varias monedas?**
  Un archivo CSV debe contener un único código de moneda de 3 letras; las monedas mezcladas generan `E_AR_CSV_ROW`. Divide los archivos por moneda o conviértelos primero en tu ERP.
- **¿Los importes están en unidades monetarias enteras o en centavos?**
  Las entradas de herramientas y salidas JSON usan centavos enteros (`128000000` = 1,280,000.00), mientras que los CSV exportados formatean los valores con dos decimales.

## Ecosistema e interoperabilidad

Se combina directamente con `dsh-ar-collection`, `dsh-ap-three-way` y `dsh-bankrec` dentro de la familia de complementos financieros de PerryLink. Consulta el catálogo completo de 99 complementos en [docs/family.md](docs/family.md).

## Desarrollo y licencia

- Verificación local: `pnpm run check` (ejecuta `lint`, `typecheck`, `test` y `gate`)
- Licencia: Apache-2.0 (consulta [LICENSE](LICENSE))

<!-- automd:footer -->
© PerryLink · Apache-2.0 · [GitHub](https://github.com/PerryLink/dsh-ar-aging)
<!-- /automd:footer -->
