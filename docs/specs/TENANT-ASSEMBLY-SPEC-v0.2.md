# 테넌트·어셈블리 구성 명세 v0.2

**상태:** 명세. 용어 · 층 규칙은 **D-124**, 멀티 테넌트는 **D-125**(소유자 결정, 2026-11-29)를 따른다. 나머지 절차는 v0.1의 명세 후보 그대로이며 구현 승인이 아니다.
**작성:** 2026-11-17 · Claude(설계 검토 AI), 사용자 요구 반영. **v0.2 개정:** 2026-11-29 · Claude, 소유자 결정 D-124 · D-125 반영(바뀐 점은 §15)
**이전 판:** [v0.1](TENANT-ASSEMBLY-SPEC-v0.1.md)(한 설치 = 한 테넌트 전제)
**상위 기준:**
- [네 면 구조](../overview/FOUR-PLANES.md): Backbone · Fabric · Governance · Workspace
- OpenSphere 기준선 v0.2([OPENSPHERE-LAYER-BASELINE-v0.2.md](../architecture/OPENSPHERE-LAYER-BASELINE-v0.2.md)): B-1~B-4, D-30~D-33, D-54, D-57, D-58, D-82~D-85, **D-124**, **D-125**(D-14 개정)
- O-2 PFSS 경계([OPENSPHERE-PFSS-BOUNDARY-O2-v0.1.md](../architecture/OPENSPHERE-PFSS-BOUNDARY-O2-v0.1.md)): Plan → Claim → Instance → Binding

**짝 문서:**
- [테넌트 내부 통신 규칙](TENANT-COMMUNICATION-RULES-v0.1.md)
- [Governance 참고 아키텍처](GOVERNANCE-REFERENCE-ARCHITECTURE-v0.1.md)
- [어셈블리 · Fabric 협력 공급 명세 v0.8](ASSEMBLY-FABRIC-SUPPLY-v0.8.md): 어셈블리 계획 · 자리(placement) · 인도

---

## 1. 왜 필요한가

PostgreSQL, Samba AD DC, OpenSearch, Stalwart를 설치했다고 서비스가 생기지는 않는다. 넷은 서로 관계없는 독립 제품이다. 지금 설계에 있는 공유 서비스(구 PFSS) 절차(Plan → Claim → Instance → Binding)는 **자원 하나를 받는 방법**만 정한다.

이 명세는 빠져 있던 두 가지를 정한다.
1. **여러 자원을 하나의 목적에 맞게 묶는 절차**
2. 묶은 뒤 **쉽게 풀리지 않는 연결**을 유지하는 규칙

## 2. 용어

| 용어 | 정의 |
|---|---|
| **플랫폼** | OpenSphere 설치본 하나. HISS · Backbone · 스토어 · Fabric을 갖고, 그 위에 테넌트를 여럿 둔다(D-125). 주인은 플랫폼 운영자다 |
| **테넌트** | **조직 하나**(회사 또는 독립된 조직)와 그 조직에 배정된 어셈블리 · 연결 · 용량의 결합(D-125). 그 조직의 모든 리소스(사원 영역, 고객 영역, 업무 서비스, 외부에서 편입한 리소스)가 여기 있다. **신뢰의 뿌리**(테넌트 KMS, 내부 CA, 첫 소유자 자격)를 테넌트마다 따로 갖는다. "누구(어느 조직)의 것인가"의 경계다. 한 플랫폼에 여럿 |
| **영역** | 테넌트 안의 칸막이. 사원 영역, 고객 영역. 영역마다 신원과 채널이 다르고, 영역 사이는 교류 계층으로만 오간다 |
| **어셈블리** | 다른 서비스의 연결을 **필수로** 받아 하나의 목적을 하는 구성(D-124). "무엇을 위해 묶였나"의 경계다. 예: 신원 어셈블리(Keycloak ← PostgreSQL · Samba AD), 메일 어셈블리(Stalwart ← PostgreSQL · OpenSearch · RustFS). 어셈블리 인스턴스는 언제나 테넌트 하나 · 영역 하나에 속한다. 화면 설명: "어셈블리 — 메일 · 신원처럼 여러 서비스를 묶어 하나의 업무를 하는 구성" |
| **Fabric 서비스** | 필수 의존 없이 연결을 공급만 하는 서비스(D-124). 예: PostgreSQL, OpenSearch, RustFS, Valkey, Samba AD |
| **테넌트 범위** | Fabric 인스턴스가 어느 테넌트에게 발급할 수 있는지. `tenant:<ID>`(그 테넌트만) 또는 `platform`(여러 테넌트, Claim마다 분리)(D-125) |
| **테넌트 구성** | 조직에 어셈블리를 배정하고 연결 · 용량을 정한 뒤 리소스 유형을 Governance에 인계하는 단계. 어셈블리와 Governance 사이에 있다(D-82, D-125) |
| **핵심 어셈블리** | 테넌트 발생(Genesis) 때 만들어지고, 다른 어셈블리가 모두 기대는 어셈블리. 신원, 신뢰, Governance, 채널이 여기에 속한다 |
| **구성요소** | 어셈블리를 이루는 개별 제품 인스턴스. 어셈블리 자신의 엔진(예: Stalwart 인스턴스)과 Fabric에서 받은 공급 결과(예: PG의 DB · 역할)가 있다 |
| **연결(Link)** | 두 구성요소 사이의 선언된 의존. 연결 전용 신원·자격·인증서·네트워크 허용 규칙을 갖는 **일급 객체**다 |
| **테넌트 매니페스트** | 테넌트의 목적, 프로파일, 어셈블리 목록을 적은 선언 |
| **어셈블리 정의** | 어셈블리 카탈로그의 틀. 구성요소, 연결, 초기화 단계, 적합성 시험을 적는다 |
| **연결 그래프** | 테넌트 안 모든 연결의 집합. 네트워크 허용 목록과 삭제 보호의 근거다 |
| **테넌트 기록** | 매니페스트와 연결 그래프의 서명된 사본. 테넌트 키로 서명한다 |

