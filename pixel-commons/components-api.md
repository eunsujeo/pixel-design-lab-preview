# Pixel Commons 컴포넌트 API

CSS는 `lib/pixel-commons.css`를 로드한다. 상호작용이 필요한 화면에서는 `lib/components.js`를 ES 모듈로 가져온다. 예제의 경로는 서비스 HTML이 `templates/`에 있는 경우다.

```html
<link rel="stylesheet" href="../lib/pixel-commons.css">
<script type="module">
	import { enhance } from '../lib/components.js'
	const cleanup = enhance(document.querySelector('main'))
</script>
```

`enhance(root = document)`는 드롭다운, 탭, 대화상자 열기, 툴팁의 Escape 키, 상호작용 상태 선택을 연결한다. 같은 루트에 반복 호출하면 같은 정리 함수를 반환한다. SPA에서 루트를 교체할 때 정리 함수를 호출한다. 입력, 체크박스, 펼침 항목 등의 기본 키보드 동작은 HTML 요소가 맡는다.

## 클래스와 마크업

| 컴포넌트 | 마크업과 선택 상태 |
| --- | --- |
| 버튼 | `button.pc-button` 또는 링크 `a.pc-button[href]`. `data-variant="primary|secondary|quiet|danger"`. 버튼은 `disabled`, 전환 버튼은 `aria-pressed`. |
| 아이콘 버튼 | `button.pc-icon-button[aria-label]`. 내부 장식 아이콘은 `aria-hidden="true"`. |
| 텍스트 입력 | `input.pc-input`. 검색은 `type="search"`. 라벨은 `for`로 연결한다. |
| 긴 글 입력 | `textarea.pc-textarea`. 필수·읽기 전용은 `required`·`readonly`. |
| 선택 상자 | `select.pc-select`와 `option`. 선택값은 네이티브 `change`에서 읽는다. |
| 체크박스 | `label.pc-check` 아래 `input[type="checkbox"]`. 혼합 상태는 `input.indeterminate = true`. |
| 라디오 그룹 | `fieldset.pc-radio-group`, `legend`와 `label.pc-radio` 아래 같은 이름의 라디오 입력. |
| 스위치 | `label.pc-switch` 아래 `input[type="checkbox"][role="switch"]`와 라벨 텍스트. |
| 배지 | `span.pc-badge[data-tone="neutral|accent|success|warning|danger"]`. 색과 함께 상태 이름을 표시한다. |
| 패널 | 제목이 있는 `section.pc-panel`. 필요하면 컨테이너 상태 API를 사용한다. |
| 표 | `div.pc-table-wrap` 안의 `table.pc-table`, `caption`과 범위를 지정한 `th[scope]`. 스크롤이 필요한 표에는 래퍼 이름과 `tabindex="0"`을 준다. |
| 탭 | `[data-pc-tabs].pc-tabs` 안에 `.pc-tablist[role="tablist"]`, `button.pc-tab[role="tab"]`, `.pc-tabpanel[role="tabpanel"]`. 탭의 `id`와 `aria-controls`를 패널의 `aria-labelledby`와 `id`에 연결한다. 활성 탭만 `aria-selected="true"`, 나머지는 `tabindex="-1"`, 비활성 패널은 `hidden`을 둔다. |
| 아코디언 | `details.pc-accordion`와 `summary`. 여러 항목의 동시 열림을 막으려면 같은 `name`을 쓴다. |
| 대화상자 | `dialog.pc-dialog[id][aria-labelledby]`. 호출하는 버튼은 `data-pc-open="대화상자 ID"`. 내부의 `form[method="dialog"]` 버튼으로 결과를 반환한다. |
| 툴팁 | `span.pc-tooltip` 아래 초점을 받을 트리거와 `.pc-tooltip-text[id][role="tooltip"]`. 트리거의 `aria-describedby`로 팁 ID를 연결한다. |
| 토스트 | `div.pc-toasts[aria-label]`을 두고 `showToast(region, message, options?)`를 호출한다. |
| 인라인 알림 | `.pc-alert[data-tone]`. 즉시 알려야 하는 오류만 `role="alert"`를 사용한다. |
| 진행 표시 | 라벨과 `progress.pc-progress[max][value]`. 진행률을 모르면 `value`를 생략한다. |
| 페이지 탐색 | `nav.pc-pagination[aria-label]` 안의 링크나 버튼. 현재 페이지는 `aria-current="page"`. |
| 스켈레톤 | `.pc-skeleton[aria-hidden="true"]`. 접근 가능한 불러오기 상태 문구를 함께 둔다. |
| 드롭다운 | `.pc-dropdown`의 직계 자식은 `button.pc-button[data-pc-menu-button][aria-haspopup="menu"][aria-expanded="false"][aria-controls]`와 `.pc-dropdown-menu[role="menu"][id][hidden]`다. 메뉴 안의 `button`이나 `a`는 `role="menuitem" tabindex="-1"`를 사용한다. |
| 사이드바 | `nav.pc-sidebar[aria-label]`와 링크. 현재 위치는 `aria-current="location"`이나 `aria-current="page"`로 표시한다. 좁은 화면에서 링크를 가로로 접어 배치한다. |
| 내비게이션 | `nav.pc-nav[aria-label]`와 링크. 현재 페이지 링크에 `aria-current="page"`를 준다. 좁은 화면에서 링크가 줄바꿈한다. |
| 빈 상태 | `.pc-empty` 안에 제목, 이유나 안내를 담은 문단, 복구 버튼이나 링크를 둔다. 복구 행동을 묶을 때 `.pc-empty-actions`를 쓴다. 빈 결과가 나올 때 `hidden`을 해제한다. |

