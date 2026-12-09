# OS Govern 격리 검증 준비 v0.1

- 날짜: 2026-12-08.
- 상태: **설계자 준비물. V1 통과(2026-12-08, 9.9). V2 통과(2026-12-09, 9.10). V3 통과(2026-12-09, 9.11). V4 부분 통과(2026-12-09, 9.12 — 현장 변경 미달, 조직 근거는 펼침 방식만). V5 부분 통과(2026-12-09, 9.13 — midPoint C11 · C12 적합, 원장의 저장 전 직무 분리 검사 · 재검토 결과 반영 없음). V6 부분 통과(2026-12-09, 9.14 — 복원 + 앞으로 감기 조건, 회사 관리 화면 미시험). 바탕 채택 판단용 요약은 9.15 — 채택됨(D-150, midPoint).** [OS Govern의 목표와 층 구조 v0.1](OS-GOVERN-GOAL-AND-IGA-BASE-v0.1.md)(이하 "목표 문서") 8.2절의 "지금 쓴다" 항목과 8.3절 1단계를 채운다. 결정 D-149(첫 납품 C1 ~ C9 · C13 · C16 + 직접 배정 최소 승인, midPoint 우선 격리 검증)를 따른다. 구현 확정이 아니다. 바탕 결정 뒤에 확정할 것(목표 문서 8.2의 오른쪽 열)은 쓰지 않는다.
- 바탕:
  - 목표 문서 3절(C1 ~ C16), 5.1절(규칙), 6절(V1 ~ V6), 8절(구현 준비), 9절(D-149).
  - [계층 구조 기준선 v0.2](../architecture/OPENSPHERE-LAYER-BASELINE-v0.2.md)의 D-149 · D-135 · D-136 · D-21.
  - [Governance 최소 설계 v0.1](../architecture/OPENSPHERE-GOVERNANCE-MIN-DESIGN-v0.1.md) §5(원장 논리 객체) · §8(어댑터 계약) · §11(실패와 재개).
  - [OS Govern 최소판 명세](OS-GOVERN-MINIMUM-v0.1.md)와 운영 A-36의 실제 원장(`os_govern` 스키마).
  - [업무 데이터 환경 계약](BUSINESS-DATA-ENVIRONMENT-CONTRACT-v0.1.md) §3 ~ §5(BD-E1 ~ BD-E8).
  - [제공 프로파일](OS-GOVERN-ASSEMBLY-PROFILES-v0.1.md) §7 · §8, [회사 관리 화면 명세](TENANT-SCREENS-ADMIN-MY-LAUNCHER-v0.2.md) §12.
- 부속: [시험 데이터 v0.1](OS-GOVERN-VERIFICATION-FIXTURE-v0.1.yaml) — 2절의 기계 판독용 사본.
- 지킬 것: 모든 사람 · 계정 · 조직 · 도메인은 **합성**이다. 실제 계정, 내부 호스트 이름, 비밀값을 쓰지 않는다. 도메인은 예약된 `.test`를 쓴다. 비밀번호 · 토큰은 시험 장치가 실행 중에 만들어 격리 비밀 저장소에만 두고, 문서 · 증거 · 로그에는 참조 이름과 자격 ID만 남긴다.

## 0. 이 문서가 채우는 것

| # | 준비물 | 절 | 쓰이는 검증 |
|---|---|---|---|
| 1 | 대표 업무별 허용 · 거부 표 | 1 | V1 전(대표 한 건) · V2 · V3 전(설치본별) |
| 2 | 시험 데이터(테넌트 둘 · 계정 · 그룹 셋 종류 · 비인간 신원) | 2, 부속 | V1 ~ V4 |
| 3 | 연결기별 필요 권한 | 3 | V1 ~ V3 |
| 4 | 관측 · 회수 증거 양식 | 4 | V1 ~ V6 |
| 5 | D-21 측정 방법 | 5 | V2 · V3(반복 측정) |
| 6 | 연동 프로파일 계약 초안(제공 프로파일과 분리) | 6 | V2 · V3(T2) |
| 7 | 원장 연결 보강(기존 객체 재사용, 대응표) | 7 | V4 · V6 최소 구현의 전제 |
| 8 | 화면 · API 역할 | 8 | V6 |
| 9 | V1 격리 환경 구성안 · 자원 · 이미지 | 9 | V1(이어서 V2 · V3) |
| — | V1 착수에 필요한 소유자 결정 | 10 | — |

## 1. 대표 업무별 허용 · 거부 표

### 1.1 읽는 법

- **기대값:** `허용` · `거절` · `미관측`(조회 권한이 없어 보지 못함을 그렇게 표시해야 함) · `미지원`(프로파일에 지원 밖으로 표시돼야 함).
- **확인 경로:** `화면`(제품 웹 화면, 실제 브라우저) · `API`(제품이 지원하는 직접 API를 **시험 사용자 본인의 자격**으로) · `관리 읽기`(연결기 자격으로 제품을 다시 읽음). 허용 · 거절은 언제나 `화면`과 `API` 둘 다에서 본다(목표 문서 C6, BD-E2). `관리 읽기`만으로는 합격하지 않는다.
- **근거:** `직접`(사람에게 준 배정) · `조직`(인사 · 조직 그룹을 통한 배정) · `배분`(배분 그룹) · `상속`(제품 안의 상위 그룹 · 회사 구조) · `현장`(제품 관리자가 직접 준 앱 자체 관계, C5에서 현장 소유).
- 주체 이름은 2절의 합성 ID다. `ta-`는 테넌트 A, `tb-`는 테넌트 B.
- **회수 뒤 기대값**은 "같은 주체 · 같은 경로를 회수 확정 뒤 다시 시도한 결과"다.

### 1.2 게시판 (판정 층 — OpenFGA, 이미 운영 최소판)

대상 제품 하나로 다뤄 V4의 "기록 하나가 세 곳을 회수"를 확인하는 데 쓴다. 역할은 최소판의 셋(독자 · 작성자 · 관리자)이다.

| ID | 주체 | 업무 | 근거 | 기대값 | 경로 | 회수 뒤 |
|---|---|---|---|---|---|---|
| B-1 | `ta-fin01` | 테넌트 A 게시판 글 목록 읽기 | 조직(`org-all` → 독자) | 허용 | 화면 · API | 회사 전체 그룹에서 빼면 거절 |
| B-2 | `ta-fin01` | 글쓰기 | 조직(`org-fin` → 작성자) | 허용 | 화면 · API | 팀 그룹 배정 회수 → 거절, 읽기는 B-1 근거로 허용 유지 |
| B-3 | `ta-fin02` | 글쓰기 | 독자만 | 거절 | 화면 · API | — |
| B-4 | `ta-fin01` | 다른 사람 글 지우기 | 없음 | 거절 | API(객체 ID 직접) | — |
| B-5 | `ta-lead01` | 다른 사람 글 지우기 | 직접(관리자, 높은 위험, 기한 있음) | 허용 | 화면 · API | 만료 시각이 지나면 거절 |
| B-6 | `ta-fin01` | 테넌트 B 게시판 읽기(같은 이름의 게시판 · 사용자) | 없음 | 거절 | API | — |

### 1.3 Odoo 20 Community (반영형 — 대상 제품 무수정)

대표 업무: **A법인 전표 조회 허용 · B법인 거절.** Odoo에서는 그룹의 암시 소속, 모델 접근권, 회사별 레코드 규칙이 함께 효력을 만든다(화면 명세 §12.3). 그래서 "회계 조회" 역할 하나가 Odoo에는 **그룹 + 허용 회사 목록** 두 가지로 반영된다. 그룹 XML ID는 Odoo 20 설치본에서 실제로 읽어 고정한다(19부터 권한 묶음 구조가 바뀌었으므로 아래 이름은 후보다 — V2 착수 때 대응표 확인).

| ID | 주체 | 업무 | 근거 | Odoo 쪽 반영(후보) | 기대값 | 경로 | 회수 뒤 |
|---|---|---|---|---|---|---|---|
| O-1 | `ta-fin01` | A법인 전표 목록 · 단건 열기 | 배분(`alloc-corpA-acct-read`) | 계정 확보, 그룹 `account.group_account_readonly`, 허용 회사 = {A법인} | 허용 | 화면 · API(`account.move` 검색 · 읽기) | 거절(계정은 남고 그룹 · 회사만 회수되면 메뉴 진입 거절) |
| O-2 | `ta-fin01` | B법인 전표 단건 열기(ID 직접) | 없음 | — | 거절 | API(ID 지정 읽기) · 화면(URL 직접) | — |
| O-3 | `ta-fin01` | B법인 포함 검색 · 합계(`read_group`) · 내보내기 | 없음 | — | 거절 또는 A법인 행만 | API · 화면 | — |
| O-4 | `ta-fin01` | A법인 전표 게시(`action_post`) | 조회 역할만 | — | 거절 | API | — |
| O-5 | `ta-fin03` | A법인 전표 게시 | 직접(회계 담당, 보통 위험) | 그룹 `account.group_account_invoice` 이상, 허용 회사 = {A법인} | 허용 | 화면 · API | 거절 |
| O-6 | `ta-fin02` | A법인 전표 조회 | 조직(`org-fin` → 회계 조회) + 직접(같은 역할) | 같은 그룹 · 회사 | 허용 | 화면 · API | 조직 근거만 거두면 **허용 유지**(직접 근거), 둘 다 거두면 거절 |
| O-7 | `ta-mover01` | 이동 뒤 A법인 전표 조회 | 옛 조직 근거만 | 이동 전: 회계 조회 | 이동 뒤 거절 | 화면 · API | — (직접 배정이 있었다면 허용 유지 + 재검토 대상) |
| O-8 | `ta-sales01` | 판매 메뉴(현장 관리 관계) | 현장 | 앱 관리자가 Odoo에서 직접 준 그룹 | 허용 | 화면 | OS Govern이 덮어쓰지 않는다(C5) |
| O-9 | `ta-leaver-NNN` | 로그인 · API 호출 | 퇴사 | 계정 끄기(`active = false`) | 퇴사 뒤 거절 | 화면 · API | 5절 측정 |
| O-10 | `ta-int-payroll`(연동 사용자) | 직원 목록 읽기 | 등록된 외부 비인간 신원(②) | API 키(원문 수집 안 함) | 허용 | API | 책임자 이탈 시 정지 후보 |

지원 확인이 필요한 범위(V2에서 정하고 못 하면 `미지원`으로 프로파일에 표시):

- 관리자가 다른 사용자의 API 키 목록(이름 · 만료 · 마지막 사용, 원문 아님)을 읽고 폐기할 수 있는가. 못 하면 C16의 Odoo 자격은 `미관측`.
- Odoo 자체 웹 세션이 계정 끄기 뒤 다음 요청에서 끊기는가. 안 끊기면 "확인하지 못한 경로"로 따로 적는다.

### 1.4 GitLab (반영형 — 스토어 패키지 설치본)

대표 업무: **A프로젝트 읽기 허용 · B프로젝트 거절.** 구조는 `eng` 그룹 아래 `eng/alpha`(A프로젝트) · `eng/beta`(B프로젝트), 하위 그룹 `eng/platform` 아래 `eng/platform/gamma`(상속 시험).

| ID | 주체 | 업무 | 근거 | GitLab 쪽 반영 | 기대값 | 경로 | 회수 뒤 |
|---|---|---|---|---|---|---|---|
| G-1 | `ta-dev01` | `eng/alpha` 저장소 읽기 · clone | 배분(`alloc-projA-dev`) | 프로젝트 구성원 Reporter | 허용 | 화면 · API · git(HTTPS) | 거절 |
| G-2 | `ta-dev01` | `eng/beta` 읽기 | 없음 | — | 거절(404) | API(프로젝트 ID 직접) · git | — |
| G-3 | `ta-dev01` | `eng/alpha` 기본 브랜치에 push | Reporter만 | — | 거절 | git | — |
| G-4 | `ta-dev02` | `eng/alpha` push | 직접(개발자) | Developer | 허용 | git · API | 거절 |
| G-5 | `ta-dev03` | `eng/platform/gamma` 읽기 | 상속(`eng` 그룹 구성원) + 직접(gamma 프로젝트) | `eng` Reporter + gamma Developer | 허용 | API(`members/all`로 근거 확인) | 직접 배정 회수 뒤에도 **상속으로 읽기 허용**(유효 접근으로 확인, V3), 쓰기는 거절 |
| G-6 | `ta-leaver-NNN` | 웹 로그인 · API(개인 토큰) · git over SSH | 퇴사 | 사용자 차단, 개인 토큰 폐기, SSH 키 삭제 | 퇴사 뒤 모두 거절 | 화면 · API · git(SSH) | 5절 측정, 경로마다 거절 시각 |
| G-7 | 프로젝트 봇(`eng/alpha` 프로젝트 토큰, 만든 사람 `ta-lead01`) | 저장소 읽기 | 등록된 외부 비인간 신원(②), 책임자 `ta-lead01` | 프로젝트 액세스 토큰 | 허용 | API | `ta-lead01` 퇴사 시 **봇은 일괄 폐기하지 않는다** → 책임자 공석 표시 · 승계 · 정지 검토 |
| G-8 | `ta-old-bot`(등록부에 없음) | 아무 작업 | 미확인(③) | — | 정지 후보로 검토 | 관리 읽기 | — |
| G-9 | 에이전트 `agt-ta-0001`의 서비스 계정 | `eng/alpha` 이슈 쓰기 | 에이전트 투영(①), 위임 `dlg-ta-0001` | 서비스 계정 + 범위가 묶인 토큰 | 위임 유효 때 허용 | API | 위임 종료 뒤 같은 토큰 · 프로젝트 · 행위 거절(V4, D-46 · D-48) |
| G-10 | 연결기 자격을 group owner 수준으로 낮춘 회차 | 개인 토큰 목록 수집 | — | — | **미관측**("없음"이 아님) | 관리 읽기 | — |

### 1.5 비인간 신원 · 자격 판별(C16)

| ID | 대상 | 판별 기대값 | 처리 |
|---|---|---|---|
| N-1 | `agt-ta-0001`의 GitLab 서비스 계정 | ① 우리 에이전트의 투영(에이전트 등록부와 `agent_id`로 대조) | 위임 상실 시 차단, 책임자 이탈 시 정지 · 승계(D-46 · D-48) |
| N-2 | `eng/alpha` 프로젝트 봇 | ② 등록된 외부 비인간 신원 | 책임자(`ta-lead01`) 지정, 만료 없는 토큰이면 드러냄 |
| N-3 | Odoo `ta-int-payroll` | ② | 책임자(`ta-hr01`) 지정 |
| N-4 | GitLab `ta-old-bot` | ③ 미확인 | 정지 후보로 검토(자동 정지 안 함) |
| N-5 | `ta-dev01`의 개인 토큰 · SSH 키 | 사람의 자격(비인간 신원 아님) | 그 사람의 퇴사로 회수(C8) |
| N-6 | 이름이 봇처럼 보이지만 디렉터리 사람에 이어지는 계정(`ta-build`) | 모호 | 자동으로 정하지 않고 검토(목표 문서 5.2) |

### 1.6 테넌트 사이 (V1)

두 테넌트에 **같은 이름**의 사용자(`fin01`) · 조직 그룹(`org-fin`) · GitLab 프로젝트(`eng/alpha`) · Odoo 회사 이름을 둔다.

| ID | 시도 | 기대값 |
|---|---|---|
| X-1 | 테넌트 A의 관리 층(midPoint A) 자격으로 테넌트 B의 디렉터리 · 제품 조회 | 거절(자격이 없고 망 정책도 막음) |
| X-2 | 테넌트 A 관리자가 테넌트 B 원장 API로 배정 조회 · 생성 | 거절 |
| X-3 | 테넌트 A 감사자가 테넌트 B의 감사 사건 열람 | 거절 |
| X-4 | 테넌트 A의 `fin01`과 B의 `fin01`이 한 사람으로 이어짐 | 일어나지 않음(이음 키는 테넌트 + 디렉터리 고유 ID) |

## 2. 시험 데이터

전체 목록은 [부속 YAML](OS-GOVERN-VERIFICATION-FIXTURE-v0.1.yaml)이다. 여기서는 구조와 뜻만 적는다.

### 2.1 테넌트 둘

| | 테넌트 A | 테넌트 B |
|---|---|---|
| 슬러그 | `govta` | `govtb` |
| 디렉터리 도메인 · NetBIOS | `govta.test` · `GOVTA` | `govtb.test` · `GOVTB` |
| 디렉터리 모드 | **전용 OU 쓰기**(배분 그룹을 `OU=OpenSphere-Govern`에 씀) | **읽기 전용**(배분 그룹은 원장에만, 앱별 투영) |
| 관리 층 | midPoint 한 벌 | midPoint 한 벌 |
| 대상 | Odoo 첫 설치 · GitLab 첫 설치 | Odoo 둘째 설치 · GitLab 둘째 설치(**프로파일 재사용**, T2) |

- 모드를 테넌트마다 하나씩 두면 두 모드를 같은 시나리오로 비교하면서 테넌트 사이 격리도 함께 본다.
- 디렉터리 도메인은 Samba AD 인스턴스의 입력으로 준다(D-145). 이미지에 박지 않는다.

### 2.2 사람 (테넌트마다 같은 모양)

| ID(접두사 `ta-`/`tb-` 뒤) | 표시 이름 | 소속 조직 그룹 | 쓰임 |
|---|---|---|---|
| `fin01` | 시험 재무 01 | `org-all`, `org-fin` | O-1 ~ O-4, B-1 · B-2 |
| `fin02` | 시험 재무 02 | `org-all`, `org-fin` | O-6(근거 둘), B-3 |
| `fin03` | 시험 재무 03 | `org-all`, `org-fin` | O-5(회계 담당) |
| `dev01` ~ `dev03` | 시험 개발 01 ~ 03 | `org-all`, `org-eng` | G-1 ~ G-5 |
| `lead01` | 시험 팀장 01 | `org-all`, `org-eng` | B-5, G-7 봇 책임자, 퇴사 시험(책임자 이탈) |
| `hr01` | 시험 인사 01 | `org-all`, `org-hr` | N-3 책임자 |
| `sales01` | 시험 영업 01 | `org-all`, `org-sales` | O-8(현장 관리 관계) |
| `mover01` | 시험 이동 01 | `org-fin` → `org-eng` | O-7 · BD-E3 |
| `gov01` · `gov02` | 시험 거버넌스 01 · 02 | `org-all`, `role-govern` | 배정 · 승인(서로 다른 사람 승인) |
| `audit01` | 시험 감사 01 | `org-all`, `role-audit` | 읽기 전용 진단 |
| `dup-a` · `dup-b` | **시험 동명**(둘 다 같은 표시 이름) | `org-all` | 동명이인 → 자동 연결 금지 |
| `reuse01` | 시험 재사용 01 | — | 로그인명 재사용: 첫 사람을 지우고 같은 로그인명으로 다른 사람(새 디렉터리 ID)을 만듦 |
| `noid01` | 시험 사번없음 01 | `org-all` | 사번 속성 없음 → 보조 키로 못 이음 → 검토 |
| `leave01` | 시험 휴직 01 | `org-all` | "잠시 끄기"(목표 문서 5.2, 정책 미정 — 관측만) |
| `leaver-001` ~ `leaver-030` | 시험 퇴사 001 ~ 030 | `org-all`, `org-eng` | D-21 반복 측정(5절) |

- 사람의 안정 식별자는 디렉터리 `objectGUID`다(Governance 최소 설계 §4). 사번(`employeeNumber`)은 보조 키다.
- 사람 · 조직 그룹 · 퇴사(계정 비활성)는 **시험 장치의 "인사" 역할**이 디렉터리에 직접 만든다. 관리 층 연결기는 사람을 만들거나 끄지 않는다(D-22: 사람 정본은 디렉터리).

### 2.3 그룹 세 종류 (목표 문서 5.1)

