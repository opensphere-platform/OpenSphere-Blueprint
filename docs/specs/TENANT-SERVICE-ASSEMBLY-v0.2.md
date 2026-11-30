# 테넌트 · 서비스 어셈블리 설계 v0.2 (D-131)

작성: 2026-11-30 · Claude. 결정: D-131(소유자와 합의, 2026-11-30). **이 문서가 [테넌트 원장 · 테넌트 범위 · 신원 어셈블리 설계 v0.1](TENANT-LEDGER-IDENTITY-ASSEMBLY-v0.1.md)의 층 규칙(§1 · D-124 (2)(3)), 메뉴(§4.5), 등록 · 인도(§4.8)를 대체한다.** v0.1의 테넌트 원장 · 테넌트 범위(이름 규칙) · 어셈블리 계획 엔진 · 운영 이행 기록(§4.1 ~ §4.4, §4.6 ~ §4.7, §7.1)은 그대로 유효하다.

## 1. 바뀐 생각

소유자(2026-11-30): "그 의존 관계라는 것도 구성하기 나름이고 … 어셈블리란 서비스를 어떻게 단위 구성할 것인가를 조합하는 과정이어야 한다", "개별 제품은 모두 Fabric으로 처리하고 어셈블리는 '서비스 어셈블리'로 정의해서 테넌트에서 어떤 서비스를 Fabric 요소로 어떻게 구성할지를 정의하는 과정", "'외부 AD 신원 어셈블리', 'Samba AD 신원 어셈블리' 이런 식으로 구성해서 구성과 작동에 대한 안내와 실효성을 담보", "외부 공급자도 외부 공급을 처리하는 간단한 모듈은 만들어서 사용", "모든 어셈블리 서비스가 테넌트 아래 존재 … 테넌트가 순서상 먼저", "테넌트가 생성된 이후에는 … 테넌트 admin이 관리의 주체". 그리고 "기존 작업에 연연하지 말고 … 과감하게 기존 계획서를 변경".

D-124는 "필수 연결이 있으면 어셈블리"라는 제품의 성질로 층을 갈랐다. 그런데 의존은 구성의 선택이다. Keycloak은 PostgreSQL · Samba AD 없이도 뜨고, 같은 Keycloak이 어떤 구성에서는 Samba AD를, 다른 구성에서는 외부 AD를 쓴다. 그래서 같은 제품이 판에 따라 층을 오갔다(U8의 Keycloak "Fabric → 어셈블리").

## 2. 정의

| 말 | 뜻 |
|---|---|
| **Fabric 제품** | 설치할 수 있는 모든 개별 제품이다. PostgreSQL · Samba AD · Keycloak · OpenSearch · RustFS · Valkey · Stalwart · `tenant-portal` · 공지 게시판 엔진 · 외부 공급 연결기가 여기에 든다. 공급 연결(`consumes`)을 받든 받지 않든 Fabric이다 |
| **외부 공급 연결기** | 외부 시스템(고객 AD, 외부 PostgreSQL 등)을 대표하는 얇은 Fabric 제품이다. 같은 종류의 연결(예: `directory-bind`)을 발급하고, 자기 상태를 "외부에 닿는가 · 바인드되는가"로 보고한다. 외부에 쓰지 않는다 |
| **서비스 어셈블리 정의(패턴)** | 테넌트에 서비스 하나를 어떤 Fabric 제품들로 어떻게 짤지 정한 서명된 정의다. 구성요소 · 공급 자리 · 노출 · 적합성 시험 · 구성 안내(`composition.md`) · 인계를 담는다. 이름은 패턴을 말한다: "Samba AD 신원 어셈블리", "외부 AD 신원 어셈블리", "테넌트 포털 어셈블리", "공지 게시판 어셈블리" |
| **서비스 어셈블리(인스턴스)** | 정의 하나를 테넌트 하나에 적용한 것이다. **언제나 테넌트 아래에 있다.** 이름은 `<슬러그>-<역할>`(D-127) |
| **테넌트** | 조직 하나(D-125)다. **서비스 어셈블리보다 먼저 있다**: 선언 → Genesis(플랫폼이 짓는다) → 인도 → Active(테넌트 관리자가 관리한다) |
| **시스템 테넌트** | 어느 조직에도 속하지 않지만 여러 제품을 조합한 공용 서비스가 필요할 때 쓰는 테넌트(예: 슬러그 `platform`)다. 단일 제품의 공용 인스턴스(PostgreSQL `main`)는 테넌트 없는 플랫폼 범위 Fabric 인스턴스로 남는다. 이 문서의 구현 범위 밖이고 필요해지면 연다 |

