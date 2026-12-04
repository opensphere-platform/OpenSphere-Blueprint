# 테넌트 원장 · 테넌트 범위 · 신원 어셈블리 설계 v0.1

> **2026-11-30 D-131:** 층 규칙(D-124 (2)(3)), 메뉴(§4.5), 등록 · 인도(§4.8)는 [테넌트 · 서비스 어셈블리 v0.2](TENANT-SERVICE-ASSEMBLY-v0.2.md)가 대체한다. 테넌트 원장 · 범위 · 이름 규칙 · 계획 엔진 · 운영 이행 기록은 유효하다.

- **상태:** 설계안. 구현 승인이 아니다. 각 단위의 구현, 이행, 운영 반영은 따로 승인을 받는다.
- **작성:** 2026-11-29 · Claude. 소유자 "설계 시작"(D-124 · D-125 뒤 첫 구현 설계).
- **상위 기준:** [기준선 D-124 · D-125](../architecture/OPENSPHERE-LAYER-BASELINE-v0.2.md), [테넌트 · 어셈블리 명세 v0.2](TENANT-ASSEMBLY-SPEC-v0.2.md) §4.0 · T-12~T-15, [공급 명세 v0.8](ASSEMBLY-FABRIC-SUPPLY-v0.8.md) §6.2, [공지 게시판 PoC v0.3](VERTICAL-POC-NOTICE-BOARD-v0.3.md) 재단계화 절.
- **기준 시점:** Backbone main `42db10a6`. 운영은 A-26(Core `8e82968a…`, Console `8c526ad2…`), 스토어 순번 8, 신뢰 T6.

## 1. 목표

수직 흐름의 앞 세 단계(**Fabric → 어셈블리 → 테넌트 구성**)가 운영 Console에서 순서대로 이어지게 한다.
- 운영의 첫 테넌트를 원장에 둔다.
- Fabric 인스턴스마다 테넌트 범위를 둔다.
- 신원 어셈블리(Keycloak ← PostgreSQL · Samba AD)를 어셈블리 계획으로 다시 만든다.

끝나면 Governance · Workspace 단계(Genesis S3c 이후, 회사 로그인)를 이 바닥 위에서 잇는다.

## 2. 지금 있는 것 (코드 · 운영 대조)

| 무엇 | 어디 | 상태 |
|---|---|---|
| **어셈블리 계획 엔진(AF-I6)** | Core 040 `p7.assemblies` · `p7.assembly_steps`, `osr_assembly.rs`, `POST /console-api/osr/assemblies` | 구현됨. 부모 계획 하나가 이미 접수된 자식 계획들(인스턴스 · 노출 · Claim 발급/회수)을 묶는다. 승인은 MFA 한 번이다. 자식 계획 바이트는 바꾸지 않는다. 스토어 패키지의 슬롯 소비자 묶음(PR 358의 "발급 · 발급 · 생성")을 그대로 자식으로 받는다(`check_component`가 `qualifiedOffer` · 슬롯 · 자리 · 공급자 관측을 검사). **운영에서는 꺼져 있다**(`OSR_ASSEMBLY_ENABLE` 없음, 운영 원장 `p7.assemblies` 0건). **Console 화면은 없다**(API와 격리 시험만) |
| **어셈블리 정의** | 스키마 `opensphere.assembly-definition/v2`, `osr_assembly_definition.rs` | 서명된 스토어 패키지(모듈 `assembly.*`)의 정의 part다. 구성요소 · `requires`(슬롯 · 종류 · 서비스 · 자리 `allow`/`suggest` · 용량) · 노출 · 적합성 · 인계를 담는다. **기본 스토어에 게시된 정의는 없다** |
| **테넌트 발급자(X9)** | Core 041 `x9.tenants` · `x9.plan_bindings` · `x9.approvals`, `osr_tenant.rs`(테넌트마다 따로 도는 tenant-core 작업자, 포트 8097) | 구현됨. 테넌트 UUID를 키로 하므로 원래 여러 테넌트를 받는다. 단 **테넌트 행은 발급자 등록(S3c1) 때 처음 생긴다.** 그 전 단계(S3a · S3b)에는 테넌트가 원장에 없다. 계획의 `tenantAuthority` 목적은 `issuer` · `handover` · `business` 셋이다. 운영 0건, 격리 PoC-A 실행에 tenant-core 4개 |
| **스토어의 층** | 패키지 `store.json`의 `product.plane`, 호스트 계약 `planeToSection` · `classToSection` | Keycloak은 `fabric-shared`라 Fabric 섹션에 놓였다. 클래스 `assembly`도 Fabric 섹션으로 간다. **어셈블리 섹션이 없다** |
| **Fabric 화면의 소비자 생성** | PR 358(A-26) | 운영 Keycloak `company`를 이 경로로 만들었다. D-124 기준으로는 과도기 경로다 |
| **소비자 삭제** | Core `osr_install.rs`의 delete 경로(Keycloak 전용 처리 포함), Console `instance.delete` | 코드는 있다. **운영 Console 경로로는 확인하지 않았다**(점검표 1-5 · 1-7 빈칸) |
| **Keycloak 공개 주소** | Keycloak `store.json`의 `engineEnv.KC_HOSTNAME = https://id.dev.opensphere.co.kr` | **패키지 전체에 하나로 고정**돼 있다. 테넌트가 여럿이면 테넌트마다 다른 주소가 필요하다 |

## 3. 빈 곳

| ID | 빈 곳 | 왜 문제인가 |
|---|---|---|
| G1 | 발급자 등록 전에는 테넌트가 원장에 없다 | 신원 어셈블리(S3b)를 만들 때 "어느 테넌트의 것인지"를 잠글 수 없다(T-13) |
| G2 | Fabric 인스턴스에 테넌트 범위가 없다 | 다른 테넌트의 Samba AD에서 연결을 받는 것을 막을 수 없다(T-12 · T-14) |
| G3 | 어셈블리 계획의 테넌트 정보는 발급자 등록 뒤 목적에만 있다 | Genesis 앞부분의 어셈블리가 테넌트 없이 만들어진다 |
| G4 | 스토어에 어셈블리 층과 신원 어셈블리 정의가 없다 | Keycloak이 Fabric으로 보이고, 정의가 없어 어셈블리 계획을 낼 수 없다 |
| G5 | 어셈블리 · 테넌트 화면이 없다 | 운영 Console 경로로 흐름을 확인할 수 없다(점검표 규칙) |
| G6 | Keycloak 공개 주소가 패키지에 고정돼 있다 | 테넌트마다 신원 주소가 달라야 한다(TQ-1) |
| G7 | 운영 어셈블리 경로가 꺼져 있다 | 격리 E2E를 통과한 뒤 켜는 반영이 필요하다 |
| G8 | 운영의 `company` · `main`이 테넌트 없이 있다 | 테넌트 원장으로 넘기는 이행이 필요하다(TQ-5) |

## 4. 설계

### 4.1 테넌트 선언 (G1)

발급자 등록보다 먼저 **선언**을 둔다. 선언은 Core의 원장 행이고 실행부 쓰기는 없다.

| 필드 | 뜻 | 제약 |
|---|---|---|
| `tenant` | 테넌트 UUID | 선언 때 Core가 만든다. 이후 X9 · 어셈블리 계획 · 세션이 모두 이 값을 쓴다 |
| `slug` | 주소 · 이름에 쓰는 짧은 이름 | DNS 라벨, 플랫폼 안에서 고유, 바꿀 수 없음 |
| `displayName` | 화면 이름 | 1~80자 |
| `profile` | `standard` · `regulated` | `regulated`는 `platform` 범위 인스턴스를 쓰지 않는다(T-14) |
| `addresses` | 신원 · 회사 관리 콘솔 · Workspace 호스트 | TQ-1. 노출 승인 호스트 집합에 들어가야 한다 |
| `offer` | 내놓은 어셈블리 정의(패키지 `publisher/name`) | 발급자 등록 때의 `scope.definitions`(digest)는 이 안의 릴리스여야 한다 |
| `limits` | 테넌트별 공급 한도 | v0.1은 **기록만** 한다. 집행은 공급 풀 작업(D-32) 때 |
| `state` | `declared` → `genesis` → `active` → `decommissioning` → `retired` | 테넌트 명세 §7.1의 상태를 원장 단위로 줄인 것 |