| 종류 | 예 | 정본 | A(전용 OU 쓰기) | B(읽기 전용) |
|---|---|---|---|---|
| 인사 · 조직 그룹 | `org-all` · `org-fin` · `org-eng` · `org-hr` · `org-sales` · `role-govern` · `role-audit` | 디렉터리 | `OU=Org` 아래, 시험 장치가 만듦 | 같음 |
| 배분 그룹 | `alloc-corpA-acct-read`(A법인 회계 조회) · `alloc-projA-dev`(A프로젝트 개발) | OS Govern 원장 | 관리 층이 `OU=OpenSphere-Govern`에 만들고 구성원을 씀 | 원장에만. Odoo · GitLab에는 앱별 투영(제품 그룹 · 구성원) |
| 앱 자체 그룹 | Odoo 판매 그룹(현장), GitLab `eng` 그룹 · 프로젝트 구성원 | 제품(관계마다 C5 소유권) | 같음 | 같음 |

- 읽기 전용 모드에서 디렉터리를 직접 읽는 앱(유형 A)에 앱별 투영 경로가 없으면 그 조합은 `미지원`으로 표시한다. 이번 대상(Odoo · GitLab)은 관리 층이 직접 쓰는 유형이라 해당하지 않는다.

### 2.4 제품 안 데이터

| 제품 | 데이터 |
|---|---|
| Odoo | 회사 둘: `A법인(시험)` · `B법인(시험)`. 회사마다 분개 셋(초안 하나 · 게시 둘). 연락처 몇. 데모 데이터는 넣지 않는다 |
| GitLab | 그룹 `eng`, 프로젝트 `eng/alpha` · `eng/beta`, 하위 그룹 `eng/platform` · 프로젝트 `eng/platform/gamma`. 각 프로젝트에 커밋 하나 · 이슈 하나 |
| 게시판 | 테넌트마다 게시판 하나, 글 셋 |

### 2.5 비인간 신원 · 자격

| ID | 제품 | 종류 | 책임자 | 기대 판별 |
|---|---|---|---|---|
| `agt-ta-0001` | GitLab | 서비스 계정 + 범위 묶인 토큰 | `ta-lead01`(위임 `dlg-ta-0001`) | ① |
| `bot-eng-alpha` | GitLab | 프로젝트 액세스 토큰의 봇 사용자 | `ta-lead01` | ② |
| `ta-int-payroll` | Odoo | 연동 사용자(API 키) | `ta-hr01` | ② |
| `ta-old-bot` | GitLab | 사람 아닌 계정, 등록부에 없음 | 없음 | ③ |
| `ta-build` | GitLab | 이름은 봇, 디렉터리에 이어짐 | — | 모호 → 검토 |
| `ta-dev01` 개인 토큰 · SSH 키 | GitLab | 사람의 자격 | `ta-dev01` | 사람 자격(C8) |

- 에이전트 등록부는 V4의 최소 표(`agent_id` · 책임자 · 위임 ID)로 대신한다. 전체 등록 · 승계 화면은 V1의 선행 조건이 아니다(목표 문서 8.1).

## 3. 연결기별 필요한 권한

원칙:

- 연결기 자격은 **사원 영역 비밀 저장소**에 둔다. 플랫폼 자격(D-114)과 발급 · 보관 주체를 섞지 않는다(목표 문서 5.1). 격리 환경에서는 테넌트 네임스페이스의 비밀 객체이고, 원장 · 프로파일에는 참조 이름만 둔다.
- 최소 권한부터 시작해 **모자라는 것을 실측으로 찾고**, 모자라서 못 본 범위는 `미관측`으로 남긴다. 최고 관리자(Odoo 초기 관리자, GitLab 초기 root)를 연결기에 쓰지 않는다.
- 효과 확인(허용 · 거절)은 연결기 자격이 아니라 **시험 사용자 본인의 자격**으로 한다.

### 3.1 디렉터리(Samba AD)

| 항목 | 전용 OU 쓰기(테넌트 A) | 읽기 전용(테넌트 B) |
|---|---|---|
| 계정 | 서비스 계정 `svc-govern` | 서비스 계정 `svc-govern-ro` |
| 읽기 | 사람 · 조직 그룹 읽기(인증 사용자 기본 읽기) | 같음 |
| 쓰기 | `OU=OpenSphere-Govern` 위임: 그룹 객체 만들기 · 지우기, 그 OU 안 그룹의 `member` 쓰기 | 없음 |
| 하지 않는 것 | 사람 만들기 · 끄기 · 비밀번호(디렉터리 정본, D-22) | 같음 |
| 변경 감지 | 주기 전체 대조 + `uSNChanged`/`whenChanged` 폴링. DirSync(`Replicating Directory Changes` 필요)는 쓰지 않는 것을 기본으로 하고, Samba의 지원 정도를 V1에서 확인 | 같음 |
| 전송 | LDAPS(636), 인스턴스 CA로 검증 | 같음 |
| midPoint 연결기 | midPoint에 동봉된 LDAP/AD 연결기(ConnId) | 같음 |

### 3.2 Odoo 20 Community

| 항목 | 내용 |
|---|---|
| 프로토콜 | 기본은 **JSON-2**(`/json/2/<모델>/<메서드>`, API 키를 bearer로). 연결기가 XML-RPC만 쓰면 XML-RPC로 시험하되 Odoo 20에서 `common` · `object`는 폐기 예정이므로(목표 문서 §4) 결과에 프로토콜을 고정해 적는다 |
| 연결기 계정 | 내부 사용자 `svc-govern`, API 키 인증 |
| 필요한 Odoo 권한(후보) | `base.group_erp_manager`(접근 권한 — 사용자 만들기 · 그룹 · 회사 지정), `base.group_multi_company`(허용 회사 지정), 연결기 계정의 허용 회사에 A · B법인 모두 |
| 확인할 것 | `base.group_system`(설정) 없이 사용자 끄기 · 그룹 쓰기 · 허용 회사 쓰기가 되는가. 다른 사용자의 API 키 목록을 읽으려면 무엇이 필요한가(안 되면 C16 `미관측`) |
| 효과 확인 자격 | 시험 사용자마다 시험 장치가 만든 API 키(본인 것) + 화면 로그인 |
| 쓰지 않는 것 | 초기 관리자(`base.user_admin`), DB 관리 마스터 비밀번호(Odoo 20에 `db` 서비스 없음) |
| 연결기 배포물 | 커뮤니티 유지 Odoo 연결기(XML-RPC). 1.9.1의 CI 범위는 Odoo 10 ~ 19, 개발 브랜치는 Odoo 20 XML-RPC · JSON-2를 시험하나 midPoint 조합은 CI 밖(목표 문서 §4). 채택할 태그 또는 커밋과 `LICENSE`를 기록 |

### 3.3 GitLab

| 항목 | 내용 |
|---|---|
| 연결기 계정 | 관리자 사용자 `svc-govern`의 개인 토큰. 범위 `api`(쓰기) · `read_api`(수집 전용 회차), 관리자 모드가 켜져 있으면 `admin_mode` |
| 관리자 권한이 필요한 것 | 다른 사용자의 개인 토큰 전수 조회 · 폐기(`/personal_access_tokens`), 사용자 차단 · 비활성, 다른 사용자의 SSH 키 조회 · 삭제, 인스턴스 전체 사용자 목록 |
| 관리자 없이 되는 것 | 그룹 owner 자격으로 그 그룹 · 프로젝트의 구성원 관리, 프로젝트 · 그룹 액세스 토큰 목록(Maintainer 이상) |
| 쓰는 API(후보) | 사용자(`/users`, 차단 · 해제, 외부 ID 연결), 구성원(`/groups/:id/members`, `/projects/:id/members`, 상속 포함 `/members/all`), 개인 토큰, SSH 키(`/users/:id/keys`), 프로젝트 · 그룹 액세스 토큰, 배포 토큰 · 배포 키(이것도 자격), 서비스 계정 |
| 확인할 것 | 서비스 계정 API가 이 설치본의 판 · 등급에서 되는가. 다른 사람의 웹 세션을 끊는 관리 API가 없으므로 사용자 차단 뒤 기존 웹 세션이 거절되는 시각을 실측한다 |
| 낮춘 자격 회차(G-10) | 연결기 자격을 그룹 owner 수준으로 낮춰 수집 → 개인 토큰 · SSH 키가 `미관측`으로 표시되는지 |
| 효과 확인 자격 | 시험 사용자 본인의 개인 토큰(`read_api` · `read_repository` · `write_repository`), SSH 키, 화면 로그인 |
| 연결기 배포물 | Evolveum 목록의 GitLab REST 연결기(서버 관리자 토큰 전제, 목표 문서 §4). 태그 · `LICENSE` 기록 |

### 3.4 신원(Keycloak) — SSO 세션 끊기

- 디렉터리에서 사람을 끄면 Keycloak은 **새 로그인**을 디렉터리 확인에서 거절할 수 있지만, **이미 있는 SSO 세션**은 스스로 끝내지 않을 수 있다. 1분 목표(D-21)를 위해 누가 세션을 끊는지가 빈칸이다.
- V2에서 두 경우를 함께 잰다: ① 아무도 끊지 않을 때(대조군) ② 관리 층이 테넌트 영역의 관리 API로 그 사용자 세션을 끊을 때. ②의 권한은 테넌트 영역 한정 `manage-users`다. 맡을 쪽(관리 층 또는 신원 어셈블리)은 목표 문서 5.2 "사람 들이고 내보내기"와 함께 제안한다.

### 3.5 midPoint 자체

| 항목 | 내용 |
|---|---|
| 초기 관리자 | 시험 장치가 만든 비밀번호를 비밀 객체로 주입. 화면 진단용으로만 |
| 원장 연결 계정 | OS Govern 원장이 midPoint REST를 부를 서비스 사용자. 시험에서는 넓게 시작하고 실제로 쓴 권한 목록을 기록해 V4 전 좁힌다 |
| 저장소 | 전용 PostgreSQL(테넌트마다) |

## 4. 관측 · 회수 증거 양식

### 4.1 원칙

- **다시 읽기는 제품에 직접.** midPoint `Shadow`는 캐시를 담을 수 있으므로 `Shadow` 조회만으로 "제품에서 회수됐다"고 기록하지 않는다(목표 문서 8.2).
- **읽기가 쓰기를 일으키지 않게.** 감사자의 "차이 보기"는 midPoint 대조(reconciliation)를 부르지 않는다. 대조는 보류 작업을 실행할 수 있다.
- **세 상태를 따로.** 접수(원장이 의도를 기록) · 실행(제품 API가 성공을 돌려줌) · 확인(직접 다시 읽기 + 유효 접근 시험 통과). 응답을 잃으면 `결과 불명`으로 두고 관측으로 확정한다(Governance 최소 설계 §11).
- **못 본 것은 못 봤다고.** 수집이 일부 실패하면 `부분`, 조회 권한이 없으면 `미관측`과 사유. "0건"으로 채우지 않는다.
- 시각은 모두 ISO 8601에 오프셋을 붙인다. 시험 실행 Pod의 시계를 기준으로 하고, 디렉터리 · Keycloak · 제품 노드와의 시계 차를 회차마다 기록한다.
- 비밀값은 남기지 않는다. 자격은 제품의 자격 ID와 지문(있으면)만.

### 4.2 증거 한 건의 항목

| 묶음 | 항목 |
|---|---|
| 식별 | `evidence_id`, `run_id`, 테넌트, 대상 설치본 ID(원장 등록 ID), 시험 사례 ID(1절의 O-1 등) |
| 판 | OS Govern 판, midPoint 판 · 이미지 digest, 연결기 태그 · 커밋 · 배포물 digest, 연동 프로파일 ID · 판 · digest, 제품 판, 디렉터리 모드 |
| 원장 고리 | 배정 ID, 승인 ID(있으면), 역할 판 ID, 원하는 상태 digest, 작업 ID · 멱등키 · 세대 |
| 작업 | 종류(계정 확보 · 부여 · 회수 · 끄기), 접수 시각, 실행 시각, 제품 응답 요지(상태 코드 · 객체 ID), 결과(`실행` · `실패` · `결과 불명`) |
| 다시 읽기 | 무엇을(엔드포인트 · 모델 · 필터), 누구 자격으로(연결기 자격 참조), 읽은 시각, 읽은 페이지 수 · 전체 수, 완전성(`완전` · `부분` · `미관측` + 사유), 관측 값 digest |
| 유효 접근 | 시험마다: 경로(`화면` · `API` · `git`), 주체, 대상(범위 안 · 밖), 기대값, 실제값, 시각, 집행 지점(HTTP 상태 · 화면 문구 요지) |
| 판정 | `확인` · `불일치` · `미확인`, 확인하지 못한 경로 목록, 다음 조치 |
| 실행자 | 시험 장치 판, 사람 개입 여부 |

### 4.3 예 (Odoo 회수 한 건, 값은 모양만)

```yaml
evidence_id: ev-20261209-0042
run_id: <run>
tenant: govta
target: reg-odoo-a            # 원장 등록 ID
case: O-1                     # 회수 뒤 확인
versions:
  os_govern: <판>
  midpoint: { version: 4.10.x, image: "sha256:…" }
  connector: { name: odoo, ref: <태그 또는 커밋>, artifact: "sha256:…" }
  profile: { id: odoo-community, version: 0.1.0, digest: "sha256:…" }
  product: odoo-20.0
  directory_mode: dedicated-ou-write
ledger:
  assignment: asg-…           # 회수된 배정
  approval: null              # 보통 위험 — 담당자 MFA 확정
  operation: { id: op-…, idempotency_key: "sha256:…", generation: 3, kind: revoke }
timeline:
  accepted_at: 2026-12-09T10:00:00+09:00
  executed_at: 2026-12-09T10:00:04+09:00   # 제품 API 성공 응답
  confirmed_at: 2026-12-09T10:00:31+09:00  # 아래 둘이 모두 끝난 시각
reread:
  - what: "res.users(id=<시험 사용자>) groups_id, company_ids"
    as: secret-ref/odoo-a-connector
    at: 2026-12-09T10:00:20+09:00
    completeness: complete
    observed_digest: "sha256:…"
access:
  - { path: api, subject: ta-fin01, target: "account.move A법인", expect: deny, actual: deny, at: "…", point: "JSON-2 403" }
  - { path: ui,  subject: ta-fin01, target: "회계 메뉴 A법인", expect: deny, actual: deny, at: "…", point: "메뉴 없음 + URL 직접 열기 거절" }
verdict: confirmed
unverified_paths: ["Odoo 자체 웹 세션(이미 열린 탭) — 별도 측정 M-3"]
```

### 4.4 수집 회차 기록

| 항목 | 뜻 |
|---|---|
| `round_id`, 대상, 시작 · 끝 시각 | |
| 종류 | 전체 · 변경분 |
| 완전성 | `완전`(모든 페이지 · 전체 수 일치) · `부분`(빠진 페이지와 이유) · `실패` |
| 미관측 목록 | 객체 종류 · 사유(조회 권한 없음 · 제품 미지원 · 시간 초과) |
| 자동 회수 허용 여부 | `완전`일 때만 초과분 자동 회수(목표 문서 5.1). 확정된 회수 · 퇴사 지시는 완전성과 무관하게 집행 |

### 4.5 보관

- 격리 run 폴더의 `evidence/*.jsonl`(한 줄 한 건)과 요약 표. V4부터는 7절의 원장 객체에도 같은 ID로 남긴다.
- Blueprint에는 요약과 판정만 올린다. run 폴더의 원본은 DevOps에 보존한다.

## 5. D-21 측정 방법

목표: 디렉터리 비활성 **확정**부터 ① 새 로그인 차단 1분 이내 ② 기존 SSO 세션 차단 1분 이내 ③ 제품 계정 차단 확인 20분 p95.

### 5.1 시작점과 종료점

| 기호 | 정의 |
|---|---|
| `T0` | 시험 장치의 "인사" 역할이 디렉터리에서 사람을 끈 뒤, **관리 층이 읽는 그 디렉터리 서버에서** `userAccountControl`의 비활성 비트를 다시 읽어 확인한 시각. 쓰기 시각 `Tw`도 따로 적는다 |
| `T1` 새 로그인 | `T0` 뒤 5초 간격의 실제 브라우저 로그인 시도에서, **이후 모든 시도가 거절되는 첫 거절**의 시각 |
| `T2` 기존 SSO 세션 | `T0` 전에 만든 SSO 세션으로 5초 간격 조용한 재인증(`prompt=none`) + 토큰 갱신을 시도해, 이후 모두 거절되는 첫 거절의 시각 |
| `T3` 제품 계정 | 제품마다 ⓐ 관리 읽기로 계정이 꺼짐(Odoo `active = false`, GitLab `state = blocked` 또는 `deactivated`)을 다시 읽은 시각과 ⓑ 그 사람 본인 자격(Odoo API 키 · GitLab 개인 토큰)의 API 호출이 거절된 시각 가운데 **늦은 쪽** |
| 따로 기록 | 제품 자체 웹 세션(이미 열린 탭의 다음 요청), 개인 토큰 · SSH 키(git over SSH), Odoo API 키. 각 경로의 실제 거절 시각과 확인하지 못한 경로. p95 집계에는 넣지 않고 따로 보고한다(목표 문서 V3) |

- 지연 = `T1 − T0`, `T2 − T0`, `T3 − T0`.
- 시도 간격 5초는 측정 오차(최대 5초)로 기록한다.

### 5.2 반복과 집계

- **반복:** 제품 × 디렉터리 모드마다 **30회**(최소 20회). 같은 회차에 한 사람씩, 그리고 다섯 명 동시 퇴사 묶음 2회를 더한다.
- **시점 흩뜨리기:** 수집 주기에 대한 위상 때문에 지연이 달라지므로, 퇴사 시각을 수집 주기 안에서 고르게 흩뜨린다(회차마다 무작위 지연).
- **p95:** 가장 가까운 순위 방식(30회면 29번째 값). p50 · 최댓값 · 실패 수와 함께 낸다.
- **실패:** 60분 안에 종료점에 닿지 못한 회차는 "20분 초과 실패"로 **집계에 넣는다**(빼지 않는다). 시험 장치 자체 오류(탐침 실패 · 시계 차 2초 초과)는 `무효`로 사유와 함께 적고 다시 돌린다. 무효가 10%를 넘으면 그 측정 묶음 전체를 무효로 한다.
- **미관측:** 관리 층이 그 사람의 계정을 관측하지 못해 끄지 못하면 실패다.
- **보고 표:** 회차마다 `run · 회차 · 제품 · 모드 · Tw · T0 · T1 · T2 · T3 · 따로 기록 경로들 · 결과 · 무효 사유`, 그리고 요약(n · p50 · p95 · 최댓값 · 실패 · 무효).

### 5.3 측정 사례 ID

| ID | 측정 |
|---|---|
| M-1 | 새 로그인(`T1`), Keycloak을 통한 회사 로그인 |
| M-2 | 기존 SSO 세션(`T2`), 3.4의 대조군 · 관리 층 끊기 둘 |
| M-3 | Odoo 계정(`T3`) + Odoo 자체 웹 세션 · API 키(따로) |
| M-4 | GitLab 계정(`T3`) + 웹 세션 · 개인 토큰 · SSH 키(따로) |
| M-5 | 책임자 퇴사(`ta-lead01`): 프로젝트 봇은 꺼지지 않고 책임자 공석이 표시되는 시각 |

## 6. 연동 프로파일 계약 초안

### 6.1 두 프로파일의 경계

| | 제공 프로파일 | 연동 프로파일 |
|---|---|---|
| 정하는 것 | 회사가 누구에게 무엇을 줄 수 있는가(업무 권한 · 위험 · 기간) | 그 업무 권한을 **특정 제품에서** 어떻게 읽고 · 쓰고 · 확인하는가 |
| 판 | 자기 판 | 자기 판 |
| 참조 | 연동 프로파일 ID · 판 범위를 명시 | 구현하는 업무 권한 키(제공 프로파일 쪽 ID)를 명시 |
| 바뀌면 | 이미 받은 사람에게 소급하지 않음(D-136 (3)) | 6.4의 재수락 조건 |

