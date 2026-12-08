# Microsoft Entra ID 권한 설정 화면 조사 v0.1 — 관리자 · 최종 사용자에게 권한 설정을 어떻게 보여 주나

**날짜:** 2026-12-02
**상태:** 조사(설계 아님). 이 문서로 바뀌는 결정은 없다. OS Govern 화면 명세의 입력이다.
**근거:** D-136(OS Govern 등록 · 배정 흐름의 참고는 Microsoft Entra ID + Entra ID Governance, 기준은 [목표와 층 구조](../specs/OS-GOVERN-GOAL-AND-IGA-BASE-v0.1.md)). 소유자 질문: "권한 설정 UI/UX는 충분히 조사 · 문서화됐는가." 답은 "아니다"였다. 앞선 [Entra ID 권한 흐름 조사 v0.1](ENTRA-ID-FLOW-STUDY-v0.1.md)(이하 "흐름 조사")은 객체 · 절차 · API를 다뤘고 화면은 거의 다루지 않았다. 이 문서가 그 빈칸을 채운다.
**작성:** Claude
**함께 읽는 문서:** 흐름 조사(단계 번호를 그대로 쓴다), [OS Govern 역할 · 권한 모델 v0.1](../specs/OS-GOVERN-ROLE-PERMISSION-MODEL-v0.1.md)(이하 "역할 모델", 특히 §7 RP-01 ~ RP-08), [OS Govern 제공 프로파일 v0.1](../specs/OS-GOVERN-ASSEMBLY-PROFILES-v0.1.md)(이하 "제공 프로파일"), OpenSphere 공통 UI/UX 정책 v1.0.0(이하 "UI 정책")

**읽는 법**

- 근거는 Microsoft 공식 공개 자료뿐이다. Microsoft Learn의 Entra 문서(how-to · 자습서 · 개요)와 그 문서에 실린 스크린숏, support.microsoft.com의 최종 사용자 도움말을 읽었다. 실제 테넌트에 로그인하지 않았다.
- 표의 `[GAC]` 같은 글자는 열쇠다. 열쇠마다 URL · `ms.date` · `updated_at`을 §16에 모았다. 흐름 조사와 같은 문서는 같은 열쇠를 쓴다. `§` 뒤는 그 문서의 절 이름이다.
- **[그림]** 은 문장에는 없고 **문서에 실린 스크린숏에서 읽은** 내용이다(열 이름 · 버튼 · 배치). 스크린숏은 문서 본문보다 오래된 것이 섞여 있다(옛 Azure 포털 틀의 2019년 그림도 있다). 그림에서 읽은 것은 모두 실제 화면과 다를 수 있다.
- **[실화면]** 은 "확인 필요(실제 화면)"이다. 문서가 말하지 않거나, 문서와 그림이 다르거나, 그림이 오래돼 실제 포털에서 확인해야 하는 것이다. §15에 번호(V-nn)로 모았다.
- **[어긋남]** 은 공식 문서끼리(또는 문장과 그림이) 맞지 않는 곳, **[확인 못 함]** 은 공식 근거를 찾지 못한 것, **[추론]** 은 문서 문장에서 끌어낸 해석이다. 문서가 말하지 않는 화면 세부는 추측으로 메우지 않았다.
- 화면 이름 · 버튼 · 탭 · 열 이름은 영어 원문 그대로 적는다(실제 화면과 맞춰 보기 쉽게). Microsoft의 한국어 Learn 문서는 기계 번역(`ms.translationtype: MT`)이라 한국어 포털의 실제 문구는 따로 확인해야 한다(V-15).
- 모든 문서는 2026-12-02에 읽었다. 우리 쪽 근거는 이 저장소 문서, OS Govern UI 더미(로컬 시뮬레이션), Backbone main `b70c94d6`의 `products/tenant-portal/web/src/portal.html` · `docs/osr/TENANT-APPROVAL.md`(이하 "승인 문서")다.

---

## 0. 핵심 결론

| # | 결론 | 근거 절 |
|---|---|---|
| 1 | Entra의 권한 화면은 **한 틀**로 되어 있다. 목록 → 객체 세부(왼쪽 하위 메뉴) → 오른쪽 측면 창(고르기 · 만들기 · 승인). 만드는 일은 탭 마법사이고 마지막 탭은 언제나 검토다. 이 틀은 Carbon v12의 목록 · 세부 탭 · 측면 패널 · 진행 표시기로 그대로 옮길 수 있다 | §2 · §10 |
| 2 | 결정 화면(동의 창)은 **결정에 필요한 열한 가지**를 한 화면에 모은다: 누구 이름으로, 어느 앱이, 누가 냈고 확인됐는지, 무엇을 원하는지(펼치면 설명), 어디서 되돌리는지, 수상하면 어디에 알리는지. 관리자에게는 "조직 전체로"라는 체크 상자가 **꺼진 채로** 나온다 | §3.2 |
| 3 | Entra의 배정 화면은 단순하다(사람 고르기 → 역할 고르기 → Assign). 기간 · 사유 · 문맥이 없다. 그것은 PIM(기간 · 적격/활성)과 액세스 패키지(정책 · 사유 · 시작/끝)에 따로 있다. 우리 배정은 이 셋을 **한 측면 패널**로 합쳐야 한다 | §4 · §6 · §8 · §11 |
| 4 | "왜 이 사람이 접근하나"를 Entra는 **조각으로만** 보여 준다: 역할 목록의 배정 경로 열(Direct/Group), 엔타이틀먼트 보고서(패키지 · 정책), 감사 로그, 조건부 액세스 What If. 앱 안 권한의 이유는 보여 주지 않는다(앱의 일). 우리는 원장에서 **배정 → 역할 판 → 규칙 → 판정** 사슬을 한 화면으로 내야 한다(RP-08) | §9 · §11.4 |
| 5 | 문서가 적는 Entra의 함정 다섯: ① 관리자 동의 기본 = 모든 사용자 접근 ② 비활성 역할의 기존 배정은 계속 효력 ③ 패키지에서 자원 역할을 빼면 기존 배정자 접근이 자동 회수 ④ 반영 지연(최대 24시간, "잠시 뒤 Refresh") ⑤ 요청자가 관리자 동의 요청의 상태를 볼 수 없다. 우리 화면은 다섯 모두를 구조로 피한다 | §3 · §4 · §6 · §11 |
| 6 | 지금 우리 실제 화면(회사 콘솔)은 Entra 대응 화면에 견주어 **배정 양식**(36자 ID 직접 입력, 역할 · 문맥 · 기간 · 사유 없음), **승인 대기**(거절 없음, 전후 비교 없음, 기록 화면 없음), **회수**(확인 단계 없음), **"왜" 화면**(없음), **카탈로그 등록 검토**(없음)에서 가장 크게 빈다 | §14 |

---

## 1. 범위와 단계 대응

이 문서의 절은 요청받은 흐름 A ~ H를 따르고, 흐름 조사의 단계 번호(1 선언 ~ 7 다중 테넌트)에 맞춘다.

| 이 문서 | 다루는 화면 | 흐름 조사 단계 |
|---|---|---|
| §2 | 관리 센터의 정보 구조 | (공통) |
| §3 (A) | 앱 권한 · 동의 · 동의 요청 · 동의 설정 | **단계 2 수락**(흐름 조사 §3) |
| §4 (B) | 앱 역할 만들기 폼, 사용자 · 그룹 배정 | **단계 1 선언**(§2.2) · **단계 3 배정**(§4) · **단계 5 생애주기**(§6.2) |
| §5 (C) | 디렉터리 역할 목록 · 배정 · 사용자 정의 역할 마법사 | 단계 3 배정의 두 번째 참조 |
| §6 (D) | 카탈로그 · 액세스 패키지 마법사 · 배정 · 직무 분리 | **단계 6 거버넌스**(§7.1 · §7.2) |
| §7 (E) | My Access · My Apps · My Account · My Groups | 단계 6(최종 사용자 쪽) · 단계 3의 결과가 보이는 곳 |
| §8 (F) | 접근 검토 · PIM | 단계 6(§7.3), 뒤의 기능 |
| §9 (G) | "왜 접근하나"를 보여 주는 화면 | **단계 4 집행**(§5)의 설명 쪽 · 단계 6 감사(§7.4) |
| §10 (H) | 화면 공통 패턴 | (공통) |
| §11 ~ §14 | OpenSphere 대응 · 화면 목록 · 원칙 · 빈칸 | 흐름 조사 §9 · §10에 대응 |

단계 7(다중 테넌트)은 화면이 따로 없다. 게시자가 고객 테넌트에 밀어 넣는 화면이 없다는 것 자체가 결론이다(흐름 조사 §8).

---

## 2. 관리 센터의 정보 구조

| 항목 | 내용 | 근거 |
|---|---|---|
| 제품 영역 | 왼쪽 메뉴가 제품별이다: **Entra ID**(사용자 · 그룹 · 장치 · 앱 · 역할 · 인증 방법), **ID Protection**, **ID Governance**(엔타이틀먼트 관리 · 접근 검토 · 수명 주기 워크플로), **Verified ID**, **Global Secure Access**. 맨 위에 설정 · 기능 · 문서를 찾는 검색 줄 | [EAC] §Overview · §Explore |
| 첫 화면 | Home: 테넌트 개요(이름 · ID · 라이선스), 권장 조치, 배포 안내, 최근 활동 | [EAC] §Explore |
| 권한이 사는 곳 | 권한 설정이 **네 군데**에 나뉜다. ① Entra ID › Enterprise apps › (앱) › Permissions · Users and groups ② Entra ID › App registrations › (앱) › App roles · API permissions ③ Entra ID › Roles & admins ④ ID Governance › Entitlement management · Access Reviews · Privileged Identity Management | [GAC], [AUG], [ADDROLE], [MRP], [APC], [ARC], [PIMADD] |
| 객체 세부 화면 | 이동 경로(Home › Enterprise applications › All applications › 앱 이름) → 제목 "앱 이름 ǀ 하위 화면 이름" → 객체 종류 표시 → 왼쪽 하위 메뉴. 엔터프라이즈 앱의 하위 메뉴는 묶음 셋이다: **Manage**(Properties · Owners · Roles and administrators · Users and groups · Single sign-on · Provisioning · Self-service · Custom security attributes), **Security**(Conditional Access · Permissions · Token encryption), **Activity**(Sign-in logs · Usage & insights) **[그림]** | [GAC] 그림 `grant-tenant-wide-admin-consent.png`, [AUG] 그림 `assign-user.png` |
| 명령 줄 | 목록 위에 그 화면의 동작이 한 줄로 있다. 예: Users and groups의 `Add user/group · Edit assignment · Remove assignment · Update credential · Refresh · Manage view`. 고른 행이 없으면 Edit · Remove는 흐리다 **[그림]** | [AUG] 그림 |
| 사용자 세부 화면 | 왼쪽 하위 메뉴: Overview · Audit logs · Sign-in logs · Diagnose and solve problems · Custom security attributes · **Assigned roles** · Administrative units · **Groups** · **Applications** · Licenses · Devices **[그림]**. Applications 화면의 내용은 읽은 문서에 없다(V-06) | [VA] 그림 `user-role-assignments.png` |
| 최종 사용자 포털 | 관리 센터와 **다른 사이트**다: My Apps(앱 실행 · 내 동의), My Access(요청 · 승인 · 검토 · 역할 활성화), My Account(보안 정보 · 장치 · 조직), My Groups | [MYAO], [MAAP], [SUP-MYACC], [SUP-GROUPS] |
| **[어긋남]** 경로 표기 | 같은 화면의 경로가 문서마다 다르다. `Entra ID › Enterprise apps`([GAC] · [AUG]) ↔ `Identity › Applications › Enterprise apps`([CUC]). `Entra ID › Roles & admins`([CRC]) ↔ `Identity › Roles & admins`([MRP] 1절). `Entitlement management › Access package`([APC]) ↔ `Access packages`([REP]). 메뉴 이름이 바뀌는 중인 것으로 보인다 **[추론]** (V-17) | 각 문서의 단계 2 |

---

## 3. A — 관리자: 앱 권한과 동의 (단계 2 수락)

### 3.1 엔터프라이즈 앱 › Permissions 화면

| 항목 | 내용 | 근거 |
|---|---|---|
| 누가 | Cloud Application Administrator 이상. Microsoft Graph 응용 권한까지 주려면 Privileged Role Administrator | [GAC] §Prerequisites |
| 어디 | Entra ID › Enterprise apps › All applications › (검색해서 앱 고름) › Security 묶음의 **Permissions** | [GAC] §Grant tenant-wide admin consent in Enterprise apps pane |
| 순서 | ① 앱을 검색해 연다 ② Permissions ③ 앱이 요구하는 권한을 **주의 깊게 검토** ④ 받아들이면 **Grant admin consent** ⑤ 관리 센터에서 새 창이 떠 테넌트 전체 동의를 묻는다(§3.2의 창) | [GAC] 같은 절 · §Construct the URL |
| 보이는 것 | 위쪽에 설명 문단 셋(이 목록이 무엇인지, 검토 · 회수 · 복원할 수 있다는 것, 요청 권한 자체는 앱 등록에서 바꾼다는 것)과 링크. 그 아래 **화면 폭을 채우는 주 버튼** `Grant admin consent for <테넌트 이름>`. 그 아래 탭 둘 **Admin consent · User consent**, 권한 검색 상자, 표 **[그림]** | [GAC] 그림 |
| 표의 열 | `API Name · Claim value · Permission · Type(Delegated/Application) · Granted through(Admin consent) · Granted by(An administrator)`. API 이름으로 묶어 보여 준다(예: Microsoft Graph 아래에 그 권한들) **[그림]** | [GAC] 그림, [MAP] 그림 `revoke-permissions.png` |
| 탭의 뜻 | Admin consent = 조직 전체에 적용되는 권한. User consent = 특정 사용자 · 그룹에게 준 권한 | [MAP] §Review and revoke permissions 5단계 |
| 세부 | 목록에서 권한을 고르면 **Permission Details** 창이 열린다. 창의 내용은 문서에 없다(V-19) | [MAP] 6단계 |
| 회수 | Admin consent 탭에서 그 권한의 **…** → **Revoke permission**. 확인 창이 뜨는지는 문서에 없다(V-03). **User consent 탭의 권한은 포털에서 회수할 수 없다**(Graph · PowerShell로만) | [MAP] §To revoke permissions · Note |
| 함정 ① | 테넌트 전체 동의는 **제한하지 않으면 모든 사용자가 앱에 들어오게** 한다. 막으려면 Properties에서 배정 필수를 켜고 배정한다. 이 사실은 Permissions 화면이 아니라 문서 머리말과 FAQ에 있다 | [GAC] 머리말, [ACWF] "approve the application, but not for everyone" |
| 함정 ② | 테넌트 전체 동의를 주면 **이미 테넌트 전체로 줬던 권한이 회수될 수 있다**(사용자 개인 동의는 그대로) | [GAC] Important |
| 함정 ③ | 회수해도 사용자가 다시 동의하는 것을 막지 못한다. 동적 동의 요청을 멈추거나 사용자 동의를 막아야 한다 | [MAP] 끝의 Note |
| 함정 ④ | 프로그램(Graph)으로 준 권한은 검토 · 확인 없이 즉시 효력이 난다. 화면의 "검토하고 누른다"는 안전장치가 API에는 없다 | [GAC] Caution |
| 다른 진입 | App registrations › (앱) › API permissions에서도 같은 동의를 준다. 여기서는 **Yes**를 묻는 확인이 뜨고, Status 열이 `Granted for <테넌트>`로 바뀐다 | [GAC] §App registrations pane, [ADDROLE] §Grant admin consent |

### 3.2 동의 창(consent prompt)의 내용

| # | 구성 요소 | 무엇을 돕나 | 근거 |
|---|---|---|---|
| 1 | 사용자 식별자(계정) | 누구 이름으로 동의하는지 | [ACE] §Building blocks 표 |
| 2 | 제목 | 사용자 흐름은 "Permissions requested". 관리자 흐름은 제목에 조직 전체 수락을 뜻하는 줄이 하나 더 붙는다고 문장은 적는다 | 같은 곳 |
| 3 · 4 | 앱 로고 · 앱 이름 | 내가 쓰려던 앱인지. **둘 다 개발자가 준 것이고 소유는 검증되지 않는다**고 창 설명이 직접 적는다 | 같은 곳 |
| 5 | 게시자 이름과 검증 표시 | 파란 "verified" 표시 = 게시자가 신원 검증을 마침. 검증되지 않았으면 이름 대신 "Unverified". 게시자 이름을 누르면 게시자 도메인 · 만든 날 · 인증 세부 · 회신 URL이 나온다 | 같은 곳 |
| 6 · 7 | Microsoft 365 인증, Microsoft 게시 여부 | 추가 신뢰 신호 | 같은 곳 |
| 8 | 권한 목록 | 앱이 요청하는 것. "This app would like to:" 아래 한 줄씩 **[그림]** | 같은 곳, 그림 `consent_prompt.png` |
| 9 | 권한 설명 | **펼침 화살표를 눌러야** 보인다. 설명은 권한을 내놓는 서비스가 쓴다. 응용 권한 설명은 대개 "로그인한 사용자 없이"로, 위임 권한은 "로그인한 사용자를 대신해"로 끝난다 | [ACE] 표, [MCR] §Evaluate a request |
| 10 | 되돌리는 곳 | My Apps 주소. 사용자가 Microsoft 것이 아닌 앱의 접근을 검토 · 제거하는 곳 | [ACE] 표 |
| 11 | 신고 | 수상한 앱을 알리는 "Report it here" | 같은 곳 |
| — | 버튼 | `Cancel`(보조) · `Accept`(주) **[그림]** | 그림 |