- **저장:** Core에 새 이행 `x9.declarations`를 둔다. `x9.tenants.tenant`가 이것을 참조하게 바꾼다(FK). 선언 없는 발급자 등록은 거절한다.
- **승인:** 플랫폼 관리자 MFA(관리 Auth, `/otp`) 한 번. 테넌트 쪽 신원은 아직 없으므로 테넌트 승인은 쓰지 않는다.
- **API:** `POST /console-api/osr/tenants`(선언), `GET /console-api/osr/tenants`, `GET /console-api/osr/tenants/<slug>`. 읽기는 B-3 범위만 보인다: 상태 · 공개 키 지문 · 건강 · 용량 · 인스턴스 · 어셈블리 목록. 원장 밖 내용(사원 · 배정 · 감사 본문)은 없다.
- **상태 전이:** 첫 어셈블리 계획을 승인하면 `genesis`가 된다. 인도(handover, S3c2)가 끝나면 `active`다. 해체는 별도 설계(D-104 · X8d)다.

### 4.2 테넌트 범위 (G2)

**인스턴스.** Services 원장의 인스턴스 행에 `tenant_scope`를 둔다. 값은 `platform` · `<테넌트 UUID>` · `unassigned` 가운데 하나다.

**패키지.** 서명된 프로필에 닫힌 선택지 `tenancy`를 둔다.
- `shared-capable`(기본값): PostgreSQL, OpenSearch, RustFS, Valkey.
- `tenant-only`: Samba AD. 디렉터리 내용이 그 조직의 신원 원천이기 때문이다.

**정해지는 때**

| 경로 | 범위 |
|---|---|
| 어셈블리 계획이 새로 만든 인스턴스(자리 `assembly` · `dedicated`) | 계획의 테넌트 |
| Fabric 화면의 인스턴스 만들기(Fabric 층 패키지만) | 관리자가 고른다. `shared-capable`이면 기본값 `platform`, `tenant-only`이면 테넌트를 반드시 고른다 |
| 이행 전부터 있던 인스턴스 | `tenant-only` 패키지는 `unassigned`(새 발급 거절), 나머지는 `platform` |

**발급 검사.** Core와 Services가 두 겹으로 검사한다.
- Core: 어셈블리 계획의 공급자 관측(`observed_supplier`)에 범위를 넣는다. 다음을 모두 만족해야 한다.
  - 범위가 `platform`이거나 계획의 테넌트와 같다.
  - `tenant-only`이면 계획의 테넌트와 같다.
  - `regulated` 테넌트이면 `platform`이 아니다.
- Services: Claim 행에 `tenant`를 기록한다. 발급 함수가 인스턴스 범위와 다시 대조한다.

**배정(한 방향).** `unassigned` 인스턴스를 테넌트에 배정하는 동작을 둔다(관리자 MFA). 그 인스턴스에 다른 테넌트로 나간 살아 있는 Claim이 없을 때만 된다. 되돌리기는 없다. 이 동작은 도입(공급 명세 §6.3)에도 쓴다.

**자리(placement) 값.** 공급 명세 §6.2에 `tenant`를 더한다. 뜻은 "이 테넌트 범위의 기존 인스턴스"이고, 공용 표시가 필요 없다. Samba AD 같은 `tenant-only` 공급자는 `tenant`만 허용한다.

> **구현에서 바꾼 것(2026-11-29, Backbone PR 362):** D-127(이름이 테넌트 슬러그로 시작) 뒤에는 이름만 보고 테넌트가 정해진다.
> - Services 원장의 범위 열(`tenant_scope`)과 "배정" 동작을 두지 않았다. `<슬러그>-…`는 그 테넌트, 그 밖은 플랫폼이다. 이름을 바꿀 수 없으므로 범위도 바뀌지 않는다.
> - 테넌트 전용 판단은 프로필 `tenancy` 대신 연결 종류 `directory-bind`로 한다. 그래서 신뢰 문맥 변경이 필요 없다.
> - 이행 전부터 있던 플랫폼 이름의 디렉터리(Samba `main`)는 새 디렉터리 연결을 받지 않는다. "미배정"과 같은 효과다.
> - 검사는 Core 060 `x9.link_scope_problem`이 생성 · 발급 링크마다 접수 · 승인 · 시작 때 한다.

### 4.3 어셈블리 계획의 테넌트 (G3)

모든 어셈블리 계획에 테넌트를 잠근다(T-13). `tenantAuthority`에 목적 **`genesis`**를 더한다.

| 목적 | 쓰는 때 | 승인 | 조건 |
|---|---|---|---|
| **`genesis` (새)** | 인도 전 플랫폼이 만드는 테넌트의 어셈블리(S3b 신원 어셈블리, S3b2 발급자 노출, S3c1 앞 단계) | 플랫폼 관리자 MFA | 선언 상태 `declared` · `genesis`. 자식의 공급자가 모두 테넌트 범위 규칙을 지킨다 |
| `issuer` | S3c1 발급자 등록 | 플랫폼 관리자 MFA | 같은 테넌트의 `genesis` 계획이 신원 어셈블리를 만들었어야 한다 |
| `handover` | S3c2 | 플랫폼 관리자 MFA | 지금 그대로 |
| `business` | 인도 뒤 업무 어셈블리(게시판 등) | **테넌트 승인만**(X9) | 지금 그대로 |

- `tenantAuthority`가 없는 어셈블리 계획은 v1 호환을 위해 격리 시험에서만 받는다. 운영에서 켤 때는 테넌트 없는 계획을 거절한다.
- 계획이 새로 만든 인스턴스의 범위는 Core가 묶음을 승인할 때 Services 예약 묶음(Services 047)에 테넌트를 함께 넘겨 정한다. 자식 계획 바이트는 바꾸지 않는다(AF-I6 원칙).

### 4.4 스토어: 어셈블리 층과 신원 어셈블리 정의 (G4 · G6)

**층.** `product.plane`에 `assembly`를 더한다. 호스트 계약 `planeToSection`에 `assembly → assembly` 섹션을 두고, `storeOrder`를 `fabric · assembly · governance · workspace · hiss`로 바꾼다. 클래스 `assembly`(정의 패키지)도 `assembly` 섹션으로 옮긴다.

**D-124 판정기.** 스토어 게시 검사(운영 Core 판정기)에 다음을 더한다.
- 필수 `consumes`가 있으면 `plane = assembly`여야 한다.
- 없으면 `assembly`일 수 없다.
- 어긋나면 게시를 거절한다.
- 사람의 해석 없이 선언만 보고 정한다.

**Keycloak 새 판**(순번 9)
- `plane: assembly`.
- 공개 주소를 패키지 `engineEnv`에서 **인스턴스 입력 `publicHost`**로 옮긴다. 이 값은 닫힌 형식이고, 그 테넌트 선언의 `addresses.identity`와 같아야 한다(Core 검사).
- 판을 올린 프로필(`provider.keycloak-store-1-0-1`)로 다시 조립한다.

**신원 어셈블리 정의 `triangles/assembly.identity`**(assembly-definition/v2)

```yaml
components:
  - id: keycloak
    engine: { package: triangles/provider.keycloak, range: "^<새 판>" }
    requires:
      - id: database
        slot: database
        kind: database
        service: { package: triangles/provider.postgres, range: "^…" }
        placement: { allow: [shared, assembly], suggest: shared }
        connections: 20
      - id: directory
        slot: directory
        kind: directory-bind
        service: { package: triangles/provider.samba-ad, range: "^26.1129" }
        placement: { allow: [tenant], suggest: tenant }   # 4.2의 새 자리
    exposures:
      - host: "<테넌트 선언의 addresses.identity>"         # S3b2, 별도 계획
        paths: [/realms/, /resources/]
conformance:
  - { id: db-ready,  component: keycloak, check: claim-ready, requirement: database }
  - { id: dir-ready, component: keycloak, check: claim-ready, requirement: directory }
handover:
  - { id: identity, component: keycloak, after: [db-ready, dir-ready] }   # identity.account 등은 Governance 단계에서
```