- 연동 프로파일은 공급 계약([협력 공급 v0.8](ASSEMBLY-FABRIC-SUPPLY-v0.8.md))에 이미 있는 **안정 ID · digest · 지원 행위 · 비밀 참조 · 판 올림 규칙**을 그대로 쓰고, 제품 작업 · 권한 대응 · 관측 방법만 더한다(목표 문서 8.1).
- **프로파일(제품마다 하나, 서명된 패키지)과 설치별 설정(설치마다 하나, 테넌트 원장)** 을 나눈다. 같은 제품의 둘째 설치는 프로파일을 다시 쓰고 설치별 설정만 새로 쓴다(T2).

### 6.2 프로파일의 필수 항목

| 항목 | 뜻 |
|---|---|
| 식별 | `profileId`, `version`, `digest`, 대상 제품 · 지원 판 범위, 프로토콜(들) |
| 연결기 | 독립 연결기 참조(이름 · 판 범위 · 배포물 digest) 또는 범용 연결기 + 설정 |
| 객체 | 다루는 객체 종류(계정 · 그룹 · 구성원 · 범위 · 자격)와 각 객체의 **안정 ID 필드** |
| 사람 잇기 | 이음 키(제품 쪽 필드 → 중앙 신원 필드), 보조 키, 모호할 때 검토로 보내는 조건 |
| 업무 권한 대응 | 업무 권한 키 → 제품 쪽 반영(그룹 ID · 접근 수준 · 범위 종류). 범위 값은 프로파일이 아니라 **설치별 설정의 대응표**에서 온다(회사 · 프로젝트의 실제 ID) |
| 능력 | 객체마다 `read` · `write`(만들기 · 바꾸기 · 끄기 · 지우기) · `verify`(다시 읽기 방법 + 유효 접근 시험 방법) |
| 완전성 신호 | 수집이 완전한지 아는 방법(전체 수 · 페이지 끝 표시) |
| 소유권 기본값 | 관계 종류마다 `central` · `local` · `review` 기본값(C5). 인수는 언제나 명시적으로 |
| 비인간 신원 판별 | 제품의 봇 표시 · 계정 종류 필드, 자격 종류(토큰 · 키)와 그 주인 필드 |
| 필요 권한 | 연결기 자격에 필요한 제품 권한 목록(값이 아니라 권한 이름) |
| 미지원 | 지원하지 않는 범위 · 행위 목록(프로파일 발행 때 표시, C2) |
| 공식 확장 | 무수정이 아닌 기능이 있으면 별도 표시(T1) |

설치별 설정(테넌트 원장): 테넌트, 설치본 ID, 프로파일 ID · 판, 주소 참조, 비밀 참조, **범위 대응표**(업무 범위 키 → 제품의 실제 ID), 소유권 인수 상태, 수집 주기.

### 6.3 예 — Odoo · GitLab (논리 형식. 최종 직렬화는 바탕 결정 뒤)

```yaml
profileId: odoo-community
version: 0.1.0
product: { name: odoo, edition: community, versions: ">=20.0 <21" }
protocols: [json-2, xml-rpc]       # 회차마다 하나를 고정해 기록
connector: { name: odoo-connid, versions: "<태그 범위>", artifactDigest: "sha256:…" }
objects:
  account: { model: res.users, stableId: id, fields: [login, active, groups_id, company_ids, share] }
  group:   { model: res.groups, stableId: xml_id }   # 설치본에서 xml_id로 읽어 고정
  scope:   { kind: company, model: res.company, stableId: id }
  credential: { model: res.users.apikeys, stableId: id, holder: user_id, value: never }
correlation:
  primary: { product: login, central: directory.sAMAccountName, confirmWith: directory.objectGUID }
  ambiguous: review                  # 동명이인 · 로그인 재사용 · 보조 키 없음
entitlements:
  acct.read:   { groups: ["account.group_account_readonly"], scope: company }
  acct.invoice: { groups: ["account.group_account_invoice"], scope: company }
capabilities:
  account:   { read: true, write: [create, update, disable], verify: { reread: "res.users read", access: ["account.move search/read in scope", "out of scope by id"] } }
  group:     { read: true, write: [add-member, remove-member] }
  scope:     { read: true, write: [set-allowed-companies] }
  credential: { read: "확인 필요", write: [revoke: "확인 필요"] }
completeness: { method: search_count + paged search_read }
ownership: { account: review, "group-membership:acct.*": central, "group-membership:*": local }
nhi: { signals: [share, "디렉터리에 이어지지 않음"], ambiguous: review }
requiredPermissions: [base.group_erp_manager, base.group_multi_company]
unsupported: ["다른 사용자 API 키 목록(확인 전까지)", "열린 웹 세션 끊기(확인 전까지)"]
officialExtensions: []
```

```yaml
profileId: gitlab-ce
version: 0.1.0
product: { name: gitlab, versions: "<스토어 패키지 판 범위>" }
protocols: [rest-v4]
connector: { name: gitlab-rest-connid, versions: "<태그 범위>", artifactDigest: "sha256:…" }
objects:
  account:  { endpoint: /users, stableId: id, fields: [username, state, bot, identities] }
  group:    { endpoint: /groups, stableId: id }
  project:  { endpoint: /projects, stableId: id }
  membership: { endpoint: "/{groups|projects}/:id/members", inheritedView: "/members/all" }
  credential:
    personal: { endpoint: /personal_access_tokens, holder: user_id, value: never }
    ssh:      { endpoint: "/users/:id/keys", holder: user_id, value: fingerprint-only }
    project:  { endpoint: "/projects/:id/access_tokens", holder: bot_user, value: never }
correlation:
  primary: { product: "identities[provider=<회사 로그인>].extern_uid", central: directory.objectGUID }
  fallback: { product: username, central: directory.sAMAccountName, mode: review }
entitlements:
  proj.read: { accessLevel: reporter, scope: project }
  proj.dev:  { accessLevel: developer, scope: project }
capabilities:
  account:    { read: true, write: [create, block, unblock, deactivate] }
  membership: { read: true, write: [add, change-level, remove] }
  credential: { read: true, write: [revoke] }
completeness: { method: "x-total + 페이지 끝까지" }
ownership: { account: review, "membership:proj.*": central, "membership:*": local }
nhi: { signals: [bot, "service account", "디렉터리에 이어지지 않음"], ambiguous: review }
requiredPermissions: ["관리자 + api", "read_api(수집 회차)", "admin_mode(관리자 모드일 때)"]
unsupported: ["다른 사용자 웹 세션 직접 끊기(관리 API 없음 — 차단 뒤 실측)"]
officialExtensions: []
```

설치별 설정 예(테넌트 A의 Odoo):

```yaml
installation: reg-odoo-a
tenant: govta
profile: { id: odoo-community, version: 0.1.0 }
endpoint: ref/odoo-a-endpoint
credential: secret-ref/odoo-a-connector
scopeMap: { corp-A: { company: <A법인 res.company id> }, corp-B: { company: <B법인 id> } }
adoption: initial-collect          # 7.5의 최초 인수 단계
collect: { full: 30m, delta: 1m }  # 측정 회차마다 기록
```

### 6.4 판 올림과 재수락

| 바뀐 것 | 테넌트 재수락 |
|---|---|
| 업무 권한 대응의 의미 · 범위 넓히기 · 새 쓰기 능력 · 필요 권한 증가 · 소유권 기본값 변경 | 필요(새 판은 명시적 등록으로만 반영, D-136 (3)) |
| 연결기 판 범위 안의 수정 · 설명 문구 · 미지원 목록 축소(검증 포함) | 기록만 |
| 지원 제품 판 범위 변경 | 해당 설치본만 재검증(BD-E8) 뒤 재수락 |

- 재수락 전까지는 앞 판으로 계속 집행 · 회수한다. 폐기된 판도 회수 · 관측 경로는 보존한다(제공 프로파일 §8).

## 7. 원장 연결에 더할 것

### 7.1 원칙

- **별도 "관리 층 원장"을 만들지 않는다.** 운영 A-36의 `os_govern` 원장과 Governance 최소 설계 §5의 논리 객체를 잇고, 빈칸만 보탠다(목표 문서 8.1).
- **쓰기 주체:** 원본 기록(배정 · 승인 · 소유권 결정 · 계정 이음 결정 · 비인간 신원 책임자 지정)은 OS Govern 원장 API만 쓴다. 파생 기록(원하는 상태 · 작업 · 수집 회차 · 관측 · 유효 접근 확인)은 관리 층 실행기가 **원장 API를 통해** 쓴다. midPoint 저장소의 내용은 실행을 위한 사본이다(정본 이전안은 목표 문서 5.1의 조건을 거친다).
- 모든 새 기록은 운영 원장과 같은 규칙을 따른다: 끝난 기록은 바뀌지 않고, 사건 기록은 지우지 않는다.

### 7.2 대응표 — 기존 객체 재사용과 보탤 것

| 필요한 것 | 운영 A-36 `os_govern` | 최소 설계 §5 · 제공 프로파일 §8 | 보탤 것 |
|---|---|---|---|
| 대상 등록(C1) | `registrations`(어셈블리 · 구성요소 · 권한 목록 digest · 상태) | 공급 등록 | `registrations`에 `mode`(`decision` = 판정 층 앱, `managed` = 관리 대상), 연동 프로파일 ID · 판 · digest, 설치별 설정 참조, 책임자를 더한다. 관리 대상은 권한 목록 대신 프로파일 digest |
| 업무 역할 · 판 | `roles` · `role_versions`(든 행위 · 위험) | `definition_revision` | `role_versions.actions`에 제품 업무 권한 키(예: `odoo:acct.read@corp-A`)를 같은 목록으로 담는다. 새 표 없음 |
| 배정 | `assignments`(대상 · 역할 판 · 범위 · 기한 · 위험 · 상태 · 만든 · 승인한 사람) | `assignment` | 없음. 근거가 여럿이어도 배정은 각자 한 행이고, 제품별 상태는 아래 파생 기록에서 배정 ID로 잇는다 |
| 승인(최소) | `assignments.approved_by` · `events(approve)` | `approval` | 없음(D-149의 "직접 배정 최소 승인"). 사원 신청 · 결재선은 C10 둘째 판 |
| 원하는 상태 | — | `desired_state`(대상 · 객체 키 · spec digest · 배정 ID들) | 그대로 들인다. 배정 ID **배열**로 여러 근거를 보존(C7) |
| 제품별 작업 | — | `execution`(대상 · 연산 · digest · 상태 · 시도 · 관측 시각) | 들이면서 `registration_id`, `assignment_ids`, 멱등키, **세대**, 프로파일 판, 외부 참조(midPoint 작업 OID), 상태를 `accepted` · `executed` · `confirmed` · `failed` · `unknown`으로 |
| 수집 회차 · 완전성(C3) | — | — | **새 `collection_rounds`**(대상 · 종류 · 시작 · 끝 · 완전성 · 미관측 사유) |
| 관측 | — | `drift`의 근거 | **새 `observations`**(회차 · 객체 키 · 관계 · 관측 값 digest · 시각 · 출처 `product-direct`/`connector-cache`). 중앙 관리 관계와 발견한 비인간 신원 · 자격만. 디렉터리 명부 전체는 복제하지 않는다(C13) |
| 계정 잇기(C4) | — | `unit`(person · agent) | **새 `account_links`**(대상 · 제품 계정 ID · 주체 종류 `person`/`agent`/`service`/`unknown` · 주체 ID(objectGUID 또는 `agent_id`) · 방식 `auto`/`manual` · 상태 `linked`/`review`/`rejected` · 결정자) |
| 관계별 소유권(C5) | — | 어댑터 `ownerMark`의 대체 대응표(§8) | **새 `ownership`**(대상 · 계정 · 관계 키 · `central`/`local`/`review` · 결정자 · 근거 · 유효 기간) |
| 유효 접근 증거(C6) | — | — | **새 `access_checks`**(작업 또는 배정 · 시험 사례 · 경로 · 기대 · 실제 · 시각 · 증거 ID) |
| 현장 변경 · 차이(C9) | — | `drift`(초과 · 부족 · 외부 변경, 처리) | 들이면서 회차 ID · 소유권 참조. 처리 값은 5.1 규칙대로(`auto_revoke`는 완전 관측 + `central`일 때만) |
| 자격 · 비인간 신원(C16) | — | `unit(agent)` | **새 `credentials`**(대상 · 종류 · 제품 자격 ID · 주인 계정 · 책임자 · 만든 사람 · 만료 · 마지막 사용 · 관측 회차). 값은 저장하지 않는다 |
| 에이전트 대응 | — | `unit(agent)`, D-45 | V4용 최소: `agent_id` · 책임자 · 위임 ID · 상태. 전체 등록부는 D-45 설계대로 따로 |
| 사건 | `events`(종류 CHECK 목록) | `audit_event` | 종류 값을 더한다: `target-register` · `profile-accept` · `collect` · `link` · `own` · `execute` · `observe` · `access-check` · `drift` · `nhi-review`. 새 열 없음(운영 원장의 "닫힌 값 목록에 값 하나 더하기" 원칙) |

### 7.3 ID 사슬

```
assignment(id) ─┐
                ├─> desired_state(spec digest, assignment_ids[])
role_version ───┘           │
                            ▼
                 execution(id, 멱등키 = hash(대상, 객체, 연산, 세대), 상태)
                            │  executed
                            ▼
                 collection_round(id, 완전성) ──> observation(값 digest, 출처)
                            │
                            ▼
                 access_check(허용 · 거절 시험) ──> evidence_id(4절)
                            │
                            ▼
                 confirmed  (또는 failed · unknown → 관측으로 확정)
```

### 7.4 상태의 뜻과 세대

| 상태 | 뜻 |
|---|---|
| `accepted`(접수) | 원장이 의도를 기록하고 작업을 줄에 넣음 |
| `executed`(실행) | 제품 API가 성공을 돌려줌. 아직 확인 아님 |
| `confirmed`(확인) | 제품 직접 다시 읽기 + 유효 접근 시험 통과 |
| `failed` | 제품이 거절 · 오류. 사유 기록 |
| `unknown`(결과 불명) | 응답 유실 · 시간 초과. 다시 보내지 않고 관측으로 확정 |

- **세대:** 배정이 바뀔 때마다(부여 · 회수 · 만료) 대상 관계의 세대가 오른다. 실행기는 받은 작업의 세대가 그 관계의 최신 회수 세대보다 낮으면 버린다. 늦게 도착한 부여와 재시작 뒤 재처리가 회수를 되살리지 못한다(목표 문서 C6, V4).
- **부분 실패:** 배정 하나의 전달 상태는 대상별 `execution` 상태의 모음이다. 하나라도 `confirmed`가 아니면 전체 완료로 표시하지 않는다(C7, BD-E6).

### 7.5 최초 인수와 재개 (목표 문서 8.1의 새 빈칸)

- **최초 인수:** ① 최초 수집(쓰기 꺼짐) → ② 계정 잇기 검토 → ③ 인수할 관계를 담당자가 고름(`ownership = central`) → ④ 명시적 인수 승인 → ⑤ 그 관계만 쓰기 켜기. 설치별 설정의 `adoption` 값이 단계를 기록한다.
- **재개:** 재시작하면 `unknown` · `accepted` 작업을 관측부터 다시 확인하고, 최신 회수 세대를 먼저 적용한다.

### 7.6 과거 시점 설명 · 보존 · 복구

- "X시에 이 사람이 왜 이 권한을 가졌나"는 배정 유효 기간 + 역할 판 + 프로파일 판 + 그 시각 이전 마지막 완전 수집의 관측 + 유효 접근 확인을 잇는다. 그 사이 관측 공백이 있으면 "당시 실제 권한 미확인"으로 답한다(C13).
- 디렉터리 소속은 판정 때 읽는 지금의 최소판 방식(S2)으로는 과거를 재현하지 못한다. 그래서 관측 기록에 **그 회차에 읽은 관련 소속의 digest와 시각**을 남긴다(명부 전체가 아니라 배정 근거가 된 그룹만).
- 보존: 테넌트 원장 DB에 둔다. 테넌트 하나만 복구하는 경로는 V6에서 시험한다. 운영에는 아직 백업이 없다는 사실(회사 관리 화면 명세 §12.4)을 V6의 전제 위험으로 둔다.

## 8. 화면 · API 역할

### 8.1 표면

| 표면 | 누가 | 하는 일 | 쓰는 API |
|---|---|---|---|
| 회사 관리 화면(D-140) | 거버넌스 소유자 · 담당, 대상 담당, 감사자 | 대상 등록 · 프로파일 수락, 최초 인수, 계정 잇기 검토, 소유권, 직접 배정 · 회수, 대상별 전달 상태, 비인간 신원 검토, 감사 진단(읽기) | 테넌트 원장 API |
| Workspace 승인함 | 승인자(다른 사람 승인이 필요한 건), 사원(내 권한 보기) | 높은 위험 · 자기 배정의 승인, 내 권한과 근거 | 같은 원장 API |
| CLI(D-36 사원 영역 제어 입구) | 권한 있는 담당 · 에이전트(조회 · 초안만) | 화면과 같은 조회 · 쓰기 | 같은 원장 API |
| midPoint 자체 화면 | 플랫폼 운영 진단 담당 | **진단만**(연결기 상태 · 작업 로그 읽기). 배정 · 승인 · 소유권 쓰기 금지 | — |

- 쓰기 주체는 원장 하나다. 화면에만 있는 기능은 두지 않는다(Governance 최소 설계 §2.1).
- 쓰기는 지금 본체처럼 Origin 검사 + 새 MFA(300초) + 역할 검사를 거친다. 회사 화면을 거쳐 오는 요청에서 본체가 믿을 대상 · 사용자 · 행위 · MFA 증거는 화면 명세 §12.7의 신뢰 경계를 따른다.

### 8.2 역할별 허용 행위

| 행위 | 소유자 | 거버넌스 담당 | 대상 담당 | 승인자 | 감사자 | 사원 | 에이전트 |
|---|---|---|---|---|---|---|---|
| 대상 등록 · 프로파일 수락 | 허용 | 허용 | 요청만 | — | 읽기 | — | — |
| 최초 인수 · 소유권 바꾸기 | 허용 | 허용(MFA) | 요청만 | 높은 위험이면 다른 사람 | 읽기 | — | — |
| 계정 잇기 검토 결정 | 허용 | 허용 | 허용(자기 대상) | — | 읽기 | — | — |
| 직접 배정 · 회수 | 허용 | 허용(MFA) | — | 높은 위험 · 자기 배정은 다른 사람 | 읽기 | — | 초안만 |
| 비인간 신원 책임자 지정 · 정지 | 허용 | 허용 | 허용(자기 대상) | — | 읽기 | 자기 에이전트 보기 | — |
| 수집 회차 시작 | 허용 | 허용 | 허용 | — | — | — | — |
| 차이 보기 | 허용 | 허용 | 허용 | — | 허용(**읽기 전용, 대조 실행 없음**) | — | — |
| 복구 실행(재반영) | 허용 | 허용(MFA) | — | — | 거절 | — | — |
| 내 권한 · 근거 | 허용 | 허용 | 허용 | 허용 | 허용 | 허용 | 위임 범위 |

- 감사자가 차이를 **보는** 동작과 담당이 복구를 **실행하는** 동작은 다른 API다(목표 문서 8.1). 지금 본체의 `/api/projection/reconcile`은 쓰기이므로 감사자 화면에 잇지 않는다.

### 8.3 공통 원장 API — 요청 · 응답 예 (경로는 초안, 최종은 바탕 결정 뒤)

기존: `/api/registrations` · `/api/roles` · `/api/assignments` · `/api/assignments/{id}/approve|revoke` · `/api/evidence` · `/api/events`. 보탤 것:

| 요청 | 하는 일 |
|---|---|
| `POST /api/targets` | 관리 대상 등록(설치본 · 프로파일 · 설치별 설정 참조) |
| `POST /api/targets/{id}/rounds` | 수집 회차 시작(제품에 쓰기 없음) |
| `GET /api/targets/{id}/rounds/{round}` | 회차 완전성 · 미관측 |
| `GET /api/links?state=review` · `POST /api/links/{id}/decision` | 계정 잇기 검토 |
| `POST /api/targets/{id}/ownership` | 관계 인수 · 반환 |
| `GET /api/assignments/{id}/delivery` | 대상별 전달 상태 |
| `GET /api/people/{id}/access?at=<시각>` | 사람별 권한 · 근거(과거 시점 포함) |
| `GET /api/nhi?class=unconfirmed` · `POST /api/nhi/{id}/owner` | 비인간 신원 검토 · 책임자 지정 |
| `GET /api/targets/{id}/drift` | 차이 보기(읽기 전용) |

