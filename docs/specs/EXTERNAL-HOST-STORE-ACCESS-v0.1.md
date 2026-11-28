# 외부 호스트의 스토어 접근 — 레포 읽기 토큰 · 이미지 pull 경로 v0.1

- **상태:** 유효(D-121, 2026-11-29). 소유자가 PolyON의 개선 요청 G1~G5 · S1~S3을 전부 수용했다(2026-11-29 01:28 KST: "전부 수용한다고 PoyON에 회신하고 작업 시작해라").
- **대상:** OpenSphere가 아닌 호스트(첫 대상 PolyON). OpenSphere 레포 스토어를 읽고, 스토어 패키지가 가리키는 서명 이미지를 받아 돌리려는 시스템.
- **이 문서가 다루는 것:** G4(비공개 스토어 레포 접근 · 토큰 · 만료 · 읽기 전용 확인)와 G2(비공개 GHCR 이미지 pull 경로 · digest 고정). 읽기 순서와 검사는 [레포 스토어 읽기 규칙](STORE-REPO-READING-RULES-v0.1.md)(D-120)이 정한다. 이 문서는 그 규칙을 바꾸지 않는다.
- **이 문서가 하지 않는 것:** 패키지 · 레포의 공개 전환, 토큰 발급, 접근 승인. 그것은 아래 "소유자 조치"의 일이고 이 문서가 대신 실행하지 않는다.

## 1. 확인: 토큰 연결 모델은 OpenSphere 밖의 호스트에도 쓴다(G4)

STORE-REPO-CONNECT(D-109 · D-110 · D-111 · D-115)의 "스토어 레포가 발행한 그 레포 하나의 읽기 전용 토큰" 모델은 **OpenSphere 전용이 아니다.** 읽기 규칙 R-9(접근은 시스템마다 따로)가 이미 외부 시스템을 대상으로 한다. 이 문서로 다음을 확정한다.

| # | 규칙 |
|---|---|
| A-1 | 비공개 스토어 레포는 읽는 **호스트 설치본마다** 토큰을 따로 받는다. PolyON 설치본 하나 = 토큰 하나. 호스트끼리, 설치본끼리 나눠 쓰지 않는다 |
| A-2 | 토큰은 접근만 준다. 신뢰는 대역 밖에서 받은 root 지문과 서명 검증에서 온다(R-2 · R-8). 토큰이 있어도 서명 검증을 생략하지 않는다 |
| A-3 | 토큰은 스토어 운영자(레포 소유 조직)가 발급한다. 받는 호스트는 토큰을 만들지 않는다 |
| A-4 | 철회는 토큰 단위다. 한 호스트의 철회가 다른 호스트의 읽기에 영향을 주지 않는다 |
| A-5 | 호스트 중립 읽기는 Git smart HTTP v2(D-111)다: 능력 확인 → `ls-refs` → 얕은 `fetch` 1회. GitHub REST(`github-repo/1`의 첫 구현)는 선택 구현이다. 어느 쪽이든 한 번의 읽기는 한 커밋이다(R-5) |
| A-6 | 레포 주소는 읽는 위치일 뿐 스토어 정체가 아니다. 정체는 `storeIdentity` = sha256(`registry\nstore\ninitialRootFingerprint`) |

### 1.1 호스트 중립 전송 `git-smart-http/1`

`store.repository-layout/v1` 트리를 읽는 전송을 호스트 중립으로 이렇게 부른다. GitHub · Gitea · 사내 Git 어디서나 같다.

| 항목 | 규칙 |
|---|---|
| 주소 | `https://<호스트>/<경로>`(포트 · 자격 · 질의 없음, 끝 `.git` · `/` 제거) |
| 인증 | HTTP Basic, 사용자 이름은 아무 값(`x-access-token` 권장), 비밀번호 = 읽기 토큰. 토큰을 주소에 넣지 않는다 |
| 순서 | `GET /info/refs?service=git-upload-pack`(v2) → `ls-refs`로 브랜치 머리 커밋 확정 → 그 커밋 `fetch`(depth 1) → pack을 메모리에서 해석 |
| 리다이렉트 | 따르지 않는다 |
| 한도 | pack 32 MiB, 객체 2만, 풀린 크기 96 MiB, `store/` 아래 파일 2000개 · 32 MiB |
| 바이트 | 줄바꿈 변환 · 필터 없음(R-3). 서명 문서는 파일 바이트 그대로 검증 |
| 실패 | 401 · 403 · 404 · 한도 초과 · 검증 실패 때 직전 검증 상태와 그 만료를 유지(R-6) |

`github-repo/1`(GitHub REST contents)은 같은 커밋 고정 · 같은 경로 한정으로 읽는 선택 전송이다. 호스트는 둘 중 하나만 구현해도 된다.