## 3. 규칙

1. **층(스토어 분류):** 제품 패키지는 모두 Fabric 평면(`fabric-*`)이다. `assembly` 평면은 서비스 어셈블리 정의 패키지(클래스 `assembly`)만 쓴다. HISS는 스토어 밖(D-130)이다. D-124 (2)의 "필수 연결이 있으면 어셈블리"는 폐기한다.
2. **인스턴스를 만드는 길:**
   - 필수 공급을 받지 않는 제품은 Fabric 화면에서 만든다(지금 그대로). 플랫폼 범위 또는 테넌트 범위(이름 규칙)다.
   - 필수 공급을 받는 제품의 인스턴스는 서비스 어셈블리 계획으로만 만든다. Fabric 화면은 그 제품의 설치 · 갱신 · 상태 · 지우기를 맡고, 만들기는 "테넌트의 서비스 어셈블리에서 만듭니다"로 안내한다. (D-124 시대 F16의 "어셈블리 층 패키지는 어셈블리 계획으로만"을 이 기준으로 바꾼다.)
3. **순서:** HISS → Fabric(제품 공급) → **테넌트**(선언) → **서비스 어셈블리**(테넌트의 서비스 구성) → Governance → Workspace. D-125 (2)의 "어셈블리 → 테넌트 구성"을 바꾼다.
4. **관리 주체:**
   - 인도 전(선언 · Genesis): 플랫폼 관리자가 플랫폼 Console에서 MFA로 서비스 어셈블리를 짓는다.
   - 인도 뒤(Active): 테넌트 관리자가 테넌트 콘솔(테넌트 포털)에서 테넌트 발급자 계정과 MFA로 서비스 어셈블리를 만들고 · 바꾸고 · 해체한다. 플랫폼 Console의 그 테넌트 영역은 상태 · 주소 · 발급자 · 계획 기록 보기만 한다.
   - 플랫폼에 남는 것: 테넌트 선언 · Genesis, 공급 한도 지정, 플랫폼 운영(HISS · Backbone · 스토어), 비상 정지 · 해체(감사 기록과 테넌트 통지). 플랫폼은 테넌트 데이터를 읽지 않는다.
   - X9 규칙(플랫폼 MFA로 업무 계획 승인 불가, 테넌트가 Genesis · Fabric · 스토어 계획 승인 불가)은 그대로 이 경계를 집행한다.
5. **패턴이 실효성을 담보한다:** 정의마다 적합성 시험과 구성 안내를 싣는다. 테넌트는 정의된 패턴만 고른다. 자유 조합은 나중에 "검증되지 않은 사용자 정의"로 따로 연다.
6. **그대로인 것:** 테넌트 원장과 선언(D-126, Core 059 ~ 062), 이름 규칙(D-127), 연결 범위 규칙(Core 060), 어셈블리 계획 엔진(MFA 한 번, 자식 계획 묶음), 스토어 한 목록(D-129), HISS(D-130).

## 4. 화면

| 곳 | 지금 | 바뀐 뒤 |
|---|---|---|
| 레일 | HISS · Fabric · 어셈블리 · 테넌트 | **HISS · Fabric · 테넌트.** 어셈블리 섹션을 뺀다 |
| Fabric | 어셈블리 층 Keycloak은 여기 없음 | Keycloak · 포털 등 모든 제품. 필수 공급 제품의 서비스 화면은 "테넌트의 서비스 어셈블리에서 만듭니다"와 그 인스턴스들이 속한 테넌트 열 |
| 스토어 | 레이어 열: Fabric · 어셈블리 … | 레이어 열 이름 "서비스 어셈블리"는 정의만. 제품은 모두 Fabric |
| 테넌트 › 개요 | B-3 요약 | Genesis 진행(신원 → 주소 → 등록 → 인도), 관리 주체 표시(플랫폼 / 테넌트 관리자) |
| 테넌트 › 서비스 어셈블리 탭(지금 "어셈블리") | 만들기 서랍 | 인도 전에만 "서비스 어셈블리 만들기"(패턴 고르기 → 다음 구성요소 → 검토 → MFA). 인도 뒤에는 보기만 |
| 테넌트 콘솔(테넌트 포털, 인도 뒤) | 없음 | 테넌트 관리자의 서비스 어셈블리 화면(같은 서랍을 테넌트 범위 계획기 위에) |

## 5. 등록 · 인도(S3c1 · S3c2) — 다시 짠 흐름