> **명칭 메모:** 한 플랫폼(설치)에 테넌트를 여럿 둔다(D-125, D-14 개정). 테넌트의 단위는 조직이다. 부서 · 팀 · 프로젝트는 테넌트가 아니라 Governance의 배분 단위이고, 사원 개인이 받는 몫은 Workspace다. 사원 영역 · 고객 영역은 테넌트 안의 칸막이이므로 "사원 테넌트 · 고객 테넌트"라는 표현은 쓰지 않는다. "어셈블리"는 정식 용어다(D-124). 이름은 바꾸지 않고 화면에 한 줄 설명을 붙인다.

## 3. 불변식

| ID | 불변식 |
|---|---|
| **T-1** | **신뢰 뿌리는 테넌트 안에서 태어난다.** 테넌트 KMS의 루트 키, 내부 CA 키, 첫 소유자 자격은 테넌트 안에서 생성된다. Backbone은 테넌트 ID와 공개 키만 받는다 |
| **T-2** | **연결은 연결 객체로만 존재한다.** 설정 파일에 손으로 넣은 접속 문자열, 공유 관리자 계정은 허용하지 않는다 |
| **T-3** | **연결마다 전용 신원을 쓴다.** 한 연결의 자격이 새어도 그 연결 밖으로 번지지 않는다 |
| **T-4** | **들어오는 연결이 있는 구성요소는 삭제할 수 없다.** 연결을 먼저 해제해야 한다 |
| **T-5** | **연결 그래프가 곧 네트워크 허용 목록이다.** 그래프에 없는 통신은 거부한다(기본 거부) |
| **T-6** | **연결의 생성·변경·해제는 테넌트 관리자의 고위험 결재 대상이다(D-82).** Governance는 연결에 관여하지 않는다. 단, 어셈블리 정의에 따라 자동 생성되는 연결은 어셈블리 승인으로 갈음한다. 이 갈음은 **연결**에 관한 것이다. 서비스 켜기 · 인스턴스 생성 · 발급까지 한 계획에 묶어 한 번 승인하는 것은 소유자 결정(2026-11-20)이며 [어셈블리 · Fabric 협력 공급 명세 v0.7](ASSEMBLY-FABRIC-SUPPLY-v0.7.md) AF-3이 정한다 |
| **T-7** | **해체는 해체 절차(§10)로만 한다.** 개별 자원을 직접 지워 테넌트를 무너뜨리지 않는다 |
| **T-8** | **테넌트 기록은 테넌트 키로 서명한다.** 선언과 실제가 다르면 drift로 보고 복구하거나 보고한다(D-20을 연결에 적용) |
| **T-9** | **영역 경계를 넘는 연결은 없다.** 사원 영역과 고객 영역 사이는 교류 계층(X-1)이나 등록된 경계 API로만 오간다(D-83) |
| **T-10** | **부트스트랩 계정은 실명 소유자가 로그인에 성공하면 자동으로 닫힌다.** 이후에는 복구 키로만 다시 열린다(D-85) |
| **T-11** | **인도 코드의 전달 경로를 플랫폼 운영자가 정하지 않는다.** 회사 설치는 설치자 터미널 1회 표시, 공급사 설치는 소유자 공개 키 봉인(D-85) |
| **T-12** | **테넌트 사이에는 연결 · Claim · 통신이 없다(D-125).** 연결 객체 · Claim · 이벤트 · 위임 토큰은 모두 테넌트 ID를 갖고, 다른 테넌트의 것을 참조하면 거절한다. 테넌트 사이 협업은 v0.2 범위 밖이다(TQ-3) |
| **T-13** | **어셈블리 인스턴스는 테넌트 하나에 속한다(D-124, D-125).** 어셈블리 계획으로만 만들고, 계획에 테넌트 ID가 잠긴다. 여러 테넌트가 나눠 쓰는 어셈블리는 두지 않는다(TQ-2) |
| **T-14** | **Fabric 인스턴스는 테넌트 범위를 갖는다(D-125).** `tenant:<ID>` 인스턴스는 그 테넌트의 어셈블리에게만 발급한다. `platform` 인스턴스는 여러 테넌트에게 발급하되 공급 결과(DB · 역할 · 버킷 · 인덱스 · 키 공간)와 자격은 Claim마다 따로이고, 한 테넌트의 자격으로 다른 테넌트의 공급 결과에 닿지 않는다. 신원 원천(Samba AD)은 언제나 테넌트 범위다. 규제 프로파일 테넌트는 `platform` 인스턴스를 쓰지 않는다 |
| **T-15** | **여러 테넌트를 함께 다루는 회사 쪽 역할은 없다(D-125).** 테넌트 관리자 · Governance 소유자 · 사원 역할은 정확히 한 테넌트에서만 유효하다(B-1을 테넌트 사이에 적용). 여러 테넌트를 보는 것은 플랫폼 운영자뿐이고, 그것도 B-3 범위(테넌트 ID · 공개 키 지문 · 건강 · 용량 · 사용량)까지다 |

## 4. 테넌트 구성

### 4.0 플랫폼 · 층 · 테넌트 (D-124, D-125)

사원이 자기 몫을 받기까지 여섯 단계를 지난다. 아래로 갈수록 공급하고, 위로 갈수록 받는다.

| 단계 | 하는 일 | 주체 · 화면 | 테넌트와의 관계 |
|---|---|---|---|
| HISS | 노드 · 저장 · 입구 · 인증서 | 플랫폼 운영자 · Admin Console | 플랫폼 공유 |
| **Fabric** | 필수 의존 없는 공급 서비스(PostgreSQL · OpenSearch · RustFS · Valkey · Samba AD) | 플랫폼 운영자 · Admin Console | 인스턴스마다 테넌트 범위(T-14) |
| **어셈블리** | 필수 의존을 받아 목적을 하는 구성(신원 · 메일 · 게시판) | 어셈블리 계획 · 정의는 스토어 | 인스턴스는 테넌트 하나 소속(T-13) |
| **테넌트 구성** | 조직에 어셈블리 배정, 연결 · 용량, 검증, 리소스 유형 인계 | 테넌트 관리자 · 회사 관리 콘솔 구성 구역 | 테넌트마다 |
| Governance | 테넌트 안의 배분(정의 · 할당 · 결재 · 회수 · 재검토) | Governance 소유자 · 회사 관리 콘솔 배분 구역 | 테넌트마다 하나 |
| Workspace | 사원이 받은 몫을 쓴다 | 사원 · Workspace | 테넌트마다 |

