# 어셈블리 · Fabric 협력 공급 명세 v0.8

**상태:** v0.8 — v0.7(제한 구현 · 실증의 기준선)에 **운영 실증 결과(2026-11-22)**를 넣은 판이다. v0.7이 정한 대로 설계 방향은 바꾸지 않고, 실제로 돌려 본 결과로 확인 · 보충 · 수정한 것만 담았다(§20). 실증은 어셈블리 계획이 아니라 **공급자 서비스(Keycloak)가 스스로 낸 요청**으로 했다. 같은 장치를 어셈블리 계획이 쓰는 것은 다음 단계다(§20.5).
**v0.8에서 바뀐 것(§20):** 서비스가 필요한 Fabric 자원을 **스스로 요청**하는 경로가 운영에서 돌았다. 한 요청 = 단계 묶음, MFA 한 번, 필요하면 인스턴스 생성부터. 그 결과로 다음을 규범으로 더한다: 요청한 서비스가 만든 것의 소유자(`instance:<모듈>/<이름>`), 요청이 만든 인스턴스는 그 서비스 전용이며 서비스를 지워도 데이터와 함께 남음, 같은 대상을 바꾸는 단계 사이의 점유 넘겨주기, 남은 단계의 승인 시간은 직전 단계가 끝난 때부터, 승인 만료는 "멈춤", 멈춘 요청은 만든 것을 그대로 써서 이어 만들기, 승인된 요청은 화면 없이 서버가 끝까지 잇기(Console 읽기 토큰 · 승인 때 예약 일괄 `held`). 실증이 잡은 결함 셋과 공용 Core 반영의 교훈도 적었다.

**v0.7에서 바뀐 것(§19, 기록):** 웹훅의 허용 기록과 시도 닫기를 **Core의 한 행 잠금으로 배타**시킨다. 늦게 도착한 쓰기는 시간 대기가 아니라 **resourceVersion 전제조건**으로 막고, 미적용 증명도 그것으로 한다. 잔여 멤버십 정리는 **지금 단계의 Claim 범위**로 제한한다. SQL 단계를 다시 실행할 때 StackGres가 실패 항목을 다시 돌리는지는 시험으로 정하며, 기본 가정은 판을 올리는 것이다. 실증 시험 4개를 §10에 명시했다.
**작성:** 2026-11-20 · Claude(초안 · 개정) · Codex(검토) · 외부 검토 의견, 소유자 요구 반영. v0.8: 2026-11-22 · Claude(운영 실증 결과 반영), 소유자 결정 Q12~Q15
**소유자 요구(2026-11-20):** 구 버전은 Fabric 단계에서 인스턴스를 만드는 것이 아니라, 지금 기준의 **어셈블리 단계에서 필요한 시스템을 구축하면 그 시스템의 필요에 따라 Fabric이 자동으로 협력(설치)하는 구조**였다. 그 개념과 실제 처리 절차를 지금 시점에서 정의한다.
**상위 기준:**
- [테넌트·어셈블리 구성 명세](TENANT-ASSEMBLY-SPEC-v0.2.md): 어셈블리, 구성요소, 연결 객체(Link), 수명주기, T-1~T-11
- [어셈블리 카탈로그](ASSEMBLY-CATALOG-v0.1.md): 어셈블리가 내놓는 리소스 유형과 용량, Governance 인계
- [OSR v0.2](OPENSPHERE-REGISTRY-OSR-v0.2.md): 클래스(provider · engine · assembly), materializer profile, 설치본 판정, 작업 영수증
- [O-2 PFSS 경계](../architecture/OPENSPHERE-PFSS-BOUNDARY-O2-v0.1.md): Plan → Claim → Instance → Binding, 공급과 배분의 분리, 서명 Grant
- 구현 기록(OpenSphere-Backbone): `docs/osr/FABRIC-INSTANCES.md`(관리자가 Fabric 화면에서 인스턴스를 만드는 경로), `docs/osr/MODULE-EXECUTOR.md`(제한 실행부), `infra/osr/006-instances.sql`(인스턴스 원장), `docs/osr/FABRIC-IDENTITY.md` §I-5(서비스가 스스로 내는 요청 · 새 인스턴스까지 · 이어 만들기), `docs/osr/GROUP-PROGRESSION.md`(서버가 요청을 끝까지 잇기)

---

## 1. 이 문서가 정하는 것

지금(2026-11-20) 운영에 있는 것은 **공급의 절반**이다.
- 관리자가 스토어에서 Fabric 서비스(PostgreSQL)를 켜고, Fabric 화면에서 인스턴스(독립 SGCluster)를 하나씩 만든다.
- 원장에는 누가 어떤 계획 · 승인으로 만들었는지(`created_by`, 계획 digest, 승인 기록)가 남는다.
- 남지 않는 것은 **무엇을 위해, 누가 쓰는지**(업무 소유자 · 목적 · 소비 관계)다. 접속 정보를 다른 앱에 주는 길도 없다.

이 명세는 나머지 절반을 정한다.

1. 어셈블리(목적을 가진 시스템)가 **자기에게 필요한 Fabric 자원을 선언**하는 형식(§5)
2. 그 선언을 받아 **필요한 Fabric 서비스 켜기 · 인스턴스 · DB · 접속 자격 인도 · 엔진 설치를 하나의 계획으로 만들고, 승인받아 순서대로 실행**하는 절차(§6~§7)
3. 수동 경로(Fabric 화면)와 자동 경로(어셈블리)가 **같은 원장 · 같은 예약 · 같은 실행부**를 쓰게 하는 규칙(§8)
4. 등급(크기) 정의의 소유, 한도의 실제 집행, 실행부 권한의 확장 범위(§5.2, §9)

## 2. 구 버전에서 확인한 의도

조사 노트: OpenSphere 작업 공간 `research_notes/Assembly Fabric 협력 구 버전/old-intent.md`(파일 · 줄 근거 포함).

| 세대 | 기간 | 시스템이 필요를 적는 곳 | 반응한 것 | 만든 것 | 결과 |
|---|---|---|---|---|---|
| G0 | 2026-06 | `PostgresClaim` facade | 템플릿 → Git → Argo CD | DB 하나 | PoC |
| G1 | 2026-06~07 | 상위 서비스가 자기 namespace에 `PostgresClaim` | Foundation 컨트롤러 | 공유 클러스터 하나 + Claim마다 DB · 역할 · Secret | 일부 코드 |
| **G2** | 2026-08-06~10-20 | **제품 번들이 자기 의존 Claim을 스스로 렌더**(Keycloak · LiteLLM · Langfuse · Mattermost · Novu). 서비스 계약의 **의존 그래프**가 자식 Claim을 자동 생성 | Foundation 컨트롤러 → Crossplane → StackGres | PostgreSQL은 기본 **Claim마다 전용 SGCluster**(plan `postgresql-dev-single`, 삭제 시 Retain). 접속은 StackGres binding Secret을 워크로드 env로 | 운영됨. 2026-08-09 레드팀 Overall FAIL, 10-20 삭제 |
| G3 | 2026-10-20~23 | 범용 Claim `{module, request.type: Instance/Database, placement}` | 관리자가 승인한 데이터베이스 정책 + Provider 렌더러 | **공유 인스턴스 안에 Claim마다 DB · 역할 · Secret.** 전용 인스턴스는 관리자만 배정(MFA) | 랩 시험까지. 운영 증거 없음 |

**소유자 기억과 맞는 것:** G2에서는 제품을 켜면 그 제품의 번들이 필요한 DB · 버킷 · 캐시 Claim을 스스로 만들었다. 관리자가 Fabric에서 인스턴스를 하나씩 만드는 방식이 아니었다. 실제 공급까지 확인되는 것은 PostgreSQL이다. 아카이브 끝 시점에 Valkey · RustFS 소비 Claim은 Pending으로 멈췄고, OpenSearch는 Claim 계약이 없었다.

**기억과 다른 것:** Claim이 Fabric **엔진(operator · Provider) 자체를 켜지는 않았다.** 엔진이 꺼져 있으면 Claim은 `ModuleDisabled`로 멈췄다.

**버린 이유에서 배울 것(G2 레드팀 · O-2):**
- Claim에 요청자 · 수혜 단위 · 한도 · 결재 참조가 없었다.
- 번들이 Claim을 마음대로 렌더해 typed API를 우회할 수 있었고, Ready 판정이 실제 상태와 맞지 않았다.
- 관리자 명령 하나가 배치 · 한도 · 데이터 삭제를 모두 정했다.
- 한도(quotaGi)는 DB 주석에 적힌 표식뿐이었다.

이 명세는 G2의 **"시스템이 필요를 선언하면 Fabric이 따라온다"**를 되살린다. 위 네 가지는 지금 구조(OSR 서명 · 원장 · Core 승인 기록 · 제한 실행부 · 관리자 OTP)로 막는다.

## 3. 개념

```
 어셈블리 정의 (서명된 OSR assembly artifact, 실행하지 않음)
   └─ 구성요소마다 requires: [ Fabric 요구 ]
            │  해석 (Core, 결정적, 잠금 파일 고정)
            ▼
 어셈블리 계획 (불변, 단계 DAG)
   ├─ ① 서비스 켜기         Fabric 서비스 설치(없을 때만)       provider.postgres
   ├─ ② 공급               인스턴스 생성(필요할 때만)            SGCluster mail-postgres
   ├─ ③ 발급               Claim → 공급 결과(SGScript, 자격 없음)  DB mail_store · 역할 mail_stalwart_a/_b(로그인 막힘)
   ├─ ④ 받을 곳 준비        엔진 namespace · 인도 허용 표시       os-backbone-mod-engine-stalwart
   ├─ ⑤ 인도(자격 묶음)      비밀번호 → 접속 Secret → 검증값       Binding · Link
   ├─ ⑥ 엔진 · 초기화
   └─ 적합성 시험
```

| 용어 | 정의 | 지금 구현 |
|---|---|---|
| **Fabric 서비스** | 스토어에서 켜는 공유 서비스 패키지(OSR `provider`). 켜면 공유 설정과 **등급 카탈로그**가 생긴다. 클러스터를 만들지 않는다. 바탕 operator(StackGres)는 HISS 기반이고 서비스 켜기의 사전조건이다 | `provider.postgres` 설치 |
| **인스턴스** | 실제로 도는 엔진 하나. PostgreSQL이면 SGCluster 하나(독립 클러스터) | Fabric 화면의 인스턴스 |
| **등급(Plan)** | 인스턴스의 CPU · 메모리 · 복제 수 묶음. **Fabric 서비스 패키지가 서명해 내놓는다** | 지금은 `size-small` 하나 |
| **Claim(요구)** | 어셈블리 구성요소의 Fabric 요구 하나가 원장에 들어간 것. 요청자 · 어셈블리 · 구성요소 · 목적 · 한도 · 계획 digest를 갖는다 | 없음(신설) |
| **공급 결과** | Claim을 충족하려고 인스턴스 안에 만든 것: DB · 역할(버킷 · 인덱스 · 키 공간). O-2의 Grant(Governance가 서명하는 배분 증명)와 다른 것이다 | 없음(`db.connection.issue` 예정) |
| **Binding** | 공급 결과의 접속 정보(주소 · 역할 · 자격 참조). 자격 원문은 담지 않는다 | 없음 |
| **연결 객체(Link)** | 구성요소 → Fabric 자원의 선언된 의존. Binding을 감싸고 네트워크 허용 · 삭제 보호 · 회전의 근거가 된다(테넌트 명세 §6) | 없음 |
| **예약** | 그 계획이 쓸 용량(인스턴스 수 · 발급 수 · 연결 예산 · 볼륨)을 원장에 잡아 두는 것. 승인을 기다리는 동안은 `pending`(10분 만료), 승인 뒤에는 `held`(시간으로 풀리지 않음)다(§8.2) | 없음(신설) |
| **대상 fence · 점유** | 대상(설치본 · 인스턴스 · Claim)마다 Core가 갖는 변경 번호와, 지금 그 대상을 바꾸고 있는 계획 ID. 계획은 승인 때 대상을 점유하고 끝날 때 놓는다(§8.3) | 설치본 fence만 있음 |

> **이름 정리:** 지금 문서 · 화면의 "배치 규칙"(OSR materializer profile: 만들 수 있는 객체 종류 · 최대 개수 · 권한)은 **설치 허용 범위**로 부른다. "배치(placement)"는 Claim의 공급 결과를 **어느 인스턴스에 둘지**만 뜻한다. 코드 · 계약 식별자(`profile`, `provider.stackgres-pg`)는 그대로 두고, 문서 · 화면 말만 바꾼다(§11 Q6).

## 4. 원칙

| ID | 원칙 |
|---|---|
| **AF-1** | **필요는 어셈블리 정의에만 적는다.** 엔진 패키지가 스스로 Claim을 렌더하지 않는다(G2 우회 차단). 엔진 디스크립터에는 "받을 수 있는 인도 형태"만 적는다 |
| **AF-2** | **해석은 Core가 결정적으로 하고 결과를 고정한다.** 같은 정의 · 같은 잠금 파일 · 같은 대상 fence 값이면 같은 계획이 나온다. 계획에 없는 객체는 실행부가 만들지 않는다 |
| **AF-3** | **어셈블리 계획 하나에 MFA 코드 한 번(소유자 결정 2026-11-20).** 서비스 설치 · 인스턴스 생성 · 발급 · 인도 · 엔진 설치가 각각 단계로 화면에 보이고, 승인은 그 단계 목록 전체의 digest에 묶인다. 승인한 계획 밖의 동작은 실행되지 않는다. 이것은 실행부의 선의가 아니라 API 서버의 승인 대조 웹훅이 강제한다(AF-13). 재개 · 취소 · 해체 · 계획 변경은 각각 새 승인이다 |
| **AF-4** | **Fabric 서비스 켜기도 계획에 들어간다(소유자 결정 2026-11-20).** 필요한 서비스가 꺼져 있으면 ①단계로 함께 계획한다. 이것이 "Fabric이 자동으로 협력한다"의 뜻이다. 단, 그 서비스가 채널 목록에서 해석되고 설치 가능 판정을 받았으며, 바탕 operator와 저장 프로필이 준비된 경우만이다 |
| **AF-5** | **원장 · 예약 · 실행부는 하나.** 수동 경로와 자동 경로는 같은 인스턴스 계획 형식 · 같은 원장 · 같은 예약 · 같은 실행부를 쓴다 |
| **AF-6** | **쓰이는 자원은 지울 수 없다.** 소유자가 누구든 살아 있는 Claim · Binding · Link 또는 진행 중인 예약이 가리키는 인스턴스와 공급 결과는 지우기를 거절한다(T-4). 어셈블리 소유 자원은 어셈블리 해체로만 지운다 |
| **AF-7** | **데이터는 자동으로 지우지 않는다.** 실패 보상과 해체는 **접근**(역할 · 자격 · 연결 · 네트워크 허용)만 거둬들인다. DB와 PV는 남는다. 영구 삭제는 별도 결정이다(D-33, §7.5) |
| **AF-8** | **한도는 실제로 지키는 것만 약속한다.** 지킬 수 없는 한도는 제공하지 않는다고 적는다(§9). 표식만 남기는 한도는 두지 않는다 |
| **AF-9** | **실행부는 원장에 쓰지 않는다.** 실행부 → Core 결과 보고 → Console이 원장에 투영한다(MODULE-EXECUTOR §3). 두 DB는 operationId · 계획 ID · 최종 영수증으로 맞춘다(OSR §11) |
| **AF-10** | **결과를 모르면 멈춘다.** `unknown`은 자동 재실행 · 예약 해제 · 보상을 하지 않고 운영자 확인을 기다린다 |
| **AF-11** | **관리 자격을 누구에게도 주지 않고, 관리 권한의 대리 실행도 실행부 밖에서 막는다.** DB · 역할 SQL은 StackGres가 SGScript로 실행하되 superuser가 아닌 발급 전용 역할(`osr_provisioner`)로 실행한다. 문장은 고정 꼴이고, 그 꼴은 실행부가 아니라 API 서버의 경계 정책이 검사한다(§9.2) |
| **AF-12** | **비밀번호는 다시 만들 수 있게만 둔다.** 원문은 자격 묶음(§7.4) 안에서 생겨 접속 Secret에만 남는다. DB에는 검증값만, 원장 · Core · Console · 로그 · 보고에는 아무것도 남기지 않는다. 묶음 도중 실행부가 바뀌면 원문을 찾지 않고 새로 만든다 |
| **AF-13** | **실행부의 모든 쓰기는 적용 전에 Core와 대조된다(소유자 결정 2026-11-20).** 실행부가 보내는 모든 생성 · 변경 · 삭제 요청은 API 서버의 승인 대조 웹훅을 거치고, 웹훅은 Core에 "지금 시작된 승인 계획의 이 단계가 이 객체를 이렇게 바꾸는가"를 묻는다. 아니면 거절한다. 웹훅이 멈추면 쓰기도 멈춘다(fail-closed, §9.3) |