## 2. 토큰 발급 절차(스토어 운영자)

| 단계 | 내용 |
|---|---|
| T-1 | 요청: 호스트 운영자가 스토어 운영자에게 호스트 이름 · 설치본 식별자 · 담당자 · 원하는 만료일을 대역 밖(메일 · 회의)으로 요청한다. 토큰 값은 요청에 넣지 않는다 |
| T-2 | 발급자: 스토어 레포를 소유한 조직의 **전용 읽기 계정**(사람 개인 계정이 아님)이 fine-grained PAT를 만든다. 조직 설정에서 fine-grained PAT 승인 요구와 최대 수명(90일)을 켠다 |
| T-3 | 토큰 설정: Resource owner = 스토어 조직, Repository access = **Only select repositories → 스토어 레포 1개**, Repository permissions = **Contents: Read-only**(Metadata: Read-only는 GitHub가 자동으로 붙인다). 다른 권한은 모두 No access. 이름 = `store-read-<호스트>-<설치본>-<YYYYMMDD>` |
| T-4 | 만료: 최대 90일. 발급 기록(토큰 이름 · 대상 호스트 · 만료일 · 발급자)을 스토어 운영 대장에 남긴다. 값은 남기지 않는다 |
| T-5 | 전달: 값은 일회용 비밀 전달 수단으로 호스트 담당자에게 직접 준다. 채팅 · 이슈 · 커밋 · 메일 본문에 쓰지 않는다. root 지문과 스토어 정체는 같은 경로가 아닌 별도 경로로 전달한다(R-2) |
| T-6 | 호스트 등록: 호스트는 주소 · 토큰을 넣고, 읽어 온 root 지문을 대역 밖 지문과 대조한 뒤 관리자 MFA로 승인한다(OpenSphere는 D-110 화면). 토큰은 암호화 보관하고 화면 · 로그 · API 응답에 값을 돌려주지 않는다 |

## 3. 만료 · 갱신 · 철회

| # | 규칙 |
|---|---|
| E-1 | 수명 최대 90일. 만료 없는 토큰은 발급하지 않는다 |
| E-2 | 만료 14일 전에 스토어 운영자가 새 토큰을 발급해 T-5로 전달한다. 호스트도 만료 시각을 알면 14일 전부터 경고한다 |
| E-3 | 교체 순서: 새 토큰으로 호스트가 토큰 변경(MFA) → 새 토큰으로 첫 읽기 성공 확인 → 스토어 운영자가 옛 토큰 철회. 겹치는 기간은 7일 이내 |
| E-4 | 즉시 철회: 유출 의심 · 호스트 폐기 · 담당 변경. 철회 뒤 호스트는 직전 검증 상태를 만료까지 유지한다(R-6). 새 토큰은 T-1부터 |
| E-5 | 호스트가 만료 시각을 읽는 방법: GitHub REST 응답 헤더 `GitHub-Authentication-Token-Expiration`(예: `GET https://api.github.com/repos/<소유자>/<레포>`). 헤더가 없으면 발급 기록의 만료일을 쓴다 |

## 4. 읽기 전용 확인 — 형식 검사만으로는 부족하다

Backbone의 `valid_token`은 형식만 본다(빈 값 · 공백 · 길이 · 허용 문자). 형식으로는 권한을 알 수 없다. 읽기 전용임을 확인하는 방법은 둘이고, **둘 다 상태를 바꾸지 않는다.**

### 4.1 호스트 쪽 탐침(받는 쪽이 등록 때와 토큰 변경 때 실행)

| 탐침 | 요청 | 통과 조건 |
|---|---|---|
| P-1 읽기 | `GET https://<호스트>/<레포>.git/info/refs?service=git-upload-pack` (Basic, 토큰) | `200` |
| P-2 쓰기 없음 | `GET https://<호스트>/<레포>.git/info/refs?service=git-receive-pack` (Basic, 토큰) | `401` 또는 `403`. **`200`이면 쓰기 권한이 있는 토큰이므로 등록을 거절**한다(`StoreTokenWritable`) |
| P-3 범위(선택) | 같은 조직의 다른 비공개 레포 하나(스토어 운영자가 알려 준 탐침용 레포)에 P-1 | `401` · `403` · `404`. `200`이면 레포 1개 한정이 아니다(`StoreTokenScopeTooWide`) |
| P-4 만료 | E-5 헤더 | 만료가 있고 90일 이내. 없거나 90일 초과면 경고(거절은 하지 않는다) |