**층 규칙(D-124).** 패키지가 선언한 공급 연결(`consumes`) 가운데 필수가 하나도 없으면 Fabric, 하나라도 있으면 어셈블리다. 선택 연결은 층을 바꾸지 않는다. HISS(`hiss` 클래스)는 이 규칙 밖이다. 층은 "어떻게 만들어지는가"이고, Console 메뉴 섹션(D-89)은 "어디서 관리하는가"다. Governance 엔진이나 Workspace 앱도 필수 의존이 있으면 어셈블리로 만들어진다.

| 패키지 | 필수 의존 | 층 |
|---|---|---|
| PostgreSQL, OpenSearch, RustFS, Valkey | 없음 | Fabric |
| Samba AD | 없음(사원 신원의 원천이지만 공급만 한다) | Fabric · 언제나 테넌트 범위 |
| Keycloak | PostgreSQL `database`, Samba AD `directory-bind` | 어셈블리(신원) |
| Stalwart | PostgreSQL, OpenSearch, RustFS(+ 신원) | 어셈블리(메일) |
| 공지 게시판 | PostgreSQL(+ 신원) | 어셈블리(업무 앱) |
| `tenant-portal`(회사 관리 콘솔 · Workspace · 게이트웨이) | Keycloak OIDC | 어셈블리(핵심, Genesis에서 생성) |

**플랫폼과 테넌트(D-125).**

```
 ┌─ 플랫폼(설치본 하나) ── 플랫폼 운영자 · Admin Console ─────────────────────
 │  HISS · Backbone · 스토어 · 신뢰
 │  Fabric 공용 인스턴스(`platform`): PostgreSQL · OpenSearch · RustFS · Valkey …  ← Claim마다 분리
 │
 │  ┌─ 테넌트 A (조직 A) ───────────────┐   ┌─ 테넌트 B (조직 B) ───────────────┐
 │  │ trust: A의 KMS · CA               │   │ trust: B의 KMS · CA               │
 │  │ Fabric 전용(`tenant:A`): Samba AD │   │ Fabric 전용(`tenant:B`): 외부 AD  │
 │  │ 어셈블리: 신원 · 메일 · 게시판 …   │   │ 어셈블리: 신원 · 메신저 …          │
 │  │ Governance(A) · Workspace(A)       │   │ Governance(B) · Workspace(B)       │
 │  │ 사원 영역 ─(교류 계층)─ 고객 영역  │   │ 사원 영역                          │
 │  └────────────────────────────────────┘   └────────────────────────────────────┘
 │         ▲ 테넌트 사이 연결 · Claim · 통신 없음(T-12) ▲
 └────────────────────────────────────────────────────────────────────────────
```

| 무엇 | 플랫폼 공유 | 테넌트마다 |
|---|---|---|
| HISS · Backbone · 스토어 · 스토어 신뢰 | ○ | |
| Fabric 엔진(operator · 이미지 · 버전) | ○ | |
| Fabric 인스턴스 | `platform` 범위만 | `tenant:<ID>` 범위(신원 원천은 언제나) |
| 신뢰 뿌리(KMS · 내부 CA · 첫 소유자 자격) | | ○(T-1) |
| 신원(디렉터리 · Keycloak · 세션 발급자) | | ○ |
| 어셈블리 인스턴스 | | ○(T-13) |
| Governance와 원장(D-57) · 채널(D-66) · 감사 | | ○ |
| 회사 관리 콘솔 · Workspace의 주소 · 세션 | | ○(TQ-1) |
| 공급 한도(D-32) | 플랫폼 전체 풀 | 테넌트별 한도 |

**누가 무엇을 정하는가.**
- **플랫폼 운영자**는 테넌트를 만든다(Genesis 시작만, §8). 테넌트에 내놓을 어셈블리 정의와 테넌트별 공급 한도를 정한다. 이것은 공급 쪽 결정이다(B-2).
- **테넌트 관리자**는 내놓인 어셈블리 가운데 쓸 것을 고르고, 연결 · 용량을 정해 결합한다(D-82). 이것은 수요 쪽 결정이다.
- **Governance 소유자**는 인계받은 리소스 유형을 그 테넌트의 사원 · 부서 · 프로젝트 · 에이전트 · 앱에 나눈다.

**자리(placement)와 테넌트 범위.** [공급 명세 v0.8](ASSEMBLY-FABRIC-SUPPLY-v0.8.md) §6.2의 세 자리에 테넌트 범위를 더한다.
- `assembly` · `dedicated`: 새로 만드는 인스턴스는 그 어셈블리의 테넌트 범위(`tenant:<ID>`)를 갖는다.
- `shared`: 후보는 같은 테넌트의 공용 인스턴스와 `platform` 인스턴스다. 규제 프로파일 테넌트는 `platform`을 후보에서 뺀다.

### 4.1 핵심 어셈블리 (Genesis에서 생성)

| 핵심 어셈블리 | 범위 | 구성요소 | 다른 어셈블리가 받는 것 |
|---|---|---|---|
| **trust** | 테넌트마다 하나 | 테넌트 KMS(영역별 하위 키), 내부 CA, 비밀 저장 | 연결 자격, TLS 인증서, 서명·암호화 키 |
| **identity** | 영역마다 | 사원 영역: Keycloak 어셈블리 ← 신원 원천(Fabric Samba AD DC ×2, 테넌트 범위) 또는 외부 AD 연결 · 고객 영역: 고객 CIAM(Keycloak 별도 인스턴스, D-63) | 디렉터리 조회(LDAPS), SSO(OIDC), 워크로드 신원 발급 |
| **governance** | 사원 영역(D-19) | Governance, 전용 PG(D-57) | 할당·결재 결과, 프로비저닝 신호 |
| **channel** | 영역마다(D-66) | 이벤트 채널, 스키마 레지스트리 | 이벤트 발행·구독 |

### 4.2 업무 어셈블리 (Genesis 이후 추가)