응답 예 — 배정 하나의 대상별 전달 상태:

```json
{
  "assignment": "asg-…",
  "approval": { "kind": "mfa-confirm", "by": "<담당 ID>", "at": "2026-12-09T10:00:00+09:00" },
  "overall": "partial",
  "targets": [
    { "target": "board-a",  "state": "confirmed", "observedAt": "…", "evidence": "ev-…" },
    { "target": "reg-odoo-a", "state": "confirmed", "observedAt": "…", "evidence": "ev-…" },
    { "target": "reg-gitlab-a", "state": "unknown", "observedAt": null,
      "unobservedReason": "응답 유실 — 다음 수집에서 확정",
      "nextAction": "수집 회차 대기(자동) · 담당 확인 필요 없음" }
  ]
}
```

응답 예 — 사람별 근거(과거 시점, 관측 공백):

```json
{
  "person": "<objectGUID>",
  "at": "2026-12-09T09:00:00+09:00",
  "grants": [
    { "entitlement": "odoo:acct.read@corp-A",
      "grounds": [ { "kind": "group", "group": "org-fin", "assignment": "asg-…", "roleVersion": "…" },
                   { "kind": "direct", "assignment": "asg-…" } ],
      "product": { "state": "unverified", "reason": "당시 실제 권한 미확인 — 08:40 ~ 09:20 수집 부분 실패" } }
  ]
}
```

### 8.4 기존 Angular · Carbon 화면에 놓을 곳 (화면 규칙: Angular 22 + Carbon v12만)

| 화면(회사 관리 화면) | 놓을 것 |
|---|---|
| 앱 세부 | "대상 연결" 탭: 프로파일 판 · 설치별 설정 · 최근 수집 회차 · 인수 단계 · 미지원 목록 |
| 사람 세부 | 권한 표의 줄마다 대상별 상태 태그(승인 · 실행 · 확인 · 결과 불명 · 미관측) · 근거 · 관측 시각 |
| 승인함(Workspace와 같은 원장) | 높은 위험 · 자기 배정 승인 |
| 주의 | 회수 실패 · 책임자 공석 · 미관측 · 검토 대기(계정 잇기 · 비인간 신원) |
| 감사 | 읽기 전용 진단(차이 보기 · 과거 시점 설명) |

## 9. V1 격리 환경 구성안

### 9.1 어디서

- 지금까지의 격리 시험과 같은 방식: 운영 클러스터 안의 격리 네임스페이스(run마다 접두사), 클러스터 범위 객체는 run 전용 이름, 시험 키만, 운영 객체 무변경(시작 · 끝에 운영 객체 목록 diff). 진행 중인 U8 격리 run은 건드리지 않는다.
- 공유 클러스터 범위 객체(운영자 · 정책)는 만들거나 바꾸지 않는다. 필요한 것이 생기면 멈추고 보고한다.

### 9.2 구성 (단계마다 더해 감)

| 구성요소 | 테넌트 A | 테넌트 B | 단계 |
|---|---|---|---|
| Samba AD(우리 제공 패키지의 운영자 이미지, 도메인은 입력 D-145) | `govta.test`, 전용 OU 쓰기 | `govtb.test`, 읽기 전용 | V1 |
| midPoint 4.10 + 전용 PostgreSQL | 한 벌 | 한 벌 | V1 |
| 시험 실행 Pod(탐침 · 브라우저 · 시계 기록) | 공용 하나(테넌트마다 다른 자격) | | V1 |
| 망 정책 | 테넌트 A ↔ B 통신 금지(X-1) | | V1 |
| Keycloak(디렉터리 연결) | 한 벌 | 한 벌 | V2(D-21 로그인 · 세션) |
| Odoo 20 Community + PostgreSQL | 첫 설치 | 둘째 설치(프로파일 재사용) | V2 |
| GitLab(스토어 패키지 이미지) + PostgreSQL + Valkey | 첫 설치 | 둘째 설치 | V3 |
| OS Govern 본체 + OpenFGA + 게시판 | 한 벌 | — | V4 |

### 9.3 이미지 (amd64만)

| 이미지 | 판 · digest | 노드 캐시 | 비고 |
|---|---|---|---|
| midPoint | `evolveum/midpoint:4.10.6`, 목록 `sha256:b157b436629e4a5dece7d124e6e14ed7688648749bac58415325adf60dc368e9`, amd64 `sha256:d69f62a552afd31e6963e9cd27ed795819318ee6fb89d99bd813846e83ccb69a`(압축 약 338 MiB) | 없음 → **적재 끝(9.8)** | 4.10 줄의 최신 패치(2026-12-08 확인). EUPL 단독(4.10부터). 4.11.1도 나와 있으나 목표 문서의 기준선 4.10을 쓴다 |
| PostgreSQL(midPoint · Odoo용) | `postgres:16.16`, 목록 `sha256:ce81150802644ddfac1db4da9e63be6f2a3818aa6ee98a7a28838aeea65dc37a`, amd64 `sha256:e8a7960781a4aeb21928aa4565124f0e469bd27e0bcc4321d8b9102145312f84`(압축 약 158 MiB) | 적재(9.8) | 우리 PostgreSQL 공급을 쓰면 StackGres 경로라 공용 운영자에 닿는다 → 격리에서는 네임스페이스 안 단독 PostgreSQL. midPoint 4.10이 16을 받는지는 착수 때 기동으로 확인 |
| Samba AD 엔진 · 디렉터리 연결 작업 이미지 | 우리 제공 패키지의 D-145 판 | 있음(2026-12-04 전 작업 노드 적재, 12-08 다시 확인 — 9.8) | 디렉터리 도메인 입력 판이어야 `govta.test` · `govtb.test`를 줄 수 있다 |
| 시험 실행 Pod | 기존 격리 장치의 탐침 이미지 | 있음(기존 장치) | Playwright 포함 여부 확인 |
| Keycloak | 우리 Keycloak 이미지 | 있음 | V2 |
| Odoo | `odoo:20.0-20261203`, 목록 `sha256:d6055b1c76fab523e9e441c8ce89d8392c634a18f28f604ad4b4d89c9dcff11b`, amd64 `sha256:e5237d11009d07400a451d4365ace39a6a3dec78d97a4d6ba10fa94ade893548`(압축 약 776 MiB) | 없음 → **적재 끝(9.10)** | V2. 공식 이미지, 수정 없음 |
| GitLab | 스토어 패키지의 GitLab 이미지 `26.1204.2052.5`(CE 19.6.2, `sha256:d08c67cd…cbba`) | 있음(9.11) | V3. 수정 없음 |
| Valkey | 우리 Valkey 이미지 `26.1129.0544.2`(`sha256:dc09a2c5…bc37`) | 있음(9.11) | V3 |

연결기 배포물(이미지 밖, midPoint 연결기 폴더에 볼륨으로):

| 연결기 | 출처 | 상태 |
|---|---|---|
| LDAP/AD | midPoint 이미지 동봉 | 반입 불필요 |
| Odoo(커뮤니티 유지) | 유지자 저장소의 태그 또는 커밋 | **반입함(9.10)** — 1.10.0 스냅숏 · 커밋 `d16270ec`, 체크섬 · `LICENSE` 기록 |
| GitLab REST | Evolveum 배포 저장소 | **반입함(9.11)** — 1.0(유일한 출시 판, 태그 `v1.0`), 체크섬 · `LICENSE` 기록. 운영에 쓸 판 아님(9.11 편차 1 ~ 5) |

### 9.4 자원

| 단계 | 구성요소 | CPU 요청 | 메모리 요청(한도) | 디스크 |
|---|---|---|---|---|
| V1 | midPoint × 2 | 1 × 2 | 3 GiB(4 GiB) × 2 | — |
| | PostgreSQL × 2(midPoint) | 0.5 × 2 | 1 GiB × 2 | 10 GiB × 2 |
| | Samba AD × 2 | 0.5 × 2 | 1 GiB × 2 | 5 GiB × 2 |
| | 시험 실행 Pod | 0.5 | 1 GiB(2 GiB) | — |
| | **V1 합** | **4.5 vCPU** | **11 GiB(14 GiB)** | **30 GiB** |
| V2 더함 | Keycloak × 2 | 0.5 × 2 | 1.5 GiB × 2 | — |
| | Odoo × 2 + PostgreSQL × 2 | (1 + 0.5) × 2 | (2 + 1) GiB × 2 | (10 + 5) GiB × 2 |
| | **V2까지 합** | **8.5 vCPU** | **20 GiB** | **60 GiB** |
| V3 더함 | GitLab × 2 + PostgreSQL × 2 + Valkey × 2 | (2 + 0.5 + 0.25) × 2 | (6 + 1 + 0.5) GiB × 2 | (20 + 10 + 2) GiB × 2 |
| | **V3까지 합(최대)** | **14 vCPU** | **35 GiB** | **124 GiB** |

- 2026-12-08 읽기로 본 운영 클러스터 작업 노드의 여유: CPU 요청 기준 약 24 vCPU, 실사용 메모리 기준 약 80 GiB(요청 기준은 더 많음). 다만 몇 노드는 메모리 한도 합이 할당 가능량을 넘었다. **V1 · V2는 여유 안이다. V3 최대치는 U8 리허설과 겹치지 않게 하고, GitLab 둘째 설치는 T2 확인 동안만 둔다.**
- 이 Mac 쪽: 측정 원본은 DevOps 볼륨의 run 폴더에 쌓인다. 여유가 5 GiB 아래로 내려가면 멈춘다.

### 9.5 V1 진행 순서

1. 사전 확인: 운영 객체 목록 사본, DevOps 여유, U8 run과 이름 겹침 없음, 이미지 영수증(노드마다 digest 있음).
2. 네임스페이스 · 망 정책(테넌트 A ↔ B 금지).
3. Samba AD 둘: 도메인 입력, OU 구조(`OU=Org`, `OU=People`, A만 `OU=OpenSphere-Govern` 위임), 시험 장치 "인사"가 사람 · 조직 그룹을 만듦(부속 YAML).
4. PostgreSQL 둘, midPoint 둘(관리자 비밀은 비밀 객체로, 출력하지 않음).
5. 디렉터리 리소스: A = 전용 OU 쓰기(배분 그룹 쓰기 시험), B = 읽기 전용.
6. 사람 수집 · 이음: 이음 키 `objectGUID`, 보조 키 사번. 모호 규칙: 동명이인 · 로그인명 재사용 · 사번 없음은 이음 사례(검토)로.
7. V1 사례: 사람 수집 · 이음, `dup-a`/`dup-b`, `reuse01`, `noid01`가 자동 배정으로 이어지지 않음. A의 배분 그룹 만들기 · 구성원 쓰기 · 다시 읽기, B에서 같은 배분 그룹이 원장에만 남음. X-1 ~ X-4(원장 API가 없는 V1에서는 X-2 · X-3을 midPoint 두 벌의 자격 · 감사 열람 분리로 보고, 원장 API 쪽은 V4에서 다시).
8. 증거(4절) · 결과 요약.
9. 정리: run이 만든 객체만 UID로 지우고, 운영 객체 목록 diff 없음을 확인.

### 9.6 V1 합격 판단(목표 문서 V1)

- 두 모드 모두 사람 수집 · 이음 완료, 수집 회차 `완전`.
- 모호한 셋이 검토로 가고 자동 배정이 생기지 않음.
- 같은 이름을 둔 두 테넌트 사이의 조회 · 쓰기 · 감사 열람이 거절됨.
- 결과로는 "후속 평가로 갈지"만 정한다(목표 문서 6절).

### 9.7 이번에 한 것과 하지 않은 것

- **한 것:** 운영 클러스터를 읽기만 했다 — 작업 노드의 할당 가능 · 요청 · 실사용 자원, 노드 이미지 목록(midPoint · Odoo 없음, GitLab · Keycloak · Valkey 있음). 공개 레지스트리에서 midPoint · Odoo 태그와 digest를 읽었다. (노드 상태의 이미지 목록은 노드마다 50개로 잘리므로 "없음"의 판단은 9.8의 containerd 목록으로 다시 했다.)
- **하지 않은 것(준비 단계):** 아무것도 띄우지 않았다. V1에 필요한 midPoint 이미지가 노드 캐시에 없어서다(9.3). 적재는 소유자 승인 뒤에 했고(9.8), V1은 K1 ~ K3 승인 뒤에 돌렸다(9.9).

### 9.8 노드 캐시 적재 결과 (2026-12-08, 소유자 "올려")

| 이미지 | 결과 |
|---|---|
| `docker.io/evolveum/midpoint@sha256:d69f62a552afd31e6963e9cd27ed795819318ee6fb89d99bd813846e83ccb69a`(4.10.6 amd64) | 작업 노드 7대 모두 적재, 노드마다 CRI의 정확한 digest 확인 |
| `docker.io/library/postgres@sha256:e8a7960781a4aeb21928aa4565124f0e469bd27e0bcc4321d8b9102145312f84`(16.16 amd64) | 같음 |
| Samba AD 엔진 · 디렉터리 연결 작업(D-145 판) | 7대 모두 이미 있음(다시 보내지 않음) |

- 방식: 공식 공개 레지스트리에서 amd64 매니페스트 하나만 받아 모든 digest를 검증해 독립 OCI 보관소에 두고, 기존 오프라인 가져오기 도구(노드마다 임시 가져오기 Pod, 레지스트리 자격 없음)로 넣었다. 임시 네임스페이스는 지워졌고 정리를 확인했다. 운영 워크로드는 건드리지 않았다.
- Odoo 이미지는 V2 착수 때 같은 방식으로 올린다(K1).

### 9.9 V1 결과 (2026-12-08, 소유자 K1 ~ K3 승인 뒤)

**판정: 통과 — 후속 평가(V2)로 간다.** 아래 편차 · 관찰은 통과를 뒤집지 않는다. 고칠 것은 V2에서 고친다.

- run `gv17cfdd5`, 네임스페이스 `os-backbone-sandbox-gv17cfdd5-ta` · `-tb`. U8 run은 건드리지 않았다(이름 겹침 없음, U8 네임스페이스 10개 그대로).
- 구성: 테넌트마다 Samba AD(D-145 판 엔진 이미지, 도메인 입력 `govta.test` · `govtb.test`) · PostgreSQL 16.16 · midPoint 4.10.6(native 저장소). 이미지는 digest 고정, 노드 캐시만 사용(내려받기 없음). 디렉터리 연결은 midPoint에 **동봉된** AD/LDAP 연결기(ConnId `AdLdapConnector` 3.9.4) — 외부 연결기 반입 없음(K3는 V2부터 해당).
- 증거: Backbone 저장소 `.runtime/os-govern-v1-20261208/evidence/` — `v1.jsonl`(사례마다 한 줄, 비밀값 없음), `v1-report.json`(테넌트별 사람 · 이음 · 사례). 시험 장치는 같은 폴더의 `v1.py`(띄우기 · 시험 데이터 · 정리), `cases.py`(사례), `resource.py` · `schema-handling*.xml`(리소스 정의).

| 합격 기준(9.6) | 결과 | 근거(`v1.jsonl`의 case) |
|---|---|---|
| 두 모드 모두 사람 수집 · 이음 완료, 수집 회차 `완전` | **통과.** 두 테넌트 모두 디렉터리 사람 21 = 이음 20 + 검토 1, 조직 그룹 7 = 7(재사용 사례 뒤 마지막 회차는 이음 19 + 검토 2, A의 배분 그룹 1 = 1). 이음 키는 `objectGUID`(midPoint `personalNumber`에 보관) | `V1-collect-*`, `V1-round`, `V1-report` |
| 모호한 셋이 검토로 가고 자동 배정이 생기지 않음 | **통과.** `noid01`: 먼저 있던 중앙 신원(디렉터리 ID 없음)과 자동으로 잇지 않고 이음 사례(검토)로. `reuse01`: 첫 사람을 지우자 대조 작업이 중앙 신원을 끔(`disabled`), 같은 로그인명 · 새 디렉터리 ID · 새 사번의 계정은 예전 신원에 붙지 않고 이음 사례로. `dup-a`/`dup-b`(표시 이름 같음): 표시 이름은 이음 키가 아니므로 서로 섞이지 않고 각자 디렉터리 ID로 별개 신원. 어느 경우도 역할 배정 0 | `V1-preregistered`, `V1-reuse-delete`, `V1-reuse-recreate`, `V1-dup` |
| 두 테넌트 사이 조회 · 쓰기 · 감사 열람 거절 | **통과.** X-1: A의 midPoint Pod에서 B의 디렉터리 · midPoint · PostgreSQL 모두 망 정책으로 막힘(자기 테넌트 대조군은 열림). X-2 · X-3: A의 관리 층 자격을 B의 midPoint 안에서(망이 이유가 되지 않게) 내밀면 사용자 · 작업 · 사례 · 자기 정보 모두 401, B 자기 자격은 200(잠금이 풀린 뒤 한 번 확인, 편차 4). X-4: 두 테넌트의 `fin01`은 표시 이름 · 사번까지 같지만 디렉터리 ID가 다르고, 각 원장에는 상대 테넌트 사람이 하나도 없음 | `X-1`, `X-2/X-3`, `X-2/X-3-control`, `X-4` |

V1 진행 순서 7의 나머지:

| 사례 | 결과 | 근거 |
|---|---|---|
| A(전용 OU 쓰기): 배분 그룹 만들기 · 구성원 쓰기 · 다시 읽기 | **통과.** 역할 `alloc-corpA-acct-read`를 만들자 `OU=OpenSphere-Govern`에 같은 이름 그룹이 생기고, `fin01`에 배정하자 그 그룹 `member`에 `fin01`이 써짐. 디렉터리를 midPoint 그림자가 아니라 디렉터리 DB에서 직접 다시 읽어 확인 | `V1-alloc-create`, `V1-alloc-member` |
| B(읽기 전용): 같은 배분 그룹이 원장에만 남음 | **통과.** 같은 이름 역할 · 배정은 midPoint에만 있고 디렉터리에 그룹 없음. 쓰기를 실은 시험 역할을 배정하면 midPoint가 "Operation not supported … UpdateCapabilityType is missing"(리소스에 쓰기 능력 없음)으로 거절하고 디렉터리 값은 그대로 | `V1-alloc-readonly-ledger`, `V1-readonly-write-probe` |
| 연결기 권한(3.1) | **통과.** `svc-govern`: 전용 OU 안 그룹 만들기 · 지우기 허용, 조직 OU 그룹 만들기 · 조직 그룹 구성원 쓰기 · 사람 만들기 · 사람 끄기는 디렉터리가 거절(LDAP 50). `svc-govern-ro`: 넷 모두 거절 | `V1-connector-permissions` |

편차 · 관찰(V2에서 고치거나 정할 것):

