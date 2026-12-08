# Microsoft 제품 조사 v0.1 — 큰 업무 앱의 관리와 사원 한 사람에게 주는 것

**날짜:** 2026-12-03
**상태:** 조사(설계 아님). [테넌트 화면 명세 v0.2](../specs/TENANT-SCREENS-ADMIN-MY-LAUNCHER-v0.2.md) §9 ~ §11의 입력이다.
**근거:** 소유자 질문(2026-12-03): "이 화면이 MS 제품을 참고한 것인가? 사원에게 배정해야 할 리소스 전부가 컨트롤되는가?" D-136(흐름 참고 = Microsoft Entra ID + ID Governance).
**작성:** Claude
**읽는 법:** Microsoft 공식 공개 문서(learn.microsoft.com, support.microsoft.com)만 읽었다. 실제 테넌트에 로그인하지 않았다. 화면 이름과 단추는 영어 원문 그대로 적는다. **[확인 못 함]** 은 문서를 열지 못했거나 문서에 없던 것, **[추론]** 은 내 해석이다. 앞선 [Entra 권한 흐름 조사](ENTRA-ID-FLOW-STUDY-v0.1.md) · [Entra 화면 조사](ENTRA-ID-PERMISSION-UX-STUDY-v0.1.md)가 다룬 것은 되풀이하지 않는다.

---

## 0. 핵심 결론

| # | 결론 |
|---|---|
| 1 | Microsoft는 큰 앱을 **두 층**으로 다룬다. 테넌트 관리자는 "누가 이 앱을 쓰는가, 몇 석인가"(라이선스 · 배정)를 정하고, 앱 안의 "무엇을 어디까지"(역할 · 직무 · 조직 범위 · 직무 분리)는 **앱의 관리자가 앱 안에서** 정한다. Entra 문서도 세밀한 자원별 권한은 앱 자신의 권한 자료에 두고 앱에서 강제하라고 적는다 |
| 2 | 큰 라이선스 하나 안의 개별 서비스를 사용자별로 켜고 끈다(Licenses and Apps). "크게 주고 작게 조정한다"의 원형이다 |
| 3 | 여러 앱의 역할을 한 묶음으로 주는 것은 **액세스 패키지**다. 함께 가질 수 없는 패키지(Incompatible access packages)로 직무 분리를 건다 |
| 4 | ERP(Dynamics 365 Finance and Operations)는 role → duty → privilege → permission 네 층이고, 역할을 **조직(법인) 범위**로 제한하며, 직무 분리 규칙을 어기는 배정은 오류가 나고 **사유를 적어 허용하거나 거절**한다 |
| 5 | 사원에게 주는 것은 제품마다 다른 관리 화면에 있다: 라이선스와 앱(M365 관리 센터), Cloud PC(Intune), 에이전트(M365 관리 센터 Agents · Entra Agent ID), 문서(SharePoint 관리 센터), 그룹(Entra). **한 사람에게 준 것을 모두 보고 거두는 한 화면은 문서에서 찾지 못했다.** 사실상의 통합 수단은 "그룹에서 빼기"다 **[추론]** |
| 6 | 거두는 일에는 되돌릴 틈이 있다: Cloud PC 7일 유예, 에이전트 30일 소프트 삭제, 퇴사자 OneDrive 30일 보존과 관리자(manager) 위임 |
| 7 | 에이전트는 사원에게 딸린 물건이 아니라 **별도 신원**(Agent ID)이고, 설정을 다루는 owner와 업무 책임을 지는 sponsor를 가른다. sponsor가 떠나면 그의 manager에게 넘어갈 수 있다 |

---

## 1. 큰 앱 — 테넌트 관리자의 일과 앱 관리자의 일