- 정의에는 주소 값을 박지 않는다. 노출 호스트는 계획 때 테넌트 선언에서 채운다. 이를 위해 노출 호스트의 "선언 참조" 형식을 정의 스키마 v2 안에서 쓸 수 있는지 먼저 확인한다. 안 되면 v3를 둔다(§7 U4 선행 확인).
- 같은 순번 9에서 점검표 1-③(Valkey · RustFS 프로필 지문)도 함께 해소한다.

### 4.5 Console 화면 (G5)

모든 화면은 호스트 Fabric 틀, Carbon v12, 작은 작업 버튼을 따른다. 사용자 문구는 한국어다.

**메뉴 구조(D-128, 2026-11-30).** 레일은 HISS · Fabric · 어셈블리 · 테넌트다. Governance와 Workspace는 테넌트 세부 화면의 탭이다. 레이어(스토어 분류 · 설치 정책 · 레이어 관리)는 다섯 그대로다.

```
레일
 ├ HISS
 ├ Fabric        공유 서비스 · 배포 지원 · 엔진
 ├ 어셈블리       정의 · 엔진 패키지 · 전체 인스턴스 목록(테넌트 열)
 └ 테넌트
     └ <테넌트>   개요 · 신원 · 어셈블리 · Governance · Workspace
```

| 화면 | 위치 | 내용 |
|---|---|---|
| **테넌트 목록** | 레일 "테넌트"(어셈블리 다음) | 이름 · 슬러그 · 상태 · 프로파일 · 신원 주소 · 어셈블리 수. "테넌트 만들기" |
| **테넌트 만들기** | 오른쪽 서랍 | 이름 · 슬러그 · 프로파일 · 주소 셋 · 내놓을 어셈블리 · 검토 → MFA |
| **테넌트 세부** | `#/tenants/<slug>[/<탭>]` | 탭 다섯(D-128). **개요:** B-3 범위 요약, Genesis 단계 진행(S3b → S3b2 → S3c1 → S3c2). **신원:** 신원 원천(Samba AD) · 발급자(Keycloak) 인스턴스와 주소. **어셈블리:** 이 테넌트의 어셈블리 인스턴스, "어셈블리 만들기"(테넌트가 정해진 채 마법사 시작). **Governance:** 이 테넌트의 Governance 상태(인도 전에는 "아직 인도되지 않음"). **Workspace:** 이 테넌트의 Workspace 주소와 상태. 뒤의 둘은 상태 보기다(TQ-6) |
| **레일** | 셸 | Governance · Workspace 레이어는 레일에 나오지 않는다. 호스트 계약에 "테넌트 아래 레이어"로 표시하고, 레이어 관리의 "레일 표시" 선택지는 이 둘에서 감춘다. 그 층의 패키지 설치 현황은 스토어 · 레이어 관리에서 본다 |
| **어셈블리 섹션 홈** | 레일 "어셈블리" | 레이어 설명("어셈블리 — 메일 · 신원처럼 여러 서비스를 묶어 하나의 업무를 하는 구성"), 설치된 정의 · 엔진 패키지, 어셈블리 인스턴스(테넌트 열 포함) |
| **어셈블리 만들기** | 마법사(테넌트 세부 › 어셈블리에서 시작. 어셈블리 섹션에서 시작하면 ①에서 테넌트를 고른다) | ① 테넌트 ② 정의 ③ 요구마다 자리 · 공급 인스턴스(테넌트 범위로 거른 후보만) ④ 검토(부모 계획 + 자식 단계 · 연결) ⑤ MFA 한 번 ⑥ 진행. ③ · ④는 PR 358의 슬롯 선택 · 묶음 대조 코드를 다시 쓴다 |
| **Fabric 인스턴스 표** | 기존 | "테넌트 범위" 열. 만들기 대화 상자에 범위 선택. `unassigned`이면 "테넌트에 배정" 동작 |
| **어셈블리 층 패키지의 서비스 화면** | 기존 Keycloak 화면 | 어셈블리 경로가 켜지면 "인스턴스 만들기"를 감추고 "어셈블리에서 만들기" 안내로 바꾼다. 지우기 · 관측은 그대로 둔다 |

### 4.5a 어셈블리 만들기 화면 — 구현 설계 (2026-11-30)

코드를 대조해 정한 것이다. 새 승인 경로는 만들지 않는다. 화면은 이미 있는 API를 순서대로 부른다.

**부르는 순서(계획 하나)**

1. 구성요소의 엔진 패키지 대상 읽기: `GET osr/packages/<게시자>/<이름>` → 설치본 · 번들 · 세대.
2. 인스턴스 초안: `POST osr/packages/<게시자>/<이름>/instances/plans`. 요구가 있는 구성요소는 슬롯 요청(`opensphere.osr-claim-consumption/v3`)을 함께 보낸다. Fabric 화면의 슬롯 선택 · 묶음 대조 코드(`fabric-service.ts`의 `slotRequest` · `planMatches`)를 그대로 쓴다.
3. 어셈블리 계획: `POST osr/assemblies` — 정의 좌표, 이름, 단계, 앞선 계획, 구성요소(초안 작업 ID · 자리), `tenantAuthority: {purpose: genesis, tenantId}`.
4. 승인: `POST osr/assemblies/<작업>/confirm`(MFA 코드 한 번, 계획 지문).
5. 진행: `GET osr/assemblies/<작업>`.

**새로 더하는 읽기(쓰기 없음)**

| 읽기 | 내용 |
|---|---|
| `GET osr/assemblies` | 어셈블리 계획 목록(Core 063 `p7.assembly_list`): 이름 · 테넌트 · 정의 · 단계 · 구성요소 · 만든 인스턴스 · 결과. 경로가 꺼져 있으면 `enabled: false`와 빈 목록 |
| `POST osr/assemblies/definition` | 정의 좌표를 받아 Core가 검증한 정의(구성요소 · 요구 · 자리 · 노출)를 돌려준다. 화면이 요구와 자리를 그리는 데 쓴다 |
| 스토어 목록의 `definition` | 등록된 스토어의 정의 행에 좌표 일곱(스토어 · 채널 · 스냅숏 · 패키지 · 저장소 · manifest · 서명)을 싣는다. 판독기가 `detail.repository`를 기록한다 |

**화면**

- 들어가는 곳: 테넌트 세부 › 어셈블리 탭의 "어셈블리 만들기"(D-128). 테넌트는 이미 정해져 있다.
- 오른쪽 서랍 하나에서 끝낸다(테넌트 선언과 같은 틀): 고르기 → 검토 → MFA 코드 → 승인.
- **계획은 구성요소 하나씩이다.** 정의의 순서대로 다음 구성요소를 내놓는다. 자리 `assembly`는 앞선 계획이 만든 인스턴스만 받기 때문이다(F6). 신원 어셈블리는 ① 전용 PostgreSQL ② Keycloak ③ 노출의 세 계획이다.
- 고르는 것: 정의, 인스턴스 이름(기본값 `<슬러그>-<역할>`), 프리셋 · 크기, 요구마다 자리와 공급 인스턴스. 자리 `tenant`의 후보는 그 테넌트 이름으로 시작하는 인스턴스뿐이다. 자리 `assembly`는 앞선 계획이 만든 인스턴스로 고정이다.
- 어셈블리 탭에는 그 테넌트의 어셈블리 계획 표(이름 · 정의 · 단계 · 구성요소 · 결과)와 인스턴스 표가 있다. 어셈블리 섹션 개요에는 모든 테넌트의 계획 표(테넌트 열)가 있다.
- 경로가 꺼져 있으면(`OSR_ASSEMBLY_ENABLE` 없음) 단추 대신 "이 설치본은 어셈블리 경로가 아직 켜져 있지 않습니다"를 보인다.

**함께 고치는 것(순번 9 후보 카드에서 봄):** 제품 로고가 없는 패키지는 목록의 아이콘을 이름 앞에 쓴다. 어셈블리 층의 `provider`는 종류를 "어셈블리 엔진"으로 적는다.

### 4.6 운영 이행 (G7 · G8, TQ-5 구체화)