1. **LDAPS 인증서를 검증하지 않았다**(`allowUntrustedSsl`). 3.1의 "인스턴스 CA로 검증"과 다르다. V2에서 Samba 인스턴스 CA를 midPoint 신뢰 저장소에 넣고 끈다.
2. **보조 키를 사번이 아니라 로그인명으로 했다.** 이음 규칙은 `objectGUID` 일치 = 확정, 로그인명 일치 = 후보(검토)다. 9.5의 "보조 키 사번"대로 하면 로그인명 재사용(새 사번)이 후보로 잡히지 않는다. 제안: 디렉터리 ID만 확정, 사번 · 로그인명 일치는 모두 후보(검토)로만. 프로파일 6.3 `ambiguous: review`와 맞다.
3. **시험 데이터의 로그인명 · 그룹 이름에 테넌트 접두사**(`ta-`, `tb-`)를 붙였다. 1.6의 "같은 이름"은 표시 이름 · 사번 · 조직 그룹 표시 이름으로 지켰다. V2에서 접두사 없는 같은 로그인명으로 X-4를 한 번 더 한다.
4. **잠금 관찰:** X-2 · X-3에서 A 자격으로 틀린 로그인을 네 번 하자 B 관리자 계정이 midPoint 기본 정책(실패 3회, 15분)에 잠겼다. **잠긴 동안의 시도는 맞는 자격이어도 실패로 세고 15분을 다시 시작한다** — 시험 장치가 30초마다 확인한 것이 잠금을 30분 넘게 늘렸다(B 저장소에서 실패 37회 확인). 망 정책이 막는 한 다른 테넌트가 이 잠금을 일으킬 길은 없지만, V4 원장 API는 **다른 테넌트나 외부의 실패 시도가 이 테넌트 관리자를 잠그거나 잠금을 늘리지 못하게** 설계해야 한다(서비스 거부). 시험 장치는 틀린 자격을 한 번만 내밀고, 잠긴 동안에는 요청하지 않는다.
5. **저장소는 emptyDir**, 시험 실행 Pod는 따로 두지 않고 midPoint · Samba Pod 안에서 탐침했다. V1 판정에는 영향 없음. 재시작 복구 · D-21 측정이 있는 V2는 PVC와 별도 시험 실행 Pod로 한다.
6. **하지 않은 것:** 3.1의 DirSync 지원 확인(변경 감지는 전체 대조만 썼다), 조직 그룹 구성원 → 배정 대응(V1은 조직 그룹을 조직 객체로 수집만), 시작 시점의 운영 객체 목록 사본(대신 run이 만든 클러스터 범위 객체가 자기 네임스페이스 둘뿐임을 run 라벨로 확인). DirSync는 V2 첫 단계에서 확인한다.
7. Samba AD는 midPoint AD 연결기의 공식 지원 목록에 없다. V1 범위(LDAPS 읽기 · 가져오기 · 대조 · 그룹 만들기 · 구성원 쓰기)는 모두 동작했다. 지원 밖이라는 사실은 위험 목록에 남긴다.

환경: V2 착수까지 run 네임스페이스를 남긴다(V1 요청 4.5 vCPU · 11 GiB). V2 착수 전에 지우고 PVC로 다시 띄울지, 그대로 Odoo를 더할지는 V2 착수 때 정한다. 정리는 `v1.py cleanup`(두 네임스페이스만 이름으로 지우고 사라짐 확인).

### 9.10 V2 결과 (2026-12-09, Odoo 20 Community)

**판정: 통과 — V3(GitLab)로 간다.** 아래 편차 · 관찰은 통과를 뒤집지 않는다. 6번(한 대상의 실패가 같은 처리의 다른 대상 회수를 막음)은 V4 부분 실패 시험에 그대로 넘긴다.

- run `gv24ea65c`, 네임스페이스 `os-backbone-sandbox-gv24ea65c-ta` · `-tb`. 첫 설치 = A(전용 OU 쓰기), 둘째 설치 = B(읽기 전용), **같은 프로파일**(설치본마다 다른 것은 Odoo 그룹 · 회사 ID와 연결 주소뿐). U8 run은 건드리지 않았다(네임스페이스 10개 그대로). V1 run `gv17cfdd5`는 V2 전에 지우고 정리를 확인했다.
- 구성(테넌트마다): Samba AD(D-145 판) · PostgreSQL 16.16(TLS, `verify-full`) · midPoint 4.10.6 · Keycloak(우리 회사 신원 이미지, 디렉터리 연합) · Odoo 20 Community · 시험 실행 Pod. 저장소는 PVC. 요청 합 7.1 vCPU · 16.5 GiB(K2 상한 8.5 vCPU · 20 GiB 안). 이미지는 digest 고정, 노드 캐시만(내려받기 없음).
- 노드 캐시(K1): Odoo `sha256:e5237d11…3548`(20.0-20261203 amd64)를 9.8과 같은 방식으로 작업 노드 7대에 적재, 노드마다 digest 확인, 임시 네임스페이스 정리 확인, 레지스트리 자격 없음. 소유자 "둘 다 올려"(2026-12-08)의 Odoo 몫, 이번 한 번.
- 연결기 반입(K3): `lu.lns.connector.odoo.OdooConnector` **1.10.0-SNAPSHOT**(배포물 `1.10.0-20260929.154031-6`), 유지자 저장소 `gitlab.com/lns-public/idm-connector-odoo`의 Maven 패키지, 커밋 `d16270ec`(2026-09-29). Apache-2.0(`LICENSE` 보관). jar SHA-256 `fa5c9110…4991a`. 독립 OCI 보관소에 jar · `.sha256` · `.sha512` · `.pom` · `LICENSE`를 두고, midPoint 초기화 컨테이너가 체크섬을 확인한 뒤에만 연결기 폴더에 넣는다. 비교용 1.9.1(Odoo 10 ~ 19 CI)도 같이 보관했다.
- 증거: Backbone 저장소 `.runtime/os-govern-v2-20261209/evidence/` — `v2.jsonl`(사례 · 단계마다 한 줄, 비밀값 없음), `v2-report.json`(사례 집계), `d21-report.json`(D-21 회차표 · 요약). 시험 장치는 같은 폴더의 `v2.py`(띄우기 · 정리), `seed2.py`, `odoo_setup.py` · `guard*.py`(Odoo 쪽 설정, `odoo shell`만 사용), `roles2.py` · `reprofile.py`, `ocases*.py`, `revoke.py`, `d21*.py`, `x4.py`.

고정해 기록할 것(목표 문서 V2):

| 항목 | 값 |
|---|---|
| midPoint | 4.10.6(native 저장소, 전용 PostgreSQL) |
| 연결기 | 위 1.10.0 스냅숏 · 커밋 `d16270ec`. 태그가 아니다(편차 2) |
| 프로토콜 | **JSON-2**(`/json/2/<모델>/<메서드>`, API 키 bearer, 범위 `rpc`). XML-RPC는 쓰지 않았다 |
| Odoo | 20.0-20261203 Community, 모듈 `base` · `account`(데모 없음), 수정 없음. 회사 A법인(시험) · B법인(시험), 일반 계정과목표, 회사마다 전표 셋 |
| 연결기 계정 `svc-govern`의 Odoo 권한 | `base.group_user` · `base.group_erp_manager` · `base.group_multi_company`, 허용 회사 A · B, 그리고 설정만으로 만든 전용 그룹 둘: **회계 0건 읽기**(편차 1) · **API 키 목록 읽기**(C16). `base.group_system`(설정) **없이** 사용자 만들기 · 그룹 쓰기 · 회사 지정 · 끄기(`active = false`) 모두 됨 |
| 프로파일(설치본 공통) | `res.users` 한 종류: `login` ← 사람 이름(약), `name` ← 표시 이름(약), `active` ← 사람의 실제 상태(강), `group_ids` · `company_ids` 관용(tolerant), 기본 회사 = 설치본의 A법인(약, 만들 때 한 번), 계정은 사람이 있는 동안 남김(편차 7). 역할은 그룹만 준다: `alloc-corpA-acct-read` → `account.group_account_readonly`, `odoo-acct-invoice-corpA` → `account.group_account_invoice`, `odoo-user-corpA` → 계정만. 조직 근거: `org-fin` → 조회 역할 |

C3 · C4 · C6 — 같은 시험 사용자를 **API(본인 API 키, JSON-2)** 와 **화면 경로(본인 비밀번호로 웹 세션 → 화면이 보내는 `/web/dataset/call_kw`)** 둘 다로, 두 설치 모두에서:

| 사례 | 확인 | A | B |
|---|---|---|---|
| O-1 `fin01` A법인 전표 목록 · 단건 | 허용, 보이는 회사 = {A} | 통과 4/4 | 통과 4/4 |
| O-2 `fin01` B법인 전표 ID 직접 · 요청 문맥에 회사 B 넣기 | 둘 다 거절(AccessError) | 통과 4/4 | 통과 4/4 |
| O-3 `fin01` 회사 B 조건 검색 · 회사별 묶음 · A+B ID 내보내기 | 0행 · A만 · 거절 | 통과 6/6 | 통과 6/6 |
| O-4 `fin01` A법인 전표 게시 | 거절(조회 역할만) | 통과 2/2 | 통과 2/2 |
| O-5 `fin03` A법인 전표 만들기 · 게시 → 회계 담당 역할 회수 | 허용 → 만들기 거절, 조회는 남음(조직 근거) | 통과 | 통과 |
| O-6 `fin02` 근거 둘(조직 + 직접) | 조직 근거만 거두면 **허용 유지**, 직접까지 거두면 0.4초 뒤 거절, 계정은 남음 | 통과 | 통과 |
| O-7 `mover01` `org-fin` → `org-eng` | 이동 뒤 거절. 디렉터리 이동부터 Odoo 그룹 회수까지 52초(A) · 21초(B) | 통과(2차, 편차 5 · 6) | 통과 |
| O-8 `sales01` Odoo에서 앱 관리자가 직접 준 `base.group_partner_manager` | Odoo 대조 + 재계산 뒤에도 남고 거래처 만들기 허용(C5) | 통과 | 통과 |
| O-10 Odoo에서 직접 만든 연동 사용자 `int-payroll` | OS Govern에 **unmatched**(검토 대상)로 보이고 건드리지 않음, 본인 키로 직원 목록 읽기 허용 | 통과 | 통과 |
| X-4(접두사 없음, V1 편차 3) | 두 테넌트 모두 같은 로그인명 `fin01` · 같은 사번, 디렉터리 ID는 다름, 어느 원장에도 상대 테넌트 사람 없음. A의 `fin01` Odoo 키를 B의 Odoo에 내밀면 401(A에서는 200), A의 시험 Pod에서 B의 Odoo는 망에서 막힘 | 통과 | 통과 |

- 첫 판의 O-5 · O-8 화면 경로 실패(테넌트마다 2건)는 시험 장치가 `create`의 값 목록을 위치 인자로 넘기지 않은 탓이었다. 고친 뒤 다시 돌려 통과했다(증거에 둘 다 남김).
- 지원하지 않는 범위(프로파일에 표시): **다른 사람의 API 키 하나만 폐기**(Odoo는 설정 관리자만 남의 키를 지울 수 있어 연결기는 403 — 회수는 계정 끄기로 하고, 끄면 그 사람의 모든 키가 함께 거절된다), **역할 단위 회사 회수**(Odoo는 회사 없는 사용자를 거절하므로 회사는 설치본 기본값이고 역할은 그룹만 준다), **Odoo 메뉴 렌더링 자체**(화면 경로는 화면이 부르는 RPC까지 확인, 편차 4).

D-21 — 퇴사 반복 측정(5절). 테넌트마다 단독 20회 + 다섯 명 동시 묶음 2회 = 30회, 두 테넌트 동시. 퇴사 시각은 READY 뒤 0 ~ 10초 무작위(수집 주기 10초에 대한 위상 흩뜨리기).

| 측정(지연 = 종료점 − `T0`) | A n | A p50 | A p95 | A 최대 | B n | B p50 | B p95 | B 최대 | 목표 · 판정 |
|---|---|---|---|---|---|---|---|---|---|
| M-1 새 로그인(`T1`, Keycloak 회사 로그인) | 30 | 0.42초 | 0.96초 | 0.98초 | 30 | 0.56초 | 0.85초 | 0.94초 | 1분 · 통과 |
| M-2 기존 세션(`T2`, 토큰 갱신) | 30 | 0.44초 | 0.99초 | 1.00초 | 30 | 0.59초 | 0.87초 | 0.96초 | 1분 · 통과(편차 10) |
| M-3 Odoo 계정(`T3` = `active = false` 다시 읽기와 본인 키 거절 중 늦은 쪽) | 30 | 6.56초 | 11.35초 | 11.43초 | 30 | 5.29초 | 10.93초 | 11.50초 | 20분 p95 · 통과 |
| 따로: Odoo 웹 세션(이미 열린 세션의 다음 요청) | 30 | 6.57초 | 11.35초 | 11.44초 | 30 | 5.30초 | 10.94초 | 11.50초 | 집계 밖 · 모두 거절됨 |

- 실패 0 · 무효 0(60회 모두 유효). `Tw` = 디렉터리 쓰기, `T0` = 디렉터리 Pod에서 쓰기 직후 비활성 비트를 다시 읽은 시각(5.1). 시험 Pod는 1초마다 LDAPS로 같은 비트를 읽어 시계 차를 확인했다: 시험 Pod가 본 `T0` − 디렉터리의 `T0` = −0.03 ~ 0.97초(폴링 간격 포함, 2초 무효 기준 안). 시도 간격은 명세의 5초보다 촘촘한 1초, 측정 오차는 ±1초로 적는다.
- 경로: 디렉터리 끄기 → midPoint의 디렉터리 실시간 동기화(DirSync, 10초 주기)가 사람을 끔 → Odoo `active = false`. 읽기 전용 계정(B)도 DirSync가 된다(보안 표시 사용) — V1 편차 6의 DirSync 확인. Keycloak은 디렉터리 연합을 캐시 없이 읽어 새 로그인과 토큰 갱신을 디렉터리 확인에서 바로 거절한다.
- 3.4 ②(관리 층이 Keycloak 세션을 끊는 경우)는 돌리지 않았다. 대조군 ①이 이미 1초 안에 끊겨 1분 목표를 넘는 차이가 없어서다.

편차 · 관찰:

1. **연결기가 `res.users` 전 필드를 읽는다.** 전체 검색 때 `fields_get`의 모든 필드를 요청하고(바이너리만 뺄 수 있음), midPoint가 고른 속성으로 줄이지 않는다. `account` 모듈이 사람(파트너)에 붙인 저장 안 하는 계산 필드 둘(`days_sales_outstanding` · `supplier_invoice_count`)이 전표 읽기 권한을 요구해 첫 가져오기가 403으로 실패했다. **Odoo 설정만으로 해결:** 전용 그룹에 `account.move` · `account.move.line` 읽기 권한을 주되 도메인을 `id < 0`으로 해 **0건만** 보이게 했다(연결기 계정으로 전표 0건 확인). 상수 거짓 도메인(`0 = 1`)은 Odoo 20이 "권한 없음"으로 최적화해 효과가 없다. 프로파일은 이 그룹을 연결기 계정 요구 권한에 적는다. 유지자에게 낼 개선 후보: 고른 속성만 읽는 옵션.
2. **연결기가 태그가 아니라 스냅숏**이다. Odoo 20 + JSON-2 + midPoint 조합은 유지자 CI 밖이다(목표 문서 §4). 운영 채택(T2 스토어 패키지) 전에 태그 판을 다시 확인한다.
3. **Odoo는 네임스페이스 안 평문 HTTP**(연결기 `allowInsecureConnection`). 망 정책으로 같은 테넌트의 midPoint · 시험 Pod만 닿는다. 운영 프로파일은 TLS 앞단을 요구한다.
4. **화면 경로는 실제 브라우저가 아니라 화면이 쓰는 RPC**(웹 세션 로그인 + `/web/dataset/call_kw`)로 확인했다. 서버 쪽 권한 판정은 화면과 같다. 메뉴가 보이는지는 확인하지 않았다(Playwright 회차는 V4에서 화면 증거와 함께).
5. **디렉터리 이동은 실시간 동기화에 잡히지 않는다.** AD에서 구성원은 그룹의 `member`에 있고 사람의 `memberOf`는 계산된 역링크라, 사람 계정 DirSync가 이동을 보고하지 않는다(퇴사의 `userAccountControl`은 잡힌다). 그래서 사람 계정 가져오기를 60초마다 도는 **구성원 정리 회차**를 더했다(이동 반영 = 주기 + 처리, 실측 21 ~ 56초). 그룹 쪽 DirSync는 후보로 남긴다.
6. **한 대상의 실패가 같은 처리의 다른 대상 회수를 막았다 — 고침.** A의 배분 역할은 디렉터리 계정 구성(배분 그룹 연결)도 싣는다. O-7 1차에서 이 역할이 빠지자 midPoint가 **디렉터리 사람 계정을 지우려 했고**, 디렉터리가 거절했다(연결기 계정은 사람을 못 지움 — 3.1 설계대로). 그 오류로 같은 처리의 Odoo 회수가 실행되지 않았는데 조직 근거 제거는 이미 저장돼, Odoo에 옛 그룹이 남았다(관용 속성이라 대조로도 지워지지 않는다). 고침: 디렉터리 계정과 Odoo 계정 모두 "사람이 있는 동안 계정을 남긴다"(존재 대응 `$focusExists`) — 디렉터리 사람은 OS Govern이 지우지 않고, Odoo는 그룹만 거둔다. 이후 2차는 두 테넌트 모두 통과. **V4 부분 실패 시험이 볼 것:** 대상별 상태를 따로 두고, 실패한 처리 뒤에 다른 대상의 실제 접근을 다시 확인한다.
7. **회사는 역할이 아니라 설치본 기본값.** 역할이 회사를 주고 거두게 하면 마지막 역할 회수 때 Odoo가 "회사 없는 사용자"로 거절한다. B법인 추가 권한은 역할이 `company_ids`에 더하는 방식이 되며, 이번에는 시험하지 않았다.
8. **Odoo 20의 차이:** 그룹 필드 `group_ids`(예전 `groups_id`), 접근 권한 · 레코드 규칙이 `ir.access` 하나로 합쳐짐, API 키는 범위 `rpc`가 있어야 하고(범위 없는 키는 어떤 호출과도 맞지 않음) 일반 사용자 키는 최대 1일. 프로파일 직렬화는 Odoo 판을 따라야 한다.
9. **C16 자격 판별:** 기본 권한으로는 남의 API 키 목록을 설정 관리자만 읽는다. 전용 읽기 그룹(설정)으로 연결기가 키 37개의 이름 · 사용자 · 범위 · 만료를 읽었고 키 원문은 필드로 나오지 않는다. 개별 폐기는 미지원(위).
10. **Keycloak 기존 세션:** 회사 영역의 브라우저 흐름에 쿠키 단계가 없어 `prompt=none`은 로그인 직후에도 `login_required`다(조용한 재인증을 제공하지 않음). 그래서 M-2는 토큰 갱신으로 쟀다. **이미 발급된 access token은 최대 300초 유효**하다 — 토큰을 자체 검증하는 앱은 그동안 통과시킬 수 있으므로, 1분 목표를 앱까지 지키려면 짧은 수명이나 토큰 확인이 필요하다(V4 게시판 경로에서 확인).
11. 시험 인증서는 RSA로 했다. EC 인증서는 Keycloak("Only named ECParameters supported")과 midPoint JDBC 신뢰에서 실패했다. 환경 쪽 사항.
12. 우리 Keycloak 회사 이미지가 캐시된 작업 노드 둘에 Keycloak Pod를 고정했다(내려받기 없이).
13. **하지 않은 것:** 재시작 복구(PVC는 있으나 재시작 시험 없음), V1 편차 2(보조 키를 후보로만) 반영, 그룹 쪽 DirSync, B법인 추가 권한 역할, `int-payroll` 책임자 이탈 시 정지 후보(N-3, V4).

환경: run을 남긴다 — V4가 V2 · V3 설치를 다시 쓰기 때문이다(목표 문서 6절). 주기 작업(디렉터리 실시간 동기화 · 구성원 정리)은 멈춰 두었고 V3 · V4 때 다시 켠다. 시험 사용자의 Odoo API 키는 23시간 뒤 만료되므로 다시 쓸 때 `creds.py`로 새로 만든다. 정리는 `v2.py cleanup`(두 네임스페이스만 이름으로 지우고 사라짐 확인). V3의 부하 큰 단계(GitLab 둘)는 U8 리허설과 겹치지 않게 한다(K2).

### 9.11 V3 결과 (2026-12-09, GitLab CE 19.6.2)

**판정: 통과 — V4로 간다.** 아래 편차 · 관찰은 판정을 뒤집지 않는다. 다만 연결기 1.0은 운영에 쓸 판이 아니다(편차 1 ~ 5): 운영 채택(스토어 패키지) 전에 연결기 판을 다시 정해야 하고, 퇴사 회수에는 개인 토큰 폐기 경로가 따로 있어야 한다(G-6).