| 경우 | 화면 | 근거 |
|---|---|---|
| 사용자가 줄 수 있는 권한 | 일반 동의 창 | [ACE] §App requires a permission that the user has the right to grant |
| 같은 창을 관리자가 봄 | 체크 상자 **Consent on behalf of your organization**이 하나 더 있다. **기본은 꺼짐**이고, 켜야만 테넌트 전체 동의가 된다. Privileged Role Administrator 이상에게만 보인다(Cloud App Admin · App Admin에게는 안 보임) | 같은 절, 그림 `consent_prompt_1a.png` |
| 사용자가 줄 수 없는 권한(워크플로 꺼짐) | 제목 **Need admin approval**. 관리자만 줄 수 있다는 안내, "관리자 계정이 있으면 그 계정으로 로그인", "동의 없이 앱으로 돌아가기" 링크 둘. **할 수 있는 일이 없다** **[그림]** | [ACE] §no right to grant, 그림 `consent_prompt_2b.png`, [ACWO] |
| 같은 경우(워크플로 켜짐) | 제목 **Approval required**. 권한 목록, **사유 입력란**, "다른 계정으로 로그인", `Cancel · Request approval`. 사유를 써야 요청 버튼이 켜지는 것으로 보인다 **[그림]**. 보내면 **Request sent** 확인이 나온다. 여러 번 보내도 첫 요청만 관리자에게 간다 | [ACWO] 그림 `consent prompt-workflow-on.png`, [UACO] §How users request admin consent |
| 관리자 동의 흐름 | 관리자는 관리자 동의 창을 본다. 제목과 권한 설명이 "조직 전체"를 강조하도록 바뀐다고 문장은 적는다 | [ACE] §User is directed to the admin consent flow |
| **[어긋남]** | 위 문장과 달리 이 절의 그림(`consent_prompt_3a.png`)은 체크 상자가 있는 일반 창과 같다. 그림이 오래된 것으로 보인다 **[추론]** (V-01) | [ACE] 문장 ↔ 그림 |
| 위험 기반 단계 상향 | 위험한 요청(새로 등록된 미검증 다중 테넌트 앱이 기본 범위를 넘는 권한을 요청)이면 사용자 동의를 막고 관리자 승인이 필요하다고 알린다. 워크플로가 켜져 있으면 창에서 바로 요청을 보낸다. 꺼져 있으면 오류 `AADSTS90094`(관리자만 줄 수 있음) 또는 `AADSTS900941`(위험한 앱)이 나온다. 감사 로그에는 사유 "Risky application detected"가 남는다 | [RBSU] 머리말, [UCE] §Risky app |
| 관리자에게 보이는 위험 | 워크플로가 켜져 있으면 관리자에게도 "위험할 수 있으니 믿을 때만 계속" 문구(`AADSTS900981`)가 나온다. 관리자는 동의할 수 있고, 수상하면 창에서 신고한다 | [UCE] §Risky app |
| 오류 문구 | 오류마다 코드와 **다음 행동**이 한 문장으로 있다: 권한 밖 → 관리자에게 문의, 정책이 막음 → 테넌트 관리자에게 문의, 일시 장애 → 다시 시도, 자원 없음 → 관리자 또는 개발자에게 | [UCE] 전체 |

### 3.3 관리자 동의 요청(워크플로)

| 항목 | 내용 | 근거 |
|---|---|---|
| 켜기 | Entra ID › Enterprise apps › Consent and permissions › **Admin consent settings**. 위에 `Save · Discard`. 설정: 요청 허용(Yes/No), 검토자(표: Users · Groups · Roles, 각각 "n users selected" 또는 "+ Add …"), 요청 알림 메일, 만료 알림, 만료 일수(미끄럼 막대, 그림에서는 30) **[그림]** | [CWF] §Enable, 그림 `enable-admin-consent-workflow.png` |
| 켠 뒤 | 켜지는 데 최대 1시간. 사용자에게 보이기까지 보통 몇 분, 길면 60분 | [CWF] 5단계, [ACWF] 첫 질문 |
| 검토자의 한계 | 검토자로 지정해도 **권한이 올라가지 않는다**. 승인하려면 그 동의를 줄 수 있는 역할이 따로 있어야 한다. 검토자는 볼 수 있고 거절 · 차단할 수 있다 | [CWF] 머리말 · 4단계, [ACWO] §How it works |
| 받은편지함 | Entra ID › Enterprise apps › Activity의 **Admin consent requests**. 탭 둘: **My Pending**(내가 검토자인 진행 중 요청, 여기서만 처리) · **All**(진행 중 + 만료, 기록 보기) | [RAC] Note · 3 ~ 4단계, [ACWO] |
| 요청 세부 | 요청을 고르면 세 가지를 본다: **Review permissions and consent**(무엇을 요청하나), **App details** 탭, **Requested by** 탭(누가 왜) | [RAC] 6단계 |
| 처리 셋 | **Approve** = 관리자 동의를 준다(= §3.2 창). 모든 요청자에게 알림. **Deny** = 사유를 써야 하고 요청자에게 전달된다. 다시 요청할 수 있다. **Block** = 사유를 쓰고, 앱의 서비스 주체를 **비활성 상태로** 만들어 앞으로의 요청도 막는다 | [RAC] 7단계 |
| 알림 | 검토자: 새 요청 · 만료 임박 · 만료. 요청자: 제출 · 만료 · 거절/차단 · 승인 | [ACWO] §Email notifications |
| 함정 ① | **요청자는 요청 상태를 확인할 화면이 없다.** 메일로만 안다 | [ACWF] "can I check the status" |
| 함정 ② | 정적 동의와 동적 동의를 함께 쓰는 앱은 요청이 둘로 보인다 | [ACWF] "multiple requests" |
| 함정 ③ | 승인하면 모든 사용자에게 열린다. 일부에게만 열려면 요청을 거절하고, 배정 필수를 켠 뒤 직접 동의 · 배정하라고 안내한다 | [ACWF] "not for everyone" |
| 함정 ④ | 감사 로그에 승인 · 거절한 사람(행위자)이 남지 않는다("App context", 사용자 문맥을 찾을 수 없음) | [ACWO] §Audit logs 표 |
| **[어긋남]** ① | 새 검토자가 지정 전 요청을 보고 처리할 수 있나: [CWF] · [RAC] · [ACWF]는 "지정 뒤에 생긴 요청만", [ACWO]는 "지정 전 요청도" | 네 문서 |
| **[어긋남]** ② | Deny가 요청자에게 사유를 전하나: [RAC] 머리말은 "피드백을 주지 않는다", 같은 문서 7단계는 "사유가 모든 요청자에게 전달된다" | [RAC] |

### 3.4 사용자 동의 설정 · 권한 분류

| 항목 | 내용 | 근거 |
|---|---|---|
| 사용자 동의 설정 | Enterprise apps › Consent and permissions › **User consent settings**. 라디오 셋 중 하나를 고르고 Save. 그림의 선택지: 사용자 동의 불가 / 검증된 게시자의 앱 + 고른 권한만 / Microsoft가 관리(권장, 아래에 메일 클라이언트 예외 체크 상자). 선택지마다 한 줄 설명이 붙는다 **[그림]** | [CUC] §Configure user consent in Microsoft Entra admin center, 그림 `setting-for-all-users.png` |
| 효과의 범위 | 바꾼 설정은 **앞으로의 동의에만** 적용된다. 이미 준 동의는 그대로다 | [CUC] 4단계 뒤 문단 |
| **[어긋남]** | 세 번째 선택지가 [UACO]에서는 "모든 앱에 동의 가능", [CUC] 그림에서는 "Microsoft가 관리"다 | [UACO] §User consent settings ↔ [CUC] 그림 |
| 권한 분류 | Consent and permissions › **Permission classifications**. 분류(Low · Medium · High)마다 탭이 있고, **Add permissions** → API 고르기 → 위임 권한 고르기. 관리자 동의가 필요 없는 위임 권한만 분류할 수 있다 | [CLS] §Manage permission classifications |
| 배정 필수 앱 | 배정 필수 앱은 사용자 동의 정책이 허용해도 **관리자가 동의해야** 한다 | [CUC] Note, [AUG] 머리말 |

---

## 4. B — 관리자: 앱 역할 선언과 사용자 · 그룹 배정 (단계 1 · 3 · 5)

### 4.1 앱 역할 만들기 폼 (단계 1 선언, 게시자 테넌트)

| 항목 | 내용 | 근거 |
|---|---|---|
| 어디 | Entra ID › App registrations › (앱) › Manage의 **App roles** › **Create app role** | [ADDROLE] §App roles UI |
| 목록 | 열: `Display name(링크) · Description · Allowed member types · Value · ID · State(Enabled)`. 위에 역할이 무엇인지 두 줄 설명과 "어떻게 배정하나" 링크 **[그림]** | [ADDROLE] 그림 `app-roles-overview-pane.png` |
| 폼(측면 창) | 필드 다섯. **Display name\***(동의 · 배정 화면에 보임, 공백 가능), **Allowed member types\***(라디오: Users/Groups · Applications · Both), **Value\***(토큰 `roles` 값, 공백 불가), **Description\***(배정 · 동의 화면에 보임), **Do you want to enable this app role?**(체크 상자). 필드마다 정보 아이콘, 유효하면 초록 체크. 버튼 `Apply · Cancel` **[그림]** | [ADDROLE] 5단계 표, 그림 `app-roles-create-context-pane.png` |
| 지우기 전 끄기 | 역할을 지우려면 **체크 상자를 끄고 Apply한 뒤에** 지운다. 켜진 역할에 지우기를 시도하면 화면이 어떻게 막는지는 문서에 없다(V-09) | [ADDROLE] 표의 enable 행 |
| 끈 역할의 효과 | 더는 배정할 수 없지만 **기존 배정은 남고 토큰에도 계속 나온다**. 없애려면 배정을 지워야 한다 | [ADDROLE] 6단계 뒤 문단 |
| 함정 | 그림은 옛 Azure 포털 틀이다. 지금 화면과 다를 수 있다(V-09) | 그림 |

### 4.2 Users and groups › Add user/group (단계 3 배정, 고객 테넌트)

| 항목 | 내용 | 근거 |
|---|---|---|
| 누가 | Cloud Application Administrator · Application Administrator · User Administrator · 그 서비스 주체의 소유자 | [AUG] §Prerequisites |
| 어디 | Entra ID › Enterprise apps › All applications › (앱) › **Users and groups** › **Add user/group** | [AUG] §Assign users and groups 1 ~ 4단계 |
| 순서 | ① **Add Assignment** 창에서 Users and groups 아래 **None Selected**를 누른다 ② 사용자 · 그룹을 검색해 고르고 **Select** ③ **Select a role** 아래에서 역할을 고른다 ④ **Assign** | [AUG] 5 ~ 9단계, [QAU] 4 ~ 9단계 |
| 역할 고르기 | 앱이 역할을 정의했으면 그중에서 고른다. 정의한 역할이 없으면 기본 역할 **Default Access**다 | [AUG] 8단계 |
| 한 번에 여러 명 | 고르는 창에서 사용자와 그룹을 여럿 고를 수 있다. 그 뒤 **Select role**로 고른 대상 모두에게 한 역할을 준다 | [RESTRICT] §Assign the app to users and groups 2 ~ 3단계 |
| 목록 | 검색 상자("처음 200개 표시, 전체 검색"), 열 `Display name · Object type · Role assigned`. 빈 상태 문구 "No application assignments found". 위에 정보 띠: 배정된 사용자의 My Apps에 앱이 보이니, 숨기려면 Properties에서 바꾸라는 안내. 그 아래 한 줄: 새 역할은 앱 등록에서 만든다(링크) **[그림]** | [AUG] 그림 `assign-user.png` |
| 배정 뒤 | 목록으로 돌아오면 새로 넣은 사용자 · 그룹이 보인다 | [RESTRICT] 5단계 |
| 한 사람이 여러 역할이면 | 목록에서 어떻게 보이는지(행 여럿인지) 문서에 없다(V-07) | — |
| 그룹 배정 | P1 · P2가 필요하다. **그룹의 직접 구성원만** 접근한다(중첩 그룹은 내려가지 않음) | [AUG] 머리말 |
| 그룹으로 온 사용자 | 앱 목록에는 그룹이 한 행으로 보인다. 그 그룹의 누가 접근하는지는 사용자 › Groups에서 따로 확인하라고 문제 해결 문서가 안내한다 | [ASOP] §Check a user's group memberships |
| 배정 필수 | Properties의 **Assignment required?**. Yes면 배정된 사용자 · 앱만 토큰을 받는다. No면 모든 사용자(초대될 수 있는 외부 사용자 포함)가 로그인한다. Global Administrator는 설정과 무관하게 로그인한다 | [APROP] §Assignment required · Note, [RESTRICT] §Update the app |
| 보이기 | Properties의 **Visible to users?**. 배정 필수와 무관하게 **배정된 사용자만** My Apps에서 앱을 본다 | [APROP] §Visible to users |
| 지우기 | Users and groups에서 대상을 고르고 **Remove**. 확인 창 문구는 문서에 없다(V-04) | [AUG] §Unassign |
| 전부 막기 | Properties의 **Enabled for users to sign-in?**을 No로. 배정돼 있어도 토큰이 나오지 않는다. 그러면 **Activation status**가 Deactivated로 보이는데, 이 표시는 세 가지 원인(테넌트 차단 · 앱 등록 비활성 · Microsoft 차단) 중 무엇인지 말해 주지 않는다 | [DUS], [APROP] §Activation status |
| 대량 작업 | 엔터프라이즈 앱 배정의 대량 작업(CSV)은 읽은 문서에 없다 **[확인 못 함]** (V-08). 문서화된 대량 패턴은 그룹 구성원 가져오기다: 템플릿 내려받기 → 채워 올리기 → **올릴 때 검증** → Submit → **Bulk operation results** 화면에서 상태(In Progress · Succeeded · Failed)와 성공 · 실패 건수, 행별 결과 파일 | [GBULK] §Bulk import · §Check import status |
| 스스로 요청 | 앱의 **Self-service**에서 요청 허용 · 넣을 그룹 · 승인 필요 여부 · 승인자(개인 최대 10명) · 줄 역할을 정한다. 사용자는 My Apps에서 요청한다 | [MSSA] §Enable self-service application access |
| 함정 ① | 배정은 열 가지 경로로 생긴다(직접, 그룹 다섯 종류, 셀프 서비스 앱/그룹 × 승인 유무, 액세스 패키지, 라이선스, 사용자 동의). 한 화면이 경로를 다 보여 주지 않는다 | [WUA] |
| 함정 ② | 배정 화면에 기간 · 사유 · 승인이 없다. 그것은 액세스 패키지(§6)나 PIM(§8)을 써야 생긴다 **[추론]** | [AUG] 단계 목록에 해당 입력 없음 |

---

## 5. C — 관리자: 디렉터리 역할 (역할 배정 UX의 두 번째 참조)