포털은 신원 어셈블리의 구성요소가 아니라 **"테넌트 포털 어셈블리"**(정의 `assembly.tenant-portal`)다. 신원 패턴(Samba AD · 외부 AD)이 바뀌어도 포털 어셈블리는 같다. 2026-11-30의 결정 "설계대로 포털과 묶음"은 그대로 지킨다: 발급자 등록과 포털을 한 계획에 묶는다. 바뀌는 것은 그 계획이 속한 어셈블리다.

1. **신원 어셈블리(끝남, 운영):** `opensphere-dev-identity` — Samba AD 신원 어셈블리. database · keycloak 만들기, keycloak 주소 열기(A-33).
2. **관측:** tenant-core 작업자가 공개 HTTPS로 회사 realm(`https://my.dev.opensphere.co.kr/realms/company`)의 JWKS를 읽는다. 출처는 신원 어셈블리의 keycloak apply 계획이다(Core 065).
3. **S3c1 = 테넌트 포털 어셈블리의 첫 계획:** `opensphere-dev-portal`. 구성요소 `company`(Company Console)와 `workspace`(Workspace)를 만들고, `tenantAuthority: issuer`(관측 · 초기 소유자 · 범위)로 플랫폼 관리자 MFA 한 번에 승인한다.
   - 공급: Keycloak `oidc-client` 두 개(자리 `tenant` = 같은 테넌트의 신원 Keycloak, 모드별 `portalScope`), Company의 PostgreSQL `database`(규제 프로파일이면 전용 자리).
   - 자식이 끝나면 등록 세대 1이 된다.
4. **S3c2 = 포털 어셈블리의 주소 열기:** `admin.tenant` · `workspace.tenant`. `tenantAuthority: handover`(인도 코드 digest). 실명 첫 관리자가 MFA로 다시 로그인해 인도하면 테넌트가 Active가 되고, 관리 주체가 테넌트 관리자로 넘어간다.
5. **S4 회사 로그인 → S5 공지 게시판 어셈블리:** 게시판은 테넌트 관리자가 승인하는 첫 서비스 어셈블리다. PoC는 지금의 X9 방식으로 한다: 플랫폼이 범위 안 초안을 봉인하고 테넌트 관리자가 제안 · MFA 승인. 테넌트가 스스로 패턴을 고르는 계획기는 그다음이다.

## 6. 구현 단위와 순서

### 6.1 지금 할 것 (D-131 기준선 + S3c)