테넌트 명세 v0.2 TQ-5의 권고(다시 만든다)를 따른다. 처음 권고는 Samba AD `main`을 배정하는 것이었으나, D-127(이름은 테넌트 슬러그로 시작)에 따라 **둘 다 새 이름으로 다시 만든다.** 이름은 바꿀 수 없기 때문이다.
- **Samba AD:** `opensphere-dev-ad`(테넌트 범위)를 만들고, Keycloak을 옮긴 뒤 `main`을 지운다. 첫 생성이 결과 미확인으로 끝난 원인(점검표 2-④)은 아직 모르지만, 같은 일이 생기면 D-123 복구 삭제로 정리하고 다시 만든다.
- **Keycloak:** `company`를 지우고 신원 어셈블리 계획으로 `opensphere-dev-identity`를 만든다.
- **PostgreSQL `main`:** 플랫폼 공용이라 이름 규칙(테넌트 슬러그로 시작하지 않음)에 맞는다. 그대로 둔다.
- **2026-11-30 개정(D-126 개정):** 첫 테넌트는 **규제 프로파일**로 선언됐다. 그래서 신원 어셈블리는 PostgreSQL `main`(플랫폼 공용)을 쓰지 않고 전용 PostgreSQL `opensphere-dev-identity-pg`를 어셈블리 자리로 만든다. 신원 주소는 `my.dev.opensphere.co.kr`이다. 아래 표의 2 · 4단계는 이 값으로 읽는다.

| # | 단계 | 승인 | 채우는 점검표 칸 |
|---|---|---|---|
| 1 | 첫 테넌트 선언 | 관리자 MFA | 새 행 "테넌트 선언" |
| 2 | PostgreSQL `main` → `platform`(이행 기본값). Samba AD `opensphere-dev-ad`를 테넌트 범위로 만들기 | 이행 · 관리자 MFA | 새 행 "테넌트 범위", 1-4 Samba 재확인 |
| 3 | Keycloak `company` 지우기(지우기 + 연결 회수 둘) | 관리자 MFA | 1-5 Keycloak, 1-7 PostgreSQL · Samba AD |
| 4 | 신원 어셈블리 `opensphere-dev-identity` 만들기(`genesis`, 공급자 PostgreSQL `main` 공용 · Samba AD `opensphere-dev-ad` 테넌트) | 관리자 MFA 한 번 | 새 열 "신원 어셈블리" 1-4 · 1-6 |
| 4b | Samba AD `main` 지우기 | 관리자 MFA | 1-5 Samba |
| 5 | 발급자 노출 S3b2(X7, 테넌트 신원 주소) | 관리자 MFA | 노출 행 |
| 6 | 이후 S3c1 · S3c2 · S4(회사 로그인) | PoC v0.3 그대로 | — |

- 4 앞에서 "어셈블리 경로 켜기"를 운영 반영으로 한다(§7 U7). Keycloak `company`의 realm에는 데이터가 없다. 그래서 지우는 비용은 다시 만드는 시간뿐이다(D-96).
- 주소: ~~첫 테넌트는 기존 `id.dev.opensphere.co.kr`(신원)을 그대로 쓰고~~ 신원은 `my.dev.opensphere.co.kr`(2026-11-30 선언값)이고, 회사 관리 콘솔 · Workspace 주소는 PoC v0.2의 `admin.` · `workspace.`를 쓴다. DNS는 와일드카드로 이미 응답하고, 인증서는 HTTP-01이다.

### 4.7 인스턴스 이름 (D-127)

| 대상 | 이름 | 예 |
|---|---|---|
| 테넌트 범위 Fabric 인스턴스 | `<슬러그>-<서비스 약칭>` | `opensphere-dev-ad` |
| 어셈블리 인스턴스(주 엔진) | `<슬러그>-<어셈블리 약칭>` | `opensphere-dev-identity` |
| 어셈블리 자리로 함께 만든 공급 인스턴스 | `<어셈블리 이름>-<서비스 약칭>` | `opensphere-dev-identity-pg` |
| 플랫폼 공용 인스턴스 | 어느 슬러그로도 시작하지 않는 이름 | `main` |

- 인스턴스 이름은 3~30자다. 그래서 슬러그는 3~14자로 둔다.
- **namespace(D-144, 2026-12-04, 구현 전):** 테넌트 범위 인스턴스는 인스턴스마다 namespace `os-<인스턴스 이름>`을 갖는다(예: `os-opensphere-dev-identity`, `os-opensphere-dev-identity-pg`). 이름 규칙은 그대로이고 예약 슬러그(`backbone` · `hiss` · `system` · `kube` · `fabric` · `store`)가 더해진다. [테넌트 서비스 namespace 설계 v0.1](TENANT-SERVICE-NAMESPACE-v0.1.md)
- 서비스 약칭은 닫힌 목록이다: `ad` · `pg` · `search` · `object` · `cache` · `identity` · `mail` · `board`. 목록은 패키지 프로필이 아니라 호스트 계약에 둔다.
- 다른 슬러그의 `<슬러그>-` 앞부분이 되는 슬러그는 거절한다. 이름만 보고 테넌트가 하나로 정해져야 하기 때문이다.
- Core 검사:
  - 테넌트 범위 생성과 어셈블리 계획은 이름이 `<그 테넌트 슬러그>-`로 시작해야 한다.
  - 플랫폼 공용 생성은 어느 슬러그로도 시작하면 안 된다.
- Console의 만들기 대화 상자는 범위를 고르면 이름 앞부분(`opensphere-dev-`)을 채워 두고, 약칭만 고르게 한다.

### 4.8 발급자 등록 · 인도 (S3c1 · S3c2) — 스토어 시대 설계 (2026-11-30)

소유자 결정(2026-11-30): "설계대로 포털과 묶음", 첫 회사 관리자 계정은 소유자가 따로 알려 준다. 조사 기록은 Backbone `.runtime/issuer-registration-20261130/NOTE.md`(빈 곳 R1~R7).

**흐름(첫 테넌트 `opensphere-dev`)**

1. **S3b2(끝남, A-33):** 신원 주소 공개. 회사 realm 발급자는 `https://my.dev.opensphere.co.kr/realms/company`다.
2. **관측:** 그 테넌트의 tenant-core 작업자가 공개 HTTPS로 발급자 JWKS를 읽고 관측을 남긴다. 출처는 신원 어셈블리의 keycloak apply 계획이다.
3. **S3c1:** 신원 어셈블리의 다음 계획이다. `portal` 구성요소들(Company Console · Workspace, `triangles/product.tenant-portal`)을 만들고, `tenantAuthority: issuer`(관측 · 초기 소유자 · 범위)로 플랫폼 관리자 MFA 한 번에 승인한다. 자식이 끝나면 등록 세대 1이 된다.
4. **S3c2:** 포털 주소(`admin.tenant` · `workspace.tenant`)를 연다. X7 노출에 `tenantAuthority: handover`(인도 코드 digest)를 붙인다. 실명 첫 관리자가 MFA로 다시 로그인해 인도하면 테넌트가 `active`가 된다.
5. **S4:** 회사 로그인(사원 계정으로 Company Console · Workspace).

**모듈 작업(Codex, 패키지)**

| ID | 내용 | 합격 |
|---|---|---|
| P1 | `triangles/product.tenant-portal` 스토어 패키지(층 assembly). 두 모드 프리셋 Company Console · Workspace. 소비: Keycloak `oidc-client`(`login` 슬롯, 모드별 `portalScope`), Company는 PostgreSQL `database`(Governance). 노출: Company `admin.tenant`, Workspace `workspace.tenant`. 공개 issuer · 내부 backchannel · CA는 Claim에서 받는다 | 격리 U6 장치에서 스토어 → 설치 → 어셈블리 계획으로 두 인스턴스 Ready, `/healthz` |
| P2 | Keycloak 패키지 새 판: `product.tenant-portal`을 승인된 소비 앱으로(모드별 client, 리디렉트는 그 테넌트의 선언 주소). 기존 운영 판에서 갱신 가능(F21 의존성 고정 주의) | 격리에서 기존 판 → 새 판 갱신 뒤 Claim 두 개 발급 · 회수 |
| P3 | 신원 어셈블리 정의 새 판: `portal-company` · `portal-workspace` 구성요소(keycloak · database 뒤, 노출 `admin.tenant` · `workspace.tenant`). 규제 프로파일은 전용 PostgreSQL 자리 | 정의 검사 통과, 격리에서 "어셈블리 만들기"가 다음 구성요소로 포털을 낸다 |