## 5. 선언 형식

### 5.1 어셈블리 정의의 Fabric 요구

[테넌트·어셈블리 명세 §5.2](TENANT-ASSEMBLY-SPEC-v0.2.md)의 `components[].claim`을 다음으로 구체화한다.

```yaml
kind: AssemblyDefinition
metadata: { name: mail, version: "1.0" }
spec:
  components:
    - name: stalwart
      engine: { module: engine.stalwart, version: ">=0.11 <0.12" }
      requires:
        - name: store                       # 어셈블리 안에서의 요구 이름
          service: { module: provider.postgres, version: ">=26.11 <27" }
          kind: database                    # database | instance | bucket | index | keyspace
          plan: { min: pg.small }           # 등급 하한(서비스의 등급 카탈로그 안에서)
          storage: { sizeGiB: 20, maxGiB: 200 }
          connections: 20                   # 이 Claim의 연결 상한. 평소 n, 비밀번호를 바꾸는 동안 최대 2n(§7.4 · §9.1)
          access: owner                     # read | write | owner
          placement: { allow: [assembly, dedicated, shared], suggest: assembly }   # 고르는 것은 설치 관리자(§6.2)
          deliver: { form: env-secret }     # 엔진이 받을 수 있는 인도 형태(§7.4)
```

- `service.module`은 OSR 모듈 ID다. 해석할 수 없는 서비스 · 범위를 요구하는 정의는 **설치 전 해석 단계**에서 거절한다(오프라인 의존 해석). 설치 뒤 의존 모듈이 실질 상태를 잃으면 OSR §9 10단계(`DependencyNotSubstantive`)로 판정한다. 둘은 다른 검사다.
- 크기 · 등급은 하한과 상한만 적는다. 실제 값은 계획 검토 화면에서 관리자가 범위 안에서 고르고, 그 선택은 잠금 파일에 고정된다.

### 5.2 Fabric 서비스가 내놓는 것 (패키지 디스크립터)

```yaml
offers:
  plans:                                    # 등급 카탈로그(패키지 서명 안)
    - { id: pg.small,  rank: 1, cpu: "1", memory: 2Gi, replicas: 1 }
    - { id: pg.medium, rank: 2, cpu: "2", memory: 4Gi, replicas: 1 }
    - { id: pg.ha,     rank: 3, cpu: "2", memory: 4Gi, replicas: 2 }
  kinds: [instance, database]
  limits: { instances: 10, claimsPerInstance: 10, connectionsPerInstance: 90, storageGiB: { min: 10, max: 200 } }
```

- 등급은 **패키지(Provider) 소유**다. 관리자가 등급을 만들지 않는다(G3과 같다).
- 패키지의 선언은 권한이 아니다. **실제 허용 = 패키지 선언 ∩ Backbone이 서명한 설치 허용 범위 ∩ 공급 한도**다(OSR v0.2의 교집합 원칙).
- 등급은 `rank`로 **전순서**를 갖는다. "가장 큰 등급"은 `rank`가 가장 큰 것이다.
- 지금의 `size-small`은 `pg.small`이 된다.

### 5.3 잠금 파일

해석 결과는 계획 안의 잠금 파일로 고정한다.

```yaml
lock:
  definition: { module: assembly.mail, digest: sha256:… }
  services:   [{ module: provider.postgres, version: 26.1119.2301.1, digest: sha256:…, installed: true }]
  engines:    [{ module: engine.stalwart, version: 0.11.4, digest: sha256:… }]
  profiles:   [{ id: provider.stackgres-pg, version: 0.4.0, fingerprint: sha256:… }]   # 설치 허용 범위
  renderer:   { artifact: backbone-module-executor, version: …, digest: sha256:… }
  choices:    [{ require: stalwart.store, placement: assembly, plan: pg.small, sizeGiB: 20, connections: 20 }]
  targets:                                  # 해석할 때 읽은 대상별 fence(§8.3)
    - { kind: installation, id: inst-provider-postgres, fence: 2 }
    - { kind: instance, name: mail-postgres, fence: null }   # 아직 없음
```

## 6. 해석

### 6.1 해석 규칙 (요구 → 단계 DAG)

해석은 **누적**한다. 요구마다 필요한 단계를 모두 더하고, 같은 단계는 하나로 합친다(서비스 켜기 · 인스턴스 생성은 여러 요구가 함께 기댄다).

| 순서 | 판단 | 더하는 단계 |
|---|---|---|
| 1 | 서비스가 설치되어 있지 않다 | ① 서비스 켜기(스토어 설치와 같은 계획 형식). 사전조건: 바탕 operator Ready, 저장 프로필 존재 |
| 2 | 자리 정하기(§6.2) 결과 새 인스턴스가 필요하다 | ② 인스턴스 생성(등급 = 그 인스턴스를 쓰는 요구들의 `plan.min` 중 rank 최대, 볼륨 = §9.1의 식). **같은 단계에서** 그 인스턴스의 첫 관리 스크립트로 발급 역할 `osr_provisioner`를 만든다(§9.2). 고른 인스턴스가 이미 있는데 발급 역할이 없으면(이 명세 이전에 만든 인스턴스) ② 대신 **인스턴스 도입** 단계를 넣는다(§6.3) |
| 3 | 언제나 | ③ Claim 기록과 발급(SGScript): 소유 역할, 로그인 역할 둘(`NOLOGIN` · 한도 0 · 비밀번호 없음), DB. 모두 Claim 표식을 단다(§9.2). 자격은 아직 없다(T-3) |
| 4 | 구성요소마다 | ④ 받을 곳 준비: 엔진 설치본 namespace를 만들고(없으면) 인도 허용 표시(§9.2)와 Secret 쓰기 권한 연결을 붙인다. 엔진 워크로드는 아직 없다 |
| 5 | 언제나 | ⑤ 인도 = 자격 묶음(§7.4): 비밀번호 생성 → 접속 Secret 쓰기 → SGScript로 쓰는 쪽 역할에 검증값 · `LOGIN` · 한도 n → Binding · Link · 네트워크 허용 |
| 6 | 구성요소마다 | ⑥ 엔진 설치(materializer profile) · 초기화 |
| 7 | 마지막 | 적합성 시험 |

의존: ①→②→③, ④ → ⑤(③과 ④ 모두 끝난 뒤) → ⑥ → 시험. 같은 층의 단계(예: 두 구성요소의 ③, 또는 ③과 ④)는 서로 기대지 않는다.

### 6.2 자리 정하기 (placement)

**자리는 설치하는 관리자가 고른다(소유자 결정 2026-11-20).** 어셈블리 정의는 허용하는 자리(`allow`)와 제안(`suggest`)만 적는다. 관리자는 계획 검토 화면에서 요구마다(또는 어셈블리 전체에 한 번) 허용된 자리 가운데 하나를 고르고, 그 선택은 잠금 파일 `choices`에 고정된다. 화면은 처음에 제안값을 골라 둔다. 자리를 바꾸면 계획을 다시 만든다.


| 값 | 결과 |
|---|---|
| `assembly` | 이 어셈블리가 소유한 그 서비스의 인스턴스 `<어셈블리>-<서비스>`가 있으면 그 안에 발급한다. 없으면 ②로 만든다. 한 어셈블리 안의 구성요소들이 인스턴스 하나를 함께 쓰고, DB와 역할은 Claim마다 따로다 |
| (공통) 기존 인스턴스의 여유 부족 | 고른 자리에 이미 있는 인스턴스가 등급 · 남은 발급 수 · 연결 예산 · 볼륨 가운데 하나라도 모자라면 **계획을 만들지 않고 "인스턴스 여유 부족"으로 멈춘다.** v0.7은 자동 확장을 하지 않는다. 다른 자리를 고르거나, 확장은 별도 계획으로 한다(§11.3 Q9) |
| `dedicated` | 이 요구만을 위한 인스턴스 `<어셈블리>-<요구>`를 ②로 만든다 |
| `shared` | 관리자가 **공용**으로 표시한 인스턴스에서 고른다. 후보는 "등급 rank ≥ 요구 하한, 남은 발급 수 · 연결 예산 · 볼륨 여유가 충분"인 것이고, **남은 발급 수가 가장 많은 것, 같으면 인스턴스 이름 사전순**으로 고른다. 후보가 없으면 계획을 만들지 않고 "공용 인스턴스 없음"으로 멈춘다(자동으로 만들지 않는다) |

- **테넌트 범위(D-125, 2026-11-29):** 어셈블리 계획에는 테넌트 ID가 잠긴다. `assembly` · `dedicated`로 새로 만드는 인스턴스는 그 테넌트 범위(`tenant:<ID>`)를 갖는다. `shared`의 후보는 같은 테넌트의 공용 인스턴스와 플랫폼 공용(`platform`) 인스턴스이고, 규제 프로파일 테넌트는 `platform`을 후보에서 뺀다. 다른 테넌트 범위의 인스턴스는 후보가 될 수 없다([테넌트 명세 v0.2](TENANT-ASSEMBLY-SPEC-v0.2.md) T-14).
- 정의가 `allow`에 넣지 않은 자리는 고를 수 없다. 공용 인스턴스가 하나도 없으면 화면에서 `shared`를 고를 수 없게 하고 이유를 적는다.
- 인스턴스 이름이 이미 다른 소유자의 것이면 계획 단계에서 거절한다.
- 같은 정의 · 같은 잠금 파일 · 같은 대상 fence 값이면 같은 결과가 나와야 한다(AF-2). 시험 벡터로 고정한다.

### 6.3 이미 있는 인스턴스의 도입

이 명세 이전에 만든 인스턴스(운영의 `main` 등)에는 발급 역할도, 소유 기록(`owner`)도 없다. 발급 대상으로 쓰려면 한 번 도입한다.

| 순서 | 하는 일 |
|---|---|
| 1 | 도입 계획(관리자 OTP, 수동 경로): 대상 인스턴스 · 그 안의 기존 DB 목록(이름만) · 붙일 소유자(`admin:<계정 UID>` 또는 공용 표시) |
| 2 | 실행부가 준비 SGScript `<인스턴스>-osr-bootstrap`을 만들고 그 SGCluster의 `managedSql`에 건다. 이 스크립트만 StackGres 운영자가 **superuser로** 실행한다. 처음 특권으로 실행하는 주체는 StackGres 운영자이고, 근거는 승인된 도입 계획이다. 경계 정책의 좁은 예외(§9.2)와 웹훅의 승인 대조(§9.3)를 **둘 다** 통과해야 한다 |
| 3 | 기존 DB와 역할은 Claim으로 옮기지 않는다. 표식이 없으므로 발급의 멱등 판정(§9.2)이 그것들을 자기 것으로 채택하지 않는다 |

## 7. 처리 절차

### 7.1 어셈블리 계획의 상태

```
Draft → Resolved → AwaitingApproval → Reserved → Running ─┬→ Succeeded → (Active)
   │        │              │              │              ├→ Blocked(단계 · 사유) ─→ Running(재개) | Cancelled(보상)
   └────────┴──────────────┴──────────────┘              └→ RecoveryRequired(unknown)
            Superseded (새 계획으로 대체) · Cancelled
```

| 상태 | 들어가는 조건 | 나가는 조건 |
|---|---|---|
| Draft | 관리자가 어셈블리 정의를 고름 | 해석 성공 → Resolved, 실패 → 거절 사유 |
| Resolved | 잠금 파일 · 단계 DAG 확정, 대상별 fence 기록 | 관리자 검토 시작 |
| AwaitingApproval | 계획 digest 확정, 예약 `pending`(10분, §8.2). 관리자가 등급 · 크기를 바꾸면 새 Draft | 승인 → Reserved. 예약 만료, 또는 대상 fence가 해석 때와 다르거나 다른 계획이 점유 중이면 Superseded |
| Reserved | Core 승인 기록이 예약 ID를 담고 대상을 점유(§8.3), Console이 예약을 `held`로 바꿈(§8.2) | 실행 시작 |
| Running | 실행부가 단계를 차례로 실행 | 전부 성공 → Succeeded. 실패는 §7.3의 단계별 규칙. 결과 불명 → RecoveryRequired |
| Blocked | 단계 실패(`refused`). 남은 단계의 점유 · `held` 예약 유지 | 관리자 재개(같은 계획, 새 승인) 또는 취소(새 승인 → Compensating) |
| Compensating | 취소 승인. 되돌리기 단계를 역순으로 실행(§7.3) | 모두 끝나면 Cancelled(점유 · 예약 해제). 대상을 다른 계획이 점유 중이면 CompensationWaiting |
| CompensationWaiting | 되돌릴 대상을 다른 계획이 점유 중 | 그 점유가 풀리면 Compensating으로 이어 감. 강행하지 않는다 |
| RecoveryRequired | 단계 결과 `unknown`. 점유 · 예약 유지(어떤 만료로도 풀리지 않음) | 운영자 확인 기록 후에만 Blocked 또는 Running |
| Succeeded | 적합성 시험 통과. 예약은 실제 사용으로 바뀌고 점유를 놓음 | 어셈블리 상태 Active, Governance 인계(§7.6) |

### 7.2 어셈블리 추가

| 단계 | 누가 | 하는 일 | 기록 |
|---|---|---|---|
| 1 선택 | 테넌트 관리자 권한을 가진 관리자(§11 Q7) | 스토어의 어셈블리 정의(`assembly.mail`)를 고른다 | — |
| 2 해석 | Core | §6 규칙으로 잠금 파일 · 단계 DAG를 만든다 | Core 계획(`opensphere.osr-assembly-plan/v1`, 불변) |
| 3 검토 | 관리자 | 요구마다 자리(§6.2) · 등급 · 크기를 허용 범위 안에서 고르고, 단계 목록을 본다: 켜질 서비스, 만들 인스턴스 · 등급 · 볼륨, 발급할 DB · 역할, 생길 연결과 네트워크 허용, 설치할 엔진. 고칠 때마다 계획을 다시 만든다 | — |
| 4 예약 | Console | 승인을 묻기 직전에 용량을 `pending`으로 예약(10분). 예약하지 못하면 코드를 묻지 않는다 | 원장 예약 |
| 5 승인 | 관리자 본인 | MFA 코드 한 번(옆 패널, AF-3). 승인 기록은 계획 digest와 예약 ID를 담고, 같은 트랜잭션에서 Core가 대상 점유를 얻는다(§8.3). 점유를 얻지 못하면 승인하지 않는다 | Core 승인 기록 · 점유 |
| 6 실행 | 실행부 | 단계마다: Core에서 승인된 계획을 직접 받음 → Core에서 단계 시작을 얻음(예약 `held` 기록 · 점유 · 기대 fence 확인, §8.3) → 적용 → 확인 → Core에 결과 보고 | Core 단계 결과 |
| 7 투영 | Console | Core의 단계 결과를 원장에 옮긴다(인스턴스 · Claim · 공급 결과 · Binding · Link) | 원장 |
| 8 시험 | 실행부 · Core | 정의의 적합성 시험 | 어셈블리 Active / Degraded |
| 9 인계 | Core · Console | 리소스 유형 · 용량 · 정의 generation을 Governance에 인계(D-82, 카탈로그 §1) | 인계 기록 |

계획은 불변이다. 요구 추가 · 제거, 엔진 · 서비스 버전 올리기, 등급 변경은 **새 어셈블리 계획**(현재 상태와의 차이)으로 하고 같은 승인을 다시 받는다.

### 7.3 실패와 보상

