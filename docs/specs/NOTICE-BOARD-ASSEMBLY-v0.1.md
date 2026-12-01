# 공지 게시판 서비스 어셈블리 v0.1 (S5 ~ S7, 초안)

- **상태:** 소유자 결정 **D-133**(2026-12-01): B-D1 · B-D2 · B-D3 모두 권고대로(두 서명 범위 넓히기 · 포털 게이트웨이 노출 · `board.dev`).
- **앞 단계:** 운영 A-34 완료(Backbone main `edbd26d5`, Core PR 407 · Console PR 408, 채택 111 · 112). 첫 테넌트 `opensphere-dev`는 **사용 중**이다(발급자 세대 1, 소유자 인도 끝남).
- **목표(범위 동결, [수직 PoC v0.3](VERTICAL-POC-NOTICE-BOARD-v0.3.md) "보이는 세 단계"의 2):** 배정받은 사원이 `board.dev.opensphere.co.kr`에서 글을 쓰고 읽는다. 청사진 전체가 아니라 이 흐름이 이어지는지 확인한다.
- **규범:** [테넌트 · 서비스 어셈블리 v0.2](TENANT-SERVICE-ASSEMBLY-v0.2.md) §5-5(S5는 X9 방식: 플랫폼이 범위 안 초안을 봉인 → 테넌트 관리자가 제안 · MFA 승인), D-132(패키지는 화면을 내지 않는다).

## 1. 지금 있는 것과 없는 것 (main `edbd26d5` 대조)

| 영역 | 있음 | 없음 |
|---|---|---|
| 테넌트 승인(X9) | 작업자 경로 읽기 · 제안 · 챌린지 · 승인(MFA), `business` 목적 검사(Core 041 · 060 · 066), 격리 시험 `tests/osr/tenant-core-native.py` | 인도 뒤 **업무 초안을 만드는 플랫폼 경로**(Console "서비스 어셈블리 만들기"는 인도 전만), 포털의 **테넌트 승인 화면** |
| 테넌트 범위 | 등록 때 고정된 `x9.tenants.scope`(정의 2 · 설치본 4 · 주소 3) | **인도 뒤 범위 넓히기.** `x9.offer_add`(Core 068)는 선언의 offer만 바꾸고 범위는 그대로다. 게시판 정의 · 설치본 · 주소가 범위 밖이라 지금은 업무 계획이 거절된다 |
| 포털 Governance | 리소스 인계 · 배정 원장(`portal_governance`), 화면 | 인계가 부르는 **`/v1/assemblies/{id}/active-resource`를 내는 곳이 없다** |
| 포털 게이트웨이 | Workspace 모드의 게시판 타일 · 이동 코드 · 역방향 프록시(`gateway()`, 신원 헤더는 서버가 씀) | 설정 `PORTAL_BOARD_ORIGIN` · `_ASSEMBLY` · `_UPSTREAM` · `PORTAL_ACTIVE_ORIGIN` · `PORTAL_GOVERNANCE_ORIGIN`이 패키지 실행 정의에 없다. 포털 정의의 노출에 게시판 주소가 없다 |
| 게시판 | 2026-11-20 수동 시험 앱(PostgREST + nginx, `notices` 표) — OSR 밖, 지움 | `product.notice-board` 패키지, `assembly.notice-board` 정의 |
| 정의 계약 | `handover[]`(resourceType · capacity) 검사 | resourceType 무늬 `^[A-Za-z][A-Za-z0-9]{1,63}$`가 포털의 `portal.notice-board`와 맞지 않는다 |

## 2. 결정 항목 (소유자)

| # | 질문 | 권고 |
|---|---|---|
| **B-D1** | 인도 뒤 테넌트 범위(정의 · 설치본 · 주소)를 어떻게 넓히나 | **플랫폼 제안(플랫폼 MFA) → 테넌트 수락(테넌트 관리자 MFA) 두 서명.** 플랫폼만으로 넓히면 테넌트 동의 없이 범위가 바뀌고, 테넌트만으로 넓히면 Fabric · 스토어 경계를 넘는다. 새 발급자 세대로 다시 등록하는 길은 인도를 다시 해야 해서 PoC에 무겁다. 원장: `x9.scope_changes`(이전 · 이후 · 두 승인), 세대는 그대로 |
| **B-D2** | 게시판 공개 주소는 누가 노출하나 | **포털 어셈블리의 workspace 구성요소가 `board.tenant`도 노출한다(게이트웨이 = 포털).** 게시판 어셈블리는 공개 노출이 없고, 게시판 Service는 포털 workspace에서 오는 연결만 받는다. 다른 어셈블리의 기존 Service에 노출을 결합하는 X8c는 PoC 뒤로 미룬다 |
| **B-D3** | 게시판 주소 이름 | 선언에 네 번째 주소 `board`(`board.dev.opensphere.co.kr`, 와일드카드 DNS로 이미 응답)를 더한다. 인증서는 A-34와 같은 HISS exposure-tls(HTTP-01) |

## 3. 구현 단위 (권고안 기준)