메일, 메신저, 문서, 검색, 업무 코어, 에이전트 자리, 사원 앱 실행 환경 같은 것들이다. 업무 어셈블리는 자기 영역의 핵심 어셈블리와 회사 trust에만 **기대고**, 다른 업무 어셈블리와는 연결 객체로만 이어진다.

```
 ┌─ 테넌트 = 조직 하나 (example) · 플랫폼에 여럿 중 하나 ────────────
 │  trust  테넌트 단위 신뢰 뿌리 · 영역별 하위 키
 │
 │  ┌─ 사원 영역 ────────────────────────────────────────────────
 │  │  핵심:  identity(AD · Keycloak) · governance · channel
 │  │  업무:  메일 · 메신저 · 문서 · 업무 코어 · 데이터 서비스 · 개발 · 에이전트 자리 · 사원 앱 …
 │  └──────────────────────────────┬─────────────────────────────
 │                                 │ 교류 계층(X-1)만
 │  ┌─ 고객 영역 (필요할 때 추가) ──┴─────────────────────────────
 │  │  핵심:  identity(고객 CIAM) · channel
 │  │  업무:  포털 · 커머스 · 고객 AI
 │  └────────────────────────────────────────────────────────────
 │  외부 편입 리소스는 둘 중 한 영역에 속한다(ER-11)
 └────────────────────────────────────────────────────────────────
```

## 5. 선언 형식

### 5.1 테넌트 매니페스트

```yaml
apiVersion: blueprint.opensphere.io/v1alpha1
kind: Tenant
metadata:
  name: example             # 조직 하나 = 테넌트 하나. 플랫폼에 여럿(D-125)
spec:
  company: { domain: example.co.kr }
  supply:                   # 플랫폼 운영자가 정한다(B-2)
    offeredAssemblies: [identity, mail, notice-board]   # 내놓은 어셈블리 정의
    limits: { pool: standard, vcpu: 32, memoryGiB: 128, storageGiB: 2000 }   # 테넌트별 공급 한도(D-32)
    sharedFabric: allowed   # allowed | denied(규제 프로파일은 denied, T-14)
  profile: standard         # 설치 프로파일(R-13): standard | external-ad | regulated
  owners:
    bootstrapGroup: "Domain Admins"   # D-34. 외부 AD면 설치 시 지정
  trust:
    kms: tenant-kms          # 제품은 T-Q3
    recovery: { scheme: m-of-n, m: 2, n: 3, enabled: false }   # D-42 선택 기능
  network:
    defaultDeny: true
    exposure: profile-default         # O-10, D-59
  areas:
    - name: employee
      identity: samba-ad          # samba-ad | external-ad-write | external-ad-read
      coreAssemblies: [identity, governance, channel]
      assemblies:
        - ref: catalog/mail@1.0
        - ref: catalog/messenger@1.0
        - ref: catalog/business-core@1.0
    - name: customer            # 생성 후 회사 관리 콘솔(구성 구역)에서 영역 추가
      identity: ciam
      coreAssemblies: [identity, channel]
      assemblies:
        - ref: catalog/portal@1.0
  exchange: { enabled: true }   # 영역 사이 교류 계층(X-1)
status:
  phase: Active
  recordDigest: sha256:...  # 서명된 테넌트 기록의 해시
```

### 5.2 어셈블리 정의 (예: 메일)

```yaml
apiVersion: blueprint.opensphere.io/v1alpha1
kind: AssemblyDefinition
metadata:
  name: mail
  version: "1.0"
spec:
  purpose: 사원 메일·일정·연락처
  components:
    - name: stalwart
      engine: stalwart            # Fabric 엔진(D-70)
      claim: { plan: compute.standard, replicas: 2 }
    - name: store
      engine: postgresql          # 공유 서비스 Claim
      claim: { plan: pg.ha-small }
    - name: search
      engine: opensearch
      claim: { plan: search.small }
    - name: blob
      engine: object-store
      claim: { plan: object.standard }
  links:
    - { from: stalwart, to: core/identity.directory, type: directory, protocol: ldaps, access: read }
    - { from: stalwart, to: core/identity.sso,       type: sso,       protocol: oidc }
    - { from: stalwart, to: store,                   type: store,     protocol: postgresql, access: owner }
    - { from: stalwart, to: search,                  type: index,     protocol: https,      access: write }
    - { from: stalwart, to: blob,                    type: blob,      protocol: s3,         access: owner }
    - { from: stalwart, to: core/channel,            type: event,     events: [mail.user.provisioned] }
    - { from: core/governance.adapter, to: stalwart, type: control,   protocol: scim-shape }
  names:
    - { record: MX,    value: "mail.${company.domain}" }
    - { record: TXT,   value: "spf, dkim, dmarc" }     # 공인 DNS는 기반 계열·Backbone 운영(O-10)
  init:
    - schema: stalwart.store.migrate
    - directory: bind-readonly-service-account
    - dkim: generate-in-tenant-kms
  conformance:
    - ad-user-created→mailbox-exists within 20m       # D-21 앱 계정 기준
    - sso-login→jmap-session-ok
    - send→receive-external-loopback
    - search-indexed-within 5m
    - ad-user-disabled→mailbox-locked within 20m
```

## 6. 연결 객체

### 6.1 스키마

```yaml
apiVersion: blueprint.opensphere.io/v1alpha1
kind: Link
metadata:
  name: mail.stalwart--store
  tenant: example
  area: employee
spec:
  from: { assembly: mail, component: stalwart }
  to:   { assembly: mail, component: store }
  type: store                 # directory | sso | store | index | blob | event | control | api | name | trust
  protocol: postgresql
  access: owner               # read | write | owner (최소 권한)
  identity:
    workload: spiffe://example.tenant/employee/mail/stalwart     # 통신 규칙 문서 §3
    credential: { kind: db-role, ref: kms://employee/links/mail.stalwart--store, rotateEvery: 30d }
  tls: { ca: tenant-ca, mutual: true }
  network: { allow: "stalwart → store:5432" }            # T-5: 그래프에서 정책 생성
  protection: { blockDeletionOf: [to] }                  # T-4
  health: { probe: "SELECT 1", interval: 30s }
  approval: { ref: gov://approvals/... }                 # T-6
status:
  state: Bound                # Declared | Issuing | Bound | Degraded | Unbinding | Released
  lastRotated: 2026-11-17T00:00:00Z
  drift: none
```

