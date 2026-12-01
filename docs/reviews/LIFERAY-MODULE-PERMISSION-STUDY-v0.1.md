# Liferay 모듈 권한 선언 · 등록 · 판 올림 · 제거 소스 조사 v0.1

**날짜:** 2026-12-01
**상태:** 조사(설계 아님). 이 문서로 바뀌는 결정은 없다. OS Govern 등록 · 소유 설계 v0.1의 입력이다.
**근거:** D-135 (4) "청사진의 구체 기술 전에 Liferay의 모듈 권한 선언 · 배포 시 등록 · 판 올림 · 제거 · 다중 회사 처리 · 집행 API를 소스 수준으로 조사한다."
**기준 판:** Liferay Portal CE `7.4.3.120-ga120`(GitHub `liferay/liferay-portal` 태그, 커밋 `d490ee1c4`). 공개 소스와 learn.liferay.com 공식 문서만 읽었다. 설치 · 실행 실증은 하지 않았다.
**작성:** Claude
**앞선 조사:** [OS Govern 역할 · 권한 모델 v0.1](../specs/OS-GOVERN-ROLE-PERMISSION-MODEL-v0.1.md) §1, [OS Govern 제공 프로파일 v0.1](../specs/OS-GOVERN-ASSEMBLY-PROFILES-v0.1.md) §12, [Governance 참고 아키텍처 v0.1](../specs/GOVERNANCE-REFERENCE-ARCHITECTURE-v0.1.md)

**읽는 법**

- 경로는 저장소 루트 기준이다. 전체 링크는 `https://github.com/liferay/liferay-portal/blob/7.4.3.120-ga120/` 뒤에 경로를 붙인다(§13에 주요 파일 링크).
- "~줄"은 근사 줄 번호다. 메서드 이름을 함께 적었다.
- **[코드 해석]** 은 소스를 읽고 추론한 동작이다. 실행해 보지 않았다. **[확인 못 함]** 은 근거를 찾지 못한 것이다.

---

## 0. 핵심 결론

| 질문 | Liferay가 실제로 하는 일(7.4.3.120) |
|---|---|
| 선언 | 모듈 안의 XML(`resource-actions/default.xml`)에 `portlet-resource`(앱 단위)와 `model-resource`(데이터 종류 단위)를 적고, `portlet.properties`의 `resource.actions.configs`가 그 파일을 가리킨다. 서비스 모듈은 매니페스트 머리글 `Liferay-Service: true`가 있어야 읽힌다. |
| 배포 시 등록 | 서비스 번들은 `PortletConfigurationExtender`(BundleTracker), 포틀릿은 `PortletTracker`가 읽는다. 결과는 `ResourceAction`(name, actionId, bitwiseValue) 행이다. **회사 열이 없는 전역 표**다(DB 분할을 켜면 분할마다). VIEW는 항상 비트 1, 나머지는 빈 비트 중 가장 낮은 것. 자원 이름 하나당 64개가 한도다. |
| 판 올림 | 새 행위는 새 비트만 받는다. **기존 역할의 `ResourcePermission` 행은 바뀌지 않는다.** 이미 있는 데이터의 소유자도 새 행위를 받지 않는다. 기본값을 기존 데이터에 퍼뜨리려면 모듈이 UpgradeProcess를 직접 써야 한다. XML에서 지운 행위는 **자동으로 지워지지 않는다**(DB 행과 비트가 남는다). |
| 제거 | 번들을 내려도 `ResourceAction` · `ResourcePermission` 행은 그대로 남는다. 명시적 삭제 API(`removeModelResources` 등)는 런타임 정의 자원(Objects)과 UpgradeProcess만 쓴다. |
| 다중 회사 | 행위 목록은 모든 회사가 공유하고, 허용(`ResourcePermission`)과 역할은 회사별이다. 모듈을 올리면 **모든 회사에** 포틀릿 기본 허용 행이 써진다. 회사별 선택(opt-in)은 없다. 새 회사가 생기면 시스템 역할 · 포틀릿 기본 허용 · `PortalInstanceLifecycleListener` 초기화가 그 회사에 실행된다. |
| 생성 시 | 데이터 하나를 만들 때 서비스가 `addResources` / `addModelResources`를 불러 개별(INDIVIDUAL) 허용 행을 만든다. 소유자는 지원 행위 전부(또는 `owner-defaults`), 사이트 구성원 · 손님은 서비스 문맥이 요청할 때만. 개별 행이 하나도 없으면 판정 자체가 예외다. |
| 집행 | 서비스가 OSGi로 등록된 `ModelResourcePermission`(`model.class.name`) · `PortletResourcePermission`(`resource.name`)을 받아 `check` / `contains`를 부른다. 목록은 Service Builder가 만든 `filterFind*` / `filterCount*`가 인라인 SQL로 **VIEW만** 거른다. |
| 관리 화면 | Roles › Define Permissions 화면은 포틀릿 목록 · 패널 분류 · 등록된 행위 목록으로 만든다. 모듈이 화면 코드를 내지 않아도 자기 포틀릿과 모델 자원이 나타난다. |

---

## 1. 앞선 조사 요약(반복하지 않음)

역할 종류 Regular(1) · Site(2) · Organization(3)과 상수 Provider(4) · Depot(5) · Account(6) · Publications(7), 자원 범위 COMPANY · GROUP · GROUP_TEMPLATE · INDIVIDUAL, 허용의 합산, `ModelResourcePermissionFactory`의 "추가 로직 첫 non-null → 소유자 → 일반 판정" 순서는 [역할 · 권한 모델 v0.1](../specs/OS-GOVERN-ROLE-PERMISSION-MODEL-v0.1.md) §1에 있다. 이 문서는 그 위에서 **모듈이 권한 목록을 가져오고, 그것이 등록 · 갱신 · 제거되는 생애주기**를 본다.

---

## 2. 선언(Q1)

### 2.1 모듈이 선언 파일을 가리키는 방법

| 단계 | 내용 | 근거 |
|---|---|---|
| 파일 위치 | 모듈 클래스패스의 XML. Blogs는 서비스 모듈 `modules/apps/blogs/blogs-service/src/main/resources/resource-actions/default.xml`(모델 자원), 웹 모듈 `modules/apps/blogs/blogs-web/src/main/resources/resource-actions/default.xml`(포틀릿 자원) 두 개 | 두 파일 |
| 가리키기 | 모듈의 `portlet.properties`에 `resource.actions.configs=resource-actions/default.xml` | `blogs-service/src/main/resources/portlet.properties`, `blogs-web/src/main/resources/portlet.properties` |
| 포털 기본값 | `resource.actions.configs=META-INF/resource-actions/default.xml,resource-actions/default.xml` | `portal-impl/src/portal.properties` ~726줄 |
| 서비스 번들 식별 | 매니페스트 머리글 `Liferay-Service: true`인 번들만 `PortletConfigurationExtender`가 읽는다. Blogs 서비스는 `bnd.bnd`에 명시, 웹 모듈 `bnd.bnd`에는 없다 | `portal-kernel/.../module/util/BundleUtil.java` `isLiferayServiceBundle`, `blogs-service/bnd.bnd` |
| 엄격 모드 | `resource.actions.strict.mode.enabled=true`(기본): 포틀릿 자원은 포틀릿이 정의된 웹 모듈에서만, 모델 자원은 서비스 모듈에서만 읽는다 | `portal.properties` ~747줄, `PortletConfigurationExtender.addingBundle`(~63줄)의 `if (!RESOURCE_ACTIONS_STRICT_MODE_ENABLED)` 분기, `PortletTracker.ServiceRegistrations.doConfiguration`(~1617줄) |
| 분할 · 확장 | `<resource file="..."/>`로 다른 파일을 포함한다. 각 파일마다 `-ext.xml` 짝을 자동으로 더 읽는다(덮어쓰기 · 추가용) | `portal-impl/.../security/permission/ResourceActionsImpl.java` `_read`(~1007줄) |

### 2.2 스키마(DTD 7.4.0)