- 단계 실패는 테넌트 명세 §7.1의 구분을 따른다.

| 실패한 단계 | 처리 |
|---|---|
| ①② 서비스 켜기 · 인스턴스(Provisioning) | Blocked. 재개 또는 취소(보상) |
| ③④⑤ 발급 · 받을 곳 준비 · 인도(Binding) | 실패한 단계만 같은 계획 안에서 다시 시도(같은 멱등 키), 3회 실패하면 Blocked |
| ⑥ 초기화(Initializing) | 그 구성요소만 다시 초기화(같은 계획, 멱등 단계). 3회 실패하면 Blocked |
| 적합성 시험(Verifying) | Initializing으로 되돌리고 보고. 3회 실패하면 Blocked |

- 이미 끝난 단계의 결과는 원장에 남는다. 다시 시도는 같은 단계 멱등 키(§7.7)로만 한다.
- **재개:** 같은 계획을 이어서 실행한다. 이 계획이 점유한 대상은 다른 계획이 바꿀 수 없으므로, 이 계획이 스스로 올린 fence는 충돌이 아니다(§8.3). 점유하지 않은 대상(예: 공용 인스턴스의 남은 여유)이 바뀌어 단계 시작이 거절되면 그때만 새 계획을 만든다.
- **취소(보상):** 끝난 단계를 역순으로 되돌리되 **접근만** 거둔다. 인도 철회(Secret 삭제 · 네트워크 허용 철회) → 역할 비활성 · 세션 종료 → Claim 해제 → 이 계획이 새로 만든 인스턴스는 정지(SGCluster 삭제, PV만 남음). 데이터는 지우지 않는다(AF-7). 테넌트 명세 §7.1의 "단계 롤백(Claim 회수)"은 이 보상을 뜻한다.
- **되돌리기도 단계다.** 되돌리기는 성공 경로와 같은 규칙을 따른다: 단계마다 대상을 **다시 점유**하고, 그 대상의 **지금 fence**를 기대 값으로 삼아 시작한다(§8.3). 공용 인스턴스처럼 성공 경로에서 이미 놓은 대상을 다른 계획이 점유 중이면 CompensationWaiting으로 기다리고 강행하지 않는다. 기다리는 동안 이 계획이 만든 접속 Secret은 엔진이 아직 없으므로(⑥ 전) 쓰이지 않거나, 엔진이 있으면 1a 동결과 같은 방식으로 새 쓰기를 먼저 막는다.
- **고르지 않은 대안:** 되돌릴 수 있는 동안 공용 인스턴스 점유를 계속 쥐는 방법도 있다. 그러면 그 인스턴스를 쓰는 다른 발급이 이 계획이 끝날 때까지 모두 막히므로 택하지 않는다.
- 결과가 `unknown`이면 RecoveryRequired로 두고 보상도 하지 않는다(AF-10). 예약과 점유는 유지하고, 시간으로 풀리지 않는다.
- 실행부가 적용에 성공했지만 보고가 끊기면, 실행부는 표식(ConfigMap)으로 같은 operation을 이어 확인 · 보고한다. Core가 기록했는데 Console 투영이 끊기면 Console이 Core의 기록을 다시 읽어 이어 간다(MODULE-EXECUTOR §3과 같다).

### 7.4 인도 (Binding · Link)

- **형태:** 엔진 namespace에 Secret `<어셈블리>-<구성요소>-<요구>`(host · port · database · username · password · sslmode · CA). 엔진 materializer profile이 env로 연결한다.
- **자격 묶음(⑤):** 다음을 한 단계로 묶는다.
  1. 실행부가 비밀번호(무작위 32바이트)를 메모리에서 만든다.
  2. 엔진 namespace의 접속 Secret에 쓴다(원문이 남는 유일한 곳).
  3. 같은 비밀번호의 **SCRAM-SHA-256 검증값**을 계산해, SGScript 항목 `ALTER ROLE <쓰는 쪽> WITH LOGIN CONNECTION LIMIT n PASSWORD '<검증값>'`을 더한다. PostgreSQL은 이미 해시된 SCRAM 값을 그대로 받는다. 그래서 SGScript 본문 · 상태 · 실패 메시지에도 원문은 없다.
  4. 적용 확인 뒤 Binding · Link를 기록한다.
- **자격 세대:** 자격 묶음은 시도마다 **세대 번호 g**를 쓴다. 접속 Secret의 주석 `opensphere.io/osr-credential-generation=g`, SGScript 자격 항목의 판(`version`) g, Binding의 `credentialGeneration` g가 같은 값이다. Core는 묶음 단계의 시도마다 시도 번호와 g를 기록하고, 웹훅은 자격 쓰기를 **operation · 단계 · 시도 번호 · g**가 모두 Core 기록과 맞을 때만 통과시킨다(§9.3). 그래서 옛 시도의 늦은 재전송은 거절된다.
- **자격 항목은 하나(보조 장치):** 자격 문장은 Claim마다 **고정된 `id` 하나**에 두고, 세대가 바뀔 때 같은 항목의 본문과 판만 g+1로 바꾼다. 이것은 대기 중인 판이 둘로 늘지 않게 하는 보조 장치일 뿐이다. 같은 `id`라도 operator가 **이미 읽어 실행 중인 g**가 사라지는 것은 아니며, StackGres의 직렬 실행 · 재시도 · 장애 후 재개 순서는 아직 실증되지 않았다. 그래서 순서는 아래 규칙으로 지킨다.
- **이어서 확인과 새 세대의 구분:**
  - 자격 묶음이 아닌 단계는 §8.3의 "이어서 확인"을 그대로 쓴다.
  - 자격 묶음은 원문이 실행부 메모리에만 있으므로, **같은 실행부가 같은 시도 안에서**만 이어서 확인할 수 있다. 실행부가 재시작했거나 다른 실행부가 이어 받으면 이어서 확인은 불가능하고, 새 세대로 간다.
  - 새 세대 g+1은 **시도 g가 닫히고(§9.3의 닫기 순서), 판 g의 실행이 끝났다고 확정된 뒤에만** 시작한다. 웹훅은 그 확정이 Core에 기록되지 않았으면 판 g+1로 바꾸는 쓰기를 거절한다.
  - **끝났다고 확정되는 경우:** ⓐ `status.managedSql`에 판 g의 항목이 완료 또는 실패로 나타남. ⓑ 판 g가 **적용되지 않았음이 증명됨**: Core의 영속 판정 기록(§9.3)에 판 g로의 쓰기 허용이 없음, 또는 허용은 있으나 시도 g를 닫은 뒤 읽은 SGScript 객체의 판이 g가 아니고(g 이전 판 그대로) **그 객체의 resourceVersion을 전제조건으로 판 g+1 쓰기가 성공함**. 판 g 쓰기는 그 이전 resourceVersion을 전제로 보냈으므로, g+1이 저장된 뒤에는 저장될 수 없다(§9.3 낙관적 잠금). 시간이 지났다는 것만으로는 증명으로 보지 않는다.
  - **기다리는 경우:** 판 g가 진행 중으로 나타나거나, 객체의 판은 g인데 status에 아직 결과가 없으면 기다린다. 정해진 시간을 넘기면 RecoveryRequired로 멈춘다.
  - **판단할 수 없는 경우:** 판정 기록 · API 객체 · status 가운데 하나라도 읽을 수 없거나 서로 맞지 않으면 미적용으로 단정하지 않고 `unknown`(RecoveryRequired)으로 둔다.
  - g+1: 새 비밀번호 → 접속 Secret 갱신(주석 g+1) → SGScript 자격 항목 판 g+1 → 확인.
- **엔진 설치 전 일치 확인:** ⑥으로 넘어가기 전에 실행부는 ① Secret 갱신 응답의 세대 주석이 g이고 ② SGScript 판 g가 성공했으며 ③ **메모리에 있는 원문으로 그 로그인 역할에 실제로 접속**되는지 확인한다. 셋이 모두 맞아야 Binding을 g로 기록하고 ⑥을 시작한다. 이를 위해 자격 묶음 동안만 실행부 → 인스턴스 5432 허용을 둔다(Link와 별도의 단계 범위 NetworkPolicy, 단계가 끝나면 지운다).
- 엔진(⑥)이 아직 없으므로 새 세대로 가도 끊길 사용자가 없다. ⑥ 뒤의 자격 변경은 회전(아래)으로만 한다.
- **남기지 않는 것:** 원문은 원장 · Core · Console · 로그 · 결과 보고에 남기지 않는다(보고에는 Secret의 이름 · UID · resourceVersion만 싣고 내용이나 그 digest는 싣지 않는다). 검증값은 SGScript 본문에 남는다. 32바이트 무작위 비밀번호의 검증값으로는 원문을 되찾을 수 없다고 보고 받아들인 위험이며, SGScript를 읽을 수 있는 주체도 운영자 · 실행부로 한정한다.
- **쓰기 주체와 범위:** 실행부. ④단계에서 실행부가 붙인 인도 허용 표시가 가리키는 namespace의, 계획이 적은 Secret 이름 하나만 쓸 수 있다(§9.2).
- **네트워크:** 연결 객체에서 "엔진 namespace의 그 워크로드 → 인스턴스 5432"만 허용하는 정책을 양쪽 namespace에 만든다(T-5).
- **로그인 역할 둘:** Claim마다 로그인 역할 `<역할>_a` · `<역할>_b`(같은 NOLOGIN 소유 역할의 멤버)를 둔다. 쓰는 쪽은 `LOGIN CONNECTION LIMIT n`, 쉬는 쪽은 `CONNECTION LIMIT 0`이다. 0은 새 연결을 막고 열린 세션은 끊지 않는다. 화면과 선언 설명은 이 한도를 "평소 n, 비밀번호를 바꾸는 동안 최대 2n"으로 적는다.
- **회전:** ① 쉬는 쪽에 새 비밀번호(검증값), `LOGIN`, 한도 n → ② Secret을 새 쪽으로 갱신 → ③ 엔진 재시작 · 접속 확인 → ④ 옛 쪽 한도 0(새 연결 차단, 열린 세션은 자연히 줄어듦) → ⑤ 정해진 시간 뒤 옛 쪽 `NOLOGIN` · 남은 세션 종료. **①~④ 사이에는 두 역할의 한도 합이 2n이다.** 회전 밖에서는 합이 n이고, 회전 중의 n만큼 더 큰 몫은 §9.1의 회전 여유로 예산에 잡는다. 회전 때문에 엔진이 끊기지 않게 하려고 받아들인 것이다. Link가 수행하며, 한 인스턴스에서 동시에 하나의 회전만 한다(테넌트 명세 §9.3).
- **폐기:** 두 로그인 역할 `NOLOGIN` · 세션 종료 · Secret 삭제를 각각 확인한다.
- KMS 참조(`kms://…`)는 trust 어셈블리가 생긴 뒤 같은 Link 안에서 바꾼다.

### 7.5 해체 (역순, 단계마다 확인)

| 단계 | 하는 일 | 확인 | 실패 시 |
|---|---|---|---|
| 1 결정 | 해체 계획 승인. Governance에 새 배분 차단 통지, 기존 배분 회수 확인 | 인계 기록 갱신 | 멈춤 |
| 1a 동결 | 새 쓰기를 막고 기존 세션을 정리(테넌트 명세 §10의 2단계) | 엔진 읽기 전용 · 세션 정리 | 멈춤 |
| 1b 반출 확인 | 반출이 필요한 데이터의 반출 완료 기록을 확인(같은 §10의 3단계). 반출하지 않기로 했다면 그 결정 기록 | 기록 | 멈춤 |
| 2 엔진 정지 | 엔진 워크로드 제거 | Pod 0 | 멈춤, Blocked |
| 3 인도 철회 | Secret 삭제, 네트워크 허용 철회 | 객체 없음 | 멈춤 |
| 4 접근 폐기 | 역할 `NOLOGIN` → 그 역할의 세션 종료 → 확인 | 활성 세션 0 | 멈춤 |
| 5 Claim 해제 | Claim · Binding · Link 해제 기록, DB는 `released`로 보존 | 원장 | — |
| 5a 보존 기록 | 남길 데이터의 대응을 원장에 기록: 원래 인스턴스 이름 · UID, PVC · PV 이름, DB 이름, PostgreSQL 판, StackGres 판, 저장 클래스와 회수 정책, 암호화 키 참조(있으면) | 기록 | 멈춤 |
| 6 인스턴스 정지 | **이 어셈블리 계획이 만든 인스턴스만**, 다른 살아 있는 Claim이 없을 때 SGCluster 삭제. StackGres가 PVC를 지우고 Retain PV만 남는다(격리에서 확인한 StackGres 1.19 · `backbone-longhorn` 동작) | SGCluster · PVC 없음, PV Released, 5a 기록과 PV 일치 | 멈춤 |
| 7 서비스 | 다른 소유자가 없으면 "내릴 수 있음"으로 표시만 한다. 자동으로 내리지 않는다 | — | — |

- **보존과 복구는 다르다.** PV가 남는다는 것은 데이터가 지워지지 않았다는 뜻일 뿐, 되살릴 수 있다는 뜻이 아니다. 해체가 끝나면 상태를 **"데이터 보존 확인, 복원 미검증"**으로 적는다. 복원은 백업 · 복원 설계에서 정하고 검증한다(§11.3 Q10).
- 해체 후 같은 이름으로 다시 만들어도 **새 빈 볼륨**이다. 남은 PV를 다시 붙이는 일은 운영자 절차다.
- **해체 범위는 소유로 정한다.** 원장의 `owner = assembly:<어셈블리 UID>`인 자원, 곧 처음 설치 계획과 그 뒤의 변경 계획이 이 어셈블리를 위해 만든 **누적 소유 자원**(인스턴스 · Claim · 공급 결과 · Binding · Link · 엔진 설치본)이 대상이다. **빌려 쓴 자원**(공용 인스턴스 · 수동 인스턴스 · 다른 소유자의 서비스)은 대상이 아니다. 빌린 인스턴스에서는 이 어셈블리의 Claim만 해제하고(접근 회수 · DB 보존), 인스턴스는 그대로 둔다.
- 해체 계획은 대상 목록을 화면에 펼쳐 보여 주고 승인받는다. 데이터를 가진 인스턴스를 자동으로 지우는 기능으로 넓혀 읽지 않는다.
- **보존 데이터의 용량:** Claim을 해제해 `released`가 된 DB와 Released PV는 영구 삭제(D-33) 전까지 저장 공간을 차지한다. 장부는 그 용량을 **보존 중**으로 계속 세고 여유로 돌려주지 않는다. 6단계로 인스턴스를 지워 PV만 남은 경우, 인스턴스 수는 돌려주되 볼륨 크기는 저장 장부의 보존 중 몫으로 남긴다.
- 영구 삭제(남은 DB · PV 파기)는 D-33의 결정이다. 어셈블리 해체 승인에 포함하지 않는다.

### 7.6 Governance 인계

- 인계하는 것: 리소스 유형(카탈로그 §2), 용량, 어셈블리 정의 generation, 활성 조건(Active일 때만 새 배분 가능).
- 어셈블리가 Degraded면 새 배분을 막고 기존 배분은 유지한다. 해체 결정 시 새 배분을 막고, 기존 배분은 Governance가 회수한 뒤 해체 2단계로 간다.

### 7.7 계획 스키마의 필수 항목 (`opensphere.osr-assembly-plan/v1`)

| 항목 | 내용 |
|---|---|
| 식별 | 계획 ID, 어셈블리 이름 · UID · 정의 generation, 계획 generation, 이전 계획(대체한 것) |
| 잠금 파일 | §5.3 전체(정의 · 서비스 · 엔진 · 설치 허용 범위 · 렌더러 digest, 선택값, 대상별 fence) |
| 예약 · 점유 | 예약 ID, 항목별 몫(회전 여유 포함), 점유할 대상 목록 |
| 단계 | 단계 ID, 종류(①~⑥ · 시험), 의존 단계 ID, 대상(설치본 ID · 인스턴스 이름 · 이미 있는 대상은 UID), **대상별 기대 fence**(이 계획의 앞 단계가 올릴 몫을 미리 셈한 값), 만들 객체 목록(apiVersion · kind · namespace · name), Claim ID · Binding ID · Link ID, **멱등 키 = 계획 ID + 단계 ID** |
| 승인 | 승인 기록 참조(계획 digest · 예약 ID). 사람 정보 · 코드는 담지 않는다 |
| 영수증 | 단계마다 Core 결과(activated · refused · unknown)와 실행부 보고 digest. 최종 영수증은 모든 단계 결과의 digest |