### 6.2 연결 유형

| 유형 | 의미 | 예 | 자격 형태 |
|---|---|---|---|
| directory | 디렉터리 조회 | Stalwart → AD | 연결 전용 읽기 계정 |
| sso | 사용자 로그인 위임 | 앱 → Keycloak | OIDC 클라이언트 |
| store | 주 저장소 | Stalwart → PG | 연결 전용 DB 역할 |
| index | 검색 색인 | Stalwart → OpenSearch | 색인 범위 역할 |
| blob | 객체 저장 | Stalwart → 객체 저장 | 버킷 범위 키 |
| event | 채널 발행·구독 | 모듈 → 채널 | 주제 범위 자격 |
| control | 프로비저닝 신호 | Governance 어댑터 → 앱 | 어댑터 전용 자격 |
| api | 다른 어셈블리 API 호출 | 사원 앱 → 메일 API | 워크로드 신원 + 위임 토큰 |
| name | 이름 등록 | 메일 → DNS | Backbone 운영 경계 계약(O-10) |
| trust | 인증서·키 발급 | 모든 구성요소 → trust | 테넌트 CA |

### 6.3 단단한 연결을 만드는 장치

| 장치 | 막는 사고 |
|---|---|
| 삭제 보호(T-4) | 쓰이는 PG를 실수로 지워 메일이 멈추는 일 |
| 연결 전용 신원(T-3) | 한 비밀번호 유출이 테넌트 전체로 번지는 일 |
| 자격 회전을 연결 객체가 수행 | 사람이 비밀번호를 바꾸다 연결이 끊기는 일 |
| 연결 drift 대조(T-8) | 손으로 바꾼 접속 설정이 조용히 남는 일 |
| 연결 변경 결재(T-6) | 몰래 새 연결을 만들어 데이터를 빼내는 일 |
| 호환 행렬(§9.2) | 한 구성요소 업그레이드로 연결 상대가 깨지는 일 |
| 해체 절차(§10) | 부분 삭제로 고아 데이터·고아 자격이 남는 일 |

## 7. 수명주기

### 7.1 테넌트 상태

```
Declared → Genesis → Provisioning → Binding → Initializing → Verifying → Active
                                                                   │  ▲
                                                                   ▼  │
                                                                Degraded
Active → Decommissioning → Retired
```

| 상태 | 들어가는 조건 | 나가는 조건 | 실패 시 |
|---|---|---|---|
| Declared | 매니페스트 등록(Backbone 설치기) | 프로파일·카탈로그 검증 통과 | 등록 거부 |
| Genesis | 설치기가 테넌트 네임스페이스에 발생 작업 실행 | trust·identity 핵심 어셈블리 동작, 부트스트랩 계정 생성과 인도 코드 전달(§8) | 전체 폐기 후 재시작(데이터 없음) |
| Provisioning | 업무 어셈블리 Claim 제출 | 모든 Instance Ready | 멈춤(Blocked) 후 재개 또는 취소. 취소의 "Claim 회수"는 **접근만 거두는 보상**이며 데이터는 지우지 않는다([어셈블리 · Fabric 협력 공급 명세 v0.7](ASSEMBLY-FABRIC-SUPPLY-v0.7.md) §7.3) |
| Binding | 연결 객체 생성 | 모든 연결 Bound | 실패한 연결만 재시도, 3회 실패 시 보고 |
| Initializing | 스키마·기본 데이터·기본 앱 | 초기화 단계 완료 | 어셈블리 단위 재초기화 |
| Verifying | 적합성 시험 실행 | 전 시험 통과 | Initializing으로 되돌림 + 보고 |
| Active | 테넌트 기록 서명 | — | — |
| Degraded | 연결 Degraded 또는 적합성 시험 실패 | 복구 후 재검증 통과 | 운영 경보, Governance 소유자 통지 |
| Decommissioning | 해체 결재(§10) | 모든 단계 완료 | 단계에서 멈추고 보고, 강제 진행 금지 |
| Retired | 기록 보존 기간 진입 | — | — |

### 7.2 누가 실행하는가

| 단계 | Backbone (Admin Console) | 테넌트 관리자 (회사 관리 콘솔 · 구성 구역) |
|---|---|---|
| Declared | 테넌트 만들기(Admin Console): 테넌트 ID · 프로파일 · 내놓을 어셈블리 · 공급 한도 등록. 첫 테넌트는 설치기가 함께 등록할 수 있다 | 프로파일 선택 확인 |
| Genesis | 발생 작업을 **시작만** 한다. 키를 보지 않는다 | 부트스트랩 계정으로 첫 로그인, 신원 원천 연결, 실명 소유자 재로그인(§8.1). 복구 키를 켰다면 M-of-N 분할을 보관한다 |
| Provisioning | 공급(Instance 생성, 용량) | 어셈블리 Claim 결정(D-30 개정, D-82) |
| Binding·Initializing | 실행 기반 제공 | 연결 승인. 끝나면 리소스 유형·용량을 Governance에 인계 |
| Verifying | 결과 수신(성공·실패만) | 결과 확인 |
| Decommissioning | 공급 회수 실행 | 해체 결정(테넌트 소유자 2인), 데이터 반출, 테넌트 단위 영구 삭제 |

## 8. Genesis 상세

Genesis는 Backbone 경계가 그어지는 순간이다(키가 태어나는 지점). **테넌트마다 한 번** 돈다(D-125). 한 테넌트의 Genesis는 다른 테넌트의 키 · 신원 · 원장을 만들거나 읽지 않는다. 첫 로그인 문제(아직 디렉터리에 아무도 없음)는 **부트스트랩 계정**으로 푼다(D-85).

