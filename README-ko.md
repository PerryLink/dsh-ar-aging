# dsh-ar-aging

[简体中文](README.md) · [繁體中文](README-zh-TW.md) · [English](README-en.md) · [日本語](README-ja.md) · [한국어](README-ko.md) · [हिन्दी](README-hi.md) · [Español](README-es.md) · [Português](README-pt.md) · [Français](README-fr.md) · [Deutsch](README-de.md) · [Русский](README-ru.md)

**DeepSeek Harness용 완전 로컬 매출채권 연령 분석 플러그인: 발행일 기준 5개 고정 연령 구간, 만기일 기준 연체 상태, 고객별 요약 및 상위 연체 고객 순위를 계산하고 SHA-256 검증 CSV를 내보냅니다.**

![DeepSeek Harness Web UI의 dsh-ar-aging 도구 결과 카드](docs/assets/dsh-ar-aging-tool-card-2026-12-13.png)

DSH `>=0.4.0-rc.1 <0.5.0-0` · Node `^24.22.3 || >=26.13.1` · Apache-2.0 · 런타임 의존성 없음

## 개요

`dsh-ar-aging`은 3개의 도구로 단일 통화 매출채권 CSV 원장(≤ 20 MB)을 완전 오프라인으로 처리합니다. `invoice_date` 기준 5개 연령 구간(`0-30`, `31-60`, `61-90`, `91-180`, `180+`)과 `due_date < as_of` 기준 연체 여부를 분리해 계산하고, 상위 연체 고객을 순위화한 뒤 요약 또는 상세 CSV를 생성합니다. 네트워크 요청, 모델 호출, 원본 CSV 수정은 수행하지 않습니다.

> **상태 안내**: 현재 `alpha` 단계이며 공개 합성 픽스처로만 검증되었습니다. 실제 고객 데이터를 포함하지 않으며 운영 환경이나 감사 의견에 대한 보증을 제공하지 않습니다.

## 빠른 시작

1. 플러그인을 설치합니다:

```sh
dsh plugin --profile <profile> add dsh-ar-aging
```

2. 등록 여부를 확인하고 골든 퀵스타트 픽스처를 실행합니다:

```sh
# macOS / Linux
dsh --profile <profile> --dump-config | grep dsh-ar-aging
# Windows PowerShell
dsh --profile <profile> --dump-config | Select-String dsh-ar-aging
node samples/quickstart/run.mjs --check
```

3. 원장 파일과 함께 에이전트에 프롬프트를 입력합니다:

```text
2026-06-30 기준으로 5개 연령 구간, 고객별 요약, 상위 연체 고객이 포함된 매출채권 연령 분석표를 생성하고 CSV로 내보내 주세요.
```

![dsh-ar-aging 퀵스타트 출력](docs/assets/quickstart.png)

제거하려면 `dsh plugin --profile <profile> remove dsh-ar-aging`을 실행하세요.

## 핵심 기능

- **이중 기준 5구간 연령 분석**: `invoice_date` 기준으로 `0-30`, `31-60`, `61-90`, `91-180`, `180+` 구간을 산출하고 `due_date < as_of` 기준으로 연체 상태를 엄격히 계산합니다.
- **고객별 요약 및 상위 연체 순위**: 미수 잔액 순으로 고객을 정렬하고 상위 연체 계정을 추출합니다(`top_n` 기본값 `5`, 범위 `1–50`).
- **이중 CSV 내보내기 레이아웃**: `layout=summary`(`TOTAL` 행 포함 고객 × 구간 매트릭스)와 `layout=detail`(미결 송장별 1행)을 지원하며 `sha256` 해시를 반환합니다.
- **무의존성 및 실행 가능한 오류 코드**: RFC 4180 CSV, 중국어 헤더 별칭, GBK 인코딩 폴백 및 다음 단계 안내가 포함된 구조화 오류 코드(`E_AR_XXX`)를 지원합니다.

## 동작 방식

![dsh-ar-aging 아키텍처 다이어그램](docs/assets/dsh-ar-aging-flow-v5-light.svg)