사용자가 처음 요청한 20종과 이미 서비스에서 쓰는 긴 글 입력, 패널, 아코디언, 인라인 알림을 포함해 24종을 제공한다.

텍스트 입력, 긴 글 입력, 선택 상자의 오류는 `aria-invalid="true"`로 표시한다. `aria-describedby`로 오류 문구를 연결하고 오류를 고치면 두 속성이 가리키는 상태를 갱신한다. `.pc-field`와 `.pc-help`로 라벨, 입력, 설명을 배치할 수 있다.

## 상호작용과 컨테이너 상태

- 탭은 방향키, Home, End로 초점과 선택이 함께 이동한다. 비활성화된 탭은 건너뛴다. 선택이 바뀌면 탭 그룹에서 `pc:tabchange`가 발생한다. `event.detail`에는 `tab`과 `panel`이 들어 있다.
- 드롭다운은 트리거의 Enter, Space, ArrowDown, ArrowUp으로 연다. 메뉴의 ArrowUp, ArrowDown, Home, End는 사용 가능한 항목으로 이동한다. Escape나 항목 실행 뒤 트리거로 초점을 돌린다. Tab이나 바깥 클릭은 메뉴를 닫는다. 메뉴의 접근 가능한 이름은 트리거 ID를 참조하는 `aria-labelledby`로 연결한다. 메뉴를 트리거의 끝에 맞추려면 `.pc-dropdown`에 `data-align="end"`를 둔다.
- 메뉴 항목에 `data-pc-action="download"`처럼 값을 두면 항목 실행 시 드롭다운에서 `pc:menuaction`이 발생한다. `event.detail`에 `item`과 `action`이 들어 있다. 메뉴 항목이 링크라면 기본 탐색 동작도 유지된다.
- `setCurrent(nav, link, kind = 'page')`는 같은 내비게이션의 이전 `aria-current`를 지우고 선택한 링크에 새 값을 지정한다. 페이지 안의 위치에는 `kind`로 `'location'`을 넘긴다. 링크의 Tab·Enter 동작은 브라우저가 맡는다.
- 대화상자는 모달로 열린다. 브라우저가 내부 초점과 Escape 닫기를 처리한다. 닫은 뒤 초점이 풀리면 호출 버튼으로 돌려준다. 이미 다른 컨트롤에 초점이 있으면 그대로 둔다.
- 툴팁은 포인터 또는 키보드 초점으로 연다. Escape로 닫을 수 있다.
- `showToast(region, message, { tone = 'neutral', duration = 0 } = {})`은 메시지를 문자로 렌더링한다. 닫기 버튼을 제공한다. `duration`은 밀리초이며 0은 사용자가 닫을 때까지 유지한다. 반환값은 토스트를 제거하는 함수다.
- `setStatus(container, state, message?)`는 `data-state`와 `aria-busy`를 갱신한다. 상태는 `ready`, `loading`, `empty`, `error`, `success`, `disabled`다.
- `[data-pc-status]`에는 상태 문구를, `[data-pc-when="empty error"]`에는 해당 상태에서만 보일 콘텐츠를 둔다. 상태 문구를 바로 알리려면 `role="status"`를 지정하고 `[data-pc-content]` 밖에 둔다. 이때 `aria-busy`는 `[data-pc-content]`에 적용된다. 중첩된 상태 영역에는 각각 `data-pc-container`를 붙인다.
- `disabled` 상태에서 입력을 막으려면 컨트롤이나 `fieldset`에 `disabled`를 지정한다.