| 항목 | 내용 | 근거 |
|---|---|---|
| 역할 목록 | Entra ID › **Roles & admins**. 명령 줄 `New custom role · Delete custom role · Download assignments · Refresh · Preview features`. 정보 띠(PIM 안내). **Your Role** 줄(내가 가진 역할). 검색 + Add filters. 열 `Role · Description · Privileged(태그) · Ass…(잘린 열 이름, 숫자 링크 — 배정 수로 보임) · Type(그림에서는 Built-in)`, 행 끝 **…** **[그림]** | [MRP] 그림 `entra-roles-admins.png`, [VA] §List my role assignments |
| 여는 법 | **역할 이름을 눌러** 연다. 체크 상자에 표시하지 말라고 단계가 따로 적는다(체크 = 선택, 이름 = 열기) | [MRP] 3단계, [RDL] 3단계 |
| 역할 세부 | 왼쪽 하위 메뉴 `Assignments · Description · Role settings`(Role settings는 PIM) **[그림]** | [RDL] 그림 `roles-admins-description.png` |
| Description | **Summary**(이름 + PRIVILEGED 태그, 설명, 왜 특권인지 한 줄 + Learn more, Template ID, 관련 문서 링크)와 **Role permissions** 표(권한 ID — 한 줄 설명) **[그림]** | [RDL] 4단계 · 그림 |
| 배정 추가 | 역할 › **Add assignments** → 측면 창: 검색, "n results found", 탭(All · Users), 열 `Name · Type · Details`, 여러 개 체크. 오른쪽에 **Selected (n)** 목록(항목별 지우기, Reset). 아래 **Add** **[그림]**. 역할 배정 가능한 그룹만 보인다 | [MRP] 4 ~ 5단계, 그림 `add-assignments.png` |
| 범위 | 범위 종류마다 **들어가는 문이 다르다**. 테넌트: Roles & admins. 앱 등록: App registrations › (앱) › Roles and administrators. 관리 단위: Roles & admins › Admin units › (단위) › Roles and administrators. 범위 안에서는 그 범위에 맞는 역할만 목록에 나온다(전부 안 보이는 것이 정상이라고 Tip이 적는다) | [MRP] §app registration scope · §administrative unit scope |
| 배정 보기 | 역할 › Assignments의 **Scope** 열: `Directory`(테넌트) · `This resource`(앱 등록) · 관리 단위 이름. 테넌트 범위 배정은 단일 앱 목록에도 보이고, 그 반대는 아니다 | [VA] §Scopes · §List role assignments with … scope |
| 사용자 쪽 보기 | Users › (사용자) › **Assigned roles**. PIM 없음: 열 `Role · Description · Resource Name · Resource Type · Assignment Path(Direct) · Type`. PIM 있음: 탭 `Eligible assignments · Active assignments · Expired assignments`, 열 `Role · Principal name · Scope · Membership(Direct/Group) · State · Start time · End time(Permanent) · Action(Remove ǀ Update)` **[그림]**. 직접인지 그룹으로 왔는지 볼 수 있다고 문장도 적는다 | [VA] §List role assignments for a user, 그림 둘 |
| 내려받기 | 모든 역할: All roles › **Download assignments** → 파일 이름 → **Start bulk operation**(대량 작업, 최대 1시간). 한 역할: 역할 › Download assignments(PIM이면 Export) | [VA] §Download role assignments |
| 사용자 정의 역할 마법사 | Roles & admins › **New custom role**. 탭 셋 **Basics → Permissions → Review + create**. Basics: 이름 · 설명(사용자 정의 역할의 기준 권한은 복제할 수 있고 기본 제공 역할은 복제 못 함). Permissions: 검색 상자, 열 `Permission · Description · Privileged(태그)`, 체크 상자. 아래 `Previous · Next`. Basics 탭 옆에 빨간 점이 보인다(덜 채웠다는 표시로 보임 **[추론]**) **[그림]**. Review + create: 권한을 검토하고 **Create** | [CRC] §Create a custom role, 그림 `permissions-tab.png` |
| 라이선스에 따라 화면이 바뀜 | P2 + PIM이면 같은 Add assignments가 다른 화면(§8.2)이 된다. 문서는 "그림과 다르면 PIM이 있는 것"이라고 적는다 | [MRP] 4단계 |
| 함정 | 같은 "역할 배정"이 범위에 따라 다른 메뉴에 있고, 라이선스에 따라 다른 화면이다. 한 사람의 배정 전체는 사용자 › Assigned roles에서만 한 번에 본다 **[추론]** | [MRP], [VA] |

---

## 6. D — 거버넌스 관리자: 엔타이틀먼트 관리 (단계 6)

### 6.1 카탈로그

| 항목 | 내용 | 근거 |
|---|---|---|
| 만들기 | ID Governance › **Catalogs** › **New catalog**. 필드: 이름 · 설명(사용자가 패키지 세부에서 본다), **Enabled**(만들자마자 요청 가능), **Enabled for external users**. **Create** | [CAT] §Create a catalog |
| 자원 넣기 | (카탈로그) › **Resources** › **Add resources** → 종류 고르기(Groups and Teams · Applications · SharePoint sites) → 여러 개 고르기 → **Add**. 안 보이거나 못 넣으면 디렉터리 역할 · 엔타이틀먼트 역할이 모자란 것이라고 문서가 그 단계에서 적는다 | [CAT] §Add resources 1 ~ 8단계 |
| 빼기 | 자원을 고르고 **Remove**(또는 **…** › Remove resource). 패키지가 쓰는 자원은 뺄 수 없다 | [CAT] §Remove resources |
| 위임 | (카탈로그) › **Roles and administrators** › **Add owners**. 카탈로그 역할: Catalog owner · Catalog reader · Access package manager · Access package assignment manager(배정 · 회수만) | [CAT] §Add more catalog owners, [DEL] §Entitlement management roles |
| 누가 무엇을 | 역할 × 작업 표가 문서에 있다(예: 자원 넣기는 관리자 · 카탈로그 소유자만, 직접 배정은 배정 관리자까지) | [DEL] 작업 표 |
| 지우기 | Overview › **Delete** → 메시지 상자에서 **Yes**. 패키지가 남아 있으면 지울 수 없다 | [CAT] §Delete a catalog |
| 요청 때 묻는 속성 | 자원의 **…** › **Require attributes**: 요청자가 답해야 하는 속성(답 형식: 짧은 글 · 고르기 · 긴 글, 언어별 문구). 답은 승인자에게 보이고 사용자 객체에 기록된다 | [CAT] §Add resource attributes |

### 6.2 액세스 패키지 만들기 마법사

| 탭 | 내용 | 근거 |
|---|---|---|
| 들어가기 | ID Governance › Entitlement management › Access package › **New access package** | [APC] §Start the creation process |
| 탭 줄 | 새 그림: **\*Basics · Resource roles · \*Requests · Requestor information · \*Lifecycle · Custom extensions · Review + create**(별표는 필수 표시로 보임 **[추론]**). 옛 그림: Basics · Resource roles · Requests · Lifecycle · Review + Create, 아래 버튼 `Review + Create · Previous · Next: Requests >` **[그림]** (V-11) | [APC] 그림 `basics.png` · `requests.png` · `resource-roles-role.png` |
| 1 Basics | 이름 · 설명(요청할 때 사용자가 본다), **Catalog** 고르기(내가 만들 수 있는 카탈로그만 보임), **Create new catalog** 링크 | [APC] §Configure basics |
| 2 Resource roles | 종류 버튼(Groups and Teams · Applications · SharePoint sites · …) → 자원 고르는 창 → 표(`Name · Type · Sub Type · Role`)의 **Role** 내려 고르기 · 행 지우기 **[그림]**. 모르면 건너뛰고 나중에 넣어도 된다. 카탈로그에 없는 내 자원은 **See all**로 보고 넣으면 카탈로그에도 들어간다 | [APC] §Select resource roles |
| 3 Requests | **Who can get access\***: 디렉터리 안 / 디렉터리 밖 / **None(관리자 직접 배정만)**. 선택지마다 한 줄 설명. 고르면 아래에 세부 범위 라디오(특정 사용자 · 그룹 / 모든 구성원 / 모든 사용자 …)와 "0 selected + Add users and groups"가 나타난다 **[그림]** | [APC] §Create the initial policy, 그림 `requests.png` |
| 3 승인 | **Require approval**(Yes/No), **Require requestor justification**, **How many stages**(1 · 2 · 3). 단계마다: 승인자(Manager as approver · Sponsors as approvers · Choose specific approvers), 대체(fallback) 승인자, **Decision must be made in how many days?**(지나면 자동 거절), **Require approver justification**(다른 승인자와 요청자에게 보임). 고급: 처리 없으면 대리 승인자에게 넘기기 | [APC] §Specify approval settings · §Alternate approvers |
| 3 요청 주체 | 누가 요청할 수 있나: Self · Admin · Manager. 메일 알림 끄기 | [APC] §Who can request access · §Email Notifications |
| 4 Requestor information | **Questions** 탭(질문 문구 · 언어별 문구 · 답 형식 · Required)과 **Attributes** 탭(카탈로그에서 정한 속성 보기) | [APC] §Add requestor information |
| 5 Lifecycle | 만료: On date · Number of days(0 ~ 3660) · Number of hours · Never. **Users can request specific timeline**. 고급: 연장 허용(만료 14일 · 1일 전 메일), 연장에 승인 필요. **Require access reviews**(시작일 · 주기 · 기간 · 검토자) | [APC] §Specify a lifecycle, [EARC] 5 ~ 17단계 |
| 6 Custom extensions | 정책 단계(요청 생성 · 승인 · 배정 · 회수)에 Logic Apps를 건다. 문서는 이 탭을 "Rules"라고도 "Custom Extensions"라고도 부른다 **[어긋남]** | [LA] 머리말 · §정책 편집 5단계 |
| 7 Review + create | 설정 요약과 **검증 오류**를 본다. **Create**. "잠시 뒤" 만들어졌다는 알림 | [APC] §Review and create, [APF] |
| 만든 뒤 | 보이게 둘지(**Hidden** No/Yes — Yes면 직접 링크로만 요청), 정책 추가, 직무 분리, 직접 배정 | [APC] §Review and create 3 ~ 4, [APE] |
| 함정 ① | 패키지는 만든 뒤 다른 카탈로그로 옮길 수 없다 | [APC] §Overview |
| 함정 ② | 승인 단계 문구가 문서 안에서도 엇갈린다(세 단계 절이 "두 번째 승인자" 기한을 말함) **[어긋남]** | [APC] §Three-stage approval 2단계 |

### 6.3 배정 · 요청 보기

| 항목 | 내용 | 근거 |
|---|---|---|
| 패키지 세부 메뉴 | Overview, Manage: **Resource roles · Policies · Assignments · Requests**(+ Separation of duties · Access reviews · Catalog) **[그림]** | [ASG] 그림 `assignments-list.png`, [SOD] 4단계, [EARC] §View the status, [RES] 4단계 |
| Assignments 목록 | 명령 줄 `New assignment · Download · Remove · Refresh`. 사용자 검색, **Status** 걸러 보기(여러 개 고름), **Policy** 걸러 보기. 열 `Name · UPN · Policy(링크) · Status`, 행 끝 **…** **[그림]** | [ASG] §View who has an assignment, 그림 |
| 상태 | 기본은 활성 배정. 걸러 보기로 **Delivering**(자원 역할이 다 적용되지 않음) · **Expired**를 본다. 적용 오류의 세부는 Requests에서 그 사용자의 요청을 찾아 본다 | [ASG] 4 ~ 7단계 |
| 요청 상태 전체 | Submitted → Pending approval → Approved / Denied / Expired → **Delivering** → **Delivered** / **Partially Delivered** → Access extended → Access expired | [PROC] §Request process 표 |
| 직접 배정 | Assignments › **New assignment** → 측면 창 "Assign access package to identities": **Select policy\***(+ Create new policy), 디렉터리 안 / 외부 사용자, **Add identities**, **Bypass approval**(그림에만 있음, V-12), **Assignment starts on · ends on**(날짜 + 시각; 끝을 비우면 정책의 수명), **Business justification**, 정책에 질문이 있으면 **View questions**로 대신 답함(이때는 한 명씩만). **Add** → "잠시 뒤 **Refresh**" **[그림]** | [ASG] §Directly assign an identity, 그림 `assignments-add-user.png` |
| 자격 확인 | 직접 배정도 정책 요건을 만족해야 한다. 승인이 필요한 정책이면 승인 없이 직접 배정되지 않는다 | [ASG] Note, [REQ] |
| 회수 | 사용자 체크 → **Remove** → 회수됐다는 알림. 자습서는 **…** › Remove access → 메시지에서 **Yes**라고 적는다 | [ASG] §Remove an assignment, [APF] |
| Requests 목록 | 명령 줄 `Column · Cancel · Reprocess · Refresh`. 요청을 고르면 아래에 **Request details**: `Request id · Request type · Name · UPN · Requestor · Status · Sub-status(예: Approval time-out) · Fulfillment Errors · Decision maker · Decision` **[그림]**. **Request History details**에서 누가 승인했고 사유가 무엇이며 언제 적용됐는지 본다 | [VREQ] §View requests, 그림 `requests-list.png` |
| 다시 처리 | **Reprocess**는 상태가 Delivery failed · Partially delivered이고 완료 뒤 1주 안일 때만. 아니면 버튼이 흐리다. 대기 중 요청의 **Cancel**도 조건이 안 맞으면 흐리다 | [TS] §Reprocess a request · §Cancel a pending request |
| 요청 지우기 | 완료된 요청을 지워도 배정은 남는다(요청 기록만 지움) | [VREQ] Note |

### 6.4 직무 분리 · 정책 편집의 효과

| 항목 | 내용 | 근거 |
|---|---|---|
| 직무 분리 설정 | (패키지) › **Separation of duties**. 탭 **Incompatible access packages**(**Add access package**) · **Incompatible groups**(**Add group**) · **Incompatible With**(나를 양립 불가로 적은 다른 패키지 보기) | [SOD] §Configure · §View other access packages |
| 한 방향 | 관계는 한쪽 방향이다. 양쪽을 막으려면 두 패키지에 서로 넣는다 | [SOD] 8단계 |
| 이미 가진 사람 | 표의 **Additional access** 열에 0이 아닌 수가 보이면 이미 둘 다 가진 사람이 있다. 수를 누르면 목록, **Download** | [SOD] §Identifying users who already have incompatible access |
| 사용자에게 | My Access의 요청 창에 빨간 안내(양립 불가한 그룹 구성원 자격 또는 패키지 배정이 있어 요청할 수 없음)와 **See details**(어느 패키지인지)가 나온다 **[그림]** | [SOD] 그림 `request-prevented.png` |
| 관리자에게도 | 양립 불가면 관리자도 새 배정을 만들 수 없다 | [SOD] §Configuring multiple access packages for override scenarios |
| 자원 역할을 넣으면 | 기존 배정자 모두에게 **자동으로** 주어진다 | [RES] §Add … resource role의 각 문단 |
| 자원 역할을 빼면 | Resource roles › **…** › **Remove resource role**. 기존 배정자 모두의 그 접근이 **자동으로 회수**된다. 자습서는 메시지에서 **Yes**를 누른다고 적는다 | [RES] §Remove resource roles, [APF] |
| 반영 시점 | 배정 · 자원 역할 변경은 하루 몇 번 묶어 처리한다. 최대 24시간 + 다른 서비스로 퍼지는 시간. 몇 건이면 몇 분 | [RES] §When changes are applied |
| 정책 편집 | Policies › (정책) › **Edit** → 같은 탭들 → **Update**. 만료일을 바꿔도 **이미 승인 대기 · 승인된 요청의 만료일은 바뀌지 않는다** | [REQ] §Open and edit an existing policy's request settings, [LIFE] 머리말 |
| 패키지 지우기 | 활성 배정이 없어야 한다. Assignments에서 모두 회수 → Overview › **Delete** → **Yes** | [APE] §Delete an access package |

---

## 7. E — 최종 사용자: My Access · My Apps · My Account · My Groups

### 7.1 My Access

| 항목 | 내용 | 근거 |
|---|---|---|
| 무엇 | 사용자가 접근을 요청 · 승인 · 검토하고, 적격 역할을 활성화하는 포털. 첫 화면 **Overview**는 처리할 일(대기 중 요청 · 검토)을 보여 준다 | [MAAP] 머리말 · §Overview page |
| 왼쪽 메뉴 | Access packages · Request history · Approvals(대기 개수 표시) · Access reviews **[그림]**. 그 밖에 Roles(미리 보기) 등 | [PAR] 그림 `user-list-preview.png`, [APV] 그림, [MAAP] |
| 찾기 | Access packages의 **Available** 탭에서 이름 · 설명 · **자원**으로 검색한다. 받은 링크로 바로 들어오기도 한다(링크로 들어오면 다시 로그인) | [MAAP] §Discover access packages, [RQA] §Sign in |
| 요청 순서 | ① 행을 누르거나 **Request** ② Request details 창에서 누구를 위한 요청인지(나 · 부하 직원 · 에이전트) ③ 패키지 세부를 보고 **Continue** ④ 질문에 답하고 **Business justification** ⑤ **Request for specific period?**(Yes면 시작 · 끝 날짜) ⑥ **Submit request** ⑦ **Request history**에서 상태를 본다 | [RQA] §Request an access package |
| 요청 창 | 측면 창 "Additional questions": 뒤로 · 닫기, 질문 입력란, 기간 토글, 사유(필수, 자리 표시 "Required"). 필수를 채우기 전에는 Submit request가 흐리다 **[그림]** | [RQA] 그림 `my-access-request-access.png` |
| 정책 고르기 | 내게 맞는 정책이 여럿이면 고르라고 묻는다(예: 60일 + 승인 / 2일 + 승인 없음) | [RQA] §Select a policy |
| 미리 채워진 답 | 계정에 이미 값이 있으면 채워져 나온다. 고칠 수 있는지는 정책에 달렸다 | [RQA] §Fill out requestor information Note |
| 요청 기록 | Request history › 요청의 **View** → 측면 창. 승인 대기 중이면 **Cancel request**. 거절 · 만료면 **Resubmit**. 정책이 허용하면 대기 중 요청의 **Details**에서 승인자가 누구인지 본다 | [RQA] §Resubmit · §Cancel · §View approver information |
| 승인자 | 메일의 **Approve or deny request** 링크 또는 **Approvals** › **Pending** 탭. 요청의 **View** → 측면 창 "Access request": 누가 무엇을 요청했나, **기한(빨간 글씨)**, **Details**(요청자 이름 · 조직 · 시작/끝 · 사유 · 제출 시각 · 만료 시각 · 질문의 답), Request history 묶음, 라디오 **Approve / Deny**, **Reason**, `Submit · Cancel` **[그림]** | [APV] §Open request · §Approve or deny request, 그림 `my-access-approve-request.png` |
| 여러 승인자 | 한 단계에서 한 명만 결정하면 끝난다. 다른 승인자는 결정과 결정한 사람을 볼 수 있다 | [APV] 5단계 뒤 |
| 자기 요청 | 요청자이면서 승인자인 사람은 Approvals에 **자기 요청이 보이지 않는다**(의도된 동작). 설명 문구가 화면에 있는지는 문서에 없다 | [TS] §Requests |
| 승인 물리기 | Approvals › **History** › 승인한 요청 › **Remove**(사유 입력). ID Governance 라이선스 필요. 그림의 탭 이름은 Completed다 **[어긋남]** (V-13) | [APV] §Revoke a request ↔ 그림 |
| 직무 분리에 걸리면 | 요청 창에 빨간 안내와 See details(§6.4) | [SOD] 그림 |
| 메일 | 승인자 · 요청자에게 가는 메일 스무 가지가 표로 있다(제목 · 언제 · 누구에게). 관리자가 직접 배정하면 완료 · 거절 메일이 가지 않는다 | [PROC] §Email notifications table · Note |

