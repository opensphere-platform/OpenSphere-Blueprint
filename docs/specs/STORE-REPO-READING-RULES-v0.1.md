# OpenSphere 레포 스토어 읽기 규칙 v0.1 — 외부 시스템용

**상태:** 유효(D-120). 소유자가 원칙을 Claude에게 맡겼다(2026-11-28: "네가 원칙을 정해줘", "그 원칙을 전달해서 표준을 지키게 하자").
**대상:** OpenSphere가 아닌 시스템에서 OpenSphere 레포 스토어(예: Universe `https://github.com/triangles-store/Universe`, 기본 스토어 `https://github.com/opensphere-platform/OpenSphere-Default-Store`)를 읽으려는 개발자.
**적합성 확인 도구:** [`tools/store-reader/read-store.mjs`](../../tools/store-reader/read-store.mjs)(Node 20+, 의존 패키지 없음). OpenSphere 코드를 쓰지 않고 이 문서의 규칙만으로 짠 참조 판독기다.
**형식:** `store.repository-layout/v1`, 목록 `store.channel-catalog/v2` · `v3`, 공급자 등록부 `store.publisher-registry/v1` · `v2`.

## 1. 원칙

| # | 원칙 | 뜻 |
|---|---|---|
| R-1 | **스토어 형식이 계약이다** | 스토어는 판독기마다 형식을 바꾸지 않는다. 판독기가 이 규칙을 따른다. 규칙과 다르게 읽어서 생긴 거절은 판독기를 고친다 |
| R-2 | **신뢰는 대역 밖에서 고정한다** | root 키 지문은 레포가 아니라 스토어 운영자에게서 따로 받는다. 레포의 `trust.json`은 그 지문과 맞을 때만 쓴다. 레포 내용만 보고 신뢰를 만들지 않는다 |
| R-3 | **서명된 바이트를 건드리지 않는다** | 서명 문서는 파일 바이트가 곧 서명 대상(RFC 8785 정규 JSON)이다. 다시 쓰기 · 들여쓰기 · 줄바꿈 변환 · 키 재정렬을 하면 검증이 깨진다. Git 체크아웃에서 줄바꿈 변환(`core.autocrlf`)과 필터를 끈다 |
| R-4 | **서명에서 닿는 파일만 읽는다** | `store.json` → 채널 목록 → 공급자 등록부 → 번들 순서로, 서명 문서가 가리키는 파일만 읽는다. 그 밖의 파일(순번별 이력 사본 `catalog-<순번>.json`, 이전 등록부 등)은 **무시한다.** "store/의 모든 파일이 서명 목록에 있어야 한다"는 규칙은 이 형식에 없다 |
| R-5 | **한 번의 읽기는 한 커밋** | 브랜치 머리 커밋 하나를 정하고 그 커밋의 파일만 읽는다. 읽는 도중 바뀐 파일과 섞지 않는다 |
| R-6 | **실패하면 직전 상태를 지킨다** | 검증 실패 · 토큰 실패 · 만료 때 직전에 검증한 상태를 그대로 두고 그 만료 시각을 따른다. 서명 없는 읽기로 떨어지지 않는다 |
| R-7 | **순번은 뒤로 가지 않는다** | 채널 목록과 등록부의 순번이 이전보다 작으면 거절, 같은 순번인데 digest가 다르면 거절한다 |
| R-8 | **스토어 서명은 배포만 보증한다** | 서명은 "이 스토어가 이 패키지를 이 판으로 내놓았다"까지다. 무엇을 설치해 어떤 권한으로 돌릴지는 받는 시스템이 정한다 |
| R-9 | **접근은 시스템마다 따로** | 비공개 스토어는 읽는 시스템마다 그 레포 하나에 한정한 읽기 전용 토큰(GitHub fine-grained, Contents: Read-only)을 따로 발급받는다. 토큰을 여러 시스템이 나눠 쓰지 않는다. 철회는 토큰 단위다. 발급 · 만료 · 읽기 전용 확인은 [외부 호스트의 스토어 접근](EXTERNAL-HOST-STORE-ACCESS-v0.1.md)(D-121) |
| R-10 | **규칙의 변경은 추가형** | 같은 형식 판 안에서는 필드 · 파일을 더하기만 한다. 판독기는 모르는 필드를 무시하되 서명 검증은 그대로 한다. 호환되지 않는 변경은 형식 판(`store.repository-layout/v2` 등)을 올린다 |

