# 스토어 제품 이름 등록 · `polyon` 등록 · 어댑터 모드 v0.1

- **상태:** 유효(D-121, 2026-11-29). PolyON 요청 G3을 소유자가 수용했다. 제품 이름은 `polyon`이다(소유자 결정 2026-11-29 01:26 KST: "제품 이름은 `polyon`입니다. descriptor의 targets.product도 polyon으로 맞추십시오.").
- **정본 등록부:** 중립 명세 저장소의 `registry/products.json`(S1). 이 문서는 절차와 판단 기준이다.
- **관련:** 스토어별 허가(어느 공급자가 어느 제품을 낼 수 있는지)는 각 스토어의 서명된 공급자 등록부가 정한다. Universe의 `polyon` 공급자 · 제품 허가는 별도 작업(triangles-store/Universe 등록부 차수 3)에서 진행 중이다.

## 1. 제품 이름이 하는 일

- 패키지 descriptor(`store.package/v2`)의 `targets[]`는 `{product, contract, part, digest}`로 "이 패키지는 이 제품의 이 계약 범위에서 이 part로 돈다"를 서명한다.
- 공급자 등록부의 `publishers[].products[]`는 `{product, classes}`로 "이 공급자는 이 제품용 패키지를 이 종류로만 낼 수 있다"를 서명한다. 등록부에 없는 제품을 목록 항목이 겨냥하면 그 항목은 `StorePublisherProductDenied`로 빠진다.
- 제품 이름은 **전역 이름 공간**이다. 스토어가 다르더라도 같은 이름은 같은 제품을 뜻해야 판독기가 part를 올바른 검증기에 넘긴다. 그래서 이름은 스토어가 아니라 이 등록 절차가 정한다.

## 2. 문법

| 항목 | 규칙 |
|---|---|
| 제품 이름 | `^[a-z][a-z0-9-]{0,62}$`(중립 스키마 `target.product`와 같다). **점 · 밑줄 · 슬래시 · 대문자 없음.** `polyon.host`는 문법상 불가 |
| 계약 판 | 제품 이름과 따로, descriptor의 `contract`(semver 범위, 예 `^1.0`)로 적는다. 문서에서 쓰는 `polyon.host/1` 같은 표기는 "제품 `polyon`의 호스트 계약 1판"이라는 뜻이고 서명 필드 값이 아니다 |
| part 이름 | 제품 이름과 같게 둔다(`opensphere` → part `opensphere`, `polyon` → part `polyon`). 다른 이름도 허용하지만 한 패키지 안에서 제품당 part 하나 |
| 미디어 타입 | `application/vnd.<제품>.store-product.v<주판>+json` |
| 스키마 `$id` | `urn:store-spec:product:<제품>:store-product:v<주판>` |

## 3. 예약 이름

`store`, `neutral`, `spec`, `test`, `example`, `local`, `any`, `all`, `none`, `default`, `descriptor`(part 이름과 충돌), 그리고 `os-`로 시작하는 이름(기존 OpenSphere 부분 part `os-manual` 등과 혼동) · `store-`로 시작하는 이름(중립 content part `store-manual` · `store-knowledge` · `store-listing`과 혼동). 예약 이름은 등록할 수 없다. `opensphere`는 등록됨(아래 표).

## 4. 등록 절차

| 단계 | 내용 | 산출 |
|---|---|---|
| N-1 요청 | 제품 소유 조직이 이름, 소유 조직 · 연락처, 제품 설명 한 줄, part 미디어 타입, 스키마 초안(없으면 "초안 대기"), 계약 1판의 호스트 요구 요약을 낸다 | 요청 문서(중립 명세 저장소 이슈 또는 PR) |
| N-2 검토 | 문법(2절) · 예약(3절) · 충돌(5절)을 본다. 스키마 초안이 있으면 닫힌 스키마(`additionalProperties: false`)인지, 서명 범위가 part 바이트 전체인지 본다 | 검토 기록 |
| N-3 결정 | 중립 명세 관리자(현재 OpenSphere 소유자)가 결정하고 결정 대장에 남긴다 | D-항목 |
| N-4 등록 | `registry/products.json`에 항목을 더한다(추가형, R-10). 상태: `registered`(스키마 확정) · `provisional`(이름만 확정, 스키마 대기) | 등록부 커밋 |
| N-5 스토어 허가 | 각 스토어 운영자가 자기 공급자 등록부의 해당 공급자 `products[]`에 `{product, classes}`를 넣고 root 키로 재서명한다. 이름 등록만으로 어떤 스토어도 허가되지 않는다 | 스토어별 등록부 차수 |

- `provisional` 이름은 descriptor `targets[]`에 쓸 수 있다. 판독기는 스키마를 모르는 part를 **설치 판정 없이** 보여 줄 수만 있다(6절 R-P3).
- 이름은 폐기해도 다시 쓰지 않는다(`retired`).

## 5. 충돌 처리

