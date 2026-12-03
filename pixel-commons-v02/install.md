# Pixel Commons 프로젝트 설치

공개 문서와 예제는 바로 읽을 수 있다. 패키지는 지정 프로젝트 평가용이다. 에이전트는 먼저 읽기 전용으로 대상 경로·판본·기한·허가 범위를 확인한다. 해당 확인 전에 mkdir, npm init, 임시 서비스 초안 등 프로젝트 쓰기를 시작하지 않는다. 공식 [manifest.json](manifest.json)이 현재 설치 후보와 SHA-256의 기준이다.

## 프로젝트와 판본 선택

작업할 앱의 실제 루트에서 기존 package.json, 잠금 파일, workspace 설정, 진입점, 기존 테마와 설치된 Pixel Commons를 확인한다. monorepo에서는 이번 앱에 적용한다. 기존 호환 설치와 허가가 있으면 재사용한다. 프레임워크나 패키지 관리자를 바꾸기 전에 현재 구조에서 ES 모듈과 CSS를 읽을 수 있는지 확인한다.

- UI·토큰·아이콘·차트·일반 UI 모션에는 **core**를 선택한다. 캐릭터 원도 및 재생기는 포함되지 않는다.
- 캐릭터가 요청되고 해당 프로젝트에 캐릭터 **전달 및 사용**이 허가되면 **ui**를 선택한다. 두 패키지는 UI 기능이 겹치므로 한 앱에 하나를 사용한다. 기존 ui 프로젝트는 기존 import와 API를 보존한다.
- 평가용 **skill**은 프로젝트에 두는 설명서다. 전역 설치 없이 Codex, Claude Code 또는 Cursor가 파일을 읽을 수 있는 구조다. 실제 검증한 환경은 홈페이지의 시험 기록을 따른다. Git 이력에서 발견한 옛 배포물을 설치 후보로 사용하지 않는다.

## 접근 권한과 전달 위치

프로젝트에 사전 전달된 평가 기록을 확인한다. `PIXEL_COMMONS_GRANT` 환경 변수가 있으면 그 값은 운영자가 제공한 **로컬 기록 파일 경로**다. 또는 사용자가 별도로 지정해 준 기록을 사용한다. 평가 기록은 이용 범위와 전달 위치를 안내한다. 일반 공개 사용권을 만드는 파일이 아니며 에이전트가 승인자 대신 작성하지 않는다. 실제 수신자·프로젝트 권한 및 에이전트의 읽기/쓰기 권한을 따른다.

기록의 구조 예시 (설명용 값이며 허가 효력 없음):

```json
{
  "recipient": "<지정 평가자>",
  "projectRoot": "<대상 프로젝트 절대 경로>",
  "purpose": "<승인된 평가 용도>",
  "validUntil": "<ISO 8601 종료 시각과 시간대>",
  "version": "0.2.1",
  "scope": {"install": true, "characterDelivery": false, "characterUse": false},
  "artifacts": {
    "core": {"path": "<전달받은 UI·차트 전용 tgz의 절대 경로>"},
    "skill": {"path": "<전달받은 평가 Skill 묶음의 절대 경로>"}
  }
}
```

현재 프로젝트 루트의 realpath, 수신자, 용도, 기한, 버전 및 scope를 대조한다. 전달은 운영자가 제공한 로컬 파일 또는 각 항목의 `path` 대신 지정된 만료 가능한 HTTPS `url`로 받을 수 있다. `downloadUrl: null`은 익명 다운로드가 제공되지 않는다는 뜻이다. 권한 있는 전달처에서만 파일을 가져온다. 토큰·서명 URL·평가 기록 본문은 로그·소스·lockfile에 기록하지 않는다. 승인 기록이 없거나 만료·대상 불일치·범위 부족이면 파일을 받거나 프로젝트를 변경하기 전에 필요한 승인 한 가지만 요청한다. 이미 정당하게 설치된 판본은 그 승인 범위에서 쓸 수 있다.

## 파일 확인 및 설치

1. 선택한 패키지와 평가 Skill을 로컬에서 읽고 SHA-256을 계산한다. 공개 manifest의 같은 버전·artifact id의 값과 같아야 한다. 예를 들어 `shasum -a 256 "$artifact"` 또는 `sha256sum "$artifact"`를 사용할 수 있다. 다르면 설치를 중단한다.
2. 압축을 풀기 전에 멤버 경로와 종류를 검사한다. UI는 `package/`, Skill은 `pixel-commons/` 아래의 일반 파일만 사용한다. 절대경로, 상위 이동, 링크, 중복 엔트리를 거절한다. UI의 package.json에서 name·version·exports·private·license를 manifest와 대조하고 LICENSE.md·ASSET_LICENSE.md·THIRD_PARTY_NOTICES.md와 폰트 원문을 보존한다.
3. 번들러가 있는 앱은 지정 아카이브를 프로젝트가 접근 가능한 **비공개 로컬** 위치에 두고 기존 패키지 관리자와 잠금 파일을 사용한다. 예를 들어 npm은 `npm install --offline --ignore-scripts ./vendor-eval/core.tgz`를 지원한다. 경로는 실제 검증한 파일에 맞춘다. 필요한 경우에만 의존성을 추가한다. 새 패키지의 원격 설치 스크립트를 실행할 필요가 없다. 공개 저장소에 tgz나 전용 자산을 커밋하지 않는다.
4. 빌드 도구 없는 정적 앱은 안전하게 검증한 `package/lib/`를 로컬 모듈 디렉터리에 두고 세 고지도 나란히 복사한다. CSS는 그 아래 `pixel-commons.css`, JS는 `index.js`를 상대 경로로 연결한다. 폰트 상대 경로를 보존한다. HTTP로 서빙해 렌더를 확인한다.
5. 평가 Skill은 예를 들어 `.pixel-commons/skills/pixel-commons/` 아래에 분리하여 SKILL.md·참고 문서·고지를 함께 둔다. 에이전트가 해당 파일을 직접 읽으면 된다. 사용자의 지시나 기존 프로젝트 관례가 있을 때만 전용 에이전트 설정을 추가한다. Skill 내 ui 예제를 core에 사용할 때는 공통 export의 패키지명만 설치본에 맞춘다. core에는 character export가 없다.

## 실제 화면에 적용

호환되는 theme·palette·pixel 값을 [부품 목록](components.json)과 대조한다. `enhance(root)`는 마운트 시 한 번 호출하고 그 반환 함수를 언마운트에 호출한다. `chart(host, options)`는 수치가 변할 때 `update()`, 화면을 떠날 때 `destroy()`를 쓴다. React/Vue에서는 DOM이 생긴 뒤 연결하고 서버 렌더 중에는 DOM API를 호출하지 않는다. 실제 적용한 앱에서 제어 하나를 키보드로 조작하고 차트의 값·접근성 표현, 작은 화면, 폰트·스타일 요청 오류를 확인한다. 캐릭터를 명시적으로 사용한 경우에만 원도·축소 모션도 확인한다.

## Examples

[정적 HTML과 프레임워크별 코드](examples/)에서 같은 데이터 차트를 비교할 수 있다. 별도 어댑터를 설치할 필요가 없다. 다른 앱에서는 설치된 로컬 패키지와 자산을 사용한다.