## 2. 트리

```
store/
  store.json                                   배치 판 · 스토어 이름 · 채널 목록(서명 없음, 사람이 읽는 형식)
  trust.json                                   공개 신뢰 정보: root 키 · 채널 키 · 승인된 공급자 키 지문(서명 없음)
  trust.sig.json                               (있을 수 있음) trust.json 내용을 root 키로 서명한 봉투
  channels/<채널>/catalog.json                 지금 유효한 서명된 채널 목록
  channels/<채널>/catalog-<순번>.json          이력 사본 — 읽지 않는다(R-4)
  channels/<채널>/profile.json · media.json · product.json   (v3 목록이 가리킬 때) 스토어 소개
  publishers/sha256-<hex>.json                 서명된 공급자 등록부. 이름 = 파일 바이트의 sha256
  bundles/<공급자>/<이름>/sha256-<hex>/        목록 항목이 가리키는 번들
    manifest.json · blobs/sha256-<hex> · signature.json · sbom.json · provenance.json
```

## 3. 공통 정의

- **정규 JSON:** RFC 8785(JCS). 수는 정수만(안전 범위). 키는 UTF-16 코드 단위 순서. 공백 없음.
- **서명 봉투:** `{"payload": {...}, "signature": {"alg": "ES256-P1363", "keyId": "...", "value": "<base64url>"}}`. 파일 바이트가 봉투 전체의 정규 JSON과 **정확히 같아야** 한다.
- **서명:** ECDSA P-256 / SHA-256. 서명 대상 = `payload`의 정규 JSON(UTF-8). 서명 값 = r‖s 64바이트(IEEE P1363), base64url(패딩 없음, 정규 표기).
- **키 지문:** `sha256:` + hex(sha256(공개키 JWK의 정규 JSON)). JWK는 `{"crv":"P-256","kty":"EC","x":…,"y":…}`.
- **스토어 정체:** `storeIdentity` = `sha256:` + hex(sha256(`<registry>\n<store>\n<initialRootFingerprint>`)).
- **시각:** `YYYY-MM-DDTHH:MM:SSZ`(초 단위, UTC). 유효 = `issuedAt ≤ 지금 < expiresAt` 그리고 `expiresAt − issuedAt ≤ 한도`.
- **한도:** 목록 7일(`trust.catalogDays`가 있으면 그 값), 등록부 30일, 신뢰 문서 365일. 목록 · 등록부 파일 각 1 MiB.

## 4. 읽기 순서와 검사

