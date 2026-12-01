# 모듈 권한 카탈로그 표준 · 제품 검증 조사 v0.1

**날짜:** 2026-12-02
**상태:** 조사(설계 아님). 이 문서로 바뀌는 결정은 없다. OS Govern 등록 · 소유 설계 v0.1의 입력이다.
**근거:** D-135. OS Govern 본체는 우리가 만드는 최소 본체이고, 판단 엔진은 OpenFGA다(테넌트마다 인스턴스). 등록은 두 단계다. ① 서명된 패키지가 권한 카탈로그를 선언한다. ② 인도 때 테넌트가 그 카탈로그를 받아 새 OpenFGA 모델 판으로 등록한다. 새 행위는 기존 역할에 자동으로 부여하지 않는다.
**작성:** Claude
**앞선 조사:** [Liferay 모듈 권한 소스 조사 v0.1](LIFERAY-MODULE-PERMISSION-STUDY-v0.1.md), [OS Govern 역할 · 권한 모델 v0.1](../specs/OS-GOVERN-ROLE-PERMISSION-MODEL-v0.1.md)

**읽는 법**

- 질문은 하나다. "모듈이 자기 권한 선언을 가져오고, 테넌트별로 등록한다"는 일을 표준과 제품은 어떻게 하는가. 항목마다 여섯 가지를 본다. 실제로 정하는 것, 현재 상태 · 판, 선언 → 등록 → 배정 흐름, 다중 테넌트 동작, 새 권한의 자동 부여 여부, 우리와의 관련.
- 근거는 공개 자료뿐이다. 공식 명세, 공급사 문서, GitHub 소스를 읽었다. 판 · 날짜 · 절을 함께 적었다. 링크 모음은 §19에 있다.
- **[소스 해석]** 은 소스를 읽고 추론한 동작이다. 실행해 보지 않았다. **[확인 못 함]** 은 공식 근거를 찾지 못한 것이다. 추측으로 메우지 않았다.
- 모든 문서는 2026-12-02에 읽었다. 페이지에 날짜가 없으면 날짜를 적지 않았다.

---

## 0. 핵심 결론

| 대상 | 실제로 정하는 것 | 새 권한 자동 부여 | 우리에게 주는 것 |
|---|---|---|---|
| OpenID AuthZEN Authorization API 1.0 | PEP와 PDP 사이의 **질의 API**만 정한다. 단건 평가, 묶음 평가, 주체 · 자원 · 행위 검색, PDP 메타데이터 발견이 있다. **최종 명세**이며 2026-01-12에 승인이 공지됐다. 카탈로그 형식이나 등록 절차는 정하지 않는다 | 해당 없음 | 질의 API 모양(**채택**) |
| UMA 2.0 Federated Authorization | 자원 서버가 PAT를 들고 권한 서버에 자원 설명(`resource_scopes` 필수)을 등록하는 CRUD API다(Kantara 권고안, 2018-01-07). 등록 단위는 자원 소유자 한 명이다 | 정하지 않음 | "모듈이 원격으로 등록한다"는 모양만 참고. 인스턴스 단위라서 카탈로그와 다름(**일부러 다름**) |
| Keycloak Authorization Services(26.8.2) | UMA 자원 등록을 `.../authz/protection/resource_set`으로 구현한다. 원격 관리는 설정으로 켜고 끈다. 기본 Enforcing은 정책 없는 자원을 거부한다 | 없음. 정책이 없으면 거부 | 실패 방향 기본값(**채택**) |
| RFC 9396 RAR | `authorization_details`의 `type`은 보호 대상 API가 정의하고 AS가 해석한다. 공통 필드는 `locations` · `actions` · `datatypes` · `identifier` · `privileges`다. 지원 type은 AS · RS 메타데이터로 공개한다(RFC 9728). type을 AS에 등록하는 방법은 범위 밖이다 | 해당 없음 | 이름 공간 규칙과 메타데이터 공개 방식만 참고(**변형**) |
| XACML 3.0 · NIST RBAC · SP 800-162 | 참조 모델과 정책 언어다. **모듈 카탈로그 형식은 없다** | 해당 없음 | 용어 · 분리 원칙만 |
| OpenFGA Modular Models | `fga.mod`(schema `1.2`) + `module` 파일 + `extend type`. **조합은 클라이언트(CLI · language 라이브러리)가 해서** 하나의 불변 모델 판으로 쓴다. 타입 · 조건 · 확장 관계 이름은 전역 이름 공간이고, 중복이면 조합이 실패한다. 실험 플래그는 1.5.3(2024-04-16)에서 빠졌다 | 모델은 튜플 없이 허용을 만들지 않는다. **단, 재작성 규칙(`or admin` 등)으로 기존 역할 관계에 묶으면 자동 부여가 된다** | 카탈로그 본문(**채택**) + 모듈 규칙 검사기(**우리가 추가**) |
| OpenFGA AuthZEN | 1.12.0(2026-03-13)부터 **실험** 지원이다(`--experimentals=authzen`). 저장소별 경로와 발견 경로가 있다. 페이지 나누기 없음, 문맥 튜플 미지원 | 해당 없음 | 엔진 쪽 노출은 쓰지 않고 본체가 AuthZEN 모양을 낸다(**변형**) |
| Microsoft Entra ID app roles | 게시자가 응용 객체에 `appRoles`를 선언한다. 테넌트에서 동의하면 그 테넌트에 서비스 주체가 생긴다. 사용자 · 그룹 배정은 테넌트 관리자가 따로 한다. 지울 때는 `isEnabled=false`를 먼저 해야 한다 | 배정은 명시 객체다. 새 역할을 누군가에게 자동 배정한다는 근거는 없다 [확인 못 함: 기존 테넌트로 퍼지는 시점] | 선언 → 테넌트 수락 → 관리자 배정(**채택**), 폐기 전 비활성(**채택**) |
| Salesforce 관리 패키지 | 권한 집합 · 사용자 정의 권한은 패키지 구성 요소다. 설치 뒤 **구독자가 직접 배정**한다. 패키지 권한 집합은 판 올림 때 갱신되고 구독자는 고칠 수 없다. 복제본은 갱신되지 않는다. 프로필 설정은 설치자가 고른 프로필에 자동 적용된다 | 패키지 권한 집합을 이미 배정했다면 판 올림이 그 사용자들의 권한을 늘릴 수 있다 [소스 해석: 문서 표에서 도출]. 프로필 설정은 새 구성 요소분이 자동 적용된다 | 배정은 구독자가 함(**채택**). 공급사가 관리하는 역할은 두지 않음(**일부러 다름**) |
| Kubernetes 집계 ClusterRole | 레이블 선택자에 맞는 ClusterRole의 규칙을 컨트롤러가 **자동으로** `admin` · `edit` · `view`에 합친다. 손으로 고친 규칙은 덮어쓴다. 기본 역할은 기동 때마다 자동 보정된다 | **자동 부여(정반대)** | 따르지 않음(**일부러 다름**). 권한 상승 방지 규칙만 **채택** |
| Grafana 플러그인 RBAC | `plugin.json`의 `roles`(행위는 플러그인 ID로 시작) + `grants`. `grants`에 적은 기본 역할(Viewer · Editor · Admin)은 그 역할을 **자동으로** 받는다. 개별 사용자 배정은 Enterprise · Cloud에서만 된다 | **자동 부여** | 선언 형식은 참고. `grants`는 "권장값"으로만(**변형**) |
| Backstage 권한 프레임워크 | 플러그인이 `createPermission`으로 권한을 선언하고 레지스트리에 등록한다. 판단은 **코드로 쓴 중앙 정책** `handle()`이 한다. 결과는 ALLOW · DENY · CONDITIONAL. 테넌트 개념이 없다 | 정책 코드에 달림. 기본 스캐폴드는 모두 허용 | 메타데이터 공개 엔드포인트 모양 참고(**변형**). 정책을 코드로 쓰는 방식은 따르지 않음 |
| AWS Service Authorization Reference | 서비스별 행위 · 자원 유형 · 조건 키를 **공식 JSON**으로 낸다(`servicereference.us-east-1.amazonaws.com`). 행위에 `IsList` · `IsWrite` · `IsPermissionManagement` · `IsTaggingOnly` · `IsDataPlane` 속성이 붙는다 | 해당 없음(목록일 뿐) | 카탈로그 **내용 항목** 참고(**변형**) |
| Cedar 스키마 · Amazon Verified Permissions | 스키마가 `entityTypes`(`memberOfTypes`, `shape`)와 `actions`(`appliesTo`, 묶음, 문맥)를 선언한다. 정책은 스키마로 검증한다. AVP는 정책 저장소마다 스키마가 하나이고, 테넌트별 저장소 또는 공유 저장소를 고른다 | 해당 없음. 스키마를 바꿔도 기존 정책은 다시 검증하지 않음 | `appliesTo` · 부모 유형 표현(**변형**) |

한 줄 결론: 권한 카탈로그의 **형식을 정한 표준은 없다.** AuthZEN은 질의만, UMA와 RAR은 런타임 등록과 토큰만, XACML과 NIST는 참조 모델만 정한다. 제품 중 우리 원칙에 가장 가까운 것은 Entra와 Salesforce다. 둘 다 패키지가 선언하고, 테넌트가 받아들이고, 테넌트 관리자가 배정한다. Kubernetes 집계와 Grafana `grants`는 자동 부여 쪽이다. 본문은 OpenFGA 모듈 파일로, 표시 · 위험 · 집행 능력은 우리 메타데이터 JSON으로 두는 조합을 권고한다(§16).

---

## 1. 범위와 방법