| ID | 누가 | 무엇 | 코드 · 근거 | 합격 |
|---|---|---|---|---|
| V1 | Claude | Core 층 규칙: 제품은 Fabric 평면이면 필수 공급이 있어도 받는다. `assembly` 평면은 클래스 `assembly` 정의만. 설치된 판은 설치 때의 층으로 계속 관측된다 | `osr_qualified_approval.rs` `layer_rule`(D-124 구현), 시험 | 단위 시험 · 격리에서 Keycloak 새 판(Fabric) 설치 · 갱신 |
| V2 | Claude | 인스턴스 만드는 길: `via`를 "필수 공급이 있으면 assembly"로. 필수 공급 제품의 Fabric 직접 만들기는 거절(이유 이름) | `osr_extension.rs` `via`, 서비스 계획 접수 | 격리: Fabric 화면 안내 · 직접 계획 거절 · 서비스 어셈블리로 생성 |
| V3 | Claude | 화면: 레일 HISS · Fabric · 테넌트, 스토어 레이어 "서비스 어셈블리", 테넌트 탭 "서비스 어셈블리"(인도 전만 만들기), 개요의 Genesis 진행 | 호스트 계약 `serviceSections` · 섹션 문구, Console 레일 · 테넌트 화면 | 실제 브라우저 1440 · 390, 넘침 · 콘솔 오류 없음 |
| V4 | Claude | Core 등록 의도: 발급자 등록이 앞 계획 없이 다른 어셈블리(포털)의 첫 계획에 붙을 수 있게 한다. 관측 출처(신원 apply 계획)는 의도에 따로 적는다(`sourcePlan`). `x9.attach` · `x9.platform_basis`의 "출처 = previousPlan"을 "출처 = 의도의 sourcePlan"으로 | `osr_assembly.rs` `TenantIntent::Issuer`, Core 066 | 일회용 DB 시험: 같은 테넌트 신원 출처만, 10분 안 관측만, 세대 1 |
| H1 | Claude | Core 065(끝남, 브랜치 `osr/s3c-host`) | `x9.observe` | 끝남 |
| H2 | Claude | tenant-core 작업자: 관측만 하는 첫 배치, 인도 TLS는 S3c2 때 갱신 | `scripts/osr/tenant-core-manifests.mjs` | 격리 · 운영 반영 |
| H3 | Claude | Console 발급자 등록: 신원 탭에서 관측(Core가 작업자를 중계) → 포털 어셈블리 검토(발급자 · JWKS 지문 · 범위 · 초기 소유자 · 구성요소 둘) → MFA | Console · Core 중계 경로 | 격리 E2E |
| H4 | Claude | 첫 회사 관리자 계정(소유자가 계정 정보를 준 뒤): Samba AD 사용자와 `tenant-admin` · `governance-owner` 그룹 | Samba 패키지 · 경로는 계정 정보를 받고 정한다 | 회사 realm 로그인 |
| H5 | Claude | S3c2 인도 · 인도 코드 전달, 격리 E2E(S3c1 → S3c2 → S4) | 테넌트 포털 · X9 | 격리 → 운영 |
| P1 | Codex | `triangles/product.tenant-portal` Fabric 제품 패키지(평면 `fabric-shared`), 두 모드 | `OpenSphere-Tenant-Portal` | 격리에서 포털 어셈블리로 두 인스턴스 Ready |
| P2 | Codex | Keycloak 새 판: **평면 `fabric-shared`**, 포털을 승인된 소비 앱으로(모드별 client), **공개 주소(`KC_HOSTNAME`)를 패키지 고정값이 아니라 인스턴스의 값(테넌트 신원 주소)으로**(F19 · F5) | `modules/provider.keycloak` | 기존 운영 판에서 갱신, 두 테넌트 Keycloak의 주소가 서로 다름 |
| P3 | Codex | `assembly.identity` 새 판: 표시 이름 "Samba AD 신원 어셈블리", 안내 · 적합성 보강. 구성요소는 그대로(포털을 넣지 않는다) | `modules/assembly.identity` | 정의 검사 |
| P4 | Codex | 새 정의 `assembly.tenant-portal`: 구성요소 `company` · `workspace`, Keycloak 자리 `tenant`, Company의 database 자리(규제는 전용), 노출 `admin.tenant` · `workspace.tenant` | 새 모듈 | 격리에서 S3c1 계획으로 생성 |
| S10 | Claude | 기본 스토어 순번 10 게시(P1 ~ P4), 운영 판정기 확인 | 스토어 | 운영 판정기 통과 |
| A-34 | Claude · 소유자 | 운영 반영: V1 ~ V4 · H1 · Core 065 · 066, 화면, tenant-core 작업자 → 소유자 채택 → 운영 Keycloak을 새 판으로 갱신(층이 Fabric으로 돌아온다, 격리에서 먼저) → S3c1 · S3c2(소유자 MFA) | | 운영 Console에서 회사 로그인 |

순서: V1 · V2 · V4 · H2(Claude)와 P1 ~ P4(Codex)를 함께 진행한다 → V3 · H3 → S10 → 격리 E2E(층 이동 · 포털 어셈블리 · 등록 · 인도 · 로그인) → A-34.

### 6.2 그다음 (인도 뒤의 테넌트 관리)

| ID | 무엇 |
|---|---|
| T1 | 테넌트 범위 계획기: 테넌트 관리자가 테넌트 콘솔에서 패턴을 골라 초안을 만든다(등록 범위 안의 정의 · 설치 · 호스트만). 지금은 플랫폼이 봉인한 초안을 제안 · 승인만 한다 |
| T2 | 공급 한도 강제: 선언의 `limits`(지금은 기록만)를 계획 접수에서 집행한다 |
| T3 | 플랫폼 비상 권한 규칙: 정지 · 해체에 사유 · 감사 · 테넌트 통지 |
| T4 | 외부 공급 연결기: `provider.external-ad`(외부 AD → `directory-bind`, 읽기 전용 서비스 계정, 자격은 연결 관리 D-114처럼 관리자 + 본인 MFA) → "외부 AD 신원 어셈블리" 정의 |
| T5 | 시스템 테넌트(필요해질 때) |

## 7. 버리거나 바꾸는 진행 중 작업