- run `gv24ea65c`(V2와 같은 두 테넌트)에 GitLab을 더했다. 첫 설치 = A, 둘째 설치 = B, **같은 프로파일**(설치본마다 다른 것은 GitLab 주소 · 연결 계정 토큰뿐, 그룹 · 프로젝트는 이름으로 찾는다). U8 run은 건드리지 않았다.
- 구성(테넌트마다 더함): GitLab CE 19.6.2(스토어 패키지의 소스 빌드 이미지 `opensphere-backbone-gitlab:26.1204.2052.5`, 수정 없음, 읽기 전용 루트 · uid 1000 · TLS 8443) · 전용 Valkey(우리 공급 이미지 `26.1129.0544.2`, TLS + 전권 사용자 하나, 데이터는 emptyDir — 캐시) · 테넌트 PostgreSQL에 `gitlab` 역할 · DB(슈퍼유저가 `amcheck` · `btree_gist` · `pg_trgm` 생성, `max_locks_per_transaction = 512`) · Keycloak 회사 영역 클라이언트 `gitlab`(인가 코드 + PKCE, 뒤 채널은 내부 주소). **새 PVC는 `gitlab-data` 5 GiB 하나씩.** 요청 합(V2 포함) 약 9.4 vCPU · 25 GiB(K2 V3 상한 14 vCPU · 35 GiB 안). 두 이미지 모두 작업 노드 캐시에 이미 있었다(내려받기 · 새 적재 없음).
- 기동: 빈 DB에서 스키마 적재 후 준비까지 133초(A).
- 연결기 반입(K3): Evolveum `connector-gitlab-rest` **1.0**(Evolveum 배포 저장소의 유일한 출시 판, 2018, GitHub 태그 `v1.0` · 커밋 `42aa0dd0`, Apache-2.0). jar SHA-256 `a6ddb736…8058f7`, 배포 저장소의 SHA-1과 일치. 독립 OCI 보관소에 jar · `.sha1` · `.md5` · `.pom` · `LICENSE` · `.sha256`. midPoint 연결기 폴더에 넣기 전에 체크섬을 확인했다. 2.x(Evolveum 본선 · 다른 유지자의 GitLab 19 대응 판)는 소스로만 있고 빌드가 필요해 이번 반입 범위(K3 "배포물 반입") 밖이다.
- 증거: Backbone 저장소 `.runtime/os-govern-v2-20261209/evidence/` — `v2.jsonl`의 `V3-*` · `M-4` · `M-5` 줄, `v3-report.json`(G 사례 판정), `m4-report.json`(M-4 회차표 · 요약). 시험 장치: `v3.py`(GitLab · Valkey · 중계 띄우기 · `remove-gitlab`), `gl_seed.*` · `gl_creds.*` · `gl_reduced.*`(GitLab 쪽 시험 데이터, `gitlab-rails runner`만 사용), `gitlab_resource.py` · `gitlab-schema-handling.xml` · `gl_schema_fix.py` · `roles3.py`, `gl_lib.py` · `glprobe.py` · `gcases.py`, `d21g*.py`, `c16*.py`.

고정해 기록할 것(목표 문서 V3):

| 항목 | 값 |
|---|---|
| midPoint | 4.10.6(V2와 같은 설치) |
| 연결기 | Evolveum GitLab REST **1.0**(2018, 태그 `v1.0`). GitLab API v4, 계정 · 그룹 · 프로젝트 세 객체, 구성원은 그룹 · 프로젝트의 `*_members` 속성(사용자 ID) |
| GitLab | CE 19.6.2(스토어 패키지 이미지), 회사 로그인(OIDC, `uid_field sub`, 같은 메일이면 기존 계정에 자동 연결), 가입 끔, SSH · 러너 · 객체 저장소 없음 |
| 연결 계정 `svc-govern` | GitLab 관리자, 개인 토큰 범위 `api` · `read_api`(30일). 축소 자격(G-10)은 일반 사용자 + `read_api` |
| 프로파일(설치본 공통) | 계정: 사용자 이름 ← 사람 이름(약), 표시 이름 ← 표시 이름(약), 메일 ← 디렉터리 `mail`(약, 회사 로그인 연결 열쇠), 상태 ← 사람의 실제 상태(강, `block` · `unblock`), 처음 비밀번호는 무작위 생성(사람은 회사 로그인만 씀), 계정은 사람이 있는 동안 남김. 연결(association) 넷: 프로젝트 Reporter · Developer · Maintainer, 그룹 Reporter — 모두 관용(tolerant), 대상은 이름으로 찾음. 역할: `alloc-projA-dev`(alpha Reporter), `gitlab-alpha-dev`, `gitlab-alpha-maintainer`, `gitlab-gamma-dev`, `gitlab-eng-read`(eng 그룹 Reporter = 하위 상속), `gitlab-user`(계정만) |

T2 — 빌드를 그대로 두고 설정으로만 더했는가:

| 확인 | 결과 |
|---|---|
| midPoint 빌드 | V2와 같은 이미지 digest(`sha256:d69f62a5…`). 바꾼 것은 연결기 jar 하나(연결기 폴더, 체크섬 확인)와 저장소 안 설정 객체(자원 · 역할)뿐 |
| GitLab 빌드 | 스토어 패키지 이미지 그대로. 시험 데이터는 GitLab 자체 도구(`gitlab-rails runner`)와 API로만 넣었다 |
| 디렉터리 프로파일 | 메일 들여오기 한 줄을 더했다(`mail` → 사람의 메일, 회사 로그인 연결 열쇠) — 프로파일 변경이지 빌드 변경이 아니다 |
| 둘째 설치(B) | 같은 `gitlab-schema-handling.xml` · `roles3.py` · 저장 스키마 보정을 그대로 썼다. 설치본마다 다른 값은 GitLab 주소와 연결 계정 토큰뿐(프로젝트 · 그룹은 이름으로 찾음). G-1 ~ G-5 결과가 A와 칸마다 같다 |
| 서명된 연동 프로파일 | **하지 않음.** 프로파일은 run 폴더의 파일이다. 서명 · 스토어 패키지(T2의 운영 채택 형태)는 연결기 판을 정한 뒤로 넘긴다(편차 2) |

C3 · C4 · C6 — 같은 시험 사용자를 **API(본인 개인 토큰)**, **git HTTPS(읽기 = upload-pack, 쓰기 = receive-pack 광고)**, **화면 경로(회사 로그인 → GitLab 세션으로 프로젝트 화면, 쓰기는 화면 세션 + CSRF로 새 가지에 커밋)** 로, 두 설치 모두에서. 회수 · 복원은 midPoint 배정 제거 · 추가로:

| 사례 | 확인 | A | B |
|---|---|---|---|
| G-1 `dev01` alpha(배분 그룹 `alloc-projA-dev` → Reporter) | API · git 읽기 · 화면 200, 권한 20 → 배정 회수 뒤 셋 다 404, 복원 뒤 200 | 통과 | 통과 |
| G-2 `dev01` beta | API · git · 화면 모두 404(존재도 안 보임) | 통과 | 통과 |
| G-3 `dev01` alpha 쓰기 | git 쓰기 광고 403, 화면 커밋 403 | 통과 | 통과 |
| G-4 `dev02` alpha 직접 Developer | 쓰기 광고 200 · 화면 커밋 201 → 회수 뒤 읽기 · 쓰기 · 화면 모두 404, 복원 뒤 201 | 통과 | 통과 |
| G-5 `dev03` gamma 직접 Developer + `eng` 그룹 Reporter | 직접 회수 뒤 **읽기 200 · 권한 20(상속) · 쓰기 403**. 유효 접근 표(`members/all`)에 dev03 Reporter 20, 직접 구성원 표(`members`)에서는 빠짐 — 회수가 "없음"이 아니라 "상속으로 남은 읽기"로 보인다 | 통과 | 통과 |

- midPoint 배정 제거 요청이 끝나기까지 2.9 ~ 3.8초(동기 반영), 요청 시작부터 모든 경로를 다시 본 때까지 4.9 ~ 5.4초.
- 연결기는 직접 구성원(`/members`)만 읽는다. 상속은 midPoint가 계산하지 않으므로, 유효 접근은 제품 API(`/members/all`)로 따로 읽어 보여 줘야 한다(C8 마지막 문장).

D-21 — M-4(GitLab 퇴사). 테넌트마다 단독 20회 + 다섯 명 동시 묶음 2회 = 30회, 두 테넌트 동시. 측정 방법은 9.10과 같다(T0 = 디렉터리 Pod의 비활성 비트 다시 읽기, 시험 Pod 1초 폴링, READY 뒤 0 ~ 10초 무작위).

| 측정(지연 = 종료점 − `T0`) | A n | A p50 | A p95 | A 최대 | B n | B p50 | B p95 | B 최대 | 목표 · 판정 |
|---|---|---|---|---|---|---|---|---|---|
| M-1 Keycloak 새 로그인 | 30 | 0.40초 | 0.90초 | 0.92초 | 30 | 0.47초 | 0.90초 | 0.95초 | 1분 · 통과 |
| M-2 Keycloak 토큰 갱신 | 30 | 0.42초 | 0.91초 | 0.94초 | 30 | 0.48초 | 0.91초 | 0.97초 | 1분 · 통과 |
| GitLab 회사 로그인 새로 하기 | 30 | 0.52초 | 0.96초 | 0.96초 | 30 | 0.55초 | 1.42초 | 1.44초 | (M-1과 같은 차단) |
| M-4 GitLab 계정 막힘(`T3`, 연결 계정이 본 `state ≠ active`) | 30 | 75.6초 | 139.4초 | 141.7초 | 30 | 68.2초 | 147.5초 | 161.1초 | 20분 p95 · 통과 |
| 따로: 본인 개인 토큰 거절 | 30 | 75.6초 | 139.5초 | 141.8초 | 30 | 68.3초 | 147.5초 | 161.2초 | 막힘과 같은 때(차이 0.04 ~ 0.05초) |
| 따로: 이미 열린 GitLab 웹 세션 | 30 | 76.5초 | 140.4초 | 142.7초 | 30 | 69.2초 | 148.4초 | 162.1초 | 모두 거절됨 |
| 따로: SSH 키 | — | — | — | — | — | — | — | — | **확인하지 못한 경로**: 이미지에 SSH가 없다. 막힌 뒤에도 키는 남아 있었다(30/30, 아래 G-6) |

- 실패 0 · 무효 0(60회 모두 유효). 시계 차 0.01 ~ 0.95초(2초 기준 안).
- GitLab 막힘은 Odoo(9.10, p95 약 11초)보다 느리다. 디렉터리 실시간 동기화가 사람을 끈 뒤 GitLab 반영까지 기다리는 시간이 대부분이다. 원인 후보: 60초마다 도는 구성원 정리 회차가 GitLab 연결(구성원 검색이 프로젝트 · 그룹 전체를 읽음)까지 다시 계산해 한 회차가 약 51초 걸리고, 그동안 같은 사람의 실시간 처리가 밀린다. 확인은 하지 않았다(목표 안이라).

G-6 · C16 — 퇴사 자격 회수:

| 확인 | A | B |
|---|---|---|
| M-4 직후(막힘만) | 퇴사 30명 모두 `blocked`, 그러나 **개인 토큰 30개는 `active`(폐기 안 됨) · SSH 키 30개 남음** | 같음 |
| 회수(연결 계정이 관리 API로 토큰 폐기 · 키 삭제) | 토큰 30 · 키 30 모두 204, 15.0초. 뒤에 활성 토큰 0 · 키 0, 그 토큰으로 요청하면 401 | 같음(14.1초) |
| 복직하면(M-5의 `lead01` 되돌리기) | **폐기하지 않은 예전 개인 토큰이 다시 통한다(403 → 200)** | 같음 |

- 연결기 1.0은 개인 토큰을 읽지도 폐기하지도 못한다. 막기만으로는 복직 · 잘못된 퇴사 되돌리기 때 예전 토큰이 되살아난다. 그래서 퇴사 회수는 "계정 막기(연결기) + 토큰 폐기 · 키 삭제(관리 API — 독립 연결기 후보)" 둘이어야 한다. 이번에는 시험 장치(`g6_revoke.py`)가 관리 API로 했다.

M-5 · G-7 — `lead01`(alpha의 프로젝트 접근 토큰을 만든 사람) 퇴사:

| 확인 | A | B |
|---|---|---|
| lead01 막힘까지 | 113.9초 | 96.4초 |
| lead01 본인 토큰 | 200 → 403 | 같음 |
| 프로젝트 봇 · 그 토큰 | 퇴사 뒤에도 `active`, 토큰 `active`, API · git 읽기 200 — **만든 사람의 퇴사만으로 폐기되지 않음** | 같음 |
| C16 분류 | "② 등록 외부(프로젝트 봇)" → **"책임자 공석: 승계 또는 정지 검토(봇 · 토큰 일괄 폐기 안 함)"** | 같음 |
| 막힌 lead01의 alpha Maintainer 구성원 | 그대로 남음(40). 막힌 사용자는 쓰지 못하지만 구성원 표에는 보인다 | 같음 |
| 되돌림(V4용) | 디렉터리 켜기 + Keycloak 켜기(편차 9) 뒤 로그인 · 토큰 200 | 같음 |

C16 · G-8 · G-10 — 사람 아닌 계정과 자격 분류(연결 계정으로 읽고 midPoint의 사람 상태 · 시험 데이터의 등록부와 맞춤):

| 계정 | midPoint 상황 | 분류 |
|---|---|---|
| 사람 계정 34(dev01 ~ 03, lead01, 퇴사 30) | linked | 사람 계정, 퇴사자는 "자격 회수 확인 대상" |
| `project_1_bot_…`(alpha 봇) | unmatched | ② 등록 외부(책임자 lead01) |
| `svc-govern` | unmatched | ② 등록(OS Govern 연결 계정) |
| `old-bot` | unmatched | **③ 미확인 — 정지 후보 검토**(G-8) |
| `build` | unmatched | 모호 — 검토 |
| `root` | unmatched | 설치 관리 계정 — 책임자 지정 필요 |

- G-10 축소 자격(B, 일반 사용자 + `read_api`): 남의 메일 · 개인 토큰은 **"미관측"**(401)으로 표시됐다(없음으로 나오지 않음). 그러나 **막힌 계정 30개는 목록에 아예 나오지 않았고**(일반 사용자에게 GitLab이 숨김), 봇 여부도 보이지 않아 봇이 "③ 미확인"으로 잘못 분류됐다. 행 단위 "미관측"만으로는 부족하다 — 연결 자격이 관리자가 아니면 **목록 전체를 "부분 관측"** 으로 표시해야 한다(프로파일의 자격 점검 항목으로).
- G-9(에이전트)는 V4.

편차 · 관찰:

1. **연결기 1.0의 스키마 형식 오류 여섯.** 프로젝트 `namespace.id` · `owner.id`, 사용자 `color_scheme_id` · `theme_id`(정수), `two_factor_enabled` · `can_create_project`(참거짓)를 문자열로 선언하고 실제 값은 정수 · 참거짓으로 넘겨, midPoint가 해당 객체를 모두 거절했다. **연결기는 그대로 두고** 자원에 저장된 스키마의 형식만 고쳤다(`gl_schema_fix.py`). midPoint가 스키마를 다시 읽으면 되돌아가므로 다시 실행해야 한다.
2. **연결기 1.0이 활성 상태(`__ENABLE__`)를 스키마에 선언하지 않는다.** 막기 · 풀기 코드는 있으나 midPoint가 능력을 몰라 **퇴사 때 GitLab 계정이 막히지 않았다 — 오류 없이.** M-4 첫 시도에서 발견해 멈추고, 자원에 능력(`activation/status`)을 지정한 뒤 처음부터 다시 쟀다(위 표는 다시 잰 값). 조용한 실패라 V4 부분 실패 시험의 대상 목록에 넣는다.
3. **연결기 1.0은 목록을 쪽 나눔 없이 읽어 GitLab 기본값 20개만 받는다**(사람 아닌 계정 넷이 처음에 안 보였다). 중계에서 `per_page=100`을 붙여 시험했다. **100개를 넘는 목록은 미관측**이 된다 — 운영 연결기의 필수 조건.
4. **연결기 1.0은 평문 HTTP만 쓴다.** midPoint Pod 안 루프백 중계(127.0.0.1:8081)가 받아 GitLab에 TLS(V3 시험 CA 검증)로 보낸다. 평문은 Pod 밖으로 나가지 않는다.
5. 연결기 1.0이 하지 못하는 것: 개인 토큰 읽기 · 폐기, SSH 키 삭제(읽기는 됨), 봇 여부 읽기, 유효(상속) 접근 읽기. 프로파일에 "미지원 → 관리 API(독립 연결기 후보)"로 적는다. 2.x 판(소스만 있음)은 빌드 반입 승인이 따로 필요하다.
6. **GitLab 19는 PostgreSQL 17 이상을 요구한다고 경고했다**(V2 테넌트의 16.16 사용). 경고만 하고 기동 · 마이그레이션 · 시험 모두 정상이었다. 운영 패키지는 17 경로(StackGres)를 쓴다.
7. **회사 로그인은 배정 없는 사람에게도 GitLab 계정을 만든다**(`allow_single_sign_on`, `gov01` 로그인 → 계정 생성 → 프로젝트는 404). midPoint는 이름이 같아 사람에 연결(linked)했고 근거 배정이 없어도 계정을 남긴다. "근거 없는 연결 계정"을 검토 대상으로 표시하거나, 운영 프로파일에서 자동 생성을 막아야 한다(결정 필요).
8. 회사 로그인 연결은 같은 메일로 기존 계정에 붙는 방식이다(`auto_link_user`). 그래서 디렉터리 프로파일에 메일 들여오기를 더했다. GitLab 계정의 외부 ID(`sub`)는 첫 로그인 때 생긴다.
9. **디렉터리에서 다시 켠 사람이 Keycloak에서 계속 꺼져 있었다.** V2 D-21의 퇴사자 30명과 M-4 첫 시도의 1명 모두, 디렉터리를 켜도 Keycloak 로컬 표시가 꺼짐으로 남아 로그인이 거절됐다. 관리 API로 사용자 갱신을 시도하면(응답은 400) 켜지고 로그인이 돌아왔다. 원인은 확인하지 않았다(AD 연합 + 쓰기 모드 + 가져오기 조합의 후보). **복직 · 잘못된 퇴사 되돌리기 경로의 결함 후보** — V4 또는 신원 패키지 쪽 후속.
10. **Odoo 연결기가 꺼진(`active = false`) 사용자를 검색하지 못한다**(V2 프로파일). 퇴사 뒤 midPoint의 Odoo 계정 그림자가 죽고, 복직 때 midPoint가 새로 만들려다 "같은 로그인" 충돌이 난다. 이번에는 Odoo에서 다시 켜고 가져오기로 연결을 되살렸다(퇴사 1명은 A에서 연결이 남지 않음). 같은 처리의 GitLab 반영은 이 오류와 상관없이 됐다(9.10 편차 6과 달리 막지 않음). V2 프로파일 보완 후보: 꺼진 사용자 포함 검색.
11. 시험 데이터 · 자격(연결 계정, 사람 34명의 개인 토큰 · SSH 공개 키, 봇)은 GitLab 자체 도구(`gitlab-rails runner`)로 만들었다. 토큰은 쿠버네티스 비밀에만 두고 출력하지 않았다. SSH 개인 키는 만들자마자 버렸다.
12. **하지 않은 것:** 서명된 프로파일(T2 운영 형태), 연결기 2.x, SSH 경로 실측, 재시작 복구, 3.4 ②(관리 층이 세션을 끊는 경우 — Keycloak이 1초 안에 끊음), 실제 git 클라이언트 push(쓰기는 화면 세션 커밋과 receive-pack 광고로 확인).