| 항목 | 내용 |
|---|---|
| 읽은 것 | 명세 원문(openid.net, Kantara, rfc-editor.org, OASIS, NIST CSRC), 공급사 문서(openfga.dev, learn.microsoft.com, kubernetes.io, grafana.com, backstage.io, docs.aws.amazon.com, docs.cedarpolicy.com, keycloak.org, odoo.com), GitHub 소스(openfga/openfga · language · api · rfcs · openfga.dev, keycloak/keycloak, kubernetes/website, grafana/grafana, backstage/backstage) |
| Salesforce | developer.salesforce.com와 help.salesforce.com HTML은 자동 요청에 403을 돌려주었다. 그래서 공식 PDF 판(1GP · 2GP 개발자 안내서, Version 68.0 Winter '27)을 읽었다. 쪽 번호는 인쇄 쪽이다 |
| 고정 판 | 소스는 가능한 한 태그나 커밋으로 고정했다. Grafana · Backstage 소스는 main · master 기준이고 커밋을 고정하지 않았다(§18) |
| 하지 않은 것 | 설치 · 실행 실증, 유료 문서, 로그인이 필요한 자료. 외부로 보낸 것은 공개 문서 요청뿐이다. 사용자 · 프로젝트 정보는 어떤 요청에도 넣지 않았다 |

---

# A. 표준

## 2. OpenID AuthZEN Authorization API 1.0

### 2.1 상태

| 항목 | 내용 | 근거 |
|---|---|---|
| 상태 | **Final Specification.** 명세 본문 날짜는 2026-01-11, OIDF 승인 공지는 2026-01-12다. 투표 결과는 찬성 81, 반대 1, 기권 25다(회원 378명 중 107명 참여, 정족수 20% 충족). 공개 검토는 2025-10-23 ~ 12-22, 투표는 2025-12-23 ~ 2026-01-06이었다 | [승인 공지](https://openid.net/authorization-api-1-0-final-specification-approved/), [명세](https://openid.net/specs/authorization-api-1_0-final.html) |
| 편집자 | O. Gazitt(Aserto), D. Brossard(Axiomatics), A. Tulshibagwale(SGNL) | 명세 머리말 |
| 범위 | PEP와 PDP 사이의 요청 · 응답 형식과 HTTPS 결합, 메타데이터를 정한다. **정책 언어, 권한 카탈로그 형식, 모델 등록은 정하지 않는다** | 명세 §5 ~ §10의 목차에 해당 절이 없다 |

### 2.2 정보 모델과 단건 평가(§5 · §6)

| 요소 | 필수 필드 | 선택 |
|---|---|---|
| Subject(§5.1) | `type`, `id` | `properties` |
| Resource(§5.2) | `type`, `id` | `properties` |
| Action(§5.3) | `name` | `properties` |
| Context(§5.4) | — | 시간 · 위치 같은 환경 속성 |
| Decision(§5.5) | `decision`(불리언) | `context`(사유 등) |

Access Evaluation 요청(§6.1)은 `subject` · `action` · `resource`가 필수이고 `context`는 선택이다. 거부도 HTTP 200에 `"decision": false`로 돌려준다. 오류 코드는 400 · 401 · 403 · 500이다(§10.1.2).

### 2.3 묶음 평가(§7)

- `evaluations` 배열에 여러 평가를 담는다. 맨 위의 `subject` · `action` · `resource` · `context`는 각 항목의 기본값이 된다(§7.1.1).
- `evaluations_semantic`(§7.1.2.1)은 `execute_all`(기본), `deny_on_first_deny`, `permit_on_first_permit` 셋이다.
- 응답은 요청 순서대로 결정을 돌려준다. 항목별 오류는 그 항목의 `context`에 담는다(§7.2 · §7.2.1).

### 2.4 검색 API(§8)

| API | 요청 | 뜻 |
|---|---|---|
| Subject Search(§8.4) | subject의 `id`를 비움 | 이 자원에 이 행위를 할 수 있는 주체 목록 |
| Resource Search(§8.5) | resource의 `id`를 비움 | 이 주체가 이 행위를 할 수 있는 자원 목록 |
| Action Search(§8.6) | `action`을 비움 | 이 주체가 이 자원에 할 수 있는 행위 목록 |

- 결과를 그대로 평가하면 `true`가 나와야 한다. 전이(transitive) 검색을 권장한다(§8.1).
- 페이지 나누기는 불투명 토큰 방식이다. 요청에는 `page.token` · `page.limit`을 넣는다. 응답의 `next_token`은 필수이고 빈 문자열이면 마지막 쪽이다(§8.2).

### 2.5 PDP 메타데이터와 결합(§9 · §10)

- 발견 경로는 `/.well-known/authzen-configuration`이다(§9.2).
- 메타데이터 매개변수(§9.1.1)는 `policy_decision_point`, `access_evaluation_endpoint`, `access_evaluations_endpoint`, `search_subject_endpoint`, `search_resource_endpoint`, `search_action_endpoint`다.
- `capabilities`(등록된 URN 배열, §9.1.2)와 `signed_metadata`(서명 JWT, §9.1.3)도 있다.
- 기본 경로(§10.1 표 1): `/access/v1/evaluation`, `/access/v1/evaluations`, `/access/v1/search/subject`, `/access/v1/search/resource`, `/access/v1/search/action`.

### 2.6 상호 운용 결과

| 행사 | 내용 | 근거 | 확인 수준 |
|---|---|---|---|
| 2024-05 | OIDF가 상호 운용 결과를 공지했다. 3Edges, Aserto, Axiomatics, Cerbos, Permit.io, Rock Solid Knowledge, SGNL.ai, Strata Identity, Thales 9곳이다. 시험한 초안 판은 공지에 없다 | [OIDF 공지(2024-05-29)](https://openid.net/authorization-interop-results/), 결과 사이트 [authzen-interop.net](https://authzen-interop.net/) | 공지만 확인 |
| 2025 Identiverse | 검색 API 시나리오를 시험했다(초안 03 형식) | WG 작업 노트 [hackmd](https://hackmd.io/@oidf-wg-authzen/identiverse-2025-interop) | 비공식 노트. 구현별 합격 결과는 **[확인 못 함]** |
| OpenFGA | 공식 문서가 AuthZEN 상호 운용 시나리오로 검증할 수 있다고 적는다 | [OpenFGA AuthZEN 문서](https://openfga.dev/docs/interacting/authzen) | 구현별 결과표는 읽지 않음 |

### 2.7 우리와의 관련

AuthZEN은 본체가 모듈(PEP)에 내는 **질의 API의 모양**으로 바로 쓸 수 있다. 정보 모델(`type` + `id`, 행위 `name`)은 카탈로그의 자원 유형 ID와 행위 ID를 그대로 받는다. Resource Search는 Liferay 조사의 P6(목록 집행)에, Action Search는 화면의 버튼 표시에 맞는다. 다만 **카탈로그를 어떻게 선언하고 등록하는지는 AuthZEN이 답하지 않는다.** 그 부분은 우리 형식이 필요하다.

---

## 3. UMA 2.0 Federated Authorization과 Keycloak

### 3.1 명세(Kantara)

| 항목 | 내용 | 근거 |
|---|---|---|
| 상태 | Version 2.0, 2018-01-07, Kantara 회원 승인 **Recommendation**. UMA Grant 명세의 선택적 확장이다 | [UMA 2.0 Federated Authorization](https://docs.kantarainitiative.org/uma/wg/rec-oauth-uma-federated-authz-2.0.html) 머리말 |
| Protection API | 자원 등록(§3), 허가 요청(§4), 토큰 조사(§5) 세 엔드포인트다. 모두 **PAT**(보호 API 접근 토큰)로 부른다(§1.5) | 같은 문서 |
| 자원 등록 | 생성 · 읽기 · 갱신 · 삭제 · 목록(§3.2.1 ~ §3.2.5). 경로는 정하지 않는다. 예시는 `/rreg/` | §3.2 |
| 자원 설명 | `resource_scopes` 필수, `description` · `icon_uri` · `name` · `type` 선택(§3.1). 범위 설명 문서는 `description` · `icon_uri` · `name`이고 모두 선택이다(§3.1.1) | §3.1 |
| 누가 등록하나 | **자원 서버가 자원 소유자를 대신해** 등록한다. PAT 발급이 곧 그 소유자의 허락이다 | §1.5 · §3 |
| 다중 테넌트 | 한 권한 서버가 여러 자원 서버를 맡을 수 있다. PAT 하나는 자원 소유자 하나, 자원 서버 하나, 권한 서버 하나에 묶인다. 허가 요청 하나는 소유자 하나만 다룬다 | §1 · §4 |
| 자동 부여 | 명세가 정하지 않는다. 허가는 별도 정책 · 동의 절차의 일이다 | — |

### 3.2 Keycloak 구현(26.8.2)

| 항목 | 내용 | 근거(태그 `26.8.2` 문서 소스) |
|---|---|---|
| 경로 | `/realms/<realm>/authz/protection/resource_set`. `POST` 생성, `GET /{id}` 읽기, `PUT /{id}` 갱신, `DELETE /{id}` 삭제, `GET` 목록 | `service-protection-resources-api-papi.adoc` |
| PAT | 범위 `uma_protection`을 가진 토큰이다. 자원 서버를 만들면 그 클라이언트의 서비스 계정에 `uma_protection` 역할이 자동으로 붙는다. 보통 `client_credentials`로 받는다 | `service-protection-whatis-obtain-pat.adoc`, `service-protection-protection-api.adoc` |
| 소유자 | 기본 소유자는 자원 서버다. `owner`로 사용자를 지정할 수 있다. `ownerManagedAccess`를 켜면 소유자가 계정 콘솔에서 관리한다 | `service-protection-resources-api-papi.adoc` |
| 원격 관리 | 설정 "Remote Resource Management"를 끄면 관리 콘솔에서만 자원을 관리한다 | `resource-server-enable-authorization.adoc` |
| 기본 집행 | **Enforcing(기본):** 정책이 연결되지 않은 자원도 거부한다. Permissive는 허용, Disabled는 평가하지 않음. 결정 전략은 Affirmative · Unanimous 둘이다 | 같은 파일 |
| 다중 테넌트 | 자원 서버는 realm 안의 클라이언트다. 경로에 realm이 들어가므로 realm마다 따로다 **[소스 해석]** | 경로 |
| 내보내기 · 가져오기 | 자원 서버 설정(보호 자원과 범위, 정책, 권한)을 JSON으로 내보내고 가져온다(§14.2) | `resource-server-import-config.adoc` |

### 3.3 우리와의 관련

UMA는 "모듈(자원 서버)이 인증된 채널로 판단 서버에 자기 자원을 원격 등록한다"는 모양을 보여 준다. 그러나 등록 단위가 **자원 인스턴스와 소유자**다. 우리 카탈로그는 **자원 유형과 행위**를 인도 때 한 번 등록하는 일이다. 인스턴스 쪽은 OpenFGA 튜플 쓰기(역할 모델 §3의 ResourceInstance)에 해당한다. 그래서 UMA 등록 API는 카탈로그 등록에 쓰지 않는다. Keycloak의 Enforcing 기본값(정책 없으면 거부)과 원격 관리 스위치는 **채택**할 만하다. 원격 관리 스위치는 "패키지가 마음대로 등록하지 못하고 테넌트가 연다"는 뜻이다.

---

## 4. RFC 9396 OAuth 2.0 Rich Authorization Requests

| 항목 | 내용 | 근거 |
|---|---|---|
| 상태 | RFC 9396, Standards Track, 2023-05. T. Lodderstedt, J. Richer, B. Campbell | [RFC 9396](https://www.rfc-editor.org/rfc/rfc9396.html) |
| 구조 | `authorization_details`는 JSON 객체 배열이다. 각 객체의 `type`은 필수이고(§2), 그 API 안에서 AS 문맥상 고유하다 | §2 |
| 공통 필드 | `locations`, `actions`, `datatypes`, `identifier`, `privileges`(§2.2). 모두 선택이고 허용 값은 보호 대상 API가 정한다 | §2.2 |
| 누가 type을 정하나 | `type` 값의 해석은 AS가 통제한다. 충돌에 강한 이름 공간을 권장한다(§2.1). 지원 type은 AS 메타데이터 `authorization_details_types_supported`로 알린다(§10). **type을 AS에 등록하는 방법은 범위 밖이다**(§10) | §2.1 · §10 |
| 스키마 | type 값이 기계 판독 스키마를 가리킨다고 가정하지 않는다. JSON Schema 식별자를 쓸 수는 있다(§11.3) | §11.3 |
| 알 수 없는 type | AS는 거절하고 `invalid_authorization_details`를 돌려줘야 한다(§5) | §5 |
| 자원 서버 메타데이터 | RFC 9728(Protected Resource Metadata, 2025-04) §2에 `authorization_details_types_supported`가 있다. 자원 서버가 받는 type을 공개한다 | [RFC 9728](https://www.rfc-editor.org/rfc/rfc9728.html) §2 · IANA 등록 절 |

우리와의 관련: RAR은 "API가 자기 권한 구조의 type을 정의하고, 판단 쪽은 아는 type만 받는다"는 원칙을 표준으로 적었다. 이름 공간 규칙과 알 수 없는 것 거절은 **채택**한다. 이것은 역할 모델 §5 1번과 같다. 지원 목록을 메타데이터로 공개하는 방식은 우리 카탈로그 조회 API에 **변형**해서 쓴다. 그러나 RAR은 토큰 요청 · 발급의 형식이다. 테넌트 등록 · 역할 배정 절차는 다루지 않는다.

---

## 5. XACML 3.0 · NIST RBAC(INCITS 359) · NIST SP 800-162

이 셋은 모듈 권한 카탈로그 형식을 정하지 않는다.

- **XACML 3.0**(OASIS Standard, 2013-01-22)은 정책 언어(Rule · Policy · PolicySet, §2.2 · §5), 요청 · 응답 문맥(§2.11 · §3.2), PAP · PEP · PDP · PIP 데이터 흐름 모델(§3.1)을 정한다. 응용의 속성 표현을 XACML 표현으로 바꾸는 일은 "outside the scope of the XACML specification"이라고 적는다(§3.2). 속성 범주는 사용자가 정의할 수 있다고 한다([XACML 3.0 core](https://docs.oasis-open.org/xacml/3.0/xacml-3.0-core-spec-os-en.html)).
- **NIST RBAC**는 ANSI/INCITS 359-2004(2004-02-11)로 채택됐고 INCITS 359-2012로 개정됐다. 내용은 참조 모델(사용자 · 역할 · 권한 · 연산 · 객체와 관계)과 시스템 · 관리 기능 명세다([NIST CSRC RBAC 프로젝트](https://csrc.nist.gov/projects/role-based-access-control)). 그 페이지에 교환 · 카탈로그 형식은 언급이 없다. 규격 본문은 유료라 읽지 않았다 **[확인 못 함: 본문]**.
- **NIST SP 800-162**(2014-01, 2019-08-02 갱신)는 ABAC의 정의와 고려 사항을 다룬 안내서다([SP 800-162](https://csrc.nist.gov/pubs/sp/800/162/upd2/final)). 데이터 형식이 아니다.

쓸모는 용어와 분리 원칙에 그친다. PAP(본체) · PDP(OpenFGA) · PEP(모듈 · 게이트웨이) 구분과 RBAC의 "권한 = 연산 × 객체"가 그것이다.

---

# B. 제품

## 6. OpenFGA Modular Models와 AuthZEN

### 6.1 상태와 판

| 항목 | 내용 | 근거 |
|---|---|---|
| 서버 최신 | v1.23.0(2026-11-20) | [CHANGELOG](https://github.com/openfga/openfga/blob/v1.23.0/CHANGELOG.md), GitHub releases |
| 모듈 모델 도입 | 1.5.1(2024-03-19)에 실험 플래그 `enable-modular-models`로 들어왔다. **1.5.3(2024-04-16)에 기본으로 켜지고 실험 플래그가 빠졌다** | CHANGELOG 1.5.1 · 1.5.3 항목 |
| 문서 표기 | 모듈 모델 문서에 beta · 실험 표시가 없다. "GA"라는 낱말도 없다. 그래서 위 CHANGELOG 문장을 근거로 "일반 기능"으로 본다 | [Modular Models 문서](https://openfga.dev/docs/modeling/modular-models)(소스 `openfga/openfga.dev` 커밋 `fb53597`, 2026-09-29) |
| CLI | `fga model write --file fga.mod`는 CLI 0.3.0(2024-03-28)부터 된다. 최신 CLI는 v0.9.0 | [CLI CHANGELOG](https://github.com/openfga/cli/blob/main/CHANGELOG.md) |
| 설계 문서 | RFC "Modular Models", 상태 Approved, 2023-12-12 시작 · 2024-02-18 갱신 | [RFC](https://github.com/openfga/rfcs/blob/main/20231212-modular-models.md) |

### 6.2 형식

```yaml
# fga.mod
schema: '1.2'
contents:
  - core.fga
  - board/board.fga
```

```
module board

extend type organization
  relations
    define board_can_create_space: [role#assignee]

type board.space
  relations
    define organization: [organization]
    define board_can_view: [role#assignee]
```

(위 예는 설명용이다. 공식 문서 예는 `module issue-tracker`, `extend type organization` 등이다.)

| 요소 | 규칙 | 근거 |
|---|---|---|
| `fga.mod` | `schema`와 `contents`(`.fga` 파일 목록) 둘. **schema는 `1.2`만 받는다.** 아니면 "unsupported schema version, fga.mod only supported in version `1.2`" | `openfga/language` 커밋 `0969b5d`(2026-12-01) `pkg/go/transformer/mod-to-json.go` |
| `module` | DSL 키워드다. 모듈 하나가 여러 파일에 걸칠 수 있다. 파일 하나에는 모듈 하나만 있다. 모듈 머리글이 없는 파일은 "file is not a module"로 거절한다 | 문서 "Modules", `module-to-model.go` |
| `extend type` | 대상 타입이 있어야 한다. 한 파일에서 한 타입은 한 번만 확장한다. 더하는 관계는 원래 타입이나 다른 확장에 이미 있으면 안 된다. 원래 관계를 고치는 문법은 없다(더하기만) | 문서 "Type Extensions", `module-to-model.go`("extended type %s does not exist", "relation %s already exists on type %s") |
| 소유 | 문서는 모듈 · 파일별 소유를 GitHub · GitLab · Gitea **code owners**로 표현하라고 권한다. **조합기는 소유를 강제하지 않는다.** 어느 모듈이든 어떤 타입이든 확장할 수 있다 **[소스 해석]** | 문서 서두, `module-to-model.go` |
| 메타데이터 | 조합 결과의 타입 · 관계 · 조건에 `module`과 `source_info.file`이 남는다. `fga model get`은 출처를 주석으로 보여 준다 | 문서 "Viewing the model", `openfga/api` 커밋 `c0650ce` `authzmodel.proto`(`Metadata.module`, `SourceInfo.file`) |

### 6.3 제약(소스로 확인)

| 제약 | 값 · 동작 | 근거 |
|---|---|---|
| 타입 이름 | 전역 이름 공간이다. 다른 모듈에서 같은 타입을 정의하면 "duplicate type definition". 패턴은 `^[^:#@\s]{1,254}$`라서 `board.space`처럼 점이 들어간 이름도 된다 | `module-to-model.go`, `authzmodel.proto` `TypeDefinition.type` |
| 이름 공간 정책 | RFC는 타입에 모듈 접두사를 강제하는 안을 **기각**했다. 원하면 개발자가 `confluence.space`처럼 스스로 붙이라고 한다 | RFC "Prefixing types with the module name" |
| 조건 이름 | 전역이다. 중복이면 "duplicate condition". 조건은 어느 모듈에서든 쓸 수 있다. **모델 하나에 조건 최대 25개**(`map.max_pairs = 25`), 이름은 `^[^:#@\s]{1,50}$` | `module-to-model.go`, RFC "Conditions", `authzmodel.proto` `AuthorizationModel.conditions` |
| 관계 이름 | `^[^:#@\s]{1,50}$`(최대 50자). 확장 관계도 원래 타입의 이름 공간을 공유한다 | `authzmodel.proto` `TypeDefinition.relations` |
| 모듈 이름 · 파일 | 모듈 `^[^:#@\s]{1,50}$`, 파일 `^[a-zA-Z0-9_\-\/]{1,100}\.fga$` | `authzmodel.proto` `Metadata`, `SourceInfo` |
| 서버 한도 | 기본값: 모델당 타입 **100개**(`DefaultMaxTypesPerAuthorizationModel`), 모델 크기 **256 KiB**(`DefaultMaxAuthorizationModelSizeInBytes`). 설정으로 바꿀 수 있다 | `openfga/openfga` v1.23.0 `pkg/server/config/config.go` 20 · 21줄 |
| 조합 위치 | **서버는 모듈을 모른다.** CLI · language 라이브러리가 `fga.mod`를 하나의 모델 JSON으로 합쳐 `WriteAuthorizationModel`로 보낸다. 서버 쪽 변경은 새 JSON 형식과 schema `1.2` 허용뿐이다 | RFC "High Level Implementation Details", 함수 `TransformModuleFilesToModel` |
| 오류 처리 | 조합 오류를 모아 한꺼번에 돌려준다(`ModuleValidationMultipleError`). 하나라도 있으면 모델이 만들어지지 않는다 | `module-to-model.go` |

### 6.4 모델 판(불변)

- 모델은 **불변**이다. 만든 뒤에는 지우거나 고칠 수 없다. 쓸 때마다 새 판이 생긴다([Immutable Authorization Models](https://openfga.dev/docs/getting-started/immutable-models)).
- `ReadAuthorizationModels`는 최신 판부터 돌려준다. 기본 50개씩이고 `continuation_token`으로 넘긴다.
- Check · ListObjects · ListUsers · Expand · Write는 `authorization_model_id`를 받는다. 운영에서는 넘기기를 강하게 권한다. 안 넘기면 저장소의 마지막 판을 쓴다(같은 문서).
- 모델 ID는 ULID라서 생성 시각이 들어 있다(같은 문서).
- 관계 이름 바꾸기는 새 모델 판 → 응용 변경 → 튜플 복사 → 새 판으로 배포 순서다([Model Migrations](https://openfga.dev/docs/modeling/migrating), 위 문서 "Complex model migrations").
- 1.23.0에서 PostgreSQL `FindLatestAuthorizationModel`이 최신 판의 행만 읽도록 바뀌었다. 그 전에는 모델 판이 쌓일수록 ID 없는 요청이 느려졌다고 적는다(CHANGELOG 1.23.0).

### 6.5 새 권한과 기존 역할

OpenFGA 공식 모범 사례 "Modeling Roles"의 사용자 정의 역할 방식(`[role#assignee]`)에서는 새 권한 관계를 모델에 더해도 기존 역할이 그 권한을 자동으로 받지 않는다. 문서는 "existing roles don't automatically receive them"이라고 적는다. 부여하려면 튜플을 더 쓴다([Modeling Roles](https://openfga.dev/docs/best-practices/modeling-roles) "Adding New Permissions").

그러나 같은 예에서 `define can_delete_project: [role#assignee] or admin`처럼 **고정 역할 관계(`admin`)를 재작성 규칙으로 묶으면, `admin`을 가진 사람은 튜플 없이 새 권한을 즉시 받는다** **[소스 해석: 모델 의미에서 도출]**. 그러니 자동 부여 금지는 튜플 쓰기만이 아니라 **모델 본문 검사**로도 지켜야 한다(§16.1 규칙 M4).

### 6.6 AuthZEN 지원

| 항목 | 내용 | 근거 |
|---|---|---|
| 상태 | **실험.** CHANGELOG에 "Add AuthZen 1.0 experimental support"(#2875)가 1.12.0(2026-03-13)과 1.13.0(2026-03-23) 두 항목에 같은 문장으로 있다. 1.14.1(2026-04-10)에서 발견 메타데이터의 Host 헤더 오염을 고쳤다 | CHANGELOG |
| 플래그 | `--experimentals=authzen`(또는 `OPENFGA_EXPERIMENTALS`). 소스 상수는 `ExperimentalAuthZen = "authzen"`. 끄면 `Unimplemented`를 돌려준다. 발견에는 `--authzen-base-url`(`authzen.baseURL`)이 필요하다 | [AuthZEN 문서](https://openfga.dev/docs/interacting/authzen), `config.go` 123줄 |
| 경로 | `POST /stores/{store_id}/access/v1/evaluation` · `evaluations` · `search/subject` · `search/resource` · `search/action`, `GET /.well-known/authzen-configuration/{store_id}` | 같은 문서 |
| 모델 판 | 헤더 `Openfga-Authorization-Model-Id`(선택). 없으면 최신 판 | 같은 문서 |
| 대응 | Evaluation → Check, Evaluations → BatchCheck, Subject Search → ListUsers, Resource Search → ListObjects. Action Search는 자원 유형의 모든 관계를 하나씩 평가한다 | 같은 문서 |
| 한계 | API 표면이 바뀔 수 있다. 쓰기 · 읽기 엔드포인트가 없어 네이티브 API와 함께 써야 한다. `page`를 받지만 **무시한다(페이지 나누기 없음).** 성공 응답에 `context`를 채우지 않는다. **문맥 튜플 미지원.** `signed_metadata` · capability URN이 없다 | 같은 문서 |

### 6.7 우리와의 관련

모듈 파일은 패키지별 권한 구조를 담는 **본문 형식**으로 맞다. 근거는 셋이다. 모듈 단위 출처 메타데이터가 모델에 남는다. 확장이 더하기만 된다. 조합 결과가 불변 모델 판 하나다. 다만 **조합기가 소유 · 이름 공간 · 자동 부여를 검사하지 않는다.** 그래서 패키지 게시 관문과 테넌트 등록 때 우리 검사기가 그 규칙을 강제해야 한다. AuthZEN은 엔진에서 아직 실험이고 페이지 나누기와 문맥 튜플이 없다. 그래서 모듈이 엔진에 직접 붙지 않게 하고, 본체가 AuthZEN 모양을 내고 네이티브 API로 번역한다(§16.3).

---

## 7. Microsoft Entra ID app roles

| 항목 | 내용 | 근거 |
|---|---|---|
| 선언 | 응용 객체(앱 등록) 매니페스트의 `appRoles`에 `id`(GUID, 새로 만들 때 반드시 줌), `value`(토큰 `roles` 클레임, 최대 120자, 공백 불가), `displayName`, `description`, `allowedMemberTypes`(`User` · `Application` · 둘 다), `isEnabled`를 적는다. `origin`(응용 정의인지 서비스 주체 정의인지)은 읽기 전용이다 | [appRole 리소스](https://learn.microsoft.com/en-us/graph/api/resources/approle)(updated 2025-09-04), [매니페스트 참조](https://learn.microsoft.com/en-us/entra/identity-platform/reference-microsoft-graph-app-manifest) "appRoles" |
| 한도 | 응용 · 서비스 주체당 권한 정의 700개다. 위임 범위와 함께 센다. 비활성 역할도 센다 | [앱 역할 추가](https://learn.microsoft.com/en-us/entra/identity-platform/howto-add-app-roles-in-apps) "App role limits" |
| 전역 · 지역 | 응용 객체는 홈 테넌트에 하나뿐이고 서비스 주체의 "template or blueprint"다. 서비스 주체는 앱을 쓰는 테넌트마다 만들어진다. 다중 테넌트 앱은 그 테넌트 사용자가 동의하면 만들어진다 | [Apps & service principals](https://learn.microsoft.com/en-us/entra/identity-platform/app-objects-and-service-principals)(ms.date 2024-10-01, updated 2026-06-15) |
| 동의 | 위임 권한(범위)은 사용자 동의나 관리자 동의를 받는다. 응용 권한(`Application` 앱 역할)은 관리자 동의만 받는다. 결과는 각각 `oAuth2PermissionGrant`와 `appRoleAssignment`다. 관리자 동의는 조직 전체에 권한을 주고, 기본으로 모든 사용자가 앱에 들어올 수 있게 한다. 막으려면 사용자 배정을 필수로 한다 | [권한 · 동의 개요](https://learn.microsoft.com/en-us/entra/identity-platform/permissions-consent-overview), [관리자 동의](https://learn.microsoft.com/en-us/entra/identity/enterprise-apps/grant-admin-consent) |
| 배정 | 테넌트 관리자가 Enterprise apps › Users and groups에서 역할을 골라 배정한다. API는 `POST /servicePrincipals/{id}/appRoleAssignedTo`. 할 수 있는 역할은 Cloud Application Administrator, Application Administrator, User Administrator, 서비스 주체 소유자다. 그룹 배정은 P1 · P2가 필요하고 중첩 그룹은 안 된다 | [사용자 · 그룹 배정](https://learn.microsoft.com/en-us/entra/identity/enterprise-apps/assign-user-or-group-access-portal) |
| 배정 필수 | 서비스 주체의 `appRoleAssignmentRequired`(기본 false). 켜면 배정이 있어야 로그인 · 토큰 발급이 된다 | [servicePrincipal 리소스](https://learn.microsoft.com/en-us/graph/api/resources/serviceprincipal) |
| 새 역할 전파 | appRole 문서는 응용 객체의 앱 역할이 "available in all tenants where the application is used"라고 적는다. 반면 앱 · 서비스 주체 문서는 응용 객체 변경이 서비스 주체에 반영되는 곳이 "in the application's home tenant only"라고 적는다. **두 공식 문서가 어긋나고, 동기화 시점 · 장치를 적은 문서가 없다.** 비공식 Q&A는 기존 고객 테넌트에 새 역할이 보이지 않는다고 보고한다 | 두 문서, [Q&A 1](https://learn.microsoft.com/en-us/answers/questions/354513/changing-role-value-in-a-multi-tenant-application) |
| 자동 배정 | 새 역할을 사용자에게 자동 배정한다는 공식 문장을 찾지 못했다. 배정은 명시 객체다 **[확인 못 함: 부재의 명시]** | 위 배정 문서 |
| 테넌트 전용 역할 | 고객 테넌트는 자기 서비스 주체에 테넌트 전용 앱 역할을 더할 수 있다 | appRole 문서 |
| 비활성 · 삭제 | 지우려면 먼저 `isEnabled=false`로 바꾸고, 다음 호출에서 지운다. 비활성 역할은 새로 배정할 수 없다. 기존 배정은 남고 토큰에도 계속 나온다. 지우기 전에 비활성화하고 배정을 검토하라고 한다 | appRole 문서 `isEnabled`, 앱 역할 추가 문서 "App roles UI" · "App role limits" |

우리와의 관련: Entra는 **"게시자 선언(응용 객체) → 테넌트 수락(동의로 서비스 주체 생성) → 테넌트 관리자 배정"** 세 단계를 분리한 대표 사례다. 우리의 "패키지 카탈로그 → 인도 때 테넌트 등록 → 역할 판 · 배정"과 같은 꼴이다. 폐기 전 비활성화 단계도 그대로 가져올 만하다. 반면 새 역할이 기존 테넌트에 퍼지는 시점이 문서끼리 어긋나는 점은 **반면교사**다. 우리는 판 올림 등록을 테넌트의 명시 절차로 둔다.

---

## 8. Salesforce 관리 패키지

근거: 공식 PDF [First-Generation Managed Packaging Developer Guide](https://resources.docs.salesforce.com/latest/latest/en-us/sfdc/pdf/pkg1_dev.pdf)(Version 68.0 Winter '27, last updated 2026-10-09)와 [Second-Generation Managed Packaging Developer Guide](https://resources.docs.salesforce.com/latest/latest/en-us/sfdc/pdf/pkg2_dev.pdf)(Version 68.0 Winter '27, last updated 2026-08-28). 같은 내용의 HTML 판은 [Permission Sets and Profile Settings in Packages](https://developer.salesforce.com/docs/platform/pkg1-dev/guide/distribution-perm-sets-profile-settings.html)인데 자동 요청을 막아 읽지 못했다.

### 8.1 구성 요소 관리 규칙(2GP 안내서)

| 구성 요소 | 판 올림 때 갱신 | 구독자가 지울 수 있나 | 개발자가 패키지에서 뺄 수 있나 | 편집 가능 속성 | 쪽 |
|---|---|---|---|---|---|
| Permission Set | 예 | 아니오 | 예(1GP · 2GP). 빼도 구독자 조직에는 남고, 구독자 관리자가 지울 수 있다. 제거는 Salesforce 승인이 필요하다 | 개발자만: Description, Label, 사용자 정의 객체 · 필드 권한, Apex 클래스 · Visualforce 페이지 접근. 양쪽 다: 없음. 아무도: Name | 238 |
| Permission Set Group | 예 | 아니오 | 아니오 | 개발자는 포함 권한 집합을 더하고 뺄 수 있다. 구독자는 더할 수만 있다 | 239 |
| Custom Permission | 예 | 아니오 | 예(2GP만) | 개발자만: Connected App, Description, Label, Name | 105 · 106 |

### 8.2 권한 집합과 프로필 설정(1GP 안내서 322 · 323쪽, 2GP 318 ~ 320쪽)

| 질문 | 권한 집합 | 프로필 설정 |
|---|---|---|
| 판 올림에서 갱신? | 예 | 설치 · 판 올림 때 기존 프로필에 적용된다. 그 설치 · 판 올림에서 **새로 생긴 구성 요소** 관련 권한만 적용된다 |
| 구독자가 고칠 수 있나 | 아니오 | 예 |
| 복제 · 생성 | 예. 그러나 구독자가 패키지 권한 집합을 복제하거나 그것으로 만든 것은 **이후 판 올림에서 갱신되지 않는다.** 패키지에 든 권한 집합만 갱신된다 | 예 |
| 설치 마법사에 포함? | **아니오. 구독자가 설치 뒤 직접 배정해야 한다** | 예 |
| 라이선스 | 맞는 사용자 라이선스가 조직에 하나 이상 있을 때만 설치된다. 나중에 라이선스를 얻으면 다시 설치해야 한다 | — |

- 권한 집합 그룹: 판 올림에서 그룹 안 권한 집합을 더하거나 뺄 수 있다. 구독자는 권한을 **음소거(mute)** 하거나 로컬 권한 집합을 더하거나 뺄 수 있다. 패키지가 넣은 권한 집합은 빼지 못한다(2GP 318쪽). 개발자는 구독자의 그룹이 자기가 정한 것과 같다고 가정하지 말라고 적혀 있다(2GP 239쪽).
- 표준 객체의 객체 권한은 패키지에 넣을 수 없다. 설치 때 무시된다. 패키지에 든 메타데이터의 권한만 넣을 수 있다(2GP 318쪽).
- 설치 선택지(2GP 319 · 320쪽):
  - Admins Only: 패키지 프로필 설정을 System Administrator 프로필에 적용한다. CLI 설치의 기본값이다.
  - All Users: System Administrator와 모든 복제 프로필에 적용한다. 표준 프로필은 바꾸지 못한다.
  - Specific Profiles: 설치하는 사람이 패키지 프로필 설정을 자기 조직의 어느 프로필에 대응시킬지 고른다. 설치 화면에서만 된다.
  - 어느 경우든 사용자 정의 객체 CRUD는 System Administrator 프로필에 자동으로 준다.

### 8.3 귀결 [소스 해석: 문서 표에서 도출]

- **설치만으로 사용자가 패키지 권한 집합을 받지는 않는다.** 배정은 구독자 관리자가 한다. 우리 원칙과 같다.
- 그러나 구독자가 **패키지 권한 집합 자체**를 사용자에게 배정했다면, 공급사가 판 올림에서 그 집합에 권한을 더할 때 그 사용자들의 권한이 구독자의 새 승인 없이 늘어난다. 집합은 판 올림에서 갱신되고 구독자는 고칠 수 없기 때문이다. 복제본은 갱신되지 않는다.
- 프로필 설정은 설치자가 설치 때 고른 대상에 **새 구성 요소분이 자동 적용**된다.

우리와의 관련: "설치 ≠ 배정"과 "구독자 측 음소거 · 로컬 추가"는 **채택**한다. **공급사가 계속 관리하는 역할(패키지 권한 집합)을 테넌트 사용자에게 직접 배정하는 구조는 두지 않는다**(일부러 다름). 카탈로그의 권장 기본값은 등록 때 테넌트 소유 역할 판으로 **복사**한다. Salesforce의 "복제본은 갱신되지 않음"과 같은 성질이다. 이후 판 올림은 새 행위를 제안할 뿐이다. 설치 때 "Specific Profiles"로 대응을 고르는 화면은 우리 인도 때 "권장 기본값 → 테넌트 역할 대응" 검토 화면의 선례로 **변형**한다.

---

## 9. Kubernetes 집계 ClusterRole

근거: `kubernetes/website` 커밋 `0458d99`(2026-12-01) `content/en/docs/reference/access-authn-authz/rbac.md`, 게시 페이지 [Using RBAC Authorization](https://kubernetes.io/docs/reference/access-authn-authz/rbac/)(판 선택기의 현행은 v1.37).

| 항목 | 내용 | 절 |
|---|---|---|
| 집계 | 컨트롤 플레인의 컨트롤러가 `aggregationRule`이 있는 ClusterRole을 지켜본다. 레이블 선택자에 맞는 다른 ClusterRole의 규칙을 이 역할의 `rules`에 합친다 | Aggregated ClusterRoles |
| 덮어쓰기 | 집계 역할의 `rules`에 손으로 적은 값은 컨트롤 플레인이 덮어쓴다. 바꾸려면 선택되는 쪽 ClusterRole을 바꾸라고 한다. 서버 측 적용에서 `rules`를 적으면 필드 소유 충돌이 난다는 주의가 있다 | 같은 절 caution |
| 자동 추가 | 선택자에 맞는 새 ClusterRole을 만들면 그 규칙이 기존 집계 역할에 더해진다 | 같은 절 |
| 기본 사용자 역할 | `admin` · `edit` · `view`가 집계를 쓴다. 레이블 `rbac.authorization.k8s.io/aggregate-to-admin` · `aggregate-to-edit` · `aggregate-to-view: "true"`를 단 ClusterRole의 규칙이 그 역할들에 들어간다. 예: CRD `CronTab`을 admin · edit에 관리, view에 읽기로 더함 | User-facing roles |
| 자동 보정 | API 서버는 기동 때마다 기본 ClusterRole에 빠진 권한을, 기본 바인딩에 빠진 주체를 채운다. 빼려면 `rbac.authorization.kubernetes.io/autoupdate: "false"` 주석을 단다. RBAC 인가기가 켜져 있으면 기본으로 켜진다 | Auto-reconciliation |
| 권한 상승 방지 | 역할을 만들거나 고치려면 그 역할의 모든 권한을 같은 범위에서 이미 갖고 있거나, `roles` · `clusterroles`에 `escalate` 동사를 받아야 한다 | Restrictions on role creation or update |

확인: 집계는 **자동 부여**다. 모듈(CRD 공급자)이 레이블 하나로 이미 바인딩된 모든 `admin` · `edit` · `view` 사용자에게 새 권한을 준다. 클러스터 관리자의 별도 승인 단계가 없다. D-135가 원하는 것의 **정반대**이므로 따르지 않는다. 반면 **권한 상승 방지 규칙**(자기가 가진 권한까지만 역할에 넣을 수 있다)은 테넌트 관리자의 역할 판 발행에 **채택**한다.

---

## 10. Grafana 플러그인 RBAC

| 항목 | 내용 | 근거 |
|---|---|---|
| 판 | `plugin.json`의 `roles`는 Grafana 9.4.0 이상, 앱 플러그인 RBAC 안내서 전체는 11.6.0 이상이다. 일반 공개(GA) 판은 **[확인 못 함]** | [plugin.json 참조](https://grafana.com/developers/plugin-tools/reference/plugin-json) "Roles", [Implement RBAC in app plugins](https://grafana.com/developers/plugin-tools/how-to-guides/app-plugins/implement-rbac-in-app-plugins) |
| 선언 | 맨 위 `roles` 배열의 항목마다 `role`(`name`, `description`, `permissions[]`(`action`, `scope`))과 `grants`가 있다. **행위는 플러그인 `id`로 시작해야 한다.** 예: `<plugin-id>.patents:read` | 같은 두 문서 |
| 화면 · 경로 | `includes[].action`은 메뉴의 페이지를 보이는 데 필요한 행위다. `routes[].reqAction`은 프록시 경로를 막는다 | 같은 문서 |
| 등록 | 플러그인을 적재할 때 `DeclarePluginRoles`가 역할과 grants를 검증하고 등록한다. 이미 초기화됐으면 카탈로그를 다시 내고 캐시를 비운다. 기본 역할이 바뀌면 DB의 기본 역할 권한을 다시 계산한다 | `grafana/grafana` main `pkg/services/accesscontrol/acimpl/service.go` **[소스 해석, 커밋 미고정]** |
| 역할 이름 | 저장 이름은 접두사 + `<pluginID>:<name>`(소문자, 공백은 하이픈)이다. 조직은 전역(`GlobalOrgID`)이다 | `pkg/services/accesscontrol/pluginutils/utils.go` **[소스 해석, 커밋 미고정]** |
| 자동 부여 | **`grants`에 적은 기본 역할(Viewer · Editor · Admin · Grafana Admin)은 그 역할을 자동으로 받는다.** 안내서 예의 주석이 "Automatically grants this role to users with the Admin role"이다. 소스에서는 상위 기본 역할로도 펼쳐진다(`BuiltInRolesWithParents`) | 안내서 "Defining roles", plugin.json 참조 "Grants", service.go |
| 개별 배정 | "Assigning roles to specific users requires either Grafana Cloud or a Grafana Enterprise license" | 안내서 "Assigning roles" |
| 판 올림 · 제거 | 문서에 없다. 소스로는 적재 때 현재 등록에서 기본 역할 권한을 다시 만든다. 제거된 플러그인의 역할 · 배정은 설정 `cfg.RBAC.PluginsCleanup`에 적은 플러그인만 정리한다 **[소스 해석]**. 정확한 제거 동작은 **[확인 못 함]** | service.go |
| 다중 조직 | 플러그인 역할은 전역 조직으로 등록된다. 일부 기능(`externalServiceAccounts`)은 단일 조직만 지원한다 | utils.go, 안내서 |

우리와의 관련: 선언 형식(플러그인 ID 접두사 행위, 표시 이름 · 설명, 화면 요소에 필요한 행위)은 참고할 만하다. **`grants`는 적재와 동시에 기본 역할에 자동 부여**되므로 그대로 쓰지 않는다. 같은 정보를 우리 카탈로그의 **권장 기본값**(제안)으로 두고, 테넌트 등록 때 관리자가 승인해야만 역할 판에 들어가게 한다.

---

## 11. Backstage 권한 프레임워크

| 항목 | 내용 | 근거 |
|---|---|---|
| 개념 | 권한은 고유 이름과 선택 속성을 가진다. 사용자 정의 **중앙 정책**이 사용자와 권한을 받아 결정을 돌려준다. 플러그인(주로 백엔드)이 그 결정을 집행한다. 객체 단위 검사를 위해 자원과 규칙 개념이 더 있다 | [Concepts](https://backstage.io/docs/permissions/concepts) |
| 선언 | `createPermission({ name: 'todo.list.create', attributes: { action: 'create' } })`. `resourceType`이 있으면 자원 권한이고, 요청에 `resourceRef`를 넘긴다. 권한은 별도 common 패키지로 내보내 프런트엔드와 정책이 함께 쓴다 | [Adding a basic permission check](https://backstage.io/docs/permissions/plugin-authors/02-adding-a-basic-permission-check), [Adding a resource permission check](https://backstage.io/docs/permissions/plugin-authors/03-adding-a-resource-permission-check) |
| 등록 | 백엔드 플러그인이 `coreServices.permissionsRegistry`에 `addPermissions([...])`, `addResourceType({ permissions, rules, getResources })`로 등록한다 | 같은 문서 |
| 규칙 · 조건 | `createPermissionRule`(`name`, `description`, `resourceRef`, `paramsSchema`, `apply`, `toQuery`). 조건부 결정이 오면 그 자원을 가진 플러그인이 조건을 적용한다. DB 질의로 바꿀 수도 있다 | 같은 문서, Concepts |
| 결정 | `AuthorizeResult = DENY · ALLOW · CONDITIONAL`. 조건은 `allOf` · `anyOf` · `not`으로 조합한다 | `backstage/backstage` master `plugins/permission-common/src/types/api.ts` **[커밋 미고정]** |
| 정책 | `handle(request, user?) → PolicyDecision`. **TypeScript 코드로 쓴다.** 스캐폴드 정책은 모든 요청을 허용한다. 프레임워크를 켜지 않으면 엔드포인트는 보호되지 않는다 | [Writing a policy](https://backstage.io/docs/permissions/writing-a-policy), [Overview](https://backstage.io/docs/permissions/overview) |
| 메타데이터 | `createPermissionIntegrationRouter`가 `GET /.well-known/backstage/permissions/metadata`(`{permissions, rules}`)와 `POST .../apply-conditions`를 연다 | master `plugins/permission-node/src/integration/createPermissionIntegrationRouter.ts` **[소스 해석, 커밋 미고정]** |
| 다중 테넌트 | 읽은 문서에 테넌트 개념이 없다 **[확인 못 함: 부재]** | — |

우리와의 관련: "플러그인이 선언 · 등록하고 중앙이 결정한다"는 분리와 **선언 목록을 잘 알려진 경로로 공개**하는 방식은 **변형**해 쓴다(카탈로그 조회 API). 자원 쪽 조건을 플러그인이 질의로 바꾸는 CONDITIONAL은 목록 집행의 한 방식이다. 그러나 정책을 코드로 쓰고 테넌트가 없으며 기본이 모두 허용인 점은 우리와 다르다. 우리 역할 판은 데이터이고, 테넌트마다 따로이며, 기본은 거부다.

---

## 12. AWS Service Authorization Reference

| 항목 | 내용 | 근거 |
|---|---|---|
| 공식 JSON | 있다. 서비스 목록 `https://servicereference.us-east-1.amazonaws.com/`, 서비스별 `/v1/<service>/<service>.json`(예: `/v1/s3/s3.json`), `/v1/global-condition-keys.json`, SDK 대응 `/v1/mapping.json`. 변경 반영은 최대 24시간 걸린다. 예시 파일의 `"Version"`은 `"v1.5"` | [Simplified AWS service information for programmatic access](https://docs.aws.amazon.com/service-authorization/latest/reference/service-reference.html)(페이지 날짜 없음) |
| 최상위 필드 | `Name`, `ServiceName`, `Actions`, `ConditionKeys`, `Operations`, `Resources`, `Version` | 같은 문서 |
| 행위 필드 | `Name`, `ActionConditionKeys`, `Annotations.Properties`, `Resources[].Name`, `SupportedBy` | 같은 문서 |
| 행위 속성 | `IsDataPlane`, `IsList`, `IsPermissionManagement`, `IsTaggingOnly`, `IsWrite`(불리언). 서로 배타적이지 않고 모두 false일 수 있다. `IsDataPlane`은 CloudTrail 이벤트 분류에서 나온다 | 같은 문서 "Additional field definitions" |
| 자원 · 조건 키 | 자원: `Name`, `ARNFormats`. 조건 키: `Name`, `Types`. 연산: `Name`, `AuthorizedActions`, `SDK` | 같은 문서 |
| 사람용 표 | 행위 표의 "Access level"은 List · Read · Write · Permissions management · Tagging이다. 필수 자원은 `*`로 표시한다 | [Actions, resources, and condition keys](https://docs.aws.amazon.com/service-authorization/latest/reference/reference_policies_actions-resources-contextkeys.html) |
| 대응 | JSON의 불리언과 사람용 Access level이 정확히 대응하는지는 **[확인 못 함]** | — |

우리와의 관련: AWS 목록은 서비스(=모듈)마다 **행위 · 자원 유형 · 조건 키를 기계 판독 형식으로 공개하는 카탈로그 내용**의 가장 큰 공식 사례다. 행위마다 붙는 분류(목록 · 쓰기 · 권한 관리 · 태그)는 우리 카탈로그의 위험도 · 화면 분류 · 감사 등급에 바로 쓸 수 있다. 특히 `IsPermissionManagement`는 역할 모델 §6 "권한 편집 · 위임은 별도 행위"와 맞는다. 형식(이름 · 필드)은 그대로 쓰지 않고 항목만 빌린다(**변형**). 테넌트 등록 · 배정 절차는 이 목록과 관계가 없다.

---

## 13. Cedar 스키마와 Amazon Verified Permissions

| 항목 | 내용 | 근거 |
|---|---|---|
| 언어 판 | 문서는 "Version 4.6 of the Cedar policy language"의 참조다 | [docs.cedarpolicy.com](https://docs.cedarpolicy.com/) |
| 형식 | 사람이 읽는 Cedar 형식과 JSON 형식 둘이고 서로 바꿀 수 있다(CLI) | [Schema](https://docs.cedarpolicy.com/schema/schema.html) |
| 이름 공간 | `::`로 구분한다. 다른 이름 공간을 참조할 때는 전체 이름을 쓴다 | 같은 문서 |
| `entityTypes` | 부모 유형(`memberOfTypes`), `shape`(속성. 기본은 필수) | 같은 문서 |
| `actions` | 행위 묶음 소속(`memberOf`), `appliesTo`(`principalTypes` · `resourceTypes`), 문맥 `context` 모양 | 같은 문서 |
| 검증 | 스키마로 정책의 잘못된 엔터티 · 속성 참조를 잡는다. 스키마를 바꾸면 전에 통과한 정책이 무효가 될 수 있으니 검토하라고 한다 | 같은 문서 |
| AVP 스키마 | 선택이지만 권장한다. 정책 저장소마다 하나다. `put-schema`로 `cedarJson`을 넣고, 만들거나 덮어쓴다 | [AVP Schema](https://docs.aws.amazon.com/verifiedpermissions/latest/userguide/schema.html) |
| 검증 모드 | STRICT · OFF(`UpdatePolicyStore`의 `ValidationSettings`). STRICT면 새로 만들거나 고치는 정책을 검증한다. "Previously created policies do not get re-validated." `PutSchema`가 기존 정책을 깨면 거절되는지는 **[확인 못 함]** | [Policy validation mode](https://docs.aws.amazon.com/verifiedpermissions/latest/userguide/policy-validation-mode.html) |
| 다중 테넌트 | 공유 정책 저장소와 테넌트별 정책 저장소 두 방식이다. 테넌트별 저장소는 격리가 기본이고, 탈퇴는 저장소 삭제다. 대신 전역 정책 · 스키마를 모든 저장소에 복제하고 동기화해야 한다. 테넌트별 정책이 필요 없고 신원 원천이 하나면 공유 저장소를 권한다 | [Multi-tenancy considerations](https://docs.aws.amazon.com/verifiedpermissions/latest/userguide/design-multi-tenancy-considerations.html) |

우리와의 관련: Cedar 스키마는 "**자원 유형 · 행위 · 행위가 적용되는 유형**"을 선언하는 깔끔한 내용 모델이다. `appliesTo`(행위 → 자원 유형)와 `memberOfTypes`(부모 · 컨테이너)는 우리 메타데이터 항목에 빌려 쓴다(**변형**). 본문 엔진은 OpenFGA로 정했으므로(D-135) Cedar 정책 언어는 쓰지 않는다. AVP의 테넌트별 저장소 방식은 우리 "테넌트마다 OpenFGA 인스턴스"와 같은 선택이다. AVP가 적은 비용(전역 스키마 복제 · 동기화)이 우리에게도 같이 온다(§17 R9). 우리는 그것을 "인도 때 등록 · 판 올림은 테넌트 절차"로 의도적으로 받아들인다.

---

## 14. 선택 항목

### 14.1 Odoo(문서 18.0)

- `ir.model.access` 열은 `name`, `model_id`, `group_id`, `perm_create` · `perm_read` · `perm_write` · `perm_unlink`다. `group_id`가 비면 모든 사용자에게 적용된다. 권한은 그룹 사이에서 더해진다([Security](https://www.odoo.com/documentation/18.0/developer/reference/backend/security.html)).
- `res.groups`는 `name`, `category_id`, `implied_ids`, `comment`다. `implied_ids`는 "이 그룹과 함께 사용자에게 줄 다른 그룹"이다. 레코드 규칙 `ir.rule`은 그룹이 없으면 전역이다(같은 문서).
- 모듈을 설치할 때 그 모듈의 그룹이 기존 사용자에게 자동으로 붙는지는 **[확인 못 함]**. 모듈 데이터가 `implied_ids`로 기본 그룹에 연결하는 관행이 있는지도 확인하지 않았다.

### 14.2 Keycloak 자원 서버 설정 JSON

자원 서버 설정을 JSON으로 내보내고 가져온다. 내용은 보호 자원과 범위, 정책, 권한이다(26.8.2 `resource-server-import-config.adoc`). 정확한 키 이름(`ResourceServerRepresentation` 필드)은 **[확인 못 함]**. 이 JSON은 **정책과 권한(허가)까지** 담는다. "선언"과 "부여"를 한 파일에 섞는다는 점에서 우리 카탈로그(선언만)와 다르다.

---

## 15. 비교표

| 대상 | 선언 주체 · 형식 | 등록 시점 · 주체 | 배정 주체 | 테넌트 단위 | 새 권한 자동 부여 | 제거 |
|---|---|---|---|---|---|---|
| AuthZEN 1.0 | (정하지 않음) | (정하지 않음) | (정하지 않음) | PDP 메타데이터 단위 | — | — |
| UMA 2.0 | 자원 서버 · JSON 자원 설명 | 런타임, 자원 서버가 PAT로 | 정책 · 동의(범위 밖) | 권한 서버 · 소유자 | 정하지 않음 | DELETE |
| Keycloak | 자원 서버 · 관리자 | 런타임(원격 관리 켤 때) 또는 콘솔 | 관리자의 정책 · 권한 | realm | 없음(Enforcing) | DELETE |
| RFC 9396 | API · type 정의 | 범위 밖 | AS(토큰 발급) | AS | — | — |
| OpenFGA 모듈 | 팀 · `.fga` 모듈 | 모델 쓰기(새 불변 판) | 튜플 쓰기 | 저장소 | 튜플로는 없음. 재작성 규칙으로는 가능 | 다음 판에서 뺌(튜플 처리 [확인 못 함]) |
| Entra | 게시자 · `appRoles` | 테넌트 동의(서비스 주체 생성) | 테넌트 관리자 | 테넌트 | 근거 없음(배정은 명시) | `isEnabled=false` 뒤 삭제 |
| Salesforce | 공급사 · 권한 집합 · 사용자 정의 권한 | 설치 · 판 올림 | 구독자 관리자 | 조직 | 설치만으로는 없음. 이미 배정한 패키지 권한 집합은 판 올림이 넓힘. 프로필 설정은 새 구성 요소분 자동 | 빼도 구독자 조직에 남음 |
| Kubernetes | CRD 공급자 · 레이블 붙은 ClusterRole | 객체 생성 즉시 | (기존 바인딩) | 클러스터 | **예(집계)** | 객체 삭제 |
| Grafana | 플러그인 · `plugin.json roles` | 플러그인 적재 | `grants` 자동 + Enterprise 관리자 | 전역 조직 | **예(`grants`)** | 설정한 플러그인만 정리 |
| Backstage | 플러그인 · `createPermission` | 백엔드 기동(레지스트리) | 정책 코드 | 없음 | 정책에 달림 | — |
| AWS SAR | AWS · JSON 목록 | (목록일 뿐) | IAM 정책 작성자 | 계정 | — | — |
| Cedar / AVP | 앱 개발자 · 스키마 | `PutSchema` | 정책 작성자 | 정책 저장소 | — | 스키마 덮어쓰기 |
| Liferay(앞선 조사) | 모듈 · XML | 배포 즉시, 모든 회사 | 회사 관리자 + XML 기본값 자동 | 행위 전역, 허용 회사별 | 기존 역할은 아님. 시스템 역할 "이름 행"에는 기본값 자동 | 자동 삭제 없음 |

---

## 16. OpenSphere 종합(사실 기반 권고, 명세는 따로)

표기: **채택**(그대로) · **변형**(뜻은 따르되 모양을 바꿈) · **일부러 다름**(이유 있음).

### 16.1 카탈로그 내용 형식

권고: 서명된 패키지 안에 **두 파일**을 둔다. 둘 다 스토어 서명 범위 안에 있다.

1. **권한 구조 본문 = OpenFGA 모듈 파일**(`<패키지>.fga`, `module <패키지 이름 공간>`). 본체가 테넌트의 등록 목록으로 `fga.mod`를 만들어 조합한다.
2. **메타데이터 = 우리 JSON**(`permission-catalog.json`). JSON Schema로 판정한다(RFC 9396 §11.3이 JSON Schema 사용을 허용하는 것과 같은 결).

**본문 규칙(우리 검사기가 강제)** — OpenFGA 조합기는 이 규칙을 검사하지 않는다(§6.3).

| # | 규칙 | 근거 |
|---|---|---|
| M1 | 패키지가 정의하는 타입은 모두 `<이름 공간>.<타입>`이다(예: `board.post`). 타입 패턴이 점을 허용한다 | §6.3 타입 전역 · RFC가 접두사를 개발자에게 맡김 |
| M2 | `extend type`은 호스트가 연 **확장 지점**(예: `tenant`, `site`, `organization`)에만 쓴다. 더하는 관계 이름은 `<이름 공간>_`로 시작한다. 관계 이름은 50자 이내다 | §6.3 확장 관계가 원래 타입의 이름 공간을 공유함 · 50자 한도 |
| M3 | 조건 이름도 `<이름 공간>_`로 시작한다. 패키지당 조건 수에 예산을 둔다. 모델 전체가 25개 한도다 | §6.3 조건 전역 · `max_pairs = 25` |
| M4 | 새 **행위 관계**는 역할 튜플(`[role#assignee]` 같은 직접 관계)로만 채울 수 있다. 호스트 **역할 관계**(예: `admin`)를 재작성 규칙으로 참조해 기존 역할에 묶지 못한다. 구조 관계(부모 · 소속 · 소유자)는 허용 목록으로만 참조한다 | §6.5 재작성 규칙에 의한 자동 부여 |
| M5 | 다른 패키지의 타입 · 관계 참조는 메타데이터에 의존성으로 선언된 것만 허용한다 | §6.3 소유를 강제하지 않음 |
| M6 | 타입 수와 본문 크기 예산을 둔다. 서버 기본 한도는 타입 100개, 256 KiB다 | §6.3 서버 한도 |

**메타데이터 항목(빌려 온 곳)**

| 항목 | 뜻 | 빌려 온 곳 | 판단 |
|---|---|---|---|
| `catalogVersion`, `digest`, `coreContract` | 카탈로그 판, 내용 해시, 호환 본체 계약 판 | Liferay 조사 §11(digest 멱등), AWS `Version` | 변형 |
| `namespace` | 패키지 이름 공간. M1 ~ M3의 접두사 | RFC 9396 §2.1 충돌에 강한 이름 공간, Grafana "행위는 플러그인 ID로 시작" | 채택 |
| `resourceTypes[]`: `id`, `fgaType`, `parent`(컨테이너 유형), `displayName`(ko · en), `ownerSemantics` | 자원 유형 | Cedar `entityTypes` · `memberOfTypes`, Liferay 뿌리 모델 자원 | 변형 |
| `actions[]`: `id`(`<ns>.<자원>.<동사>`), `fgaRelation`, `appliesTo`(자원 유형), `displayName`(ko · en), `description` | 행위 | Cedar `actions.appliesTo`, Entra `value` · `displayName` · `description`, Backstage `name` · `attributes.action` | 변형 |
| `actions[].class` | `list` · `read` · `write` · `permissionManagement` · `tagging` 같은 분류(불리언 여럿) | AWS `IsList` · `IsWrite` · `IsPermissionManagement` · `IsTaggingOnly` | 변형 |
| `actions[].risk` | 위험도(낮음 · 보통 · 높음). 높음이면 등록 · 역할 판 발행 때 2인 승인 대상 | (새로 정함) `class`에서 기본값 유도 | 우리 것 |
| `actions[].guestUnsupported` | 외부 · 익명에게 절대 줄 수 없는 행위 | Liferay `guest-unsupported` | 채택 |
| `recommendedDefaults[]` | 권장 기본값. 예: "업무 공간 구성원에게 읽기". **제안일 뿐이며 등록 때 관리자가 승인한 것만 테넌트 역할 판에 복사**한다 | Liferay `*-defaults`, Grafana `grants`, Salesforce 프로필 설정 | 일부러 다름(자동 아님) |
| `enforcement` | 행위 · 자원 유형별로 지원하는 집행 방식을 신고한다. 단건(Check), 목록(Resource Search), 총개수, 검색 색인, 내보내기. 신고하지 않은 경로는 보장한다고 표시하지 않는다 | Liferay 조사 P6, 역할 모델 §6, AuthZEN §8 | 우리 것 |
| `deprecated` · `replacedBy` | 폐기 예정 표시와 대체 행위 | Entra `isEnabled=false` 선행 | 채택(단계) |
| `migrations[]` | 이전 제안. 예: "행위 A를 가진 역할에 B 추가 제안". 테넌트 승인 뒤에만 새 역할 판으로 적용 | Liferay UpgradeProcess, OpenFGA 관계 이름 바꾸기 절차 | 변형 |
| `dependsOn[]` | 참조하는 다른 패키지 이름 공간과 판 범위 | M5 | 우리 것 |

예시(설명용, 필드 이름은 명세에서 확정한다):

```json
{
  "namespace": "board",
  "catalogVersion": "1.2.0",
  "coreContract": "govern-catalog/v1",
  "resourceTypes": [
    { "id": "board.post", "fgaType": "board.post", "parent": "site",
      "displayName": { "ko": "게시글", "en": "Post" } }
  ],
  "actions": [
    { "id": "board.post.delete", "fgaRelation": "board_can_delete",
      "appliesTo": ["board.post"], "class": { "write": true },
      "risk": "high", "guestUnsupported": true,
      "displayName": { "ko": "게시글 삭제", "en": "Delete post" },
      "enforcement": { "check": true, "list": false } }
  ],
  "recommendedDefaults": [
    { "action": "board.post.read", "suggestedFor": "SITE_MEMBER" }
  ]
}
```

### 16.2 등록 절차

| 단계 | 하는 일 | 권한 효과 | 선례 | 판단 |
|---|---|---|---|---|
| ① 게시 관문 | 스토어가 서명 · JSON Schema · M1 ~ M6을 검사한다. **호스트 핵심 모듈 + 이 패키지만** 조합해 본다(`TransformModuleFilesToModel`) | 없음 | Liferay 조사 §11 "게시 관문 판정", RAR §5 "알 수 없는 것 거절" | 변형 |
| ② 설치 | 플랫폼이 카탈로그 판을 보관한다 | 없음 | Entra 응용 객체(홈 테넌트), Salesforce 설치(배정 없음) | 채택 |
| ③ 테넌트 등록(인도 때 또는 명시 요청) | 테넌트 Govern 본체가 그 테넌트의 등록 목록 + 새 카탈로그로 `fga.mod`를 만들어 조합한다. 이미 등록된 패키지들과 충돌이 없는지 검사한다. `WriteAuthorizationModel` → 새 모델 ID. 원장에 `(카탈로그 digest, 모델 ID, 승인자)`를 기록한다. 이후 모든 판정에 그 모델 ID를 고정해 넘긴다 | **없음**(새 관계에 튜플이 없음, M4) | Entra 동의 → 서비스 주체, Keycloak "원격 관리" 스위치, OpenFGA "모델 ID 고정 권장" | 채택 |
| ④ 권장 기본값 검토 | 관리자가 `recommendedDefaults`를 테넌트 역할에 대응시켜 본다. 승인한 것만 **새 역할 판**으로 발행한다. 발행하는 사람은 자기가 가진 행위까지만 넣을 수 있다 | 승인분만 | Salesforce "Specific Profiles" 대응, Kubernetes 권한 상승 방지 | 변형 · 채택 |
| ⑤ 배정 | 테넌트 관리자가 주체 · 문맥에 역할 판을 배정한다(역할 모델 §3) | 배정분 | Entra Users and groups, Salesforce 구독자 배정 | 채택 |
| ⑥ 판 올림 | 새 카탈로그 판과 등록된 판의 차이를 계산한다. 새 행위는 ③처럼 모델에만 들어가고 **기존 역할 판은 그대로**다. `migrations` 제안은 ④처럼 승인해야 적용한다 | 없음(제안만) | Liferay(기존 허용 불변), Salesforce 복제본 불변 | 채택(강화) |
| ⑦ 폐기 · 제거 | 행위에 `deprecated`를 단다. 화면에서 새로 넣지 못하게 한다(Entra 비활성 역할은 배정 불가). 그 행위를 참조하는 발행 역할 판이 없어지면 다음 모델 판에서 뺀다. 남은 튜플은 원장에서 다시 계산해 지운다. 패키지 제거는 테넌트 등록이 남아 있으면 거절한다 | 줄어듦(명시 절차) | Entra `isEnabled=false` → 삭제, Liferay P2(잔존 허용) 반면교사 | 변형 |

### 16.3 질의 API(AuthZEN 맞춤)

| 항목 | 권고 | 근거 | 판단 |
|---|---|---|---|
| 모양 | 본체가 모듈(PEP)에 AuthZEN 1.0의 Evaluation · Evaluations · Subject/Resource/Action Search를 낸다. 발견은 테넌트별 `/.well-known/authzen-configuration` | §2(최종 명세) | 채택 |
| 엔진 연결 | 본체가 OpenFGA **네이티브** API(Check · BatchCheck · ListObjects · ListUsers)로 번역한다. 원장의 모델 ID를 항상 넘긴다. OpenFGA의 AuthZEN 엔드포인트를 모듈에 직접 열지 않는다 | §6.6(실험, 페이지 나누기 없음, 문맥 튜플 미지원). 본체가 필수 금지 합성 · 판정 기록을 해야 함(역할 모델 §5) | 변형 |
| Action Search | 카탈로그의 `appliesTo`로 후보 행위를 좁힌 뒤 평가한다 | §6.6(OpenFGA는 모든 관계를 평가) | 변형 |
| Resource Search | 카탈로그에 `enforcement.list: true`로 신고한 유형만 지원한다. 페이지 나누기는 본체가 맡는다 | AuthZEN §8.2, OpenFGA AuthZEN 한계 | 변형 |
| 카탈로그 조회 | AuthZEN에는 없다. 등록된 카탈로그 목록과 행위 메타데이터를 내는 우리 API를 따로 둔다 | Backstage `/.well-known/backstage/permissions/metadata`, AWS 서비스 참조 JSON, RFC 9728 `authorization_details_types_supported` | 변형 |

### 16.4 일부러 따르지 않는 것

| 따르지 않는 것 | 이유 |
|---|---|
| Kubernetes 집계(`aggregate-to-*` 레이블)와 기본 역할 자동 보정 | 모듈 하나가 기존 역할 사용자 전체에게 승인 없이 권한을 준다(§9). D-135 위반 |
| Grafana `grants`의 적재 시 자동 부여 | 같은 이유(§10). 정보만 권장 기본값으로 받는다 |
| Liferay XML 기본값의 전 회사 자동 기록 | 앞선 조사 P10 · §11 |
| Salesforce 패키지 권한 집합을 테넌트 사용자에게 직접 배정하는 구조 | 공급사 판 올림이 이미 배정된 사용자의 권한을 넓힌다(§8.3). 권장 기본값은 테넌트 소유 판으로 복사한다 |
| Salesforce 프로필 설정의 새 구성 요소분 자동 적용 | 설치 선택만으로 이후 판 올림에도 자동 적용된다(§8.2) |
| Backstage의 코드 정책 · 기본 모두 허용 | 역할 판은 데이터, 기본은 거부(역할 모델 §5) |
| UMA · Keycloak 자원 등록 API를 카탈로그 등록에 쓰기 | 인스턴스 · 소유자 단위다(§3.3). Keycloak 설정 JSON은 선언과 허가를 섞는다(§14.2) |
| 확장 관계 이름 · 조건 이름의 무접두 사용 | OpenFGA 전역 이름 공간(§6.3). 패키지끼리 충돌한다 |

---

## 17. 열린 위험

| # | 위험 | 근거 | 대응 방향(설계에서 정함) |
|---|---|---|---|
| R1 | **조합기가 소유 · 이름 공간 · 자동 부여를 검사하지 않는다.** 어느 패키지든 핵심 타입을 확장하거나 역할 관계에 묶을 수 있다 | §6.2 · §6.3 · §6.5 | M1 ~ M5 검사기를 게시 관문과 테넌트 등록에 둘 다 둔다 |
| R2 | **패키지 하나의 충돌이 테넌트 모델 전체 등록을 막는다.** 조합 오류가 하나라도 있으면 모델이 만들어지지 않는다 | §6.3 오류 처리 | 등록 전 "현재 등록 목록 + 후보" 사전 조합. 실패하면 그 패키지만 거절하고 현재 모델 판은 유지 |
| R3 | **한도:** 타입 100개 · 256 KiB(설정 가능), 조건 25개(proto 고정), 관계 · 모듈 이름 50자 | §6.3 | 패키지별 예산. 테넌트당 등록 패키지 수 상한과 서버 설정을 명세에 적는다 |
| R4 | **모델 판 누적.** 등록 · 판 올림마다 새 판이 쌓인다. 1.23.0 이전 PostgreSQL에서는 판 이력이 길수록 ID 없는 요청이 느려졌다 | §6.4 | 항상 모델 ID를 넘긴다. 엔진 판 하한을 1.23.0으로 검토 |
| R5 | **제거 시 튜플.** 관계 · 타입을 뺀 새 모델을 쓸 때 남은 튜플이 어떻게 되는지(쓰기 거절, 조용히 남음, 판정 영향) | **[확인 못 함]** | 원장 기준 재투영으로 지운 뒤 모델에서 빼는 순서를 명세하고 격리 E2E로 확인 |
| R6 | **동시 등록.** 두 등록이 동시에 모델을 쓰면 나중 것이 "최신 판"이 된다. `WriteAuthorizationModel`에 이전 판 조건(compare-and-swap)이 있는지 | **[확인 못 함]** | 테넌트 원장에서 등록을 직렬화하고, 원장에 기록된 모델 ID만 쓴다 |
| R7 | **AuthZEN 엔진 지원이 실험.** API가 바뀔 수 있다. 페이지 나누기 · 문맥 튜플이 없다 | §6.6 | 본체가 번역 계층을 갖는다(§16.3) |
| R8 | **판 올림의 의미 변화.** 관계 이름 바꾸기는 튜플 복사 이전이 필요하다. 같은 행위 ID인데 의미가 바뀌는 판 올림은 감지하기 어렵다 | §6.4 | 행위 ID는 의미가 바뀌면 새 ID. `replacedBy`와 이전 제안으로만 옮긴다 |
| R9 | **테넌트마다 따로 등록하는 비용.** 공통 패키지의 판 올림을 테넌트마다 승인해야 한다 | AVP 테넌트별 저장소의 복제 · 동기화 비용(§13) | 의도한 비용이다(D-135). 등록 대기 현황 화면이 필요 |
| R10 | **패키지 사이 의존.** B가 A의 타입을 참조하면 A를 제거 · 판 올림할 때 B가 깨진다 | §6.3(전역 참조 허용) | `dependsOn` 선언 · 역참조 검사 · 제거 거절 |
| R11 | **비활성 행위의 잔존 효과.** Entra는 비활성 역할의 기존 배정이 토큰에 계속 나온다 | §7 | 폐기 예정은 "새로 넣기 금지"일 뿐 효과는 남는다는 점을 화면에 표시. 실제 제거는 R5 절차 |
| R12 | **선언과 집행의 차이.** 카탈로그에 행위가 있어도 모듈이 질의하지 않으면 집행되지 않는다 | Liferay 조사 P11 | `enforcement` 신고와 수용 시험(단건 · 목록 · 총개수 · 검색 · 내보내기) |

---

## 18. 확인하지 못한 것

| # | 항목 | 상태 |
|---|---|---|
| U1 | OpenFGA에서 관계 · 타입을 뺀 새 모델 판을 쓸 때 기존 튜플의 처리 | 문서 · 소스에서 찾지 못함 |
| U2 | OpenFGA `WriteAuthorizationModel`의 동시성 조건(이전 판 조건) | 확인하지 않음 |
| U3 | OpenFGA AuthZEN 지원이 1.12.0과 1.13.0 중 실제로 어느 판에 들어갔는지 | CHANGELOG 두 항목에 같은 문장. 태그별 코드는 비교하지 않음 |
| U4 | Entra에서 응용 객체에 새로 더한 앱 역할이 기존 고객 테넌트 서비스 주체에 나타나는 시점 · 장치 | 공식 문서 두 곳이 어긋남(§7) |
| U5 | Entra에서 새 응용 권한이 고객 테넌트의 재동의를 요구한다는 명시 문장 | 찾지 못함 |
| U6 | Salesforce HTML 문서 원문. PDF 판으로 대신함 | 403 |
| U7 | Salesforce에서 패키지 권한 집합 판 올림이 이미 배정된 사용자에게 바로 효과를 낸다는 문서의 직접 문장 | 표("판 올림에서 갱신", "구독자 편집 불가")에서 도출 |
| U8 | Grafana 플러그인 RBAC의 GA 판, 판 올림 · 제거 동작 | 문서에 없음. 소스는 main(커밋 미고정)으로만 읽음 |
| U9 | Backstage 패키지 판 번호, 레지스트리가 메타데이터 라우터를 자동으로 다는지 | 확인하지 않음. 소스는 master(커밋 미고정) |
| U10 | AWS JSON의 불리언과 사람용 Access level의 정확한 대응 | 문서에 대응표 없음 |
| U11 | AVP `PutSchema`가 기존 정책을 깨는 스키마를 거절하는지 | 문서에 없음 |
| U12 | AuthZEN 상호 운용의 구현별 검색 API 합격 결과 | 결과 사이트 세부 페이지를 읽지 않음 |
| U13 | INCITS 359-2012 본문 | 유료라 읽지 않음 |
| U14 | Odoo 모듈 설치 시 그룹 자동 부여, Keycloak 설정 JSON의 정확한 키 이름 | 확인하지 않음 |

---

## 19. 근거

**표준**

- AuthZEN: [Authorization API 1.0 Final](https://openid.net/specs/authorization-api-1_0-final.html), [현행 판 URL](https://openid.net/specs/authorization-api-1_0.html), [승인 공지(2026-01-12)](https://openid.net/authorization-api-1-0-final-specification-approved/), [WG 명세 목록](https://openid.net/wg/authzen/specifications/), [상호 운용 공지(2024-05-29)](https://openid.net/authorization-interop-results/), [authzen-interop.net](https://authzen-interop.net/)
- UMA: [UMA 2.0 Federated Authorization(Kantara, 2018-01-07)](https://docs.kantarainitiative.org/uma/wg/rec-oauth-uma-federated-authz-2.0.html)
- Keycloak 26.8.2 문서 소스(접두사 `https://github.com/keycloak/keycloak/blob/26.8.2/docs/documentation/authorization_services/topics/`): [Protection API](https://github.com/keycloak/keycloak/blob/26.8.2/docs/documentation/authorization_services/topics/service-protection-protection-api.adoc), [자원 관리](https://github.com/keycloak/keycloak/blob/26.8.2/docs/documentation/authorization_services/topics/service-protection-resources-api-papi.adoc), [PAT](https://github.com/keycloak/keycloak/blob/26.8.2/docs/documentation/authorization_services/topics/service-protection-whatis-obtain-pat.adoc), [자원 서버 설정](https://github.com/keycloak/keycloak/blob/26.8.2/docs/documentation/authorization_services/topics/resource-server-enable-authorization.adoc), [내보내기 · 가져오기](https://github.com/keycloak/keycloak/blob/26.8.2/docs/documentation/authorization_services/topics/resource-server-import-config.adoc), 게시 문서 [Authorization Services Guide](https://www.keycloak.org/docs/latest/authorization_services/index.html)
- [RFC 9396(2023-05)](https://www.rfc-editor.org/rfc/rfc9396.html), [RFC 9728(2025-04)](https://www.rfc-editor.org/rfc/rfc9728.html)
- [XACML 3.0 core(OASIS Standard, 2013-01-22)](https://docs.oasis-open.org/xacml/3.0/xacml-3.0-core-spec-os-en.html), [NIST RBAC 프로젝트](https://csrc.nist.gov/projects/role-based-access-control), [NIST SP 800-162](https://csrc.nist.gov/pubs/sp/800/162/upd2/final)

**OpenFGA**

- 문서: [Modular Models](https://openfga.dev/docs/modeling/modular-models), [Immutable Authorization Models](https://openfga.dev/docs/getting-started/immutable-models), [Model Migrations](https://openfga.dev/docs/modeling/migrating), [Modeling Roles](https://openfga.dev/docs/best-practices/modeling-roles), [AuthZEN](https://openfga.dev/docs/interacting/authzen). 문서 소스 `openfga/openfga.dev` 커밋 [`fb53597`](https://github.com/openfga/openfga.dev/tree/fb5359796e1e1027985675cfdd2413e6dcbfdf5d)(2026-09-29)
- 서버: [CHANGELOG v1.23.0](https://github.com/openfga/openfga/blob/v1.23.0/CHANGELOG.md), [config.go v1.23.0](https://github.com/openfga/openfga/blob/v1.23.0/pkg/server/config/config.go)
- 언어: `openfga/language` 커밋 `0969b5d`(2026-12-01) [module-to-model.go](https://github.com/openfga/language/blob/0969b5d61152d5bf941a29c87a221e9c571577af/pkg/go/transformer/module-to-model.go), [mod-to-json.go](https://github.com/openfga/language/blob/0969b5d61152d5bf941a29c87a221e9c571577af/pkg/go/transformer/mod-to-json.go)
- API: `openfga/api` 커밋 `c0650ce`(2026-09-28) [authzmodel.proto](https://github.com/openfga/api/blob/c0650ce2169bcb39a72d73841fb531c200e32248/openfga/v1/authzmodel.proto)
- [RFC Modular Models](https://github.com/openfga/rfcs/blob/main/20231212-modular-models.md), [CLI CHANGELOG](https://github.com/openfga/cli/blob/main/CHANGELOG.md)

**제품**

- Entra: [appRole](https://learn.microsoft.com/en-us/graph/api/resources/approle), [servicePrincipal](https://learn.microsoft.com/en-us/graph/api/resources/serviceprincipal), [Apps & service principals](https://learn.microsoft.com/en-us/entra/identity-platform/app-objects-and-service-principals), [앱 역할 추가](https://learn.microsoft.com/en-us/entra/identity-platform/howto-add-app-roles-in-apps), [매니페스트 참조](https://learn.microsoft.com/en-us/entra/identity-platform/reference-microsoft-graph-app-manifest), [권한 · 동의 개요](https://learn.microsoft.com/en-us/entra/identity-platform/permissions-consent-overview), [관리자 동의](https://learn.microsoft.com/en-us/entra/identity/enterprise-apps/grant-admin-consent), [사용자 · 그룹 배정](https://learn.microsoft.com/en-us/entra/identity/enterprise-apps/assign-user-or-group-access-portal), [접근 관리](https://learn.microsoft.com/en-us/entra/identity/enterprise-apps/what-is-access-management)
- Salesforce: [1GP 안내서 PDF(68.0)](https://resources.docs.salesforce.com/latest/latest/en-us/sfdc/pdf/pkg1_dev.pdf), [2GP 안내서 PDF(68.0)](https://resources.docs.salesforce.com/latest/latest/en-us/sfdc/pdf/pkg2_dev.pdf), HTML(자동 요청 차단): [Permission Sets and Profile Settings in Packages](https://developer.salesforce.com/docs/platform/pkg1-dev/guide/distribution-perm-sets-profile-settings.html)
- Kubernetes: [Using RBAC Authorization](https://kubernetes.io/docs/reference/access-authn-authz/rbac/), 소스 [rbac.md @ 0458d99](https://github.com/kubernetes/website/blob/0458d998eb8dec8fccfdf60f993cf87803504d05/content/en/docs/reference/access-authn-authz/rbac.md)
- Grafana: [Implement RBAC in app plugins](https://grafana.com/developers/plugin-tools/how-to-guides/app-plugins/implement-rbac-in-app-plugins), [plugin.json 참조](https://grafana.com/developers/plugin-tools/reference/plugin-json), 소스(main, 미고정) [acimpl/service.go](https://github.com/grafana/grafana/blob/main/pkg/services/accesscontrol/acimpl/service.go), [pluginutils/utils.go](https://github.com/grafana/grafana/blob/main/pkg/services/accesscontrol/pluginutils/utils.go)
- Backstage: [Overview](https://backstage.io/docs/permissions/overview), [Concepts](https://backstage.io/docs/permissions/concepts), [Writing a policy](https://backstage.io/docs/permissions/writing-a-policy), [기본 권한 검사](https://backstage.io/docs/permissions/plugin-authors/02-adding-a-basic-permission-check), [자원 권한 검사](https://backstage.io/docs/permissions/plugin-authors/03-adding-a-resource-permission-check), 소스(master, 미고정) [api.ts](https://github.com/backstage/backstage/blob/master/plugins/permission-common/src/types/api.ts), [createPermissionIntegrationRouter.ts](https://github.com/backstage/backstage/blob/master/plugins/permission-node/src/integration/createPermissionIntegrationRouter.ts)
- AWS: [Simplified AWS service information for programmatic access](https://docs.aws.amazon.com/service-authorization/latest/reference/service-reference.html), [Actions, resources, and condition keys](https://docs.aws.amazon.com/service-authorization/latest/reference/reference_policies_actions-resources-contextkeys.html)
- Cedar · AVP: [Cedar 문서](https://docs.cedarpolicy.com/), [Schema](https://docs.cedarpolicy.com/schema/schema.html), [AVP Schema](https://docs.aws.amazon.com/verifiedpermissions/latest/userguide/schema.html), [Policy validation mode](https://docs.aws.amazon.com/verifiedpermissions/latest/userguide/policy-validation-mode.html), [Multi-tenancy considerations](https://docs.aws.amazon.com/verifiedpermissions/latest/userguide/design-multi-tenancy-considerations.html)
- Odoo: [Security(18.0)](https://www.odoo.com/documentation/18.0/developer/reference/backend/security.html)

조사 방법: 공개 문서와 공개 저장소만 읽었다. 소스는 태그 · 커밋으로 받아 관련 파일만 보았다. Salesforce는 공식 PDF를 로컬에서 텍스트로 바꿔 읽었다. 외부로 보낸 것은 공개 문서 · 저장소 요청뿐이다.