| ID | 무엇 | 합격 |
|---|---|---|
| B1 | **`product.notice-board`** Fabric 제품(web-app 원형): 작은 HTTP 서버가 글 목록 · 쓰기 · 읽기를 내고 PostgreSQL `database` 슬롯을 소비. 작성자는 게이트웨이가 넣은 `x-forwarded-user`만 믿고, 그 헤더는 포털 workspace에서 온 연결에만 있다(망 정책). 스키마는 닫힌 초기화 단계 | 단위 시험, 격리에서 인스턴스 Ready |
| B2 | **`assembly.notice-board`** 정의: 구성요소 `database`(전용) → `board`, 인계 `NoticeBoard`(용량 기본 50). resourceType 무늬에 맞춰 포털 상수를 `NoticeBoard`로 바꾼다(포털 원장 검사 함께) | 정의 검사 |
| B3 | **Core:** 테넌트 범위 넓히기(B-D1) — 플랫폼 제안 · 테넌트 수락, 일회용 DB 시험 | 범위 밖 거절 · 두 서명 뒤 통과 |
| B4 | **Core 작업자:** `GET /v1/assemblies/{id}/active-resource` — 같은 테넌트 · 현재 세대 · 업무 어셈블리의 마지막 계획이 끝났고, 정의의 인계 항목이 있으면 `{tenantId, generation, assemblyId, resource, state:"active", capacity}`. 포털 workspace · company만 받는다(망 정책) | 다른 테넌트 · 해체된 어셈블리 거절 |
| B5 | **Console:** 인도 뒤 "서비스 어셈블리 만들기"가 `purpose: business` 초안을 봉인하고 "테넌트 승인 대기"로 남긴다(플랫폼 MFA 없음) | 격리 E2E |
| B6 | **포털(company):** 테넌트 승인 화면 — 대기 중인 업무 계획 · 범위 변경 목록, 제안 → MFA 승인(작업자 경로) | 격리 E2E, 1440 · 390 |
| B7 | **포털 패키지 새 판 · 포털 정의 새 판:** 위 다섯 설정을 인스턴스 값으로(게시판 어셈블리 ID는 workspace 갱신 계획으로 넣음), workspace 노출에 `board.tenant` | 격리에서 게시판 타일 → 게이트웨이 → 게시판 |
| B9 | **호스트: 웹 앱이 공급하는 HTTP 연결 `http-upstream`.** 포털 namespace는 기본 거부(`osr-boundary`)이고, 열리는 길은 공급 연결(Claim)이 만든 망 정책뿐이다(database · directory-bind · oidc-client). 게이트웨이(포털 workspace) → 게시판 Service도 같은 방식으로: 게시판 엔진이 `http-upstream`을 공급하고 workspace가 소비한다. 공급자 쪽 작업(Job) 없이 호스트가 소비자 egress · 공급자 ingress 정책과 연결 Secret(주소 · 포트)만 만든다. 회수하면 길이 닫힌다 | 격리: 연결 전 거부 · 연결 뒤 통과 · 회수 뒤 거부 |
| B8 | 스토어 순번 11(B1 · B2 · B7), 격리 E2E(범위 넓히기 → 게시판 계획 → 테넌트 승인 → 인계 → 배정 → 글쓰기 → 회수 403), 운영 반영 A-35 | 운영 `board.dev`에서 사원 글쓰기 |

순서: B1 · B2 · B3 · B4 · B9 함께 → B5 · B6 · B7 → B8. 회수 · 해체(보이는 단계 3)는 이 문서 뒤에 이어 적는다.

## 4. 운영에서 사람이 하는 일 (A-35 예상)

1. 플랫폼 관리자: 스토어 새 판 신뢰 · 설치(MFA), 범위 넓히기 제안(MFA), 게시판 초안 봉인.
2. 테넌트 관리자: 범위 수락 · 게시판 계획 승인(회사 MFA), 포털에서 리소스 인계 · 사원 배정.
3. 사원: `workspace.dev` 타일 → `board.dev`에서 글쓰기.

## 5. A-35 격리 E2E 1차에서 찾은 것과 D-134 (2026-12-01)

| # | 내용 | 처리 |
|---|---|---|
| F-A35-2 | http-upstream 발급이 모두 실패: 실행부가 연결 Secret을 확인하는 dry-run DELETE를 승인 웹훅이 계획 밖이라 거절 | 발급 범위에 소비자 Secret을 확인 삭제로 넣음 |
| F-A35-1 | workspace 주소에 게시판 이동 경로 `/auth/transfer` 없음 | 포털 정의 새 판 |
| F-A35-3 | 새 포털 정의에서 신규 테넌트는 등록 전에 게시판이 있어야 함 | 운영 테넌트는 등록이 끝나 해당 없음. 뒤로 미룸(선택 요구 검토) |
| P-1 | 운영 회사 콘솔(v2)에 승인 화면 · 경로가 없어, 테넌트 승인이 필요한 모든 변경이 막힘 | **D-134:** 모양이 같은 인스턴스의 제품 판 갱신은 플랫폼 MFA 계획(플랫폼 운영). 승인 경로는 `/api/governance/` 아래로 |

A-35 운영 순서(예상): 이미지 · 원장 → 스토어 순번 11 · T9 → 게시판 · 포털 v3 패키지 → **회사 콘솔 제품 판 갱신(플랫폼)** → 범위 넓히기(플랫폼 제안 · 테넌트 수락) → 게시판 어셈블리(업무) → workspace 해체 · 다시 만들기(업무, board · governance) → workspace · board 주소 → 인계 · 배정 → 사원 글쓰기.