Claim · 공급 결과 · Binding · Link는 원장에서 ID로 서로를 가리킨다: Link(구성요소 → Claim) → Claim(요구, 계획 단계) → 공급 결과(인스턴스 UID, DB · 역할 이름) → Binding(주소, Secret namespace · 이름 · UID).

## 8. 수동 경로와 함께 쓰기

### 8.1 소유와 보호

| | 수동(Fabric 화면) | 서비스 요청(v0.8, 실증) | 자동(어셈블리) |
|---|---|---|---|
| 만드는 사람 | 관리자, MFA 코드 | 관리자가 서비스(예: Keycloak 서버) 만들기를 승인, MFA 한 번 | 어셈블리 계획 승인 |
| 원장 `owner` | `admin:<계정 UID>` | `instance:<모듈>/<서버 이름>`(그 요청이 만든 Claim, 그리고 요청이 새로 만든 인스턴스) | `assembly:<어셈블리 UID>`(이름이 아니라 UID. 같은 이름으로 다시 설치해도 섞이지 않는다) |
| `shared` 표시 | 관리자가 켤 수 있다(공용 인스턴스) | 없음. 요청이 만든 인스턴스는 그 서비스 **전용**(다른 발급 거절) | 없음 |
| 지우기 | Fabric 화면에서. **살아 있는 Claim이 하나라도 있으면 거절**(AF-6) | Claim은 그 서비스를 지우는 요청으로만 해제. 전용 인스턴스는 서비스를 지운 뒤 **데이터와 함께 남고** 관리자 소유로 돌아온다(지우기는 관리자가 따로) | 어셈블리 해체로만 |
| 화면 | Fabric → PostgreSQL 목록에 둘 다 보이고 소유자 · 사용 중인 Claim 수 열로 구분 | 소유자 열에 "<서비스> <이름> 전용", 서비스 화면에 운영 DB 이름 | 어셈블리 화면에서 자기 자원 |

### 8.2 예약

- 원장에 설치본별 **용량 장부**를 둔다: 인스턴스 수, 인스턴스별 발급 수 · 연결 예산 · 볼륨.
- 수동 인스턴스 계획과 어셈블리 계획 모두 같은 장부를 쓴다. 원장(Console DB)과 Core 승인 기록(Core DB)은 다른 DB이므로 한 트랜잭션으로 묶지 않는다. **예약의 최종 상태는 Core가 정한다.**
  1. Console이 원장에 예약 `pending`(계획 digest, 만료 10분)을 만들고, 같은 예약 ID를 Core에 `open`으로 등록한다. 장부가 모자라면 여기서 거절하고 코드를 묻지 않는다. 10분은 승인을 기다리는 시간에만 적용된다.
  2. **Core에서 예약은 `open` → `approved` 또는 `open` → `closed` 가운데 하나로만 바뀐다.** 승인은 `open`이고 만료 전(Core 시계)일 때만 `approved`로 만든다. 닫기는 `open`일 때만 `closed`로 만든다. 두 전이는 같은 행에 대한 한 트랜잭션이라 둘 다 성립할 수 없다.
  3. **만료 처리:** Console의 만료 처리기는 예약을 직접 풀지 않는다. Core에 닫기를 요청하고, Core가 `closed`를 확인해 준 뒤에만 원장의 용량을 돌려준다. Core가 `approved`라고 답하면 4로 간다. **Core에 닿지 못하거나 답이 불분명하면 아무것도 풀지 않는다**(조회 실패를 "승인 없음"으로 보지 않는다).
  4. Console이 Core의 `approved`를 읽어 원장 예약을 `held`로 바꾸고, Core에 "held"를 기록한다(멱등). 끊기면 Core 기록을 다시 읽어 이어 간다.
  5. **`held`에는 만료 시각이 없다.** 설치가 10분을 넘어도, Blocked여도, RecoveryRequired여도 시간으로 풀리지 않는다. 풀리는 것은 Succeeded(실제 사용으로 바뀜) · Cancelled(되돌리기가 끝난 뒤) · 운영자가 RecoveryRequired를 정리하며 명시적으로 푼 경우뿐이다.

- **(v0.8 실증, Q15)** 여러 단계의 요청은 승인 직후 **모든 단계의 예약**을 원장 `held` → Core `held`로 한 번에 기록한다(위 4를 단계마다가 아니라 요청 전체에). 그래서 이어 가는 쪽(§20.2 R7)은 Core에 쓰지 않는다. 앞 단계가 실패해 뒤 단계를 하지 않으면 그 단계의 예약은 Core의 시작 거절 뒤에 닫힌다.

### 8.3 실행 직전 재검사

- **점유:** Core는 대상(설치본 · 인스턴스 · Claim)마다 fence와 점유 계획 ID를 갖는다. 승인할 때 계획이 **바꾸는 모든 대상**을 한 트랜잭션에서 점유한다. 공용 인스턴스도 발급 때 그 SGCluster(`managedSql`)를 바꾸므로 점유 대상이다. 이미 다른 계획이 점유한 대상이 있으면 승인하지 않는다(그 계획이 놓을 때까지 기다리거나 새 계획).
- **놓기:** 그 대상을 바꾸는 이 계획의 마지막 단계가 `activated`로 끝나면 그 대상을 놓는다(공용 인스턴스는 발급 · 인도가 끝나면 바로 풀린다). Blocked · RecoveryRequired인 동안 아직 남은 단계가 바꿀 대상은 계속 점유한다. 계획이 Cancelled가 되거나 운영자가 RecoveryRequired를 정리하면 모두 놓는다. **놓은 대상을 되돌리기가 다시 바꿔야 하면 다시 점유한다**(§7.3). 성공 경로만 보고 놓은 뒤에는 그 대상을 건드리지 않는다고 가정하지 않는다.
- **기대 fence:** 계획은 단계마다 대상별 기대 fence를 미리 셈해 둔다(해석 때 읽은 값 + 이 계획의 앞 단계가 그 대상을 바꾼 횟수). 이 계획이 스스로 올린 fence는 충돌이 아니다.
- **(v0.8 실증) 같은 대상을 바꾸는 단계 사이의 넘겨주기:** 승인할 때 그 대상은 **앞 단계만** 점유한다. 앞 단계가 `activated`로 끝나면 대상은 그 대상을 바꾸는 **다음 단계**로 넘어가고, 다음 단계의 기대 fence는 앞 단계가 남긴 값이 된다. 단, 다음 단계가 앞 단계 시작 때의 fence를 기대하고 있었을 때만이다. 그사이 다른 계획이 바꿨다면 넘기지 않고 다음 단계는 낡은 계획으로 거절된다. 기대 fence를 미리 셈하는 위 규칙과 결과는 같다. 실증 구현은 넘겨줄 때 기대 값을 옮기는 방식이다(Core 015 `p7.group_supply_hold` · `p7.executor_complete`).
- **(v0.8 실증) 승인의 유효 시간:** 묶음 승인 뒤 각 단계는 승인이 유효할 때만 시작한다. 남은 단계의 유효 시간은 **직전 단계가 끝난 때부터 20분**이다. 인스턴스 생성처럼 몇 분 걸리는 단계 뒤에도 끊기지 않게 하려는 것이다. 승인되고 시작하지 못한 채 유효 시간이 지난 단계는 다시 시작하지 않는다. 그 요청은 **멈춤**(`osr_group_approval_lapsed`)이고, 앞 단계가 만든 것은 남는다(§20.2 R6).
- **단계 시작:** 실행부는 Core의 시작 경로(지금 `executor_start`)로 다음을 원자적으로 얻는다: 예약 `held` 기록이 있음 · 대상을 이 계획이 점유 중 · 대상 fence가 그 단계의 기대 값 · 같은 단계가 아직 끝나지 않음. 통과하면 시작을 기록하고, 단계가 끝날 때 대상 fence를 올린다.
- **이어서 확인과 다시 실행은 다르다.**
  - *이어서 확인:* 시작은 기록됐지만 결과가 없는 단계(보고 유실)를 같은 멱등 키로 다시 시작하면, Core는 새 시작을 기록하지 않고 "이어서 확인"을 돌려준다. 실행부는 표식으로 그 단계의 적용 결과를 확인해 보고만 한다.
  - *다시 실행:* `refused`로 끝난 단계(§7.3의 3회 재시도)는 fence를 올리지 않았으므로 같은 기대 fence로 다시 시작한다. Core는 시도 번호를 하나 올려 기록한다(멱등 키 = 계획 ID + 단계 ID, 시도 번호는 영수증에만).
  - fence는 단계가 `activated`로 끝날 때만 오른다.
- **단계 판정은 두 층이다.** API 서버가 객체를 저장했다는 것은 그 효과가 생겼다는 뜻이 아니다. SGScript가 저장돼도 SQL은 아직 실행되지 않았을 수 있고, SGCluster가 저장돼도 DB는 아직 준비되지 않았을 수 있다.
  - **1층 · 객체별 API 결과:** 실행부는 객체마다 결과를 표식(ConfigMap)과 Core 보고에 남긴다. 웹훅의 거절은 그 요청 하나의 거절이고 앞서 저장된 요청을 되돌리지 않는다.
    - *거절:* API 서버가 admission 거절을 확실히 돌려준 요청. 그 객체는 바뀌지 않았다.
    - *저장:* API 서버가 저장된 객체를 돌려준 요청.
    - *모름:* 시간 초과 · 연결 끊김 · 응답 유실. 저장됐는지 알 수 없다.
  - **2층 · 단계 효과 확인:** 1층이 모두 *저장*이면, 그 단계의 **필수 효과**를 확인한다. 단계마다 필수 효과를 계획에 적는다. 예: 인스턴스 생성 = SGCluster Ready와 설치 허용 범위의 `verification`; 발급 = 이번 판의 역할 항목 · DB 검사 항목 B가 `status.managedSql`에서 성공, 임시 멤버십 회수 확인; 자격 묶음 = §7.4의 일치 확인(세대 주석 · 판 g 성공 · 실제 로그인); 받을 곳 준비 = RoleBinding · 허용 표시 · NetworkPolicy가 저장된 내용 그대로 있음.
    - *실행 중:* 효과가 아직 나타나지 않음. 기다린다.
    - *성공:* 필수 효과가 모두 확인됨.
    - *실패:* 효과 쪽에서 확정된 실패(SQL 항목 실패, `osr_conflict`, 로그인 거부 등).
    - *모름:* 정해진 시간 안에 성공도 실패도 확정되지 않음.
  - **단계 결과:**
    - `activated` = 1층이 모두 *저장*이고 2층이 *성공*.
    - `refused` = 1층에 *거절*이 있고 *모름*이 없음(일부 저장 포함), 또는 2층이 *실패*. 다시 실행할 때 일반 객체는 같은 렌더링을 다시 적용해 맞춘다.
    - **SQL 항목의 다시 실행:** StackGres가 같은 `id` · 같은 판의 **실패한** 항목을 다시 실행하는지는 아직 모른다(`retryOnError` 조건 포함). 같은 렌더링을 다시 적용해도 아무 일도 일어나지 않을 수 있다. 기본 가정은 **다시 실행할 때 그 항목의 판을 올리는 것**이고, 웹훅은 판 올리기를 새 시도 번호와 묶어서만 허용한다. 첫 실증 시험(§10)의 결과로 이 가정을 확정하거나 고친다.
    - `unknown` = 1층에 *모름*이 있거나 2층이 *모름*. AF-10대로 다시 실행 · 점유 해제 · 보상을 하지 않는다.
  - **fence를 올리고 점유를 놓는 것은 `activated`일 때만이다.** 저장만 되고 효과가 확인되지 않은 단계에서는 하지 않는다.
- **거절:** 조건이 하나라도 맞지 않으면 `refused`(StalePlan · NotHolder · ReservationNotHeld)로 보고한다. Console이 넘기는 값은 믿지 않는다(MODULE-EXECUTOR §3).
- 원장 전체 번호로 막지 않으므로 서로 다른 대상을 바꾸는 계획끼리는 부딪치지 않는다. 공용 인스턴스의 남은 여유(발급 수 · 연결 예산 · 볼륨)는 점유와 별개로 장부 예약이 지킨다.

## 9. 한도와 실행부 권한

### 9.1 실제로 지키는 한도

| 한도 | 어떻게 지키나 | v0.3 |
|---|---|---|
| 인스턴스 수 | 예약 + 설치 허용 범위의 `max` + 실행부 재검사 | 지킨다 |
| 인스턴스 볼륨 | SGCluster 볼륨 크기(PVC). 크기 = max(등급 기본값, 그 인스턴스를 쓰는 Claim `sizeGiB` 합 × 1.2), 설치 허용 범위의 상한 안. 합이 상한을 넘으면 해석 단계에서 거절 | 지킨다(인스턴스 전체) |
| 인스턴스당 발급 수 | 예약 + 실행부 재검사 | 지킨다 |
| Claim의 동시 연결 수(평소 n, 회전 중 최대 2n) | 쓰는 쪽 로그인 역할 `CONNECTION LIMIT n`, 쉬는 쪽 0(§7.4). 회전 밖에서는 합 n, 회전 중에는 최대 2n. 선언 · 화면 · 장부가 모두 이 뜻으로 쓴다. PostgreSQL은 이 한도를 새 연결에서 **근사적으로** 집행하고(같은 순간의 연결은 넘치지 않는 쪽으로 둘 다 거절될 수 있다), superuser와 이미 열린 세션에는 적용하지 않는다. 그래서 Claim 역할은 superuser가 아니다 | 지킨다(새 연결 기준, 근사) |
| 인스턴스 연결 예산 | `max_connections` ≥ Σ(Claim n) + 회전 여유(그 인스턴스 Claim n 가운데 최대값, 한 번에 회전 하나) + 운영 몫(`superuser_reserved_connections`, StackGres · Patroni · 감시 연결). 예약 장부가 이 식으로 남은 몫을 셈한다 | 지킨다 |
| 보존 중인 데이터 | `released` DB와 Released PV의 크기를 영구 삭제 전까지 저장 장부의 "보존 중"으로 센다(§7.5) | 지킨다 |
| **DB별 저장량** | PostgreSQL에 DB 단위 크기 제한이 없다. PVC 크기는 DB별 한도가 아니다 | **제공하지 않는다(Q8).** 요구의 `sizeGiB`는 인스턴스 볼륨 합산에만 쓰고, 화면에 "DB별 저장 한도 없음"으로 적는다. DB별 한도가 필요하면 `dedicated`를 쓴다 |

### 9.2 발급 · 인도의 권한 경계

v0.1의 "발급 도우미"(인스턴스마다 도는 별도 워크로드)는 버린다. 지금 배치 규칙(`provider.stackgres-pg` 0.3.0)은 Deployment · StatefulSet을 금지하고, 그 워크로드가 관리 자격을 갖게 되기 때문이다. 대신 **StackGres가 이미 가진 기능**을 쓰고, 모자란 부분만 좁게 더한다.

**발급(인스턴스 namespace 안)**

SGScript는 관리 비밀번호를 숨겨 주지만, 그대로 두면 **관리 권한을 대신 실행시키는 통로**가 된다. 실행부가 아무 SQL이나 SGScript에 넣을 수 있다면 superuser 권한으로 실행되고, PostgreSQL superuser는 `COPY … PROGRAM` 같은 문장으로 DB Pod 안에서 OS 명령까지 실행할 수 있다. 실행부 자신의 템플릿 검사는 정상 코드의 실수를 줄일 뿐, 실행부가 변조된 경우의 경계가 아니다. 그래서 다음 네 겹으로 한다.