### 7.2 My Apps · My Account · My Groups

| 항목 | 내용 | 근거 |
|---|---|---|
| My Apps에 보이는 조건 | 앱이 보이게 설정돼 있고 **그 사용자(또는 그룹)에게 배정돼 있을 때** | [MYAO] 머리말, [APROP] §Visible to users |
| 화면 | 위에 검색 상자, 목록 보기 · 격자 보기, 모음(collections) 탭, 회사 로고 | [MYAO] §Discover applications · §Assign company branding, [EUX] |
| 지연 | 테넌트에 넣은 앱이 My Apps에 보이기까지 몇 분 걸릴 수 있다 | [MYAO] Important |
| 내 동의 보기 | 앱 타일의 **…** › **Manage your application**. 위쪽 = 내가 동의한 권한(**Revoke Permissions**로 회수), 아래쪽 = 관리자가 나 대신 동의한 권한(회수 못 함, 없으면 이 구역이 안 나옴) | [SUP-APPPERM], [MYAO] §Permissions |
| 배정 안 된 사용자가 직접 링크로 오면 | 접근 권한이 없다는 설명과, 쓸 수 있는 앱을 보러 My Apps로 가는 링크가 나온다 | [EUX] §Direct sign-on links |
| 스스로 넣기 | 허용돼 있으면 **Add self-service apps**(문서에 따라 Request new apps)에서 고르고 Add. 승인이 필요한 앱은 승인 뒤에 들어온다 | [SUP-MYAPPS], [MSSA] 끝 문단 |
| 빈 상태 | 배정된 앱이 하나도 없을 때의 화면은 읽은 문서에 없다 **[확인 못 함]** (V-14) | — |
| My Account | 보안 정보 · 장치 · 프로필 사진 · 조직이 내 데이터를 쓰는 방식 · 조직 목록 · 로그인 활동. **권한 · 역할 · 액세스 패키지는 여기에 없다** | [SUP-MYACC] |
| My Groups | **Groups I own** · **Groups I'm in** · Join groups. 가입: 그룹을 열고 Join group, 소유자 승인이 필요하면 사유를 쓰고 Request. 소유자는 구성원 추가 · 제거, 갱신, 삭제(Delete group → Yes, 되돌릴 수 없음) | [SUP-GROUPS], [GSSM] |
| 함정 | 사용자가 "내가 무엇을 가졌나"를 보려면 세 포털을 돌아야 한다: 앱은 My Apps, 패키지 · 역할은 My Access, 그룹은 My Groups **[추론]** | [MYAO], [MAAP], [SUP-GROUPS] |

---

## 8. F — 접근 검토와 PIM (뒤의 기능 참조)

### 8.1 접근 검토

| 항목 | 내용 | 근거 |
|---|---|---|
| 만들기 마법사 | ID Governance › **Access Reviews** › **New access review** → 템플릿 화면(Review access to a resource type) → **Scope → Reviews → Settings → Review + Create** | [ARC] §Create a single-stage access review |
| Scope | 무엇을(Teams + Groups / Applications), 누구를(Guest users only / Everyone), 비활성 사용자만(일수). 자원을 여럿 고르면 **검토도 그 수만큼** 생긴다 | [ARC] §Scope |
| Reviews | 검토자(Group owner · Selected user or groups · Users review their own access · Managers of users), 대체 검토자, 다단계(최대 3, 앞 단계 결정 보여 줄지), 반복(기간 · 시작일 · 끝) | [ARC] §Next: Reviews · §multi-stage |
| Settings | **Auto apply results to resource**, **If reviewers don't respond**(No change · Remove access · Approve access · Take recommendations), 거절된 게스트 처리, 결정 도우미(30일 로그인 없음 · 소속 거리), 사유 필수, 메일 · 알림 | [ARC] §Next: Settings |
| 화면의 경고 | "무응답 = 회수(또는 권장 따름)" + "자동 적용"을 함께 켜면 **검토자가 답하지 않을 때 모든 접근이 회수될 수 있다**고 그 설정 옆에 Warning을 둔다 | [ARC] §Next: Settings Warning |
| Review + Create | 이름 · 설명(검토자에게 보인다)을 **마지막 탭에서** 적고 Create | [ARC] §Next: Review + Create |
| 검토자 화면 | My Access › **Access reviews**. 목록 열 `Name · Due · Resource · Progress(검토한 수/전체)`. 검토를 열면 명령 줄 `Approve · Deny · Don't know · Reset decisions · Accept recommendations · Filter`, 열 `Name · Recommendation(Approve/Deny + 근거 한 줄, 예: 마지막 로그인 날짜) · Decision · Reviewed by`, 행마다 **Details** **[그림]** | [PAR] §Review access for one or more users, 그림 |
| 결정 | 여러 명을 골라 Approve/Deny. **Don't know** = 접근은 유지되고 선택이 감사 로그에 남는다. **Reason**. **Submit**. 검토가 끝나기 전까지 고칠 수 있다 | [PAR] §Manually review |
| 권장 받기 | 고른 사용자 또는(아무도 안 고르면) 검토 안 한 전원에게 **Accept recommendations** → 요약 → Submit. 이미 한 결정은 바뀌지 않는다 | [PAR] §Review access based on recommendations, [EARR] |
| 본인 검토 | "아직 필요한가"에 **Yes / No**, Yes면 사유 | [SAR] §Do the access review |
| 결정의 효력 시점 | 거절해도 **바로 지워지지 않는다**. 검토 기간이 끝나거나 관리자가 멈출 때 지워진다. 검토자가 여럿이면 **마지막에 낸 답**이 기록된다 | [PAR] Important |
| 결과 | (검토) › Overview(진행), **Results**(사용자별 결과, Stop · Reset · Download), Review history. 자동 적용이 꺼져 있으면 **Apply**. 상태 Completed → Applying → **Result applied**, 몇 분 안에 반영 | [CAR] §View the status · §Apply the changes |
| 적용 못 하는 경우 | 온프레미스에서 온 그룹, 중첩 그룹으로 온 구성원, 사용자 없음 등은 결과를 적용하지 못한다고 목록으로 적는다 | [CAR] §Apply the changes Note |
| 스냅숏 | 검토는 시작 시점의 접근을 찍는다. 도중의 변화는 다음 회차에 반영된다 | [ARC] §Prerequisites Note |
| **[어긋남]** | 권장 이름이 만들기 문서는 "User-to-Group Affiliation", 검토자 문서는 "Peer outlier"다 | [ARC] ↔ [PAR] |

### 8.2 PIM

| 항목 | 내용 | 근거 |
|---|---|---|
| 적격과 활성 | **Eligible** = 쓰려면 동작(MFA · 사유 · 승인)이 필요. **Active** = 동작 없이 언제나 가짐 | [PIMADD] §Assign a role 7단계 |
| 배정 화면 | ID Governance › Privileged Identity Management › Microsoft Entra roles › Roles › **Add assignments**. 탭 둘 **Membership**(역할 고르기 · 구성원 고르기) → **Setting**(Assignment type 라디오: Eligible/Active, 허용 최대 기간 안내 한 줄, Permanently eligible 체크, **Assignment starts\* · ends\***). 버튼 `Assign · < Prev · Cancel` **[그림]**. 끝나면 배정 상태 알림 | [PIMADD] 4 ~ 9단계, 그림 `start-and-end-dates.png` |
| 고치기 · 지우기 | 역할 › **Eligible roles** / **Active roles** 탭에서 **Update** / **Remove**. 마지막 Global Administrator 활성 배정은 지울 수 없다 | [PIMADD] §Update or remove |
| 최소 시간 | 5분보다 짧게 배정할 수 없고, 배정 뒤 5분 안에는 지울 수 없다 | [PIMADD] Note |
| 내 역할 | PIM › **My roles** › Microsoft Entra roles. 탭 `Eligible assignments · Active assignments · Expired assignments`, 열 `Role · Scope · Membership` **[그림]** | [PIMACT] 2 ~ 4단계, 그림 `activate-page.png` |
| 활성화 창 | 역할의 **Activate** → 측면 창 "Activate - 역할 이름": 맨 위 경고 띠 **Additional verification required**(누르면 MFA), 하위 탭 `Roles · Activate · Status`, **Custom activation start time**, **Duration (hours)** 미끄럼 막대, **\*Reason**(최대 500자), 범위를 줄이는 **Scope**. 버튼 `Activate · Cancel` **[그림]** | [PIMACT] 5 ~ 11단계, 그림 |
| MFA | "활성화 때 MFA 요구"를 켜도, 세션에서 이미 강한 인증을 했으면 **다시 묻지 않을 수 있다**. 매번 묻게 하려면 조건부 액세스 인증 문맥 + 로그인 빈도 "Every time"을 쓴다 | [PIMSET] §On activation, require multifactor authentication · §authentication context |
| 10분 창 | 한 번 다시 인증하면 **10분 동안** 다른 역할 활성화에 다시 묻지 않는다(Entra 역할 · Azure 역할 · 그룹에 공통) | [PIMSET] §authentication context |
| 승인이 필요하면 | 요청 뒤 오른쪽 위에 승인 대기 알림. **My requests**에서 상태(Request Status 열)를 보고 **Cancel**할 수 있다 | [PIMACT] 11단계 · §View the status · §Cancel |
| 승인자 | PIM › **Approve requests** › 요청 고르기 → **Justification** 입력 → Submit(승인) 또는 Deny. 24시간 안에(바꿀 수 없음). **자기 요청은 승인하지 못한다.** 첫 승인자의 결정으로 끝난다 | [PIMAPV] §Approve requests · §Deny · §Workflow notifications |
| 역할 설정 | 역할 › **Role settings** › Edit: 최대 활성화 시간(1 ~ 24시간), MFA · 인증 문맥, 사유 필수, 티켓 번호, 승인 필수와 승인자, 배정 기간, 알림 | [PIMSET] §Role settings |
| 화면이 막는 사고 | 승인 필수 + 승인자 없음 + 활성 관리자 없음이면 **테넌트에서 잠긴다**고 설정 옆에 Important로 적는다 | [PIMSET] §Require approval to activate |
| 반영 | 활성 배정은 몇 초 안에 생기고 지워진다. 다만 앱이 역할을 캐시했으면 앱 쪽 반영은 늦을 수 있다 | [PIMACT] 머리말 Important |
| 감사 | 역할 › **Resource audit**(모든 활동, 날짜 걸러 보기) · **My audit**(내 활동). 30일 | [PIMAUD] |
| My Access에서 | **Roles**(미리 보기): 탭 Azure roles · Entra roles · Groups, Assignment status 고르기(Eligible · Pending …), 역할마다 **Activate** **[그림]** | [PIMACT] §Activate … in My Access, 그림 `my-access-entra-roles.png` |

---

## 9. G — "왜 이 사람이 접근하나"를 보여 주는 화면 (단계 4 집행의 설명 쪽)

| 화면 | 무엇을 설명하나 | 무엇을 설명하지 못하나 | 근거 |
|---|---|---|---|
| 사용자 › **Assigned roles** | 디렉터리 역할마다 범위(Resource Name · Scope)와 **배정 경로**(Assignment Path / Membership: Direct 또는 Group). PIM이면 적격 · 활성 · 만료 탭과 시작 · 끝 시각 | 앱 역할 · 앱 접근은 여기에 없다. 누가 왜 배정했는지(사유 · 승인자)는 이 표에 없다 **[그림]** | [VA] §List role assignments for a user |
| 역할 › **Assignments** | 그 역할을 가진 모든 주체와 범위 | 한 사람의 전체 | [VA] §List role assignments with tenant scope |
| 앱 › **Users and groups** | 그 앱에 배정된 사용자 · 그룹과 역할 | 그룹으로 온 개인(그룹 한 행으로 보임), 배정 시각 · 사유 · 배정한 사람 **[그림]** | [AUG] 그림, [ASOP] |
| 사용자 › **Groups** | 소속 그룹. 문제 해결 문서가 "앱이 왜 보이나/안 보이나"의 확인 순서로 든다: 계정 → 그룹 구성원 자격 → 배정 수(999개 한도) → 라이선스 | 그룹 → 앱 연결은 사람이 머리로 잇는다 | [ASOP] §General issues · §Check a user's group memberships |
| 사용자 › **Applications** | (메뉴는 그림에 있음) | 내용이 문서에 없다(V-06) | [VA] 그림 |
| 엔타이틀먼트 보고서 **Access packages for a user** | 탭 **Can request**(요청할 수 있는 패키지와 그 근거 정책) · **Assigned**(지금 배정된 패키지) | 엔타이틀먼트 밖의 접근 | [REP] §View access packages for a user |
| 엔타이틀먼트 보고서 **Resource assignments for a user** | 자원마다 `Resource · Role · Target system · Access package · Catalog · Policy · Start date · End date`. 같은 자원을 두 패키지로 받았으면 **펼쳐서 각각** 본다 **[그림]** | 문서가 직접 적는다: 엔타이틀먼트 관리로 준 것만 나오고, **그 밖의 접근은 따로 있을 수 있다** | [REP] §View resource assignments for a user, 그림 |
| 패키지 › Requests › **Request History details** | 누가 승인했고 사유가 무엇이며 언제 적용됐나 | 요청이 지워졌으면 없다 | [VREQ] 6단계 |
| **감사 로그** | 누가(Initiated by) 무엇에(Target) 무엇을(Activity) 했고 성공했나, 바뀐 속성의 이전 · 이후 값, 상관 ID. 걸러 보기: Service · Category · Activity · Status · Target · Initiated by · Date range. 서비스 화면에서 열면 그 서비스로 미리 걸러진다. 고칠 수도 지울 수도 없다 | 지금의 유효 상태(로그는 사건의 나열). 관리자 동의 워크플로의 승인자는 남지 않는다(§3.3 함정 ④) | [AUD] §What do the logs show, [FLT] §Filter the audit logs |
| **로그인 로그** 세부 | 실패하면 Basic info에 오류 코드와 사유. **Conditional Access** 탭에 적용될 수 있었던 정책마다 결과(Success · Failure · Not applied) | 앱 안에서 무엇이 허용됐는지 | [SILD] §Basic info · §Conditional Access |
| 조건부 액세스 **What If** | 주체 · 대상 · 조건을 넣고 모의 평가. **적용되는 정책**(요구되는 제어 포함)과 **적용되지 않는 정책 + 이유**(만족하지 못한 **첫** 조건) | 앱 역할 · 권한에는 이런 도구가 없다 **[확인 못 함]** | [WHATIF] §Evaluation |
| My Apps › **Manage your application** | 사용자 본인이: 내가 동의한 권한과 관리자가 대신 동의한 권한 | 왜 내게 이 앱이 배정됐는지 | [SUP-APPPERM] |
| 동의 창 · Permissions 화면 | 앱이 **무엇을 할 수 있는지**(권한 설명), 누가 동의했는지(Granted by) | 사람이 앱에서 무엇을 할 수 있는지 | [ACE], [GAC] 그림 |

Entra의 "왜" 화면에 없는 것을 한 줄씩 적으면 다음과 같다.

| # | Entra에 없는 것 | 근거 |
|---|---|---|
| 1 | **한 사람의 유효 접근 전체를 한 화면에.** 디렉터리 역할 · 앱 배정 · 그룹 · 패키지 · 동의가 다른 화면에 있다 | 위 표 전체 **[추론]** |
| 2 | **판정 단위의 설명.** "이 사람이 이 자원에 이 행위를 할 수 있나, 왜"에 답하는 화면이 없다. 세부 권한은 앱이 자기 데이터로 판정하기 때문이다(흐름 조사 §5.4) | [ADDROLE] §Design within the limit **[추론]** |
| 3 | **거절의 이유.** 조건부 액세스에는 What If가 있지만, 배정 · 역할 쪽에는 "왜 안 되나"를 재현하는 도구가 문서에 없다 | [WHATIF] ↔ 그 밖 **[확인 못 함]** |
| 4 | **근거 사슬.** 배정 경로 열은 "직접/그룹"까지만 말한다. 어느 요청 · 어느 승인자 · 어느 정책 판에서 왔는지는 감사 로그나 요청 기록을 따로 찾아야 한다 | [VA], [VREQ], [AUD] |
| 5 | **다른 근거의 잔존 표시.** 만료 · 회수 때 "같은 자원을 주는 다른 패키지가 있으면 유지"라는 규칙은 문서에 있지만, 화면이 그 잔존 근거를 보여 주는지는 보고서의 펼침 행뿐이다 | [RES] §Add a group or team · §application resource role, [REP] |

---

## 10. H — 화면 공통 패턴