- Codex #365의 P3(신원 정의에 포털 구성요소 넣기)는 버린다. P1 · P2는 위 표의 내용(평면 · 주소 포함)으로 바꾸고, P3 · P4를 새로 준다.
- v0.1 §4.8의 "S3c1 = 신원 어셈블리의 다음 계획"은 버린다(V4로 대체).
- D-124 시대의 Console 문구("이 서비스는 다른 서비스의 연결을 받아야 하므로 테넌트의 어셈블리 계획으로 만듭니다"), 레일의 어셈블리 섹션, 어셈블리 섹션 홈(F18 인벤토리)은 V2 · V3에서 고친다.
- 운영 Keycloak `opensphere-dev-identity`는 지우지 않는다. 새 판 갱신으로 층만 Fabric으로 돌아오고, 인스턴스는 신원 어셈블리 소유로 남는다.

## 8. 진행 기록

- **2026-11-30 밤:** 소유자 "Codex는 일을 할 수 없다. 모든 작업은 네가 직접 처리 한다. 하위 작업으로 sonnet 5.5를 호출". P1 ~ P4도 Claude가 맡는다.
- **V1 · V2 · V4 · H1 구현(Backbone 브랜치 `osr/s3c-host`, PR 전):**
  - `954878d5` Core 065.
  - `d8c41484` 층 규칙: 제품의 `assembly` 평면은 `osr_assembly_layer_misplaced`로 거절하고, `osr_assembly_layer_required`는 없앴다.
  - `d8c41484` 생성 경로: 공급 링크(`consumeSlots`)를 걸고 만드는 인스턴스는 서비스 어셈블리 계획으로만 만든다.
  - `121ce1d2` Core 066: 발급자 의도의 `sourcePlan`, 등록은 포털 어셈블리의 첫 계획.
  - 시험: 서버 전체 · clippy · Console 탐색 시험, 일회용 Core DB(운영 스키마 + 063 ~ 066)의 원장 시험 셋(`tenant-observe-genesis` · `tenant-issuer-source` · `tenant-scope`). 065 없이 돌리면 "genesis apply source refused"로 실패한다.
- **조사(Sonnet 하위 작업) 결과로 더한 선행 조건:**
  - `tenant-portal`은 `web-app/1` 원형이다. 운영 렌더러 목록(`productionExecutionRenderers`)에 `web-app-renderer/1`이 없어서 운영에 쓰려면 소유자 승인이 필요하다(D-121과 같은 종류). 이미지는 `scripts/step3/publication-contract.mjs` 발행 목록에 넣어야 한다.
  - Keycloak 공개 주소(F19)는 서명된 실행 문서 안의 값이라 인스턴스마다 바꿀 수 없다. 원형에 호스트 소유 참조 `tenant.address.identity`를 더하고, 렌더러가 승인된 계획의 테넌트 값으로 채우게 한다(v0.1 §7.2 F5와 같은 방향). 렌더러 판을 올리는 것과 운영 렌더러 승인이 함께 걸린다. 이미 운영 중인 `opensphere-dev-identity`의 후속 계획(연결 떼기 · 삭제)이 새 문서로 렌더링되는지 확인해야 한다.

## 9. D-132 — 스토어는 공급, 화면과 생애주기는 호스트 (2026-11-30)

소유자: "모듈 추가와 메뉴 확장 방식 자체를 쓰지마! 이런 어중간한 구현 하지 말고 정확하게 작동하는 방법으로 구성 해야 한다." → 권고안 "권고대로".

- 스토어는 서명된 제품 판(이미지 · 실행 문서 · 프로필 · 매뉴얼)만 공급한다. 패키지는 메뉴 · A2UI 화면 · 실행 양식을 내지 않는다.
- Fabric 메뉴는 설치된 제품 목록(데이터)이다. 모든 제품은 같은 호스트 화면으로 보인다.
  - 제품 화면: 인스턴스(테넌트 열) · 연결 · 생애주기 동작(제품 설치 · 갱신 · 내리기, 인스턴스 만들기 · 지우기, 연결 발급 · 회수, 복구)
  - 인스턴스 세부 화면 기준(13 탭)
  - 공급을 받는 제품의 "만들기"는 제품 화면에 두지 않는다(테넌트의 서비스 어셈블리에서 만든다). 제품 화면은 그 인스턴스들과 소속 테넌트를 보인다.
- 원형은 호스트의 닫힌 집합이다. 새 원형은 Backbone 판과 함께 온다.
- 게시 관문: 원형의 생애주기 전 행을 격리 Console 경로로 통과한 제품만 기본 스토어에 오른다. 빈칸이 있는 제품은 새 설치를 막는다.
- 이번 목표의 순서: PostgreSQL · Samba AD · Keycloak · tenant-portal 행을 먼저 채운다. OpenSearch · RustFS · Valkey는 그 뒤.

### 9.1 지금 구조(조사, 2026-11-30)