| 단계 | 읽는 것 | 검사 | 실패 시 |
|---|---|---|---|
| 1 | `store.json` | `schema` = `store.repository-layout/v1`, 채널 1~8개, 채널 이름 `^[a-z][a-z0-9-]{0,31}$` | 거절 |
| 2 | `trust.json` | `rootKey.fingerprint` = **대역 밖에서 받은 지문**(R-2). 키 지문 식이 맞고 P-256. `storeIdentity` 식이 맞음. `rootVersion` = 1이면 `initialRootFingerprint` = `rootKey.fingerprint`. 유효 기간 안 | 거절 |
| 2a | `trust.sig.json`(있으면) | 정규 바이트, root 키 서명, 같은 스토어 | 거절 |
| 3 | `channels/<채널>/catalog.json` | 정규 바이트 · 봉투. `signature.keyId`가 `trust.catalogKeys`에 있고 그 키의 `channels`에 이 채널이 있음. 서명 검증. `store` · `storeIdentity` · `rootVersion`이 신뢰와 같고 `channel`이 이 채널. 유효 기간 안. 순번 하한(R-7) | 거절, 직전 상태 유지 |
| 4 | `publishers/sha256-<hex>.json`(hex = 목록 `publishers.digest`) | 파일 바이트의 sha256 = `publishers.digest`, 바이트 길이 = `publishers.size`, 등록부 `sequence` = `publishers.sequence`. 정규 바이트. **root 키** 서명. 같은 스토어. 유효 기간 안 | 거절 |
| 5 | 목록 `entries[]` | 항목마다 공급자(`package`의 첫 마디)가 등록부에 있고, 그 공급자의 모든 키 지문이 `trust.publisherApprovals`에 승인돼 있고, 항목의 `targets[].product`가 공급자의 `products`에 있음 | 그 항목만 제외 |
| 6 | 번들(`bundles/<repository>/sha256-<bundleDigest>/`) | 이 판(v0.1)의 참조 판독기는 위치와 존재까지만 확인한다. 릴리스 서명 · 구성 part digest 검증 규칙은 v0.2에서 공개한다 | — |

목록 digest(같은 판인지 비교할 때)는 `payload`의 정규 JSON의 sha256이다. 등록부 digest는 파일 바이트의 sha256이다. 둘의 계산 방식이 다르다.

## 5. 쓸 수 있는 범위

- OpenSphere가 아닌 시스템은 이 규칙으로 **목록을 읽고, 검증하고, 보여 주고, 미러할 수 있다.**
- 패키지는 OpenSphere 패키지다. 설치해 돌리는 것은 OpenSphere 호스트 계약(OS 통합 계약)을 구현한 시스템의 일이다. 계약 없이 번들 안의 매니페스트를 그대로 적용하지 않는다.
- 스토어를 다시 게시(재배포)하려면 원래 서명 바이트를 그대로 옮긴다. 다시 서명하면 다른 스토어가 된다.

## 6. 적합성 확인

판독기를 만든 쪽은 자기 체크아웃의 바이트로 참조 판독기를 먼저 돌린다.

```bash
git -c core.autocrlf=false clone https://github.com/triangles-store/Universe universe
node tools/store-reader/read-store.mjs universe/store <운영자에게서 받은 root 지문>
```

- 참조 판독기가 `pass`인데 자기 판독기가 거절하면 → 자기 판독기가 이 규칙과 다르다(R-1, 특히 R-4 · 4절 4단계의 digest 계산).
- 참조 판독기가 `NotCanonical:…`이면 → 체크아웃 · 전송 중에 바이트가 바뀌었다(R-3).
- `RootNotPinned`이면 → 받은 root 지문이 그 스토어의 것이 아니다.
- `CatalogWindow`이면 → 목록이 만료됐다. 스토어 운영자에게 재서명을 요청한다.

**확인 기록(2026-11-28):** 참조 판독기로 Universe(main `e44d686`, edge 순번 2, 패키지 0개, 목록 digest `sha256:20597626…`)와 기본 스토어(edge 순번 4, 패키지 3개)가 `pass`. OpenSphere 판정기의 결과와 목록 digest가 같다. 음성 시험: 다른 root 지문 → `RootNotPinned`, 만료 뒤 시각 → `CatalogWindow`, 목록을 들여쓰기로 다시 쓴 파일 → `NotCanonical`.

## 7. 스토어 운영 쪽 약속

- 목록은 7일마다 다시 서명한다(만료 전).
- root 지문과 스토어 정체는 레포 밖(운영자가 직접 전달)으로 알린다.
- 스토어 레포에는 `store/** -text`(줄바꿈 변환 금지) 설정을 둔다.
- 형식을 바꿀 때는 R-10을 따르고, 이 문서와 참조 판독기를 같이 고친다.
