# CHAR-02 · 모션 자산 계약

Creative Director는 `art/`의 원화와 매니페스트를 제공한다. 공개 UI와 Motion Playground는 Design Engineer가 만든 동일한 `animation.js`를 사용한다.

## `art/manifest.json`

아래는 한 동작만 넣어 구조를 보여주는 예시다.

```json
{
  "version": 1,
  "name": "픽셀 공방 마스코트",
  "origin": { "status": "new", "source": "제작 기록", "adopted": [], "redrawn": [] },
  "grid": { "cols": 8 },
  "defaultSize": 64,
  "sizes": {
    "32": { "light": "atlas-32.png", "dark": "atlas-32-dark.png", "baseline": 2 },
    "64": { "light": "atlas-64.png", "baseline": 3 }
  },
  "clips": {
    "idle": { "loop": true, "poster": 0, "frames": [{"cell": 0, "ms": 600}, {"cell": 1, "ms": 150}] }
  },
  "expressions": {
    "neutral": { "label": "기본", "cell": 0 }
  }
}
```

- 동작 키는 `idle`, `walk`, `loading`, `working`, `thinking`, `success`, `celebration`이다. `ms`는 양의 정수 밀리초다. `poster`는 0부터 세는 정지 프레임 인덱스이며, 없으면 첫 장이다. 성공과 축하는 `loop: false`로 한 번 재생하고 마지막 자세에 멈춘다. 움직임 줄이기에서는 설정한 `poster`를 표시한다.
- PNG는 동일한 `grid.cols`의 투명 정사각 격자다. `cell`은 왼쪽 위 0부터 오른쪽으로 매긴 뒤 다음 줄로 이어진다. 크기와 테마가 달라도 같은 칸 ID를 쓴다. 경로는 매니페스트 위치 기준이며 `dark` 생략 시 `light`를 사용한다.
- 권장 파일은 `atlas-32.png`, `atlas-48.png`, `atlas-64.png`와 선택적인 `atlas-<n>-dark.png`다. 별도로 그린 16·24px 원화가 있으면 같은 규칙으로 추가할 수 있다. `baseline`은 각 칸의 아랫변부터 발바닥까지의 원본 px이다. 표정 칸도 같은 크기의 전신 그림이다.
- `origin.status`는 `pending`, `confirmed`, `new` 중 하나다. 채택한 요소는 `adopted`, 다시 그린 요소는 `redrawn`에 적는다. 매니페스트가 없거나 `pending`일 때 그림을 숨기고 일반 HTML로 작업 상태를 전달한다.

## 화면 연결

```js
import { loadMascot, createAnimator } from './animation.js';

try {
  const art = await loadMascot();
  const player = createAnimator(canvas, art, { size: 32, theme: 'light' });
  player.setClip('loading', { autoplay: true });
  // 상태가 바뀌면 player.setClip('success', { autoplay: true });
  // 사용자가 끄면 player.setEnabled(false); 화면을 닫으면 player.destroy();
} catch {
  canvas.hidden = true;
}
```

`setTheme('light'|'dark')`, `setSize(px)`, `setExpression(id)`, `play()`, `pause()`, `seek(index)`를 공개한다. 페이지의 확대율과 배치는 호출부가 정한다. `art.sizes`와 `art.baselines`는 원화 크기와 바닥선 정렬에 사용한다. 화면 테마와 표시 환경설정은 `char-02.theme` (`light|dark`), `char-02.character-visible` (`true|false`)를 공유한다.

두 화면은 `mascotStatus(error, enabled)`로 원화 확인 대기와 파일 읽기 실패를 표시하고, `mascotOriginLabel(art.origin)`으로 새 견본과 출처를 확인한 원화를 구분한다.