- 설치된 제품 6개(PostgreSQL · Samba AD · Keycloak · OpenSearch · RustFS · Valkey)는 모두 `extension.json`으로 메뉴 하나와 A2UI 화면 둘(개요 · 세부 13탭)을 낸다. 지금 운영 경로는 모든 제품이 패키지 A2UI다(`app.routes.ts`의 `a2uiIn`이 먼저 잡는다).
- 데이터와 동작은 이미 호스트가 만든다(`osr_extension.rs` `project` · `instance_values`, `fabric-instance-actions.component.ts`). 패키지가 정하는 것은 배치 · 문구 · 정적 안내뿐이다. 문제는 그 정적 안내다. 예: Samba 디렉터리 탭의 "읽지 못했습니다"는 패키지 문구이고, 호스트에는 OU 조회 원천이 없다.
- 호스트 고유 화면도 있다: 13탭 기준 `fabric-instance.ts`(PostgreSQL 변환 `postgresModel`), `fabric-storage-instance`(OpenSearch · RustFS), 목록 화면 `fabric-postgres-page` · `fabric-samba-page` · `fabric-keycloak-page`. 다만 지금은 확장 없는 옛 설치본에만 쓰인다.
- 스토어 관문 `require_standard_module`(`osr_store_product.rs`)이 제품에 13탭 확장을 **필수**로 요구한다(`StoreProductFabricScreensRequired`). 그래서 이것을 먼저 바꾸지 않으면 확장 없는 새 판을 게시할 수 없다.
- 이미 서명된 번들의 `extension` 파트는 바꿀 수 없다. 그래서 "있어도 무시"로 둔다.
- A2UI 렌더러는 스토어 목록 · 상세 · 어셈블리 화면이 함께 쓰므로 남긴다.

### 9.2 구현 단위

| ID | 무엇 | 합격 |
|---|---|---|
| D1 | **호스트 제품 메뉴:** 설치된 제품(설치본 · listing · descriptor)이 곧 Fabric 메뉴 항목이다. 주소는 `#/fabric/<제품>`. 패키지 `extension`의 메뉴는 읽지 않는다(서명 파트는 무시). Keycloak도 Fabric에 온다 | `navigation_view` 시험, 격리 Console |
| D2 | **호스트 제품 화면(원형 공통):** 머리(제품 · 설치 판 · 새 판 · 갱신 · 내리기), 인스턴스 표(이름 · 테넌트 · 소유 · 상태 · 크기 · 만든 때 · 동작: 지우기 · 복구), 연결 표(발급한 연결 · 소비자 인스턴스 · 테넌트 · 종류 · 상태 · 회수). "인스턴스 만들기"는 필수 공급이 없는 제품에만 있다. 공급을 받는 제품은 "테넌트의 서비스 어셈블리에서 만듭니다"와 테넌트 링크를 보인다 | 실제 브라우저 1440 · 390 |
| D3 | **테넌트 열:** 서버가 인스턴스 이름(`x9.name_tenant`)과 어셈블리 소유로 테넌트를 붙인다. 소유는 "관리자 · 어셈블리 `<이름>` · 플랫폼"으로 바로 쓴다(U8-2 해소) | 단위 시험 |
| D4 | **세부 13탭 원형별 변환기:** operator-cr(PostgreSQL, 있음) · 상태형 엔진(PVC) · 저장소 없음(Keycloak) · 사용자 namespace 디렉터리(Samba) · 웹 앱(포털). 데이터 원천이 없는 탭은 정적 문구가 아니라 "이 원형에는 없음"으로 보인다 | 원형마다 격리 Console |
| D5 | **빈 원천:** 공급자 쪽 연결된 소비자(인스턴스 · 테넌트), Samba 디렉터리 읽기(OU · 사용자 · 그룹, 읽기 전용), 제품 화면의 내리기(인스턴스가 있으면 이유와 함께 거절). 지운 인스턴스의 회수된 옛 연결은 기본 목록에서 숨긴다 | 각각 단위 · 격리 |
| D6 | **경로 전환:** 호스트 화면이 먼저 잡는다. 패키지 A2UI 경로(`a2uiIn`)는 끈다 | 운영 전 격리에서 모든 제품 |
| D7 | **스토어 관문 바꾸기:** `StoreProductFabricScreensRequired`와 `extension` 필수 조건을 없애고 벡터 · 도구(`tools/store-product.mjs`)를 고친다. 새 판은 `extension` 없이 게시한다. 이벤트 링크는 호스트 탭 집합에 묶는다 | 판정기 시험 |
| D8 | **지우기:** D6 · D7이 운영에서 확인된 뒤 패키지 화면 코드(`render_service` · `render_detail` · `module_data` · `a2ui_screen` 등, Console `a2ui-package-page` 등)와 시험을 지운다 | — |
| D9 | `ui` 클래스(정적 화면 번들, `ui.dummy-screens`)도 D-132에 따라 스토어에서 내린다. 설치된 것은 메뉴에서 뺀다 | — |