| 겹 | 내용 |
|---|---|
| 1. 실행 역할 | Claim용 SGScript 항목은 superuser가 아니라 **발급 전용 역할 `osr_provisioner`**로 실행한다(항목의 `user`). 이 역할은 superuser · 복제 · `pg_execute_server_program` 같은 권한이 없다. PostgreSQL 16 이후 `CREATEROLE` 역할은 **자기가 만든 역할만** 다룰 수 있으므로, 기존 역할(superuser · StackGres 역할)을 바꾸지 못한다. 필요한 권한은 아래 표다. `osr_provisioner`는 **인스턴스를 만들 때(②) 또는 도입할 때(§6.3)** 그 인스턴스의 첫 관리 스크립트로 StackGres 운영자가 superuser로 한 번 만든다. 그 뒤의 발급 항목은 모두 이 역할로 실행한다 |
| 2. 문장 꼴 | SQL은 **SGScript 본문(`script`)에 그대로** 둔다. 비밀번호 원문이 아니라 검증값만 들어가므로 숨길 필요가 없다(§7.4). `scriptFrom`(Secret · ConfigMap 참조)은 쓰지 않는다 |
| 3. 경계 정책(실행부 밖) | API 서버의 ValidatingAdmissionPolicy가 실행부의 SGScript 쓰기를 검사한다: 이름은 `<인스턴스>-claim-<Claim ID>`, 모든 항목의 `user`는 `osr_provisioner`, `database`는 고정 값, `scriptFrom` 없음, **각 항목의 `script`는 허용된 문장 꼴(정규식, 전체 일치) 가운데 하나**이고 그 안의 식별자는 그 Claim ID 접두어를 가져야 한다. 자격 항목(고정 `id`)을 뺀 기존 항목의 본문은 고칠 수 없고 새 항목만 더할 수 있다. 자격 항목은 판이 커질 때만, 자격 문장 꼴 안에서만 바뀐다. SGCluster 쪽은 실행부가 `managedSql.scripts`에 **같은 namespace의 `<그 인스턴스>-claim-*` SGScript와 그 인스턴스의 준비 SGScript만** 걸 수 있게 한다. 그래서 다른 인스턴스를 지정하거나 승인 뒤에 문장을 바꾸는 일이 API 서버에서 거절된다.<br>**준비 스크립트의 좁은 예외:** 이름이 정확히 `<인스턴스>-osr-bootstrap`이고, 본문이 Backbone이 고정한 준비 텍스트와 **정확히 같고**(경계 정책 안에 그 텍스트의 SHA-256을 둔다), CREATE만(만든 뒤 UPDATE 불가), 그 namespace에 하나뿐인 SGScript에 한해 `user`를 superuser로 허용한다. **다시 시도할 때** 실행부는 서버 측 적용(UPDATE로 평가돼 거절된다)을 쓰지 않고 CREATE만 시도한다. "이미 있음"이 나오면 다시 쓰지 않고, 객체를 읽어 본문 해시가 고정 값과 같은지 확인한다. 같으면 저장된 것으로 보고, 다르면 RecoveryRequired다. 이 예외를 통과해도 웹훅의 승인 대조(인스턴스 생성 또는 도입 단계가 시작됨)를 따로 통과해야 한다. 웹훅의 승인이 경계 정책의 거절을 풀지 않는다 |
| 4. 승인 대조(적용 전) | 실행부가 보내는 SGScript · SGCluster(`managedSql`) · Secret 쓰기를 포함한 **모든 쓰기**를 승인 대조 웹훅(§9.3)이 Core의 승인 계획과 대조한다. 그 단계가 만들기로 승인된 Claim · 객체 이름 · 문장(검증값 자리 제외)이 아니면 API 서버가 거절한다. Console의 사후 대조는 남기되, 이제는 경계가 아니라 drift 탐지(누가 실행부 밖에서 바꾼 것을 찾기)다 |

- **남는 위험:** 실행부가 변조돼도 승인되지 않은 Claim · 문장은 웹훅이 거절한다. 남는 것은 ① Core 자체가 뚫려 승인 기록이 위조되는 경우(Core는 MFA 승인의 기록자이며 이 명세의 신뢰 근거다), ② 웹훅 구성을 바꿀 수 있는 클러스터 관리자다. 실행부는 웹훅 구성과 경계 정책을 바꿀 권한이 없다.
- **관리용 Secret 보호:** 실행부의 인스턴스 namespace Secret 권한은 create · delete로 줄이고 get · list · update를 뺀다. 경계 정책은 실행부가 만드는 Secret에 실행부 표식(`opensphere.io/osr-managed-by=executor`)을 요구하고, 그 표식이 없는 Secret(StackGres가 만든 superuser Secret 등)의 고치기 · 지우기를 거절한다. v0.3에서는 SQL Secret이 없으므로, 인스턴스 namespace에서 실행부가 만드는 Secret은 설치 때 필요한 것(설치 허용 범위가 정한 수)뿐이다.
- **지금 운영의 상태:** 지금 운영의 설치 허용 범위 0.3.0은 실행부에 그 namespace Secret의 **get · create · update**를 준다. StackGres는 superuser Secret을 같은 namespace에 만들므로, **지금 실행부는 PostgreSQL superuser 비밀번호를 읽을 수 있다.** 발급 기능과 상관없이 먼저 고친다(§10 AF-I0).

**발급 역할에 필요한 SQL 권한 (PostgreSQL 17, 시험으로 증명할 것)**

먼저 사실을 적는다. `osr_provisioner`는 인스턴스마다 하나이고, 그 인스턴스에서 **자기가 만든 모든 Claim 역할에 ADMIN**을 갖는다. ADMIN이면 스스로 그 역할의 멤버가 될 수 있으므로, 이 역할은 **그 인스턴스 안의 모든 관리 Claim에 닿을 수 있다.** DB 역할만으로 Claim 사이를 가를 수는 없다. 그래서 조건을 둘로 나눈다.

| 조건 | 무엇이 보장하나 |
|---|---|
| 기존의 무관한 역할(superuser · StackGres 역할 · 도입 전 역할)에 닿지 못함 | **PostgreSQL**: `CREATEROLE`은 자기가 만든 역할만 다룬다(16 이후). superuser · 복제 · `pg_execute_server_program` 권한 없음 |
| 이 발급 역할이 만든 **다른 Claim**에 닿지 않음 | **웹훅**(§9.3): 각 SGScript 문장이 그 단계의 Claim 식별자만 대상으로 하는지 적용 전에 강제한다 |
| 상시로 남는 접근을 줄임(보조 장치) | `createrole_self_grant`를 **쓰지 않는다**. 상시로는 ADMIN만 있고 SET · INHERIT 멤버십은 없다. 필요한 멤버십은 각 스크립트 안에서 받고 같은 스크립트 끝에서 회수한다 |

| 동작 | 필요한 것 | 스크립트 안에서 얻는 방법 |
|---|---|---|
| 역할 만들기 · 표식 달기 · `LOGIN` · `CONNECTION LIMIT` · `PASSWORD` · 멤버 넣기 | `CREATEROLE`, 그 역할에 대한 ADMIN | 상시 권한(자기가 만든 역할의 ADMIN은 자동) |
| `CREATE DATABASE … OWNER <소유 역할>` | `CREATEDB`, 소유 역할로 SET ROLE 할 수 있는 멤버십 | 항목 시작에 `GRANT <소유 역할> TO osr_provisioner WITH SET TRUE, INHERIT FALSE GRANTED BY osr_provisioner`, 끝에 같은 grantor로 `REVOKE`. `CREATE DATABASE`는 트랜잭션 밖이라 GRANT · CREATE · REVOKE를 각각 항목으로 둔다. `continueOnError`만으로 회수 항목이 반드시 실행된다고 보지 않는다(아래 잔여 정리) |
| DB 표식 달기(`COMMENT ON DATABASE`) | DB 주인(소유 역할)의 권한 | 같은 트랜잭션 안에서 `GRANT … WITH INHERIT TRUE` → `COMMENT` → `REVOKE` |
| 그 역할의 세션 종료(`pg_terminate_backend`) | 끝낼 세션 역할의 권한(superuser 세션은 불가) | 같은 트랜잭션 안에서 그 로그인 역할에 대한 INHERIT 멤버십을 받고 회수 |
| 하지 못해야 하는 것 | superuser 만들기 · 기존 역할 바꾸기 · OS 명령 · 기존 무관한 역할의 세션 종료 | 시험에서 각각 거절을 확인 |

- **grantor 기준 회수:** PostgreSQL 16 이후 같은 역할 쌍의 멤버십은 grantor마다 따로 기록된다. 발급 역할이 Claim 역할을 만들 때 생긴 ADMIN 멤버십(grantor = 준비 스크립트를 실행한 superuser)과, 스크립트 안에서 스스로 받은 임시 멤버십(grantor = `osr_provisioner`)은 다른 행이다. 회수는 `GRANTED BY osr_provisioner`로 **임시 행만** 지운다. ADMIN 행은 건드리지 않는다.
- **끝난 뒤의 정확한 상태:** 발급 단계가 끝나면 `pg_auth_members`에서 `member = osr_provisioner`인 Claim 역할 멤버십은 Claim 역할마다 **정확히 한 행**이고, 그 행은 `admin_option = true`, `inherit_option = false`, `set_option = false`, grantor는 준비 superuser다. 2층 효과 확인(§8.3)이 이 상태를 검사한다.
- **잔여 정리(지금 Claim 범위):** GRANT 뒤 장애로 회수 항목이 실행되지 않을 수 있다. 그래서 모든 발급 단계의 첫 항목은 grantor가 `osr_provisioner`이고 **대상 역할이 지금 단계의 Claim에 속한**(Claim 표식과 식별자 접두어로 정한다) 남은 멤버십만 회수한다. 다른 Claim의 임시 멤버십은 건드리지 않는다. 그 Claim의 SGScript가 비동기로 진행 중일 수 있기 때문이다. 인스턴스 전체의 잔여 정리가 필요하면, 대상 Claim 목록을 적고 그 인스턴스와 모든 대상 Claim을 점유하는 **별도 단계**로 선언해 승인받는다. 잔여가 정리되지 않으면 그 단계는 시작하지 않는다.
- 위 표와 grantor 동작은 PostgreSQL 16 이후 규칙에서 나온 **추정**이다. 첫 제한 검증에서 생성 · 인도 · 회전 · 회수 전 과정을 이 역할로 실행하고, 각 단계 뒤 `pg_auth_members`를 확인하는 SQL 시험으로 증명한다.
- **권한이 모자라면 superuser로 되돌리지 않는다.** 그 경우 발급 방식을 다시 설계한다.

**멱등과 소유 확인(DB · 역할)**

StackGres는 항목을 `id` · `version`으로 기록해 한 번만 실행하지만, 문장이 성공한 뒤 기록 전에 장애가 나면 다시 실행되어 "이미 있음"이 날 수 있다. 존재만 보고 성공으로 치면 다른 소유자의 DB를 잘못 채택할 수 있다. 그래서 다음과 같이 한다.

| 항목 | 내용 |
|---|---|
| 표식 | 만드는 모든 역할 · DB에 `COMMENT ON … IS 'opensphere:claim=<Claim ID>'`를 단다. 역할은 만드는 같은 DO 블록 안에서 단다. DB는 아래 B에서 단다 |
| 역할 | DO 블록: 역할이 없으면 만들고 표식을 단다. 있으면 표식이 이 Claim이고 속성(LOGIN 여부 · superuser 아님 · 소유 역할 멤버십)이 기대와 같을 때만 통과하고, 다르면 `RAISE EXCEPTION 'osr_conflict'` |
| DB | 소유 역할은 DB보다 먼저, 표식과 함께 만들어진다. 그래서 **"이 Claim의 표식을 단 소유 역할이 주인인 DB"**를 생성 증거로 삼는다. A(트랜잭션 없음): `CREATE DATABASE … OWNER <소유 역할>`. B(트랜잭션, A 다음): ① DB가 없으면 실패 ② 주인이 이 Claim의 표식을 단 소유 역할이 아니면 `RAISE EXCEPTION 'osr_conflict'` ③ 주인이 맞고 표식이 없으면(A 직후 장애) 표식을 단다 ④ 표식이 이 Claim이면 통과, 다른 Claim이면 `osr_conflict`. 그 SGScript는 `continueOnError: true`로 두어 A의 "이미 있음"이 B를 막지 않게 한다 |
| 판정 | 실행부는 SGCluster `status.managedSql`에서 **역할 항목과 검사 항목 B가 이번 판(version)으로 성공했는지**로 단계 성공을 판정한다. A의 실패는 B가 통과하면 무시한다. B가 `osr_conflict`면 그 단계는 `refused`(ConflictingObject)이고, 계획은 RecoveryRequired로 **격리**된다: 그 DB를 채택하지 않고, 지우지도 않으며, 운영자가 주인과 내용을 확인한 뒤 Claim 이름을 바꿔 새 계획을 만들거나 그 DB를 다른 절차로 정리한다 |

- 실패 상태(`failure`)에는 SQL 오류 문구가 실린다. 문장에 원문 비밀번호가 없으므로 노출되지 않는다.

**인도(엔진 namespace에 Secret 쓰기)**

Kubernetes RBAC은 "어떤 표시가 붙은 namespace에만"이나 "이 이름으로만 만들기"를 표현하지 못한다(create에는 resourceNames가 적용되지 않는다). 그래서 세 겹으로 한다.

| 겹 | 내용 |
|---|---|
| RoleBinding(namespace마다) | ④단계에서 실행부가 그 엔진 namespace에만 RoleBinding을 만들어, 운영자가 적용한 ClusterRole `osr-binding-writer`(secrets: create · update · delete. **get · list · watch 없음**)를 자기에게 묶는다. 실행부가 묶을 수 있는 ClusterRole 이름 목록에 `osr-binding-writer`를 더한다(지금은 `osr-profile-*`만) |
| 허용 표시 | ④단계에서 실행부가 namespace에 라벨 `opensphere.io/osr-binding-target=true`와 주석 `opensphere.io/osr-binding-allow=<Secret 이름 목록>`을 붙인다. 이 라벨 · 주석을 바꿀 수 있는 것은 실행부뿐이고(경계 정책), 실행부는 승인된 계획의 ④단계에서만 바꾼다 |
| 경계 정책(ValidatingAdmissionPolicy) | 실행부의 Secret 쓰기는 ① 대상 namespace에 그 라벨이 있고 ② Secret 이름이 그 namespace 주석의 목록에 있고(CEL의 `namespaceObject`로 주석을 읽는다. **아직 확인 전이며 구현 근거가 아니다.** 클러스터는 Kubernetes 1.37이고 격리에서 확인한다. 안 되면 paramRef로 넘긴 허용 목록 객체를 쓴다) ③ 새로 만들 때 라벨 `opensphere.io/osr-binding=<Claim ID>`를 달고 ④ 고치거나 지울 때는 기존 객체(`oldObject`)에 그 라벨이 있을 때만 통과한다. 별도 정책이 **실행부 밖의 누구도 이 라벨을 단 Secret을 만들거나 그 라벨을 붙이지 못하게** 막는다. 그래서 그 라벨은 실행부가 만든 Secret이라는 표시가 되고, 실행부는 남이 만든 Secret을 고치거나 덮어쓸 수 없다 |

- 실행부는 엔진 namespace의 Secret을 **읽을 수 없다**(get · list 없음). 다만 update 응답은 저장된 Secret 전체를 돌려주므로, 실행부가 볼 수 있는 것은 위 경계 정책으로 고칠 수 있는 Secret, 곧 자기 라벨이 붙은(자기가 만든) Secret의 내용뿐이다. 그 응답도 로그 · 보고에 남기지 않는다.
- **경계 시험(첫 납품에 포함):**
  - 노출: 실행부 · Console · Core 로그와 Core 결과 보고, SGScript 본문 · 상태에 비밀번호 원문이 없는지
  - Secret: 실행부가 엔진 namespace의 다른 Secret을 get · list · update하면, 인스턴스 namespace의 superuser Secret을 get · update · delete하면, 허용 목록 밖 이름 · 라벨 없는 namespace에 쓰면 모두 거절되는지
  - SQL: 꼴 밖의 문장(예: `COPY … PROGRAM`, `ALTER ROLE … SUPERUSER`, 세미콜론으로 이어 붙인 문장), `user`를 superuser로 바꾼 항목, `scriptFrom` 항목, 다른 인스턴스 이름의 SGScript, 다른 인스턴스에 거는 `managedSql`, 승인 뒤 기존 항목 본문 고치기가 모두 API 서버에서 거절되는지
  - 승인 대조: §9.3의 시험 전부, 그리고 실행부 밖에서 바꾼 SGScript를 사후 대조가 drift로 찾는지