| 제품 | 테넌트 관리자(크게) | 앱 관리자(작게) | 근거 |
|---|---|---|---|
| Microsoft 365 | **Users › Active users** → 사용자 → **Licenses and Apps**에서 라이선스를 주고, 라이선스 안의 서비스를 체크로 켜고 끈다. **Billing › Licenses**에서 제품 기준으로 **Assign licenses** · **Unassign licenses** · **Turn apps and services on or off**. 그룹 배정은 중첩 그룹을 지원하지 않고, 실패는 **Errors & issues** 탭에서 사유(남은 라이선스 없음 · 서비스 플랜 충돌 · 사용 위치 없음)를 보고 **Reprocess** | — | [assign-licenses-to-users](https://learn.microsoft.com/en-us/microsoft-365/admin/manage/assign-licenses-to-users), [manage-group-licenses](https://learn.microsoft.com/en-us/microsoft-365/admin/manage/manage-group-licenses) |
| Entra 엔터프라이즈 앱 | **Enterprise apps** → 앱 → **Users and groups** → **Add user/group** → **Select a role** → **Assign**. **Assignment required**를 켜면 배정된 사람만 로그인한다 | 앱 owner는 자기 앱에 한해 배정 · SSO · 프로비저닝을 관리한다. 앱 역할은 `Reader` · `Writer` 같은 안정된 범주에 쓰고, 더 세밀한 자원별 권한은 앱 자신의 권한 자료에 두고 앱에서 강제한다 | [assign-user-or-group-access-portal](https://learn.microsoft.com/en-us/entra/identity/enterprise-apps/assign-user-or-group-access-portal), [howto-add-app-roles-in-apps](https://learn.microsoft.com/en-us/entra/identity-platform/howto-add-app-roles-in-apps), [assign-app-owners](https://learn.microsoft.com/en-us/entra/identity/enterprise-apps/assign-app-owners) |
| 액세스 패키지 | catalog를 만들고 자원을 넣는다. **Separation of duties › Incompatible access packages**로 함께 가질 수 없는 패키지를 건다(관계는 한 방향이라 양쪽에 건다). 이미 겹친 사람은 **Additional access** 열로 본다 | catalog owner · access package manager가 자기 패키지의 정책(요청할 수 있는 사람 · 승인 · 만료 · 재검토)을 정한다 | [entitlement-management-overview](https://learn.microsoft.com/en-us/entra/id-governance/entitlement-management-overview), [incompatible](https://learn.microsoft.com/en-us/entra/id-governance/entitlement-management-access-package-incompatible) |
| Dynamics 365 Finance and Operations | 라이선스는 M365 관리 센터에서 준다 | **System administration › Security › Assign users to roles**(규칙으로 자동 배정 · 수동 배정 · 제외). 사용자의 역할마다 **Assign organizations**로 조직을 좁힌다(인사 모듈 문서에서 확인, F&O 전용 문서는 **[확인 못 함]**). **Segregation of duties rules**(First duty · Second duty · Severity · Security risk · Security mitigation). 어기는 배정은 **Deny assignment** 또는 **Allow assignment**(**Reason for override** 필수). 디렉터리 그룹으로 준 역할은 충돌을 검사하지 않는다 | [role-based-security](https://learn.microsoft.com/en-us/dynamics365/fin-ops-core/dev-itpro/sysadmin/role-based-security), [assign-users-security-roles](https://learn.microsoft.com/en-us/dynamics365/fin-ops-core/fin-ops/sysadmin/assign-users-security-roles), [set-up-segregation-duties](https://learn.microsoft.com/en-us/dynamics365/fin-ops-core/fin-ops/sysadmin/set-up-segregation-duties), [identify-resolve-conflicts](https://learn.microsoft.com/en-us/dynamics365/fin-ops-core/fin-ops/sysadmin/identify-resolve-conflicts-segregation-duties) |
| Power Platform / Dataverse | 환경을 만들고 관리한다. 테넌트 수준 관리 역할은 **데이터 접근을 주지 않는다** | 환경의 System Administrator가 비즈니스 단위 · 팀 · 보안 역할을 다룬다. 접근 수준은 **Organization · Parent: Child Business Unit · Business Unit · User · None**. 열 수준 보안은 column security profile | [wp-security-cds](https://learn.microsoft.com/en-us/power-platform/admin/wp-security-cds), [security-roles-privileges](https://learn.microsoft.com/en-us/power-platform/admin/security-roles-privileges) |

눈여겨볼 것: F&O에서 Entra의 사용자를 꺼도 F&O 안의 사용자는 꺼지지 않는다(두 사용자 관리가 합쳐져 있지 않다 — [security-governance-faq](https://learn.microsoft.com/en-us/dynamics365/fin-ops-core/fin-ops/sysadmin/security-governance-faq)). 우리는 이 틈을 관리 층이 메운다. 사람을 끄면 관리 층이 각 제품의 계정을 그 제품의 관리 기능으로 끄고 다시 읽어 확인한다([목표와 층 구조](../specs/OS-GOVERN-GOAL-AND-IGA-BASE-v0.1.md) C6 · C8).

---

## 2. 사원 한 사람에게 주는 것

| 우리 것 | Microsoft의 대응 | 관리자가 하는 일 | 사원이 하는 일 | 근거 |
|---|---|---|---|---|
| 개인 VM | Windows 365 Cloud PC | 라이선스 + 프로비저닝 정책을 **그룹**에 배정하면 자동으로 만들어진다. **Devices › Windows 365 › All Cloud PCs**에서 Restart · Resize · Restore · Reprovision · Place Cloud PC Under Review 등. 라이선스나 그룹에서 빼면 **7일 유예** 뒤 지워지고, **Deprovision now**로 바로 거둘 수 있다 | windows.cloud.microsoft에서 Rename · Reset · Restart · Troubleshoot. Restore는 관리자가 허용해야 한다 | [provisioning](https://learn.microsoft.com/en-us/windows-365/enterprise/provisioning), [remotely-manage-cloud-pc](https://learn.microsoft.com/en-us/windows-365/enterprise/remotely-manage-cloud-pc), [lifecycle](https://learn.microsoft.com/en-us/windows-365/enterprise/lifecycle), [end-user-access-cloud-pc](https://learn.microsoft.com/en-us/windows-365/end-user-access-cloud-pc) |
| 개인 AI 에이전트 | Microsoft 365 Copilot 에이전트, Entra Agent ID | **Agents › All agents › Registry**(요약 카드: Total agents · Agents without owners · Unmanaged agents). Install · Activate(사용자 · 그룹 대상), Block, Delete(30일 소프트 삭제), **Assign a new owner**. 사원이 만든 에이전트를 조직에 내는 것은 **Requests**에서 승인한다. Agent ID는 owner(설정)와 sponsor(업무 책임, 최소 한 명)를 가르고, 접근은 액세스 패키지로 준다(일부 preview) | 만들고 공유한다. owner · sponsor는 My Account에서 자기 에이전트를 켜고 끈다 | [agent-registry](https://learn.microsoft.com/en-us/microsoft-365/admin/manage/agent-registry), [agent-actions](https://learn.microsoft.com/en-us/microsoft-365/admin/manage/agent-actions), [agent-owners-sponsors-managers](https://learn.microsoft.com/en-us/entra/agent-id/agent-owners-sponsors-managers), [agent-id-governance-overview](https://learn.microsoft.com/en-us/entra/id-governance/agent-id-governance-overview) |
| 업무 앱의 역할 | Entra 앱 역할 배정, 액세스 패키지 | §1 | My Apps에서 열고, My Access에서 요청한다 | §1 |
| 문서 접근 | SharePoint 사이트, OneDrive | **Sites › Active sites** → 사이트 → **Membership**(site admins · owners · members · visitors). 공유는 조직 수준과 사이트 수준(사이트는 조직보다 엄격하게만). 한 사용자가 닿는 사이트는 "Site permissions for users or groups" 보고서(스냅샷, 추가 라이선스) | — | [site-permissions](https://learn.microsoft.com/en-us/sharepoint/site-permissions), [turn-external-sharing-on-or-off](https://learn.microsoft.com/en-us/sharepoint/turn-external-sharing-on-or-off), [data-access-governance-reports](https://learn.microsoft.com/en-us/sharepoint/data-access-governance-reports) |
| 조직 권한 | Entra 그룹 소유자, 관리 단위 | 관리 단위(사용자 · 그룹 · 기기만, 중첩 없음)에 역할을 범위 지정해 위임한다 | 그룹 소유자가 가입 요청을 승인하고 구성원을 바꾼다 | [administrative-units](https://learn.microsoft.com/en-us/entra/identity/role-based-access-control/administrative-units), [groups-self-service-management](https://learn.microsoft.com/en-us/entra/identity/users/groups-self-service-management) |
| 자기 정보 | My Account | — | 개인 정보 · 사진 · 비밀번호 · 조직 · 기기 · 로그인 활동 | [my-account-portal](https://support.microsoft.com/en-us/accounts-billing/work-school/my-account-portal-for-work-or-school-accounts) |

사원 쪽은 My Account · My Groups · My Access · My Apps · windows.cloud.microsoft · Copilot으로 나뉘어 있다. 한곳에 모은 화면은 문서에서 찾지 못했다.

---

## 3. 우리 설계로 가져올 것과 일부러 다르게 할 것

| # | Microsoft | OpenSphere | 판단 |
|---|---|---|---|
| 1 | 테넌트 관리자 = 누가 쓰나 · 몇 석 / 앱 관리자 = 앱 안의 역할과 범위 | 앱(사용권 · 앱 관리자) → 모듈과 역할 → 범위와 조건의 세 단계 | **가져온다** |
| 2 | 라이선스 안의 서비스를 사용자별로 켜고 끈다 | 앱의 모듈을 회사 단위로 켜고 끄고, 사람에게는 모듈의 역할을 준다 | **변형** — 사람별 켜고 끄기는 역할 배정으로 한다 |
| 3 | 액세스 패키지 + 함께 가질 수 없는 패키지 | 직무 꾸러미 + 직무 분리 | **가져온다** |
| 4 | F&O: 역할을 조직(법인)으로 제한 | 배정할 때 범위(공장 · 창고 · 법인 · 사이트 · 폴더)를 고른다. 직무 분리는 **같은 범위에서만** 건다 | **가져온다** |
| 5 | F&O: 직무 분리를 어기면 사유를 적고 허용할 수 있다 | 지금 안은 막기만 한다 | **정할 것**(TS2-Q7) |
| 6 | 앱 안 세부 권한은 앱의 자료 | 금액 한도 같은 조건은 앱이 지키고, 회사 관리 화면은 무슨 조건이 있는지 보여 준다 | **가져온다**(업무 데이터 환경 계약과 같다) |
| 7 | Entra에서 꺼도 F&O 사용자는 남는다 | 사람을 끄면 관리 층이 각 제품의 계정을 끄고 다시 읽어 확인한다. 판정 층에 묻는 우리 앱은 다음 요청부터 거절된다 | **일부러 다름** |
| 8 | 한 사람에게 준 것이 제품마다 다른 화면에 있다 | 관리 층이 제품마다 정하고 수집하므로 사람 화면의 "받은 것 전부"와 한 배정 양식으로 모은다 | **일부러 다름** |
| 9 | 그룹에서 빼면 라이선스와 Cloud PC가 함께 빠진다 | 조직(그룹)에 꾸러미를 주면 조직을 옮길 때 함께 바뀐다 | **가져온다** |
| 10 | 거둘 때의 유예(7일 · 30일) | 자리 VM과 에이전트를 거두면 바로 멈추고 자료는 정한 기간 남긴다 | **가져온다** — 기간은 정할 것(TS2-Q9) |
| 11 | 에이전트의 owner와 sponsor를 가른다. sponsor가 떠나면 manager에게 넘긴다 | 책임자(D-12) 하나. 떠나면 즉시 정지하고 승계 요청(D-48) | **일부러 다름** — 정지는 유지하되 관리자를 승계 후보로 지명(AI 운영 후보 F) |

---

## 4. 확인 못 한 것

- Billing › Licenses의 열 이름 원문, Active users 사용자 세부 창의 Account · Devices · Mail 탭.
- F&O에서 역할을 법인으로 제한하는 전용 문서(URL 404), F&O의 보안 관리자 역할과 테넌트 전역 관리자의 경계 원문.
- All Cloud PCs의 열 전체, Cloud PC 상태 값의 원문(검색 요약으로만 봄).
- My Apps 전용 문서, My Account의 실제 메뉴 이름.
- 모두 문서 조사다. 실제 화면은 다를 수 있다.