## 상호작용 상태 보기

`INTERACTION_STATES`는 `default`, `hover`, `active`, `focus`, `disabled`, `loading`, `error` 순서의 목록이다. 각 상태를 바꾸려면 `setInteractionState(group, state, message?)`를 호출한다. `enhance()`로 연결한 `select[data-pc-interaction-select]`에서도 같은 함수를 호출한다.

```html
<div class="pc-interaction" data-pc-interaction data-interaction-state="default">
	<div data-pc-interaction-tools>
		<label for="save-state">저장 버튼 상태 보기</label>
		<select id="save-state" class="pc-select" data-pc-interaction-select>
			<option value="default">기본</option>
			<option value="hover">호버</option>
			<option value="active">활성</option>
			<option value="focus">포커스</option>
			<option value="disabled">비활성</option>
			<option value="loading">로딩</option>
			<option value="error" data-message="초안을 저장하지 못했습니다. 다시 시도하세요.">오류</option>
		</select>
	</div>
	<div data-pc-interaction-content>
		<button class="pc-button" data-pc-state-target type="button">초안 저장</button>
	</div>
	<p data-pc-interaction-message role="status"></p>
</div>
```

- 상태 메시지와 선택기는 `[data-pc-interaction-content]` 밖에 둔다. 콘텐츠와 메시지는 그룹의 직계 자식이다. 상태 선택기는 그룹의 직계 자식이거나 `[data-pc-interaction-tools]`의 직계 자식이다.
- 호버, 활성, 포커스는 외형을 미리 보여 준다. 대표 컨트롤에는 `data-pc-state-target`을 붙일 수 있다. 포커스 보기를 선택해도 브라우저의 실제 초점과 탭 순서는 그대로다.
- 비활성·로딩은 콘텐츠에 `inert`를 적용해 사용자 입력, 클릭, Tab 접근을 막는다. 잠글 때 콘텐츠 안에서 열린 대화상자를 닫는다. 잠금을 풀면 원래 `inert`와 `aria-busy`를 돌려준다. 컨트롤의 기존 `disabled`와 입력값은 그대로 유지된다.
- 오류는 오류 문장과 테두리를 표시한다. 상황에 맞는 문장을 `message` 또는 선택 항목의 `data-message`로 지정한다. 사용자가 오류를 바로 고칠 수 있도록 조작을 허용한다. 개별 입력의 검증에는 해당 입력의 `aria-invalid`를 사용한다.