1. 같은 이름: 먼저 N-4까지 간 쪽이 가진다. 대기 중 요청끼리는 요청 시각 순.
2. 혼동되는 이름(하이픈만 다른 이름, 예 `poly-on`): 기존 소유자의 동의 없이는 등록하지 않는다.
3. 다툼은 중립 명세 관리자가 결정하고, 결정 이유를 대장에 남긴다.
4. 소유 조직 변경은 기존 소유자의 서명된 동의(커밋 서명 또는 문서)로만 한다.

## 6. 등록된 제품(v0.1 시점)

| 제품 | 소유 | 상태 | part · 미디어 타입 | 스키마 |
|---|---|---|---|---|
| `opensphere` | OpenSphere(opensphere-platform) | registered | `opensphere` · `application/vnd.opensphere.store-product.v1+json` | `opensphere.store-product/v1`(Backbone `store-product.schema.json`) |
| `polyon` | PolyON(polyonplatform) | **provisional** | `polyon` · `application/vnd.polyon.store-product.v1+json` | `urn:store-spec:product:polyon:store-product:v1` — **PolyON 초안 대기**(PoC 뒤 제출). 그때까지 최소 외곽만 정한다(아래) |

`polyon` part의 최소 외곽(초안 전 임시, 닫히지 않음):

```json
{ "schema": "polyon.store-product/v1", "package": "<공급자>/<이름>", "version": "<descriptor와 같음>",
  "class": "service", "archetype": "service/1" }
```

- `schema` · `package` · `version`은 필수이고 descriptor와 같아야 한다(다르면 `StoreTargetBindingInvalid`).
- 나머지 필드는 PolyON 초안이 정한다. 초안이 등록되면 상태를 `registered`로 바꾸고 스키마를 닫는다. 그 전의 패키지는 PolyON 호스트만 해석한다.
- PolyON PoC native 모드: descriptor `targets[] = {product: "polyon", contract: "^1.0", part: "polyon", digest: …}`, 종류 `service`, 무상태 `service/1`. 첫 시범 패키지 `polyon/sample.hello`.

### 6.1 공급자 허가(참조)

- Universe: 공급자 `polyon`, `products: [{"product": "polyon", "classes": ["service"]}]`, 패키지 `polyon/*`, 키 `polyon-publisher-1`(지문 `sha256:5e7184061e3f4e83867d1c1f24e9223b385ab6d38a9b2b279f6a3f19e99e597d`). 이 등록부 변경은 별도 작업이 진행하고, 그 결과(등록부 차수 · 커밋)는 그 작업이 보고한다.
- Default Store: 지금 `polyon` 허가 없음. 필요하면 N-5로 따로 요청한다.

## 7. 어댑터 모드 — 스키마 확정 전까지 명세상 인정

PolyON처럼 다른 제품의 호스트가 **기존 `opensphere` part를 자기 계약으로 옮겨 읽는 방식**을 어댑터 모드라 한다. `polyon` 스키마가 `registered`가 될 때까지 다음 조건으로 인정한다.

| # | 규칙 |
|---|---|
| R-P1 | 어댑터 호스트도 중립 검사(`store-snapshot` · `store-descriptor` · 릴리스 서명 · 증거)를 **모두** 통과한 패키지만 다룬다. 어댑터는 서명 검증을 줄이지 않는다 |
| R-P2 | 어댑터는 `opensphere` part를 `polyon` 계약 1판(`polyon.host/1`)으로 **읽기만** 한다. part 바이트를 고치거나 다시 서명하지 않는다. 목록 · 등록부의 대상 제품은 여전히 `opensphere`다 |
| R-P3 | 실행 대상은 `class = provider`이면서 실행 part 원형이 `stateful-engine/1`인 패키지뿐이다(PolyON은 Docker로 돌린다). 그 밖의 종류 · 원형은 보여 줄 수만 있고 설치 버튼을 열지 않는다 |
| R-P4 | 어댑터가 모르는 필드 · 원형 · 템플릿 함수 · 마운트 종류가 있으면 그 패키지 설치를 거절한다(무시하고 진행하지 않는다) |
| R-P5 | 어댑터 호스트는 "OpenSphere 호환"이라고 표시하지 않는다. 표시는 "OpenSphere 패키지 어댑터(polyon.host/1)" |
| R-P6 | 같은 패키지에 `polyon` part가 생기면 native를 우선하고 어댑터를 쓰지 않는다 |
| R-P7 | 어댑터 인정은 `polyon` 스키마 `registered` 뒤 90일까지다. 그 뒤에도 쓰려면 다시 결정한다 |

stateful-engine/1을 OpenSphere 밖에서 돌릴 때의 호스트 요구는 중립 명세 저장소(`opensphere-platform/Neutral-Store-Spec`, `docs/STATEFUL-ENGINE-HOST-v1.md`, 벡터 `vectors/stateful-engine/`)의 stateful-engine/1 호스트 요구(G5)를 따른다. 등록 표의 기계 판독본은 같은 저장소의 `registry/products.json`이다.