| 패턴 | Entra에서 | 근거 |
|---|---|---|
| 목록 → 세부 → 측면 창 | 목록에서 이름을 눌러 세부로, 세부의 왼쪽 하위 메뉴로 화면을 바꾸고, 고르기 · 만들기 · 승인은 **오른쪽에서 밀려 나오는 창**(문서의 "pane")에서 한다. 원래 화면이 뒤에 보인 채로 일한다 **[그림]** | [AUG] "Add Assignment pane", [ADDROLE] "Create app role pane", [MRP] 그림, [PIMACT] 그림, [APV] 그림 |
| 마법사 + 검토 | 여러 설정을 한 번에 만드는 일은 탭 마법사다. 탭에 표시(별표 · 빨간 점), `Previous · Next`, 마지막 탭은 **Review + create**(요약 + 검증 오류). 탭을 건너뛰어 검토로 갈 수 있다 **[그림]** | [CRC], [APC], [ARC] |
| 고르기 창 | 검색 → 결과 수 → 체크로 여러 개 → **Selected (n)** 요약(지우기 · Reset) → 확정 버튼(Select / Add). "안 보이면 걸러 보기를 바꾸라"는 안내 줄. 처음엔 "None Selected / 0 selected + Add …" 링크로 연다 **[그림]** | [MRP] 그림, [AUG] 5단계, [APC] 그림 |
| 목록의 도구 | 검색, Add filters, 열 고르기(Columns), 내려받기(Download), Refresh, 행 끝 **…** 메뉴 | [MRP] 그림, [FLT], [ASG] 그림, [VREQ] 그림 |
| 상태 표시 | 상태는 **글자 열**이다(Enabled, Delivered, Expired, Denied, Active, Granted for …). 위험은 **PRIVILEGED 태그**로 따로 표시한다. 상태로 걸러 본다 **[그림]** | [ADDROLE] 그림, [ASG] 그림, [MRP] 그림 |
| 설정 옆의 설명 | 선택지마다 한 줄 설명, 필드마다 정보 아이콘, 화면 위에 "이 화면이 무엇인지" 문단과 Learn more **[그림]** | [GAC] 그림, [CUC] 그림, [APC] 그림 |
| 정보 띠 | 화면 위 파란 띠로 부작용 · 다른 기능을 알린다(배정하면 My Apps에 보인다, PIM으로 필요할 때만 받기) **[그림]** | [AUG] 그림, [MRP] 그림 |
| 위험 동작의 확인 | 문서가 적는 확인은 단순한 **Yes** 메시지다: 카탈로그 지우기, 패키지 지우기, 자원 역할 빼기, 접근 회수, 앱 지우기, API permissions의 동의. 무엇이 영향을 받는지 확인 창이 보여 주는지는 문서에 없다(V-03 · V-04). 대상 이름을 입력하게 하는 확인은 읽은 문서에 없다 | [CAT], [APE], [APF], [DELAPP], [ADDROLE] |
| 구조로 막기 | 확인 창보다 **전제 조건**으로 막는 경우가 많다: 켜진 역할은 못 지움(먼저 끔), 쓰이는 자원은 카탈로그에서 못 뺌, 패키지가 남은 카탈로그 · 배정이 남은 패키지는 못 지움, 마지막 Global Administrator는 못 지움, 조건이 안 맞으면 버튼이 **흐려짐** | [ADDROLE], [CAT], [APE], [PIMADD], [TS] |
| 사유 입력 | 거절 · 차단 · 승인 · 활성화 · 직접 배정 · 승인 물리기에 사유란이 있다. 필수 여부는 정책이 정한다 | [RAC], [APV], [PIMACT], [ASG] |
| 비동기 안내 | "잠시 뒤 **Refresh**", "몇 분 걸릴 수 있다", "최대 1시간", "최대 24시간". 진행률은 없다. 대량 작업만 별도 결과 화면(상태 · 건수)이 있다 | [ASG], [MYAO], [CWF], [RES], [GBULK] |
| 요청 접수와 적용의 구분 | 엔타이틀먼트 관리만 상태로 구분한다(Approved → Delivering → Delivered / Partially Delivered / Delivery failed) | [PROC], [TS] |
| 라이선스 안내 | 기능마다 문서 머리에 필요한 라이선스를 적는다(그룹 배정 = P1/P2, 사용자 정의 역할 = P1/P2, 접근 검토 · 엔타이틀먼트 = ID Governance …). 라이선스에 따라 **같은 메뉴가 다른 화면**이 된다. 화면 안의 띠가 어떻게 보이는지는 PIM 안내 띠 외에 문서에 없다(V-20) | [AUG], [CRC], [ARC], [MRP] |
| 알림 | 결정이 필요한 사람에게 메일(링크로 바로 그 화면), 결과를 요청자에게 메일. 포털 안의 종 알림 | [PROC], [ACWO], [PIMAPV] |
| 접근성 | 권한 화면의 키보드 · 화면 낭독기 동작을 적은 공식 문서는 찾지 못했다 **[확인 못 함]** (V-21) | — |

---

## 11. 대응: Entra 화면 → OpenSphere 화면 (핵심)

### 11.1 우리 화면 현황

| 곳 | 지금 있는 화면 | 상태 |
|---|---|---|
| **회사 콘솔**(테넌트 포털, 관리자 모드) | "회사 소유자 인계"(일회 인도 코드), "승인 대기"(테넌트 범위 넓히기 제안 · 서비스 어셈블리 계획, 항목마다 승인 버튼), "리소스 배분"(리소스 인계 · 배정 · 배정 표와 회수) | **실제 화면**(Backbone main `b70c94d6`) |
| **워크스페이스**(테넌트 포털, 사원 모드) | "내 앱" 타일. 빈 상태 "배정된 앱이 없습니다." | 실제 화면 |
| **플랫폼 Console** › 테넌트 페이지 | "범위 넓히기" 패널(제안 측면 패널: 고르기 → 검토(전후 범위) → 플랫폼 MFA, 최근 변경 목록과 상태 · 만료 · digest), 업무 계획의 "테넌트 승인 대기" 표시 | 실제 화면(승인 문서 §Scope widening · §Business plans) |
| **OS Govern UI 더미** | 여섯 영역: 현황 · 할 일(권한 부여 · 회수, 개인 리소스 종합, 리소스 · 사용자), 사람 · 조직, 리소스 · 프로파일(권한 대상 카탈로그, 어셈블리 · 프로파일 — 여섯 단계 마법사), 역할 · 배정(역할 · 권한 관리), 변경 · 검증(적용 · 대조, 접근 재검토), 감사 · 운영 | **모의**(브라우저 안 시뮬레이션, 운영 구현 아님) |

덧붙임: UI 정책 v1.0.0의 본문은 공통 UI를 Clarity로 적고 있지만, 위 실제 화면과 더미는 모두 Carbon v12 웹 컴포넌트로 만들어져 있다. 이 문서는 요청대로 Carbon v12 기준으로 대응한다. 정책 문서의 기술 기준 표기는 따로 맞출 일이다(§15 우리 쪽 확인 O-1).

우리 규칙(대응의 이유로 쓰는 것):

| 약어 | 규칙 | 출처 |
|---|---|---|
| **호스트** | 패키지는 메뉴 · 화면 · 양식을 싣지 않는다. 화면은 호스트(Console · 테넌트 포털)의 고정 틀이다 | D-132 |
| **Carbon** | 측면 패널, 작은 작업 버튼, 위험 동작은 `danger-tertiary` · `danger-ghost`, 상태는 태그 + 글자. 색만으로 구별하지 않는다 | UI 정책 §6.2, 소유자 지시(버튼 규칙) |
| **한국어** | 사용자에게 보이는 글은 한국어. 제품 이름 앞에 제품 로고 | 소유자 지시 |
| **새 MFA** | 승인마다 새로 로그인한다(클릭 뒤 5분 안의 `auth_time`, MFA 한 번은 변경 하나만 받는다). Console의 계획 예약 · 승인 기한은 10분 | 승인 문서 §Company Console approvals, Backbone `FABRIC-INSTANCES` |
| **두 서명** | 범위 넓히기 = 플랫폼 제안(플랫폼 MFA) + 테넌트 수락(회사 MFA) | D-133 |
| **명시 등록** | 새 카탈로그 판은 테넌트가 등록해야 그 테넌트의 판이 된다. 동기화 없음. 등록은 아무 권한도 주지 않는다 | D-135, 흐름 조사 §9 |
| **원장** | 판정은 OpenFGA, 정본은 원장 하나. "왜"는 원장에서 설명한다 | D-135, 역할 모델 §3 Decision |
| **상태 구분** | 요청 접수와 실제 성공을 구분한다. 가짜 진행률 금지. 결과 불명을 성공으로 표시하지 않는다 | UI 정책 §6.3, 제공 프로파일 §7 |

### 11.2 대응표

판단: **채택**(틀을 그대로), **변형**(틀을 가져오되 모양을 바꿈), **일부러 다름**(이유를 적고 따르지 않음).

**단계 1 선언 · 단계 2 수락**

| Entra 화면 | OpenSphere 화면 | 판단 | 이유 |
|---|---|---|---|
| App registrations › App roles 목록 · 만들기 폼(§4.1) | **없음이 맞다.** 행위 선언은 패키지의 서명된 카탈로그(데이터)다. 화면은 회사 콘솔의 "등록된 패키지 › 권한" 읽기 전용 목록으로만 | 일부러 다름 | 호스트(D-132): 패키지가 화면을 싣지 않고, 테넌트가 행위를 만들지도 않는다(흐름 조사 Q2) |
| App roles 목록의 열(Display name · Description · Value · State) | 회사 콘솔 › 등록된 패키지 › 권한 탭의 표: 표시 이름 · 설명 · 행위 ID · 위험 태그 · 상태 태그(사용 중 · 폐기 예정). 더미 "권한 대상 카탈로그"가 가장 가깝다 | 채택 | 목록 틀이 그대로 맞는다. 상태는 Carbon 태그로 |
| Enterprise apps 목록 › 앱 세부(왼쪽 하위 메뉴) | 회사 콘솔 › **등록된 패키지** 목록 › 세부 탭(개요 · 권한 · 배정 · 기록). **지금 없음** | 변형 | 왼쪽 하위 메뉴 대신 Carbon 탭. 제품 이름 앞에 로고(한국어 규칙) |
| 앱 › Permissions(Admin consent / User consent 탭, Grant admin consent 버튼) | 회사 콘솔 › 등록된 패키지 › **권한** 탭: 등록한 카탈로그 판(digest · 등록자 · 시각)과 행위 목록. "새 판 등록" 동작은 승인 대기로 간다. **지금 없음** | 변형 | 명시 등록. User consent 탭은 두지 않는다(사용자 동의 개념이 없다). 화면 폭을 채우는 큰 버튼 대신 작은 주 버튼(Carbon) |
| 동의 창의 열한 요소(§3.2) | **등록 · 수락 검토 패널**(측면 패널): 누구로 로그인했나, 어느 패키지 · 판(로고 + 이름), 스토어 서명 확인 태그, 요청하는 행위 목록(펼치면 설명 · 위험), 이전 판과의 차이, "등록은 권한을 주지 않는다" 안내, 되돌리는 곳, 만료 시각. **지금 없음**(승인 대기 항목이 사실 넷만 보여 준다) | 변형 | 게시자 검증 표시 ↔ 스토어 서명 · 신뢰 목록(흐름 조사 §9.1). 설명은 처음부터 펼쳐 둘지 접어 둘지 정해야 한다(Entra는 접어 둔다 — 원칙 3) |
| "Consent on behalf of your organization" 체크 상자(기본 꺼짐) | 두지 않는다 | 일부러 다름 | 우리 등록은 언제나 테넌트 단위이고 권한을 주지 않는다. 범위를 넓히는 선택을 체크 상자 하나에 두지 않는다 |
| Grant admin consent → 창에서 Accept(한 서명) | Console 테넌트 페이지 "범위 넓히기 제안"(플랫폼 MFA) → 회사 콘솔 "승인 대기"의 승인(회사 MFA). **둘 다 있음** | 일부러 다름 | 두 서명(D-133). Entra에는 플랫폼 쪽 화면이 없다(게시자가 밀어 넣지 못함) |
| Accept 누르면 끝(재인증 문장 없음, V-02) | 승인 버튼 → MFA로 다시 로그인 → 돌아와 실행. 그 사이 항목이 바뀌면 `approval_changed`로 거절. **있음** | 일부러 다름 | 새 MFA. PIM의 "10분 동안 다시 묻지 않음"(§8.2)도 따르지 않는다: MFA 한 번은 승인 하나 |
| "Need admin approval" / "Approval required" 창(사유 쓰고 요청) | 워크스페이스에서 권한이 없을 때의 안내 + (뒤) 요청. **지금 없음**(빈 타일 목록뿐) | 변형 | 빈 상태가 다음 행동을 말해야 한다(UI 정책 §6.5). 요청 흐름은 뒤의 기능(흐름 조사 Q7) |
| Admin consent requests(My Pending / All, Approve · Deny · Block) | 회사 콘솔 › **승인 대기**(지금 있음) + **승인 기록**(지금 없음) | 변형 | 틀은 같다. 더할 것: 거절(사유), 항목 세부 패널(전후 범위 · digest · 만료), 기록 탭. Block ↔ 테넌트의 등록 정지(흐름 조사 §9.1 생애주기) |
| 요청자가 상태를 볼 수 없음(§3.3 함정 ①) | Console 테넌트 페이지의 최근 변경 목록이 상태(테넌트 대기 · 수락됨 · 만료 · 철회)를 보여 준다. **있음** | 일부러 다름 | 요청한 쪽(플랫폼)이 상태를 본다. 거절 사유도 여기에 보여야 한다(지금 없음) |
| 감사에 승인자가 남지 않음(§3.3 함정 ④) | 승인 기록에 주체 · 시각 · digest가 남는다(x9 승인 기록) | 일부러 다름 | 원장. 승인 화면이 "누가"를 보여 주지 못하면 수용하지 않는다 |
| User consent settings · Permission classifications | 두지 않는다. 위험 분류는 카탈로그의 `risk`가 싣고, 테넌트가 기본값을 바꾸는 화면은 뒤로 | 일부러 다름 / 뒤로 | 사용자 동의가 없다. 위험 높은 등록 · 발행은 2인 승인(흐름 조사 §9.1) |
| 위험 기반 단계 상향의 문구 | 높은 위험 행위가 든 등록 · 역할 판 발행 화면에 "높은 위험" 태그와 2인 승인 안내 | 변형 | 같은 장치를 행위 단위로 |
| Properties: Assignment required · Enabled for users to sign-in · Visible to users | 배정 필수 설정은 없다(언제나 필요). "로그인 차단" ↔ 테넌트의 등록 정지 · 플랫폼 비상 정지. 표시는 원인을 말해야 한다 | 일부러 다름 | 기본 거부(역할 모델 §5). Entra의 Deactivated 표시가 원인 셋을 구별하지 못하는 것은 반면교사 |

**단계 3 배정**

