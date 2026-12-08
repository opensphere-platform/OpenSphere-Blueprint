# Microsoft Entra ID 권한 흐름 조사 v0.1 — 선언 · 수락 · 배정 · 집행 · 생애주기 · 거버넌스

**날짜:** 2026-12-02
**상태:** 조사(설계 아님) — **흐름 참고(D-136)**. 기준은 [OS Govern의 목표와 층 구조](../specs/OS-GOVERN-GOAL-AND-IGA-BASE-v0.1.md)의 목표와 능력 목록이다. 이 문서로 바뀌는 결정은 없다. OS Govern 등록 · 소유 설계 v0.1의 입력이다.
**근거:** D-135(OS Govern 본체는 우리가 만드는 최소 본체, 판단 엔진은 OpenFGA, 정본은 하나, 새 행위는 기존 역할에 자동 부여하지 않음). 소유자 요청: "모듈이 권한을 선언 → 테넌트가 받아들임 → 테넌트 관리자가 배정 → 집행 → 생애주기 → 거버넌스" 전체 흐름을 꿰는 참고를 하나 정한다. Entra ID(와 Entra ID Governance)를 그 참고로 본다. 모듈 안의 자원 · 행위 모델링은 Liferay, 판단 엔진은 OpenFGA가 보완한다.
**작성:** Claude
**앞선 조사:** [모듈 권한 카탈로그 표준 · 제품 검증 조사 v0.1](PERMISSION-CATALOG-STANDARDS-STUDY-v0.1.md)(이하 "표준 조사") §7 · §16, [Liferay 모듈 권한 소스 조사 v0.1](LIFERAY-MODULE-PERMISSION-STUDY-v0.1.md), [OS Govern 역할 · 권한 모델 v0.1](../specs/OS-GOVERN-ROLE-PERMISSION-MODEL-v0.1.md)(이하 "역할 모델"), [OS Govern 제공 프로파일 v0.1](../specs/OS-GOVERN-ASSEMBLY-PROFILES-v0.1.md)(이하 "제공 프로파일"), [공지 게시판 서비스 어셈블리 v0.1](../specs/NOTICE-BOARD-ASSEMBLY-v0.1.md)

**읽는 법**

- 근거는 Microsoft 공식 공개 자료뿐이다. Microsoft Learn의 Entra 문서, Microsoft Graph API 참조, Partner Center 문서를 읽었다. 비공식 Q&A는 **[비공식]** 으로 따로 표시했고 결론의 근거로 쓰지 않았다.
- 표의 링크 글자는 짧은 열쇠다(예: `AOSP §Consequences`). 열쇠마다 URL · `ms.date` · `updated_at`을 §13에 모았다. `ms.date`는 문서가 적은 검토일이고 `updated_at`은 게시 시각이다. 둘이 크게 다를 수 있다.
- **[어긋남]** 은 공식 문서끼리 맞지 않는 곳이다. **[확인 못 함]** 은 공식 근거를 찾지 못한 것이다. **[추론]** 은 문서 문장에서 끌어낸 해석이다. 추측으로 메우지 않았다.
- 모든 문서는 2026-12-02에 읽었다. 실행 · 실증은 하지 않았다.
- 우리 쪽 근거는 이 저장소 문서와 Backbone main `1c570039`의 `docs/osr/TENANT-APPROVAL.md`(이하 "승인 문서"), `products/tenant-portal/sql/governance.sql`이다.

---

## 0. 핵심 결론

| 단계 | Entra가 실제로 하는 일 | OpenSphere에 주는 것 |
|---|---|---|
| 1 선언 | 게시자가 홈 테넌트의 **응용 객체**에 `appRoles`(응용 권한 · 사용자 역할)와 `api.oauth2PermissionScopes`(위임 범위)를 선언한다. 남의 API에 필요한 권한은 `requiredResourceAccess`로 적는다. 정의는 GUID `id`로 식별하고, 응용 · 서비스 주체당 700개가 한도다 | 서명된 패키지 카탈로그 = 응용 객체(**채택**). 우리 카탈로그는 데이터만 싣는다(D-132) |
| 2 수락 | 고객 테넌트의 사용자나 관리자가 **동의**하면 그 테넌트에 **서비스 주체**가 생긴다. 위임 권한 동의는 `oAuth2PermissionGrant`, 응용 권한 동의는 `appRoleAssignment`로 남는다. 응용 권한은 관리자만 동의할 수 있다 | 테넌트 등록 기록 = 서비스 주체(**채택**). 관리자 동의 = 범위 넓히기 수락(**변형**: 우리는 두 서명) |
| 3 배정 | 테넌트 관리자가 사용자 · 그룹 · 서비스 주체에게 앱 역할을 배정한다(`appRoleAssignedTo`). 그룹 배정은 P1/P2가 필요하고 **중첩 그룹은 안 된다**. 새 역할을 누군가에게 자동 배정하는 장치는 없다 | 배정은 명시 객체(**채택**). 우리 배정은 역할 판 · 문맥 · 기간까지 묶는다(**변형**) |
| 4 집행 | 토큰의 `roles`(배정된 앱 역할) · `scp`(위임 범위)를 **앱이** 검사한다. 조건부 액세스는 토큰 발급 때 자원(앱) 단위로 평가한다. 자원 인스턴스 단위 권한은 앱 몫이라고 Microsoft가 직접 적는다 | 토큰에 세부 행위를 싣지 않는다. 판정은 PDP(OpenFGA)로(**일부러 다름**, §9.3) |
| 5 생애주기 | 역할을 지우려면 `isEnabled=false`가 먼저다. 비활성 역할은 새로 배정할 수 없지만 기존 배정은 토큰에 계속 나온다. 응용 객체 · 서비스 주체는 지우면 30일 동안 복원할 수 있다. 새로 **요청하는** 권한은 고객의 재동의가 있어야 효과가 난다 | 행위 폐기 단계(**채택**). 새 카탈로그 판 등록은 테넌트의 명시 절차(**채택 · 강화**) |
| 5 시점 | 응용 객체에 새로 더한 앱 역할이 **기존 고객 테넌트의 서비스 주체에 나타나는 시점은 공식 문서로 확정할 수 없다.** 공식 문서 다섯 곳이 서로 다르게 말하고, 가장 구체적인 문장은 "동기화는 즉시도 연속도 아니다"다(§6.1) | **반면교사.** 우리는 암묵 전파를 두지 않고 판 등록을 테넌트 절차로 둔다 |
| 6 거버넌스 | 엔타이틀먼트 관리: **카탈로그**(자원과 위임된 소유자)와 **액세스 패키지**(자원 역할 묶음 + 정책: 요청 대상 · 최대 3단계 승인 · 만료 · 접근 검토 · 직무 분리). 그 밖에 접근 검토, 수명 주기 워크플로, PIM, 감사 로그가 있다 | 카탈로그 ↔ OS Govern 레지스트리(**변형**), 액세스 패키지 ↔ 제공 프로파일(**변형**), 검토 · PIM ↔ 뒤의 기능 |
| 7 다중 테넌트 | 게시자가 고객 테넌트에 동의를 밀어 넣는 공식 경로는 찾지 못했다. 테넌트마다 따로 동의한다. GDAP · 테넌트 간 액세스 설정은 테넌트 관리자가 명시로 연다 | "플랫폼은 공급, 테넌트가 다스림" 원칙과 같다(**채택**) |

한 줄 결론: **Entra는 우리 등록 · 배정 흐름의 참고로 쓸 수 있다.** 선언(응용 객체)과 수락(서비스 주체)이 다른 객체이고, 배정은 언제나 명시이며, 세부 권한은 앱에 맡긴다. 우리가 일부러 다르게 할 곳은 세 군데다. ① 새 정의의 전파를 암묵 동기화가 아니라 테넌트의 명시 등록으로 한다. ② 세부 권한을 토큰이 아니라 PDP로 판정한다. ③ 수락은 플랫폼 제안과 테넌트 수락의 두 서명이다(D-133).

---

## 1. 왜 Entra를 흐름 참고로 보나 — 세 참조의 역할 나눔