**전체 순서(회사 로그인까지):** D1 · D2 · D3 · D6 → D7 → D4 · D5(PostgreSQL · Samba · Keycloak · 포털 먼저) → F19(테넌트 주소 참조) → P1 ~ P4(`extension` 없이) → V3 · H2 · H3 · H4 · H5 → 네 제품의 생애주기 행을 격리 Console 경로로 채움 → 순번 10 → A-34.

### 9.3 진행(2026-12-01 새벽)

- **PR 389(CI 중):**
  - D-131: Core 065 · 066, 층 규칙 V1, 생성 경로 V2.
  - D-132: 호스트 화면 D1 · D2, 스토어 관문 D7.
  - 레일 V3, 테넌트 열 D3, F19.
  - F19: 실행 문서가 `${tenant.address.identity|admin|workspace}`를 쓰고, Console 서버가 Core 선언에서 채워 계획에 넣는다. Core는 다른 테넌트를 실은 자식을 거절한다.
- **다음 브랜치 `osr/d131-console`:**
  - Keycloak 26.1201.0010.1: Fabric, `KC_HOSTNAME=https://${tenant.address.identity}`, 화면 없음.
  - 정의 "Samba AD 신원 어셈블리" 26.1201.0010.1.
  - `product.tenant-portal`(web-app, Fabric, 화면 없음) · `assembly.tenant-portal`(database → company → workspace, 노출 `admin.tenant` · `workspace.tenant`)은 Sonnet이 만들었다. 시험 키 분류 · 관문 시험 10건 통과.
- **포털 남은 일(정확히 돌게 하려면):**
  1. **포털 원천을 Backbone 저장소로 옮긴다.** 지금은 별도 저장소라 발행 흐름(`publication-contract.mjs`)으로 이미지를 낼 수 없다.
  2. **포털 코드를 바꾼다.** 모드에 따라 `PORTAL_ADMIN_ORIGIN` · `PORTAL_WORKSPACE_ORIGIN` 중 하나를 고른다. 테넌트 ID · 세대는 호스트 참조로 받는다(F19를 `${tenant.id}` · `${tenant.generation}`으로 넓힘. Console이 계획에 넣고, Core가 어셈블리의 테넌트 의도 세대와 대조). 대상 · 보증(acr)은 모드별 프리셋 값으로 둔다.
  3. **Keycloak 소비 앱 정책:** 포털 두 모드의 `oidc-client`(`portalScope` company · workspace)를 담은 새 프로필 판과 신뢰 변경(P2 둘째 부분).
  4. **운영 렌더러 승인:** `web-app-renderer/1`(D-121과 같은 소유자 승인). 승인 전에는 운영 관문이 `StoreProductProductionRendererDenied`로 거절한다.
  5. ~~등록과 순서: 발급자 등록은 포털 어셈블리의 첫 계획에 붙는다.~~ **고침(2026-12-01):** 아래 §9.4.

### 9.4 진행(2026-12-01 오전)

- **PR 390(`osr/d131-console`, CI 중):** 위 1 ~ 3을 했다.
  - 포털 원천: `products/tenant-portal`, 발행 독립 이미지 `tenant-portal`.
  - F19: `${tenant.id}` · `${tenant.generation}`를 더했다. 계획의 테넌트 id는 늘 Core 선언에서 채운다.
  - OIDC 콜백 틀: `https://${tenant.address.<역할>}/<경로>`. 소비자 테넌트로 풀고, 바인딩에는 풀린 주소가 남는다.
  - Keycloak 판에 포털 정책 둘(`portal-company` · `portal-workspace`, 대상 `opensphere-tenant`)을 넣었다.
- **격리 실행에서 찾은 결함 → 고침:**
  - D-132 호스트 틀이 공급받는 제품(Keycloak)의 `instance.create`를 지웠다. 그러자 서비스 어셈블리가 쓰는 생성 양식까지 사라져 계획 2(Keycloak)에서 멈췄다.
  - 화면 읽기는 이미 그 양식을 `via: assembly`로 보내고, 서비스 화면은 버튼만 숨긴다. 그래서 틀이 동작을 남기게 고쳤다.