**호스트 작업(Claude)**

| ID | 내용 |
|---|---|
| H1 | Core: 관측 출처로 같은 테넌트의 `genesis` apply 계획을 받는다(지금 `x9.observe`는 `tenantAuthority` 없는 계획만, R1) |
| H2 | 첫 테넌트의 tenant-core 작업자 배치 스크립트(운영 반영 승인). 테넌트마다 자동으로 띄우는 것은 두 번째 테넌트 전에 한다 |
| H3 | Console 테넌트 › 신원 탭 "발급자 등록": 관측 확인 → 검토(발급자 · JWKS 지문 · 범위 · 초기 소유자 · 포털 구성요소) → MFA. 개요 탭에 Genesis 진행(S3b → S3b2 → S3c1 → S3c2) |
| H4 | 첫 회사 관리자 계정을 Samba AD `opensphere-dev-ad`에 만들고 `tenant-admin` · `governance-owner` 그룹에 넣는 경로(소유자가 계정 정보를 주면 정한다. 비밀번호는 소유자가 직접) |
| H5 | S3c2 인도 화면 · 인도 코드 전달. 격리 Console 경로(U6)로 S3c1 → S3c2 → 회사 로그인 E2E, 그다음 운영 반영 |

순서: P1 · P2 · P3(Codex)과 H1 · H2 · H3(Claude)을 함께 진행 → 순번 10 게시 → 격리 E2E → 운영 반영 → 소유자 MFA.

## 5. 경계 규칙 요약

| 규칙 | 지키는 곳 |
|---|---|
| 어셈블리 계획에는 언제나 테넌트가 있다 | Core 계획 접수(운영) |
| 공급자 범위 ∈ {platform, 계획의 테넌트}, `tenant-only`는 그 테넌트만, `regulated`는 platform 금지 | Core 관측 · Services 발급 함수 |
| 어셈블리 층 패키지는 Fabric 화면에서 소비자를 만들지 않는다 | Core 계획 접수(어셈블리 경로가 켜진 설치본) · Console |
| 배정은 `unassigned` → 테넌트 한 방향 | Services 함수 |
| 테넌트 선언 없는 발급자 등록 · 어셈블리 계획 거절 | Core(FK · 검사) |
| 테넌트 범위 읽기는 B-3까지 | Core 읽기 함수 |

## 6. 시험 (격리 Console 경로 먼저)

점검표 규칙대로 운영 전에 격리 설치본에서 **Console 경로로** 통과시킨다. 시험 스토어 · 시험 키를 쓰고, 클러스터 범위 이름은 운영과 다르게 한다.

| # | 시나리오 | 기대 |
|---|---|---|
| E1 | 테넌트 A · B 선언 | 두 행, 슬러그 중복 거절 |
| E2 | Samba AD를 범위 A로 만들고 B의 신원 어셈블리가 그것을 고름 | 후보에 안 보임, API로 보내도 거절 |
| E3 | `regulated` 테넌트가 `platform` PostgreSQL을 고름 | 거절 |
| E4 | A의 신원 어셈블리 만들기(MFA 한 번) | 발급 둘 · 생성 하나 activated, 새 Claim에 테넌트 A |
| E5 | Keycloak 서비스 화면의 인스턴스 만들기 | 감춰짐, API는 거절 |
| E6 | `unassigned` 인스턴스 배정 · 다시 배정 | 처음은 됨, 두 번째는 거절 |
| E7 | A의 Keycloak 지우기 | 연결 회수 둘, B 영향 없음 |
| E8 | 두 테넌트 Keycloak의 공개 주소 | 각자 선언 주소, 서로 다름 |
| E9 | 테넌트 없는 어셈블리 계획(운영 모드) | 거절 |

**U6 결과(2026-11-30, 발행 이미지 PR 378 판, 격리 · 시험 키 · 실제 브라우저).** 장치와 증거는 Backbone 저장소 밖의 운영자 작업 폴더(`.runtime/u6-isolated-e2e-20261130/`)에 있다.

| # | 결과 |
|---|---|
| E1 | 통과. 두 테넌트 선언, 이미 쓰는 슬러그와 다른 테넌트가 쓰는 주소는 검토 단계에서 거절 |
| E2 | 통과. 다른 테넌트의 공급자는 후보에 없고, 요청을 직접 보내면 인스턴스 초안 단계에서 `osr_tenant_supplier_other_tenant` |
| E3 | 통과. 정의가 허용하지 않는 자리는 `osr_assembly_plan_invalid`. 신원 정의에는 공용 자리가 아예 없어 규제 규칙 자체(`osr_tenant_regulated_platform_supplier`)까지는 가지 않는다 |
| E4 | 통과. 화면에서 ① 전용 PostgreSQL ② Keycloak(연결 발급 둘 + 생성, MFA 한 번). 두 테넌트 모두 |
| E5 | 통과(F16을 고친 뒤). 서비스 화면에 버튼 대신 안내, 직접 승인은 `osr_assembly_parent_required` |
| E6 · E7 | 하지 않음(배정 · 지우기는 만들기 화면의 범위 밖) |
| E8 | **통과하지 못함.** 두 Keycloak이 같은 주소(패키지에 고정된 값)로 뜬다. F2 · F5로 미뤄 둔 것이고, 막는 장치도 없다(F19) |
| E9 | 통과. `osr_assembly_tenant_required` |


## 7. 단위 작업과 순서

| 단위 | 내용 | 바뀌는 것 | 선행 |
|---|---|---|---|
| **U0** | 점검표에 어셈블리 열 · 테넌트 행 추가, 이 설계의 칸을 완료 조건으로 | Backbone 문서 | — |
| **U1** | 테넌트 선언: Core 이행 `x9.declarations` · FK, API, 목록 · 만들기 · 세부 화면 | Core · Console | — |
| **U2** | 테넌트 범위: Services 이행(인스턴스 범위, Claim 테넌트, 이행 기본값, 배정 함수), 프로필 `tenancy`, Fabric 표 · 대화 상자 | Services · Core · Console · 서명 프로필 | U1 |
| **U3** | 계획의 테넌트: `genesis` 목적, 공급자 범위 검사, 새 인스턴스 범위 기록, 자리 `tenant` | Core · Services | U1 · U2 |
| **U4** | 스토어: `plane: assembly`, 호스트 계약 섹션, D-124 판정기, Keycloak 새 판(`publicHost`), `assembly.identity` 정의, 순번 9(Valkey · RustFS 프로필 포함). **선행 확인:** 정의 v2로 노출 호스트를 선언 참조로 쓸 수 있는가 | 스토어 · Core 판정기 · 호스트 계약 · 패키지 | U3(판정기만은 먼저 가능) |
| **U5** | 어셈블리 섹션 · 만들기 마법사 · 서비스 화면 안내 · **테넌트 세부의 탭 다섯과 레일 개편(D-128)** | Console(A2UI 호스트 양식) | U3 · U4 |
| **U6** | 격리 E2E E1~E9(Console 경로) | 시험 장치(점검표 2-⑧의 첫 사례) | U1~U5 |
| **U7** | 운영 반영: 이미지 · 이행(Core · Services) · `OSR_ASSEMBLY_ENABLE` · 신뢰 문맥(새 프로필) | 운영 | U6 + 소유자 "반영 승인" |
| **U8** | 운영 이행 §4.6의 1~5 | 운영 원장 · 인스턴스 | U7 |

- U1 · U2 · U3은 Backbone 자신의 기능 변경이다. 그래서 재빌드가 맞다(D-95는 패키지 설치에 재빌드를 금할 뿐이다).
- 신뢰 문맥에 새 프로필(`provider.keycloak-store-1-0-1`, `tenancy` 선택지)을 넣을 때는 T6 도구로 이전 바인딩을 보존한다. 적재는 소유자가 터미널에서 한다.
- Codex는 쓸 수 없으므로 구현 · 시험 · 반영을 Claude가 한다.