1. 설치기(또는 Admin Console의 테넌트 만들기)가 그 테넌트의 빈 네임스페이스 집합과 네트워크 칸막이를 만든다(공급 면). 다른 테넌트와 플랫폼 사이의 기본 거부도 여기서 건다.
2. 설치기가 테넌트 안에서 **발생 작업**을 실행한다. 이 작업의 출력 중 Backbone에 돌아가는 것은 테넌트 ID, 공개 키 지문, 상태뿐이다.
3. 발생 작업이 다음을 생성한다.
   - 테넌트 KMS 루트 키(영역별 하위 키), 내부 CA
   - 사원 영역 identity: Samba AD DC 프로비저닝(Administrator 비밀번호는 무작위 생성 후 KMS에 봉인, 아무에게도 보여 주지 않음) 또는 외부 AD 연결 대기 / Keycloak realm
   - 사원 영역 governance + 전용 PostgreSQL, 사원 영역 channel
4. **부트스트랩 계정 생성:** 테넌트 Keycloak에 **LDAP과 연결되지 않은 로컬 계정** 하나(`bootstrap-owner`)를 만든다. 이 계정은 회사 관리 콘솔에만 들어갈 수 있고, 일회용 인도 코드로만 열린다.
5. **인도 코드 전달(설치 주체별):**
   - 회사 자체 인프라팀이 설치: 발생 작업 끝에 **설치자 터미널에 한 번만** 보여 준다. 다른 곳에 저장하지 않는다.
   - 공급사가 원격 설치: 회사가 설치 전에 넘긴 **소유자 공개 키**로 인도 코드를 봉인한다. 운영자는 공개 키만 다루므로 열 수 없다.
   - Admin Console에서 연락처를 입력해 코드를 보내는 방식은 쓰지 않는다. 운영자가 경로를 정하면 운영자가 소유자가 될 수 있기 때문이다.
6. 발생 작업이 자기 자신의 실행 자격을 폐기한다. 이 시점 이후 설치기 자격으로는 테넌트 안에 들어갈 수 없다.
7. 테넌트 기록 v1을 테넌트 키로 서명하고, 그 해시를 Backbone에 알린다(위변조 탐지용).

### 8.1 부트스트랩 계정의 수명주기

```
 생성(Genesis) → 첫 로그인 → 신원 원천 연결 → 실명 소유자로 재로그인 → 자동 봉인 → (비상 시) 복구 키로만 재개방
```

| 단계 | 화면 | 하는 일 | 끝나는 조건 |
|---|---|---|---|
| 생성 | — | 발생 작업이 로컬 계정과 인도 코드를 만든다 | 인도 코드 전달 |
| 첫 로그인 | 회사 관리 콘솔 | 인도 코드로 들어와 새 비밀번호와 MFA(보안 키 권장)를 등록한다. 인도 코드는 폐기된다 | MFA 등록 완료 |
| 신원 원천 연결 | 회사 관리 콘솔 · 구성 구역 | **내장 AD:** 실명 소유자 AD 계정을 만들고 테넌트 관리자 그룹과 Governance 소유자 그룹에 넣는다. **외부 AD:** LDAPS 주소와 연결 전용 계정을 입력하고 연결을 시험한 뒤 소유자 그룹을 지정한다. Keycloak과 AD 연동을 켠다 | 연결 시험 통과 |
| 재로그인 | 회사 관리 콘솔 | 로그아웃 후 실명 AD 계정으로 정상 SSO 로그인한다 | 실명 소유자 로그인 성공 |
| 자동 봉인 | — | 부트스트랩 계정을 비활성한다. 복구 키(D-42)를 켠 테넌트는 봉인 상태로 남기고, 켜지 않은 테넌트는 삭제한다 | 비활성 확인, 감사 기록 |
| 재개방 | 회사 관리 콘솔 | AD와 SSO가 모두 고장 났을 때만 복구 키 M-of-N으로 연다. 열린 동안의 모든 작업을 기록하고, 복구 후 다시 봉인한다 | 정상 SSO 복구 |

부트스트랩 계정은 **구성 구역의 신원 설정과 소유자 지정**만 할 수 있다. 어셈블리 추가, 배분, 사원 권한 부여는 실명 소유자가 로그인한 뒤에 한다.

## 9. 변경

### 9.1 어셈블리 추가·제거
- 추가: 카탈로그 정의 선택 → 테넌트 관리자 승인 → Provisioning부터 Verifying까지 해당 어셈블리만 진행 → 테넌트 기록 갱신 → 리소스 유형·용량을 Governance에 인계(D-82)
- 제거: 해당 어셈블리에 대해 §10 해체 절차를 적용한다

### 9.2 구성요소 업그레이드
- Backbone은 새 엔진 버전을 카탈로그에 **공급**만 한다.
- 테넌트 쪽 배포 인스턴스(Argo)가 끌어간다. 자동 적용 여부는 테넌트 정책을 따른다.
- 적용 전 **호환 행렬**을 확인한다. 이 구성요소에 연결된 상대의 버전 조합이 시험된 조합인지 본다.
- 적용 후 해당 어셈블리의 적합성 시험을 다시 돌린다.

### 9.3 연결 자격 회전
- 연결 객체가 주기에 따라 새 자격을 발급하고, 양쪽 적용을 확인한 뒤 옛 자격을 폐기한다.
- 사람이 손으로 회전하지 않는다.

## 10. 해체 절차

해체는 결속의 역순이다. 어느 단계든 실패하면 **멈추고 보고한다.** 강제로 진행하지 않는다. 테넌트 해체는 그 테넌트의 것만 다룬다. `platform` 범위 Fabric 인스턴스는 지우지 않고, 그 안의 이 테넌트 공급 결과와 자격만 회수한다. 다른 테넌트에는 영향이 없어야 한다(적합성 시험 §11).

1. **결정:** 테넌트 관리자 결재. 테넌트 해체라면 테넌트 소유자 2인 이상(D-82). Governance는 해당 리소스의 할당을 모두 종료한다.
2. **동결:** 새 쓰기를 막고, 기존 세션을 정리한다.
3. **반출:** 데이터 반출 형식과 위치를 확인하고 반출한다. 반출 완료 확인을 기록한다.
4. **연결 해제:** 바깥 어셈블리부터 연결을 Unbinding → Released로 바꾼다. 자격을 폐기한다.
5. **공급 회수:** Instance를 반납한다(Backbone 실행).
   - 공급 회수 전에 남길 데이터의 대응(원래 인스턴스 · PV · DB · 엔진 판 · 키 참조)을 기록한다. 이때의 완료는 "데이터 보존 확인, 복원 미검증"이다([어셈블리 · Fabric 협력 공급 명세 v0.7](ASSEMBLY-FABRIC-SUPPLY-v0.7.md) §7.5).