- **격리에서 먼저 확인할 StackGres 1.19 동작:** SGScript 항목의 `user`로 지정한 비superuser 역할 실행, `continueOnError` 아래 A 실패 뒤 B 실행, 재실행 조건(판이 바뀔 때), `status.managedSql`의 항목별 성공 · 실패 보고, 항목을 빼도 이미 실행한 효과가 남는지. 운영 클러스터의 CRD에 `user` · `script` · `scriptFrom` · `version` · `wrapInTransaction` · `retryOnError` · `continueOnError` · `status.managedSql…failure` 필드가 있는 것은 확인했다(2026-11-20). 동작이 기대와 다르면 발급 방식을 다시 정한다.
- 이 권한은 서명된 설치 허용 범위 개정과 운영자가 적용하는 ClusterRole · 경계 정책 개정으로만 생긴다. 실행부가 스스로 만들지 않는다(MODULE-EXECUTOR §4).

### 9.3 승인 대조 웹훅 (소유자 결정 2026-11-20)

경계 정책(VAP)은 요청 객체만 보고 Core에 물어볼 수 없다. 그래서 "승인된 계획의 이 단계가 이 객체를 **이 내용으로** 바꾸는가"는 웹훅이 Core에 물어 판정한다. 대상은 SQL만이 아니라 **실행부의 모든 쓰기**다. 그래서 지금 운영 중인 서비스 설치 · 인스턴스 만들기 경로도 함께 닫힌다.

| 항목 | 내용 |
|---|---|
| 구성 | ValidatingWebhookConfiguration `osr-executor-admission`과 그 서비스(Core 이미지의 실행 모드 `executor-admission`, `os-backbone-system`, 복제 2). Backbone 구성요소이며 Backbone 갱신 경로(kubectl 수동 갱신)로만 바뀐다 |
| 범위 | `matchConditions`: 요청자가 실행부 ServiceAccount. 실행부가 쓰는 모든 종류(Namespace · RoleBinding · NetworkPolicy · ConfigMap · Secret · 설치 허용 범위의 리소스 · SGScript · SGCluster)의 admission 동작 **CREATE · UPDATE · DELETE**. PATCH와 서버 측 적용은 API 서버에서 UPDATE로 평가된다(시험으로 확인) |
| 요청의 표시 | 만들기 · 바꾸기 요청의 객체에는 주석 `opensphere.io/osr-operation` · `osr-step` · `osr-attempt`(자격 쓰기는 `osr-credential-generation`도)를 단다. 이것은 **지금 요청의 권한 주장**이다. 객체를 처음 만든 이력은 따로 `opensphere.io/osr-created-by=<operation>/<단계>`로 남기고, 이후 요청이 이 이력 주석을 바꾸면 거절한다 |
| 만들기 · 바꾸기 판정 | 웹훅은 Core의 전용 경로(웹훅 서비스 토큰)에 묻는다: 그 operation의 그 단계 · 시도가 **지금 시작돼 끝나지 않았고**(§8.3), 객체(종류 · namespace · 이름)가 그 단계의 객체 목록에 있으며, **최종 객체의 보안 관련 필드가 승인된 렌더링과 같은가.** 승인할 때 Core는 계획의 객체마다 렌더링을 정해진 방식으로 정규화해 지문을 기록한다. 웹훅은 요청 객체에서 **허용 차이 목록**만 지운 뒤 같은 방식으로 지문을 내어 비교한다 |
| 허용 차이 목록 | `metadata`의 서버 관리 필드(uid · resourceVersion · generation · creationTimestamp · managedFields), `status`, 종류마다 정한 서버 기본값 필드 목록(예: Service의 clusterIP). 그 밖의 차이는 모두 거절한다. RoleBinding의 주체 · NetworkPolicy의 허용 대상 · SGCluster의 설정 · Secret의 키 목록이 다르면 거절된다 |
| 실행 중에 생기는 필드 | 승인 때 값을 알 수 없는 필드는 **형식 규칙**으로만 본다: 접속 Secret의 `password`(길이 · 문자 집합), SCRAM 검증값(`SCRAM-SHA-256$4096:…` 꼴), 세대 주석. 이 필드는 operation · 단계 · 시도 번호 · 세대 g가 Core 기록과 모두 맞을 때만 허용한다 |
| 삭제 판정 | 삭제는 객체의 옛 주석으로 판정하지 **않는다.** 웹훅은 삭제 요청의 대상 UID(`oldObject`)로 Core에 "지금 시작된 단계 가운데 이 UID를 지우기로 승인된 단계가 있는가"를 묻는다. 계획은 지울 객체를 UID로 적고, 실행부는 삭제 요청에 UID · resourceVersion 전제조건(`preconditions`)을 붙인다. 그래서 해체 · 취소 같은 새 operation도, 주석이 없는 도입 객체(`main`)도 같은 규칙으로 지울 수 있고, 옛 주석을 덮어쓰는 우회가 필요 없다 |
| 판정의 영속화 · 배타 | 웹훅은 허용을 돌려주기 **전에** Core에 판정(operation · 단계 · 시도 · 세대 · 객체 · 동작 · 렌더링 지문 · 시각 · admission 요청 UID)을 영속 기록하고, 기록이 성공했을 때만 허용한다. 기록에 실패하면 거절한다. **시도가 열려 있는지 확인하는 것과 허용 기록을 저장하는 것은 Core의 한 트랜잭션이며, 그 트랜잭션은 시도 행을 잠근다**(`SELECT … FOR UPDATE`). 시도 닫기도 같은 행을 잠그고 상태를 바꾼다. 그래서 웹훅이 "열림"을 읽은 직후 시도가 닫히고 뒤늦게 허용 기록이 저장되는 경합은 일어나지 않는다: 닫기가 먼저면 허용 트랜잭션이 "닫힘"을 보고 거절하고, 허용이 먼저면 닫기는 그 허용 기록을 본다. 허용 기록이 없으면 그 쓰기는 API 서버에 저장되지 않았다. 허용 기록이 있다고 저장됐다는 뜻은 아니다 |
| 시도 닫기 · 늦은 쓰기 | 시도를 닫을 때(재시작 · 중단 · 다음 세대로 넘어가기 전) ① Core가 시도 행을 잠그고 닫는다(이후 그 시도의 허용은 없음) ② 그 시도에 허용 기록이 있는 객체를 **API 서버에서 읽는다**. 이미 허용된 요청이 아직 저장되지 않았을 수 있으므로, 시간이 지났다는 것만으로 "끝났다"고 보지 않는다. 대신 **실행부의 모든 UPDATE와 서버 측 적용에는 렌더할 때 읽은 `resourceVersion`을 전제조건으로 붙인다**(낙관적 잠금). 그러면 늦게 도착한 옛 쓰기는 그 사이 저장된 새 쓰기를 덮지 못하고 충돌로 거절된다. 다음 시도는 ②에서 읽은 resourceVersion을 전제로 쓴다. 그 쓰기가 성공하면 옛 시도의 쓰기는 이후 저장될 수 없다. 만들기는 `AlreadyExists`가 같은 역할을 한다. API 요청 시간 한도만큼 기다리는 것은 편의일 뿐 증명이 아니며, 어느 쪽으로도 증명할 수 없으면 그 시도의 결과는 `unknown`이다 |
| 실패 시 | `failurePolicy: Fail`. 웹훅이나 Core가 응답하지 않으면 **그 요청**이 거절된다. 이것은 그 요청 하나의 거절이며 단계 전체의 결과가 아니다. 단계 판정은 §8.3의 객체별 결과(거절 · 적용 · 모름)로 한다 |
| Secret 원문의 취급 | 웹훅은 Secret 요청을 받으면 그 안의 원문도 받는다. "웹훅은 비밀번호를 갖지 않는다"는 **저장하지 않고, 로그 · 오류 메시지 · 지표에 남기지 않고, Core에 보내지 않는다**는 뜻이다. Core에는 메타데이터, 키 이름 목록, 형식 판정 결과만 보낸다. 클러스터 감사 정책은 Secret을 메타데이터 수준으로만 기록해야 하며, 이것을 시험 전제로 확인한다 |
| 웹훅 자신의 보호 | 실행부는 `admissionregistration` 객체와 웹훅 서비스 · 그 namespace에 쓸 권한이 없다. 경계 정책도 그대로 둔다(웹훅과 경계 정책은 서로 다른 겹이고, 둘 다 통과해야 한다) |
| 독립 복구 경로 | Core나 웹훅이 오래 멈춰 실행부 쓰기가 모두 막히면, 복구는 **클러스터 운영자의 비상 절차**(기준선 O-6, break-glass)로 다음 순서로만 한다. ① **실행부를 먼저 멈춘다**(실행부 Deployment 복제 0, 실행부 ServiceAccount의 RoleBinding 임시 회수). ② 운영자 신원으로 Core · 웹훅을 복구한다. 이 동안 실행부 쓰기는 없다. ③ 웹훅이 정상 판정하는지 시험 요청으로 검증한다. ④ 실행부를 되살리고, 멈춰 있던 계획은 §8.3 · §7.4의 재개 규칙으로 이어 간다. **웹훅을 끈 채 실행부 쓰기를 계속 허용하는 경로는 두지 않는다**(그러면 승인 경계가 실제로 풀린다). 실행부는 이 절차의 어떤 권한도 얻을 수 없다(admissionregistration · 자기 Deployment · RBAC 권한 없음). 모든 조치는 기록한다 |
| 시험 | 승인 계획 밖 객체 · 다른 단계 · 끝난 단계 · 옛 시도 번호 · 옛 자격 세대의 재전송 · 이력 주석 바꾸기 · **같은 이름의 내용 변조**(RoleBinding 주체, NetworkPolicy 허용 대상, SGCluster 설정, Secret 키) · **새 operation의 삭제**(승인된 UID는 통과, 아니면 거절) · **중간 요청 실패**(앞 요청 적용 · 뒤 요청 거절 → 단계 `refused`, 응답 유실 → `unknown`) · **준비 스크립트 예외**(정확한 텍스트만 통과, 한 글자 다르면 거절, 웹훅 승인 없으면 거절) · PATCH · 서버 측 적용이 UPDATE로 평가되는지 · 웹훅 정지 중 쓰기 거절 · **Core 판정 기록 실패 시 거절** · **시도 닫기와 허용의 경합(닫기 직전 · 직후에 들어온 요청)** · **resourceVersion 전제조건으로 늦은 옛 쓰기가 거절되는지** · 준비 스크립트 재시도(이미 있고 같으면 확인만) |

## 10. 지금 구현에서 바뀌는 것 (OpenSphere-Backbone)

| 단계 | 내용 | 기존 위치 |
|---|---|---|
| AF-I0 | **지금 운영의 위험 먼저:** 설치 허용 범위 0.3.x에서 실행부의 Secret get · update를 빼고(create · delete만), 표식 없는 Secret 고치기 · 지우기를 막는 경계 정책을 더한다. 2026-11-20 운영에서 읽기 전용으로 확인: 실행부 계정은 `os-backbone-mod-provider-postgres`의 Secret get · update가 yes이고, 그 namespace에 StackGres superuser 자격 Secret `main`이 있다. 운영 반영은 소유자 확인 | 배치 규칙 0.3.0, 실행부 경계 정책 |
| AF-W | 승인 대조 웹훅(§9.3): Core 판정 경로(렌더링 지문 · 삭제 UID · 시도 번호 · 세대), 웹훅 실행 모드, 실행부 쓰기 주석과 객체별 결과 기록, ValidatingWebhookConfiguration, 비상 절차 문서. 지금의 설치 · 인스턴스 경로에 먼저 적용하고 시험한다 | Core, 실행부, Backbone 배포 |
| AF-I1 | 원장: `osr.instances`에 `owner` · `plan` · `shared`, 새 표 `osr.claims` · `osr.provisioned` · `osr.bindings` · `osr.links` · `osr.reservations`(pending · held), 해체 보존 기록. Core: 대상별 fence · 점유 | `infra/osr/006-instances.sql` 다음 변경, Core DB 변경 |
| AF-I2 | 등급 카탈로그: `provider.postgres` 디스크립터 `offers.plans`, 렌더러가 등급별 SGInstanceProfile. 수동 인스턴스 만들기 화면에 등급 고르기 | 렌더러, Fabric 화면 |
| AF-I3 | 설치 허용 범위 0.4.0: SGScript, `osr_provisioner` 역할(인스턴스 생성 · 도입 때 생성, §6.3), SGScript · SGCluster `managedSql` · Secret 경계 정책과 준비 스크립트 예외(§9.2), `osr-binding-writer` ClusterRole · 묶을 수 있는 이름 목록, 사후 대조. 먼저 격리에서 SGScript 동작 확인. 등급별 객체 수는 AF-I2 때 더한다 | 배치 규칙 0.3.0, 실행부 경계 정책 |
| AF-I4 | 발급 · 인도(수동 경로 먼저): Fabric 화면 "접속 정보 발급"(`db.connection.issue`) = Claim(owner admin, 목적) → 받을 곳 준비 → SGScript 발급 → 인도 → Binding. 같은 실행부 동작을 어셈블리가 재사용 | 실행부, FABRIC-INSTANCES §7 |
| AF-I5 | 예약(pending · held) · 점유 · 기대 fence · 단계 시작 검사: 수동 인스턴스 계획에도 적용 | Console · Core · 실행부 |
| AF-I6 | 어셈블리 정의 `requires` · 잠금 파일 · 해석기(시험 벡터) · `osr-assembly-plan/v1` · 상태 머신 | OSR 계약, Core |
| AF-I7 | 실행부 단계 실행 · 재개 · 보상 · 해체 | 실행부 |
| AF-I8 | 화면: 어셈블리 계획 검토 → 옆 패널 승인, Fabric 화면 소유자 · 사용 Claim 열, 쓰이는 자원 지우기 막기 | Console |
| AF-I9 | 격리 시험: 만들기 → 시험 → 실패 주입 → 재개 · 취소 → 해체 → 데이터 보존 확인 → 운영 | 격리 환경 |

AF-I1~I5는 어셈블리 없이도 수동 경로를 완성한다(접속 정보 발급, 등급, 예약). 그다음 AF-I6~I9가 자동 경로를 얹는다.

**(v0.8) 서비스 요청 경로는 운영에 들어갔다(2026-11-22).** AF-I6~I8 가운데 "한 요청 = 여러 계획 묶음, MFA 한 번, 단계 순서, 실패 · 만료 뒤 멈춤, 재개(이어 만들기), 서버가 끝까지 잇기"를 공급자 서비스 단위로 먼저 구현했다. 어셈블리 정의의 `requires` · 잠금 파일 · 해석기는 아직이다. 기록은 §20.

- **순서(v0.4):** AF-I0 → AF-W → AF-I1 → AF-I5 → AF-I3(발급 역할 준비 · 인스턴스 도입 포함) → AF-I4 → AF-I2 → AF-I6 → AF-I7 → AF-I8. AF-I4는 AF-W와 AF-I3 없이는 만들 수 없다.
- 사용 중 자원 지우기 막기와 실패 · 재개 · 보존 시험(AF-I9의 내용)은 각 기능을 처음 낼 때 함께 넣는다(마지막에 몰지 않는다).
- **실증 시험 4개(6차 검토, 판단은 문구가 아니라 이 결과로 한다):**
  1. SQL 항목이 실패한 뒤 같은 렌더링을 다시 적용하면 StackGres가 실패 항목을 실제로 다시 실행하는가(같은 `id` · 판, `retryOnError` 켬 · 끔). 아니면 판 올리기가 필요한가(§8.3)
  2. 이전 자격 세대의 실행이 늦어지고 operator가 재시작돼도, 인도된 자격이 옛 세대로 되돌아가지 않는가(§7.4)
  3. GRANT 직후 장애 · 재개 뒤 ADMIN 행은 남고 임시 SET · INHERIT 행만 사라지는가(§9.2)
  4. Core 판정 저장 실패 · 시도 닫기 경합 · API 응답 유실에서 쓰기 허용과 단계 완료 판정이 잘못 나지 않는가(§9.3 · §8.3)