- P-2는 receive-pack의 ref 광고만 요청하고 pack을 보내지 않는다. 아무것도 쓰지 않는다.
- 2026-11-29 확인: 쓰기 권한이 있는 자격으로 OpenSphere-Default-Store에 P-2 → `200`. 자격 없이 공개 레포에 P-2 → `401`. Contents 읽기 전용 fine-grained 토큰의 P-2 결과(`401`/`403` 예상)는 첫 발급 때 확인해 이 절에 기록한다.
- 토큰 접두어 `github_pat_`(fine-grained)는 참고만 한다. 고전 토큰(`ghp_`)은 레포 1개 한정이 불가능하므로 GitHub 호스트에서는 거절을 권장한다.

### 4.2 스토어 운영자 쪽 확인(권한의 정본)

- 조직 설정 › Personal access tokens › Active tokens에서 토큰마다 레포 선택(`subset`, 1개), 권한(`contents: read`, `metadata: read`), 만료를 본다.
- 같은 내용을 API로: `GET /orgs/{org}/personal-access-tokens`(GitHub App만 호출 가능). `repository_selection = subset`, `repositories_url`의 레포가 스토어 레포 1개, `permissions.repository`가 `{contents: read, metadata: read}`뿐, `token_expires_at`이 90일 이내인지 본다.
- 발급 승인 요구가 켜져 있으면 승인 전에 같은 항목을 검토한다(`GET /orgs/{org}/personal-access-token-requests`).

## 5. 서명 이미지 pull 경로(G2)

D-113 이후 스토어 패키지의 엔진 · Claim Job 이미지는 `ghcr.io/opensphere-platform/opensphere-backbone-*`에 있고 **비공개**다(2026-11-29 익명 토큰 요청 `401`). OpenSphere 설치본은 노드 적재로 받지만(STORE-REPO-CONNECT 10.1), 외부 호스트의 경로는 명세에 없었다. 이 절이 정한다.

### 5.1 원칙

| # | 규칙 |
|---|---|
| I-1 | **digest로만 받는다.** `이름@sha256:<64 hex>`. 태그(`:latest`, 판 태그)로 받지 않는다. 받은 뒤 manifest digest가 기대값과 같은지 확인한다. 다르면 실행하지 않는다 |
| I-2 | 기대 digest의 정본은 **서명된 문서**다: 엔진 이미지는 서명된 제품 part의 `runtime.images[].digest`, Claim Job 이미지는 서명된 릴리스의 SBOM · provenance subject와 호스트가 승인한 실행 프로필의 `jobImages`. 아래 5.3 표는 사람이 대조하기 위한 사본이다 |
| I-3 | pull 자격과 스토어 레포 토큰은 **다른 자격**이다. 하나로 둘을 하지 않는다 |
| I-4 | 경로는 둘 중 하나다. (가) 패키지를 공개로 바꾼다(익명 pull). (나) 비공개로 두고 호스트마다 `read:packages` 읽기 자격을 준다. 어느 쪽이든 I-1은 같다 |
| I-5 | 호스트가 자기 레지스트리에 미러할 수 있다. 미러는 digest를 바꾸지 않는 복사(`crane copy`, `skopeo copy --preserve-digests`)만 허용하고 실행은 원래 digest로 한다 |

### 5.2 (나) 비공개 유지 시 읽기 자격 발급 절차

GitHub Packages(컨테이너)는 fine-grained PAT를 지원하지 않는다(GitHub 문서, 2026-11 확인: "GitHub Packages only supports authentication using a personal access token (classic)"). GitHub App 설치 토큰도 레지스트리 pull에 쓸 수 없다. 그래서 다음 중 하나를 쓴다.

| 방법 | 절차 | 비고 |
|---|---|---|
| (나-1) 전용 읽기 계정 + 고전 PAT | 조직에 호스트별 머신 계정을 만든다 → 각 패키지 설정 › Manage access에서 그 계정에 **Read** 역할을 준다(패키지 5개 각각) → 그 계정이 `read:packages` 하나만 가진 고전 PAT를 90일 만료로 만든다 → T-5로 전달 | 고전 PAT는 계정 단위라 레포 범위를 좁힐 수 없다. 그래서 계정 자체에 패키지 읽기 외 권한을 주지 않는다 |
| (나-2) 외부 협업자 | 호스트 쪽 GitHub 계정을 각 패키지의 Manage access에 Read로 추가 → 호스트 쪽이 자기 계정의 `read:packages` 고전 PAT를 쓴다 | 스토어 운영자가 토큰 값을 다루지 않는다. 철회는 패키지 접근 제거 |

- 갱신 · 철회는 3절 E-1~E-4와 같다(90일, 14일 전 교체, 즉시 철회).
- 호스트는 자격을 노드의 이미지 pull 비밀(Kubernetes `imagePullSecrets`, Docker `config.json` 자격 도우미)에만 둔다. 실행 컨테이너에 넣지 않는다.

### 5.3 기준 이미지 digest(Default Store `0f884ae`, 목록 순번 4)