`ar_ingest`가 CSV 헤더, 단일 통화 일관성, 정수 센트 금액을 검증하고 5행 미리보기를 반환합니다. `ar_aging`이 지정된 `as_of` 날짜 기준으로 연령 구간과 연체 비율을 계산합니다(정산 완료 송장은 미결 구간에서 제외). `ar_export`가 결과 CSV를 `$DSH_HOME/dsh-ar-aging/exports/`에 저장합니다.

## 명령, 도구 및 UI

| 도구 | 위험 등급 | 용도 |
|---|---|---|
| `ar_ingest` | R0 읽기 전용 | 매출채권 CSV 원장을 검증·정규화하고 합계 및 5행 미리보기 반환 |
| `ar_aging` | R0 읽기 전용 | 5개 연령 구간, 고객별 합계, 연체율, 상위 연체 목록 계산 |
| `ar_export` | R1 로컬 쓰기 | `summary` 또는 `detail` CSV를 로컬에 저장하고 경로와 `sha256` 반환 |

## 설정

별도의 Cordis 설정 키가 필요 없으며 모든 옵션은 도구 호출 인자로 전달합니다. 매개변수, 헤더 별칭, 규칙 및 `DSH_AR_AGING_HOME`에 대한 자세한 내용은 [docs/configuration.md](docs/configuration.md)를 참고하세요.

```yaml
- insert:
    - id: dsh-ar-aging
      name: dsh-ar-aging
```

## 보안 경계, 권한 및 알려진 제한 사항

- **읽기/쓰기 경계**: 사용자가 지정한 CSV(≤ 20 MB)만 읽고 `$DSH_HOME/dsh-ar-aging/exports/`에만 씁니다. 원본 CSV는 절대 수정하지 않습니다.
- **오프라인 실행**: 네트워크 요청, 외부 서비스, 모델 호출이 없습니다.
- **범위 제한**: 파일당 단일 통화만 지원합니다(환율 변환 미지원). 음수 크레딧 메모, 대손충당금, 대손상각, PDF/Excel 직접 파싱은 지원하지 않습니다.

## 호환성

- **DeepSeek Harness**: `>=0.4.0-rc.1 <0.5.0-0`
- **Node.js**: `^24.22.3 || >=26.13.1` (런타임 의존성 없음)
- **Peer Dependencies**: `@deepseek-ai/cordis`, `@deepseek-ai/dsh-tools`

## 확장 및 고급 사용법

테스트 시 `DSH_AR_AGING_HOME`으로 로컬 쓰기 루트를 재정의할 수 있으며, `pnpm run quickstart`로 내장된 13행 합성 골든 픽스처(`samples/quickstart/expected/result.json`)와 결과를 대조할 수 있습니다.

## FAQ

- **연령은 발행일 기준인가요, 만기일 기준인가요?**
  연령은 `invoice_date`(`as_of - invoice_date`), 연체 여부는 `due_date`(`due_date < as_of`) 기준입니다. 발행 후 100일이 지났더라도 아직 만기가 도래하지 않은 송장은 `91-180` 구간에 표시되며 연체 금액은 `0`입니다.
- **다중 통화는 어떻게 처리되나요?**
  하나의 CSV 파일에는 하나의 3자리 통화 코드만 포함되어야 합니다. 통화가 혼재되면 `E_AR_CSV_ROW` 오류가 발생하므로 통화별로 파일을 분할하거나 ERP에서 먼저 환산하세요.
- **금액 단위는 원/달러인가요, 센트인가요?**
  도구 입력과 JSON 출력은 정수 센트(`128000000` = 1,280,000.00)를 사용하며, 내보낸 CSV는 소수점 둘째 자리로 서식화됩니다.

## 생태계 및 상호운용성

PerryLink 재무 플러그인 제품군의 `dsh-ar-collection`, `dsh-ap-three-way`, `dsh-bankrec`과 직접 연계됩니다. 전체 카탈로그는 [docs/family.md](docs/family.md)에서 확인하세요.

## 개발 및 라이선스

- 로컬 검증: `pnpm run check` (`lint`, `typecheck`, `test`, `check:readmes`, `gate` 실행)
- 라이선스: Apache-2.0 ([LICENSE](LICENSE) 참조)

© PerryLink · Apache-2.0
