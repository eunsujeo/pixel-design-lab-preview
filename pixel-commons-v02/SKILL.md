---
name: pixel-commons-discovery
description: Discover a compatible Pixel Commons release, resolve owner or project evaluation access, and apply its controls, charts or optional character assets when a user requests Pixel Commons.
---

# Pixel Commons 프로젝트에 적용하기

허가 확인 전에는 읽기 전용으로 조사한다. 폴더 생성·앱 초기화·초안 작성은 대상 프로젝트와 이용 범위를 확인한 뒤 시작한다. [릴리스 목록](manifest.json)에서 현재 프로젝트가 쓸 수 있는 판본과 자산 조건을 확인하고 [설치 안내](install.md)를 따른다. 설치와 브라우저 확인은 요청을 받은 에이전트가 수행한다.

1. 프로젝트 루트·프레임워크·패키지 관리자·잠금 파일·기존 Pixel Commons 판본을 확인한다. 필요한 기능과 가장 작은 호환 패키지를 고른다.
2. [설치 안내](install.md)의 고정 위치에서 사전 등록된 소유자 검증기와 manifest의 SHA-256을 먼저 확인한다. 소유자 확인에 성공하면 0.2.2 로컬 캐시를 사용하며 프로젝트별 grant를 요청하지 않는다. 소유자 권한 밖의 외부 사용자는 기존 0.2.1 평가 기록을 확인한다. 공개 데모 자산을 패키지로 수집하지 않는다.
3. 지정 전달 파일의 해시·manifest·고지를 확인한다. 프로젝트 안에서 설치하고 같은 이용 범위의 프로젝트용 Skill을 읽는다. 이미 맞는 설치가 있으면 재사용한다.
4. 소유자 프로젝트의 라이브러리 커밋 전에는 검증기의 --for-commit을 실행한다. 공개 서비스에는 실제 런타임과 고지만 배포한다.
5. [부품](components.json), [모션과 차트](motion.json), [캐릭터](characters.json), [실제 예제](examples/)에서 필요한 부분만 선택한다. 테마·포커스·축소 모션 및 첫 렌더와 값 갱신을 실제 브라우저에서 확인한다.