| 참조 | 맡는 질문 | 맡지 않는 것 | 근거 |
|---|---|---|---|
| **Entra ID + ID Governance** | 공급자가 선언한 권한이 여러 조직(테넌트)에 어떻게 받아들여지고, 배정되고, 집행되고, 바뀌고, 검토되는가. 흐름 전체 | 앱 안의 자원 인스턴스 권한. Microsoft는 세부 권한을 앱의 데이터에 두고 앱이 집행하라고 적는다 | [ADDROLE §Design within the limit](https://learn.microsoft.com/en-us/entra/identity-platform/howto-add-app-roles-in-apps#design-within-the-limit), [RBAC §Custom data store](https://learn.microsoft.com/en-us/entra/identity-platform/custom-rbac-for-developers) |
| **Liferay** | 모듈 안에서 자원 유형 · 행위 · 소유자 · 개별 허용을 어떻게 모델링하고 등록하는가 | 다중 조직 수락 · 거버넌스. Liferay는 모듈을 올리면 모든 회사에 기본 허용을 쓴다(회사별 선택 없음) | [Liferay 조사](LIFERAY-MODULE-PERMISSION-STUDY-v0.1.md) §0 |
| **OpenFGA** | 자원 인스턴스 단위 판정(관계 기반), 불변 모델 판, 모듈 파일 조합 | 카탈로그 형식 · 승인 · 감사 | [표준 조사](PERMISSION-CATALOG-STANDARDS-STUDY-v0.1.md) §6, D-135 |

Entra가 "앱의 일"로 남긴 칸을 Liferay(모델링)와 OpenFGA(판정)가 채운다. 세 참조는 겹치지 않는다.

---

## 2. 단계 1 — 선언 (게시자의 홈 테넌트)

### 2.1 객체

| 항목 | 내용 | 근거 |
|---|---|---|
| 앱 등록 | 앱을 등록하면 홈 테넌트에 전역 유일한 **응용 객체**와 앱(클라이언트) ID가 생긴다. 포털로 등록하면 홈 테넌트의 서비스 주체도 자동으로 생긴다. Graph API로 만들면 서비스 주체 만들기는 별도 단계다 | [AOSP §Application registration](https://learn.microsoft.com/en-us/entra/identity-platform/app-objects-and-service-principals#application-registration) |
| 응용 객체 | 홈 테넌트에 **하나뿐**이다. 서비스 주체를 만드는 "템플릿 또는 청사진"이고, 클래스처럼 정적 속성을 모든 서비스 주체에 적용한다. 다중 테넌트 앱이어도 응용 객체는 홈 디렉터리에만 있다 | [AOSP §Application object](https://learn.microsoft.com/en-us/entra/identity-platform/app-objects-and-service-principals#application-object), [HAA §What are application objects](https://learn.microsoft.com/en-us/entra/identity-platform/how-applications-are-added) |
| 서비스 주체 | 앱을 쓰는 테넌트마다 하나씩 있는 **지역 표현**이다. 그 테넌트에서 앱이 실제로 무엇을 할 수 있고, 누가 접근하고, 어떤 자원에 닿는지를 정한다. 종류는 Application · ManagedIdentity · Legacy(+ ServiceIdentity · SocialIdp) | [AOSP §Service principal object](https://learn.microsoft.com/en-us/entra/identity-platform/app-objects-and-service-principals#service-principal-object), [SP §servicePrincipalType](https://learn.microsoft.com/en-us/graph/api/resources/serviceprincipal) |
| 서비스 주체가 담는 지역 기록 | 응용 객체 참조(appId), 지역 사용자 · 그룹 역할 배정, 지역 사용자 · 관리자 동의, 조건부 액세스 같은 지역 정책, 클레임 변환 · 속성 매핑 · 디렉터리 전용 앱 역할 · 지역 이름과 로고 | [HAA §What are service principals](https://learn.microsoft.com/en-us/entra/identity-platform/how-applications-are-added) |

### 2.2 `appRoles` (응용 객체 매니페스트)

| 필드 | 뜻 · 규칙 | 근거 |
|---|---|---|
| `id` | 컬렉션 안의 유일 GUID. **새 역할을 만들 때 새 GUID를 반드시 준다** | [APPROLE §Properties](https://learn.microsoft.com/en-us/graph/api/resources/approle) |
| `value` | 토큰 `roles` 클레임에 들어가는 문자열. 120자 이내, 공백 불가, `.`로 시작 불가 | 같은 곳 |
| `allowedMemberTypes` | `["User"]`(사용자 · 그룹), `["Application"]`(다른 앱의 서비스 주체 = **응용 권한**), 둘 다. `Application`은 응용 객체에 정의한 역할에서만 된다 | 같은 곳 |
| `displayName` · `description` | 배정 화면과(응용 권한이면) 동의 화면에 보인다 | 같은 곳, [ADDROLE §App roles UI](https://learn.microsoft.com/en-us/entra/identity-platform/howto-add-app-roles-in-apps#app-roles-ui) |
| `isEnabled` | 만들거나 고칠 때는 true(기본값). **지우려면 먼저 false로 바꾸고, 다음 호출에서 지운다** | [APPROLE §isEnabled](https://learn.microsoft.com/en-us/graph/api/resources/approle) |
| `origin` | 응용 객체 정의인지 서비스 주체 정의인지. 읽기 전용, POST · PATCH에 넣지 않는다 | 같은 곳 |
| 테넌트 전용 역할 | 고객 테넌트는 자기 서비스 주체의 `appRoles`에 그 테넌트에만 쓰는 역할을 더할 수 있다 | [APPROLE 머리말](https://learn.microsoft.com/en-us/graph/api/resources/approle) |
| PATCH의 뜻 | `appRoles` PATCH는 컬렉션을 통째로 바꾼다. 남길 역할은 요청에 함께 넣어야 한다 | [APPUPD §Example 2](https://learn.microsoft.com/en-us/graph/api/application-update) |

### 2.3 세 가지 권한 선언의 구분

| 선언 | 누가 · 어디에 | 무엇 | 토큰 | 근거 |
|---|---|---|---|---|
| `appRoles` (`allowedMemberTypes: User`) | 자원 앱이 자기 응용 객체에 | 사람 · 그룹에게 배정하는 앱 역할 | 사용자 토큰의 `roles` | [ADDROLE §Declare roles](https://learn.microsoft.com/en-us/entra/identity-platform/howto-add-app-roles-in-apps#declare-roles-for-an-application) |
| `appRoles` (`allowedMemberTypes: Application`) | 자원 앱이 자기 응용 객체에 | **응용 권한**(사용자 없는 앱 전용 접근) | 앱 전용 토큰의 `roles` | [APPROLE](https://learn.microsoft.com/en-us/graph/api/resources/approle), [PCO §Types of permissions](https://learn.microsoft.com/en-us/entra/identity-platform/permissions-consent-overview#types-of-permissions) |
| `api.oauth2PermissionScopes` | 자원 앱이 자기 응용 객체에 | **위임 권한**(로그인한 사용자 대신). `type`이 `User`면 사용자가 스스로 동의해도 되는 것, `Admin`이면 언제나 관리자 동의. 테넌트 관리자는 이 기본값을 바꿀 수 있다 | `scp` | [MANI §api](https://learn.microsoft.com/en-us/entra/identity-platform/reference-microsoft-graph-app-manifest#api-attribute), [PSCOPE §type](https://learn.microsoft.com/en-us/graph/api/resources/permissionscope) |
| `requiredResourceAccess` | 클라이언트 앱이 자기 응용 객체에 | **남의** 자원 앱에서 필요한 범위(`Scope`) · 역할(`Role`) 목록. 관리자 동의 화면과 정적 동의를 이끈다. 자원 서비스 50개, 권한 합계 400개 이내 | — | [MANI §requiredResourceAccess](https://learn.microsoft.com/en-us/entra/identity-platform/reference-microsoft-graph-app-manifest#requiredresourceaccess-attribute), [APPUPD §Request body](https://learn.microsoft.com/en-us/graph/api/application-update) |

정리하면 **"내가 내놓는 권한"(appRoles · 범위)** 과 **"내가 남에게 요구하는 권한"(requiredResourceAccess)** 이 다른 필드다. 우리에게 앞쪽은 카탈로그, 뒤쪽은 패키지의 공급 연결(`consumes`)과 테넌트 범위에 해당한다(§9).

### 2.4 토큰 모양 설정

| 항목 | 내용 | 근거 |
|---|---|---|
| `groupMembershipClaims` | `None` · `SecurityGroup` · `ApplicationGroup`(앱에 배정된 그룹만) · `DirectoryRole` · `All` | [MANI §groupMembershipClaims](https://learn.microsoft.com/en-us/entra/identity-platform/reference-microsoft-graph-app-manifest#groupmembershipclaims) |
| `optionalClaims` | 앱별로 ID 토큰 · 액세스 토큰 · SAML 토큰에 더할 선택 클레임 | [MANI §optionalClaims](https://learn.microsoft.com/en-us/entra/identity-platform/reference-microsoft-graph-app-manifest#optionalclaims-attribute) |
| **[어긋남]** | 매니페스트 참조는 `groupMembershipClaims` 값 다섯을 적고, Graph 앱 갱신 참조는 `None` · `SecurityGroup` · `All` 셋만 적는다 | 위 MANI, [APPUPD §Request body](https://learn.microsoft.com/en-us/graph/api/application-update) |

### 2.5 한도

| 한도 | 값 | 근거 |
|---|---|---|
| 권한 정의 | 응용 · 서비스 주체마다 **700개**. 앱 역할과 위임 범위가 함께 센다. **비활성 정의도 센다**(`isEnabled=false`는 자리를 비우지 않음). 서비스 주체는 응용에서 물려받은 것과 직접 더한 것을 합쳐 센다 | [ADDROLE §App role limits](https://learn.microsoft.com/en-us/entra/identity-platform/howto-add-app-roles-in-apps#app-role-limits) |
| 매니페스트 | 모든 컬렉션 항목 합계 1,200개 | [MANI §Manifest limits](https://learn.microsoft.com/en-us/entra/identity-platform/reference-microsoft-graph-app-manifest#manifest-limits) |
| 설계 지침 | 앱 역할은 Reader · Writer · Administrator처럼 **안정된 큰 분류**에 쓰고, 자원 · 고객 · 행위마다 만들지 말라. 세부 권한은 앱의 권한 데이터에 두고 앱이 집행하라 | [ADDROLE §Design within the limit](https://learn.microsoft.com/en-us/entra/identity-platform/howto-add-app-roles-in-apps#design-within-the-limit) |

### 2.6 게시자 검증

| 항목 | 내용 | 근거 |
|---|---|---|
| 뜻 | 앱을 게시한 **조직이 실재함**을 Microsoft가 확인했다는 표시다. 동의 화면에 파란 "verified" 표시가 붙는다 | [PUBV 머리말](https://learn.microsoft.com/en-us/entra/identity-platform/publisher-verification-overview) |
| 요건 | 검증된 Microsoft AI Cloud Partner Program 계정(PGA), 게시자 도메인 설정(`*.onmicrosoft.com` 불가), 시작하는 사람은 Application Administrator 또는 Cloud Application Administrator이면서 MFA로 로그인 | [PUBV §Requirements](https://learn.microsoft.com/en-us/entra/identity-platform/publisher-verification-overview#requirements) |
| 효과 | 사용자 동의 정책의 조건으로 쓸 수 있다. 위험 기반 단계 상향이 켜져 있으면 2020-11-08 뒤 등록된 미검증 다중 테넌트 앱은 기본 범위를 넘는 사용자 동의를 받지 못한다 | [PUBV §Benefits](https://learn.microsoft.com/en-us/entra/identity-platform/publisher-verification-overview#benefits) |
| 아닌 것 | 품질 · 보안 · 인증을 뜻하지 않는다 | [PUBV §FAQ](https://learn.microsoft.com/en-us/entra/identity-platform/publisher-verification-overview#frequently-asked-questions) |

---

## 3. 단계 2 — 테넌트 수락 (고객 테넌트)

### 3.1 다중 테넌트 앱과 동의

| 항목 | 내용 | 근거 |
|---|---|---|
| 다중 테넌트 | `signInAudience = AzureADMultipleOrgs`. 앱 ID URI는 모든 테넌트에서 유일해야 한다 | [MANI §signInAudience](https://learn.microsoft.com/en-us/entra/identity-platform/reference-microsoft-graph-app-manifest#signinaudience-attribute), [MT §Update registration](https://learn.microsoft.com/en-us/entra/identity-platform/howto-convert-app-to-be-multi-tenant) |
| 첫 동의 | 다른 테넌트 사용자가 처음 로그인하면 권한 동의를 묻는다. 동의하면 그 테넌트에 **서비스 주체**가 생기고 동의 기록(위임)이 남는다. 이미 있으면 기존 서비스 주체에 기록한다 | [MT §Understand user and admin consent](https://learn.microsoft.com/en-us/entra/identity-platform/howto-convert-app-to-be-multi-tenant), [HAA §Who has permission](https://learn.microsoft.com/en-us/entra/identity-platform/how-applications-are-added) |
| 위임 vs 응용 | 위임: 사용자는 자기 데이터에, 관리자는 모든 사용자에 동의. 정적 · 동적 동의. 결과 `oAuth2PermissionGrant`. 응용: **관리자만**, **정적만**. 결과 `appRoleAssignment` | [PCO §Comparison](https://learn.microsoft.com/en-us/entra/identity-platform/permissions-consent-overview#comparison-of-delegated-and-application-permissions) |
| 관리자 동의 요청 | 앱이 `prompt=consent`를 붙인 인가 요청이나 `/adminconsent` 끝점으로 관리자를 보낸다. 관리자가 동의하고 서비스 주체가 생기면 그 테넌트의 다른 사용자에게는 묻지 않는다. `prompt=consent` 없이 관리자가 동의하면 **그 관리자 계정에만** 적용된다 | [MT §Admin consent](https://learn.microsoft.com/en-us/entra/identity-platform/howto-convert-app-to-be-multi-tenant#admin-consent), [GAC §Construct the URL](https://learn.microsoft.com/en-us/entra/identity/enterprise-apps/grant-admin-consent), [V2AC](https://learn.microsoft.com/en-us/entra/identity-platform/v2-admin-consent) |
| `.default` | 앱 등록에 적힌 필요한 권한 전부에 대한 동의를 뜻한다. 응용 권한은 `.default`로만 요청한다. 정적(`.default`)과 동적 범위를 한 요청에 섞지 못한다 | [SCOPES §The .default scope](https://learn.microsoft.com/en-us/entra/identity-platform/scopes-oidc), [CTD](https://learn.microsoft.com/en-us/entra/identity-platform/consent-types-developer) |
| 기본 효과 | 테넌트 전체 관리자 동의는 **제한하지 않으면 모든 사용자가 앱에 들어오게** 한다. 막으려면 "배정 필수"를 켠다 | [GAC 머리말](https://learn.microsoft.com/en-us/entra/identity/enterprise-apps/grant-admin-consent), [RAC](https://learn.microsoft.com/en-us/entra/identity/enterprise-apps/review-admin-consent-requests) |
| 프로그램 동의 | Graph로 준 권한은 검토 · 확인 없이 즉시 효력이 난다 | [GAC §Graph](https://learn.microsoft.com/en-us/entra/identity/enterprise-apps/grant-admin-consent) |
| **[어긋남]** URL | GAC는 `/adminconsent?client_id=`(redirect_uri · scope 없음)를, V2AC는 `/v2.0/adminconsent`에 `scope` · `redirect_uri`를 필수로 적는다 | GAC, V2AC |

### 3.2 누가 관리자 동의를 줄 수 있나

| 주체 | 범위 | 근거 |
|---|---|---|
| Privileged Role Administrator | 모든 API의 모든 권한 | [GAC §Prerequisites](https://learn.microsoft.com/en-us/entra/identity/enterprise-apps/grant-admin-consent) |
| Cloud Application Administrator · Application Administrator | 모든 API의 모든 권한, **단 Microsoft Graph 응용 권한은 제외** | 같은 곳, [MACP §Built-in consent policies](https://learn.microsoft.com/en-us/entra/identity/enterprise-apps/manage-app-consent-policies) |
| 자원 서비스 주체의 소유자 | 그 서비스 주체가 내놓는 앱 역할에 대한 동의 | [MACP §Multiple policies](https://learn.microsoft.com/en-us/entra/identity/enterprise-apps/manage-app-consent-policies) |
| 사용자 정의 역할 | `microsoft.directory/servicePrincipals/managePermissionGrantsForAll.{정책 ID}`로 테넌트 전체 동의를 위임(P1, PowerShell로만) | [CCP](https://learn.microsoft.com/en-us/entra/identity/role-based-access-control/custom-consent-permissions) |
| **[어긋남]** | 관리자 동의 워크플로 문서는 Graph 응용 권한 요청을 **Global Administrator만** 승인할 수 있다고 적고, GAC는 Privileged Role Administrator도 Graph 응용 권한에 동의할 수 있다고 적는다 | [CWF §Enable](https://learn.microsoft.com/en-us/entra/identity/enterprise-apps/configure-admin-consent-workflow), GAC |

### 3.3 사용자 동의 통제

| 장치 | 내용 | 근거 |
|---|---|---|
| 동의 정책 | 사용자 기본 정책은 `authorizationPolicy.permissionGrantPoliciesAssigned`에 둔다. 기본 제공: `microsoft-user-default-low`(검증된 게시자 또는 테넌트에 등록된 앱 + "낮은 영향" 권한만), `microsoft-user-default-legacy`, `microsoft-user-default-recommended`(Microsoft 관리, 새 테넌트 기본값, 위험한 Graph 범위 제외) 등. 기본 제공 정책은 고칠 수 없다. 정책을 바꿔도 **기존 동의는 그대로**다 | [CUC](https://learn.microsoft.com/en-us/entra/identity/enterprise-apps/configure-user-consent), [MACP](https://learn.microsoft.com/en-us/entra/identity/enterprise-apps/manage-app-consent-policies) |
| 권한 분류 | Low(GA) · Medium · High(미리 보기). **관리자 동의가 필요 없는 위임 권한만** 분류할 수 있다. 분류는 권한을 내놓는 API의 서비스 주체에 저장한다 | [CLS](https://learn.microsoft.com/en-us/entra/identity/enterprise-apps/configure-permission-classifications) |
| 위험 기반 단계 상향 | 위험한 사용자 동의 요청(예: 미검증 게시자의 새 다중 테넌트 앱이 기본 범위 밖 권한 요청)을 관리자 동의로 올린다. 기본으로 켜져 있고 사용자 동의가 켜져 있을 때만 행동이 바뀐다. 워크플로가 켜져 있으면 사용자가 바로 요청을 보낸다. 감사 이벤트("Risky application detected")가 남는다 | [RISK](https://learn.microsoft.com/en-us/entra/identity/enterprise-apps/configure-risk-based-step-up-consent) |
| 배정 필수 앱 | 사용자 배정이 필요한 앱은 관리자가 동의해야 한다 | [CUC Note](https://learn.microsoft.com/en-us/entra/identity/enterprise-apps/configure-user-consent) |
| **[어긋남]** | CUC는 선택지로 `-low` · `-legacy`만 보이고, MACP는 `-recommended`를 새 테넌트 기본값으로 적는다 | CUC, MACP |

### 3.4 관리자 동의 워크플로

| 항목 | 내용 | 근거 |
|---|---|---|
| 켜는 사람 | Global Administrator | [CWF §Prerequisites](https://learn.microsoft.com/en-us/entra/identity/enterprise-apps/configure-admin-consent-workflow) |
| 검토자 | 사용자 · 그룹 · 역할. 검토자로 지정해도 권한이 올라가지 않는다. 지정된 뒤 생긴 요청만 처리한다 | CWF, [RAC](https://learn.microsoft.com/en-us/entra/identity/enterprise-apps/review-admin-consent-requests) |
| 설정 | 메일 알림, 만료 미리 알림, 요청 만료 일수 | CWF |
| 검토 화면 | 요청 권한, 앱 정보, 누가 왜 요청했는지 | RAC §Review and take action |
| 결과 | 승인: 사용자 배정으로 막지 않으면 테넌트 모든 사용자가 쓸 수 있다. **차단: 비활성 상태의 서비스 주체를 만든다.** Graph로는 승인 · 거절할 수 없다(읽기만) | RAC |

### 3.5 고객 테넌트에 생기는 객체

| 객체 | 주요 필드 | 근거 |
|---|---|---|
| `servicePrincipal` | `appId`, `appOwnerOrganizationId`(앱이 등록된 테넌트), `appRoles` · `oauth2PermissionScopes`(연결된 앱이 내놓는 것), `appRoleAssignmentRequired`, `accountEnabled`, `owners`, `tags`(응용 객체 `tags`와 합집합), `verifiedPublisher` | [SP §Properties](https://learn.microsoft.com/en-us/graph/api/resources/serviceprincipal) |
| `oAuth2PermissionGrant`(위임) | `clientId`(클라이언트 서비스 주체 **객체 ID**, appId 아님), `consentType`(`AllPrincipals` = 모든 사용자 대행, `Principal` = 한 사용자), `principalId`(AllPrincipals면 null), `resourceId`(자원 서비스 주체), `scope`(공백 구분, 3,850자 이내) | [O2PG §Properties](https://learn.microsoft.com/en-us/graph/api/resources/oauth2permissiongrant) |
| `appRoleAssignment`(응용 권한 · 배정) | `appRoleId`, `principalId` · `principalType`(User · Group · ServicePrincipal), `resourceId` · `resourceDisplayName`, `createdDateTime`. 응용 권한 동의는 "주체 = 클라이언트 서비스 주체, 자원 = 대상 API 서비스 주체"인 배정이다. `appRoleId = 00000000-0000-0000-0000-000000000000`은 "특정 역할 없이 앱에 배정됨"(기본 접근)이다 | [ARA](https://learn.microsoft.com/en-us/graph/api/resources/approleassignment) |

### 3.6 서비스 주체의 테넌트 지역 설정

| 설정(화면 이름) | 뜻 | 근거 |
|---|---|---|
| `appRoleAssignmentRequired`("Assignment required?") | 기본 false. 켜면 사용자와 다른 앱이 **배정을 받아야** 로그인 · 토큰 발급이 된다. Global Administrator는 배정 필수를 무시하고 로그인한다 | [SP §appRoleAssignmentRequired](https://learn.microsoft.com/en-us/graph/api/resources/serviceprincipal), [PROPS §Assignment required](https://learn.microsoft.com/en-us/entra/identity/enterprise-apps/application-properties) |
| 배정 필수의 앱 전용 효과 | 앱 전용 토큰도 배정 필수를 켜야 역할 없는 토큰이 막힌다. Entra는 다른 앱의 토큰을 얻는 데 인가를 요구하지 않으므로 `roles` 없는 앱 전용 토큰이 발급될 수 있다 | [CCF §Controlling tokens without the roles claim](https://learn.microsoft.com/en-us/entra/identity-platform/v2-oauth2-client-creds-grant-flow) |
| `accountEnabled`("Enabled for users to sign in?") | false면 배정된 사용자도 로그인하지 못하고, 응용 권한으로 접근하는 서비스 주체도 막힌다. 테넌트 지역 설정이다 | [SP §accountEnabled](https://learn.microsoft.com/en-us/graph/api/resources/serviceprincipal), [PROPS](https://learn.microsoft.com/en-us/entra/identity/enterprise-apps/application-properties), [DISSP](https://learn.microsoft.com/en-us/entra/identity/enterprise-apps/disable-user-sign-in-portal) |
| "Visible to users?" | My Apps · M365 런처 표시만 바꾼다. 배정 필수와 상관없이 My Apps에는 배정된 사용자만 본다 | [PROPS §Visible to users](https://learn.microsoft.com/en-us/entra/identity/enterprise-apps/application-properties) |
| 소유자 | 관리자가 아닌 사용자 · 서비스 주체로 이 객체를 고칠 수 있다. 두 명 이상 권장, 앱당 100명 이내 | [SP §owners](https://learn.microsoft.com/en-us/graph/api/resources/serviceprincipal), [DSL §Applications](https://learn.microsoft.com/en-us/entra/identity/users/directory-service-limits-restrictions) |
| **[확인 못 함]** | "Visible to users?"가 `HideApp` 태그로 저장된다는 공식 문장은 읽은 문서에 없었다 | — |

---

## 4. 단계 3 — 배정 (고객 테넌트 관리자)

| 항목 | 내용 | 근거 |
|---|---|---|
| API | 권장은 **자원** 서비스 주체의 `POST /servicePrincipals/{id}/appRoleAssignedTo`(`principalId` · `resourceId` · `appRoleId`). `POST /users/{id}/appRoleAssignments`, `POST /groups/{id}/appRoleAssignments`도 있다. 최소 권한은 `AppRoleAssignment.ReadWrite.All` + `Application.Read.All` | [ARAT](https://learn.microsoft.com/en-us/graph/api/serviceprincipal-post-approleassignedto), [GRPARA](https://learn.microsoft.com/en-us/graph/api/group-post-approleassignments) |
| 화면 | Enterprise apps › 앱 › Users and groups › Add assignment에서 사용자 · 그룹과 역할을 고른다 | [ADDROLE §Assign users and groups](https://learn.microsoft.com/en-us/entra/identity-platform/howto-add-app-roles-in-apps), [ASSIGN](https://learn.microsoft.com/en-us/entra/identity/enterprise-apps/assign-user-or-group-access-portal) |
| 그룹 배정 | **P1 또는 P2가 필요**하다. 그룹의 직접 구성원만 배정된 것으로 본다. **중첩 그룹으로 내려가지 않는다.** 동적 구성원 보안 그룹은 된다 | [ASSIGN](https://learn.microsoft.com/en-us/entra/identity/enterprise-apps/assign-user-or-group-access-portal), [DSL §Groups](https://learn.microsoft.com/en-us/entra/identity/users/directory-service-limits-restrictions), [ARA §principalId](https://learn.microsoft.com/en-us/graph/api/resources/approleassignment), [GRPARA](https://learn.microsoft.com/en-us/graph/api/group-post-approleassignments) |
| 서비스 주체 + 그룹 | 서비스 주체를 그룹에 넣고 그 그룹에 앱 역할을 배정해도 토큰에 `roles`가 나오지 않는다("Currently") | [ADDROLE §Declare roles](https://learn.microsoft.com/en-us/entra/identity-platform/howto-add-app-roles-in-apps#declare-roles-for-an-application) |
| 한도 | 사용자 · 그룹 · 서비스 주체 하나당 앱 역할 배정 1,500개(자원 서비스 주체가 소프트 삭제된 배정도 셈). 자원 쪽 배정 총수 한도는 찾지 못했다 **[확인 못 함]** | [DSL §Applications](https://learn.microsoft.com/en-us/entra/identity/users/directory-service-limits-restrictions) |
| 자동 배정 | 새 역할을 누군가에게 자동 배정한다는 공식 문장은 없다. 배정은 언제나 `appRoleAssignment` 객체다(부재의 확인이라 **[확인 못 함]** 으로 남김). 그룹을 역할에 배정해 두면 그 그룹에 새로 들어온 직접 구성원은 바로 배정된 것으로 본다 | [ARA](https://learn.microsoft.com/en-us/graph/api/resources/approleassignment), [GRPARA](https://learn.microsoft.com/en-us/graph/api/group-post-approleassignments) |

### 4.1 누가 배정할 수 있나

| 주체 | 내용 | 근거 |
|---|---|---|
| 기본 제공 역할 | Cloud Application Administrator, Application Administrator, User Administrator, 그리고 **그 서비스 주체의 소유자**. Graph · Azure AD Graph 앱 역할은 Privileged Role Administrator가 최소 역할이다 | [ASSIGN §Prerequisites](https://learn.microsoft.com/en-us/entra/identity/enterprise-apps/assign-user-or-group-access-portal), [ARAT §Permissions](https://learn.microsoft.com/en-us/graph/api/serviceprincipal-post-approleassignedto) |
| 주의 | Application Administrator는 앱의 신원을 가장할 수 있다. 이 역할이 앱을 만들어도 소유자로 자동 등록되지 않는다 | [PR §Application Administrator](https://learn.microsoft.com/en-us/entra/identity/role-based-access-control/permissions-reference) |
| 사용자 정의 역할 | `microsoft.directory/servicePrincipals/appRoleAssignedTo/update`. 테넌트 전체나 **앱 하나**를 범위로 줄 수 있다(P1) | [CEA §Enterprise app role permissions](https://learn.microsoft.com/en-us/entra/identity/role-based-access-control/custom-enterprise-apps) |
| 관리 단위 | 관리 단위에는 사용자 · 그룹 · 장치만 들어간다. 그래서 앱을 관리 단위로 범위 지정하는 길은 **[추론]** 없다. 좁히려면 앱 단위 사용자 정의 역할을 쓴다 | [AU](https://learn.microsoft.com/en-us/entra/identity/role-based-access-control/administrative-units) |

---

## 5. 단계 4 — 집행

### 5.1 토큰과 앱의 검사

| 항목 | 내용 | 근거 |
|---|---|---|
| `roles` | 사용자 토큰: 대상 앱에서 사용자에게 배정된 역할. 앱 전용 토큰(클라이언트 자격 흐름): 클라이언트가 받은 응용 권한. 로그인 앱은 ID 토큰에서, API는 액세스 토큰에서 받는다 | [ATC §roles](https://learn.microsoft.com/en-us/entra/identity-platform/access-token-claims-reference), [IDC](https://learn.microsoft.com/en-us/entra/identity-platform/id-token-claims-reference), [ADDROLE §Usage scenario](https://learn.microsoft.com/en-us/entra/identity-platform/howto-add-app-roles-in-apps#usage-scenario-of-app-roles) |
| `scp` | 위임 범위. 사용자 토큰에만 있다. 앱이 이 값을 검사하고 판단해야 한다 | [ATC §scp](https://learn.microsoft.com/en-us/entra/identity-platform/access-token-claims-reference) |
| 앱이 할 일 | 토큰 검증만으로는 부족하다. 사용자 대신 호출이면 범위를, 데몬 호출이면 `roles` 존재와 값을 검사한다. `roles`는 사용자와 앱을 구분하지 않으므로 둘의 역할을 다르게 선언하라고 권한다. `aud` · `tid` · 주체를 확인하고, `email` 같은 바뀌는 클레임으로 권한을 판단하지 않는다 | [VSR](https://learn.microsoft.com/en-us/entra/identity-platform/scenario-protected-web-api-verification-scope-app-roles), [CV](https://learn.microsoft.com/en-us/entra/identity-platform/claims-validation) |
| 클레임의 한계 | `roles` · `groups` · `scp` · `wids`가 자원이 인가하는 방법의 전부는 아니다 | [ATC Payload claims Note](https://learn.microsoft.com/en-us/entra/identity-platform/access-token-claims-reference) |

### 5.2 그룹 클레임과 초과

| 항목 | 내용 | 근거 |
|---|---|---|
| 한도 | JWT 200개 · SAML 150개를 넘으면 `groups`를 **아예 빼고** 초과 표시(`_claim_names` · `_claim_sources`, `hasgroups`)를 넣는다. 앱은 Graph로 소속을 읽어야 한다 | [ATC §Groups overage claim](https://learn.microsoft.com/en-us/entra/identity-platform/access-token-claims-reference) |
| `ApplicationGroup` | 앱에 배정된 그룹 중 사용자가 **직접** 구성원인 것만 낸다. 큰 조직에 권한다 | [GC](https://learn.microsoft.com/en-us/entra/identity/hybrid/connect/how-to-connect-fed-group-claims), [OC](https://learn.microsoft.com/en-us/entra/identity-platform/optional-claims) |
| 앱 역할 vs 그룹 | 새 앱은 그룹보다 앱 역할로 인가하라고 권한다. 그룹 ID · 이름은 테넌트마다 달라 다음 테넌트에서 깨진다 | [GC caveats](https://learn.microsoft.com/en-us/entra/identity/hybrid/connect/how-to-connect-fed-group-claims), [RBAC §Choose an approach](https://learn.microsoft.com/en-us/entra/identity-platform/custom-rbac-for-developers), [ADDROLE §App roles vs. groups](https://learn.microsoft.com/en-us/entra/identity-platform/howto-add-app-roles-in-apps#app-roles-vs-groups) |
| **[어긋남]** | 암시적 흐름의 그룹 한도가 RBAC 문서는 6, 그룹 클레임 문서는 5다 | RBAC, GC |

### 5.3 반영 지연과 조건부 액세스 · CAE

| 항목 | 내용 | 근거 |
|---|---|---|
| 토큰 수명 | 액세스 토큰 기본 60 ~ 90분(평균 75분) 사이 무작위. 설정 범위 10분 ~ 1일. 수명이 길수록 계정이 비활성화된 뒤에도 접근이 오래 남는다 | [AT §Token lifetime](https://learn.microsoft.com/en-us/entra/identity-platform/access-tokens), [CTL](https://learn.microsoft.com/en-us/entra/identity-platform/configurable-token-lifetimes) |
| 배정 회수의 반영 시점 | **[확인 못 함]** 배정을 지웠을 때 언제 효력이 끊기는지 적은 공식 문장은 없다. **[추론]** 이미 발급된 토큰의 `roles`는 만료까지 그대로다. CAE 문서는 그룹 구성원 · 정책 변경이 효과를 내기까지 **최대 하루**가 걸릴 수 있다고 적고, 즉시 끊으려면 새로 고침 토큰을 회수하라고 한다 | [CAE §Limitations](https://learn.microsoft.com/en-us/entra/identity/conditional-access/concept-continuous-access-evaluation) |
| 조건부 액세스 | 정책은 클라이언트가 아니라 **자원**에 걸리고, 클라이언트가 서비스를 부를 때 적용된다. **[추론]** 토큰 요청 때 평가하며 API 호출마다 평가하지 않는다 | [CAAPPS](https://learn.microsoft.com/en-us/entra/identity/conditional-access/concept-conditional-access-cloud-apps) |
| 인증 문맥 | 앱 안의 민감한 작업에 따로 정책을 건다(c1 ~ c99, P1). 토큰의 `acrs`를 **앱이** 대조하고 401 `insufficient_claims`로 다시 요구한다. 작업 ↔ 문맥 대응표는 앱이 자기 저장소에 둔다. 사용자 로그인 앱만 된다 | [AUTHCTX](https://learn.microsoft.com/en-us/entra/identity-platform/developer-guide-conditional-access-authentication-context), [CC](https://learn.microsoft.com/en-us/entra/identity-platform/claims-challenge) |
| CAE | 중요 이벤트(계정 삭제 · 비활성, 비밀번호 변경, MFA 등록, 관리자 토큰 회수, 높은 사용자 위험)를 자원 쪽에서 거의 실시간(최대 15분)으로 집행한다. 클라이언트와 API 둘 다 CAE를 지원해야 하고(클라이언트 능력 `cp1`), 지원 자원은 Exchange · SharePoint · Teams · Graph로 적혀 있다. CAE 세션 토큰은 최대 28시간이다 | [CAE](https://learn.microsoft.com/en-us/entra/identity/conditional-access/concept-continuous-access-evaluation), [APPCAE](https://learn.microsoft.com/en-us/entra/identity-platform/app-resilience-continuous-access-evaluation) |
| **[확인 못 함]** | 제3자 API가 Entra의 중요 이벤트를 구독해 CAE에 온전히 참여하는 공개 계약은 찾지 못했다 | — |

### 5.4 Entra가 하지 않는 것

자원 인스턴스 단위 권한(이 글 · 이 공간 · 이 행)은 Entra의 일이 아니다. Microsoft는 세 가지를 직접 적는다. ① 세부 권한은 앱의 권한 데이터에 두고 앱이 집행한다([ADDROLE §Design within the limit](https://learn.microsoft.com/en-us/entra/identity-platform/howto-add-app-roles-in-apps#design-within-the-limit)). ② 역할을 권한으로 어떻게 해석할지는 개발자가 정한다([RBAC §RBAC options](https://learn.microsoft.com/en-us/entra/identity-platform/custom-rbac-for-developers)). ③ 앱 자체 저장소에 둔 권한 정보는 Entra 토큰에 넣을 방법이 없다([RBAC §Custom data store](https://learn.microsoft.com/en-us/entra/identity-platform/custom-rbac-for-developers)). 이 칸을 우리는 OS Govern + OpenFGA로 채운다(D-135).

---

## 6. 단계 5 — 생애주기

### 6.1 판정: 새 앱 역할은 언제 기존 고객 테넌트에 나타나나 (표준 조사 U4)

공식 문서가 서로 다르게 말한다.

| # | 출처(공식) | 날짜(`ms.date` / `updated_at`) | 말하는 것 |
|---|---|---|---|
| a | [APPROLE 머리말](https://learn.microsoft.com/en-us/graph/api/resources/approle) | 2024-04-03 / 2025-09-04 | 응용 객체의 앱 역할은 앱을 쓰는 **모든 테넌트에서 쓸 수 있다** |
| b | [AOSP §Consequences of modifying and deleting applications](https://learn.microsoft.com/en-us/entra/identity-platform/app-objects-and-service-principals#consequences-of-modifying-and-deleting-applications) | 2024-10-01 / 2026-06-15 | 응용 객체 변경은 **홈 테넌트의 서비스 주체에만** 반영된다 |
| c | [TRN §Consequences of Modifications and Deletion](https://learn.microsoft.com/en-us/training/modules/register-apps-use-microsoft-entra-id/3-explore-application-objects-service-principals)(교육 단원, 색인 제외) | 2024-03-18 / 2026-10-28 | 다른 테넌트의 서비스 주체는 홈 테넌트 응용 객체와 **독립**이다 |
| d | [APPUPD §Example 2](https://learn.microsoft.com/en-us/graph/api/application-update) | 2025-05-23 / 2026-06-19 | `appRoles`는 "그 테넌트의" 서비스 주체 속성과 **동기화된다**("the tenant"가 어느 테넌트인지 적지 않음) |
| e | [SPUPD Important](https://learn.microsoft.com/en-us/graph/api/serviceprincipal-update) | 2024-10-01 / 2026-05-19 | 서비스 주체는 앱 등록에서 특정 속성을 물려받고 그 속성은 동기화되지만, **동기화는 즉시도 연속도 아니다.** 서비스 주체를 갱신하면 디렉터리가 앱 등록에서 속성을 새로 읽어 요청에 없던 변경이 생길 수 있다 |
| f | [SP §appRoles](https://learn.microsoft.com/en-us/graph/api/resources/serviceprincipal) | 2026-11-02 / 2026-11-17 | 서비스 주체의 `appRoles`는 "연결된 앱이 내놓는 역할"이고, 한도 계산에 "응용에서 물려받은 정의"가 들어간다. 시점은 적지 않는다 |
| (참고) | [Q&A 354513](https://learn.microsoft.com/en-us/answers/questions/354513/changing-role-value-in-a-multi-tenant-application) **[비공식]**, 2021-04-26 중재자 답 | — | 직접 시험해 보니 동의 뒤의 역할 변경은 고객 서비스 주체에 반영되지 않고 다시 만들어야 했다고 답한다. 질문자는 고객 쪽 서비스 주체에는 새 값이 보였는데 토큰은 옛 값이었다고 적었다. 두 관찰이 서로 맞지 않는다 |

**판정**

1. **공식 문서로 시점 · 장치를 확정할 수 없다.** b · c(홈 테넌트만, 독립)와 a · f(모든 테넌트에서 쓸 수 있음, 물려받음)가 정면으로 어긋난다.
2. 가장 구체적이고 기술적인 공식 문장은 e다. **[추론]** "물려받은 속성의 동기화는 있지만 즉시도 연속도 아니며, 서비스 주체 갱신 같은 계기로 일어날 수 있다"로 읽으면 a · d · f와는 맞고 b · c의 엄격한 읽기와는 맞지 않는다. 다만 e도 그 동기화가 **다른 테넌트의** 서비스 주체에 미치는지는 적지 않는다.
3. 비공식 보고(Q&A)는 "반영되지 않음"과 "목록에는 보이나 토큰은 옛 값"이 섞여 있다. e의 "즉시도 연속도 아님"과 모순되지 않는 관찰로 볼 수 있지만, 근거로 쓰지 않는다.
4. 어느 쪽이든 **새 역할이 나타나도 아무에게도 배정되지 않는다**(§4). 전파 시점이 바꾸는 것은 "배정할 수 있게 되는 시점"뿐이다.

**우리에게 주는 뜻:** 정의의 전파를 암묵 동기화에 맡기면 게시자도 테넌트도 "지금 이 테넌트에서 어떤 정의가 유효한가"를 말할 수 없게 된다. 우리는 이것을 **반면교사**로 삼는다. 새 카탈로그 판은 테넌트가 명시로 등록할 때만 그 테넌트의 OpenFGA 모델 판이 되고, 등록 기록에 카탈로그 digest와 모델 ID를 남긴다(표준 조사 §16.2 ③ · ⑥).

### 6.2 게시자 쪽 변경

| 변경 | Entra 동작 | 근거 |
|---|---|---|
| 앱 역할 더하기 | 새 GUID로 응용 객체에 더한다. 자동 배정 없음. 고객 테넌트 전파 시점은 §6.1 | [APPROLE](https://learn.microsoft.com/en-us/graph/api/resources/approle) |
| 역할 `value` 바꾸기 | 생애주기를 적은 공식 문장은 없다 **[확인 못 함]**. `value`는 코드가 대조하는 문자열이므로 사실상 다른 역할이다 **[추론]** | APPROLE `value` |
| 비활성 → 삭제 | ① `isEnabled=false`. 이제 **새로 배정할 수 없다**. ② 기존 배정은 남고 **토큰에도 계속 나온다**. 토큰에서 빼려면 배정을 지운다. ③ 다음 호출에서 지운다. 지우기 전에 배정과 의존하는 앱 동작을 검토하라고 한다. 비활성 정의도 700 한도를 차지한다 | [ADDROLE §App roles UI](https://learn.microsoft.com/en-us/entra/identity-platform/howto-add-app-roles-in-apps#app-roles-ui), [§Design within the limit](https://learn.microsoft.com/en-us/entra/identity-platform/howto-add-app-roles-in-apps#design-within-the-limit), [APPROLE §isEnabled](https://learn.microsoft.com/en-us/graph/api/resources/approle) |
| 삭제된 역할의 기존 배정 | **[확인 못 함]** 공식 문장 없음. 배정의 `appRoleId`는 자원 서비스 주체의 `appRoles`에 있어야 한다는 문장만 있다 | [ARA §appRoleId](https://learn.microsoft.com/en-us/graph/api/resources/approleassignment) |
| 위임 범위 폐기 | 앱 역할과 같이 `isEnabled=false`가 먼저다 | [PSCOPE §isEnabled](https://learn.microsoft.com/en-us/graph/api/resources/permissionscope) |
| **요청** 권한 더하기(`requiredResourceAccess`) | 요청 권한을 바꿔도 **접근이 저절로 주어지거나 회수되지 않는다.** 고객이나 관리자가 새 권한에 동의해야 한다. 다중 테넌트 앱의 고객 테넌트에서는 사용자가 다음 로그인 때 새 동의 화면을 본다. 관리자 동의가 필요한 권한이면 관리자에게 요청해야 한다 | [HUP Note · §Grant consent for the added permissions](https://learn.microsoft.com/en-us/entra/identity-platform/howto-update-permissions) |
| 관리자 동의의 유효 범위 | 테넌트 전체 관리자 동의는 회수되거나 **새 권한이 더해지지 않는 한** 다시 묻지 않는다 | [CTD §Admin Consent for Delegated Permissions](https://learn.microsoft.com/en-us/entra/identity-platform/consent-types-developer), [UAC §Admin consent](https://learn.microsoft.com/en-us/entra/identity/enterprise-apps/user-admin-consent-overview) |
| 점진 동의 | 위임 권한만 된다. 기존 동의에 더해진다. 응용 권한은 정적 · `.default`뿐이다 | [CTD §Incremental and dynamic](https://learn.microsoft.com/en-us/entra/identity-platform/consent-types-developer), [PCO](https://learn.microsoft.com/en-us/entra/identity-platform/permissions-consent-overview) |
| 요청 권한 빼기 | 등록에서 빼도 이미 준 권한은 **자동으로 회수되지 않는다.** 다중 테넌트 앱은 고객 관리자들에게 회수하도록 알려야 한다 | [HUP §Stop requesting unused permissions · §Revoke consent](https://learn.microsoft.com/en-us/entra/identity-platform/howto-update-permissions) |
| **[어긋남]** 재동의의 효과 | HUP는 정적 요청 권한을 바꾸면 고객이 재동의해야 하고 **재동의가 기존 권한을 모두 회수**하고 새것에 동의한다고 적는다. CTD는 점진 동의가 기존 동의에 **더해진다**고 적는다. GAC는 테넌트 전체 관리자 동의가 기존 테넌트 전체 권한을 회수할 "수 있다"고 적는다. 정적 · 동적 구분으로 읽으면 맞출 수 있으나 문서가 명시로 맞추지 않는다 | HUP §Replace a permission Note, CTD, GAC |
| 표준 조사 U5 | "새 응용 권한이 고객 테넌트의 재동의를 요구한다"는 명시 문장을 이번에 찾았다: HUP Note와 §Grant consent. **U5 해소** | HUP |

### 6.3 응용 객체 삭제 · 비활성화

| 항목 | Entra 동작 | 근거 |
|---|---|---|
| 소프트 삭제 | 지운 응용 객체는 임시 보관소로 가고 **30일 안에 복원**할 수 있다. 그 뒤 영구 삭제된다. 주기는 바꿀 수 없다. 영구 삭제된 앱은 Microsoft도 복원하지 못한다 | [APPDEL](https://learn.microsoft.com/en-us/graph/api/application-delete), [RESTAPP](https://learn.microsoft.com/en-us/entra/identity-platform/howto-restore-app), [DRFAQ](https://learn.microsoft.com/en-us/entra/identity/enterprise-apps/delete-recover-faq) |
| 홈 서비스 주체 | 응용 객체를 지우면 홈 테넌트 서비스 주체도 지워진다 | [AOSP §Consequences](https://learn.microsoft.com/en-us/entra/identity-platform/app-objects-and-service-principals#consequences-of-modifying-and-deleting-applications) |
| **[어긋남]** 복원 때 서비스 주체 | AOSP: 앱 등록 화면으로 복원해도 서비스 주체는 복원되지 않는다. DRFAQ · RESTAPP: 앱과 서비스 주체가 함께 지워졌으면 서비스 주체도 복원되고 동의 · 배정도 복원된다. Graph 복원 문서: 앱을 복원해도 서비스 주체는 따로 복원해야 한다. 화면 대 Graph 차이로 보이지만 문서가 그렇게 적지 않는다 | AOSP, [DRFAQ](https://learn.microsoft.com/en-us/entra/identity/enterprise-apps/delete-recover-faq), [RESTAPP](https://learn.microsoft.com/en-us/entra/identity-platform/howto-restore-app), [DIRRES](https://learn.microsoft.com/en-us/graph/api/directory-deleteditems-restore) |
| 고객 테넌트 서비스 주체 | 연결된 앱 등록이 없으면 그 서비스 주체에는 **토큰이 발급되지 않는다.** 고객 서비스 주체를 지우거나 남기는지는 적힌 곳이 없다 **[확인 못 함]** | [SP §servicePrincipalType](https://learn.microsoft.com/en-us/graph/api/resources/serviceprincipal) |
| 비활성화(deactivate) | 앱 등록에 `isDisabled=true`(일부 경로는 beta). 새 토큰 요청이 거절되고 로그인이 막힌다. 이미 발급된 토큰은 수명까지 유효하다. 범위는 **전역(모든 테넌트)**. 서비스 주체와 구성은 남는다. 다시 켜도 테넌트 지역의 `accountEnabled=false`는 풀리지 않는다 | [DEACT](https://learn.microsoft.com/en-us/entra/identity/enterprise-apps/deactivate-application-portal), [PROPS §Activation status](https://learn.microsoft.com/en-us/entra/identity/enterprise-apps/application-properties) |

### 6.4 고객 테넌트 쪽 변경

| 항목 | Entra 동작 | 근거 |
|---|---|---|
| 로그인 끄기 | `accountEnabled=false`. 그 테넌트에서만, 구성 유지 | [DISSP](https://learn.microsoft.com/en-us/entra/identity/enterprise-apps/disable-user-sign-in-portal), [DEACT 비교표](https://learn.microsoft.com/en-us/entra/identity/enterprise-apps/deactivate-application-portal) |
| 서비스 주체 삭제 | 휴지통에 **30일**, 그 뒤 자동 영구 삭제 | [DELSP](https://learn.microsoft.com/en-us/entra/identity/enterprise-apps/delete-application-portal) |
| 복원 | 30일 안에 복원하면 이전 구성이 돌아오지만 **조건부 액세스 같은 정책은 돌아오지 않는다** | [RESTSP](https://learn.microsoft.com/en-us/entra/identity/enterprise-apps/restore-application), [DRFAQ](https://learn.microsoft.com/en-us/entra/identity/enterprise-apps/delete-recover-faq) |
| 배정 · 동의의 운명 | 고객 서비스 주체를 지우고 복원할 때 `appRoleAssignment` · `oAuth2PermissionGrant`가 어떻게 되는지 적은 곳은 찾지 못했다 **[확인 못 함]**. 홈 테넌트 앱 복원에는 "동의와 배정이 함께 복원된다"는 문장이 있다 | RESTAPP |
| 다시 동의 | 동의하면 서비스 주체가 다시 생긴다 | [MT](https://learn.microsoft.com/en-us/entra/identity-platform/howto-convert-app-to-be-multi-tenant) |
| 권한 회수 | 화면에서는 관리자가 준 동의만 회수할 수 있다(사용자 동의 탭은 화면에서 회수 불가). Graph로는 `oAuth2PermissionGrant` · `appRoleAssignedTo`를 지운다. 회수해도 사용자가 다시 동의하는 것을 막지 않는다 | [MAP](https://learn.microsoft.com/en-us/entra/identity/enterprise-apps/manage-application-permissions) |
| 관리자 동의 다시 주기 | 개발자가 정한 기본 집합에 없는 권한은 지워진다 | [RESTPERM](https://learn.microsoft.com/en-us/entra/identity/enterprise-apps/restore-permissions) |

---

## 7. 단계 6 — 거버넌스 (Entra ID Governance)

### 7.1 엔타이틀먼트 관리: 카탈로그

| 항목 | 내용 | 근거 |
|---|---|---|
| 뜻 | 자원과 액세스 패키지를 담는 그릇이자 **위임 단위**다. 액세스 패키지는 언제나 카탈로그 안에 있다 | [OV](https://learn.microsoft.com/en-us/entra/id-governance/entitlement-management-overview) |
| 자원 종류 | 클라우드 보안 그룹 · M365 그룹(팀), 엔터프라이즈 앱(SaaS · 사용자 정의, **앱 역할 단위**), SharePoint Online 사이트, SAP IAG(미리 보기). Entra 역할(미리 보기)과 에이전트 API 권한은 자원 문서에만 나온다 **[어긋남]**. 온프레미스 AD 그룹은 안 되고 동적 그룹은 맞지 않는다 | [OV](https://learn.microsoft.com/en-us/entra/id-governance/entitlement-management-overview), [CAT §Add resources](https://learn.microsoft.com/en-us/entra/id-governance/entitlement-management-catalog-create), [RES](https://learn.microsoft.com/en-us/entra/id-governance/entitlement-management-access-package-resources) |
| 만드는 사람 | 관리자, 또는 위임받은 **카탈로그 작성자**. 관리자가 아닌 사람이 만들면 첫 카탈로그 소유자가 된다. 작성자는 자기가 소유하지 않은 카탈로그를 보지 못한다 | [CAT](https://learn.microsoft.com/en-us/entra/id-governance/entitlement-management-catalog-create), [DEL](https://learn.microsoft.com/en-us/entra/id-governance/entitlement-management-delegate) |
| 카탈로그 역할 | 카탈로그 소유자 · 카탈로그 읽기 · 액세스 패키지 관리자 · 액세스 패키지 배정 관리자(배정 · 회수만, 패키지 편집 불가). 기본으로 Global Administrator와 Identity Governance Administrator가 모두 관리한다 | [DEL §Entitlement management roles](https://learn.microsoft.com/en-us/entra/id-governance/entitlement-management-delegate) |
| 자원 넣기 | 그 자원을 다룰 권한(앱이면 `servicePrincipals/appRoleAssignedTo/update` 또는 앱 소유자) **과** 카탈로그 소유권이 **둘 다** 필요하다. 액세스 패키지 관리자는 자기 자원이라도 넣지 못한다 | [DEL §Required roles to add resources](https://learn.microsoft.com/en-us/entra/id-governance/entitlement-management-delegate), [RES](https://learn.microsoft.com/en-us/entra/id-governance/entitlement-management-access-package-resources) |
| 빼기 · 지우기 | 카탈로그의 패키지가 쓰는 자원은 뺄 수 없다. 패키지가 남은 카탈로그는 지울 수 없다 | [CAT §Remove · §Delete](https://learn.microsoft.com/en-us/entra/id-governance/entitlement-management-catalog-create) |

### 7.2 액세스 패키지와 정책

| 항목 | 내용 | 근거 |
|---|---|---|
| 뜻 | 사람이 일하는 데 필요한 **자원 역할의 묶음**. 배정을 받으면 패키지의 모든 자원 역할을 갖게 된다. 다른 배정 장치를 대체하지 않는다 | [OV](https://learn.microsoft.com/en-us/entra/id-governance/entitlement-management-overview) |
| 앱 역할 자원 | 패키지가 앱 역할을 담으면 배정된 사용자가 **그 앱 역할에 들어간다**. 만료되면 같은 앱 역할을 담은 다른 패키지 배정이 없는 한 빠진다. 앱에 역할이 없으면 Default Access 역할로 배정한다. 반영은 최대 24시간 걸릴 수 있다 | [RES §Add an application resource role · §When changes are applied](https://learn.microsoft.com/en-us/entra/id-governance/entitlement-management-access-package-resources), [TS §Resources](https://learn.microsoft.com/en-us/entra/id-governance/entitlement-management-troubleshoot) |
| 패키지 편집의 효과 | 패키지에서 자원 역할을 빼면 **기존 배정자의 그 접근도 자동으로 회수**된다 | [RES §Remove resource roles](https://learn.microsoft.com/en-us/entra/id-governance/entitlement-management-access-package-resources) |
| 정책 | 한 패키지에 정책 여럿. 내부와 외부 신원은 정책을 나눈다. 요청 대상: 특정 사용자 · 그룹, 모든 구성원, 모든 사용자, 서비스 주체 · 에이전트, 연결된 조직, 또는 "관리자 직접 배정만" | [REQ](https://learn.microsoft.com/en-us/entra/id-governance/entitlement-management-access-package-request-policy) |
| 승인 | 사유 요구, 추가 질문, 1단계 또는 **최대 3단계** 승인. 승인자: 특정 사용자 · 그룹, 요청자의 관리자, 후원자. 대체 승인자 · 대리 승인자(제한 시간 4일 이상), 단계별 제한 시간 지나면 자동 거절. **자기 요청은 승인 못 함** | [APR](https://learn.microsoft.com/en-us/entra/id-governance/entitlement-management-access-package-approval-policy) |
| 만료 · 검토 | 날짜 · 일수(0 ~ 3,660) · 시간 · 없음. 연장 허용, 정책 안에서 접근 검토 요구 | [LIFE](https://learn.microsoft.com/en-us/entra/id-governance/entitlement-management-access-package-lifecycle-policy) |
| 자동 배정 | 속성 규칙으로 배정을 자동으로 만들고 지운다. 정책당 15,000명. 카탈로그 소유자 · 패키지 관리자는 만들 수 없다 | [AUTO](https://learn.microsoft.com/en-us/entra/id-governance/entitlement-management-access-package-auto-assignment-policy) |
| 직무 분리 | 양립 불가 패키지 · 그룹을 지정한다. 한 방향이며 **관리자 직접 배정도 막는다** | [SOD](https://learn.microsoft.com/en-us/entra/id-governance/entitlement-management-access-package-incompatible) |
| 사용자 정의 확장 | 요청 생성 · 승인 · 배정 · 회수 · 만료 14일 전 · 1일 전에 Logic Apps를 부른다. 기다리는 확장은 요청 생성 · 승인 단계에서 거절할 수 있고 최대 14일 기다린다 | [LA](https://learn.microsoft.com/en-us/entra/id-governance/entitlement-management-logic-apps-integration) |
| 여러 정책 | 더 엄격하거나 구체적인 정책이 먼저다 | [TS §Multiple policies](https://learn.microsoft.com/en-us/entra/id-governance/entitlement-management-troubleshoot) |

### 7.3 접근 검토 · 수명 주기 워크플로 · PIM

| 기능 | 내용 | 근거 |
|---|---|---|
| 접근 검토 | 대상: 그룹 구성원, 앱 배정 사용자, 액세스 패키지 배정, Entra · Azure 역할(PIM). 검토자: 소유자 · 지정 · 본인 · 관리자, 최대 3단계. 반복 주기. 시작 시점 스냅숏. 결과 자동 적용, 무응답 처리(그대로 · 회수 · 승인 · 권장 따름). **거부를 적용하면 구성원 자격이나 앱 배정을 지운다.** 그룹으로 배정된 앱을 검토해도 그룹 구성원은 지우지 않는다 | [ARO](https://learn.microsoft.com/en-us/entra/id-governance/access-reviews-overview), [ARC](https://learn.microsoft.com/en-us/entra/id-governance/create-access-review), [ARX](https://learn.microsoft.com/en-us/entra/id-governance/complete-access-review) |
| 수명 주기 워크플로 | 입사 · 이동 · 퇴사 단계의 작업(액세스 패키지 배정 · 회수 포함)을 속성 시각(예: 입사일) 기준으로 실행한다 | [LCW](https://learn.microsoft.com/en-us/entra/id-governance/what-are-lifecycle-workflows) |
| PIM | 적격(활성화해야 씀)과 활성 배정. 활성화 때 MFA · 사유 · 승인을 요구할 수 있고 최대 기간 안에서 고른다. 대상: Entra 역할, Azure 자원 역할, 그룹(PIM for Groups), 앱 역할(미리 보기). PIM으로 앱 역할을 활성화해도 앱 접근이 바로 바뀐다고 가정하지 말라고 적는다 | [PIM](https://learn.microsoft.com/en-us/entra/id-governance/privileged-identity-management/pim-configure), [PIMG](https://learn.microsoft.com/en-us/entra/id-governance/privileged-identity-management/concept-pim-for-groups) |

### 7.4 감사 · 라이선스

| 항목 | 내용 | 근거 |
|---|---|---|
| 감사 로그 | 앱 · 그룹 · 사용자 · 라이선스 변경을 기록한다. 바꾸거나 지울 수 없다. 상관 ID · 행위자 · 대상 · 이전 · 이후 값 | [AUD](https://learn.microsoft.com/en-us/entra/identity/monitoring-health/concept-audit-logs) |
| 보존 | 감사 · 로그인 로그 Free 7일, P1 · P2 30일. 더 오래 두려면 Azure Monitor로 내보낸다 | [RET](https://learn.microsoft.com/en-us/entra/identity/monitoring-health/reference-reports-data-retention) |
| 라이선스 | ID Governance는 P1 · P2 위의 추가 상품이다. P2에는 새 IGA 기능을 더하지 않는다. P2로도 되는 것: 요청 · 직접 배정, 그룹 · 앱 · SharePoint, 다단계 승인, 직무 분리, 만료. ID Governance만: 자동 배정, 사용자 정의 확장, 수명 주기 워크플로, Entra 역할(미리 보기) 등. PIM은 P2 또는 ID Governance | [LIC](https://learn.microsoft.com/en-us/entra/id-governance/licensing-fundamentals) |
| **[어긋남]** | 수명 주기 워크플로 한도가 LIC는 50개, LCW는 100개다. 엔타이틀먼트 관리 · 접근 검토의 라이선스 문구가 문서마다 다르다(OV · ARC는 ID Governance 또는 Suite, LIC 표 · ARX는 P2로도 되는 기능을 적음) | LIC, LCW, OV, ARC, ARX |

---

## 8. 단계 7 — 여러 테넌트 관리 (플랫폼이 앱을 내놓고 테넌트마다 다스리는 경우)

| 항목 | 내용 | 근거 |
|---|---|---|
| 테넌트마다 동의 | 관리자 동의 끝점은 테넌트를 하나 받아 **그 테넌트 전체**에 권한을 준다. 서비스 주체 · 동의 · 배정은 모두 테넌트 객체다. 게시자가 고객 테넌트에 동의를 밀어 넣는 공식 경로는 찾지 못했다 **[확인 못 함: 부재]** | [V2AC](https://learn.microsoft.com/en-us/entra/identity-platform/v2-admin-consent), [HAA](https://learn.microsoft.com/en-us/entra/identity-platform/how-applications-are-added) |
| GDAP | 파트너에게 최소 권한 · 기간 한정 접근을 주는 Partner Center 기능이다. 고객이 명시로 승인한다. 최대 2년, Global Administrator가 든 관계는 자동 연장 불가, 미승인 요청은 90일 뒤 만료 | [GDAP](https://learn.microsoft.com/en-us/partner-center/customers/gdap-introduction), [GDAPFAQ](https://learn.microsoft.com/en-us/partner-center/customers/gdap-faq) |
| 테넌트 간 액세스 설정 | 들어오기 · 나가기 · 신뢰(다른 테넌트의 MFA · 장치 주장 신뢰). 기본값은 MFA 주장을 신뢰하지 않음. 테넌트 관계마다 관리자가 명시로 설정한다 | [CTA](https://learn.microsoft.com/en-us/entra/external-id/cross-tenant-access-overview), [MTO §Cross-tenant access settings](https://learn.microsoft.com/en-us/entra/identity/multi-tenant-organizations/overview) |
| 다중 테넌트 조직 | 한 조직이 소유한 테넌트들의 경계(초대 · 수락, 최대 100개). 앱 동의 장치는 아니다 | [MTO](https://learn.microsoft.com/en-us/entra/identity/multi-tenant-organizations/overview), [DSL](https://learn.microsoft.com/en-us/entra/identity/users/directory-service-limits-restrictions) |

우리 원칙(D-125 · D-131)과 같은 점: 공급자(플랫폼)는 정의를 내놓을 뿐이고, 받아들이기 · 배정 · 검토는 테넌트가 한다. 여러 테넌트를 함께 다루는 회사 쪽 역할은 우리에게 없다(D-125 (5)). GDAP 같은 "공급자의 대리 관리"는 지금 둘 이유가 없다.

---

## 9. 대응: Entra ID → OpenSphere

판단: **채택**(그대로), **변형**(모양을 바꿔), **일부러 다름**(이유를 적고 따르지 않음).

### 9.1 단계별 대응표

| 단계 | Entra | OpenSphere 대응 | 판단 | 이유(우리 결정) |
|---|---|---|---|---|
| 1 선언 | 응용 객체(홈 테넌트에 하나) | 스토어가 서명한 패키지 판의 **권한 카탈로그**(자원 유형 · 행위 · 위험 · 집행 신고) | 채택 | D-132: 스토어는 서명된 제품 판(데이터)만 공급한다. 화면 · 메뉴는 싣지 않는다 |
| 1 선언 | `appRoles`의 `id`(GUID) · `value` | 행위 ID `<ns>.<자원>.<동사>` 하나(안정 ID). 표시 이름은 따로 | 변형 | 역할 모델 §5: 안정 행위 ID를 보존한다. Entra는 GUID와 토큰 문자열 두 개라 `value` 변경 문제가 생긴다(§6.2) |
| 1 선언 | 앱 역할 = 큰 분류(700 한도) | 카탈로그는 **행위**를 선언하고, 역할은 테넌트가 만든다 | 일부러 다름 | 역할 모델 §3: 역할 정의 · 판은 테넌트 소유. 패키지는 `recommendedDefaults`를 제안만 한다(표준 조사 §16.1) |
| 1 선언 | 위임 범위 `type`(User/Admin) · 권한 분류 | 행위의 `class` · `risk`(높음 = 2인 승인) | 변형 | 표준 조사 §16.1. 테넌트가 위험 기본값을 바꿀 수 있게 하는 점은 Entra와 같다 |
| 1 선언 | `requiredResourceAccess`(남에게 요구하는 권한) | 패키지의 공급 연결 선언(`consumes`) + 테넌트 범위(정의 · 설치본 · 주소) | 변형 | 우리에게 "요구 권한"은 다른 서비스 연결과 범위로 나타난다(D-124 · D-131 · D-133) |
| 1 선언 | 게시자 검증(조직 실재 확인) | 스토어 서명 · 신뢰 목록 · 게시 관문(생애주기 전 행 통과) | 변형 | D-132 (4). 우리 관문은 Entra 검증보다 넓다(동작 시험 포함) |
| 2 수락 | 서비스 주체(테넌트마다) | **테넌트 등록 기록**: 테넌트 전용 PostgreSQL에 `(패키지, 카탈로그 digest, OpenFGA 모델 ID, 등록자 · 승인자, 시각)` | 채택 | D-125 · D-135: 거버넌스 원장은 테넌트 소유. 두 단계 등록(패키지 선언 → 인도 때 테넌트 등록) |
| 2 수락 | 첫 동의가 서비스 주체를 만든다 | 인도(또는 명시 요청) 때 테넌트 관리자가 등록한다 | 채택 | 표준 조사 §16.2 ③ |
| 2 수락 | 관리자 동의(한 서명) | 범위 넓히기: **플랫폼 제안(플랫폼 MFA) + 테넌트 수락(회사 MFA)** | 변형 | D-133 (1). 플랫폼만이면 테넌트 동의 없이, 테넌트만이면 스토어 경계를 넘는다 |
| 2 수락 | 관리자 동의 워크플로(검토자 · 만료 · 알림) | 회사 콘솔 "승인 대기"(대기 목록 · digest 재확인 · 승인마다 새 MFA) | 채택 | 승인 문서 §Company Console approvals (B6) |
| 2 수락 | 관리자 동의 기본 = 모든 사용자 접근 | 등록은 **아무 권한도 주지 않는다** | 일부러 다름 | D-135 (3): 자동 부여 없음. Entra도 막으려면 배정 필수를 켜야 한다 |
| 2 수락 | `appRoleAssignmentRequired`(기본 false) | 배정이 언제나 필요(기본 거부) | 일부러 다름 | 역할 모델 §5: 알 수 없는 주체 · 자원 · 행위는 허용하지 않는다 |
| 2 수락 | 위험 기반 단계 상향 | 높은 위험 행위의 등록 · 역할 판 발행은 2인 승인 | 변형 | 표준 조사 §16.1 `risk` |
| 3 배정 | `appRoleAssignment`(주체 · 역할 · 자원) | **OS Govern 배정**: 주체 + 발행 역할 판 + 배정 문맥(테넌트 · 공간 · 조직) + 유효 기간 + 사유 + 승인 · 회수 상태 | 변형 | 역할 모델 §3 RoleAssignment. Entra 배정에는 문맥 · 기간 · 판이 없다 |
| 3 배정 | 그룹 배정(직접 구성원만, 중첩 없음) | v0.1은 조직 하위 상속 · 중첩 그룹 없음 | 채택 | 역할 모델 §2. Entra와 같은 제약을 의도적으로 둔다 |
| 3 배정 | 배정 권한: 앱 관리자 · 소유자 · 앱 단위 사용자 정의 역할 | 배정 자체가 별도 행위(권한 편집 · 배정 · 위임 분리), 발행자는 자기 행위까지만 | 변형 | 역할 모델 §6, 표준 조사 §16.2 ④ |
| 4 집행 | 토큰 `roles` · `scp`를 앱이 검사 | PDP(OpenFGA) 판정. 게이트웨이와 모듈이 묻는다 | 일부러 다름 | §9.3 |
| 4 집행 | 조건부 액세스(토큰 발급 때, 앱 단위) | 신원 어셈블리(Keycloak)의 로그인 정책 + 승인 동작의 새 MFA(`acr` · `auth_time` 5분) | 변형 | 승인 문서 §Tenant requests, §Company Console approvals |
| 4 집행 | 인증 문맥(앱 안 작업별 단계 상향, 대응표는 앱이 보관) | 위험 높은 행위에 새 MFA 요구(카탈로그 `risk` → 정책) | 변형 | 같은 장치를 행위 단위로. 대응표를 앱이 아니라 OS Govern이 갖는다 |
| 4 집행 | CAE(중요 이벤트 거의 실시간, 지원 자원만) | 게이트웨이가 **요청마다** 배정 · 활성 상태를 다시 확인 | 채택(강화) | 승인 문서 §Worker reads(게시판 게이트웨이 매 요청 재확인) |
| 4 집행 | 인스턴스 권한은 앱 몫 | 인스턴스 권한도 OS Govern + OpenFGA가 판정(모듈은 질의) | 일부러 다름 | D-135. Liferay처럼 모듈마다 따로 두지 않는다 |
| 5 생애주기 | 새 앱 역할: 새 GUID, 자동 배정 없음, 고객 전파 시점 불명 | 새 카탈로그 판: 테넌트가 **명시 등록**해야 그 테넌트 모델 판이 됨. 기존 역할 판은 그대로 | 채택 · 강화 | §6.1 반면교사, D-135 (3) |
| 5 생애주기 | `isEnabled=false` → 삭제 | 행위 `deprecated` → 새로 넣기 금지 → 참조하는 발행 역할 판이 없어지면 다음 모델 판에서 뺌 | 채택 | 표준 조사 §16.2 ⑦ |
| 5 생애주기 | 비활성 역할의 기존 배정은 토큰에 남음 | 폐기 예정 행위의 효과는 남는다고 화면에 표시. 실제 제거는 명시 절차 | 채택 | 표준 조사 R11 |
| 5 생애주기 | 새 **요청** 권한 → 고객 재동의 | 새 공급 연결 · 주소가 필요한 판 = 모양 변경 → 테넌트 승인 업무 계획 | 채택 | D-134: 모양이 바뀌면 테넌트 승인 |
| 5 생애주기 | 코드만 바꾸면 동의 불필요 | 모양이 같은 제품 판 갱신 = 플랫폼 운영(플랫폼 MFA, 감사 + 테넌트가 보는 기록) | 채택 | D-134 (1)(2). Entra도 요청 권한이 그대로면 고객 행동이 필요 없다 |
| 5 생애주기 | 요청 권한을 빼도 기존 동의는 남음 | 카탈로그에서 행위를 빼도 남은 튜플은 원장에서 다시 계산해 지움 | 일부러 다름 | D-135 (3) 정본 하나: OpenFGA 관계는 원장의 투영 |
| 5 생애주기 | 응용 객체 · 서비스 주체 소프트 삭제 30일 | 패키지 제거는 테넌트 등록이 남아 있으면 거절. 등록 해제는 참조가 없을 때만, 기록은 남김 | 변형 | 표준 조사 §16.2 ⑦. 보존 기간은 열린 질문(Q3) |
| 5 생애주기 | 비활성화(전역) · `accountEnabled`(테넌트) | 플랫폼 비상 정지 · 해체(감사 · 통지)와 테넌트의 등록 정지를 나눔 | 변형 | D-131 (5) |
| 6 거버넌스 | 카탈로그(자원 그릇 + 위임) | OS Govern 레지스트리(등록된 패키지 카탈로그 + 인계된 자원 인스턴스) | 변형 | §9.2 (8) |
| 6 거버넌스 | 액세스 패키지(자원 역할 묶음 + 정책) | 제공 프로파일(권한 · 용량 · 접속 · 수명 조건의 불변 판) | 변형 | §9.2 (9) |
| 6 거버넌스 | 접근 검토 · PIM · 수명 주기 워크플로 | 뒤의 OS Govern 기능(정기 재검토, 적격 배정 · 활성화) | 관리 층에서 | [목표와 층 구조](../specs/OS-GOVERN-GOAL-AND-IGA-BASE-v0.1.md) C8 · C11 · C12 |
| 6 거버넌스 | 직무 분리(양립 불가 패키지) | 역할 모델 §5의 필수 금지 · 자기 승인 금지 | 채택 | 역할 모델 §5 2번 |
| 6 거버넌스 | 감사 로그(불변, 보존 7 · 30일) | x9 승인 · 범위 변경 기록, `portal_governance.events`, `x9.maintenance_events` | 변형 | §10. 보존은 테넌트 원장이므로 우리가 정한다 |
| 7 다중 테넌트 | 테넌트마다 동의, 대리 관리(GDAP)는 명시 승인 | 테넌트마다 등록 · 승인, 여러 테넌트를 다루는 회사 역할 없음 | 채택 | D-125 (5), D-131 (5) |

### 9.2 요청받은 명시 대응

| # | Entra | OpenSphere | 판단과 이유 |
|---|---|---|---|
| 1 | 응용 객체 | 서명된 패키지 카탈로그 | **채택.** 하나뿐인 전역 정의이고 테넌트별 사본의 원판이다. 차이: 우리 카탈로그는 판마다 불변이고 digest로 식별한다. Entra 응용 객체는 고칠 수 있는 하나의 객체다 |
| 2 | 서비스 주체 | 테넌트 등록 기록 | **채택.** 테넌트 지역 상태(등록한 판, 모델 ID, 승인자, 정지 여부)를 담는다. 차이: Entra는 응용 객체에서 속성을 "물려받고 동기화"하지만, 우리 기록은 **등록 때 고정한 카탈로그 digest**를 가리킨다. 새 판은 새 등록이다 |
| 3 | 관리자 동의 | 범위 넓히기 수락 | **변형.** 관리자 동의는 고객 관리자 한 서명이다. 우리 범위 넓히기는 플랫폼 제안 + 테넌트 수락 두 서명이고 이전 · 이후 범위와 digest를 남긴다(D-133, Core 070). 카탈로그 등록 자체도 테넌트 관리자의 수락 동작으로 둔다(등록 ≠ 부여) |
| 4 | `appRoleAssignment` | OS Govern 배정 | **변형.** 둘 다 명시 객체이고 자동 생성이 없다. 우리 배정은 역할 **판**과 **문맥** · **기간** · **사유** · **승인 상태**를 함께 묶는다. Entra의 "기본 접근"(`appRoleId` = 0 GUID)은 지금 우리 좌석 배정과 같은 뜻이다(§10) |
| 5 | `isEnabled=false` 먼저, 그 뒤 삭제 | 카탈로그 행위 폐기 | **채택.** "새로 주기 금지 → 남은 효과 표시 → 참조가 없어지면 제거" 단계를 그대로 쓴다. 차이: Entra는 비활성 정의가 700 한도를 차지하고 삭제 뒤 기존 배정의 운명을 적지 않는다. 우리는 원장에서 다시 계산해 남은 관계를 지운다 |
| 6 | 새 권한 → 재동의 | 새 카탈로그 판 등록 | **채택 · 강화.** Entra에서도 새 **요청** 권한은 고객 동의가 있어야 효과가 나지만, 새 **내놓는** 역할의 전파는 불명확하다(§6.1). 우리는 두 경우 모두 테넌트의 명시 등록으로 둔다 |
| 7 | `roles` 클레임 | PDP 판정 | **일부러 다름.** §9.3 권고 |
| 8 | 엔타이틀먼트 관리 카탈로그 | OS Govern 레지스트리 | **변형.** 같은 점: 자원을 담는 그릇이고, 자원을 넣으려면 그 자원에 대한 권한과 그릇 소유가 둘 다 필요하며, 쓰이는 자원은 뺄 수 없다. 다른 점: Entra 카탈로그는 위임 단위(카탈로그 소유자 · 작성자)이고 테넌트 안에 여럿이다. 우리 레지스트리는 테넌트에 하나인 "등록된 패키지 카탈로그 + 인계된 자원 인스턴스" 목록이다. 카탈로그 소유자 같은 위임은 v0.1에 두지 않고 열린 질문으로 남긴다(Q5) |
| 9 | 액세스 패키지 | 제공 프로파일 | **변형.** 같은 점: 여러 자원 역할을 한 단위로 묶어 배정하고, 배정은 묶음 단위로 만료 · 회수된다. 다른 점: ① 프로파일은 **판이 불변**이고 바꾸면 새 판이다. Entra 패키지는 고칠 수 있고, 자원 역할을 빼면 기존 배정자의 접근도 자동으로 회수된다(RES). 우리는 기존 배정을 새 판에 자동으로 옮기지 않는다(역할 모델 §3 Decision). ② 프로파일은 **용량 · 수량 · 접속 조건**을 담는다(Entra에 없음). ③ Entra 패키지의 요청 정책(요청 대상 · 다단계 승인 · 사유 · 만료 · 검토 · 직무 분리)은 프로파일 배정 정책의 좋은 목록이다. 셀프 요청은 v0.1에 두지 않는다 |
| 10 | 접근 검토 · PIM | 뒤의 OS Govern 기능 | **뒤로.** 접근 검토의 "시작 시점 스냅숏 · 거부 = 배정 삭제 · 무응답 처리"와 PIM의 "적격 배정 + 활성화(MFA · 사유 · 기간)"는 원장 위의 기능으로 나중에 얹을 수 있다. 우리 배정에 이미 기간 · 사유 · 회수 상태가 있으므로 모양을 미리 막지 않는다 |

### 9.3 `roles` 클레임에 대한 권고

**권고: 테넌트 토큰에 행위 · 역할 단위 클레임을 넣지 않는다. 판정은 PDP(OS Govern 본체가 투영한 OpenFGA)로 한다. 토큰은 신원 · 테넌트 · 세션 증거(`acr` · `auth_time`)와, 이미 쓰는 콘솔 진입용 큰 역할(예: 회사 콘솔의 `tenant-admin`)만 싣는다.**

| 근거 | 내용 |
|---|---|
| 정본 하나(D-135 (3)) | 토큰 클레임은 원장의 또 다른 사본이 된다. 발급 뒤 만료까지 원장과 어긋난다 |
| 반영 지연 | Entra 액세스 토큰은 기본 60 ~ 90분, CAE에서도 그룹 · 정책 변경이 효과를 내기까지 최대 하루다([AT](https://learn.microsoft.com/en-us/entra/identity-platform/access-tokens), [CAE §Limitations](https://learn.microsoft.com/en-us/entra/identity/conditional-access/concept-continuous-access-evaluation)). 우리 게이트웨이는 이미 요청마다 배정을 다시 확인한다 |
| 크기 · 한도 | 그룹 클레임은 200개를 넘으면 빠지고 앱이 따로 읽어야 한다([ATC](https://learn.microsoft.com/en-us/entra/identity-platform/access-token-claims-reference)). Entra도 앱 역할을 큰 분류에만 쓰고 세부는 앱에 두라고 한다([ADDROLE](https://learn.microsoft.com/en-us/entra/identity-platform/howto-add-app-roles-in-apps#design-within-the-limit)) |
| 인스턴스 권한 | `roles`로는 "이 공간의 이 글"을 말할 수 없다. 어차피 PDP 질의가 필요하다 |
| 신원 원천 분리 | 사람 정본은 AD다. 권한을 Keycloak 클레임으로 밀어 넣으면 신원 어셈블리가 권한 원장을 알아야 한다. 각 제품 안의 계정 · 그룹 · 권한은 관리 층이 그 제품의 관리 기능으로 반영한다([목표와 층 구조](../specs/OS-GOVERN-GOAL-AND-IGA-BASE-v0.1.md) §2) |

뒤에 성능 때문에 캐시가 필요해지면, 클레임이 아니라 게이트웨이 쪽 짧은 수명 판정 캐시(모델 ID와 원장 판으로 무효화)로 둔다. 이것은 열린 질문 Q6으로 남긴다.

---

## 10. 지금 있는 것과 빈칸 (Entra 단계 기준)

| 단계 | 이미 있는 것(근거) | 빈칸 |
|---|---|---|
| 1 선언 | 서명된 패키지 판 · 게시 관문(D-132). 어셈블리 정의의 `handover[]`(resourceType · capacity) 검사([게시판 v0.1](../specs/NOTICE-BOARD-ASSEMBLY-v0.1.md) §1) | **권한 카탈로그 계약 없음**(행위 · 자원 유형 · 위험 · 집행 신고). 표준 조사 §16.1은 권고뿐 |
| 2 수락 | 테넌트 선언의 제공 패키지 목록(`x9.declarations`). 테넌트 승인: 제안 · 챌린지 · 승인, 새 MFA(`acr` · `auth_time` 5분), 승인마다 별도 로그인(승인 문서 §Tenant requests, §Company Console approvals). **범위 넓히기 두 서명**: `x9.scope_changes`, 이전 · 이후 범위와 digest(승인 문서 §Scope widening, Core 070) | **카탈로그 등록 기록 없음**(테넌트별 등록 판 · 모델 ID). 등록 승인 화면 없음 |
| 3 배정 | 자원 인계 + 좌석 배정: `portal_governance.resources`(용량 1 ~ 500), `assignments`(`active` · `revoked`), `events`(`handover` · `assign` · `revoke`). 인계는 Core의 `x9.active_resource`가 확인(승인 문서 §Worker reads) | **역할 판 · 역할 배정 없음**. 지금 배정은 Entra의 "기본 접근"(역할 없이 앱에 배정)에 해당한다. 문맥(공간 · 조직) · 기간 없음 |
| 4 집행 | 포털 게이트웨이가 **매 요청** 구성원의 배정과 어셈블리 활성 상태를 다시 확인하고, 신원 헤더는 서버가 쓴다(승인 문서 §Worker reads) | **PDP 없음.** 게이트웨이 판정은 좌석 유무뿐이다. 모듈 안 행위 판정(글 쓰기 · 지우기)이 없다 |
| 5 생애주기 | 모양이 같은 제품 판 갱신 = 플랫폼 MFA 계획, 테넌트가 보는 기록 `x9.maintenance_events` · `GET /api/v1/tenant/maintenance`(D-134, 승인 문서 §Product version update) | **카탈로그 판 올림 · 폐기 · 등록 해제 절차 없음** |
| 6 거버넌스 | 제공 프로파일 · 역할 모델 설계(v0.1, 화면 더미) | 레지스트리 · 원장 · 프로파일 실행 구현 없음. 검토 · PIM은 뒤 |
| 7 다중 테넌트 | 테넌트마다 발급자 · 승인 · 원장. 여러 테넌트를 다루는 회사 역할 없음(D-125) | — |

---

## 11. 권고 순서 (G1 ~ G5를 Entra 단계로 다시 적음)

| 순서 | 단위 | Entra 단계 | 하는 일 | 합격 기준(초안) |
|---|---|---|---|---|
| 1 | **G1 카탈로그 계약** | 1 선언 | 패키지 판이 싣는 권한 카탈로그 형식(OpenFGA 모듈 파일 + 메타데이터 JSON, 표준 조사 §16.1)과 게시 관문 검사(M1 ~ M6, 서명, 폐기 표시 규칙). Entra 대응: `appRoles`의 `id` · `value` · `displayName` · `isEnabled` → 행위 ID · 표시 · `deprecated` | 게시판 패키지 카탈로그가 관문을 통과하고, 잘못된 카탈로그가 거절된다 |
| 2 | **G2 레지스트리 · 본체** | 2 수락 · 3 배정 · 5 생애주기 | 테넌트 전용 PostgreSQL의 OS Govern 본체: 등록 기록(= 서비스 주체), 역할 정의 · 판, 배정(= `appRoleAssignment` + 문맥 · 기간), 승인 · 감사. 등록은 아무 권한도 주지 않는다. 판 올림 = 새 등록, 폐기 = `deprecated` 단계 | 등록 전 거부, 등록만으로 허용 없음, 배정 뒤 허용, 폐기 행위 새 배정 거절(일회용 DB 시험) |
| 3 | **G3 OpenFGA 패키지** | 4 집행(판정 엔진) | OpenFGA를 Fabric 제품으로(D-135 (2)). 원장 → 모델 판 · 튜플 투영, 언제든 다시 만들기 | 격리에서 인스턴스 Ready, 원장에서 다시 만든 결과가 같다 |
| 4 | **G4 거버넌스 서비스 어셈블리** | 2 수락(테넌트 안 설치) | 테넌트 아래 OS Govern 본체 + OpenFGA + PostgreSQL 조합. 테넌트 승인(업무 계획)으로 만든다. 회사 콘솔에 등록 · 역할 · 배정 화면(호스트 화면, D-132) | 격리 E2E: 등록 → 역할 판 발행 → 배정 |
| 5 | **G5 게이트웨이 집행 전환** | 4 집행 | 게이트웨이의 좌석 확인을 PDP 질의로 바꾼다. 처음에는 "앱 진입"(= Entra 배정 필수) 하나, 그다음 모듈 행위(글 쓰기 · 지우기). 회수 즉시 거부를 유지 | 회수 뒤 다음 요청이 403, 세부 행위 판정이 단건 · 목록에서 같다 |

거버넌스 단계(검토 · PIM · 셀프 요청 · 위임)는 G5 뒤에 실제 요구가 생기면 Entra §7의 목록에서 고른다.

---

## 12. 열린 질문과 확인 못 한 것

### 12.1 열린 질문(우리 설계)

| # | 질문 | 메모 |
|---|---|---|
| Q1 | 카탈로그 등록에도 플랫폼 서명이 필요한가, 테넌트 수락 한 서명이면 되는가 | 범위 넓히기(D-133)는 두 서명이다. 카탈로그 등록은 이미 테넌트 범위 안의 패키지에 대한 것이라 한 서명 후보. 높은 위험 행위가 있으면 2인 승인 |
| Q2 | 테넌트 전용 역할 · 행위(Entra는 서비스 주체에 테넌트 전용 앱 역할 허용)를 둘 것인가 | 우리 역할은 이미 테넌트 소유. 테넌트 전용 **행위**는 두지 않는 것이 후보(행위는 패키지가 집행해야 의미가 있다, 표준 조사 R12) |
| Q3 | 등록 해제 · 배정 기록의 보존 기간과 복원 | Entra는 30일 소프트 삭제. 우리는 원장 기록을 지우지 않고 상태로 남기는 것이 후보 |
| Q4 | 앱 진입(좌석)과 행위 권한을 한 모델에 둘지 | 지금 좌석 배정을 G2 배정의 특수형(기본 접근)으로 옮기는 안 |
| Q5 | 카탈로그 소유자 같은 위임(테넌트 안 하위 관리자) | Entra 카탈로그 위임 모델이 참고. v0.1 밖 |
| Q6 | 판정 캐시 | 클레임 대신 게이트웨이 짧은 수명 캐시, 무효화 키 |
| Q7 | 셀프 요청 · 다단계 승인(액세스 패키지 정책)을 제공 프로파일에 언제 둘지 | 직무 분리 · 자기 승인 금지는 이미 역할 모델에 있음 |

### 12.2 확인 못 한 것 · 공식 문서 어긋남

| # | 내용 | 상태 |
|---|---|---|
| U1 | 응용 객체에 새로 더한 앱 역할이 기존 고객 테넌트 서비스 주체에 나타나는 시점 · 장치 | **확정 불가.** 공식 문서 다섯 곳이 어긋남(§6.1). 가장 구체적인 문장은 "동기화는 즉시도 연속도 아님"(SPUPD) |
| U2 | 고객 테넌트에서 역할 `value`를 바꾼 뒤 토큰에 언제 반영되는가 | 공식 문장 없음. 비공식 Q&A만 있음 |
| U3 | 삭제된 앱 역할의 기존 `appRoleAssignment` 운명 | 공식 문장 없음 |
| U4 | 홈 테넌트 응용 객체 삭제가 고객 테넌트 서비스 주체에 미치는 영향(토큰 미발급 외) | "토큰이 발급되지 않는다"만 확인 |
| U5 | 고객 서비스 주체 삭제 · 복원 때 동의 · 배정의 운명 | 공식 문장 없음 |
| U6 | 배정 회수가 효력을 내는 시점 | 공식 문장 없음. 토큰 수명 · CAE "최대 하루"만 |
| U7 | 제3자 API가 CAE 중요 이벤트에 참여하는 공개 계약 | 찾지 못함 |
| U8 | "Visible to users?" ↔ `HideApp` 태그 | 읽은 문서에 없음 |
| U9 | 액세스 패키지의 앱 역할 배정이 `appRoleAssignment` 객체로 만들어지는지(문서는 "앱 역할에 들어간다"만 적음), 패키지에 자원 역할을 **더하면** 기존 배정자에게 바로 주어지는지 | Graph 엔타이틀먼트 참조를 읽지 않음 |
| U10 | 관리 단위로 앱을 범위 지정할 수 없다 | 관리 단위 구성원 목록에서 추론 |
| U11 | 표준 조사 U5(새 요청 권한의 재동의 명시 문장) | **해소**: HUP |
| 어긋남 | 관리자 동의 URL 모양(GAC ↔ V2AC), Graph 응용 권한 승인자(CWF ↔ GAC), 기본 동의 정책 목록(CUC ↔ MACP), `groupMembershipClaims` 값(MANI ↔ APPUPD), 암시적 흐름 그룹 한도 5 ↔ 6(GC ↔ RBAC), 재동의의 효과(HUP ↔ CTD), 앱 복원 때 서비스 주체(AOSP ↔ DRFAQ ↔ DIRRES), 수명 주기 워크플로 한도 50 ↔ 100(LIC ↔ LCW), 거버넌스 라이선스 문구, 카탈로그 자원 종류(OV · CAT ↔ RES) | 본문 해당 절에 표시 |

---

## 13. 근거

모두 2026-12-02에 읽었다. 날짜는 `ms.date` / `updated_at`이다.

**Entra ID — 앱 · 선언 · 동의 · 배정 · 집행 · 생애주기** (접두사 `https://learn.microsoft.com/en-us/entra/`)

| 열쇠 | 문서 | 날짜 |
|---|---|---|
| AOSP | [identity-platform/app-objects-and-service-principals](https://learn.microsoft.com/en-us/entra/identity-platform/app-objects-and-service-principals) | 2024-10-01 / 2026-06-15 |
| HAA | [identity-platform/how-applications-are-added](https://learn.microsoft.com/en-us/entra/identity-platform/how-applications-are-added) | 2022-10-26 / 2026-06-15 |
| TRN | [training: Explore application objects and service principals](https://learn.microsoft.com/en-us/training/modules/register-apps-use-microsoft-entra-id/3-explore-application-objects-service-principals)(Microsoft Learn 교육 단원, 색인 제외) | 2024-03-18 / 2026-10-28 |
| ADDROLE | [identity-platform/howto-add-app-roles-in-apps](https://learn.microsoft.com/en-us/entra/identity-platform/howto-add-app-roles-in-apps) | 2026-09-25 / 2026-09-25 |
| MANI | [identity-platform/reference-microsoft-graph-app-manifest](https://learn.microsoft.com/en-us/entra/identity-platform/reference-microsoft-graph-app-manifest) | 2025-02-03 / 2026-09-25 |
| PUBV | [identity-platform/publisher-verification-overview](https://learn.microsoft.com/en-us/entra/identity-platform/publisher-verification-overview) | 2024-08-13 / 2026-06-15 |
| PCO | [identity-platform/permissions-consent-overview](https://learn.microsoft.com/en-us/entra/identity-platform/permissions-consent-overview) | 2025-03-18 / 2026-06-25 |
| MT | [identity-platform/howto-convert-app-to-be-multi-tenant](https://learn.microsoft.com/en-us/entra/identity-platform/howto-convert-app-to-be-multi-tenant) | 2024-11-13 / 2026-06-15 |
| V2AC | [identity-platform/v2-admin-consent](https://learn.microsoft.com/en-us/entra/identity-platform/v2-admin-consent) | 2023-11-08 / 2026-06-15 |
| SCOPES | [identity-platform/scopes-oidc](https://learn.microsoft.com/en-us/entra/identity-platform/scopes-oidc) | 2025-07-24 / 2026-09-30 |
| CTD | [identity-platform/consent-types-developer](https://learn.microsoft.com/en-us/entra/identity-platform/consent-types-developer) | 2025-05-21 / 2026-11-10 |
| HUP | [identity-platform/howto-update-permissions](https://learn.microsoft.com/en-us/entra/identity-platform/howto-update-permissions) | 2024-10-01 / 2026-08-26 |
| RESTAPP | [identity-platform/howto-restore-app](https://learn.microsoft.com/en-us/entra/identity-platform/howto-restore-app) | 2023-06-21 / 2026-06-15 |
| ATC | [identity-platform/access-token-claims-reference](https://learn.microsoft.com/en-us/entra/identity-platform/access-token-claims-reference) | 2023-05-26 / 2026-07-24 |
| IDC | [identity-platform/id-token-claims-reference](https://learn.microsoft.com/en-us/entra/identity-platform/id-token-claims-reference) | 2023-05-30 / 2026-06-15 |
| VSR | [identity-platform/scenario-protected-web-api-verification-scope-app-roles](https://learn.microsoft.com/en-us/entra/identity-platform/scenario-protected-web-api-verification-scope-app-roles) | 2025-01-30 / 2026-06-15 |
| CV | [identity-platform/claims-validation](https://learn.microsoft.com/en-us/entra/identity-platform/claims-validation) | 2025-03-21 / 2026-06-15 |
| CCF | [identity-platform/v2-oauth2-client-creds-grant-flow](https://learn.microsoft.com/en-us/entra/identity-platform/v2-oauth2-client-creds-grant-flow) | 2026-01-30 / 2026-06-15 |
| RBAC | [identity-platform/custom-rbac-for-developers](https://learn.microsoft.com/en-us/entra/identity-platform/custom-rbac-for-developers) | 2023-01-06 / 2026-06-15 |
| OC | [identity-platform/optional-claims](https://learn.microsoft.com/en-us/entra/identity-platform/optional-claims) | 2026-11-30 / 2026-12-01 |
| AT | [identity-platform/access-tokens](https://learn.microsoft.com/en-us/entra/identity-platform/access-tokens) | 2025-05-14 / 2026-07-17 |
| CTL | [identity-platform/configurable-token-lifetimes](https://learn.microsoft.com/en-us/entra/identity-platform/configurable-token-lifetimes) | 2026-04-08 / 2026-06-15 |
| AUTHCTX | [identity-platform/developer-guide-conditional-access-authentication-context](https://learn.microsoft.com/en-us/entra/identity-platform/developer-guide-conditional-access-authentication-context) | 2025-09-11 / 2026-10-06 |
| APPCAE | [identity-platform/app-resilience-continuous-access-evaluation](https://learn.microsoft.com/en-us/entra/identity-platform/app-resilience-continuous-access-evaluation) | 2024-11-18 / 2026-06-15 |
| CC | [identity-platform/claims-challenge](https://learn.microsoft.com/en-us/entra/identity-platform/claims-challenge) | 2024-04-10 / 2026-06-15 |
| GC | [identity/hybrid/connect/how-to-connect-fed-group-claims](https://learn.microsoft.com/en-us/entra/identity/hybrid/connect/how-to-connect-fed-group-claims) | 2025-04-09 / 2026-02-26 |
| CAAPPS | [identity/conditional-access/concept-conditional-access-cloud-apps](https://learn.microsoft.com/en-us/entra/identity/conditional-access/concept-conditional-access-cloud-apps) | 2026-03-24 / 2026-11-17 |
| CAE | [identity/conditional-access/concept-continuous-access-evaluation](https://learn.microsoft.com/en-us/entra/identity/conditional-access/concept-continuous-access-evaluation) | 2026-04-08 / 2026-09-22 |
| GAC | [identity/enterprise-apps/grant-admin-consent](https://learn.microsoft.com/en-us/entra/identity/enterprise-apps/grant-admin-consent) | 2025-03-25 / 2026-08-27 |
| UAC | [identity/enterprise-apps/user-admin-consent-overview](https://learn.microsoft.com/en-us/entra/identity/enterprise-apps/user-admin-consent-overview) | 2025-03-18 / 2026-02-19 |
| CWF | [identity/enterprise-apps/configure-admin-consent-workflow](https://learn.microsoft.com/en-us/entra/identity/enterprise-apps/configure-admin-consent-workflow) | 2024-12-29 / 2026-02-19 |
| RAC | [identity/enterprise-apps/review-admin-consent-requests](https://learn.microsoft.com/en-us/entra/identity/enterprise-apps/review-admin-consent-requests) | 2025-04-08 / 2026-03-19 |
| CUC | [identity/enterprise-apps/configure-user-consent](https://learn.microsoft.com/en-us/entra/identity/enterprise-apps/configure-user-consent) | 2025-06-15 / 2026-08-04 |
| MACP | [identity/enterprise-apps/manage-app-consent-policies](https://learn.microsoft.com/en-us/entra/identity/enterprise-apps/manage-app-consent-policies) | 2026-01-22 / 2026-11-19 |
| CLS | [identity/enterprise-apps/configure-permission-classifications](https://learn.microsoft.com/en-us/entra/identity/enterprise-apps/configure-permission-classifications) | 2025-03-03 / 2026-06-15 |
| RISK | [identity/enterprise-apps/configure-risk-based-step-up-consent](https://learn.microsoft.com/en-us/entra/identity/enterprise-apps/configure-risk-based-step-up-consent) | 2025-05-21 / 2026-06-15 |
| PROPS | [identity/enterprise-apps/application-properties](https://learn.microsoft.com/en-us/entra/identity/enterprise-apps/application-properties) | 2026-10-20 / 2026-10-21 |
| ASSIGN | [identity/enterprise-apps/assign-user-or-group-access-portal](https://learn.microsoft.com/en-us/entra/identity/enterprise-apps/assign-user-or-group-access-portal) | 2026-04-01 / 2026-10-06 |
| DRFAQ | [identity/enterprise-apps/delete-recover-faq](https://learn.microsoft.com/en-us/entra/identity/enterprise-apps/delete-recover-faq) | 2024-02-21 / 2026-06-15 |
| DEACT | [identity/enterprise-apps/deactivate-application-portal](https://learn.microsoft.com/en-us/entra/identity/enterprise-apps/deactivate-application-portal)(정본 이름 deactivate-app-registration) | 2026-10-15 / 2026-10-15 |
| DELSP | [identity/enterprise-apps/delete-application-portal](https://learn.microsoft.com/en-us/entra/identity/enterprise-apps/delete-application-portal) | 2025-03-06 / 2026-03-03 |
| RESTSP | [identity/enterprise-apps/restore-application](https://learn.microsoft.com/en-us/entra/identity/enterprise-apps/restore-application) | 2025-02-28 / 2026-06-15 |
| DISSP | [identity/enterprise-apps/disable-user-sign-in-portal](https://learn.microsoft.com/en-us/entra/identity/enterprise-apps/disable-user-sign-in-portal) | 2026-10-15 / (확인 안 함) |
| MAP | [identity/enterprise-apps/manage-application-permissions](https://learn.microsoft.com/en-us/entra/identity/enterprise-apps/manage-application-permissions) | 2025-03-03 / 2026-02-19 |
| RESTPERM | [identity/enterprise-apps/restore-permissions](https://learn.microsoft.com/en-us/entra/identity/enterprise-apps/restore-permissions) | 2023-07-05 / 2026-06-15 |
| DSL | [identity/users/directory-service-limits-restrictions](https://learn.microsoft.com/en-us/entra/identity/users/directory-service-limits-restrictions) | 2026-11-13 / 2026-11-17 |
| PR | [identity/role-based-access-control/permissions-reference](https://learn.microsoft.com/en-us/entra/identity/role-based-access-control/permissions-reference) | 2026-11-03 / 2026-11-12 |
| CEA | [identity/role-based-access-control/custom-enterprise-apps](https://learn.microsoft.com/en-us/entra/identity/role-based-access-control/custom-enterprise-apps) | 2025-01-03 / 2026-02-19 |
| CCP | [identity/role-based-access-control/custom-consent-permissions](https://learn.microsoft.com/en-us/entra/identity/role-based-access-control/custom-consent-permissions) | 2025-03-30 / 2026-02-19 |
| AU | [identity/role-based-access-control/administrative-units](https://learn.microsoft.com/en-us/entra/identity/role-based-access-control/administrative-units) | 2024-10-29 / 2026-02-19 |
| MTO | [identity/multi-tenant-organizations/overview](https://learn.microsoft.com/en-us/entra/identity/multi-tenant-organizations/overview) | 2026-03-18 / 2026-03-27 |
| CTA | [external-id/cross-tenant-access-overview](https://learn.microsoft.com/en-us/entra/external-id/cross-tenant-access-overview) | 2025-03-28 / 2026-10-13 |

**Microsoft Graph v1.0 참조** (접두사 `https://learn.microsoft.com/en-us/graph/api/`)

| 열쇠 | 문서 | 날짜 |
|---|---|---|
| APPROLE | [resources/approle](https://learn.microsoft.com/en-us/graph/api/resources/approle) | 2024-04-03 / 2025-09-04 |
| PSCOPE | [resources/permissionscope](https://learn.microsoft.com/en-us/graph/api/resources/permissionscope) | 2024-04-03 / 2025-09-04 |
| SP | [resources/serviceprincipal](https://learn.microsoft.com/en-us/graph/api/resources/serviceprincipal) | 2026-11-02 / 2026-11-17 |
| O2PG | [resources/oauth2permissiongrant](https://learn.microsoft.com/en-us/graph/api/resources/oauth2permissiongrant) | 2024-07-22 / 2024-11-21 |
| ARA | [resources/approleassignment](https://learn.microsoft.com/en-us/graph/api/resources/approleassignment) | 2024-08-08 / 2025-05-23 |
| APPUPD | [application-update](https://learn.microsoft.com/en-us/graph/api/application-update) | 2025-05-23 / 2026-06-19 |
| SPUPD | [serviceprincipal-update](https://learn.microsoft.com/en-us/graph/api/serviceprincipal-update) | 2024-10-01 / 2026-05-19 |
| ARAT | [serviceprincipal-post-approleassignedto](https://learn.microsoft.com/en-us/graph/api/serviceprincipal-post-approleassignedto) | 2024-08-14 / 2025-07-23 |
| GRPARA | [group-post-approleassignments](https://learn.microsoft.com/en-us/graph/api/group-post-approleassignments) | 2024-10-15 / 2025-07-23 |
| APPDEL | [application-delete](https://learn.microsoft.com/en-us/graph/api/application-delete) | 2024-04-04 / 2026-05-14 |
| DIRRES | [directory-deleteditems-restore](https://learn.microsoft.com/en-us/graph/api/directory-deleteditems-restore) | 2025-11-17 / 2026-05-01 |

**Entra ID Governance** (접두사 `https://learn.microsoft.com/en-us/entra/id-governance/`)

| 열쇠 | 문서 | 날짜 |
|---|---|---|
| OV | [entitlement-management-overview](https://learn.microsoft.com/en-us/entra/id-governance/entitlement-management-overview) | 2024-11-25 / 2026-10-29 |
| CAT | [entitlement-management-catalog-create](https://learn.microsoft.com/en-us/entra/id-governance/entitlement-management-catalog-create) | 2024-07-15 / 2026-10-06 |
| DEL | [entitlement-management-delegate](https://learn.microsoft.com/en-us/entra/id-governance/entitlement-management-delegate) | 2024-02-20 / 2026-08-13 |
| RES | [entitlement-management-access-package-resources](https://learn.microsoft.com/en-us/entra/id-governance/entitlement-management-access-package-resources) | 2025-06-25 / 2026-10-06 |
| REQ | [entitlement-management-access-package-request-policy](https://learn.microsoft.com/en-us/entra/id-governance/entitlement-management-access-package-request-policy) | 2025-06-26 / 2026-09-11 |
| APR | [entitlement-management-access-package-approval-policy](https://learn.microsoft.com/en-us/entra/id-governance/entitlement-management-access-package-approval-policy) | 2025-06-26 / 2026-04-09 |
| LIFE | [entitlement-management-access-package-lifecycle-policy](https://learn.microsoft.com/en-us/entra/id-governance/entitlement-management-access-package-lifecycle-policy) | 2025-06-26 / 2026-04-09 |
| SOD | [entitlement-management-access-package-incompatible](https://learn.microsoft.com/en-us/entra/id-governance/entitlement-management-access-package-incompatible) | 2024-08-23 / 2026-04-09 |
| AUTO | [entitlement-management-access-package-auto-assignment-policy](https://learn.microsoft.com/en-us/entra/id-governance/entitlement-management-access-package-auto-assignment-policy) | 2026-08-05 / 2026-10-09 |
| LA | [entitlement-management-logic-apps-integration](https://learn.microsoft.com/en-us/entra/id-governance/entitlement-management-logic-apps-integration) | 2024-07-15 / 2026-04-09 |
| TS | [entitlement-management-troubleshoot](https://learn.microsoft.com/en-us/entra/id-governance/entitlement-management-troubleshoot) | 2025-06-02 / 2026-04-09 |
| ARO | [access-reviews-overview](https://learn.microsoft.com/en-us/entra/id-governance/access-reviews-overview) | 2026-03-12 / 2026-04-09 |
| ARC | [create-access-review](https://learn.microsoft.com/en-us/entra/id-governance/create-access-review) | 2026-03-12 / 2026-04-09 |
| ARX | [complete-access-review](https://learn.microsoft.com/en-us/entra/id-governance/complete-access-review) | 2026-03-12 / 2026-04-09 |
| LCW | [what-are-lifecycle-workflows](https://learn.microsoft.com/en-us/entra/id-governance/what-are-lifecycle-workflows) | 2026-11-03 / 2026-11-17 |
| PIM | [privileged-identity-management/pim-configure](https://learn.microsoft.com/en-us/entra/id-governance/privileged-identity-management/pim-configure) | 2026-11-17 / 2026-11-24 |
| PIMG | [privileged-identity-management/concept-pim-for-groups](https://learn.microsoft.com/en-us/entra/id-governance/privileged-identity-management/concept-pim-for-groups) | 2026-04-23 / 2026-09-23 |
| LIC | [licensing-fundamentals](https://learn.microsoft.com/en-us/entra/id-governance/licensing-fundamentals) | 2026-07-29 / 2026-11-17 |
| AUD | [identity/monitoring-health/concept-audit-logs](https://learn.microsoft.com/en-us/entra/identity/monitoring-health/concept-audit-logs) | 2026-06-05 / 2026-06-16 |
| RET | [identity/monitoring-health/reference-reports-data-retention](https://learn.microsoft.com/en-us/entra/identity/monitoring-health/reference-reports-data-retention) | 2026-01-06 / 2026-03-25 |

**Partner Center**

| 열쇠 | 문서 | 날짜 |
|---|---|---|
| GDAP | [partner-center/customers/gdap-introduction](https://learn.microsoft.com/en-us/partner-center/customers/gdap-introduction) | 2026-04-28 / 2026-05-27 |
| GDAPFAQ | [partner-center/customers/gdap-faq](https://learn.microsoft.com/en-us/partner-center/customers/gdap-faq) | 2025-03-12 / 2026-10-28 |

**비공식(결론의 근거로 쓰지 않음)**

- [Microsoft Q&A 354513 "changing role value in a multi tenant application"](https://learn.microsoft.com/en-us/answers/questions/354513/changing-role-value-in-a-multi-tenant-application)(질문 2021-04-12, 중재자 답 2021-04-26, 채택 표시 없음)

**우리 쪽**

- 결정: [기준선 v0.2](../architecture/OPENSPHERE-LAYER-BASELINE-v0.2.md) D-125 · D-131 · D-132 · D-133 · D-134 · D-135
- 설계: [역할 모델 v0.1](../specs/OS-GOVERN-ROLE-PERMISSION-MODEL-v0.1.md), [제공 프로파일 v0.1](../specs/OS-GOVERN-ASSEMBLY-PROFILES-v0.1.md), [공지 게시판 서비스 어셈블리 v0.1](../specs/NOTICE-BOARD-ASSEMBLY-v0.1.md)
- 조사: [표준 조사 v0.1](PERMISSION-CATALOG-STANDARDS-STUDY-v0.1.md), [Liferay 조사 v0.1](LIFERAY-MODULE-PERMISSION-STUDY-v0.1.md)
- 구현(Backbone main `1c570039`): `docs/osr/TENANT-APPROVAL.md`(§Tenant requests, §Scope widening, §Worker reads, §Company Console approvals, §Product version update), `products/tenant-portal/sql/governance.sql`