환경: A의 GitLab · Valkey · `gitlab-data`(5 GiB)는 V4(에이전트 G-9 · 부분 실패)가 다시 쓰므로 남긴다. **B의 GitLab(둘째 설치)은 T2 확인 뒤 지웠다** — Pod · Valkey · PVC(PV까지 사라짐 확인) · 서비스 · 비밀 · `gitlab` DB · Keycloak 클라이언트, midPoint 쪽 B의 GitLab 자원 · 역할 6 · 배정 34 · 그림자 43(저장소에서만). 주기 작업(디렉터리 실시간 동기화 · 구성원 정리)은 다시 멈춰 두었다. 시험 사용자 개인 토큰은 7일, 연결 계정 토큰은 30일 뒤 만료. 퇴사 30명은 디렉터리에서 꺼진 채다(다시 쓰려면 디렉터리 · Keycloak 켜기, 편차 9). A의 `gov01`에 회사 로그인으로 생긴 GitLab 계정이 남아 있다(편차 7). 부하 큰 단계는 13:15 ~ 14:55 KST에 끝났다(U8 23:20 ~ 23:50 창과 겹치지 않음).

### 9.12 V4 결과 (2026-12-09, 관리 층 정확성 · T3)

**판정: 부분 통과.** 아홉 기준 중 일곱(정본 · 부분 실패 · 늦은 부여와 재처리 · 수집 누락 · 승인 규칙 · 설명 · 에이전트 T3)은 통과했다. **현장 변경은 미달**이고, **근거 · 이동은 조건부 통과**다. 조직 근거를 midPoint 조직 유도(inducement)로 걸면 회수가 남는다. 실행기가 구성원마다 펼쳐 걸면 통과한다. 이동 뒤 재검토 표시는 OS Govern에 없다. 바탕 결정(목표 문서 6절)은 V6 증거와 함께 한다. 그때 이 미달 둘을 "midPoint 설정 · 연결기로 고칠 것"과 "바탕이 못 하는 것"으로 나눠 적는다(아래 편차 1 · 2 · 3).

- 같은 run `gv24ea65c`의 테넌트 A만 썼다(V2 Odoo · V3 GitLab 설치를 그대로 씀). B는 쓰지 않았다. U8 run은 건드리지 않았다.
- **판정 층(OS Govern 최소판):** 운영과 같은 이미지 digest로 `os-govern` · OpenFGA · 게시판(notice-board)을 시험 namespace에 띄웠다.
  - 이미지는 작업 노드 캐시에 이미 있던 것을 썼다. 새 이미지 · 새 PVC는 없다(DB는 V2 테넌트 PostgreSQL에 DB 셋을 더함).
  - 테넌트 Core는 시험 대역(배정된 어셈블리 하나와 게시판 권한 목록만 답함)이다.
  - 쓰기는 실제 MFA로 했다. 회사 영역 OTP(LoA 2), 쓰기마다 5분 안의 새 인증이 필요하다.
- **관리 층으로 잇는 실행기:** 원장의 배정을 midPoint 배정으로 옮기는 부분은 **시험 장치 대역**(`v4exec.py`)이다(편차 4).
  - 배정마다 세대(대기 0 · 유효 1 · 종료 2)를 매기고, 표시 `ledger:<배정 ID>`가 붙은 midPoint 배정을 더하거나 지운다.
  - 단계마다 상태(접수 · 실행 · 부분 · 실패 · 버림 · 확인)를 남긴다.
  - 확인은 세 곳을 따로 본다. 게시판은 OS Govern 판정 + 본인 호출, Odoo는 연결 계정 직접 읽기 + 본인 키, GitLab은 관리 API + 본인 토큰이다. 셋이 모두 맞을 때만 "완료"다.
- 역할: `V4 업무 묶음`(보통 위험)은 게시판 읽기 · 쓰기 + Odoo A법인 회계 조회(V2 배분 그룹) + GitLab alpha Developer다. `V4 높은 위험`은 게시판 삭제 · 관리 + GitLab alpha Maintainer다.
- 증거: Backbone 저장소 `.runtime/os-govern-v2-20261209/evidence/`.
  - `v2.jsonl`의 `V4-*` 줄, `v4-exec.jsonl`(실행기 단계 45줄), `v4-exec-generations.json`, `v4-explain-fin03.json`(C13), `agents-ta.json`(T3 위임 기록 대역).
  - 시험 장치: `v4.py`(띄우기 · 내리기), `v4db.py`, `v4dir.py`, `core_mock.py`, `v4_lib.py` · `v4probe.py`, `v4exec.py`, `v4cases.py`, `v4_case_*.py`, `v4snap.py`, `v4explain.py`, `agent_seed.rb` · `agent_t3.py`.

| 기준 | 사례 | 결과 | 판정 |
|---|---|---|---|
| 정본 | V4-A: gov01(MFA)이 fin02에게 `V4 업무 묶음` 배정 → 실행 → 회수 | 배정 201(바로 유효), 실행 4.9초 뒤 세 곳 허용: 게시판 쓰기 201 · Odoo 본인 키로 A법인 5행 · GitLab Developer 30(쓰기 광고 200). 회수 200 → 실행 6.8초, 8.0초 안에 셋 다 거절(게시판 403 · Odoo 403 · GitLab 404). 실행기 기록은 grant · revoke가 같은 배정 ID 하나 | 통과 |
| 근거 둘 | V4-B: fin03 = 직접 배정 + 조직(org-fin) 배정 | 조직 회수 뒤에도 셋 다 허용(8.9초 뒤 확인), 직접 회수 뒤 셋 다 거절(5.6초) | 통과 |
| 근거(조직 쪽) | V4-B 부수 관찰 → V4-B2 | **조직 유도 방식에서는 조직 근거만 가진 fin01의 GitLab alpha Developer가 조직 회수 뒤에도 남았다**(편차 1). 실행기가 그룹 배정을 구성원별 표시 배정으로 펼친 V4-B2에서는 부여 2명 → fin03 이동 뒤 fin03만 회수 → 배정 회수 뒤 0명 | 펼침 방식만 통과 |
| 이동 | V4-C: mover01을 디렉터리에서 org-fin → org-eng(직접 배정 `독자` 하나 남김) | midPoint 들여오기 4.6초 뒤 Odoo · GitLab 회수 확인. 게시판 쓰기는 5.6초 시점에 아직 허용 → 디렉터리 캐시(20초) 뒤 거절, 읽기는 직접 배정으로 허용(근거 ID 하나). **남은 직접 배정의 재검토 표시는 OS Govern에 없다** — 시험 장치가 "조직이 바뀐 사람의 유효 직접 배정"을 조회해 1건을 찾았다 | 조건부(재검토 표시 미구현) |
| 부분 실패 | V4-D: GitLab 쪽 중계가 쓰기를 전달한 뒤 응답을 끊음(1회), Odoo는 정상 | 실행기 상태 **부분**(midPoint 250: 재시도가 이미 지워진 구성원에 404). "완료"로 표시하지 않았다. 대상별 확인은 게시판 · Odoo · GitLab 각각 "거절 확인". midPoint 재시작(102초) 뒤 다시 보아도 세 곳 거절, 실행기 재동기화는 "이미 원하는 상태" | 통과(편차 2) |
| 늦은 부여 · 재처리 | V4-E: 같은 배정의 세대 1 부여가 회수(세대 2) 뒤 도착 · 재시작 뒤 대기열 재처리 | 세대 1은 "버림(1 < 2)", 세대 2 재처리는 변경 없음. midPoint 개별 대조 뒤에도 세 곳 거절 | 통과 |
| 수집 누락 | V4-F: 중계가 사용자 목록의 쪽 하나를 빼고(GitLab 기본 20개) 대조 1회 + 같은 회차에 leave01 디렉터리 퇴사 | 대조 전후 GitLab 차이는 **leave01 `active → blocked` 하나뿐**. 다른 사용자 · 프로젝트 구성원(현장에서 직접 준 build의 beta Developer 포함) 그대로, 죽은 그림자 0. midPoint 4.10은 목록에 안 보인 그림자를 UID로 다시 읽은 뒤 판단했다 | 통과 |
| 현장 변경 | V4-G: GitLab 관리자가 dev02의 alpha Developer를 Reporter로 낮춤 | 미리보기(시뮬레이션) 대조는 아무것도 바꾸지 않고 "투영 권한 변경 1"을 남겼다(보고). **일반 대조는 되살리려 시도했다** — 실패 이유는 연결기의 409 충돌(21회)이다. 즉 정책이 아니라 연결기 오류로 안 되살아났다. **새 승인 뒤 다시 주기도 같은 409로 실패**(dev02는 20에 머묾) | **미달**(편차 3) |
| 승인 규칙 | V4-H: gov01이 자기에게 `V4 높은 위험`(기한 2일) | 배정은 대기(효력 없음), 본인 승인 409 `self_approval`, 실행기 동작 없음 · GitLab 변화 없음 · 게시판 삭제 거절. 기한 없는 높은 위험은 400 `expiry_required`(기록 없음). gov02 승인 뒤 유효 → 실행 5.0초 안에 GitLab Maintainer 40 · 게시판 삭제 허용 → 회수 뒤 둘 다 거절 | 통과 |
| 설명(C13) | fin03이 15:27:10에 `V4 업무 묶음`을 가진 이유 | 원장(배정 · 시각) + 실행기 기록 + 시험 장치 관측으로 한 건: "유효 근거 = 직접 배정 1(V4-B 직접 근거, 15:26:06 ~ 15:27:13), 조직 근거는 15:27:01에 끝남, 제품 반영 15:26:09(부분 — AD 배분 그룹에 이미 구성원), 15:27:18 관측에서 세 곳 허용". 빈칸 둘을 빈칸으로 적었다: 당시 디렉터리 소속(수집 digest 없음, 7.6), 관측 시점 사이의 실제 권한 | 통과(빈칸 표시) |
| 에이전트(T3) | 시험 에이전트 `agt-ta-0001`: 소유자 lead01, 위임 = alpha 이슈 쓰기 | 제품 계정은 프로젝트 봇(GitLab CE에는 인스턴스 서비스 계정이 없다) + 범위 묶인 프로젝트 토큰. Keycloak 기계 클라이언트, midPoint 서비스 객체 ↔ 봇 그림자 연결. 위임 유효: alpha 이슈 201, beta(범위 밖) 404, 기계 클라이언트 토큰 200. 위임 종료(토큰 폐기 204, 클라이언트 끔) 3.67초 뒤 같은 토큰 · 프로젝트 · 행위 401, 기계 클라이언트 401. 두 결과를 위임 ID와 봇 계정에 묶어 기록. OpenClaw 없이 | 통과(편차 6 · 7) |

편차 · 관찰:

1. **조직 유도(inducement) 회수가 남는다.** midPoint 조직에 역할을 유도로 걸고 지운 뒤 구성원을 다시 계산하면, 관용(tolerant) 연결로 준 GitLab 구성원은 지워지지 않는다. 배정 삭제와 달리 "지울 값"이 계산되지 않기 때문이다. 조직 근거는 **실행기가 구성원마다 표시 배정으로 펼치는** 쪽이 맞다. 또 하나의 방법은 연결을 관용 아님으로 바꾸는 것인데, 이것은 현장 권한 보존(V4-F)과 맞바꿈이 된다. 조직 유도 방식에서는 들여오기 때 조직 이탈(배정 삭제)은 회수됐다(V4-C). 남은 fin01 구성원은 관리 API로 지우고 기록했다.
2. **midPoint 그림자에 "응답 유실 → 미확정" 상태가 남지 않았다.** 연결기의 재시도가 404를 받아 "부분"으로 끝났고, 대기 작업(pendingOperation)도 없다. 그래서 대상별 미확정 · 확인 상태는 **실행기(관리 층 앞단)가 제품을 직접 읽어 만든 것**이다. 이 확인 단계 없이 midPoint 결과만 보면 "부분"은 원인을 구별하지 못한다.
3. **현장 변경 기준은 midPoint 기본 동작과 다르다.** midPoint는 배정된 값을 강제하는 쪽이다. 이번에 안 되살아난 것은 연결기 1.0이 기존 구성원의 수준을 바꾸지 못해서(추가 = POST → 409)다. 필요한 것은 둘이다.
   - (가) 회차를 **미리보기로 돌려 차이를 보고만 하고**, 되살릴지는 승인으로 정하는 운영 방식(시뮬레이션 결과에 차이 1건이 남는 것은 확인).
   - (나) 기존 구성원의 수준을 고치는 연결기(PUT). 9.11 편차 5의 "독립 연결기 후보"에 더한다.

   새 승인 뒤 다시 주기는 (나) 없이 안 된다.
4. **실행기 · 테넌트 Core는 시험 장치 대역이다.**
   - OS Govern 최소판에는 원장 → 관리 층 실행부가 없다(목표 문서 8.3의 "최소 구현"). 대역은 원장 DB를 읽기만 한다.
   - 7.2의 "역할 판에 제품 키를 묶음"도 구현돼 있지 않아, 역할 이름 → midPoint 역할 묶음 표를 시험 장치에 두었다.
5. **시험 환경 맞춤(운영 무관):**
   - 디렉터리 배치를 OS Govern 기대 배치(`OU=Delegated,OU=OpenSphere` 아래 사람 영역 · 배분 영역)로 옮겼다. GUID는 유지, 48명 연결 유지.
   - Keycloak 회사 영역의 발급자 주소에서 포트를 빼려고 영역 frontendUrl과 서비스 443 포트를 더했다. GitLab 발급자도 맞추고 다시 띄웠다(94초).
   - 시험용 OTP는 시험 장치가 등록 · 계산했다. 같은 30초 칸을 다시 써 무차별 대입 잠금에 한 번 걸렸고, 관리 API로 풀었다.
6. 시험 장치의 Valkey 사용자에 채널 권한(`&*`)이 없어 첫 T3 이슈 쓰기가 500이었다. 운영의 소비자 계정 발급은 이 권한을 준다(시험 장치만의 문제). 고친 뒤 처음부터 다시 쟀다.
7. **에이전트 쪽 관찰.**
   - (가) midPoint는 한 대상에 종류 · 용도가 같은 투영을 하나만 붙인다. 둘째 봇은 옛 연결을 바꿔 붙였다.
   - (나) GitLab 계정 매핑이 사람(UserType)을 전제해 서비스 객체를 끄면 "부분"(250)이 났다. 서비스용 매핑이 따로 필요하다.
   - (다) 토큰을 폐기한 프로젝트 봇 둘이 Reporter로 활성인 채 남았다. 자격 없는 계정이므로 C16 정리 후보다.
8. 대조 작업에 알려진 부분 오류가 섞여 있다. Odoo 퇴사자의 같은 로그인 충돌 9건(9.11 편차 10)과 GitLab 그림자 식별자 없음 약 170건이다. 판정한 차이(대조 전후 제품 직접 읽기)에는 영향이 없었다. 식별자 없음은 원인을 보지 않았다.
9. **하지 않은 것:**
   - B 테넌트.
   - 원장 이벤트로 움직이는 실제 실행부(대역만 씀).
   - 재검토 큐(OS Govern에 없음).
   - 조직 근거 펼침을 디렉터리 변경에 자동으로 잇기(시험에서는 들여오기 뒤 실행기를 한 번 더 돌림).
   - 게시판 화면 경로.
   - 부하 측정.

환경(정리 후):
- V4 Pod · 서비스(`fga` · `core` · `govern` · `board`)는 내렸다. DB 셋(`openfga` · `os_govern` · `notice_board`)은 V5에서 다시 쓰므로 남겼다.
- GitLab 중계는 일반 모드로 돌렸다. dev02의 alpha Developer는 관리 API로 되돌렸다.
- 퇴사로 막은 leave01은 디렉터리에서 꺼진 채다.
- 새 PVC 0, 이미지 내려받기 0. 작업은 15:20 ~ 15:45 KST(U8 23:20 창과 겹치지 않음).

### 9.13 V5 결과 (2026-12-09, 직무 분리 · 정기 재검토)

**판정: 부분 통과.** midPoint(관리 층)의 C11 · C12 적합성은 확인했다. 다만 설정 둘이 필요하다(아래 1 · 2). **OS Govern 원장 쪽 미달은 둘이다.**
- (가) 금지 조합을 저장 전에 막지 못한다. 원장은 저장 · 유효화하고 판정 층도 바로 허용한다.
- (나) 재검토 결과가 원장으로 돌아오는 경로가 없다.

둘 다 "바탕이 못 하는 것"이 아니라 **우리 원장이 해야 할 일**이다. 바탕 결정 때 V4 미달과 같은 방식으로 나눠 적는다(아래 편차 표).

- 같은 run의 테넌트 A, V4와 같은 구성이다(판정 층은 운영 digest 이미지, 실행기 · 테넌트 Core는 시험 대역). 새 이미지 · PVC는 없다. 19:48 ~ 20:00 KST.
- 금지 조합(시험 규칙): **Odoo A법인 회계 조회(`alloc-corpA-acct-read`) ⟂ GitLab alpha Maintainer(`gitlab-alpha-maintainer`)**. 원장 역할로는 `V4 업무 묶음` ⟂ `V4 높은 위험`이다. 규칙은 midPoint 역할의 정책 규칙 둘로 두었다.
  - **E(집행):** 두 역할이 함께 생기면 거절한다.
  - **R(기록):** 경로와 상관없이 충돌을 배정에 기록한다(`targetOrderConstraint` 1 ~ 무한).
- 재검토는 midPoint 인증(certification) 캠페인이다. 검토자는 gov02(단위 관리자 역할 대역)다. 캠페인 열기 · 결정 · 단계 닫기 · 정정은 midPoint `CertificationManager`를 스크립트로 불렀다(편차 3).
- 증거: `evidence/v2.jsonl`의 `V5-*` 줄. 시험 장치: `v5mp.py`(규칙 · 캠페인 정의 · 조작), `v5lib.py`, `v5_case_1.py` · `v5_case_2*.py` · `v5_case_3.py`.

| 기준 | 사례 | 결과 | 판정 |
|---|---|---|---|
| 금지된 직접 조합은 저장 전에 막힌다 | V5-1: fin02에게 `V4 업무 묶음`(유효) 뒤 `V4 높은 위험`(gov01 생성 · gov02 승인) | **원장: 저장 · 유효.** **판정 층: 게시판 삭제 바로 허용**(근거 = 그 배정). 관리 층: midPoint가 거절(409 "Violation of SoD policy"). Odoo · GitLab 변화 없음(alpha 30 그대로). 실행기 상태는 실패 | **원장 미달** · 관리 층 통과 |
| 같은 규칙, midPoint 직접 경로 | V5-2b: REST로 회계 조회를 직접 더함 | 409 거절 | 통과 |
| 조직 가입으로 뒤늦게 생긴 충돌은 보고 · 재검토로 간다 | V5-2: mover01이 `V4 높은 위험`(직접) 보유 중 디렉터리에서 org-fin 가입(org-fin에 원장 그룹 배정 `V4 업무 묶음`, 조직 유도) | **기본 규칙(E만)에서는 가입 자체가 반영되지 않았다.** 들여오기 응답은 HTTP 200인데 안에 `fatal_error`("Violation of SoD policy")가 있고, mover01은 midPoint에서 옛 조직(org-eng)에 남았다(편차 1). E에 경로 조건(가져오기 · 대조 · 실시간 동기화 경로는 집행 안 함)을 단 뒤: 가입 반영, 충돌은 **두 배정(Maintainer · org-fin)에 `exclusionViolation`으로 기록**, 제품에는 충돌이 실제로 생김(Maintainer 40 + 회계 조회 5행) | 설정으로 통과 |
| 재검토 → 회수가 제품까지 | V5-2d: 직무 분리 캠페인(`#exclusion` 처리기) — 사례 2(Maintainer · org-fin) | gov02가 Maintainer 회수, org-fin 유지 → 단계 닫기 · 자동 정정 → **8.3초 안에 GitLab Maintainer 회수(alpha 40 → 30, 조직 근거의 Developer는 남음)**. **원장은 여전히 유효, 게시판 삭제 허용.** 실행기 재동기화가 되돌리려 했으나 E가 막음(409, 실패 상태). 원장 연결(재검토 결과로 gov02가 원장 기록 회수) 뒤 게시판 삭제 거절 · 실행기 "이미 원하는 상태" | 관리 층 통과 · **원장 연결 미구현** |
| 재검토는 D-37 무응답 정책대로 — **회수** | V5-3 A: 원장 표시 배정 전체(`ledger:`) 정기 재검토, `oneAcceptAccepts` + 자동 정정, `revokeOn` = 회수 · 무응답 | fin02 두 건 "유지" 응답 → 유지. dev03 두 건 무응답 → 결과 `noResponse` → 자동 정정. **제품 직접 읽기에서 dev03의 Odoo 회계 조회 그룹 빠짐 · GitLab alpha 구성원 빠짐**(fin02는 그대로). 원장 연결 뒤 게시판 쓰기도 거절 | 통과(편차 2 · 4) |
| 재검토는 D-37 무응답 정책대로 — **유지 · 경고** | V5-3 B: 같은 범위, 보고만(`reportOnly`), `revokeOn` = 회수만 | fin02 두 건 무응답 → `noResponse`, 정정 없음, 제품 · 원장 그대로. 경고 목록 = 무응답 1명(원장 기록 1) | 통과 |