- **첫 작은 납품:** 기존 PostgreSQL 인스턴스 하나 → 목적 · 소유자가 있는 Claim 하나 → DB · 자격 발급(SGScript) → 시험용 소비자 namespace에 인도 → 실제 읽기 · 쓰기 → 접근 회수 → 데이터 보존 확인. 함께 확인할 것: 같은 요청 두 번(멱등), 결과 보고 유실 뒤 재개, **DB 발급 성공 직후 실행부 종료 → 새 실행부가 이전 세대 정리 확인 뒤 새 세대로 인도 재개**, **판 g 실행 지연 → g+1 변경 시도(확정 전이면 거절) → operator 재시작 → 최종 자격 확인, 그리고 엔진 인도 뒤 옛 자격이 다시 적용되지 않는지**, **저장만 되고 효과가 확인되지 않은 단계에서 fence · 점유가 그대로인지**, **GRANT 뒤 장애 → 다음 단계 첫 항목이 지금 Claim의 잔여 멤버십만 정리(다른 Claim의 진행 중 임시 멤버십은 그대로) · 끝난 뒤 `pg_auth_members` 상태**, **실행부를 멈춘 비상 복구 순서**, **자격 묶음의 엔진 설치 전 실제 로그인 확인**, **발급 역할 SQL 권한 시험(§9.2 표 전체와 거절 항목)**, **CREATE DATABASE 직후 장애 → 표식 없는 자기 DB에 표식 달고 이어 감, 남의 DB는 격리**, **§9.3 웹훅 시험 전부(내용 변조 · 새 operation 삭제 · 중간 요청 실패 · 옛 세대 재전송 · 준비 스크립트 예외 포함)**, **멤버십 임시 부여 · 회수 확인**, **SGScript 실행 직후 장애 주입 → 다시 실행 때 표식 · 소유자 확인**, `pending` 만료와 승인이 겹치는 경우(Core 배타 확정), Core에 닿지 못할 때 예약을 풀지 않는지, 취소 때 공용 인스턴스 재점유 대기, 사용 중 인스턴스 지우기 거절, §9.2의 경계 시험. 이것이 통과한 뒤 서비스 자동 켜기와 여러 구성요소의 어셈블리 계획으로 넓힌다.

## 11. 소유자 결정

### 11.1 정해진 것 (2026-11-20)

| ID | 질문 | 결정 | 비고 |
|---|---|---|---|
| Q1 | 발급 자리 | **설치하는 관리자가 고른다.** 정의는 허용 자리와 제안만 적는다(§6.2) | Claude는 `assembly` 기본값을, Codex도 동의했다. 소유자는 정의가 정할 일이 아니라 설치 관리자의 선택이라고 정했다. 화면 제안값으로만 남긴다 |
| Q2 | 꺼진 서비스 켜기 | **어셈블리 계획에 포함**(AF-4) | 단계로 따로 보여 준다 |
| Q11 | 승인 밖 동작을 막는 방법 | **실행부의 모든 쓰기를 API 서버의 승인 대조 웹훅이 Core에 대조한다**(AF-13, §9.3) | 3차 외부 검토의 지적(사후 탐지로는 AF-3을 지키지 못함)에 대한 소유자 결정. 지금의 설치 경로도 함께 닫는다 |
| Q3 | 승인 단위 | **계획 하나에 코드 한 번**(AF-3) | Codex는 보호 동작마다 코드를 권했다. 소유자는 계획 단위를 골랐다. 모든 보호 동작이 승인 화면과 digest에 이름으로 드러나는 것이 조건이다 |
| Q12 | 서비스가 쓰는 Fabric 자원을 누가 마련하는가(2026-11-22, "다시 구현") | **서비스가 스스로 요청한다.** 관리자가 다른 화면에서 연결을 미리 만들어 건네지 않는다. Keycloak이 설치하겠다고 하면 PostgreSQL에 DB를, Samba AD에 디렉터리를 요청하고 공급자가 공급한다 | 처음 구현(관리자가 미리 연결)을 소유자가 되돌렸다. §20.1 |
| Q13 | 공급할 인스턴스가 없을 때(2026-11-22, "이대로 구현") | **같은 요청이 인스턴스부터 만든다.** 기존 인스턴스를 고르거나 새로 만들기를 고른다. 새로 만든 인스턴스는 그 서비스 전용, 서비스를 지워도 데이터와 함께 남아 관리자 소유로 돌아온다. 어느 경우든 운영 DB 이름을 승인 전에 보여 준다 | §20.2 R2 · R3 |
| Q14 | 화면 없이 요청을 잇기 위한 읽기(2026-11-22, Backbone GROUP-PROGRESSION Q1 "연다") | **Console 전용 읽기 토큰으로 Core 읽기 경로 하나**를 연다. 승인 · 예약 · 시작 · 보고 권한은 없다 | §20.2 R7 |
| Q15 | 묶음 예약의 확정 시점(2026-11-22, Backbone GROUP-PROGRESSION Q2 "승인 때 한 번에") | **승인 직후 모든 단계의 예약을 한 번에 `held`** | §8.2 · §20.2 R7 |

### 11.2 권고 (확정 아님, 권고대로 진행 예정)

결정이 아니라 권고다. 소유자가 다르게 정하면 바꾼다.

| ID | 질문 | 권고 |
|---|---|---|
| Q4 | 등급의 소유 | 패키지 서명 카탈로그, 설치 허용 범위와 교집합 |
| Q5 | 해체 시 데이터 | 보존(역할 비활성 · DB released · PV Retain · 보존 기록). 영구 삭제는 D-33. 완료 표현은 "데이터 보존 확인, 복원 미검증" |
| Q6 | 이름 | "배치 규칙" → "설치 허용 범위", "배치"는 발급 자리만(문서 · 화면, 식별자는 유지) |
| Q7 | 어셈블리를 고르는 화면과 권한 | Fabric 공급 · 발급 · 기반 운영 화면은 Configuration 안에 둔다. 어셈블리 구성은 서버에서 **"테넌트 관리자"라는 별도 권한**으로 검사한다. 지금은 그 권한을 Console 관리자에게도 주는 임시 운영이지만, 두 권한을 코드에서 하나로 합치지 않는다. 회사 관리 콘솔(D-82 · D-84)이 생기면 어셈블리 구성 화면을 옮긴다 |
| Q8 | DB별 저장 한도 | 제공하지 않음(§9.1). 필요하면 `dedicated`. 화면은 공용 자리를 고르기 전에 이 사실을 보여 준다 |

### 11.3 소유자가 정할 것

| ID | 질문 | 권고 |
|---|---|---|
| Q9 | 기존 인스턴스의 여유가 모자랄 때 | 멈추고 알린다(자동 확장 없음). 확장은 별도 계획으로 승인 |
| Q10 | 첫 출시의 완료 기준에 실제 복원(남은 PV에서 데이터 되살리기) 성공을 넣을지 | 넣지 않는다. 완료 표현은 "데이터 보존 확인, 복원 미검증". 복원은 백업 · 복원 설계에서 검증 |
| Q16 | 공용 Backbone(Core · Console · 실행부) 반영을 누가 어떻게 하는가(2026-11-22 실증에서 나온 질문, §20.4) | 반영마다 담당 한 명, 후보는 main의 한 커밋, 변경 목록은 운영 `sourceRevision`부터 후보까지의 git 범위에서 기계적으로 뽑고 PR별 작성자 확인, 검증 · 되돌리기 기준을 미리 적고 소유자의 별도 승인. 공급자 등록은 Core 반영과 떼어 낸다(§20.4) |

## 12. 다른 문서에 반영할 것

| 문서 | 내용 | 상태 |
|---|---|---|
| 테넌트·어셈블리 명세 | §7.1 실패 처리(접근 보상), T-6 갈음 범위, §10 해체에 보존 기록과 "복원 미검증" | v0.2와 함께 반영 |
| OSR v0.2 | assembly artifact의 `requires` · 잠금 파일, 디스크립터 `offers`, 설치 허용 범위의 인도 권한 | v0.2와 함께 참조 메모 반영, 계약 · 시험 벡터는 AF-I6 |
| 용어 대응표 | 설치 허용 범위 · 배치 · Claim · 공급 결과 · Binding · Link · 대상 fence · 점유 | v0.2와 함께 반영 |
| OpenSphere-Backbone `MODULE-EXECUTOR.md` | 승인 대조 웹훅(AF-W)과 실행부 쓰기 주석, 지금 0.3.0의 Secret 권한 위험과 AF-I0, 단계 시작 검사(§8.3), SGScript 발급 · `osr_provisioner` · 경계 정책, `osr-binding-writer` | AF-I0 · I3 · I5 구현 때 |
| OpenSphere-Backbone `FABRIC-INSTANCES.md` §7 | "접속 정보 발급"을 AF-I4로 연결 | AF-I4 구현 때 |

## 13. 이 명세가 하지 않는 것

- Governance 배분(사원 · 부서에게 나눠 주기)은 어셈블리 카탈로그와 O-2가 정한다. 이 명세는 어셈블리가 Fabric에서 **받는** 쪽과 인계만 다룬다.
- 백업 · 복원, 남은 PV 재사용, 인스턴스 크기 · 버전 바꾸기의 실행 절차는 별도다(바꾸기 요청은 새 계획으로 받는다는 원칙만 정한다).
- 영역(사원 · 고객) 경계 기술(T-Q2)은 다루지 않는다. 지금은 한 영역으로 본다.
- PostgreSQL 밖의 서비스(RustFS · Valkey · OpenSearch)는 같은 틀을 쓰되, 각 서비스의 발급 템플릿과 한도는 그 패키지에서 정한다.

## 14. v0.1 → v0.2 변경

외부 검토 의견(2026-11-20, 6개)과 그 대조에서 나온 것이다.

| # | 지적 | v0.2 |
|---|---|---|
| 1 | 발급 도우미 권한이 구현 가능한 계약이 아니다. RBAC은 namespace 표시 · 생성 이름을 제한하지 못한다. StackGres 기능을 먼저 보라 | 도우미를 버리고 SGScript로 발급(§9.2). 배치 규칙이 Deployment를 금지한다는 사실도 확인. Secret get 제거, namespace마다 RoleBinding + 허용 표시 + 경계 정책, 노출 방지 시험 |
| 2 | 10분 예약을 모든 단계에서 검사하면 긴 설치가 막힌다. unknown 예약이 만료로 풀리면 안 된다 | `pending`(승인 대기, 10분)과 `held`(시간 만료 없음)를 나눔(§8.2) |
| 3 | 자기 계획의 앞 단계가 바꾼 원장 · fence를 외부 변경으로 오판한다. 원장 전체 번호는 무관한 작업끼리도 막는다 | 대상별 fence · 점유 · 단계별 기대 fence · 같은 단계 재시도 규칙(§8.3) |
| 4 | 로그인 역할 둘의 연결 한도가 합산되지 않는다 | 쉬는 쪽 한도 0, 회전 순서, 인스턴스 연결 예산 식(§7.4 · §9.1) |
| 5 | 보존과 복구 가능성은 다르다 | 보존 기록 단계, "데이터 보존 확인, 복원 미검증", 해체 범위를 이 계획이 만든 것으로 한정(§7.5) |
| 6 | 구현 순서와 계획 단계에 선후 모순이 있다 | I1 → I5 → I3 → I4 → I2 …(§10), 계획에 ④ 받을 곳 준비를 인도 앞에 둠(§6.1) |
| — | 화면과 권한 | 테넌트 관리자 권한을 서버에서 따로 검사(Q7) |
| — | 권고와 결정의 구분 | §11을 결정 · 권고 · 소유자가 정할 것으로 나눔 |

이어서 Codex가 v0.2를 확인했다(2026-11-20). 회전 중 한도 합이 2n이 되는 점, 경계 정책이 namespace 주석을 읽는 방법(`namespaceObject`), update 응답의 노출 범위, `CREATE DATABASE`의 트랜잭션 제약, 승인 직후 만료 경합, 공용 인스턴스 점유와 놓는 시점, 이어서 확인과 다시 실행의 구분, 단계 번호를 바로잡았다.

## 15. v0.2 → v0.3 변경

2차 외부 검토 의견(2026-11-20, 핵심 5 · 추가 4)을 반영했다.

| # | 지적 | v0.3 |
|---|---|---|
| 1 | SGScript는 관리 비밀번호를 숨기지만 관리 권한의 대리 실행 통로다. 실행부의 템플릿 검사는 경계가 아니다. 관리용 Secret의 update · delete도 막아야 한다 | 비superuser 발급 역할 `osr_provisioner`, 검증값만 담은 문장을 SGScript 본문에, **API 서버 경계 정책이 문장 꼴 · 실행 역할 · 대상 인스턴스 · 기존 항목 불변을 검사**, 사후 대조, Secret get · update 제거와 표식 없는 Secret 보호(§9.2). 지금 운영 0.3.0의 superuser Secret 읽기 위험을 AF-I0로 먼저 고침 |
| 2 | 비밀번호를 메모리에만 두면 단계 사이 재개가 안 된다 | 자격 묶음(⑤)으로 모으고, 재시작하면 새로 만든다. ③은 자격 없이 역할 · DB만 만든다(§7.4, AF-12) |
| 3 | 승인과 예약 만료의 경쟁이 남는다. 조회 실패를 승인 없음으로 보면 안 된다 | Core에서 `open → approved | closed`를 배타 전이로, 만료 처리기는 Core의 `closed` 확인 뒤에만 용량을 돌려줌, 조회 실패면 풀지 않음(§8.2) |
| 4 | 공용 인스턴스 점유를 놓은 뒤의 되돌리기가 비어 있다 | 되돌리기도 단계로 대상을 다시 점유 · 지금 fence 확인, 다른 계획이 점유 중이면 CompensationWaiting(§7.1 · §7.3 · §8.3) |
| 5 | SGScript 실행 기록만으로 DB 생성 멱등이 보장되지 않는다 | Claim 표식 · 소유자 · 속성 확인, DB는 만들기 A + 검사 B, 다르면 ConflictingObject로 거절(§9.2) |
| + | `namespaceObject`는 검증 대상 | "확인 전, 구현 근거 아님"으로 명시(§9.2) |
| + | 연결 수 n의 뜻 | 선언 · 화면 · 장부 모두 "평소 n, 회전 중 최대 2n"(§5.1 · §7.4 · §9.1) |
| + | "이 계획이 만든 것만"의 모호함 | 어셈블리 UID의 누적 소유 자원 vs 빌려 쓴 자원(§7.5) |
| + | 보존 DB의 용량 | 영구 삭제 전까지 "보존 중"으로 계속 셈(§7.5 · §9.1) |

## 16. v0.3 → v0.4 변경

3차 외부 검토 의견(2026-11-20, 핵심 5 · 추가 1)과 소유자 결정 Q11을 반영했다.

| # | 지적 | v0.4 |
|---|---|---|
| 1 | 승인되지 않은 SQL을 사후에만 탐지한다. AF-3과 충돌한다 | 실행부의 **모든 쓰기**를 적용 전에 Core에 대조하는 승인 대조 웹훅(AF-13, §9.3, 소유자 결정 Q11). 사후 대조는 drift 탐지로만 남김. 지금의 설치 경로도 함께 닫힘 |
| 2 | 발급 역할을 서비스 켜기 때 만든다고 했지만 그때는 DB 인스턴스가 없다 | 인스턴스를 만드는 ②에서 첫 관리 스크립트로 만든다. 이미 있는 인스턴스는 도입 계획(§6.3). 첫 특권 실행 주체는 StackGres 운영자, 근거는 승인된 계획 |
| 3 | DB에 표식을 붙이는 단계가 없어 생성 직후 장애에 멈춘다 | 생성 증거 = 표식 단 소유 역할이 주인. 표식 없는 자기 DB에는 표식을 달고 이어 가고, 남의 DB는 격리(§9.2) |
| 4 | 자격 재발급이 원자적이지 않다 | 자격 세대 g, 이전 시도 정리 확인 뒤에만 g+1, 같은 실행부 · 같은 시도만 이어서 확인, 엔진 설치 전 실제 로그인으로 일치 확인(§7.4) |
| 5 | 발급 역할의 SQL 권한을 증명해야 한다 | 동작별 필요 권한 표, `createrole_self_grant = 'set, inherit'`, SQL 시험으로 증명, 모자라도 superuser로 되돌리지 않음(§9.2) |
| + | owner가 UID와 이름으로 섞여 있다 | 모두 UID(§8.1) |
| — | AF-I0의 운영 상태가 문서상의 기술이다 | 2026-11-20 운영에서 읽기 전용으로 확인(§10 AF-I0) |