6. **영구 삭제:** Governance 결정(D-33)에 따라 공유 서비스가 실행한다. 암호화 키를 파기하는 것(crypto-shred)으로 삭제 완료를 보장한다.
7. **기록 보존:** 테넌트 기록, 해체 기록, 감사 기록을 보존 기간 동안 남긴다.

## 11. 적합성 시험

어셈블리마다 정의에 적힌 시험과 함께, 공통 시험을 둔다.

| 공통 시험 | 기준 |
|---|---|
| 연결 그래프 일치 | 실제 네트워크 허용 규칙 = 그래프에서 생성한 규칙 |
| 기본 거부 | 그래프에 없는 구성요소 쌍의 통신 시도는 실패한다 |
| 자격 범위 | 연결 자격으로 다른 자원에 접근하면 실패한다 |
| 삭제 보호 | 연결이 있는 구성요소의 삭제 요청은 거부된다 |
| Backbone 비접근 | Backbone 역할로 테넌트 Secret 읽기·exec는 실패한다 |
| 회수 시간 | AD 비활성화 → SSO 차단 1분, 앱 계정 20분 p95(D-21) |
| 테넌트 사이 차단 | 테넌트 A의 워크로드 · 자격 · 토큰으로 테넌트 B의 서비스 · 공급 결과 · 화면에 닿으면 실패한다(T-12, T-14) |
| 테넌트 해체 격리 | 테넌트 A를 해체해도 테넌트 B의 어셈블리 · 공용 인스턴스의 B 공급 결과가 그대로 동작한다 |

### 11.1 업무 환경 종단 시험 보강 (2026-11-20)