| 패키지(번들 digest) | 이미지 | digest |
|---|---|---|
| `triangles/provider.valkey` 26.1128.1130.2 (`sha256:acf56552…c694`) | `ghcr.io/opensphere-platform/opensphere-backbone-valkey` | `sha256:1d99d3976f258161325689d475e3a994ec8a93934e270a9e42baa441ec4a3c52` |
| 〃 Claim Job | `ghcr.io/opensphere-platform/opensphere-backbone-valkey-claim-job` | `sha256:564642977fd7a9d017df6ef146b330e53dda152a528d21cbbe88319b33fd64cf` |
| `triangles/provider.rustfs` 26.1128.1130.2 (`sha256:43e6dff6…2609`) | `ghcr.io/opensphere-platform/opensphere-backbone-rustfs` | `sha256:0dff1515b3c52b5ce8c5df2263420c7f93ae1c5d07cca79e19e57cff86b84c85` |
| 〃 Claim Job | `ghcr.io/opensphere-platform/opensphere-backbone-storage-claim-job` | `sha256:14c17e636fdb69382c387732d27446db1fb3f31db865bc9067217184be6553d7` |
| `triangles/provider.opensearch` 26.1128.1130.2 (`sha256:dfee3b35…a7cb6`) | `ghcr.io/opensphere-platform/opensphere-backbone-opensearch` | `sha256:cb58487f9dc6c4b93190597f1c6382bd0c9a9188cf325367a06621527f18dbfa` |
| 〃 Claim Job | `ghcr.io/opensphere-platform/opensphere-backbone-storage-claim-job` | `sha256:14c17e636fdb69382c387732d27446db1fb3f31db865bc9067217184be6553d7` |

- 엔진 digest는 각 번들의 서명된 `opensphere` part `runtime.images[]`와 provenance subject에서, Claim Job digest는 서명된 SBOM · provenance subject에서 옮겼다. 플랫폼은 `linux/amd64`만이다(ARM 이미지 없음).
- 새 판이 게시되면 이 표가 아니라 그 판의 서명 문서가 정본이다(I-2). 표는 게시 때 함께 고친다.

### 5.4 서명 part에 digest 기재

- 엔진 이미지 digest는 이미 서명된 `opensphere` part(`runtime.images[].digest`)에 있다.
- Claim Job 이미지 슬롯(`claim-helper`)은 지금 서명된 실행 part(`os-execution`)에 **이름만** 있고 digest는 호스트의 실행 프로필(`jobImages`)이 고정한다. 외부 호스트도 같은 구조를 쓴다: 실행 part의 슬롯 이름 → 호스트가 승인한 프로필의 digest. 프로필의 digest는 그 릴리스의 서명된 SBOM · provenance subject에 있는 것과 같아야 한다(다르면 실행 거절).
- 다음 판부터 실행 part에 슬롯별 기대 digest를 함께 서명하는 필드(`jobImageDigests`)를 추가형으로 넣는 것을 stateful-engine/1 호스트 요구 명세(G5, `opensphere-platform/Neutral-Store-Spec` `docs/STATEFUL-ENGINE-HOST-v1.md`)의 후속으로 둔다.

## 6. 소유자 조치(이 문서가 실행하지 않은 것)

| # | 조치 | 누가 |
|---|---|---|
| O-1 | GHCR 패키지 5개를 (가) 공개로 바꿀지 (나) 비공개 유지 + 읽기 자격일지 결정하고 실행 | 소유자(opensphere-platform 조직 관리자) |
| O-2 | (나)라면 PolyON용 머신 계정 또는 외부 협업자에 패키지 Read 부여, `read:packages` 자격 발급 · 전달 | 소유자 |
| O-3 | Default-Store 레포 읽기 토큰(fine-grained, 레포 1개, Contents 읽기 전용, 90일) 발급 · 전달. 조직의 fine-grained PAT 승인 요구 · 최대 수명 정책 설정 | 소유자 |
| O-4 | root 지문 · 스토어 정체를 PolyON에 대역 밖으로 전달(Default Store: 정체 `sha256:77f1efe8…4f9e`, root `sha256:f803a731…d231`) | 소유자 |

## 7. 호스트(PolyON)가 할 일

1. 4.1의 P-1 · P-2(가능하면 P-3 · P-4)를 등록 흐름에 넣고, P-2가 `200`이면 등록을 거절한다.
2. 이미지는 5.3의 digest(정본은 서명 문서)로만 받고, 받은 manifest digest를 대조한다.
3. 토큰과 pull 자격을 분리 보관하고, 만료 14일 전 경고를 띄운다.
4. Contents 읽기 전용 토큰의 P-2 결과를 처음 받았을 때 스토어 운영자에게 알려 4.1의 기록을 채운다.