## 17. v0.4 → v0.5 변경

4차 외부 검토 의견(2026-11-20, 핵심 5 · 추가 5)을 반영했다.

| # | 지적 | v0.5 |
|---|---|---|
| 1 | 웹훅이 SQL 밖의 객체는 이름 · 동작만 본다 | 승인 때 렌더링 지문을 Core에 기록하고, 허용 차이 목록만 지운 뒤 보안 관련 필드 전체를 비교. 실행 중 생기는 필드는 형식 규칙과 operation · 단계 · 시도 · 세대 결합(§9.3) |
| 2 | 옛 주석으로 삭제를 판정하면 새 operation의 삭제가 막힌다 | 삭제는 Core의 "이 단계가 지울 UID"로 판정, UID · resourceVersion 전제조건. 생성 이력 주석은 지금 요청의 권한과 분리하고 바꿀 수 없음(§9.3) |
| 3 | 웹훅 장애 = 단계 전체 무변경이 아니다 | 거절은 그 요청 하나. 객체별 결과(거절 · 적용 · 모름)로 단계 판정, 일부 적용은 다시 실행해 맞춤, 모름은 `unknown`(§8.3 · §9.3) |
| 4 | 발급 역할의 권한 표가 스스로 모순 | 발급 역할이 인스턴스 안의 모든 관리 Claim에 닿을 수 있음을 인정. Claim 사이 구분은 웹훅, 무관한 역할 보호는 PostgreSQL. 상시 상속 권한 없앰, 멤버십은 스크립트 안에서 임시로(§9.2) |
| 5 | superuser 준비 스크립트가 경계 정책과 충돌 | 이름 · 고정 텍스트 해시 · CREATE만 · 하나뿐인 좁은 예외. 웹훅 승인과 별개로 둘 다 통과(§9.2 · §6.3) |
| + | admission 동작은 CREATE · UPDATE · DELETE | PATCH · 서버 측 적용은 UPDATE로 평가, 시험(§9.3) |
| + | 웹훅이 Secret 원문을 받는다 | 저장 · 로그 · Core 전달 금지로 정의, 감사 정책 전제(§9.3) |
| + | status에 없는 세대 | 자격 항목은 Claim마다 `id` 하나, 판만 올림. 미적용 확정 규칙(§7.4) |
| + | Core · 웹훅 장애 때 독립 복구 | 운영자 비상 절차만, 실행부는 얻지 못함, 비상 중 쓰기는 사후 재확인(§9.3) |
| + | §10 제목 누락, AF-W 행 열 수 | 바로잡음(§10) |

## 18. v0.5 → v0.6 변경

5차 외부 검토 의견(2026-11-20, 핵심 3 · 구체화 3)을 반영했다. 핵심 ① · ②는 v0.5가 만든 후퇴였다.

| # | 지적 | v0.6 |
|---|---|---|
| 1 | API 저장 성공과 단계 성공이 섞였다(v0.5의 후퇴) | 1층 객체별 API 결과(거절 · 저장 · 모름) + 2층 필수 효과 확인(실행 중 · 성공 · 실패 · 모름). `activated`는 둘 다 통과했을 때만, fence · 점유 해제도 그때만(§8.3) |
| 2 | 같은 SGScript id가 이전 SQL의 종료를 보장하지 않는다(v0.5의 완화) | v0.4 규칙 복원: 판 g의 실행이 끝났거나 미적용이 증명된 뒤에만 g+1. 같은 id는 보조 장치로 강등. 지연 · 재시작 · 인도 뒤 역행 시험(§7.4 · §10) |
| 3 | 감사 기록의 부재만으로 미적용을 확정할 수 없다 | 웹훅은 허용 전에 Core에 판정 영속화(실패하면 거절). 시도 닫기 = 새 허용 차단 → 진행 중 요청 대기 → API 객체 확인. 판단 불가는 `unknown`(§9.3 · §7.4) |
| + | 임시 SQL 권한 회수가 ADMIN까지 지울 수 있다. 장애 시 회수가 안 될 수 있다 | `GRANTED BY osr_provisioner`로 임시 행만 회수, 끝난 뒤 `pg_auth_members` 정확한 상태 명시, 매 발급 단계 첫 항목에서 잔여 정리(§9.2) |
| + | 준비 스크립트 재시도가 UPDATE로 거절된다 | CREATE만 시도, 이미 있으면 본문 해시 확인만(§9.2) |
| + | 웹훅을 끈 채 실행부 쓰기를 허용하는 복구는 경계를 푼다 | 실행부 먼저 정지 → 운영자가 Core · 웹훅 복구 → 검증 → 실행부 재개(§9.3) |

## 19. v0.6 → v0.7 변경

6차 외부 검토 의견(2026-11-20)의 구현 계약 2개와 실증 시험 4개를 넣었다. 검토자는 v0.6을 제한 구현 · 실증의 기준선으로 삼는 데 동의했다. 이 판부터 설계 방향의 반복 개정은 멈추고, 실증 결과로만 고친다.

| # | 지적 | v0.7 |
|---|---|---|
| 1 | 시도 닫기와 허용 판정은 같은 배타 제어를 써야 한다. "요청 한도 + 여유만큼 대기"는 저장 종료의 증명이 아니다 | 시도 확인과 허용 기록을 Core의 한 트랜잭션(시도 행 잠금)으로, 닫기도 같은 잠금으로. 늦은 쓰기는 resourceVersion 전제조건으로 막고 미적용 증명도 그것으로. 대기는 편의, 증명 못 하면 `unknown`(§9.3 · §7.4) |
| 2 | 잔여 멤버십 정리를 지금 Claim 범위로 제한해야 한다 | 지금 단계의 Claim 역할만 정리. 인스턴스 전체 정리는 대상 · 점유 · 승인을 갖춘 별도 단계(§9.2) |
| 시험 | 문구보다 시험으로 판단할 항목 4개 | §10에 명시. SQL 다시 실행은 기본 가정(판 올리기)을 두고 시험 결과로 확정(§8.3) |

## 20. v0.7 → v0.8 변경: 운영 실증 결과 (2026-11-22)

v0.7이 정한 대로 설계 방향은 바꾸지 않고, 운영에서 돌려 본 결과로만 고친다. 실증은 어셈블리 계획이 아니라 공급자 서비스(Keycloak) 단위로 했다. 구현과 운영 기록은 OpenSphere-Backbone `docs/osr/FABRIC-IDENTITY.md` §I-5와 `docs/osr/GROUP-PROGRESSION.md`에 있다.

### 20.1 실증한 경로

- **서비스가 스스로 요청한다(Q12):** Keycloak 서버 만들기 하나가 요청 하나다. 요청은 계획 여러 개의 묶음(`group`: id · step · of · owner)이고, MFA 코드 한 번으로 묶음 전체를 승인하거나 아무것도 승인하지 않는다(AF-3과 같은 단위). 단계는 차례로 돈다.
  - 기존 인스턴스에서 받을 때: PostgreSQL DB 발급 → Samba AD 디렉터리 발급 → Keycloak 서버(3단계).
  - 새 인스턴스부터(Q13): PostgreSQL 인스턴스 생성 → 그 인스턴스에 DB 발급 → 디렉터리 발급 → Keycloak 서버(4단계). §6.1의 "새 인스턴스가 필요하다 → 인스턴스 생성 단계"를 같은 요청 안에서 한 것이다.
  - 지우기: Keycloak 서버 → DB 해제 → 디렉터리 해제.
- **운영 증거(2026-11-22, 요청 `opensphere-auth`):**
  - 1단계: 새 인스턴스 `opensphere-auth-db`를 만들었다(소유자 `instance:provider.keycloak/opensphere-auth`).
  - 2단계: 1단계에서 점유를 넘겨받아 DB `<Claim>_keycloak`을 발급했다. 넘겨주기가 운영 Core 감사에 `osr_group_target_passed`로 남았다.
  - 3·4단계: 결함(§20.3)으로 승인 시간을 넘겨 멈췄다. "이어 만들기"(R6)로 디렉터리와 서버를 만들었다.
  - 서버는 realm을 가져왔고 OIDC discovery가 응답했다. DB와 LDAPS에도 닿았다. 원장에 서버가 쓰는 두 Claim이 기록됐다.
- **이미 v0.7이 정한 것과 맞는 결과:** 승인 때 점유 · 예약(§8.2 · §8.3), 계획이 스스로 올린 fence는 충돌이 아님(§8.3), 실행부의 모든 쓰기를 웹훅이 Core와 대조(AF-13). 이 경로의 모든 쓰기가 웹훅을 통과했다.

### 20.2 이 판에서 규범으로 더한 것

| # | 규칙 | 반영한 곳 |
|---|---|---|
| R1 | 서비스의 요청이 만든 Claim의 소유자는 `instance:<모듈>/<서버 이름>`이다. 그 Claim은 따로 해제할 수 없고, 그 서버를 지우는 요청만 해제한다. 한 번 서버가 쓴 Claim은 다른 서버에 다시 쓰지 않는다 | §8.1 |
| R2 | 공급할 인스턴스가 없거나 관리자가 새로 만들기를 고르면 같은 요청이 인스턴스부터 만든다. 아직 없는 인스턴스에 대한 발급 단계는 **만들어질 인스턴스의 모습**(빈 Claim 목록, 준비 스크립트까지)으로 미리 고정하고, 그 인스턴스를 만드는 앞 단계가 같은 요청에 있을 때만 받는다. 그 사이 그 인스턴스에 다른 계획은 잡히지 않는다 | §6.1 · §8.2 |
| R3 | 요청이 만든 인스턴스는 그 서비스 **전용**이다. 다른 발급은 거절한다. 서비스를 지워 마지막 Claim이 해제되면 인스턴스는 데이터와 함께 남고 관리자 소유로 돌아온다. 운영 DB 이름은 승인 전에 보여 준다(발급 번호가 정해진 계획에서) | §8.1 |
| R4 | 같은 대상을 바꾸는 단계 사이의 점유 넘겨주기와 기대 fence | §8.3 |
| R5 | 남은 단계의 승인 유효 시간은 직전 단계가 끝난 때부터 20분이다 | §8.3 |
| R6 | 승인되고 시작하지 못한 채 유효 시간이 지난 단계는 다시 시작하지 않고, 요청은 **멈춤**이다. 앞 단계가 만든 것은 그 서비스 몫으로 남는다. 같은 서비스의 새 요청은 남은 것을 그대로 쓰고 남은 단계만 한다(**이어 만들기**). 다른 서비스는 그것을 쓰지 못한다. §7.1의 Blocked → 재개를 "새 승인으로 남은 단계"로 실현한 것이다 | §7.1 · §7.3 |
| R7 | 승인된 요청은 **화면 없이 서버가 끝까지 잇는다.** Console 안의 루프(한 곳에서만)가 Console 읽기 토큰(Q14)으로 Core를 읽어 결과를 원장에 기록하고 다음 단계를 실행부에 넘긴다. Core에는 쓰지 않는다(Q15). 기록의 actor는 요청한 관리자이고, 루프가 이어 갔다는 감사를 따로 남긴다 | §8.2 · §8.3 |

### 20.3 실증이 잡은 결함과 교훈

| 결함 | 결과 | 고친 것 |
|---|---|---|
| 묶음 필드를 넣으면서 **묶음이 아닌 인스턴스 계획**의 필수 키에 `group`이 잘못 들어갔다 | 관리자가 서버 화면에서 혼자 만드는 · 지우는 계획이 `invalid plan`으로 거절됐다 | Core 015. 시험 "014에서는 거절 → 015에서 다시 받음" |
| Core 계획 조회를 다시 정의하면서 **앞 판이 더한 필드(실행부 보고 · 시작 시각)를 빠뜨렸다** | 실행부는 발급에 성공했지만 원장이 결과를 기록하지 못했고(`osr_report_invalid`), 요청이 멈췄다 | Core 016. 시험 "015에서는 읽히지 않음 → 016에서 읽힘" |
| 단계 진행이 **열린 화면**의 진행 호출에 달려 있었고, 승인 만료가 "진행 중"으로 보였다 | 고치는 사이 남은 단계의 승인이 지났는데도 화면은 계속 "진행 중"이었다 | R6(멈춤 표시 · 이어 만들기), R7(서버가 잇기) |

- **교훈 1:** 함수를 다시 정의할 때는 **바로 앞 판**을 기준으로 쓴다. 더 이전 판의 본문을 복사하면 그 사이에 더한 것이 사라진다. 시험은 "앞 판에서 하던 것이 여전히 된다"를 확인해야 한다.
- **교훈 2:** 승인 유효 시간이 있는 단계는, 앞 단계가 끝나는 즉시 이어 가는 주체가 서버 쪽에 있어야 한다. 사람의 화면에 기대면 만료와 겹친다.
- **교훈 3:** 모든 상태는 사람에게 구분돼 보여야 한다. "기다림"과 "더는 시작할 수 없음"이 같은 말로 보이면 안 된다.

### 20.4 공용 Backbone 반영과 공급자 등록 (Q16, 제안)

- **일어난 일:** 이 실증을 운영에 반영하는 동안 공용 Core · Console · 실행부를 여러 번 교체했다. 게시 출처 확인(병합 결과 = 시험한 머리)을 맞추려고 main 최신을 합쳤는데, 거기에 다른 개발자의 미반영 변경(OpenSearch 프로파일 스키마 항목)이 들어 있었다. 그 변경이 그 개발자의 검토 없이 함께 운영에 나갔다. 영향은 스키마가 그 프로파일 문서를 읽을 수 있게 된 것뿐이었다(등록 · 설치 없음). 그래도 공용 Core 반영에 남의 변경이 모르게 실리는 구조는 고쳐야 한다.
- **제안:** §11.3 Q16. 핵심은 둘이다.
  1. **반영 단위:** 반영마다 담당 한 명과 git 범위에서 뽑은 변경 목록을 둔다.
  2. **등록과 Core 분리:** 공급자 등록은 Core 반영과 떼어 낸다.
     - 등록 판정(release verdict)이 받아들일 공급 방식(`mechanism`)을 바이너리의 닫힌 목록이 아니라 서명된 검증 맥락이 정하게 한다. 그러면 등록에는 신뢰 · 맥락 적재만 필요하다.
     - 설치 실행부만 공급자별 코드를 갖는다. 실행부가 모르는 방식은 "등록됨 · 설치 불가"로 보인다. 지금도 모르는 방식의 설치는 `osr_mechanism_not_renderable`로 거절된다.
     - 장기적으로는 실행부를 Core와 따로 올린다.

### 20.5 아직 다른 점과 다음

- 묶음은 지금 **공급자 서비스 단위**(Keycloak 서버 하나)다. 어셈블리 계획이 같은 장치(묶음 승인 · 단계 순서 · 넘겨주기 · 멈춤 · 이어 만들기 · 서버가 잇기)를 쓰려면 AF-I6(정의 `requires` · 잠금 파일 · 해석기)이 필요하다.
- 소유자 형식이 둘이다(`assembly:<UID>`, `instance:<모듈>/<이름>`). 어셈블리 안의 서비스가 요청할 때 누구의 것인지(어셈블리인가 그 서버인가)는 AF-I6에서 정한다.
- 묶음 단계 수는 지금 최대 4다. 어셈블리 계획의 단계 DAG에는 그 상한과 순서(현재는 일렬)를 넓혀야 한다.
- 이어 만들기는 지금 "DB를 받은 뒤 멈춘 Keycloak 서버"만 다룬다. 일반 규칙(남은 단계만 새 승인으로)은 R6에 적었고, 구현은 어셈블리 단계와 함께 넓힌다.