근거: `definitions/liferay-resource-action-mapping_7_4_0.dtd`, 공식 참조 [DTD 7.4.0](https://resources.learn.liferay.com/reference/latest/en/dxp/definitions/liferay-resource-action-mapping_7_4_0.dtd.html).

| 요소 | 뜻 | 처리(ResourceActionsImpl) |
|---|---|---|
| `resource-action-mapping` | 뿌리. `portlet-resource*`, `model-resource*`, `resource*` | — |
| `portlet-resource` › `portlet-name` | 앱(포틀릿) 자체의 권한. 이름은 포틀릿 ID(점 없음) | 포틀릿에는 항상 `ACCESS_IN_CONTROL_PANEL`, `CONFIGURATION`, `PERMISSIONS`, `PREFERENCES`, `VIEW`와(제어판 앱이 아니면) `ADD_TO_PAGE`가 더해진다(`_checkPortletLayoutManagerActions` ~745줄, `_getPortletResourceActions` ~854줄) |
| `model-resource` › `model-name` 또는 `composite-model-name` | 데이터 종류의 권한. 이름은 보통 클래스 이름(점 있음). 합성 이름은 정렬한 클래스 이름을 구분자로 이은 것 | `PERMISSIONS`는 모든 모델 자원에 자동으로 더해진다(`_readModelResources` → `_readResource(..., singleton(PERMISSIONS))` ~1166줄). 이름에 점이 있으면 모델, 없으면 포틀릿으로 구분한다(`getModelNames` · `getPortletNames` ~147 · 274줄) |
| `portlet-ref` › `portlet-name*` | 이 모델 자원이 속한 포틀릿들. 관리 화면에서 그 포틀릿 아래에 모델 자원이 보이는 근거 | 양방향 참조 `_resourceReferences`(~1110줄) |
| `root` | 그 포틀릿의 모든 자원을 담는 "뿌리 모델 자원"(예: `com.liferay.blogs`, `ADD_ENTRY`를 가진 것) | 포틀릿 하나에 뿌리 두 개면 예외(LPS-135983, ~1150줄) |
| `weight` | 권한 화면의 표시 순서(작을수록 위) | 없으면 100(~1162줄) |
| `organization` · `portal` 속성 | 조직 모델 자원 · 포털(회사 전체) 모델 자원 표시 | 포털 모델이면 역할 종류 후보가 Regular로 좁아진다(`_getRoleTypes` ~965줄) |
| `permissions` › `supports` › `action-key*` | 지원 행위 | 64개 넘으면 `ResourceActionsException`(~1251줄) |
| `site-member-defaults`(옛 `community-defaults`) | 사이트 구성원에게 주는 기본 행위 | 다시 읽을 때 지우고 새로 채운다(~1258줄) |
| `guest-defaults` | 손님 기본 행위 | `guest-unsupported`에 든 것은 빠진다(`_checkGuestUnsupportedActions` ~724줄) |
| `guest-unsupported` | 손님에게 **절대** 줄 수 없는 행위. 화면에서 체크 상자가 막힌다 | 포틀릿이면 `CONFIGURATION` · `PERMISSIONS`가 항상 더해진다(~740줄) |
| `owner-defaults` | 만든 사람(소유자) 기본 행위 | 비어 있으면 소유자에게 지원 행위 **전부**(`ResourcePermissionLocalServiceImpl.filterOwnerActions` ~1665줄) |
| `layout-manager` | 페이지 관리자 행위 | 없으면 지원 행위 전부(~1325줄) |
| `resource file` | 외부 파일 포함 | §2.1 |

- 요청서에 있던 **`permissions-attached` 요소는 7.4.0 DTD에 없다.** `definitions/` 와 `portal-impl` · `portal-kernel` 소스에서 그 이름을 찾지 못했다.
- **`supports`는 누적된다.** `_readResource`는 `supports`에 `addAll`만 하고 지우지 않는다(~1249줄). 기본값 요소들은 지우고 다시 채운다. 그래서 XML에서 행위를 빼도 같은 JVM이 살아 있는 동안 메모리 목록에서 빠지지 않는다. **[코드 해석]**

### 2.3 표시 이름

| 대상 | 키 | 해석 순서 | 근거 |
|---|---|---|---|
| 행위 | `action.<ACTION_KEY>` | `LanguageUtil` → 등록된 `ResourceBundleLoader` 목록 → 키 그대로 | `ResourceActionsImpl.getAction`(~86줄), `_ACTION_NAME_PREFIX` |
| 모델 자원 | `model.resource.<이름>` | 같음 | `getModelResource`(~171줄), `_MODEL_RESOURCE_NAME_PREFIX` |

Blogs의 키(`action.ADD_ENTRY=Add Entry`, `model.resource.com.liferay.blogs=Blog Entries`, `model.resource.com.liferay.blogs.model.BlogsEntry=Blogs Entry`)는 Blogs 모듈이 아니라 공용 언어 모듈 `modules/apps/portal-language/portal-language-lang/src/main/resources/content/Language_en.properties`(~304 · 11058줄)에 있다. 모듈이 자기 번들로 낼 수도 있다(ResourceBundleLoader 경로).

### 2.4 예: Blogs 선언

| 자원 | 종류 | 지원 | 사이트 구성원 기본 | 손님 기본 | 손님 금지 |
|---|---|---|---|---|---|
| `com_liferay_blogs_web_portlet_BlogsAdminPortlet` | 포틀릿 | ACCESS_IN_CONTROL_PANEL, CONFIGURATION, VIEW | VIEW | VIEW | ACCESS_IN_CONTROL_PANEL, CONFIGURATION |
| `com_liferay_blogs_web_portlet_BlogsPortlet` | 포틀릿 | ADD_PORTLET_DISPLAY_TEMPLATE, ADD_TO_PAGE, CONFIGURATION, VIEW | VIEW | VIEW | ADD_PORTLET_DISPLAY_TEMPLATE, CONFIGURATION |
| `com.liferay.blogs`(root, weight 1) | 모델(뿌리) | ADD_ENTRY, PERMISSIONS, SUBSCRIBE | SUBSCRIBE | (없음) | ADD_ENTRY, PERMISSIONS, SUBSCRIBE |
| `com.liferay.blogs.model.BlogsEntry`(weight 2) | 모델 | ADD_DISCUSSION, DELETE, DELETE_DISCUSSION, PERMISSIONS, UPDATE, UPDATE_DISCUSSION, VIEW | ADD_DISCUSSION, VIEW | ADD_DISCUSSION, VIEW | DELETE, DELETE_DISCUSSION, PERMISSIONS, UPDATE, UPDATE_DISCUSSION |

"만들기" 행위(`ADD_ENTRY`)는 만들 대상(`BlogsEntry`)이 아니라 **담는 쪽(뿌리 모델 자원)** 에 있다. 뿌리 자원은 그룹(사이트) ID를 primKey로 검사한다(§8.2).

---

## 3. 배포 시 등록(Q2)

### 3.1 누가 언제 읽는가

| 경로 | 시점 | 하는 일 | 근거 |
|---|---|---|---|
| 기동 | 포털 시작 · DB 업그레이더 | `ResourceAction` 전 행을 메모리 지도로 올리고(`checkResourceActions()`), 포털 코어의 설정 파일을 읽는다 | `portal-impl/.../events/StartupHelperUtil.java` `initResourceActions`, `ResourceActionLocalServiceImpl.checkResourceActions()`(~75줄), `DBUpgrader._checkClassNamesAndResourceActions` |
| 서비스 번들 | 번들이 ACTIVE가 될 때 | `Liferay-Service: true` 번들의 `portlet.properties`를 읽어 모델 자원을 등록. 파일 URL 시각이 지난번과 같으면 메모리만 채우고 DB 확인은 건너뛴다 | `modules/apps/portal/portal-spring-extender-impl/.../PortletConfigurationExtender.java` `activate`(BundleTracker, `Bundle.ACTIVE`), `addingBundle`(~63줄), `_isUpToDate`(~159줄) |
| 포틀릿 | 포틀릿 OSGi 서비스가 등록될 때 | 포틀릿 자원을 읽어 DB 확인 → **회사마다** 포틀릿을 배치하고 기본 허용을 쓴다 | `modules/apps/static/portal-osgi-web/portal-osgi-web-portlet-tracker/.../PortletTracker.java` `addingService` → `_resourceActions.populatePortletResource`(~460줄) → `_deployPortlet`(~1335줄) → `PortletLocalServiceImpl.deployRemotePortlet` → `_deployRemotePortlet`(~2671줄) → `checkPortlet` |
| 런타임 정의 | Object 정의 게시, 행위 추가 | 템플릿 XML을 채워 문서로 등록 | `modules/apps/object/object-service/.../ObjectDefinitionResourcePermissionUtil.java` `populateResourceActions`, 템플릿 `object-service/src/main/resources/resource-actions/resource-actions.xml.tpl` |
| 코드 생성 | 번역 모듈 활성화 | 언어마다 모델 자원을 만들어 등록 | `modules/apps/translation/translation-service/.../TranslationResourceActionsActivator.java` |

`populateModelResources` · `populatePortletResource(s)`는 모두 마지막에 `_checkResourceActions(actionIds, name)`를 부르고, 이것이 `DBPartitionUtil.forEachCompanyId(... resourceActionLocalService.checkResourceActions(name, actionIds))`를 실행한다(`ResourceActionsImpl` ~756줄).

### 3.2 무엇을 저장하는가

```
create table ResourceAction (
  mvccVersion LONG default 0 not null,
  resourceActionId LONG not null primary key,
  name VARCHAR(255) null,        -- 자원 이름(포틀릿 ID 또는 모델 클래스 이름)
  actionId VARCHAR(75) null,     -- 행위 키
  bitwiseValue LONG              -- 이 자원 안에서의 비트
);
create unique index IX_EDB9986E on ResourceAction (name, actionId);
```

근거: `sql/portal-tables.sql`, `sql/indexes.sql`. **회사 열이 없다.** 허용은 `ResourcePermission(companyId, name, scope, primKey, primKeyId, roleId, ownerId, actionIds LONG, viewActionId BOOLEAN, ...)`에 비트 묶음으로 저장된다. 기본값 · 손님 금지 · 무게 · 포틀릿 참조는 **DB에 저장하지 않고 JVM 메모리**(`ResourceActionsImpl._resourceActionsBags` 등)에만 있다.

### 3.3 비트 배정

근거: `portal-impl/src/com/liferay/portal/service/impl/ResourceActionLocalServiceImpl.java` `checkResourceActions(String, List, boolean)`(~93줄).

1. `synchronized (name.intern())` 안에서 실행한다.
2. 행위 수가 64(`Long.SIZE`)를 넘거나, 정확히 64인데 VIEW가 없으면 `SystemException`. XML 읽기 단계에도 64 초과 검사가 있다(§2.2).
3. 메모리 지도에 `name#actionId`가 있으면 건너뛴다. 없으면 DB에서 그 이름의 행을 모두 읽고 쓰인 비트를 뺀다(`availableBits = -2`에서 시작, 즉 비트 0은 VIEW 전용).
4. 새 행위는 `VIEW`면 1, 아니면 `Long.lowestOneBit(availableBits)`.
5. 카운터를 한꺼번에 늘려 행을 만든다. 저장이 실패하면(다른 쪽이 먼저 넣음) `addResourceAction`이 `(name, actionId)`로 다시 찾는다.

귀결 **[코드 해석]**

- 비트는 **자원 이름마다** 독립이다. 전역 행위 ID가 아니다.
- 새 행위의 비트는 그 시점의 빈 비트와 목록 순서(메모리 `HashSet` 순서)로 정해진다. 그래서 **같은 행위라도 설치본마다 비트 값이 다를 수 있다.** 비트는 그 DB 안에서만 뜻이 있다.
- VIEW는 항상 1이고, `ResourcePermission.viewActionId`가 `actionIds % 2 == 1`로 따로 저장된다. 목록 필터(§8.4)가 이 열만 쓴다.
- 64번째 비트(부호 비트)도 쓴다.

### 3.4 멱등성

| 장치 | 내용 | 근거 |
|---|---|---|
| 메모리 지도 | `name#actionId`가 있으면 아무것도 안 함 | `checkResourceActions` |
| 고유 색인 | `(name, actionId)` 중복 행 불가, 충돌 시 기존 행 사용 | `indexes.sql`, `addResourceAction` |
| URL 시각 | 서비스 번들의 XML URL 마지막 수정 시각을 번들 데이터 파일(`urlTimestamps.data`)에 저장. 같으면 DB 확인 생략. DB가 새것이거나 업그레이드 중이면 기록을 버린다 | `PortletConfigurationExtender._loadURLTimestamps`(~187줄), `_saveURLTimestamps` |
| 포틀릿 기본 허용 | 값이 바뀔 때만 행을 갱신한다(`OPERATOR_SET`이지만 비트가 같으면 쓰지 않음) | `ResourcePermissionLocalServiceImpl._updateResourcePermission` |

### 3.5 클러스터와 DB 분할

- 잠금 `synchronized (name.intern())`과 메모리 지도 `_resourceActions`(static `ConcurrentHashMap`)는 **JVM 안에서만** 유효하다. 노드끼리는 DB 고유 색인이 같은 행위의 중복 행만 막는다. **[코드 해석]** 두 노드가 같은 자원에 서로 다른 새 행위를 동시에 넣으면 같은 비트를 받을 수 있다. 이를 직접 확인하지는 못했다. 다만 같은 이름 · 같은 비트의 중복 행을 지우는 검증 과정 `portal-impl/.../verify/VerifyResourceActions.java` `deleteDuplicateBitwiseValuesOnResource`가 있다. 이 과정은 `VerifyProcessSuite`가 기능 플래그 `LPS-157670`(기본 `false`, `portal.properties` ~6561줄)일 때만 부른다.
- DB 분할(`DBPartition.isPartitionEnabled()`)을 켜면 회사마다 스키마가 따로라서 `ResourceAction`도 회사마다 있다. `DBPartitionUtil.forEachCompanyId`가 분할마다 확인하고(`portal-impl/.../db/partition/util/DBPartitionUtil.java` ~172줄), 메모리 키에 `@companyId`를 붙인다(`encodeKey` ~341줄). 분할을 끄면 `forEachCompanyId`는 한 번만 실행한다.

---

## 4. 판 올림(Q3)

### 4.1 새 행위가 추가될 때

모듈 새 판의 XML에 행위가 늘면 §3.1 경로로 다시 읽힌다(URL 시각이 달라져 DB 확인 실행).

| 대상 | 일어나는 일 | 근거 |
|---|---|---|
| `ResourceAction` | 새 행위만 새 비트를 받는다. 기존 행위의 비트는 그대로 | `checkResourceActions` |
| 사용자 정의 · 시스템 역할의 COMPANY · GROUP · GROUP_TEMPLATE 허용 | **바뀌지 않는다.** 일반 경로는 `checkResourceActions(name, actionIds)` = `addDefaultActions=false` | `ResourceActionLocalServiceImpl` ~88 · 197줄 |
| 이미 있는 데이터(예: 기존 블로그 글)의 개별 허용 | **바뀌지 않는다.** 소유자도 새 행위를 받지 않는다. 소유자 판정은 개별 행의 Owner 역할 비트를 본다 | `AdvancedPermissionChecker.hasOwnerPermission`(~127줄) |
| 포틀릿 자원 · 포틀릿이 참조하는 모델 자원의 "이름 행"(primKey = 자원 이름인 INDIVIDUAL 행, 회사마다 Guest · Owner · Site Member) | 포틀릿을 배치할 때마다 XML 기본값으로 **덮어쓴다**(`OPERATOR_SET`). 새 행위가 Owner(전부)와 기본값 목록에 들어간다 | `PortletLocalServiceImpl.checkPortlet` → `ResourcePermissionLocalServiceImpl.initPortletDefaultPermissions`(~1180줄) · `_initPortletDefaultPermissions`(~2028줄) |
| 포틀릿의 `ADD_TO_PAGE` | 포틀릿 정의의 역할 목록에 COMPANY 범위로 더한다 | `PortletLocalServiceImpl.initPortletAddToPagePermissions`(~1189줄) |
| 새로 만드는 데이터 | 만들 때 메모리의 최신 기본값을 쓰므로 새 행위가 반영된다 | §7 |

- "이름 행"을 어떤 판정이 읽는지는 **[확인 못 함]**. `AdvancedPermissionChecker.getResources`(~657줄)는 호출자가 준 primKey로 개별 자원을 찾으므로, primKey로 자원 이름을 넘기는 호출 경로가 있어야 쓰인다. 그 호출 경로를 찾지 못했다.
- 기본값을 기존 행에 퍼뜨리는 코드 `checkResourceActions(..., addDefaultActions=true)`는 있다. 이 코드는 **새로 만든 행위의 비트만** Guest · Owner · Site Member 역할의 INDIVIDUAL 행 전체에 더한다(`ResourcePermissionLocalServiceImpl.addResourcePermissions(resourceName, roleName, scope, bitwise)` ~417줄, 사용자 정의 SQL `updateActionIds` · `findMissingResourcePermissions` in `portal-impl/src/custom-sql/portal.xml` ~1613 · 1647줄). 그러나 이 코드를 부르는 곳은 `VerifyPermission.checkPermissions`뿐이다. 그것은 `VerifyProcessSuite`가 플래그 `LPS-157670`(기본 꺼짐)일 때만 실행하고, `DBUpgrader`(업그레이드 도구)에서만 돈다. 그래서 **기본 설정의 배포 경로에서는 기존 데이터에 기본값이 퍼지지 않는다.** **[코드 해석]**
- 그 API 주석도 같은 뜻이다. 이 메서드는 업그레이드 중이나 권한 검증 중에 "en masse"로 기본 허용을 넣을 때만 쓰라고 적혀 있다(`addResourcePermissions` Javadoc).
- 모듈이 기존 데이터에 새 행위를 주려면 UpgradeProcess를 직접 쓴다. 커널이 주는 틀: `portal-kernel/.../upgrade/BaseViewActionResourcePermissionUpgradeProcess.java`. 이 틀은 VIEW 비트가 있는 모든 개별 행에 새 행위 비트를 OR한다.

### 4.2 행위를 지울 때

| 상황 | 동작 | 근거 |
|---|---|---|
| XML에서 행위를 뺌 | **자동 삭제 없음.** DB `ResourceAction` 행과 기존 `ResourcePermission`의 비트가 남는다. 비트는 DB 행이 차지하므로 다른 행위에 다시 배정되지 않는다. 같은 JVM 안에서는 메모리 `supports`에도 남는다(§2.2). 재기동 뒤 관리 화면 목록(메모리 기준)에서는 빠진다. 재기동 때 `checkResourceActions()`가 DB 전 행을 메모리 지도로 올리므로, 코드가 그 행위 키로 판정하면 남은 비트로 계산된다 | `ResourceActionsImpl._readResource`, `ResourceActionLocalServiceImpl.checkResourceActions()` **[코드 해석]** |
| 서비스 API로 삭제 | `deleteResourceAction`이 **모든 회사의** 그 자원 `ResourcePermission`에서 비트를 지우고 `viewActionId`를 다시 계산한 뒤 행을 지우고 권한 캐시 전체를 비운다 | `ResourceActionLocalServiceImpl.deleteResourceAction`(~257줄) |
| 모듈 UpgradeProcess 예 1 | DDM: 옛 포틀릿 이름의 행위를 서비스 API로 모두 삭제 | `modules/apps/dynamic-data-mapping/dynamic-data-mapping-service/.../upgrade/v2_0_0/ResourceActionUpgradeProcess.java` |
| 예 2 | 지식 베이스: SQL로 행위 이름만 바꿈(`VIEW_KB_FEEDBACK` → `VIEW_SUGGESTIONS`). 비트는 유지 | `modules/apps/knowledge-base/knowledge-base-service/.../upgrade/v1_3_4/ResourceActionUpgradeProcess.java` |
| 예 3 | 감사: `delete from ResourceAction where name = ...` SQL만 실행. `ResourcePermission` 비트는 그대로 남는다 | `modules/dxp/apps/portal-security-audit/portal-security-audit-web/.../upgrade/v1_0_0/ResourceActionUpgradeProcess.java` **[코드 해석]** |
| 손님 금지로 바뀜 | 커널 틀이 회사마다 Guest 역할 행에서 해당 비트를 지운다 | `portal-kernel/.../upgrade/GuestUnsupportedResourcePermissionsUpgradeProcess.java` |

정리하면 Liferay의 판 올림은 **"새 행위는 자동 등록, 부여 · 정리는 모듈 작성자가 UpgradeProcess로 수동"** 이다. 정리 방법도 모듈마다 다르다(API 삭제, SQL 이름 변경, SQL 행 삭제).

---

## 5. 제거(Q4)

| 대상 | 번들을 내릴 때 | 근거 |
|---|---|---|
| 서비스 번들 | `removedBundle`은 등록한 `Configuration` 서비스만 해제한다. 메모리 목록 · DB 행은 그대로 | `PortletConfigurationExtender.removedBundle`(~121줄) |
| 포틀릿 | `removedService`는 준비 상태 해제, 포틀릿 앱에서 제거, 인스턴스 파기, 회사마다 포틀릿 분류에서 떼어 냄(`portletCategory.separate`). `ResourceAction` · `ResourcePermission`은 건드리지 않는다 | `PortletTracker.removedService`(~244줄) |
| `ResourceActionsImpl` 메모리 | 번들 제거 훅이 없다. 명시적 `remove*` 호출이 있을 때만 지운다 | `ResourceActionsImpl` 전체(`removeModelResources` ~606줄, `removePortletResources` ~671줄, `removeModelResource` ~585줄) |
| 명시적 제거 API 사용처 | 런타임 정의 Objects: 정의 삭제 시 `removeResourceActions`(모델 · 포틀릿 자원 전체 삭제), 독립 행위 삭제 시 `removeModelResource`. 그 밖에는 §4.2의 UpgradeProcess | `ObjectDefinitionLocalServiceImpl`(~562줄), `ObjectActionLocalServiceImpl`(~257줄) |
| 관리 화면 | 탐색 트리는 회사의 포틀릿 목록과 패널 앱으로 만든다(§9). 내린 포틀릿은 분류에서 떼어지므로 보이지 않을 것으로 보인다. 실제로 보이지 않는지는 실증하지 않았다 | **[코드 해석]** |
| 데이터 하나를 지울 때 | 서비스가 `deleteResource`로 그 인스턴스의 개별 허용을 지운다(예: Blogs `deleteEntry`) | `BlogsEntryLocalServiceImpl` ~639줄 |

같은 모듈을 다시 올리면 남은 DB 행 · 비트를 그대로 다시 쓴다(§3.4). **[코드 해석]**

---

## 6. 다중 회사(Q5)

Liferay의 Company = 포털 인스턴스 = 테넌트.

### 6.1 무엇이 공유이고 무엇이 회사별인가

| 대상 | 범위 | 근거 |
|---|---|---|
| 선언(메모리 목록 · 기본값 · 무게) | JVM 전역, 모든 회사 공유 | `ResourceActionsImpl` 필드 |
| `ResourceAction`(행위 · 비트) | DB 전역, 회사 열 없음. DB 분할 시 분할(회사)마다 | §3.2 · §3.5 |
| `ResourcePermission`(허용) | 회사별(`companyId` 열, 고유 색인에 포함) | `indexes.sql` `IX_F2237D8E` |
| 역할(`Role_`) | 회사별. 시스템 역할도 회사마다 만든다 | `RoleLocalServiceImpl.checkSystemRoles(long)`(~318줄) |
| 판정 · 목록 필터 | 현재 회사로 고정. 여러 회사를 걸친 권한 질의는 예외 | `InlineSQLHelperImpl._skipReplace`("Permission queries across multiple portal instances are not supported") |

### 6.2 새 회사를 만들 때

근거: `portal-impl/.../service/impl/CompanyLocalServiceImpl.java` `addCompany` · `_checkCompany`(~2133줄).

1. (DB 분할 시) 행위 메모리 지도 적재.
2. 시스템 역할 확인 · 생성: Regular · Organization · Site 시스템 역할을 만들고, 역할 자원의 개별 행을 만들고, User 역할에 시스템 역할 VIEW를 준다(`checkSystemRoles`).
3. 시스템 그룹 · 회사 그룹 · 기본 비밀번호 정책.
4. `PortletLocalService.checkPortlets(companyId)`: 그 회사의 모든 포틀릿에 대해 `checkPortlet` → 포틀릿 · 모델 "이름 행" 기본 허용(Guest · Owner · Site Member)과 `ADD_TO_PAGE`를 쓴다(§4.1 표).
5. 커밋 뒤 `registerCompany` → `PortalInstanceLifecycleListener.portalInstanceRegistered`가 모듈별 회사 초기화를 실행한다. 예: 퍼블리케이션 모듈이 `Publications Reviewer` 역할을 만들고 COMPANY · GROUP_TEMPLATE 허용을 넣음(`modules/apps/change-tracking/change-tracking-web/.../CTPortletPermissionPortalInstanceLifecycleListener.java`), 계정 모듈이 `Account Manager` 역할에 GROUP_TEMPLATE 허용을 넣음(`modules/apps/account/account-admin-web/.../AddDefaultAccountRolesPortletPermissionsPortalInstanceLifecycleListener.java`).

새 회사의 **사용자 정의 역할은 없다.** 기본 허용은 시스템 역할(Guest · Owner · Site Member · User 등)과 모듈이 리스너로 심는 것뿐이다.

### 6.3 회사가 여럿인데 모듈을 올릴 때

| 단계 | 동작 | 근거 |
|---|---|---|
| 행위 | 한 번(또는 분할마다) | §3.1 |
| 포틀릿 기본 허용 | **모든 회사에** 쓴다. 단 포틀릿 서비스 속성 `com.liferay.portlet.company`가 있으면 그 회사에만 | `PortletTracker._deployPortlet`(~1335줄) |
| DB 준비 전 | 시스템이 준비되기 전이면 회사 문맥을 고정한 콜러블로 미뤄 실행 | `PortletLocalServiceImpl._deployRemotePortlet`(`StartupHelperUtil.isDBWarmed`, `DependencyManagerSyncUtil.registerSyncCallable`) |
| 모듈의 회사 초기화 | 리스너 서비스가 등록되면 등록된 모든 회사에 `portalInstanceRegistered` 실행 | `modules/apps/portal/portal-instance-lifecycle-impl/.../PortalInstanceLifecycleListenerManagerImpl.java` `addingService` |
| 재실행 억제 | 리스너가 `EveryNodeEveryStartup`가 아니면 (회사, 리스너 클래스) 별로 번들 마지막 수정 시각을 기록하고 같으면 건너뜀. 클러스터 재생 호출(`ClusterInvokeThreadLocal` 꺼짐)에서도 건너뜀 | 같은 파일 `_runIfNeeded` |

**회사별로 모듈의 권한 목록을 받을지 말지 고르는 장치는 없다.** 설치된 모듈의 행위는 모든 회사의 관리 화면에 나타나고, 기본 허용이 모든 회사에 써진다. **[코드 해석]**

---

## 7. 데이터를 만들 때의 개별 허용(Q6)

근거: `modules/apps/blogs/blogs-service/.../BlogsEntryLocalServiceImpl.java` `addEntry`(~341줄 "Resources") · `addEntryResources`(~458줄), `portal-impl/.../ResourceLocalServiceImpl.java`, `ResourcePermissionLocalServiceImpl.java`.

1. 서비스가 엔터티를 저장한 뒤 자원을 만든다. `ServiceContext`의 `addGroupPermissions` · `addGuestPermissions`가 켜져 있으면 `addResources(..., addGroupPermissions, addGuestPermissions)`, 아니면 `addModelResources(..., serviceContext.getModelPermissions())`.
2. `addResourcePermissions` → `_addResourcePermissions`:
   - Owner 역할: 지원 행위 전부(`owner-defaults`가 있으면 그것만), `ownerId = userId`.
   - 그룹 허용 요청 시: 그 그룹의 기본 그룹 역할(사이트면 Site Member)에 `site-member-defaults`.
   - 손님 허용 요청 시: Guest에 `guest-defaults`(손님 금지 행위는 거절).
3. `addModelResourcePermissions(..., ModelPermissions)`:
   - `ModelPermissions`가 이 모델용이 아니면 Owner만 가진 기본값으로 바꾼다.
   - Owner에게 지원 행위 전부(필터 후)를 주고, `ModelPermissions`에 적힌 역할 · 행위를 그대로 쓴다. `PLACEHOLDER_DEFAULT_GROUP_ROLE`은 그룹의 기본 역할로 바꾼다(`getRole`).
   - `ServiceContext.deriveDefaultPermissions`를 켜면 XML 기본값으로 `ModelPermissions`를 만든다. 사이트에 공개 페이지가 있을 때만 손님 기본값을 넣는다(`portal-kernel/.../service/ServiceContext.java` ~147줄).
4. 끝나면 그 인스턴스의 권한 캐시를 비우고 검색 색인의 권한 필드를 갱신한다(`PermissionCacheUtil.clearResourcePermissionCache`, `IndexWriterHelperUtil.updatePermissionFields`).
5. **개별 행이 하나도 없는 인스턴스를 판정하면 예외다.** `hasResourcePermission`은 개별 행이 0개면 `NoSuchResourcePermissionException`(LPS-47464, ~994줄)을 던지고, `AdvancedPermissionChecker`는 이것을 "Someone may be trying to circumvent the permission checker"라는 `IllegalArgumentException`으로 바꾼다(~1248줄). 즉 자원 생성을 빠뜨린 모듈은 조용히 허용되지 않고 실패한다.

---

## 8. 집행(Q7)

### 8.1 검사기의 등록과 조회

| 대상 | 등록 | 조회 | 근거 |
|---|---|---|---|
| 모델 검사기 | `@Component(property = "model.class.name=com.liferay.blogs.model.BlogsEntry", service = ModelResourcePermission.class)` | 서비스: `@Reference(target = "(model.class.name=...)", policy = DYNAMIC, policyOption = GREEDY)`. 일반 코드: `ModelResourcePermissionRegistryUtil.getModelResourcePermission(className)`(`model.class.name` 키 ServiceTrackerMap) | `blogs-service/.../BlogsEntryModelResourcePermissionWrapper.java`, `BlogsEntryServiceImpl.java` ~709줄, `portal-kernel/.../resource/ModelResourcePermissionRegistryUtil.java` |
| 포틀릿(뿌리) 검사기 | `@Component(property = "resource.name=com.liferay.blogs", service = PortletResourcePermission.class)` | `@Reference(target = "(resource.name=com.liferay.blogs)")` | `BlogsPortletResourcePermissionWrapper.java`, `BlogsEntryServiceImpl.java` ~732줄 |
| 목록 SQL 기여 | `PermissionSQLContributor`(`model.class.name`) | 인라인 SQL 도우미가 추적 | `InlineSQLHelperImpl` ~319줄 |

검사기는 모듈이 **코드로** 등록한다. XML 선언만으로 검사가 생기지 않는다(앞선 조사와 같음). 원격 서비스(`*ServiceImpl`)가 `check` / `contains`를 직접 부른다. 로컬 서비스(`*LocalServiceImpl`)는 검사하지 않는다.

### 8.2 판정 사슬

- Blogs 모델 검사기 = `ModelResourcePermissionFactory.create(BlogsEntry, getEntryId, getBlogsEntry, 포틀릿 검사기, 추가 로직)`. 추가 로직: `StagedModelPermissionLogic`(스테이징 그룹에서의 권한 판단 위임), `WorkflowedModelPermissionLogic`, 공유(sharing) 구성기.
- `WorkflowedModelPermissionLogic`(`portal-kernel/.../resource/WorkflowedModelPermissionLogic.java`): 초안 · 예약 상태면 VIEW 이외 행위나 UPDATE 권한자는 `null`(다음 단계로), 나머지 VIEW는 `false`(스테이징 예외 있음). 승인 대기면 워크플로 권한으로 결정. 그 밖은 `null`.
- 포틀릿 검사기 `DefaultPortletResourcePermission`: 추가 로직 → `permissionChecker.hasPermission(group, resourceName, groupId, actionId)`. 결과를 요청 단위 지도(`permissionChecker.getPermissionChecksMap()`)에 기억한다(`portal-kernel/.../internal/security/permission/resource/DefaultPortletResourcePermission.java`). 뿌리 모델 자원은 primKey = 그룹 ID로 검사한다.
- `AdvancedPermissionChecker.getResources`(~657줄): INDIVIDUAL(primKey) → GROUP(groupId) → GROUP_TEMPLATE(로그인 시) → COMPANY 네 자원을 만들고, `hasResourcePermission`이 **COMPANY부터 거꾸로** 역할 ID 목록의 비트를 확인한다(~994줄 주석: 높은 범위에 부여될 가능성이 크다).
- 소유자: `hasOwnerPermission` — 요청자가 ownerId이고 개별 행의 Owner 역할 비트가 있을 때(~127줄).

### 8.3 서비스에서의 호출 모양(Blogs)

- 단건: `_blogsEntryModelResourcePermission.check(getPermissionChecker(), entryId, ActionKeys.UPDATE)` 등(`BlogsEntryServiceImpl` ~130 · 161 · 235줄).
- 만들기 · 구독: `_portletResourcePermission.check(getPermissionChecker(), groupId, ActionKeys.ADD_ENTRY)`(~74줄).
- 목록 · 개수: `blogsEntryPersistence.filterFindByG_S(...)`, `filterCountByG_S(...)`(~308 ~ 370줄).
- 일부 목록은 결과를 받은 뒤 `contains(..., VIEW)`로 하나씩 거른다(~199 · 424 · 509줄).

### 8.4 목록 필터(인라인 SQL)

| 항목 | 내용 | 근거 |
|---|---|---|
| 생성 코드 | Service Builder가 `filterFind*` · `filterCount*`를 만든다. `InlineSQLHelperUtil.isEnabled(groupId)`가 거짓이면 필터 없는 `find*`로 간다 | `BlogsEntryPersistenceImpl.filterFindByG_S` |
| 켜기 · 끄기 | 시스템 설정 `InlinePermissionConfiguration.sqlCheckEnabled`(기본 true) | `portal-security-permission-impl/.../configuration/InlinePermissionConfiguration.java` |
| 관리자 우회 | 그룹 관리자 · 그룹 소유자(그룹 질의), 회사 관리자(회사 질의), 옴니관리자는 필터하지 않음 | `InlineSQLHelperImpl.isEnabled(long, long)` ~123줄 |
| 넓은 범위 단락 | 사용자 역할이 그 모델의 GROUP 또는 GROUP_TEMPLATE 또는 COMPANY 범위 VIEW를 가지면 SQL을 바꾸지 않음 | `_skipReplace` ~744줄 |
| SQL | `ResourcePermission`에서 `companyId`, `name`, `scope = INDIVIDUAL`, `viewActionId = TRUE`, `(roleId IN (...) OR ownerId = 사용자)`인 `primKeyId`를 골라 본 질의에 결합 | `portal-security-permission-impl/src/main/resources/custom-sql/default.xml` `findByResourcePermission`, `_getResourcePermissionSQL` ~539줄 |
| 한계 | **VIEW만 거른다**(비트 묶음이 아니라 `viewActionId` 열). `AssetTag`는 지원하지 않음(LPS-82433). 여러 회사 질의 불가 | 같은 파일 |
| 추가 로직과의 관계 | 워크플로 · 스테이징 · 공유 같은 모델 검사기의 추가 로직은 SQL에 반영되지 않는다. `PermissionSQLContributor`로 모델별 SQL 조각을 더할 수 있다 | **[코드 해석]**, `_appendPermissionSQL` ~333줄 |

### 8.5 캐시와 무효화

| 층 | 내용 | 근거 |
|---|---|---|
| 요청 단위 | `PermissionChecker.getPermissionChecksMap()`(검사기 결과 기억) | `DefaultPortletResourcePermission` |
| 포털 캐시 | `PermissionCacheUtil`: 판정 결과 · UserBag · 사용자 그룹 역할 · 기본키 역할 · 사용자 역할, 모두 `PortalCacheManagerNames.MULTI_VM` 캐시 | `portal-impl/.../security/permission/PermissionCacheUtil.java` ~300줄 |
| 행 변경 | `ResourcePermissionModelListener`가 생성 · 갱신 · 삭제마다 `clearResourcePermissionCache(scope, name, primKey)` | `ResourcePermissionModelListener.java` |
| 무효화 단위 | INDIVIDUAL은 (name, primKey) 색인으로, GROUP은 groupId 색인으로 지우고 클러스터에 멀티캐스트 메시지를 보낸다. COMPANY · GROUP_TEMPLATE은 판정 캐시 전체 `removeAll` | `clearResourcePermissionCache` ~111줄, `_sendClearCacheClusterMessage` ~278줄 |
| 행위 삭제 | `deleteResourceAction`이 `PermissionCacheUtil.clearCache()`(전체) | §4.2 |
| 가져오기 중 | 내보내기 · 가져오기 진행 중에는 캐시 비우기를 건너뜀 | `PermissionCacheUtil.clearCache` 등 첫 줄 |

`removeAll`이 다른 노드에 전파되는지는 MULTI_VM 캐시 관리자의 복제 설정에 달려 있다. 그 설정은 **[확인 못 함]**. 명시적 클러스터 메시지는 INDIVIDUAL · GROUP 무효화와 `clearCache(long...)`에만 있다. 행위 메모리 지도(`ResourceActionLocalServiceImpl._resourceActions`)와 선언 메모리 목록은 노드마다 따로이고, 무효화 메시지가 없다. **[코드 해석]**

---

## 9. 선언에서 만들어지는 관리 화면(Q8)

근거: `modules/apps/roles/roles-admin-web/.../display/context/EditRolePermissionsNavigationDisplayContext.java`, `edit_role_permissions_form.jsp`, `EditRolePermissionsResourceDisplayContext.java`, `RolesAdminPortlet.java`.

| 화면 부분 | 원천 | 근거 |
|---|---|---|
| 탐색 트리(역할 종류별) | 요약; Regular면 Control Panel(General Permissions = 포털 자원 `PortletKeys.PORTAL` + `PanelCategoryKeys.CONTROL_PANEL` 아래 패널 앱), Commerce, Applications Menu; 요청 속성의 패널 분류 키들; Site and Asset Library Administration(사이트 관리 패널 + **Applications = 그 회사의 포틀릿 목록에서 숨김 분류 · 시스템 포틀릿을 뺀 것**); User; 그 밖에 패널 앱이 있는 최상위 분류 | `_getTopLevelNavigationItem`(~317줄), `_getApplicationsNavigationItem`(~98줄) |
| 한 앱의 권한 폼 | 포틀릿 자원 행위 + `getPortletModelResources(portletResource)`로 모은 모델 자원들. 무게 순으로 정렬하고 `model.resource.*`로 표시 | `edit_role_permissions_form.jsp` ~38 · 91 · 96줄 |
| 행위 행 | `ResourceActionsUtil.getResourceActions(portletResource, modelResource)`. Guest 역할이면 `guest-unsupported` 행위는 막힘. 범위 선택(회사 전체 / 특정 사이트 / 배정된 문맥)은 역할 종류와 포털 모델 여부로 정함 | `EditRolePermissionsResourceDisplayContext` ~151 · 211 · 292 · 313줄 |
| 저장 | 같은 메모리 목록으로 체크된 행위를 모아 `ResourcePermission`을 쓴다. 포틀릿 행위를 주면 뿌리 모델 자원의 VIEW도 함께 준다. Administrator · Owner · Site Owner 등 시스템 역할은 편집 거절 | `RolesAdminPortlet` ~350 ~ 420줄, `_updateViewRootResourcePermission`(~779줄) |

귀결 **[코드 해석]**

- 모듈은 화면 코드를 내지 않는다. 포틀릿(앱 목록)이나 패널 앱(제어판 분류)으로 보이고, 모델 자원은 `portlet-ref`로 그 포틀릿 아래에 붙는다. **포틀릿에 연결되지 않은 모델 자원은 이 화면에서 편집할 길이 없다.**
- 화면 목록은 **메모리 선언**을 쓴다. DB에 남은 지난 행위(§4.2)는 화면에 나오지 않는다. 그러나 그 비트로 이미 준 허용은 남아 있다.
- 공식 문서는 Objects 쪽 변화를 적는다. Liferay DXP 2024.Q3 · Portal GA125부터는 부모가 없는 활성 사용자 정의 오브젝트가 패널 링크 없이도 새 "Objects" 절에 나온다([Permissions Framework Integration](https://learn.liferay.com/w/dxp/low-code/objects/understanding-object-integrations/permissions-framework-integration)). 기준 판(GA120)보다 뒤의 변경이다. 이 판에서는 패널 링크가 필요하다. 같은 문서는 사용자 정의 오브젝트 권한이 사용자 역할에 자동으로 배정되지 않는다고도 적는다.

---

## 10. 함정과 설계 귀결(Q9)

| # | 함정 | 근거 · 결과 |
|---|---|---|
| P1 | **64행위 한도**와 설치본마다 다른 비트 값 | §3.3. 행위를 계속 더하는 모듈은 한계에 닿는다. 비트를 설치본 사이에 옮기거나 비교할 수 없다 |
| P2 | **행위 제거가 자동이 아니고 방법이 제각각** | §4.2. SQL로 행 삭제만 하면 비트가 `ResourcePermission`에 남는다. 화면에서 안 보이는 허용이 생긴다 |
| P3 | **새 행위가 기존 데이터에 전파되지 않음** | §4.1. 기존 글의 소유자도 새 행위가 없다. 기능이 "있는데 아무도 못 쓰는" 상태를 모듈 작성자가 UpgradeProcess로 메워야 한다 |
| P4 | **기본 허용 덮어쓰기** | 포틀릿 배치 · 회사 확인 때마다 "이름 행"을 `OPERATOR_SET`으로 XML 값으로 되돌린다. 관리자가 그 행을 바꿨다면 사라진다. 그 행을 읽는 판정은 [확인 못 함] |
| P5 | **권한 행 폭증** | 데이터 하나마다 Owner · Site Member · Guest 등 개별 행(§7). 행 수 = 인스턴스 × 기본 역할 수 + 개별 부여 |
| P6 | **목록 필터는 VIEW만, 추가 로직 미반영** | §8.4. 워크플로 · 스테이징 판단이 SQL에 없어서 일부 서비스는 결과를 받아 다시 하나씩 거른다. 페이지 크기 · 총개수가 어긋날 수 있다 **[코드 해석]** |
| P7 | **인라인 SQL 성능** | 역할 ID 목록이 SQL 문자열에 들어가고, `ResourcePermission` 하위 질의가 본 질의에 결합된다. 색인 `IX_FA3E7EEB`(companyId, scope, name, roleId, primKeyId, viewActionId)가 이것을 받친다. 실제 비용은 측정하지 않았다 |
| P8 | **관리자 하드코딩 우회** | 회사 · 그룹 관리자는 인라인 필터를 건너뛴다(§8.4). 앞선 조사의 "관리자 자동 우회 없음"과 반대 |
| P9 | **클러스터 상태** | 행위 지도 · 선언 목록은 노드 메모리. 비트 경합 가능성과 정리 과정의 존재(§3.5), 캐시 `removeAll` 전파 [확인 못 함] |
| P10 | **전 회사 자동 적용** | 회사별 선택 없음(§6.3). 한 회사만 쓰는 모듈도 모든 회사에 행위 · 기본 허용이 생긴다 |
| P11 | **검사 누락은 선언이 막지 못함** | 검사기 등록 · 원격 서비스 호출은 모듈 코드 책임. 로컬 서비스 · 직접 퍼시스턴스 경로는 판정이 없다 |
| P12 | **판정이 예외로 끝나는 경우** | 개별 행이 없는 인스턴스는 예외(§7 5번). 생성 · 이관 · 가져오기에서 자원 생성을 빠뜨리면 운영 오류로 드러난다(안전 쪽 실패) |

---

## 11. OpenSphere 대응(사실 위주, 명세는 따로)

전제: D-135(최소 본체 + OpenFGA, 원장이 정본, 카탈로그 등록 = 새 모델 판, 기존 역할에 자동 부여 없음), D-125(테넌트마다 Governance · 테넌트 전용 PostgreSQL), D-132(패키지는 데이터만 · 화면은 호스트), 스토어 서명 패키지, "패키지가 선언 → 인도 때 테넌트가 등록"의 두 단계, PEP 선택지(게이트웨이 / 모듈이 PDP에 질의 / 투영).

표기: **채택**(그대로) · **변형**(뜻은 따르되 모양을 바꿈) · **일부러 다름**(이유 있음).

| Liferay 요소 | OpenSphere 대응 | 판단 | 이유 |
|---|---|---|---|
| `resource-actions/default.xml` + `resource.actions.configs` | 패키지 번들 안의 서명된 권한 카탈로그 데이터(스토어 서명 범위 안). 형식은 스키마로 판정 | 변형 | 선언을 모듈과 같이 배포하는 것은 같다. XML · 클래스패스 대신 서명된 데이터, 게시 관문에서 판정(D-132 (4)) |
| `portlet-resource` / `model-resource` 두 종류 | "앱 행위"(접근 · 설정 등)와 "자원 유형 행위"(데이터 종류)를 구분 | 채택 | 앱 접근과 데이터 행위는 다른 축이다. 앞선 모델의 ResourceType과 맞다 |
| 뿌리 모델 자원(만들기 행위는 담는 쪽) | 생성 행위는 부모 · 컨테이너 유형에 둔다(OpenFGA에서는 부모 객체의 관계) | 채택 | 만들기 전에는 대상 인스턴스가 없다 |
| `supports` 행위 키 | 이름 공간이 있는 안정 행위 ID와 의미 · 위험도 | 채택(ID) · 일부러 다름(비트) | 비트 · 64 한도 · 설치본별 값(P1)을 피한다. OpenFGA 관계 이름으로 투영 |
| 비트 배정 · `ResourceAction` 전역 표 | 테넌트 원장(테넌트 PostgreSQL)에 카탈로그 판(digest)과 행위 ID 저장. 플랫폼에는 서명된 카탈로그 원본만 | 일부러 다름 | D-125. Liferay는 전 회사 공유(§6.1) |
| `site-member-defaults` · `guest-defaults` · `owner-defaults` | 카탈로그의 **권장 기본값**. 테넌트 등록 때 관리자가 보고 승인한 것만 역할 판으로 발행. 기존 역할 판에는 넣지 않음 | 변형 | Liferay는 배포 때 시스템 역할에 자동으로 쓴다(§4.1 · §6.3). D-135 "자동 부여 없음", 역할 모델의 "Guest · Owner 자동 권한 없음" |
| 소유자에게 지원 행위 전부(owner-defaults 비면) | 소유자 권한도 카탈로그가 명시하고 역할 판이 승인해야 함 | 일부러 다름 | 역할 모델 v0.1 §5 의도적 차이 |
| `guest-unsupported` | "외부 · 익명에게 절대 줄 수 없는 행위" 제약. 역할 판 발행 단계에서 거절 | 채택 | 화면만이 아니라 발행 검증에서 막는다(Liferay도 저장 시 거절: `_updateResourcePermission`) |
| `layout-manager` · `ADD_TO_PAGE` 등 포틀릿 고유 행위 | 해당 없음 | 일부러 다름 | D-132: 패키지는 화면 · 페이지를 내지 않는다 |
| `weight` · `action.*` · `model.resource.*` | 카탈로그의 표시 이름 · 순서(다국어) 데이터. 호스트 Govern 화면이 그린다 | 채택 | 선언에서 화면이 나오는 구조가 D-132와 같다 |
| BundleTracker 자동 등록(전 회사) | 두 단계: ① 설치 = 플랫폼이 서명 확인 후 카탈로그 판 보관(권한 효과 없음) ② 테넌트 등록 = 인도 때 또는 명시 요청 시 테넌트 Governance가 카탈로그 판을 받아 새 OpenFGA 모델 판을 쓰고, 원장에 등록 기록 | 일부러 다름 | Liferay는 설치 = 전 회사 즉시 등록(§6.3). 테넌트 소유 · 승인 원칙 |
| URL 시각 기반 재확인 생략 | 카탈로그 digest 기반 멱등 등록(같은 digest면 무변경) | 변형 | 시각보다 내용 해시가 정확하다 |
| `PortalInstanceLifecycleListener`(회사마다 초기화) | 인도 절차의 등록 단계. 테넌트가 승인한 권장 기본값만 반영 | 변형 | 회사 초기화 훅이 하는 일과 같은 자리지만, 자동이 아니라 승인 |
| 새 행위 = 새 비트, 기존 허용 불변 | 새 카탈로그 판 = 새 OpenFGA 모델 판. 기존 역할 판 · 배정은 그대로. 새 행위 부여는 새 역할 판 발행으로만 | 채택(강화) | Liferay도 기존 허용을 바꾸지 않는다(§4.1). 이를 원칙으로 문서화한다. "이름 행" 덮어쓰기 같은 예외는 두지 않는다 |
| UpgradeProcess로 기존 데이터에 행위 전파 | 카탈로그가 "이전 제안"(예: 행위 A를 가진 역할에 B 추가)을 데이터로 낼 수 있음. 테넌트 관리자가 영향 비교 뒤 승인해야 새 역할 판으로 적용 | 변형 | 모듈 코드가 몰래 허용을 늘리지 못하게 한다(P3을 승인 절차로 메움) |
| 행위 제거가 자동 아님 · 비트 잔존 | 카탈로그 차이 계산으로 제거된 행위를 찾는다. 발행된 역할 판이 참조하면 등록 거절, 또는 "폐기 예정" 표시 뒤 역할 판 이전을 마친 다음 모델 판에서 뺌 | 일부러 다름 | P2(보이지 않는 잔존 허용) 방지 |
| 번들 제거 시 행 잔존 | 테넌트 등록이 남아 있으면 내리기 거절(지금 "인스턴스가 남으면 거절" 규칙과 같은 꼴). 등록 해제는 테넌트 절차로 모델 판에서 빼고, 원장 · 감사는 보존 | 변형 | Liferay는 아무 일도 안 한다(§5). 우리는 수명 계약을 명시한다(제공 프로파일 §12.2 "수명") |
| `addResources`(생성 시 개별 허용 · 소유자) | 모듈이 자원 인스턴스 생성 · 소유자 · 문맥을 Governance(또는 투영 경로)에 알리는 계약. 알 수 없는 인스턴스는 거부 | 변형 · 채택(실패 방향) | LPS-47464처럼 등록 누락을 허용으로 처리하지 않는다(역할 모델 §5 1번과 같음) |
| `ModelResourcePermission`(OSGi `model.class.name`) | PEP 선택지 셋. ① 게이트웨이: 앱 행위 · 굵은 경로 ② 모듈이 PDP에 질의: 인스턴스 행위(OpenFGA Check, 질의 형식은 AuthZEN 쪽) ③ 투영: 목록 · 검색용 사전 계산(OpenFGA ListObjects 또는 테넌트 쪽 투영 표) | 변형 | Liferay는 같은 JVM 코드 등록이다. OpenSphere 모듈은 별도 워크로드라서 질의 계약이 필요하다 |
| 첫 non-null 추가 로직 사슬 | 필수 금지 우선 합성 | 일부러 다름 | 이미 결정(역할 모델 §5) |
| 인라인 SQL 목록 필터(VIEW만) | 목록 · 총개수 · 검색 · 내보내기 각각의 지원 방식을 카탈로그에 신고하고 실증 | 변형 | P6. 단건 검사에서 목록이 자동으로 따라오지 않는다는 것을 Liferay가 보여 준다 |
| 회사 · 그룹 관리자 인라인 우회 | 하드코딩 우회 없음 | 일부러 다름 | P8, 역할 모델 §5 |
| `PermissionCacheUtil` · 클러스터 메시지 | 판정에 모델 판 · 원장 판을 고정해 기록하고, 무효화는 판 단위로 함 | 변형 | 노드 메모리 상태(P9)를 줄인다 |
| Roles › Define Permissions(선언에서 생성) | 호스트 Govern 화면이 등록된 카탈로그로 역할 편집기를 그림. 포틀릿 연결 같은 매개 없이 카탈로그의 자원 유형을 직접 나열 | 채택(구조) · 변형(매개) | D-132. Liferay의 "포틀릿에 연결 안 된 모델은 편집 불가"를 피한다 |
| 전 회사 공통 카탈로그 | 테넌트마다 등록한 카탈로그만 보임 | 일부러 다름 | D-125, P10 |

---

## 12. 확인하지 못한 것

| # | 항목 | 상태 |
|---|---|---|
| U1 | primKey = 자원 이름인 INDIVIDUAL "이름 행"(§4.1)을 어떤 판정 경로가 읽는가 | 쓰는 코드만 확인. 읽는 호출 경로를 찾지 못함 |
| U2 | 두 노드가 동시에 같은 자원에 새 행위를 넣을 때 실제로 비트가 겹치는가 | `VerifyResourceActions`의 존재만 확인. 원인 연결은 추론 |
| U3 | MULTI_VM 캐시의 `removeAll`이 클러스터에 복제되는가 | 캐시 관리자 복제 설정을 읽지 않음 |
| U4 | 포틀릿 번들을 내린 뒤 Roles 화면에서 그 앱이 실제로 사라지는가 | 코드상 분류에서 떼어 냄. 실행 확인 없음 |
| U5 | 7.4.3.120 공식 문서에 "새 행위는 기존 역할에 부여되지 않는다"를 직접 적은 문장 | 찾지 못함. 소스로만 확인. Objects 문서의 "자동 배정 안 됨"은 사용자 정의 오브젝트 한정 |
| U6 | `removeModelResource`의 Objects 밖 사용처 | 이번에 내려받은 범위(portal-impl · portal-kernel · 일부 모듈)에서는 Objects만 확인. 저장소 전체를 검색하지 않음 |
| U7 | 인라인 SQL의 실제 성능 | 측정하지 않음 |
| U8 | learn.liferay.com 개발자 문서(Defining Application Permissions 등)의 최신 원문 | 공식 사이트에서 원문 페이지를 찾지 못함(검색 결과는 비공식 사본). 이 문서의 주장은 소스와 DTD · 속성 참조 · Objects 문서에 근거한다 |

---

## 13. 근거

**고정 소스(7.4.3.120-ga120)** — 접두사 `https://github.com/liferay/liferay-portal/blob/7.4.3.120-ga120/`

- 선언: [DTD 7.4.0](https://github.com/liferay/liferay-portal/blob/7.4.3.120-ga120/definitions/liferay-resource-action-mapping_7_4_0.dtd), [Blogs 모델 선언](https://github.com/liferay/liferay-portal/blob/7.4.3.120-ga120/modules/apps/blogs/blogs-service/src/main/resources/resource-actions/default.xml), [Blogs 포틀릿 선언](https://github.com/liferay/liferay-portal/blob/7.4.3.120-ga120/modules/apps/blogs/blogs-web/src/main/resources/resource-actions/default.xml), [Blogs 서비스 portlet.properties](https://github.com/liferay/liferay-portal/blob/7.4.3.120-ga120/modules/apps/blogs/blogs-service/src/main/resources/portlet.properties), [Blogs 서비스 bnd.bnd](https://github.com/liferay/liferay-portal/blob/7.4.3.120-ga120/modules/apps/blogs/blogs-service/bnd.bnd), [BundleUtil](https://github.com/liferay/liferay-portal/blob/7.4.3.120-ga120/portal-kernel/src/com/liferay/portal/kernel/module/util/BundleUtil.java), [portal.properties](https://github.com/liferay/liferay-portal/blob/7.4.3.120-ga120/portal-impl/src/portal.properties)
- 등록: [ResourceActionsImpl](https://github.com/liferay/liferay-portal/blob/7.4.3.120-ga120/portal-impl/src/com/liferay/portal/security/permission/ResourceActionsImpl.java), [ResourceActionLocalServiceImpl](https://github.com/liferay/liferay-portal/blob/7.4.3.120-ga120/portal-impl/src/com/liferay/portal/service/impl/ResourceActionLocalServiceImpl.java), [PortletConfigurationExtender](https://github.com/liferay/liferay-portal/blob/7.4.3.120-ga120/modules/apps/portal/portal-spring-extender-impl/src/main/java/com/liferay/portal/spring/extender/internal/configuration/PortletConfigurationExtender.java), [PortletTracker](https://github.com/liferay/liferay-portal/blob/7.4.3.120-ga120/modules/apps/static/portal-osgi-web/portal-osgi-web-portlet-tracker/src/main/java/com/liferay/portal/osgi/web/portlet/tracker/internal/PortletTracker.java), [PortletLocalServiceImpl](https://github.com/liferay/liferay-portal/blob/7.4.3.120-ga120/portal-impl/src/com/liferay/portal/service/impl/PortletLocalServiceImpl.java), [StartupHelperUtil](https://github.com/liferay/liferay-portal/blob/7.4.3.120-ga120/portal-impl/src/com/liferay/portal/events/StartupHelperUtil.java), [DBPartitionUtil](https://github.com/liferay/liferay-portal/blob/7.4.3.120-ga120/portal-impl/src/com/liferay/portal/db/partition/util/DBPartitionUtil.java), [portal-tables.sql](https://github.com/liferay/liferay-portal/blob/7.4.3.120-ga120/sql/portal-tables.sql), [indexes.sql](https://github.com/liferay/liferay-portal/blob/7.4.3.120-ga120/sql/indexes.sql)
- 판 올림 · 검증: [VerifyPermission](https://github.com/liferay/liferay-portal/blob/7.4.3.120-ga120/portal-impl/src/com/liferay/portal/verify/VerifyPermission.java), [VerifyProcessSuite](https://github.com/liferay/liferay-portal/blob/7.4.3.120-ga120/portal-impl/src/com/liferay/portal/verify/VerifyProcessSuite.java), [VerifyResourceActions](https://github.com/liferay/liferay-portal/blob/7.4.3.120-ga120/portal-impl/src/com/liferay/portal/verify/VerifyResourceActions.java), [BaseViewActionResourcePermissionUpgradeProcess](https://github.com/liferay/liferay-portal/blob/7.4.3.120-ga120/portal-kernel/src/com/liferay/portal/kernel/upgrade/BaseViewActionResourcePermissionUpgradeProcess.java), [GuestUnsupportedResourcePermissionsUpgradeProcess](https://github.com/liferay/liferay-portal/blob/7.4.3.120-ga120/portal-kernel/src/com/liferay/portal/kernel/upgrade/GuestUnsupportedResourcePermissionsUpgradeProcess.java), [DDM ResourceActionUpgradeProcess](https://github.com/liferay/liferay-portal/blob/7.4.3.120-ga120/modules/apps/dynamic-data-mapping/dynamic-data-mapping-service/src/main/java/com/liferay/dynamic/data/mapping/internal/upgrade/v2_0_0/ResourceActionUpgradeProcess.java), [KB ResourceActionUpgradeProcess](https://github.com/liferay/liferay-portal/blob/7.4.3.120-ga120/modules/apps/knowledge-base/knowledge-base-service/src/main/java/com/liferay/knowledge/base/internal/upgrade/v1_3_4/ResourceActionUpgradeProcess.java), [Audit ResourceActionUpgradeProcess](https://github.com/liferay/liferay-portal/blob/7.4.3.120-ga120/modules/dxp/apps/portal-security-audit/portal-security-audit-web/src/main/java/com/liferay/portal/security/audit/web/internal/upgrade/v1_0_0/ResourceActionUpgradeProcess.java)
- 런타임 정의: [ObjectDefinitionResourcePermissionUtil](https://github.com/liferay/liferay-portal/blob/7.4.3.120-ga120/modules/apps/object/object-service/src/main/java/com/liferay/object/internal/security/permission/resource/util/ObjectDefinitionResourcePermissionUtil.java), [Objects 템플릿 XML](https://github.com/liferay/liferay-portal/blob/7.4.3.120-ga120/modules/apps/object/object-service/src/main/resources/resource-actions/resource-actions.xml.tpl), [TranslationResourceActionsActivator](https://github.com/liferay/liferay-portal/blob/7.4.3.120-ga120/modules/apps/translation/translation-service/src/main/java/com/liferay/translation/internal/security/permission/TranslationResourceActionsActivator.java)
- 다중 회사: [CompanyLocalServiceImpl](https://github.com/liferay/liferay-portal/blob/7.4.3.120-ga120/portal-impl/src/com/liferay/portal/service/impl/CompanyLocalServiceImpl.java), [RoleLocalServiceImpl](https://github.com/liferay/liferay-portal/blob/7.4.3.120-ga120/portal-impl/src/com/liferay/portal/service/impl/RoleLocalServiceImpl.java), [PortalInstanceLifecycleListenerManagerImpl](https://github.com/liferay/liferay-portal/blob/7.4.3.120-ga120/modules/apps/portal/portal-instance-lifecycle-impl/src/main/java/com/liferay/portal/instance/lifecycle/internal/PortalInstanceLifecycleListenerManagerImpl.java), [CTPortletPermissionPortalInstanceLifecycleListener](https://github.com/liferay/liferay-portal/blob/7.4.3.120-ga120/modules/apps/change-tracking/change-tracking-web/src/main/java/com/liferay/change/tracking/web/internal/instance/lifecycle/CTPortletPermissionPortalInstanceLifecycleListener.java)
- 생성 · 집행: [ResourceLocalServiceImpl](https://github.com/liferay/liferay-portal/blob/7.4.3.120-ga120/portal-impl/src/com/liferay/portal/service/impl/ResourceLocalServiceImpl.java), [ResourcePermissionLocalServiceImpl](https://github.com/liferay/liferay-portal/blob/7.4.3.120-ga120/portal-impl/src/com/liferay/portal/service/impl/ResourcePermissionLocalServiceImpl.java), [ServiceContext](https://github.com/liferay/liferay-portal/blob/7.4.3.120-ga120/portal-kernel/src/com/liferay/portal/kernel/service/ServiceContext.java), [BlogsEntryLocalServiceImpl](https://github.com/liferay/liferay-portal/blob/7.4.3.120-ga120/modules/apps/blogs/blogs-service/src/main/java/com/liferay/blogs/service/impl/BlogsEntryLocalServiceImpl.java), [BlogsEntryServiceImpl](https://github.com/liferay/liferay-portal/blob/7.4.3.120-ga120/modules/apps/blogs/blogs-service/src/main/java/com/liferay/blogs/service/impl/BlogsEntryServiceImpl.java), [BlogsEntryModelResourcePermissionWrapper](https://github.com/liferay/liferay-portal/blob/7.4.3.120-ga120/modules/apps/blogs/blogs-service/src/main/java/com/liferay/blogs/internal/security/permission/resource/BlogsEntryModelResourcePermissionWrapper.java), [BlogsPortletResourcePermissionWrapper](https://github.com/liferay/liferay-portal/blob/7.4.3.120-ga120/modules/apps/blogs/blogs-service/src/main/java/com/liferay/blogs/internal/security/permission/resource/BlogsPortletResourcePermissionWrapper.java), [ModelResourcePermissionRegistryUtil](https://github.com/liferay/liferay-portal/blob/7.4.3.120-ga120/portal-kernel/src/com/liferay/portal/kernel/security/permission/resource/ModelResourcePermissionRegistryUtil.java), [DefaultPortletResourcePermission](https://github.com/liferay/liferay-portal/blob/7.4.3.120-ga120/portal-kernel/src/com/liferay/portal/kernel/internal/security/permission/resource/DefaultPortletResourcePermission.java), [WorkflowedModelPermissionLogic](https://github.com/liferay/liferay-portal/blob/7.4.3.120-ga120/portal-kernel/src/com/liferay/portal/kernel/security/permission/resource/WorkflowedModelPermissionLogic.java), [StagedModelPermissionLogic](https://github.com/liferay/liferay-portal/blob/7.4.3.120-ga120/portal-kernel/src/com/liferay/portal/kernel/security/permission/resource/StagedModelPermissionLogic.java), [AdvancedPermissionChecker](https://github.com/liferay/liferay-portal/blob/7.4.3.120-ga120/portal-impl/src/com/liferay/portal/security/permission/AdvancedPermissionChecker.java), [InlineSQLHelperImpl](https://github.com/liferay/liferay-portal/blob/7.4.3.120-ga120/modules/apps/portal-security/portal-security-permission-impl/src/main/java/com/liferay/portal/security/permission/internal/InlineSQLHelperImpl.java), [인라인 SQL 템플릿](https://github.com/liferay/liferay-portal/blob/7.4.3.120-ga120/modules/apps/portal-security/portal-security-permission-impl/src/main/resources/custom-sql/default.xml), [PermissionCacheUtil](https://github.com/liferay/liferay-portal/blob/7.4.3.120-ga120/portal-impl/src/com/liferay/portal/security/permission/PermissionCacheUtil.java), [ResourcePermissionModelListener](https://github.com/liferay/liferay-portal/blob/7.4.3.120-ga120/portal-impl/src/com/liferay/portal/security/permission/ResourcePermissionModelListener.java)
- 관리 화면: [EditRolePermissionsNavigationDisplayContext](https://github.com/liferay/liferay-portal/blob/7.4.3.120-ga120/modules/apps/roles/roles-admin-web/src/main/java/com/liferay/roles/admin/web/internal/display/context/EditRolePermissionsNavigationDisplayContext.java), [edit_role_permissions_form.jsp](https://github.com/liferay/liferay-portal/blob/7.4.3.120-ga120/modules/apps/roles/roles-admin-web/src/main/resources/META-INF/resources/edit_role_permissions_form.jsp), [EditRolePermissionsResourceDisplayContext](https://github.com/liferay/liferay-portal/blob/7.4.3.120-ga120/modules/apps/roles/roles-admin-web/src/main/java/com/liferay/roles/admin/web/internal/display/context/EditRolePermissionsResourceDisplayContext.java), [RolesAdminPortlet](https://github.com/liferay/liferay-portal/blob/7.4.3.120-ga120/modules/apps/roles/roles-admin-web/src/main/java/com/liferay/roles/admin/web/internal/portlet/RolesAdminPortlet.java), [Language_en.properties](https://github.com/liferay/liferay-portal/blob/7.4.3.120-ga120/modules/apps/portal-language/portal-language-lang/src/main/resources/content/Language_en.properties)

**공식 문서**

- [liferay-resource-action-mapping_7_4_0.dtd 참조](https://resources.learn.liferay.com/reference/latest/en/dxp/definitions/liferay-resource-action-mapping_7_4_0.dtd.html)
- [Portal Properties 참조](https://resources.learn.liferay.com/reference/latest/en/dxp/propertiesdoc/portal.properties.html)
- [Objects: Permissions Framework Integration](https://learn.liferay.com/w/dxp/low-code/objects/understanding-object-integrations/permissions-framework-integration)
- 역할 문서(앞선 조사에서 인용): [Understanding Roles and Permissions](https://learn.liferay.com/w/dxp/security-and-administration/users-and-permissions/roles-and-permissions/understanding-roles-and-permissions), [Defining Role Permissions](https://learn.liferay.com/w/dxp/security-and-administration/users-and-permissions/roles-and-permissions/defining-role-permissions)

조사 방법: 태그를 부분 복제(트리만)한 뒤 관련 경로만 받아 읽었다. 외부로 보낸 것은 공개 저장소 · 공개 문서 요청뿐이다.