### 7.1 진행 (2026-11-29)

| 단위 | 상태 | 근거 |
|---|---|---|
| U0 점검표 | 병합 | Backbone PR 361. 점검표 3절(테넌트 · 어셈블리) |
| U1 테넌트 선언 | 병합, **운영 반영됨(A-27, 2026-11-30, 채택 95 · 96)**. 운영 Console에서 소유자가 첫 테넌트 `opensphere-dev` 선언 | PR 361(Core 059) · PR 364(Core 061: 검토에서 충돌 표시) |
| U1b 레일 테넌트 화면 | 병합, **운영 반영됨(A-27, 2026-11-30, 채택 95 · 96)** | PR 363 · PR 365(호스트 Fabric 틀). 격리 Console 경로에서 선언까지 확인 |
| U2 테넌트 범위 | 병합, **운영 반영됨(A-27, 2026-11-30, 채택 95 · 96)** | PR 362(Core 060). 이름으로 정함 — §4.2의 구현 메모 |
| U3 계획의 테넌트 | 병합, **운영 반영됨(A-27, 2026-11-30, 채택 95 · 96)**. 운영은 어셈블리 경로가 꺼져 있어 U7 전까지 효과 없음 | PR 362(`genesis` 목적, 자리 `tenant`, 이름 검사) |
| U4a 어셈블리 층(호스트) | 병합, 운영 반영 전(A-28) | PR 367(호스트 계약 `assembly` 섹션, Services 070) · PR 368(D-124 층 판정, Core 062 예약 호스트) |
| U4b 패키지 소스 | 병합(PR 369 · 370, 2026-11-30), 운영 반영 전(A-28) | PostgreSQL 프로필 1.1.0 · Keycloak `plane: assembly` · 정의 `triangles/assembly.identity` · 서비스 섹션 일반화 · 스토어 목록의 층 · 발행 관문(§7.2의 F9 ~ F11) |
| U5 첫 부분: 메뉴(D-128) | 병합(PR 371, 2026-11-30), 운영 반영 전(A-28에 함께) | 레일에서 Governance · Workspace 제외(`tenantSections`), 테넌트 세부 탭 다섯, 세부 조회에 그 테넌트의 인스턴스. A-28 사전 점검에서 찾은 것: 예전 Console은 모르는 레이어에서 레이어 목록이 끊긴다 → 모르는 레이어를 빼고 그리게 고침 |
| U5 나머지: 어셈블리 만들기 화면 | 병합(PR 374 · 376, 2026-11-30), 운영 반영 전(A-29) | 테넌트 › 어셈블리 › "어셈블리 만들기", 계획 표, 어셈블리 섹션의 전체 계획 표, Core 063(목록 읽기). 어셈블리 층 패키지의 서비스 화면은 버튼 대신 안내를 보이고 직접 승인은 거절한다 |
| U6 격리 Console 경로 E2E | **끝남(2026-11-30).** §6의 결과 표 | 찾은 것 F13 ~ F19(§7.2). 고친 PR 375 · 376 · 378 · 379 |
| 반영 A-29 | **운영 반영(2026-11-30 11:20 KST).** PR 372 ~ 378, Core 063 | 스토어 한 목록(D-129), 테넌트 › 어셈블리 탭(경로는 꺼 둠), Keycloak 용량 문구. 운영 확인에서 F20을 찾음(§7.2) |
| 반영 A-30 | **운영 반영(2026-11-30 12:18 KST).** PR 379 · 380, 이행 없음 | F20 해소: 운영 Valkey 화면이 정상으로 돌아옴. Fabric 레이어 홈에 인스턴스 4 · 연결 2. 격리 Console 경로에 "루트 재발급 + 목록 순번 올림 뒤 관측" 칸을 더해 A-29 이미지 재현 → 고친 이미지 통과를 확인 |
| 반영 A-31 | **운영 반영(2026-11-30 13:43 KST).** PR 382, 이행 없음 | F21 수정: 제품 권한이 한 패키지에 의존성 고정을 여럿 갖고, 설치본 재검증이 같은 설치본의 공급자 갱신을 받아들인다. 운영 화면 변화 없음(T7의 선행 조건) |
| U4c(순번 9 · T7) | **끝남(2026-11-30).** T7 적재 14:03 KST(revision 5, 범위에 assembly), 순번 9 게시 14:04 | 격리 `scope` 리허설 뒤 서명. 운영 화면: 설치본 넷 실행 중, 스토어에 어셈블리 층 Keycloak · 신원 어셈블리 정의. 운영 Keycloak은 갱신하지 않는다(새 판은 my.dev 고정) |
| E7 연결된 Keycloak 지우기 | **끝남(2026-11-30).** 격리 Console 경로 | 운영 `company`와 같은 모양(관리자 소유, DB · 디렉터리 연결)으로 확인했다. 서버는 이미 지울 수 있었다(묶음: 정지 · 연결 링크 제거 → 디렉터리 회수 → DB 회수, MFA 한 번 → "연결 해제됨" → 다시 삭제). 그런데 화면에는 단추가 없었고, 경로를 켜면 보호 장치가 그 묶음을 "만들기"로 보고 거절했다. PR 384(단추 · 보호 장치는 만들기에만 · 연결 실패를 로그인 화면으로 보내지 않음) · PR 385(지우는 묶음 문구) |
| 반영 A-32 | **운영 반영(2026-11-30 16:44 KST), 채택 105 · 106.** PR 384 · 385, 이행 없음 | 연결된 인스턴스에 "인스턴스 삭제"가 켜지고, 그 패널이 "먼저 멈추고 연결을 떼어 낸 뒤 회수, 지우려면 한 번 더"라고 말한다. 원장 변화 없음(`company`에 손대지 않음) |
| U7 어셈블리 경로 켜기 | **운영 반영(2026-11-30 17:09 KST), 채택 107 · 108** | Core · Console에 `OSR_ASSEMBLY_ENABLE=true`만(이미지 그대로). 사전 점검: 화면 응답 37개 동일 |
| U8 운영 이행 | **끝남(2026-11-30 17:49 ~ 18:07 KST)**, Console 화면 · 관리자 MFA 여덟 | §4.6의 2 · 3 · 4 · 4b: Samba AD `opensphere-dev-ad` → `company` 두 번 승인으로 지움 → PostgreSQL · Keycloak을 순번 9 판으로 업데이트(옛 Fabric 층 Keycloak이 어셈블리 층으로 옮겨감 — 격리에서 재현할 수 없던 단계, 통과) → 신원 어셈블리 `opensphere-dev-identity`(전용 PostgreSQL `opensphere-dev-identity-pg` + Keycloak, 디렉터리 `opensphere-dev-ad`) → Samba AD `main` 지움. 테넌트 "구성 중(Genesis)", 발급자 "등록 전". 화면 문구 · 표시 결함 셋(어셈블리 층 빈 목록 문구, 어셈블리 인스턴스의 소유 표시, 계획 초안이 먼저 뜨는 현상 — 원인 미확인) |
| 반영 A-33 · 발급자 노출 | **운영 반영(2026-11-30 22:12 ~ 22:19 KST), 채택 109 · 110.** PR 386 · 387 · 388, Core 064 | §4.6의 5. 테넌트 › 어셈블리에 "주소 열기"(서버가 X7 노출 초안을 만들고 MFA 한 번). 운영 X7 노출 실행부와 HISS 노출 인증서(Let's Encrypt)를 새로 놓았다. 격리 Console 경로에서 찾은 것: Keycloak 26.8은 TLS SNI와 Host가 다르면 421 → X7 사설 TLS 어댑터에 Host 재작성 Middleware를 세 번째 승인 객체로(원장이 UID 기록), edge 정책은 인스턴스 표지로, Core · Console 통로는 허용만 더하는 정책으로. 결과: 신원 주소 공개(OIDC 200, 관리 경로 닫힘). 회사 realm `https://my.dev.opensphere.co.kr/realms/company`가 발급자로 응답한다(패키지의 `company-realm.json`) |
| 다음 | 남음 | S3c1 · S3c2(§4.8: 모듈 P1~P3 Codex, 호스트 H1~H5 Claude) → S4 회사 로그인 → 공지 게시판 |

### 7.2 U4 선행 조사 결과와 세부 순서 (2026-11-30)

Backbone main `cb28eebd`의 코드와 패키지를 대조했다. 첫 테넌트가 규제 프로파일(D-126 개정)이라는 점도 반영했다.

**찾은 것**

| # | 사실 | 근거 | U4에서 하는 일 |
|---|---|---|---|
| F1 | 스토어 PostgreSQL 패키지는 인스턴스를 **하나만** 허용한다. 지금 `main`이 그 하나다 | 프로필 `provider.postgres-store` 1.0.0의 `SGCluster` 최대 1 | 규제 테넌트의 전용 PostgreSQL을 만들려면 한도를 올린 새 프로필 판과 새 패키지 판이 필요하다. 신뢰 문맥에 새 프로필 지문을 넣는다(소유자 서명 적재) |
| F2 | Keycloak 공개 주소가 패키지에 하나로 고정돼 있다(`store.json`의 `KC_HOSTNAME`) | Keycloak v2 `store.json` · 실행 문서 env | 첫 테넌트용으로 `https://my.dev.opensphere.co.kr`인 새 판을 낸다. **인스턴스마다 주소를 받는 길은 두 번째 테넌트 전으로 미룬다**(아래 F5) |
| F3 | Samba AD의 realm이 엔진 이미지에 고정돼 있다(운영 = `AD.DEV.OPENSPHERE.CO.KR`) | `modules/provider.samba-ad/v2/directory.py`의 `REALMS` | 첫 테넌트는 그대로 쓴다. 테넌트마다 realm을 받는 길은 F5와 함께 미룬다 |
| F4 | 어셈블리 정의의 노출 호스트는 서명된 정의 안의 고정 문자열이다 | `assembly-definition/v2`의 `exposures[].host` | 정의를 테넌트 중립으로 두기 위해 예약 이름 `identity.tenant` · `admin.tenant` · `workspace.tenant`를 두고, Core가 계획의 테넌트 선언 주소로 푼다(스키마 형식은 그대로, 뜻만 더함) |
| F5 | 원형 실행 문서의 env는 `instance.name` · `instance.namespace` · `preset.*`만 참조할 수 있다. 테넌트 값을 인스턴스에 넣는 길이 없다 | `osr_execution_document.rs` `references_for` | **미룸.** 두 번째 테넌트 전에 `tenant.address.*` 같은 호스트 소유 참조를 원형에 더한다. 렌더러 판이 올라가므로 운영 렌더러 승인(D-121 방식)이 필요하다 |
| F6 | 자리 `assembly`(어셈블리가 공급 인스턴스를 함께 만듦)는 **앞 계획이 만든 인스턴스**만 받는다 | `osr_assembly.rs` `check_component`(`previous_step`) | 신원 어셈블리는 계획 둘로 간다: ① 전용 PostgreSQL 만들기 ② Keycloak(연결 둘 + 생성). MFA 두 번 |
| F7 | Samba AD 패키지는 인스턴스 둘까지 허용한다 | 프로필 `provider.samba-ad-store-1-0-1`의 `StatefulSet` 최대 2 | `main`이 있는 채로 `opensphere-dev-ad`를 만들 수 있다. 프로필 변경 없음 |
| F8 | **스토어 패키지는 살아 있는 인스턴스가 있거나 그 설치본에 기대는 다른 설치본이 있으면 갱신 · 내리기를 할 수 없다** | Services 039 `osr.qualified_installed_source`(인스턴스 없음 · 기대는 활성 설치본 없음) | PostgreSQL을 새 판으로 올리려면 먼저 Keycloak 인스턴스를 지우고 Keycloak 패키지를 내리고 PostgreSQL `main`을 지워야 한다. 운영 이행 순서가 길어진다(아래). **여러 테넌트가 인스턴스를 가진 채로는 엔진 패키지를 갱신할 수 없다는 뜻이므로, 실제 운영 전에 "인스턴스를 둔 채 갱신"을 따로 설계해야 한다**(미룬 것에 더함) |
| F9 | 스토어 목록은 연결된 스토어의 패키지를 **종류(이름 앞부분)로만** 층에 묶었다. Keycloak은 종류가 `provider`라서 `plane: assembly`여도 Fabric 묶음에 나온다 | `osr_store.rs` `store_offers`(`group_of(class, None)`) | 판독기가 검증한 제품 part의 plane을 `detail.plane`에 기록하고, 목록은 그 plane으로 묶는다. 기록이 없는 예전 행은 종류로 묶는다(PR 369) |
| F10 | 등록된 스토어의 정의 패키지에 **설치 단추**가 나온다. 정의는 설치하는 것이 아니다 | `osr_store.rs` `qualify_offers` | 정의는 상태 `definition`("어셈블리에서 고름"), 사유 `definition_not_installed`로 보이고 설치 단추가 없다(PR 369) |
| F11 | 기본 스토어의 발행 관문은 이미지 SBOM 참조가 없는 패키지를 거절한다(정적 화면 패키지만 예외). 정의 패키지를 실을 수 없다 | `scripts/osr/store-quality.mjs` | 정의 전용 판정을 더했다. 종류 `assembly`, 정의 part 하나, JSON layer만, 실행 · 이미지 없음. SPDX가 서명된 layer와 하나씩 같아야 한다(PR 369) |
| F12 | 정의의 `connections` · `access`는 계획의 Claim과 정확히 같아야 한다 | `osr_assembly.rs` `check_component` | 신원 정의에는 넣지 않았다. 동시 접속 수는 계획 때 운영자가 고른다 |
| F13 | 스토어 신뢰 변경 문서의 범위(레이어 목록)에 `assembly`가 없다. 서명 원장은 패키지의 레이어가 범위에 있어야 받으므로, 어셈블리 층 패키지를 가진 스토어를 등록할 수 없다. **운영 T7이 같은 곳에서 막혔을 결함** | `store-trust-change` 스키마(U6에서 `StoreChangeInvalid`) | 스키마에 `assembly` 추가, 벡터 ST22 · ST23(PR 375) |
| F14 | 어셈블리 만들기 화면이 스토어 패키지의 생성 양식을 읽지 못한다. 양식은 서비스 화면 읽기(`…/a2ui/<화면>`)의 `hostAction`에 실려 오는데 화면은 `…/navigation/<번들>`을 읽었다 | `assembly-create.component.ts`(U6 브라우저) | 패키지 화면과 같은 읽기를 쓴다(PR 376) |
| F15 | 이미 있는 어셈블리와 같은 이름을 `previousPlan` 없이 다시 시작하는 계획이 승인 · 실행된다(같은 이름의 어셈블리 둘). 화면은 이런 요청을 보내지 않고, 화면으로 동시에 시작하면 인스턴스 이름이 같아 둘째가 거절된다 | `osr_assembly.rs`(새 UID를 그냥 만든다) | **고치지 않음.** Core 원장에 "테넌트 · 이름마다 살아 있는 어셈블리 하나" 규칙이 필요하다(이행 하나) |
| F16 | 어셈블리 경로가 켜져도 어셈블리 층 패키지를 서비스 화면에서 직접 만들 수 있다(§4.5의 "서비스 화면 안내"와 E5가 구현에서 빠짐) | 패키지 화면 · `plans/<op>/confirm` | 읽기에 `hostAction.via`, 화면은 안내, 직접 승인은 `osr_assembly_parent_required`(PR 376) |
| F17 | 디렉터리 인스턴스 생성이 타이밍에 따라 결과 미확인으로 끝난다. 실행부가 준비 직후 Service로 한 번만 접속해 인증서를 읽는다 | `osr_executor.rs`의 첫 인증서 관측 | 접속 거절만 최대 60초 다시 시도(PR 378) |
| F18 | 레이어 홈의 인스턴스 · 앱 연결 수와 미확인 인스턴스 주의가 스토어 패키지에서 읽히지 않는다(설치 사실을 `publisher/name`으로 찾음) | `osr_layers.rs` | 그 항목이 가리키는 설치본으로 찾는다(PR 379) |
| F19 | F2 · F5를 미뤄 둔 상태에서 두 번째 테넌트의 신원 어셈블리를 막는 장치가 없다. 만들면 첫 테넌트의 주소를 가진 Keycloak이 뜬다 | Keycloak `store.json`의 고정 `KC_HOSTNAME` | **고치지 않음.** F5 전까지는 "패키지의 고정 주소가 테넌트의 선언 주소와 다르면 거절"이 필요하다. 두 번째 테넌트를 선언하기 전에 푼다 |
| F20 | 스토어 루트 문서를 다시 발급하면 그 전에 설치한 판의 재검증이 `StoreRootWindow`로 거절된다(관측 · 복구 · 삭제 · 갱신 불가). 설치 때 읽은 목록은 읽은 시각으로 판정하는데 지금의 루트 문서까지 그 시각으로 판정했다. 운영에서는 2026-11-29 신뢰 변경 뒤로 Valkey가 해당(서비스 화면 "서비스 실행부 연결 안 됨"). 어셈블리 작업과 무관하게 A-29 운영 확인에서 찾음 | `osr_store_neutral.rs` `snapshot_versions`, `osr_store_product.rs` `verify_release` | 설치본 판정에서 루트 문서의 기간만 지금 시각으로 본다(PR 380). 운영 근거 재현 · 격리 Console 경로 · A-30 뒤 운영 화면으로 확인. 걸리는 조건은 "재발급 전에 설치했고 그 뒤 목록이 다음 순번으로 넘어간 설치본"이다(목록이 그대로면 다시 읽으면서 풀린다). 재발급 뒤의 조작(삭제 · 갱신 · 복구)은 아직 돌리지 않았다. 루트 **교체**(`rootVersion`)는 별개로 남는다 |
| F21 | 제품 권한의 의존성 고정이 패키지당 번들 하나다. 신뢰 변경이 공급자(PostgreSQL)의 고정을 새 번들로 옮기면 설치된 소비자(Keycloak)의 재검증이 `osr_qualified_dependency_changed`가 되고, 공급자를 갱신해도 설치 때 고정한 번들 · fence와 달라 거절된다. T7을 서명하기 전 미리보기에서 찾음 | `osr_qualified_approval.rs` `verified_offer` · `installed_pinned`, `osr_store_product.rs` | 소유자 결정: 코드 먼저. PR 382 — 고정을 여럿(설치된 것 + 게시된 것), 설치본 비교는 같은 설치본의 공급자 갱신을 받아들임. 격리 Console 경로와 운영 근거로 확인, A-31 반영. **남은 것:** 공급자 갱신 뒤 소비자 인스턴스가 "상류 사용 불가"로 표시되는 것(Services `osr.package_consumer_health`), 공급자 갱신 뒤 소비자의 새 연결. 연결된 소비자 인스턴스를 지우는 화면 경로(E7)는 PR 384 · 385 · A-32로 해소 |

**정의 `triangles/assembly.identity`(PR 369에서 확정한 모양).** §4.4의 초안과 다른 점은 셋이다.
- 구성요소가 둘이다: `database`(전용 PostgreSQL)와 `keycloak`. 규제 테넌트는 플랫폼 공용 DB를 쓸 수 없으므로 DB 자리는 `assembly`(권고) · `tenant`만 허용하고 `shared`는 없다.
- 노출 호스트는 예약어 `identity.tenant`다(F4). 경로는 `/realms/` · `/resources/`이고 관리 콘솔 경로는 열지 않는다.
- 패키지 범위는 모두 `^1.0.0`(호환 판)이다.

**세부 순서**

| 단위 | 내용 | 운영 반영 |
|---|---|---|
| U4a | 호스트: `plane: assembly`, 레이어 섹션 "어셈블리"(Services 이행으로 레이어 집합 확장), D-124 게시 판정(필수 `consumes` ⇔ `assembly`), 정의의 예약 호스트 `*.tenant` 해석 | Backbone 이미지 + Services 이행(A-28) |
| U4b | 패키지: PostgreSQL 새 프로필(인스턴스 한도 ↑) · 새 판, Keycloak 새 판(`plane: assembly`, 공개 주소 `my.dev…`), 정의 패키지 `triangles/assembly.identity`, Valkey · RustFS 프로필 `-1-0-1`(점검표 1-③) | 없음(원천 저장소) |
| U4c | 스토어 순번 9 게시(운영 Core 판정기로 후보 확인 뒤 승격), 신뢰 변경 T7(새 프로필 지문, 이전 바인딩 보존) | 소유자 서명 적재 |

**첫 테넌트의 신원 구성(규제 프로파일)**

```
 Fabric      Samba AD   opensphere-dev-ad            (Fabric 화면, 테넌트 범위)
 어셈블리 ①  PostgreSQL opensphere-dev-identity-pg   (어셈블리 계획 1, genesis, MFA)
 어셈블리 ②  Keycloak   opensphere-dev-identity      (어셈블리 계획 2: 발급 둘 + 생성, MFA)
 노출        my.dev.opensphere.co.kr → Keycloak      (expose 계획, MFA)
```

**운영 이행 순서(F1 · F8 반영, §4.6의 표를 대신한다).** 모두 격리 Console 경로(U6)에서 먼저 통과시킨다.

| # | 단계 | 승인 | 채우는 점검표 칸 |
|---|---|---|---|
| 1 | Keycloak `company` 지우기(연결 둘 회수 포함) | MFA | 1-5 Keycloak · 1-7 PostgreSQL · Samba AD |
| 2 | Keycloak 패키지 내리기 | MFA | 1-3 Keycloak |
| 3 | PostgreSQL `main` 지우기 | MFA | 1-5 PostgreSQL |
| 4 | PostgreSQL 패키지 갱신(인스턴스 한도를 올린 새 판) | MFA | 1-2 PostgreSQL |
| 5 | Samba AD `opensphere-dev-ad` 만들기, 그 뒤 `main` 지우기 | MFA 둘 | 1-4 · 1-5 Samba AD, 3-3 |
| 6 | Keycloak 새 판 설치(어셈블리 층) | MFA | 1-1 Keycloak, 3-5 |
| 7 | 어셈블리 계획 ①: 전용 PostgreSQL `opensphere-dev-identity-pg` | MFA | 3-6 |
| 8 | 어셈블리 계획 ②: Keycloak `opensphere-dev-identity`(연결 둘 + 생성) | MFA | 3-6 · 3-2 |
| 9 | 발급자 노출 `my.dev.opensphere.co.kr` | MFA | 노출 |

**미룬 것에 더함:**
- 두 번째 테넌트 전에 필요: F5의 인스턴스별 테넌트 값(Keycloak 공개 주소, Samba realm), 그에 따른 렌더러 판과 운영 승인.
- 실제 운영 전에 필요: F8의 "인스턴스를 둔 채 패키지 갱신".

## 8. 소유자가 정할 것 — 정해짐(D-126, 2026-11-29 "권고대로 구현")

1. **첫 테넌트의 이름 · 슬러그.** 예: 이름 "OpenSphere 개발", 슬러그 `opensphere-dev`. 주소는 §4.6대로 둔다.
2. **Samba AD `main`: 배정(권고) 또는 다시 만들기.** → D-127로 다시 만들기(`opensphere-dev-ad`). 다시 만들면 점검표 1-5(Samba)도 채워진다. 대신 결과 미확인 생성을 다시 겪을 수 있다.
3. **레일 순서:** HISS · Fabric · 어셈블리 · 테넌트 · Governance · Workspace(권고, 수직 흐름 순서).

## 9. 이 설계가 하지 않는 것

- 공급 한도의 집행(기록만 한다), 두 번째 운영 테넌트(경계 시험은 격리에서만), 셀프 가입(TQ-4).
- 여러 테넌트가 나눠 쓰는 어셈블리(TQ-2), 테넌트 사이 협업(TQ-3).
- tenant-core 작업자를 테넌트마다 자동으로 띄우는 것. 지금은 스크립트(`scripts/osr/tenant-core-manifests.mjs`)다. S3c1 단계 설계에서 다룬다.
- Governance 배분과 Workspace.