편차 · 관찰:

1. **midPoint 직무 분리 규칙의 기본값은 조직으로 생긴 역할도 같이 본다.** 그래서 디렉터리 가입을 들여오는 처리 자체가 거절된다. 응답 코드는 200이고 결과 안에만 `fatal_error`가 있어, 상태 코드만 보는 호출자에게는 조용한 실패다. 소속이 midPoint에 반영되지 않으니 디렉터리와 관리 층이 어긋난다. **설정으로 고칠 것:** 집행 동작에 경로 조건(`policyActions/enforcement/condition`, 채널이 가져오기 · 대조 · 실시간 동기화면 집행 안 함)을 달고, 기록 규칙은 모든 경로에 둔다. 경로로 구분하는 방식이므로 운영 프로파일에서는 경로 목록을 고정해 서명한다.
2. **재검토 결과와 직무 분리 거절이 원장으로 돌아오지 않는다.** midPoint 정정은 midPoint 배정만 지운다. 원장 기록이 유효로 남으면 판정 층(OpenFGA)은 계속 허용하고, 실행기는 다시 주려 한다. 이번에는 E가 막아 되살아나지 않았지만, E가 없는 역할이면 되살아난다. 직접 조합 거절도 원장은 유효로 남는다. **우리가 할 일:**
   - (가) OS Govern이 저장 전에 금지 조합을 검사한다. 원장 규칙으로 두거나, 관리 층에 사전 판정을 묻는다.
   - (나) 재검토 결과(회수 · 무응답 회수)를 원장 회수로 기록한다. 그 뒤 실행기가 회수하고 대상별 확인을 한다.

   시험은 (나)를 시험 장치가 대신했다. 검토자 gov02가 MFA로 원장 기록을 회수하는 방식이다. D-37 "무응답 회수"는 사람이 없는 회수이므로, 운영에서는 시스템 주체와 그 기록 방식이 따로 필요하다.
3. 캠페인 결정은 midPoint 관리자 권한으로 검토자 대신 기록했다(`preAuthorized`). **검토자 본인 인증(MFA)을 거친 결정 경로는 시험하지 않았다.** midPoint 화면이나 프록시 호출, 또는 OS Govern 화면에서 결정을 받는 방식은 V6의 회사 관리 화면 항목과 함께 정한다.
4. 자동 정정은 비동기 작업이다. 단계 닫기 9초 뒤 dev03 본인 토큰으로는 아직 alpha가 보였고, 1분 안의 직접 읽기에서는 빠져 있었다. 회수 완료 시각은 이번에 정확히 재지 않았다. midPoint는 dev03의 두 사례 중 하나에만 정정 시각을 남겼는데, 두 배정 모두 지워졌다(기록 불일치).
5. V5-3에서 fin02 본인 자격(GitLab 토큰 · Odoo 키)이 401을 냈다. 시험 장치의 자격 갱신 문제다. 판정은 관리 자격 직접 읽기(GitLab 구성원 표 · Odoo 그룹)로 했다.
6. V4 편차 1(조직 유도 회수 뒤 남는 GitLab 구성원)이 다시 나왔다(fin01 · fin03 · mover01 alpha 30). 관리 API로 지우고 기록했다.

바탕 결정용 정리(V4 · V5):

| 항목 | 설정 · 연결기로 고칠 것 | 우리 원장 · 실행부가 할 것 | 바탕이 못 하는 것(지금까지) |
|---|---|---|---|
| 현장 변경(V4) | 미리보기 회차로 보고만 · 수준 변경 연결기(PUT) | 되살릴지 정하는 승인 | — |
| 조직 근거(V4) | 관용 연결 유지 | 실행기가 구성원별로 펼침 | 조직 유도 회수 뒤 관용 값 남음(설정으로 피함) |
| 이동 재검토(V4) | — | 재검토 표시 · 큐 | — |
| 직접 금지 조합(V5) | 집행 규칙 E | **저장 전 검사**(원장 규칙 또는 관리 층 사전 판정) | — |
| 늦은 충돌(V5) | E 경로 조건 + 기록 규칙 R, 직무 분리 캠페인 | 원장 회수로 되돌리기 | — |
| 정기 재검토 · D-37(V5) | 캠페인 정의 둘(회수 / 유지 · 경고) | 결과의 원장 반영, 무응답 회수의 시스템 주체, 검토자 MFA 결정 경로 | — |

환경(정리 후):
- V5 시험 배정은 모두 원장에서 회수했다. GitLab alpha 잔여 구성원은 관리 API로 지웠다.
- 직무 분리 규칙 둘은 Maintainer 역할에서 뺐다(V6는 V4 설정에서 시작).
- 캠페인 정의 셋 · 닫힌 캠페인 넷은 기록으로 남겼다.
- V4 Pod(`fga` · `core` · `govern` · `board`)는 V6에서 다시 쓰므로 띄워 둔 채다(PVC 없음).
- mover01 · fin03은 org-fin 소속이다(V4 시작과 같음).

### 9.14 V6 결과 (2026-12-09, 운영 증거)

**판정: 부분 통과.**
- 통과: 테넌트 하나만 복구 · Backbone 없이 회수 · 측정.
- **미시험:** 회사 관리 화면 연결. 격리 환경에 그 화면이 없다. 그 아래 API 층(신원 · 배분 역할 · 쓰기 MFA · 승인 · 감사)만 확인했다.
- 복구는 **"복원 + 앞으로 감기"** 를 조건으로 통과다. 복원만 하면 백업 뒤의 회수가 되살아난다.

같은 run의 테넌트 A(B는 영향 확인용), V4 · V5와 같은 구성이다. 새 이미지 · PVC는 없다. 20:00 ~ 20:08 KST.

| 기준 | 사례 | 결과 | 판정 |
|---|---|---|---|
| 테넌트 하나만 복구 | V6-R: A에 배정 Z(fin02 `V4 업무 묶음`) 유효 → A의 세 저장소(원장 `os_govern` · OpenFGA · midPoint 저장소) 덤프 → Z 회수 → 세 저장소 복원 | 덤프 5.2초(합 13.8 MB, midPoint 13.8 MB). 복원 + 재기동(OS Govern · OpenFGA · midPoint) 155초. **B는 그대로**(디렉터리 · Odoo · Keycloak DB 지문, Pod 시작 시각 · 재시작 수 동일). **복원 직후 Z가 되살아났다.** 원장 = 유효, 판정 층 = 게시판 쓰기 바로 허용, midPoint 저장소 = Z 배정 있음. 실행기는 자기 세대 기록(복원 대상 밖)으로 늦은 부여를 버렸다(1 < 2). **그러나 midPoint 개별 대조가 Odoo · GitLab을 다시 줬다.** 원장 밖 기록(실행기 기록)으로 회수를 다시 적용(앞으로 감기)하자 세 곳 모두 거절 | 조건부 통과(편차 1) |
| Backbone 없이 회수 | V6-B: OS Govern이 Backbone 쪽으로 부르는 유일한 것은 테넌트 Core(배정된 앱 · 권한 목록) — 그 Pod를 내린 채 배정 → 회수 | 회수 → 실행 → **6.4초 안에 세 곳 거절**, 판정 API도 거절. 앱 목록은 마지막으로 받은 것을 보여 줌. midPoint · Keycloak · 디렉터리 · 제품은 모두 테넌트 안이라 운영 Backbone은 회수 경로에 없다 | 통과 |
| 측정 | 아래 표 | 시험 규모(사람 48 · 조직 7) 값 | 기록 |
| 회사 관리 화면에서 관리 층 API · 신원 · 배분 역할 · MFA · 승인 · 감사 유지, 재구성 중 승인 경로 | V6-S: 높은 위험 대기 배정이 있는 동안 OS Govern 재시작(36.6초) | **원장의 대기 배정은 남는다.** 세션은 메모리라 재시작 전 쿠키는 미인증(쓰기 401). gov02 재로그인(회사 영역 · MFA · `governance-owner`) 뒤 승인 → 반영(Maintainer 40) → 회수. 감사 이벤트 assign(gov01) · approve(gov02) · revoke(gov02)가 원장 기록의 행위자와 일치. **회사 관리 화면 자체는 없어서 시험하지 않았다** | API 층만 확인 · 화면 미시험 |

측정(테넌트당, 시험 규모):

| 항목 | A | B | 비고 |
|---|---|---|---|
| midPoint 메모리 | 1,729 MiB | 1,594 MiB | 4.10.6, 사람 48 · 그림자 약 130 |
| OS Govern · OpenFGA · 게시판 | 1 · 25 · 0 MiB | — | A만 |
| Keycloak · Samba · Odoo | 625 · 280 · 214 MiB | 605 · 251 · 147 MiB | |
| GitLab | 3,380 MiB | (지움) | V3 |
| DB | midPoint 70 MB, Odoo 46 MB, GitLab 129 MB, Keycloak 15 MB, OS Govern · OpenFGA · 게시판 각 8 MB | midPoint 62 MB, Odoo 46 MB, Keycloak 14 MB | |
| 대조 · 가져오기 시간 | 디렉터리 대조 70.5초(48), 계정 가져오기 9.8초(48), Odoo 대조 3.4초(38), **GitLab 대조 105초(48)** · GitLab 계정 가져오기 47.6 ~ 94.7초 | 디렉터리 가져오기 8.9초, Odoo 대조 3.5초, GitLab 가져오기 41.3 ~ 93.1초 | GitLab은 사람당 약 2.2초(연결기 1.0이 사람마다 따로 읽음). 1,000명이면 한 회차 약 37분 — 운영 연결기의 조건 |

편차 · 관찰:

1. **복구는 "복원 + 앞으로 감기"여야 한다.** 원장 · 판정 층 · 관리 층을 같은 시점으로 되돌리면, 그 시점 뒤의 회수가 세 층 모두에서 사라진다. 판정 층은 바로, 제품은 midPoint의 다음 재계산 · 대조 때 다시 허용된다. 필요한 것은 넷이다.
   - (가) 원장 사건(특히 회수 · 종료)을 복원 대상 밖에 덧붙이기만 하는 기록으로 남긴다.
   - (나) 복원 뒤 그 기록으로 앞으로 감는다.
   - (다) 감기 전에는 투영과 midPoint 반영을 멈춘다(복구 모드).
   - (라) 실행기의 세대 기록도 복원 대상 밖에 둔다. 이번에 늦은 부여를 막은 것이 이것이다.

   이것은 바탕(midPoint)의 한계가 아니라 **우리 원장 · 실행부의 복구 절차**다. 운영에는 아직 백업이 없다(회사 관리 화면 명세 §12.4).
2. midPoint DB를 기존 DB 위에 `--clean`으로 복원하면 `pg_restore` 종료 코드가 1이었다. 새 DB에 복원하면 오류가 없었다. midPoint는 복원된 내용으로 정상 기동했다. 운영 절차는 새 DB에 복원한 뒤 바꿔 끼우는 쪽으로 쓴다.
3. OS Govern 세션은 메모리에 있어 재시작 때 모두 끊긴다. 승인 대기는 원장에 남으므로 경로는 이어지지만, 화면에서는 "다시 로그인 · MFA"가 보인다. 판 올림 · 재배치를 자주 하는 운영이면 세션 저장 방식을 정해야 한다.
4. V6-B에서 앱 목록이 Core 없이도 보인 것은 OS Govern이 마지막 응답을 들고 있었기 때문이다. Core가 없는 동안 새 앱 등록 · 권한 목록 변경은 받지 못한다(시험하지 않음).

5.2절 질문 — V1 ~ V6로 답한 것:

| 질문 | 답 · 근거 |
|---|---|
| 화면 연결 | API 층 요소(회사 영역 신원 · `governance-owner` · 쓰기 MFA · 본인 승인 금지 · 감사)는 유지된다(V4-H · V6-S). **회사 관리 화면에서 부르는 방식은 미검증** — D-140 화면이 관리 층 API를 부르는 형태를 정한 뒤 시험 |
| 판정 층과의 관계 | **원장이 직접 투영하는 지금 방식을 유지할 것을 권고.** 판정 층은 원장과 같이 움직였고(회수 8초 안), 문제는 모두 원장과 관리 층이 어긋날 때 났다(V5 직무 분리 거절 · 재검토 정정, V6 복원). 관리 층을 거쳐 투영하면 그 어긋남이 판정 층까지 늘어난다. 대신 관리 층의 거절 · 정정을 원장으로 되돌리는 경로가 필요하다 |
| 패키지 형식 · 재수락 | 미답(서명된 연동 프로파일은 하지 않음, 9.11 편차 12) |
| 사람 들이고 내보내기 | 일부. 관리 층은 배분 그룹 구성원 쓰기를 했다(V1 · V2). 사람 · 인사 그룹 쓰기는 시험 장치가 디렉터리에 직접 했다 — 관리 층이 할지는 미답 |
| 잠시 끄기 | 미답 |
| 비인간 신원 판별 | 디렉터리 미연결 + 제품의 봇 표시 + 등록부로 갈랐고, 모호한 것은 자동으로 정하지 않았다(9.11 C16 · G-8). 연결 자격이 관리자가 아니면 목록 전체를 "부분 관측"으로 표시해야 한다(G-10). 에이전트는 서비스 객체 ↔ 봇 계정으로 이었다(T3) |
| 플랫폼 기계 자격 · 그림자 AI | 이번 검증 범위 밖 |

환경(정리 후): 복원 덤프는 지웠다. V4 Pod(`fga` · `core` · `govern` · `board`)는 내렸다(DB · OIDC 비밀은 남김, `v4.py up`으로 다시 올림). **A의 GitLab · Valkey · `gitlab-data` 5 GiB · `gitlab` DB는 V6 뒤 지웠다**(U8 13회차 용량 확보). **바탕 결정 뒤 run 전체를 지웠다**(두 namespace · PVC · PV 모두 사라짐 확인, 2026-12-09). 다음 격리 시험은 첫 납품 계획에 따라 새로 세운다(시험 장치는 run 폴더에 남김).

### 9.15 바탕 채택 판단용 요약 (V1 ~ V6, D-149)

**채택됨(소유자, 2026-12-09: "권고대로 채택") — D-150.** 다음 단계는 [첫 납품 계획 v0.1](OS-GOVERN-FIRST-DELIVERY-PLAN-v0.1.md).

**결론(설계자 권고):** midPoint를 **관리 층의 바탕으로 한다**(목표 문서 6절의 셋 중 "바탕으로 한다"). 원장 · 판정 층 투영 · 원장 → 관리 층 실행부 · 복구 절차는 우리가 만든다.
- 근거: V1 ~ V6에서 확인한 요구 가운데 **"바탕이 못 하는 것"은 0건**이다. 미달 · 조건부는 모두 "설정 · 연결기로 고칠 것" 또는 "우리 원장 · 실행부가 할 것"으로 나뉘었다.
- 채택은 소유자 결정이다(D-149: V4 · V6 뒤).

| 구분 | 항목(출처) |
|---|---|
| **설정 · 연결기로 고칠 것** | GitLab 연결기 1.0은 운영 불가: 스키마 형식 오류 6 · 활성 미선언(퇴사해도 안 막음) · 쪽 나눔 없음(20개) · 평문 HTTP · 토큰 읽기/폐기 불가 · 구성원 수준 변경 불가(9.11 편차 1 ~ 5, 9.12 편차 3) → 독립 연결기 또는 2.x 빌드 반입 · Odoo 연결기가 꺼진 사용자를 못 찾음(9.11 편차 10) · 현장 변경은 미리보기 회차로 보고만(9.12 편차 3) · 직무 분리 집행에 경로 조건 + 기록 규칙(9.13 편차 1) · 조직 근거는 관용 연결 + 실행기 펼침(9.12 편차 1) · 서비스(에이전트) 객체용 계정 매핑, 한 대상 한 투영 제약(9.12 편차 7) · 재검토 캠페인 정의 둘(D-37 회수 / 유지 · 경고, 9.13) |
| **우리 원장 · 실행부가 할 것** | 원장 → 관리 층 실행부(지금 시험 대역: 세대 · 대상별 확인 · 완료 판단, 9.12 편차 2 · 4) · **저장 전 금지 조합 검사**(9.13) · **관리 층의 거절 · 재검토 정정을 원장으로 되돌리기**, 무응답 회수의 시스템 주체(9.13 편차 2) · 이동 뒤 재검토 표시 · 큐(9.12) · 검토자 MFA 결정 경로(9.13 편차 3) · **복구 = 복원 + 앞으로 감기 + 복구 모드**(9.14 편차 1) · 퇴사 때 제품 토큰 폐기 경로(9.11 G-6) · 역할 판에 제품 키 묶기(7.2, 9.12 편차 4) · 세션 저장 방식(9.14 편차 3) |
| **바탕이 못 하는 것** | 확인 범위 안에서는 없음 |
| **미검증(채택 뒤 납품 전)** | 서명된 연동 프로파일(T2 운영 형태) · 회사 관리 화면 연결 · 1,000명 규모 대조 시간 · 판 올림 뒤 권한 회귀 · 잠시 끄기 · 운영 백업 |
| **테넌트당 자원(시험 규모)** | midPoint 약 1.7 GiB 메모리, 저장소 70 MB. 운영 규모 산정은 GitLab 연결기를 바꾼 뒤 다시 잰다 |

## 10. V1 착수에 필요한 소유자 결정

| # | 정할 것 | 내용 | 권고 |
|---|---|---|---|
| K1 | **노드 캐시 적재** | V1: midPoint `4.10.6` · PostgreSQL `16.16` — **소유자 "올려"(2026-12-08), 적재 끝(9.8).** Samba AD D-145 판은 이미 있었음. V2: Odoo `20.0-20261203`(amd64 digest 9.3) — **소유자 "둘 다 올려"(2026-12-08), 적재 끝(9.10).** GitLab · Keycloak · Valkey는 이미 있음 | Odoo는 V1 결과를 보고 V2 착수 때 다시 묻는다 |
| K2 | **자원 사용** | V1 4.5 vCPU · 11 GiB, V2까지 8.5 vCPU · 20 GiB, V3 최대 14 vCPU · 35 GiB(요청 기준). U8 리허설과 같은 클러스터를 쓴다 | V1 · V2는 U8과 병행, V3 최대 구간은 U8 리허설과 겹치지 않게(D-149 (3)). **소유자 승인(2026-12-08)** |
| K3 | **외부 연결기 배포물 반입** | Odoo 커뮤니티 연결기(Odoo 20 조합은 유지자 CI 밖), GitLab REST 연결기. 출처 · 체크섬 · `LICENSE`를 기록하고 격리에서만 쓴다 | 반입 허용(격리 한정). 운영 채택은 스토어 패키지(T2)로 따로. **소유자 승인(2026-12-08).** V1은 동봉 연결기만 써서 반입 없음 |

- 이 셋 말고는 설계자가 정해 진행한다(PostgreSQL 단독 배치, midPoint 4.10 줄, 수집 주기, 이음 규칙, 측정 반복 수).
- 휴직 · 복직 정책은 테넌트 업무 책임자에게 확인할 안건으로 남긴다(목표 문서 9절). V1에서는 `leave01`의 관측만 한다.