위 기반 적합성 시험과 별도로 [업무 데이터 환경 계약 §5](BUSINESS-DATA-ENVIRONMENT-CONTRACT-v0.1.md#5-제품-수준-종단-수용-시험)의 입사·직무 배정, 직접 API 접근 거절, 담당 이동, 위임 종료, 퇴사·보존, 제품별 부분 실패·재개를 검증한다. 어셈블리 구성 검증은 Governance를 통한 업무 권한 통합 검증과 구별한다. 제품·정책·어댑터 버전과 기대/실제 결과를 증거로 남기고 미검증 업무를 완료로 표시하지 않는다.

## 12. 구현 대응 (후보)

| 명세 요소 | 후보 | 비고 |
|---|---|---|
| 어셈블리 정의·조립 | Crossplane XRD·Composition | 이미 배포 지원 계열에 보유. 어셈블리 = Composite Resource |
| 삭제 보호 | Crossplane Usage, K8s finalizer | T-4 |
| 테넌트·영역 경계 | 네임스페이스 집합 + Capsule, 또는 vCluster | T-Q2. **D-144(2026-12-04):** 네임스페이스 집합으로 간다 — 테넌트 범위 인스턴스마다 namespace 하나, 판정은 라벨([설계](TENANT-SERVICE-NAMESPACE-v0.1.md)) |
| 연결 신원 | SPIFFE/SPIRE | 통신 규칙 문서 §3 |
| 인증서 | cert-manager + 테넌트 CA | T-1 |
| 키·비밀 | OpenBao(MPL-2.0) 등 | T-Q3. Vault는 BSL이라 D-73 대장 확인 필요 |
| 연결 → 네트워크 정책 | Cilium/K8s NetworkPolicy 생성기 | T-5 |
| admission | Kyverno | 연결 그래프 밖 리소스·미서명 이미지 거부 |

라이선스는 원문을 확인해 라이선스 대장(D-73)에 올린 뒤 선정한다.

## 13. 기존 결정과의 관계

| 기존 | 이 명세에서 |
|---|---|
| D-14 한 설치 = 한 회사 | **D-125로 개정.** 한 설치 = 한 플랫폼, 테넌트(조직)는 여럿. 영역은 테넌트 안의 칸막이(D-83 나머지 유지) |
| D-82 구성과 배분 분리 | 유지. 테넌트 구성(§4.0)이 어셈블리와 Governance를 잇는 단계 |
| D-124 층 규칙 · 용어 | §2 · §4.0. 어셈블리 인스턴스는 어셈블리 계획으로만(T-13) |
| D-30 Workspace 앱 기반 자원도 Governance가 Claim | **D-82로 개정.** 어셈블리 Claim 주체는 테넌트(관리자), Governance는 인계받은 리소스의 배분 |
| D-31 서명 Grant | 연결 자격 발급의 근거로 쓴다 |
| D-33 영구 삭제 = Governance 결정 | 해체 6단계 |
| D-54 KubeVirt 엔진/VM 분리 | 모든 구성요소에 같은 원칙 적용 |
| D-57 Governance 전용 PG | governance 핵심 어셈블리 |
| B-2·B-3 | Genesis 5단계(설치기 자격 폐기)로 기술 강제 |
| O-2 Plan → Claim → Instance → Binding | 연결 객체가 Binding을 감싸고 확장한다 |

## 14. 미결

| ID | 미결 |
|---|---|
| ~~T-Q1~~ | ~~명칭~~ — **해결(D-124 · D-125):** "어셈블리"는 정식 용어. "테넌트"는 이제 일반 SaaS의 테넌트와 같은 뜻(한 플랫폼의 여러 조직)이므로 혼동이 사라졌다 |
| T-Q2 | 테넌트·영역 경계 기술: 네임스페이스 + Capsule, vCluster, 별도 클러스터(규제 프로파일) — **일부 해결(D-144, 2026-12-04):** 기본은 네임스페이스 집합이다(테넌트 범위 인스턴스마다 namespace 하나 `os-<인스턴스 이름>`, 테넌트 · 서비스 · 영역은 라벨, Capsule 없이 Core · 실행부 · API 서버 정책이 집행). §8의 "빈 네임스페이스 집합"은 Genesis가 미리 만드는 것이 아니라 인스턴스가 생길 때마다 채워지는 집합으로 읽는다. 규제 프로파일의 더 강한 경계(vCluster · 별도 클러스터)는 미결로 남는다 |
| T-Q3 | 테넌트 KMS·비밀 저장 제품 |
| ~~T-Q4~~ | ~~공유 구성요소 허용 범위~~ — **해결:** 자리(placement)는 설치 관리자가 고르고(공급 명세 v0.8 §6.2), 테넌트를 넘는 공유는 `platform` 범위 인스턴스에서만 Claim마다 분리해 허용한다(T-14) |
| T-Q5 | 부트스트랩 계정을 닫기 전에 실명 소유자 몇 명의 로그인을 확인할지(1명 / 소유자 2인 원칙에 맞춰 2명) |
| T-Q6 | 카탈로그(어셈블리 정의)의 소유와 서명: 공급사가 서명한 정의만 허용할지, 회사가 만든 정의도 허용할지 |
| T-Q7 | 사원 앱 실행 환경을 어셈블리로 볼지, 별도 단위(앱)로 볼지. 승격 3단계와의 관계. (D-124 규칙으로 보면 3단계 회사 앱은 필수 의존이 있으므로 어셈블리다. 1 · 2단계 개인 · 팀 앱은 Workspace 몫 안에서 돌아 어셈블리 계획을 거치지 않는다 — 제안) |
| **TQ-1** | **테넌트 주소 규칙.** 테넌트마다 신원 · 회사 관리 콘솔 · Workspace · 앱 주소가 필요하다. 회사 도메인 하위(`id.example.co.kr`)를 기본으로 하고, 회사 도메인이 없는 테넌트는 플랫폼 도메인 하위 `<테넌트>-id` 같은 같은 깊이 이름(HTTP-01, 와일드카드 A 재사용)을 쓰자는 것이 제안이다. DNS 레코드는 소유자가 직접 만든다 |
| **TQ-2** | **여러 테넌트가 나눠 쓰는 어셈블리.** 예: Keycloak 하나에 realm을 테넌트마다. 비용은 줄지만 신뢰 뿌리 · 업그레이드 · 장애가 테넌트 사이에 묶인다. **기본은 불허(T-13).** 패키지가 테넌트 분할을 선언하고 적합성 시험(테넌트 사이 차단)을 통과할 때만 열지는 나중에 정한다 |
| **TQ-3** | **테넌트 사이 협업.** 계열사 · 협력 조직 사이의 메일 · 문서 · 일정 공유. v0.2에서는 없음(T-12). 연다면 교류 계층과 같은 방식(등록된 경계 API · 감사)으로 설계한다 |
| **TQ-4** | **테넌트를 만드는 주체.** 지금은 플랫폼 운영자만. 셀프 가입(조직이 스스로 테넌트를 신청)은 공급 한도 · 결제 · 신원 확인이 정해진 뒤 |
| **TQ-5** | **지금 운영의 신원 인스턴스.** 운영 Samba AD `main`(realm `AD.DEV.OPENSPHERE.CO.KR`)과 Keycloak `company`는 테넌트 원장이 없을 때 Fabric 화면으로 만들었다(A-25 · A-26). 테넌트 원장이 생기면 첫 테넌트의 신원으로 넘길지(도입), 테넌트 구성으로 다시 만들지 정한다. 권고: 데이터가 없으므로 PoC에서 어셈블리 계획으로 다시 만든다(D-96 · D-118과 같은 판단). **구체화([설계 v0.1](TENANT-LEDGER-IDENTITY-ASSEMBLY-v0.1.md) §4.6):** Keycloak `company`는 지우고 어셈블리 계획으로 다시, Samba AD `main`(Fabric)은 첫 테넌트에 배정 |
| **TQ-6** | **플랫폼 Console이 테넌트의 Governance · Workspace를 어디까지 다루는가(D-128).** Console 메뉴에서 Governance · Workspace는 테넌트 세부 화면의 탭이다. 권고: 플랫폼 Console은 상태 보기까지. 배분 · 결재 · 회수 같은 결정은 그 테넌트의 Governance 소유자가 회사 관리 콘솔에서 한다(T-15). 인도(S3c2) 전의 준비 작업만 플랫폼 운영자가 한다 |

## 15. v0.1 → v0.2 변경 (2026-11-29)

| 무엇 | v0.1 | v0.2 | 근거 |
|---|---|---|---|
| 테넌트의 단위 | 회사 하나, 한 설치에 하나 | 조직 하나, 한 플랫폼에 여럿 | D-125 |
| 어셈블리 | "(가칭)", 영역 안 구성요소 조합 | 정식 용어. 필수 의존을 받는 구성, 인스턴스는 테넌트 하나 소속 | D-124 |
| Fabric과 어셈블리의 경계 | 없음(Keycloak · Stalwart가 Fabric 목록에 있었음) | 필수 `consumes` 유무로 가름 | D-124 |
| 수직 단계 | Fabric → 어셈블리 → Governance → Workspace로 읽힘 | HISS → Fabric → 어셈블리 → **테넌트 구성** → Governance → Workspace | D-82 · D-125 |
| 불변식 | T-1~T-11 | T-12(테넌트 사이 없음) · T-13(어셈블리 소속) · T-14(테넌트 범위) · T-15(테넌트를 넘는 회사 역할 없음) 추가 | D-125 |
| 신원 핵심 어셈블리 | Samba AD · Keycloak을 한 칸에 | Keycloak 어셈블리가 Fabric Samba AD(테넌트 범위)를 받는다 | D-124 |
| 매니페스트 | 회사 · 영역 · 어셈블리 | `supply`(내놓은 어셈블리 · 테넌트별 한도 · 공용 Fabric 허용) 추가 | D-125 |
| 미결 | T-Q1~T-Q7 | T-Q1 · T-Q4 해결, TQ-1~TQ-5 추가, TQ-6 추가(2026-11-30) | |

이 판이 하지 않는 것: 테넌트 경계 기술의 선정(T-Q2), KMS 제품(T-Q3), 구현 일정. 구현은 별도 작업과 운영 반영 승인을 거친다.