- **등록 순서(결정):** tenant-core 작업자는 승인 토큰의 `azp`를 관측에 적힌 클라이언트와 대조한다. 그 클라이언트는 포털의 Company Console 클라이언트(`osr-c<청구>`)이고, 포털의 company 계획이 만든다. 그래서 관측은 company 계획 뒤에만 할 수 있다.
  - 순서: 포털 어셈블리 database → company(둘 다 Genesis) → 관측(출처 = 신원 어셈블리의 keycloak apply 계획) → **workspace 계획이 발급자 등록을 싣는다**(`tenantAuthority: issuer`, 앞 계획 = company 계획) → S3c2 인도(expose, 앞 계획 = 등록 계획).
  - Core 066을 운영 반영 전에 고쳤다. 등록 계획의 앞 계획은 있으면 같은 테넌트 · 같은 어셈블리의 Genesis 계획이어야 한다. 관측은 그대로 `sourcePlan`에 묶인다.
  - 시험: 다른 어셈블리 · 묶이지 않은 앞 계획은 거절, company 뒤 등록은 세대 1로 묶임.
  - Console은 포털 정의의 마지막 구성요소(workspace)를 만들 때 등록을 함께 싣도록 강제한다. 등록 없이 workspace를 만들면 등록을 실을 계획이 남지 않기 때문이다.
- **다음:**
  - H2: 운영 tenant-core 작업자. 매니페스트에 등록 전용 형태(인도 TLS 없이 Console만 8097로 들어옴)를 더하고, 배치 절차(역할 · 로그인 · `x9.worker_bindings` · Secret)를 둔다. 관측 토큰은 Console 환경에 하나만 둔다.
  - H3: Console 관측 경로와 등록 검토 화면.
  - H4: 첫 회사 관리자(초기 소유자) 계정. 소유자 정보를 기다린다.
  - H5: S3c2 인도.

### 9.5 격리 S3c1 칸 — 등록까지 통과(2026-12-01 05:12 KST)

격리 Console 경로에서 실제 브라우저와 실제 MFA, 게시 이미지(PR 393 · 394)로 등록까지 끝냈다.

- **순서:** 스토어 → 설치(tenant-portal 포함) → 테넌트(두 정의 제공, PoC-A 주소 셋) → Samba → 신원 어셈블리 ① ② → 주소 열기 → tenant-core 작업자(등록 형태) → 포털 database → company(연결 셋) → 발급자 관측(Core 중계) → workspace + 발급자 등록.
- **원장:** `x9.tenants`에 발급자 세대 1이 기록됐다. 초기 소유자와 범위(정의 2 · 설치본 4 · 주소 3)도 함께 들어갔다. 관측은 Company Console 클라이언트(`osr-<청구>`)를 가리킨다.
- **도중에 찾아 고친 결함:**
  - 제품(PR 392 · 393 · 394 · 395):
    - 끝난 정의에서 다른 정의를 고를 수 없었다.
    - 설치되지 않은 제품이 코드로만 보였다.
    - OIDC 연결에 정책 id가 없었다(공급자가 승인 정책 목록을 내고, 모드로 고르게 함).
    - DB 기본 이름이 늘 keycloak이었다.
    - 테넌트 계획에 발급자 세대가 없었다.
    - 포털 인스턴스 상한이 1이었다.
    - 서명 키 수 표시가 틀렸다.
  - 장치 · 환경:
    - 저장소 고정물에 같은 프로필이 두 번 들어갔다.
    - 작업자 DB 주소는 ClusterIP여야 한다.
    - 변경 불가 Secret은 내용으로 이름을 짓는다.
    - web-app 실행 스위치가 꺼져 있었다.
    - 노드에서 이미지가 지워졌다.
- **결정:** OIDC 콜백 호스트는 X7이 승인한 호스트여야 한다. 그래서 포털 company · workspace 계획 전에 X7 정책에 테넌트의 admin · workspace 주소를 대상으로 넣는다(운영: `admin.dev` · `workspace.dev`, DNS는 이미 엣지).
- **다음:**
  - 운영 반영 A-34 초안(`.runtime/backbone-manual-update-20261201-a34/RUNBOOK.md`). 소유자가 정할 것:
    - web-app 렌더러 승인.
    - 스토어 순번 10 서명(순번 9는 12-06 만료).
    - 운영 Keycloak 판 올리기.
    - 첫 회사 관리자 계정.
  - S3c2 인도: X7로 admin · workspace 노출, 인도 코드, 회사 관리자 재로그인.