| Entra 화면 | OpenSphere 화면 | 판단 | 이유 |
|---|---|---|---|
| 앱 › Users and groups 목록(검색 · 열 셋 · 명령 줄) | 회사 콘솔 › 리소스 배분의 배정 표(지금: 어셈블리 · 사원 주체 · 상태 · 작업). 더미 "리소스 · 사용자" | 변형 | 열을 늘린다: 사람(이름) · 역할 판 · 문맥 · 기간 · 상태 태그 · 배정 경로. 검색 · 상태 걸러 보기. 주체를 36자 ID가 아니라 이름으로 |
| Add Assignment 창(사람 고르기 → 역할 고르기 → Assign) | **배정 추가 측면 패널**: 사람 고르기(검색 · 선택 요약) → 역할 판 → 문맥(테넌트 · 공간 · 조직) → 기간 · 사유 → 검토. **지금은 한 줄 양식**(리소스 고르기 + 주체 ID 입력) | 변형 | 우리 배정은 판 · 문맥 · 기간 · 사유 · 승인 상태를 함께 묶는다(역할 모델 §3). Entra에서는 PIM · 패키지에 흩어진 입력을 한 패널로 |
| 역할 없는 앱의 Default Access | 좌석 배정(지금의 "배정"). 역할 선택 칸에 "기본 접근(좌석)"으로 보인다 | 채택 | 흐름 조사 §9.2 #4. 지금 화면이 정확히 이 경우다 |
| 그룹 배정(직접 구성원만) · 그룹이 한 행으로 보임 | 조직 · 공간 문맥의 배정. 표에서 문맥을 펼치면 지금 유효한 구성원이 보인다 | 변형 | 중첩 없음은 채택(역할 모델 §2). "그룹 한 행" 때문에 개인이 안 보이는 것은 따르지 않는다(RP-08) |
| Remove assignment(확인 문구 불명) | 회수: `danger-ghost` 작은 버튼 → 확인(대상 · 문맥 · 남는 다른 근거 · 데이터는 보존) → 사유. **지금은 확인 없이 바로 회수**(`ghost` 버튼) | 변형 | Carbon 위험 규칙, UI 정책 §6.4(대상 · 영향 · 복구 가능성을 먼저) |
| Roles & admins 목록(Privileged 태그 · 배정 수 · 종류) | 회사 콘솔 › **역할** 목록: 이름 · 종류(테넌트 · 업무 공간 · 조직) · 발행 판 · 배정 수 · 높은 위험 태그. 더미 "역할 · 권한 관리". **실제 화면 없음** | 채택 | 목록 틀과 태그가 그대로 맞는다 |
| 역할 세부: Description(요약 + 권한 표) · Assignments | 역할 세부 탭: 설명 · 권한(판마다) · 배정 · 판 이력 | 변형 | 판 탭이 더 있다(발행본은 불변, 역할 모델 §3 RoleVersion) |
| 범위마다 다른 문(테넌트 / 앱 등록 / 관리 단위) | 한 문. 배정 패널에서 문맥을 고른다 | 일부러 다름 | 같은 역할을 A · B 공간에 독립 배정(RP-02)하려면 한 화면에서 문맥이 보여야 한다 |
| New custom role 마법사(Basics → Permissions → Review + create) | **역할 판 만들기 마법사**: 기본(이름 · 종류) → 권한 규칙(자원 유형 · 행위 · 범위, 등록된 행위만) → 검토 · 발행(작성자 ≠ 승인자). 더미에 있음, 실제 없음 | 채택 · 강화 | 틀은 같다. 발행은 승인 + 새 MFA, 고치면 새 판(RP-06) |
| 권한 고르기 표(검색 · 설명 · Privileged 태그) | 권한 규칙 단계의 행위 표: 검색 · 설명 · 위험 태그 · 폐기 예정 태그(고를 수 없음) | 채택 | 끈 역할을 새로 배정 못 하는 것과 같은 규칙(흐름 조사 §9.2 #5) |
| 라이선스에 따라 화면이 바뀜 | 두지 않는다 | 일부러 다름 | 같은 메뉴가 사람에 따라 다른 화면이 되면 안내 · 검증이 어렵다 |

**단계 5 생애주기**

| Entra 화면 | OpenSphere 화면 | 판단 | 이유 |
|---|---|---|---|
| 역할 끄기 체크 상자 → Apply → 지우기 | 등록된 패키지 › 권한의 "폐기 예정" 태그(패키지가 선언). 테넌트 화면은 영향(이 행위를 참조하는 역할 판 · 배정 수)을 보여 준다 | 변형 | 끄는 주체가 패키지 판이다. 테넌트는 새 판 등록 때 본다 |
| 끈 역할의 기존 배정이 계속 효력(화면에 표시 없음) | 폐기 예정 행위의 효과가 남아 있음을 역할 · 배정 화면에 태그로 표시 | 채택 · 강화 | 흐름 조사 §9.1(R11). Entra는 문서에만 적는다 |
| 새 권한 요청 → 재동의 창 | **새 카탈로그 판 등록 검토 패널**: 더해진 행위 · 빠진 행위 · 위험 변화 · "기존 역할 판은 그대로" | 채택 · 강화 | 명시 등록. 차이(diff)를 보여 주는 것이 Entra에 없는 부분 |
| Console 쪽(게시자가 고객에게 알리는 화면 없음) | Console 테넌트 페이지: "스토어에 새 카탈로그 판이 있고 테넌트가 아직 등록하지 않음" 표시. 플랫폼은 등록하지 못한다 | 일부러 다름 | 테넌트가 다스린다(D-131 (5)). 알림만 플랫폼 몫 |

**단계 6 거버넌스 · 최종 사용자**

| Entra 화면 | OpenSphere 화면 | 판단 | 이유 |
|---|---|---|---|
| Catalogs 목록 · Resources · Add resources | 회사 콘솔 › 리소스 배분의 "리소스 인계"(지금: 어셈블리 ID 36자 입력) → **레지스트리** 화면(등록된 패키지 카탈로그 + 인계된 자원). 더미 "어셈블리 · 프로파일"의 공급 목록 | 변형 | 카탈로그 ↔ 레지스트리(흐름 조사 §9.2 #8). ID 입력 대신 인계 가능한 어셈블리를 고르는 목록 |
| 카탈로그 Roles and administrators(위임) | 두지 않는다(v0.1) | 뒤로 | 흐름 조사 Q5 |
| 액세스 패키지 마법사(일곱 탭) | **제공 프로파일 마법사**(더미 v0.6의 여섯 단계: 목적 → 대상 → 권한 → 조건 → 용량 · 수명 → 검토) | 변형 | 프로파일은 판이 불변이고 용량 · 접속 조건을 담는다(흐름 조사 §9.2 #9). 요청 정책 탭(누가 요청 · 다단계 승인)은 뒤로 |
| 마법사의 Review + create(요약 + 검증 오류) | 검토 단계: 요약 + 오류 위치로 이동 + 미집행 경고(더미에 있음) | 채택 | 더미가 이미 따른다 |
| 패키지에서 자원 역할을 빼면 기존 배정자 자동 회수 | 프로파일을 고치면 새 판. 기존 배정은 옛 판에 남고, 옮기기는 영향 비교 → 승인의 별도 절차 | 일부러 다름 | 역할 모델 §3(자동으로 최신 판에 잇지 않음), 제공 프로파일 §8 |
| Assignments 목록(Status · Policy 걸러 보기, Delivering · Delivered · Expired) | 배정 목록의 상태 태그: 승인 대기 · 적용 중 · 적용됨 · 일부 적용 · 적용 실패 · 결과 불명 · 만료 · 회수됨. 더미 "적용 · 대조" | 변형 | 상태 구분. "결과 불명"은 Entra에 없는 우리 상태(제공 프로파일 §7) |
| "잠시 뒤 Refresh" · "최대 24시간" | 작업 ID · 현재 상태 · 시각을 보여 준다. 새로 고침을 사용자에게 시키지 않는다 | 일부러 다름 | UI 정책 §6.3 |
| 직접 배정 창(정책 · 시작/끝 · 사유 · Bypass approval) | 배정 추가 패널(위)과 같은 패널 | 변형 | 승인 건너뛰기는 두지 않는다(자기 승인 금지 · 승인 필수, 역할 모델 §5) |
| Requests › Request details(상태 · 하위 상태 · 결정자 · 오류) | 배정 · 승인의 세부 패널: 요청자 · 승인자 · 사유 · 시각 · 실행 결과 · 오류. 더미 "감사 기록" | 채택 | 근거 사슬의 일부(§11.4) |
| Separation of duties(양립 불가, Additional access 수) | 필수 금지 · 자기 승인 금지의 표시. 배정 패널의 검토 단계에서 걸리면 이유와 상대 배정을 보여 준다 | 채택 | 역할 모델 §5 2번. Entra의 "See details"(어느 패키지와 충돌하나) 틀을 가져온다 |
| My Apps(배정된 앱 타일) | 워크스페이스 "내 앱"(**있음**) | 채택 | 지금 화면이 같은 뜻이다. 제품 로고를 붙인다 |
| My Apps › Manage your application(내 동의 · 관리자 동의) | 워크스페이스 › **내 권한**: 내가 가진 배정(역할 · 문맥 · 만료)과 근거. **없음** | 변형 | 동의가 아니라 배정을 보여 준다. 사원이 볼 수 있는 "왜"(§11.4) |
| My Access: 패키지 찾기 · 요청 · 요청 기록 | (뒤) 워크스페이스 › 요청 · 요청 기록 | 뒤로 | 흐름 조사 Q7. 틀은 Entra 그대로 쓸 수 있다(측면 창, 사유 필수, 기간 토글, 상태 목록) |
| My Access › Approvals(Pending · History, 측면 창에서 Approve/Deny + Reason) | 회사 콘솔 › 승인 대기(관리자). (뒤) 일반 승인자용 승인함 | 변형 | 측면 창에 요청 세부와 기한을 함께 두는 틀을 가져온다. 승인마다 새 MFA |
| 자기 요청이 목록에서 사라짐(설명 없음) | 보이되 승인 버튼이 꺼져 있고 이유(자기 승인 금지)가 적혀 있다 | 일부러 다름 | UI 정책 §6.5(권한 부족을 빈 결과와 구별) |
| My Account · My Groups | 두지 않는다(신원 · 그룹은 신원 어셈블리의 일) | 일부러 다름 | D-135 (1): OS Govern은 계정을 다루지 않는다 |
| 접근 검토 만들기 · 검토자 화면 · 결과 | 더미 "접근 재검토"(모의). 실제는 뒤 | 뒤로 | 흐름 조사 §9.2 #10. 가져올 틀: 권장 + 근거 한 줄, "모르겠음", 결정의 효력 시점 명시, 무응답 처리 옆의 경고 |
| PIM 배정(Eligible/Active, 시작 · 끝) · 활성화 창 | (뒤) 적격 배정 · 활성화. 배정 패널의 기간 입력은 지금부터 PIM 틀을 따른다(시작 · 끝, 허용 최대 기간 안내 한 줄) | 뒤로 / 일부 채택 | 우리 배정에 이미 기간이 있다 |

**단계 4 집행의 설명 · 감사**

| Entra 화면 | OpenSphere 화면 | 판단 | 이유 |
|---|---|---|---|
| 사용자 › Assigned roles(Assignment Path / Membership 열) | **사람 › 접근 근거** 화면의 배정 표: 역할 판 · 문맥 · 기간 · 상태 · **배정 경로**(직접 / 조직 · 공간 경유) | 채택 | 배정 경로 열은 그대로 가져온다 |
| Resource assignments for a user(자원 · 역할 · 패키지 · 정책 · 시작/끝, 겹치면 펼침) | 같은 화면의 자원 표: 자원 · 행위 · 근거 배정(여럿이면 펼침) · 프로파일 판 · 기간. 더미 "개인 리소스 종합" | 채택 · 강화 | 겹친 근거를 펼쳐 보이는 틀이 RP-04(잔여 부여 근거 설명)와 맞는다 |
| 조건부 액세스 What If(적용 안 되는 정책 + 첫 불만족 조건) | **판정 확인**: 사람 · 자원 · 행위를 넣으면 결과(허용 · 거절 · 해당 없음 · 오류)와 근거 사슬, 해당 없음이면 맞지 않은 조건 | 변형 | Entra는 조건부 액세스에만 있다. 우리는 권한 판정에 둔다(§11.4) |
| 감사 로그(Service · Category · Activity · Target · Initiated by · 날짜, 이전 · 이후 값) | 회사 콘솔 › 기록: 누가 · 무엇에 · 무엇을 · 결과 · 이전/이후. 더미 "감사 기록" | 채택 | 걸러 보기 일곱 가지와 "서비스 화면에서 열면 미리 걸러짐"을 가져온다 |
| 로그인 로그의 Conditional Access 탭 | 두지 않는다(신원 어셈블리의 일) | 일부러 다름 | 로그인 정책은 Keycloak 쪽(흐름 조사 §9.1 집행) |
| Console 쪽(해당 없음) | Console 테넌트 페이지에는 **판정 · 배정을 보이지 않는다.** 등록 상태 · 승인 대기 수 · 정지 여부만 | 일부러 다름 | 거버넌스 원장은 테넌트 소유(D-125 · D-135) |

### 11.3 용어 (제안)

Microsoft 한국어 문서의 번역은 기계 번역이라 참고로만 적는다.

| Entra 용어 | Microsoft 한국어 문서(MT) | OpenSphere 제안 | 메모 |
|---|---|---|---|
| assign / assignment | 할당 | **배정** | 이미 화면에 쓰는 말("배정" · "배정됨") |
| remove assignment / revoke | 제거 / 해지 | **회수** | 이미 쓰는 말("회수" · "회수됨") |
| consent(테넌트가 받아들임) | 동의 | **수락**(범위 넓히기) · **등록**(카탈로그 판) | "동의"는 쓰지 않는다. Entra의 동의는 "앱이 내 데이터에 닿아도 좋다"는 뜻이고, 우리 등록은 권한을 주지 않는다 |
| grant admin consent(누르는 동작) | 관리자 동의 부여 | **승인** | 운영 화면이 이미 "승인 대기 · 승인"이다. 설계 문서의 "수락"과 화면의 "승인"을 한 낱말로 정할지는 소유자 결정(O-2) |
| approve / deny / block | 승인 / 거부 / 차단 | **승인 / 거절 / 등록 정지** | "거절"은 승인 문서의 refusal과 같은 말 |
| justification / reason | 근거 / 이유 | **사유** | 더미가 쓰는 말 |
| access package | 액세스 패키지 | **제공 프로파일** | 흐름 조사 §9.2 #9 |
| catalog(엔타이틀먼트 관리) | 카탈로그 | **레지스트리** | 화면에서 "카탈로그"는 패키지의 **권한 카탈로그**에만 쓴다(더미 "권한 대상 카탈로그"). 두 뜻을 섞지 않는다 |
| resource role | 리소스 역할 | **자원 권한**(프로파일이 담는 것) | 우리 "역할"은 테넌트가 만든 역할 정의다 |
| app role | 앱 역할 | (대응 없음) → **행위**(패키지 선언) + **역할**(테넌트 정의) | 흐름 조사 §9.1 |
| Default Access | 기본 액세스 | **기본 접근(좌석)** | 지금의 좌석 배정 |
| eligible / active | 적격 / 활성 | **적격 / 활성** | 뒤의 기능 |
| activate | 활성화 | **활성화** | |
| access review / reviewer | 액세스 검토 / 검토자 | **접근 검토 / 검토자** | 더미의 "접근 재검토"와 맞출 것 |
| requestor / approver | 요청자 / 승인자 | **요청자 / 승인자** | |
| scope(역할 배정의) | 범위 | **배정 문맥** | "자원 범위"(TENANT · CONTEXT …)와 구별(역할 모델 §4) |
| assignment path: Direct / Group | — | **배정 경로: 직접 / 조직 경유 · 공간 경유** | |
| privileged | 권한 있는 | **높은 위험** | 카탈로그의 `risk` |
| publisher verified | 게시자 확인됨 | **스토어 서명 확인됨** | |
| Delivering / Delivered / Partially delivered / Delivery failed | 배달 / 전달됨 / 부분적으로 전달됨 | **적용 중 / 적용됨 / 일부 적용 / 적용 실패** (+ **결과 불명**) | 더미 "적용 · 대조"의 말 |
| Pending approval / Expired | 승인 보류 중 / 만료됨 | **승인 대기 / 만료** | |
| request history | 요청 기록 | **요청 기록** | |
| Review + create | 검토 + 만들기 | **검토 · 발행**(역할 판 · 프로파일) / **검토 · 배정** | 발행과 배정은 다른 동작이다 |

### 11.4 "왜" 화면 — Entra에 없어서 우리가 내야 하는 것 (RP-08)

역할 모델 §7 RP-08은 "역할 목록 → 권한 → 배정 → 판정 / **개인 근거 경로**"를 수용 기준으로 든다. §9의 다섯 빈칸에 맞춰 화면이 답해야 하는 것은 다음과 같다.

| # | 화면이 답할 질문 | 원장의 무엇으로 | Entra에서 가져오는 틀 | Entra에 없는 부분 |
|---|---|---|---|---|
| 1 | 이 사람이 가진 것 전부 | 유효 배정 전체(주체 기준) | Assigned roles 표, Resource assignments 보고서 | 한 화면에 전부(좌석 · 역할 · 프로파일) |
| 2 | 이 자원에 이 행위를 할 수 있나 | Decision: 주체 · 실제 자원 · 행위 → 결과 | What If의 입력 → 결과 틀 | 권한 판정에 대한 모의 평가 |
| 3 | 왜 되나 | **유효 배정 ID → 역할 판(revision) → 매칭 규칙(자원 유형 · 행위 · 범위) → 정책 revision · 모델 ID → 판정** | 겹친 근거의 펼침 행 | 사슬 전체. 판 번호와 규칙까지 |
| 4 | 왜 안 되나 | 해당 없음(맞는 허용 없음) · 거절(필수 금지 · 자기 승인) · 오류(판단 의존성 실패)를 **구별** | "적용 안 되는 정책 + 첫 불만족 조건" | 거절과 오류와 해당 없음의 구별(역할 모델 §5) |
| 5 | 누가 언제 왜 줬나 | 배정의 사유 · 승인자 · 승인 시각 · 기간 | Request History details | 배정 표에서 바로 열림(감사 로그를 따로 찾지 않음) |
| 6 | 하나를 회수하면 무엇이 남나 | 같은 자원 · 행위의 다른 유효 근거 | 보고서의 펼침 행 | 회수 확인 창에 "남는 근거"를 미리 보여 줌(RP-04) |
| 7 | 반대로: 이 자원을 누가 쓰나 | 자원 기준 역조회 | Users and groups, 패키지 Assignments | 조직 · 공간으로 온 개인까지 풀어서 |
| 8 | 화면의 답과 실제가 같은가 | 기대 · 승인 · 관측의 구별 | Delivering / Delivered | "집행 미연결" · "결과 불명" 표시(RP-07) |

사원 쪽 "내 권한"은 1 · 3(판 번호 없이) · 5만 보여 주면 된다. 판정 확인(2 · 4)은 거버넌스 소유자의 화면이다.

---

## 12. 제안: OS Govern 화면 목록

모두 호스트 화면이다(D-132). "있음"은 실제 화면, "더미"는 모의 화면만 있음, "없음"은 어디에도 없음.

**테넌트 관리자 — 회사 콘솔**

| # | 화면 | 한 줄 목적 | 끌어온 Entra 화면 | 지금 |
|---|---|---|---|---|
| T1 | 승인 대기 | 기다리는 제안 · 계획 · 등록을 보고 새 MFA로 승인하거나 사유를 써 거절한다 | Admin consent requests › My Pending | 있음(거절 · 세부 없음) |
| T2 | 승인 검토 패널 | 한 건의 전후 범위 · 행위 차이 · 위험 · 만료 · digest를 보고 결정한다 | 동의 창의 열한 요소 | 없음 |
| T3 | 승인 기록 | 누가 언제 무엇을 승인 · 거절했는지 본다 | Admin consent requests › All, 감사 로그 | 없음 |
| T4 | 등록된 패키지(레지스트리) | 테넌트에 등록된 패키지와 판, 정지 여부를 본다 | Enterprise apps 목록 | 없음 |
| T5 | 패키지 세부 › 권한 | 등록 판의 행위 목록 · 위험 · 폐기 예정을 보고 새 판 등록을 시작한다 | 앱 › Permissions, App roles 목록 | 더미(권한 대상 카탈로그) |
| T6 | 카탈로그 판 등록 검토 | 새 판이 더하고 빼는 행위를 보고 등록한다(권한은 주지 않는다) | 재동의 창 | 없음 |

**거버넌스 소유자 — 회사 콘솔**

| # | 화면 | 한 줄 목적 | 끌어온 Entra 화면 | 지금 |
|---|---|---|---|---|
| G1 | 역할 목록 | 역할 정의와 발행 판 · 배정 수 · 위험을 본다 | Roles & admins | 더미 |
| G2 | 역할 세부 | 설명 · 판별 권한 규칙 · 배정 · 판 이력을 본다 | 역할 › Description · Assignments | 더미 |
| G3 | 역할 판 만들기 | 기본 → 권한 규칙 → 검토 · 발행 | New custom role 마법사 | 더미 |
| G4 | 배정 추가 패널 | 사람 → 역할 판 → 문맥 → 기간 · 사유 → 검토 | Add Assignment 창 + PIM Setting 탭 + 패키지 직접 배정 | 있음(한 줄 양식, ID 입력) |
| G5 | 배정 목록 | 상태 · 문맥 · 기간으로 걸러 보고 회수한다 | Users and groups, 패키지 Assignments | 있음(열 넷, 걸러 보기 없음) |
| G6 | 리소스 인계 | 인계할 수 있는 어셈블리를 골라 레지스트리에 넣는다 | 카탈로그 › Add resources | 있음(ID 입력) |
| G7 | 제공 프로파일 목록 · 마법사 | 프로파일 판을 만들고 발행한다 | 액세스 패키지 마법사 | 더미(여섯 단계) |
| G8 | 사람 › 접근 근거 | 한 사람의 배정 전체와 근거 사슬을 본다 | Assigned roles, Resource assignments for a user | 더미(개인 리소스 종합) |
| G9 | 판정 확인 | 사람 · 자원 · 행위의 결과와 이유를 재현한다 | What If | 더미(일부) |
| G10 | 자원 › 사용자 | 한 자원을 쓰는 사람을 근거와 함께 본다 | Users and groups | 더미(리소스 · 사용자) |
| G11 | 적용 · 대조 | 승인된 것과 실제 적용 결과의 차이를 본다 | Requests › Request details, Reprocess | 더미 |
| G12 | 기록 | 배정 · 발행 · 회수 · 판정 오류의 감사 기록을 걸러 본다 | 감사 로그 | 더미 |
| G13 | (뒤) 접근 검토 | 정기 검토를 만들고 결과를 적용한다 | Access Reviews | 더미(모의) |

**사원 — 워크스페이스**

| # | 화면 | 한 줄 목적 | 끌어온 Entra 화면 | 지금 |
|---|---|---|---|---|
| W1 | 내 앱 | 배정된 앱을 연다. 없으면 왜 없는지와 다음 행동을 말한다 | My Apps | 있음(빈 상태 한 줄) |
| W2 | 내 권한 | 내가 가진 배정 · 문맥 · 만료와 준 사람을 본다 | My Apps › Manage your application, My Access › Roles | 없음 |
| W3 | (뒤) 요청 · 요청 기록 | 프로파일을 찾아 사유와 기간을 적어 요청하고 상태를 본다 | My Access › Access packages · Request history | 없음 |
| W4 | (뒤) 승인함 · 검토함 | 내게 온 승인 · 검토를 처리한다 | My Access › Approvals · Access reviews | 없음 |

**플랫폼 — Console › 테넌트 페이지**

| # | 화면 | 한 줄 목적 | 끌어온 Entra 화면 | 지금 |
|---|---|---|---|---|
| P1 | 범위 넓히기 패널 | 넓힐 범위를 제안하고(플랫폼 MFA) 테넌트의 결정 상태를 본다 | (대응 없음 — Entra는 게시자가 밀어 넣지 못한다) | 있음 |
| P2 | 테넌트 승인 대기 표시 | 봉인된 업무 계획이 테넌트 승인을 기다림을 보여 준다 | 요청자 쪽 상태 보기(Entra에 없음) | 있음 |
| P3 | 거절 사유 보기 | 테넌트가 거절한 제안의 사유를 본다 | Deny의 사유 전달 | 없음 |
| P4 | 카탈로그 판 공급 표시 | 스토어의 새 판을 테넌트가 아직 등록하지 않았음을 본다(등록은 못 한다) | (대응 없음) | 없음 |
| P5 | 정지 상태 | 플랫폼 비상 정지와 테넌트 등록 정지를 **원인별로** 본다 | Properties › Activation status | 없음 |

---

## 13. OS Govern 명세로 가져갈 UX 원칙

| # | 원칙 | Entra의 근거(따름 또는 반면교사) |
|---|---|---|
| 1 | **결정 화면은 결정에 필요한 것을 한 화면에 모은다:** 누구로, 무엇을(이름 · 판), 누가 냈고 확인됐나, 무엇이 바뀌나, 언제까지, 어디서 되돌리나 | 동의 창의 구성 요소 표(§3.2) |
| 2 | **등록은 권한을 주지 않는다고 화면이 말한다.** 부작용을 문서에만 두지 않는다 | 반면교사: 관리자 동의 = 모든 사용자 접근이 화면이 아니라 머리말 · FAQ에 있다(§3.1 함정 ①) |
| 3 | **위험한 것은 접어 두지 않는다.** 높은 위험 행위의 설명은 처음부터 펼친다 | 반면교사: 권한 설명은 화살표를 눌러야 보인다(§3.2 #9) |
| 4 | **목록 → 세부 탭 → 측면 패널** 세 층. 고르기 · 만들기 · 승인은 측면 패널에서, 원래 목록이 보이는 채로 | §10 첫 행 |
| 5 | **만들기는 마법사, 마지막은 검토.** 필수 단계 표시, 검토에서 오류 위치로 이동, 발행과 배정은 다른 버튼 | §5 · §6.2 |
| 6 | **사람과 자원은 고르기 창으로.** 검색 · 결과 수 · 선택 요약. 식별자를 손으로 치게 하지 않는다 | §10 고르기 창 |
| 7 | **배정은 한 패널에서 다 묻는다:** 누구 · 어느 역할 판 · 어느 문맥 · 언제까지 · 왜 | 반면교사: 기간 · 사유가 PIM · 패키지에 흩어져 있다(§4.2 함정 ②) |
| 8 | **상태는 태그 + 글자, 걸러 볼 수 있게.** 접수 · 승인 · 적용 중 · 적용됨 · 결과 불명을 구별한다 | 엔타이틀먼트의 Delivering/Delivered(§6.3). 반면교사: "잠시 뒤 Refresh"(§10) |
| 9 | **위험 동작은 구조로 먼저 막고, 확인은 영향을 보여 준다.** 쓰이는 것은 못 지우게, 확인 창에는 대상 · 남는 근거 · 되돌릴 수 있는지 | 전제 조건으로 막기(§10). 반면교사: 확인이 Yes 한 번(§10) |
| 10 | **승인자는 요청자의 사유 · 기간 · 기한을 같은 패널에서 본다.** 승인도 거절도 사유를 남길 수 있다 | My Access 승인 창(§7.1) |
| 11 | **승인마다 새 MFA, 본 것과 달라졌으면 거절.** "한동안 다시 묻지 않음"을 두지 않는다 | 반면교사: PIM의 10분 창, 세션 MFA 재사용(§8.2) |
| 12 | **요청한 쪽은 언제나 상태를 볼 수 있다.** 거절 사유도 | 반면교사: 요청자는 메일로만 안다(§3.3 함정 ①) |
| 13 | **할 수 없는 일은 숨기지 않고 이유를 적는다.** 버튼은 꺼지고 왜인지 보인다 | 버튼 흐림(§6.3). 반면교사: 자기 요청이 목록에서 사라짐(§7.1) |
| 14 | **"왜"는 배정 표에서 한 번에 열린다.** 배정 경로 열, 겹친 근거 펼침, 사슬(배정 → 판 → 규칙 → 판정) | §9 · §11.4 |
| 15 | **고치면 새 판, 기존 배정은 그대로.** 영향은 비교 화면으로 보여 주고 옮기기는 별도 승인 | 반면교사: 자원 역할을 빼면 자동 회수(§6.4) |
| 16 | **한 메뉴는 한 화면.** 범위 · 라이선스에 따라 문과 화면이 달라지지 않는다 | 반면교사: 범위마다 다른 문, PIM 유무로 다른 화면(§5) |
| 17 | **빈 상태와 오류는 다음 행동을 말한다.** 권한 없음 · 조회 실패 · 없음을 구별한다 | 동의 오류의 문구(§3.2), "Need admin approval" 창의 막다른 길은 반면교사 |
| 18 | **위험한 설정 조합은 그 자리에서 경고한다** | 접근 검토 Warning(§8.1), PIM 잠김 Important(§8.2) |

---

## 14. 지금 화면과의 가장 큰 빈칸

| # | 빈칸 | 지금(실제 화면) | Entra 대응 화면이 하는 것 |
|---|---|---|---|
| 1 | **배정 양식** | 리소스 고르기 + "사원 주체 ID" 36자 입력 + 배정. 역할 · 문맥 · 기간 · 사유 · 검토가 없다 | 사람 검색 · 여러 명 선택 · 선택 요약 · 역할 고르기(§4.2), 기간 · 사유(§6.3 · §8.2) |
| 2 | **승인 대기** | 범위 제안은 사실 넷(추가 정의 · 설치 · 주소 · 만료), 계획은 넷(이름 · 단계 · 정의 · 만료)과 승인 버튼. 거절이 없고, 전후 비교 · digest가 보이지 않고, 기록 화면이 없다 | 세부 세 탭 + Approve · Deny(사유) · Block, All 탭(기록)(§3.3) |
| 3 | **회수** | `ghost` 버튼을 누르면 확인 없이 바로 회수. 사유 없음 | (Entra도 약하다: Yes 한 번) → 우리 규칙이 더 높다(원칙 9) |
| 4 | **"왜" 화면** | 실제 화면 없음. 더미에 "개인 리소스 종합"(모의)뿐 | 배정 경로 열, 자원 배정 보고서, What If(§9) — 그리고 Entra에도 없는 사슬(§11.4) |
| 5 | **카탈로그 등록 검토** | 없음(등록 기록 자체가 없다, 흐름 조사 §10) | Permissions 화면 + 동의 창(§3.1 · §3.2) |
| 6 | **역할 화면** | 실제 화면 없음. 더미만 | 역할 목록 · 세부 · 마법사(§5) |
| 7 | **사원 쪽** | "내 앱" 타일과 "배정된 앱이 없습니다" 한 줄 | 내 동의 보기, 요청 · 요청 기록, 배정 안 된 사용자에게 이유 안내(§7) |
| 8 | **목록 도구 · 상태 표시** | 검색 · 걸러 보기 없음. 상태가 글자("배정됨 / 회수됨")뿐이고 태그가 아니다. 주체가 ID로 보인다 | 검색 · 걸러 보기 · 열 · 내려받기(§10) |
| 9 | **리소스 인계** | "어셈블리 ID" 36자 입력 | 자원 종류 → 목록에서 고르기(§6.1) |
| 10 | **플랫폼 쪽 거절 사유** | 최근 변경 목록에 상태는 있고 거절 사유는 없다 | Deny 사유가 요청자에게 전달(§3.3) |

---

## 15. 확인 필요 · 확인 못 함 · 어긋남

### 15.1 확인 필요(실제 화면) — 소유자가 실제 테넌트에서 볼 것

| # | 볼 곳 | 확인할 것 |
|---|---|---|
| V-01 | 관리자 동의 창(`/adminconsent` 또는 Grant admin consent) | 제목에 조직 전체 수락 줄이 붙는가. 권한 설명 문구가 사용자 창과 다른가. 체크 상자가 있는가 없는가 |
| V-02 | Permissions › Grant admin consent | 누를 때 다시 로그인 · MFA를 묻는가(문서에 문장 없음) |
| V-03 | Permissions › … › Revoke permission | 확인 창이 뜨는가, 문구와 영향 표시 |
| V-04 | Users and groups › Remove assignment | 확인 창 문구, 여러 행을 한 번에 지울 수 있는가 |
| V-05 | Users and groups 목록 | 그룹 배정 행의 모양, 지금의 열(배정 시각이 있는가), 정보 띠 |
| V-06 | Users › (사용자) › Applications | 열, 직접 · 그룹 경유 표시가 있는가, 역할이 보이는가 |
| V-07 | Add Assignment › Select a role | 역할이 여럿일 때 고르는 방식, 한 사람에게 역할 둘을 주면 목록에 어떻게 보이는가 |
| V-08 | Users and groups | 대량 작업(CSV) 메뉴가 있는가 |
| V-09 | App registrations › App roles | 켜진 역할의 Delete가 꺼져 있는가, 눌렀을 때의 안내. 지금의 폼 모양 |
| V-10 | Admin consent requests | 목록의 열, Deny · Block의 사유 창, 새 검토자가 이전 요청을 보는가 |
| V-11 | New access package | 지금의 탭 줄(다섯인가 일곱인가), "Custom extensions"인가 "Rules"인가 |
| V-12 | 패키지 › Assignments | Status 걸러 보기의 값 전체, New assignment 창의 Bypass approval, 창 제목 |
| V-13 | My Access | 첫 화면(Overview), Access packages의 탭 이름(Available · Active · Expired?), Approvals의 탭(History인가 Completed인가), 내가 지금 가진 것을 어디서 보는가 |
| V-14 | My Apps | 배정된 앱이 없을 때의 화면, Manage your application 창 |
| V-15 | 한국어로 바꾼 포털 | 실제 한국어 문구: assignment(할당?), eligible/active, access package, Delivered, Approve/Deny, Grant admin consent |
| V-16 | PIM › Activate | MFA 띠의 동작, 10분 창이 실제로 적용되는 모습, 승인 대기 알림 |
| V-17 | 왼쪽 메뉴 | "Entra ID"인가 "Identity"인가, Enterprise apps · Roles & admins · Access packages의 실제 경로 |
| V-18 | Assigned roles | 그룹으로 온 역할 행에서 Remove · Update가 꺼지는가, Group 링크가 어디로 가는가 |
| V-19 | Permissions › 권한 한 줄 선택 | Permission Details 창의 내용. User consent 탭에 누구의 동의인지 보이는가 |
| V-20 | 라이선스가 없는 테넌트 | 그룹 배정 · 사용자 정의 역할 · 접근 검토 메뉴가 어떻게 보이는가(띠 · 꺼짐 · 숨김) |
| V-21 | 측면 창 · 고르기 창 | 키보드만으로 열고 닫고 고를 수 있는가, 닫을 때 초점이 돌아오는가 |
| V-22 | Access review 검토자 화면 | 행의 Details가 보여 주는 것 |

### 15.2 확인 못 함(공식 근거 없음)

| # | 내용 |
|---|---|
| N-1 | 엔터프라이즈 앱 사용자 · 그룹 배정의 대량 작업(CSV) |
| N-2 | 권한 화면(동의 · 배정 · 역할 · 패키지)의 접근성 동작을 적은 공식 문서 |
| N-3 | 배정 · 역할 쪽의 "왜 안 되나" 모의 평가 도구(조건부 액세스 What If에 해당하는 것) |
| N-4 | 사용자 › Applications 화면의 설명 |
| N-5 | 대상 이름을 입력하게 하는 강한 확인 창(권한 화면에서) |
| N-6 | 자기 요청이 Approvals에서 숨겨질 때 사용자에게 보이는 설명 |

### 15.3 공식 문서의 어긋남(이 조사에서 본 것)

| # | 내용 | 곳 |
|---|---|---|
| M-1 | 관리자 동의 창의 제목 · 설명이 바뀐다는 문장 ↔ 같은 절의 그림 | [ACE] |
| M-2 | 새 검토자가 지정 전 요청을 처리할 수 있나 | [CWF] · [RAC] · [ACWF] ↔ [ACWO] |
| M-3 | Deny가 요청자에게 사유를 전하나 | [RAC] 머리말 ↔ 7단계 |
| M-4 | 사용자 동의 설정의 세 번째 선택지 | [UACO] ↔ [CUC] 그림 |
| M-5 | 메뉴 경로 표기(Entra ID ↔ Identity, Access package ↔ Access packages) | [GAC] · [CUC] · [MRP] · [APC] · [REP] |
| M-6 | 정책의 탭 이름 Rules ↔ Custom Extensions | [LA] |
| M-7 | 액세스 패키지 마법사의 탭 수(그림 다섯 ↔ 일곱) | [APC] 그림들 |
| M-8 | 승인 기록 탭 이름 History ↔ Completed | [APV] 문장 ↔ 그림 |
| M-9 | 직접 배정 창의 이름(Add user to access package ↔ Assign access package to identities) | [ASG] 두 절 |
| M-10 | 접근 검토 권장의 이름(User-to-Group Affiliation ↔ Peer outlier) | [ARC] ↔ [PAR] |
| M-11 | 세 단계 승인 절의 문구(세 번째 단계에 "두 번째 승인자" 기한) | [APC] |

### 15.4 우리 쪽에서 정할 것

| # | 내용 |
|---|---|
| O-1 | UI 정책 v1.0.0 본문의 공통 UI 표기(Clarity)와 실제 화면 · 더미(Carbon v12)를 맞출 것 |
| O-2 | 화면 낱말 "승인"과 설계 낱말 "수락"을 하나로 정할 것(§11.3) |
| O-3 | 더미의 "접근 재검토"와 제안 낱말 "접근 검토"를 맞출 것 |
| O-4 | 높은 위험 행위의 설명을 검토 패널에서 처음부터 펼칠지(원칙 3) |
| O-5 | 사원에게 "내 권한"에서 근거를 어디까지 보일지(§11.4 끝) |

---

## 16. 근거

모두 2026-12-02에 읽었다. 날짜는 `ms.date` / `updated_at`이다(support.microsoft.com 문서는 날짜가 표시되지 않았다).

| 열쇠 | 문서 | 날짜 |
|---|---|---|
| GAC | [Grant tenant-wide admin consent to an application][GAC] | 2025-03-25 / 2026-08-27 |
| MAP | [Review permissions granted to enterprise applications][MAP] | 2025-03-03 / 2026-02-19 |
| CWF | [Configure the admin consent workflow][CWF] | 2024-12-29 / 2026-02-19 |
| RAC | [Review and take action on admin consent requests][RAC] | 2025-04-08 / 2026-03-19 |
| ACWO | [Overview of Admin Consent Workflow][ACWO] | 2024-11-29 / 2026-06-15 |
| ACWF | [Frequently asked questions about the admin consent workflow][ACWF] | 2022-05-27 / 2026-11-10 |
| MCR | [Application consent management and evaluation of consent requests][MCR] | 2025-07-20 / 2026-06-15 |
| CUC | [Configure how users consent to applications][CUC] | 2025-06-15 / 2026-08-04 |
| CLS | [Configure permission classifications][CLS] | 2025-03-03 / 2026-06-15 |
| RBSU | [Configure risk-based step-up consent][RBSU] | 2025-05-21 / 2026-06-15 |
| UACO | [Overview of user and admin consent][UACO] | 2025-03-18 / 2026-02-19 |
| ACE | [Consent experience for applications in Microsoft Entra ID][ACE] | 2025-02-27 / 2026-06-15 |
| UCE | [Unexpected error when performing consent to an application][UCE] | 2025-02-27 / 2026-06-15 |
| AUG | [Manage users and groups assignment to an application][AUG] | 2026-04-01 / 2026-10-06 |
| APROP | [Properties of an enterprise application][APROP] | 2026-10-20 / 2026-10-21 |
| QAU | [Quickstart: Create and assign a user account][QAU] | 2025-03-21 / 2026-02-19 |
| DUS | [Disable user sign-in for application][DUS] | 2026-10-15 / 2026-10-15 |
| DELAPP | [Delete an enterprise application][DELAPP] | 2025-03-06 / 2026-03-03 |
| ADDROLE | [Add app roles and get them from a token][ADDROLE] | 2026-09-25 / 2026-09-25 |
| RESTRICT | [Restrict a Microsoft Entra app to a set of users][RESTRICT] | 2024-07-19 / 2026-06-15 |
| GBULK | [Bulk add group members by uploading a CSV file][GBULK] | 2026-06-18 / 2026-06-18 |
| WUA | [Understand how users are assigned to apps][WUA] | 2021-01-07 / 2026-02-19 |
| ASOP | [Troubleshoot problems signing in to an application from My Apps portal][ASOP] | 2023-09-05 / 2026-06-15 |
| MSSA | [Enable self-service application assignment][MSSA] | 2025-04-28 / 2026-02-19 |
| MRP | [Assign Microsoft Entra roles][MRP] | 2025-06-04 / 2026-11-17 |
| CRC | [Create a custom role in Microsoft Entra ID][CRC] | 2026-06-27 / 2026-06-28 |
| VA | [List Microsoft Entra role assignments][VA] | 2025-01-03 / 2026-02-25 |
| RDL | [List Microsoft Entra role definitions][RDL] | 2025-01-03 / 2026-02-19 |
| CAT | [Create and manage a catalog of resources in entitlement management][CAT] | 2024-07-15 / 2026-10-06 |
| DEL | [Delegation and roles in entitlement management][DEL] | 2024-02-20 / 2026-08-13 |
| APC | [Create an access package in entitlement management][APC] | 2024-08-25 / 2026-11-17 |
| RES | [Change resource roles for an access package][RES] | 2025-06-25 / 2026-10-06 |
| REQ | [Change request settings for an access package][REQ] | 2025-06-26 / 2026-09-11 |
| LIFE | [Change lifecycle settings for an access package][LIFE] | 2025-06-26 / 2026-04-09 |
| ASG | [View, add, and remove assignments for an access package][ASG] | 2026-05-07 / 2026-08-13 |
| SOD | [Configure separation of duties for an access package][SOD] | 2024-08-23 / 2026-04-09 |
| VREQ | [View and remove requests for an access package][VREQ] | 2025-06-25 / 2026-04-09 |
| APE | [Hide or delete access package][APE] | 2024-07-15 / 2026-04-09 |
| APF | [Tutorial: Manage access to resources in entitlement management][APF] | 2025-06-26 / 2026-05-08 |
| RQA | [Request an access package][RQA] | 2026-06-17 / 2026-11-13 |
| APV | [Approve or deny access requests][APV] | 2025-06-18 / 2026-04-14 |
| PROC | [Request process and notifications][PROC] | 2024-07-15 / 2026-04-09 |
| REP | [View reports and logs in entitlement management][REP] | 2026-10-20 / 2026-11-19 |
| TS | [Troubleshoot entitlement management][TS] | 2025-06-02 / 2026-04-09 |
| LA | [Trigger Logic Apps with custom extensions in entitlement management][LA] | 2024-07-15 / 2026-04-09 |
| EARC | [Create an access review of an access package][EARC] | 2026-10-29 / 2026-10-30 |
| EARR | [Review access of an access package][EARR] | 2026-03-12 / 2026-04-16 |
| MAAP | [What is the My Access portal?][MAAP] | 2026-11-17 / 2026-11-17 |
| MYAO | [My Apps portal overview][MYAO] | 2024-10-31 / 2026-06-15 |
| EUX | [End-user experiences for applications][EUX] | 2026-09-04 / 2026-09-10 |
| GSSM | [Set up self-service group management][GSSM] | 2025-02-12 / 2026-04-23 |
| ARC | [Create an access review of groups and applications][ARC] | 2026-03-12 / 2026-04-09 |
| PAR | [Review access to groups and applications in access reviews][PAR] | 2026-03-12 / 2026-04-16 |
| CAR | [Complete an access review of groups and applications][CAR] | 2026-03-12 / 2026-04-09 |
| SAR | [Review your access to resources in access reviews][SAR] | 2026-03-12 / 2026-04-09 |
| PIMADD | [Assign Microsoft Entra roles in PIM][PIMADD] | 2026-11-17 / 2026-11-17 |
| PIMACT | [Activate Microsoft Entra roles in PIM][PIMACT] | 2026-11-17 / 2026-11-17 |
| PIMAPV | [Approve or deny requests for Microsoft Entra roles in PIM][PIMAPV] | 2026-04-23 / 2026-11-17 |
| PIMSET | [Configure Microsoft Entra role settings in PIM][PIMSET] | 2026-04-23 / 2026-04-24 |
| PIMAUD | [View audit log report for Microsoft Entra roles in PIM][PIMAUD] | 2026-08-03 / 2026-09-03 |
| AUD | [Learn about the audit logs in Microsoft Entra ID][AUD] | 2026-06-05 / 2026-06-16 |
| FLT | [Customize and filter activity logs in Microsoft Entra ID][FLT] | 2025-11-07 / 2026-02-26 |
| SILD | [Learn about the sign-in log activity details][SILD] | 2026-03-04 / 2026-03-17 |
| WHATIF | [The Conditional Access What If tool][WHATIF] | 2026-03-24 / 2026-08-27 |
| EAC | [Microsoft Entra admin center][EAC] | 2026-06-18 / 2026-06-23 |
| SUP-APPPERM | [Edit or revoke application permissions in the My Apps portal][SUP-APPPERM] (Microsoft Support) | 표시 없음 |
| SUP-MYAPPS | [Finding work or school apps from the My Apps portal][SUP-MYAPPS] (Microsoft Support) | 표시 없음 |
| SUP-MYACC | [My Account portal for work or school accounts][SUP-MYACC] (Microsoft Support) | 표시 없음 |
| SUP-GROUPS | [Create and update Microsoft 365 Groups for your work or school account][SUP-GROUPS] (Microsoft Support, My Groups 포털) | 표시 없음 |

스크린숏은 각 문서에 실린 그림 파일이다(문서 URL의 `media/` 아래). 본문에 파일 이름을 적었다. 한국어 용어 참고는 같은 문서의 `ko-kr` 판(`ms.translationtype: MT`)에서 읽었다.

[GAC]: https://learn.microsoft.com/en-us/entra/identity/enterprise-apps/grant-admin-consent
[MAP]: https://learn.microsoft.com/en-us/entra/identity/enterprise-apps/manage-application-permissions
[CWF]: https://learn.microsoft.com/en-us/entra/identity/enterprise-apps/configure-admin-consent-workflow
[RAC]: https://learn.microsoft.com/en-us/entra/identity/enterprise-apps/review-admin-consent-requests
[ACWO]: https://learn.microsoft.com/en-us/entra/identity/enterprise-apps/admin-consent-workflow-overview
[ACWF]: https://learn.microsoft.com/en-us/entra/identity/enterprise-apps/admin-consent-workflow-faq
[MCR]: https://learn.microsoft.com/en-us/entra/identity/enterprise-apps/manage-consent-requests
[CUC]: https://learn.microsoft.com/en-us/entra/identity/enterprise-apps/configure-user-consent
[CLS]: https://learn.microsoft.com/en-us/entra/identity/enterprise-apps/configure-permission-classifications
[RBSU]: https://learn.microsoft.com/en-us/entra/identity/enterprise-apps/configure-risk-based-step-up-consent
[UACO]: https://learn.microsoft.com/en-us/entra/identity/enterprise-apps/user-admin-consent-overview
[ACE]: https://learn.microsoft.com/en-us/entra/identity-platform/application-consent-experience
[UCE]: https://learn.microsoft.com/en-us/entra/identity/enterprise-apps/application-sign-in-unexpected-user-consent-error
[AUG]: https://learn.microsoft.com/en-us/entra/identity/enterprise-apps/assign-user-or-group-access-portal
[APROP]: https://learn.microsoft.com/en-us/entra/identity/enterprise-apps/application-properties
[QAU]: https://learn.microsoft.com/en-us/entra/identity/enterprise-apps/add-application-portal-assign-users
[DUS]: https://learn.microsoft.com/en-us/entra/identity/enterprise-apps/disable-user-sign-in-portal
[DELAPP]: https://learn.microsoft.com/en-us/entra/identity/enterprise-apps/delete-application-portal
[ADDROLE]: https://learn.microsoft.com/en-us/entra/identity-platform/howto-add-app-roles-in-apps
[RESTRICT]: https://learn.microsoft.com/en-us/entra/identity-platform/howto-restrict-your-app-to-a-set-of-users
[GBULK]: https://learn.microsoft.com/en-us/entra/identity/users/groups-bulk-import-members
[WUA]: https://learn.microsoft.com/en-us/entra/identity/enterprise-apps/ways-users-get-assigned-to-applications
[ASOP]: https://learn.microsoft.com/en-us/entra/identity/enterprise-apps/application-sign-in-other-problem-access-panel
[MSSA]: https://learn.microsoft.com/en-us/entra/identity/enterprise-apps/manage-self-service-access
[MRP]: https://learn.microsoft.com/en-us/entra/identity/role-based-access-control/manage-roles-portal
[CRC]: https://learn.microsoft.com/en-us/entra/identity/role-based-access-control/custom-create
[VA]: https://learn.microsoft.com/en-us/entra/identity/role-based-access-control/view-assignments
[RDL]: https://learn.microsoft.com/en-us/entra/identity/role-based-access-control/role-definitions-list
[CAT]: https://learn.microsoft.com/en-us/entra/id-governance/entitlement-management-catalog-create
[DEL]: https://learn.microsoft.com/en-us/entra/id-governance/entitlement-management-delegate
[APC]: https://learn.microsoft.com/en-us/entra/id-governance/entitlement-management-access-package-create
[RES]: https://learn.microsoft.com/en-us/entra/id-governance/entitlement-management-access-package-resources
[REQ]: https://learn.microsoft.com/en-us/entra/id-governance/entitlement-management-access-package-request-policy
[LIFE]: https://learn.microsoft.com/en-us/entra/id-governance/entitlement-management-access-package-lifecycle-policy
[ASG]: https://learn.microsoft.com/en-us/entra/id-governance/entitlement-management-access-package-assignments
[SOD]: https://learn.microsoft.com/en-us/entra/id-governance/entitlement-management-access-package-incompatible
[VREQ]: https://learn.microsoft.com/en-us/entra/id-governance/entitlement-management-access-package-requests
[APE]: https://learn.microsoft.com/en-us/entra/id-governance/entitlement-management-access-package-edit
[APF]: https://learn.microsoft.com/en-us/entra/id-governance/entitlement-management-access-package-first
[RQA]: https://learn.microsoft.com/en-us/entra/id-governance/entitlement-management-request-access
[APV]: https://learn.microsoft.com/en-us/entra/id-governance/entitlement-management-request-approve
[PROC]: https://learn.microsoft.com/en-us/entra/id-governance/entitlement-management-process
[REP]: https://learn.microsoft.com/en-us/entra/id-governance/entitlement-management-reports
[TS]: https://learn.microsoft.com/en-us/entra/id-governance/entitlement-management-troubleshoot
[LA]: https://learn.microsoft.com/en-us/entra/id-governance/entitlement-management-logic-apps-integration
[EARC]: https://learn.microsoft.com/en-us/entra/id-governance/entitlement-management-access-reviews-create
[EARR]: https://learn.microsoft.com/en-us/entra/id-governance/entitlement-management-access-reviews-review-access
[MAAP]: https://learn.microsoft.com/en-us/entra/id-governance/my-access-portal-overview
[MYAO]: https://learn.microsoft.com/en-us/entra/identity/enterprise-apps/myapps-overview
[EUX]: https://learn.microsoft.com/en-us/entra/identity/enterprise-apps/end-user-experiences
[GSSM]: https://learn.microsoft.com/en-us/entra/identity/users/groups-self-service-management
[ARC]: https://learn.microsoft.com/en-us/entra/id-governance/create-access-review
[PAR]: https://learn.microsoft.com/en-us/entra/id-governance/perform-access-review
[CAR]: https://learn.microsoft.com/en-us/entra/id-governance/complete-access-review
[SAR]: https://learn.microsoft.com/en-us/entra/id-governance/self-access-review
[PIMADD]: https://learn.microsoft.com/en-us/entra/id-governance/privileged-identity-management/pim-how-to-add-role-to-user
[PIMACT]: https://learn.microsoft.com/en-us/entra/id-governance/privileged-identity-management/pim-how-to-activate-role
[PIMAPV]: https://learn.microsoft.com/en-us/entra/id-governance/privileged-identity-management/pim-approval-workflow
[PIMSET]: https://learn.microsoft.com/en-us/entra/id-governance/privileged-identity-management/pim-how-to-change-default-settings
[PIMAUD]: https://learn.microsoft.com/en-us/entra/id-governance/privileged-identity-management/pim-how-to-use-audit-log
[AUD]: https://learn.microsoft.com/en-us/entra/identity/monitoring-health/concept-audit-logs
[FLT]: https://learn.microsoft.com/en-us/entra/identity/monitoring-health/howto-customize-filter-logs
[SILD]: https://learn.microsoft.com/en-us/entra/identity/monitoring-health/concept-sign-in-log-activity-details
[WHATIF]: https://learn.microsoft.com/en-us/entra/identity/conditional-access/what-if-tool
[EAC]: https://learn.microsoft.com/en-us/entra/fundamentals/entra-admin-center
[SUP-APPPERM]: https://support.microsoft.com/en-us/account-billing/edit-or-revoke-application-permissions-in-the-my-apps-portal-169be2b4-ee26-4338-aea8-d19bb2f329ee
[SUP-MYAPPS]: https://support.microsoft.com/en-us/account-billing/sign-in-and-start-apps-from-the-my-apps-portal-2f3b1bae-0e5a-4a86-a33e-876fbd2a4510
[SUP-MYACC]: https://support.microsoft.com/en-us/accounts-billing/work-school/my-account-portal-for-work-or-school-accounts
[SUP-GROUPS]: https://support.microsoft.com/en-us/accounts-billing/work-school/create-and-update-microsoft-365-groups-for-your-work-or-school-account
