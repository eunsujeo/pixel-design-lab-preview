# CHAR-04 모션 자산과 재생기 계약

## 아틀라스와 GIF

`art/manifest.json`은 CHAR-02와 같은 버전 1 형식이다. 필수 키는 `version: 1`, `origin`, `grid: { cols }`, `sizes`, `clips`다. `name`, `revision`, `defaultSize`, `expressions`는 선택이다. 예시는 첫 대기 동작만 보여 준다.

```json
{
  "version": 1,
  "name": "대표 캐릭터",
  "origin": { "status": "confirmed", "source": "CHAR-03R 승인 원화" },
  "grid": { "cols": 8 },
  "defaultSize": 64,
  "sizes": {
    "32": { "light": "atlas-32.png", "dark": "atlas-32-dark.png", "baseline": 1 },
    "64": { "light": "atlas-64.png", "dark": "atlas-64-dark.png", "baseline": 3 }
  },
  "clips": {
    "idle": { "loop": true, "poster": 0, "frames": [{ "cell": 0, "ms": 900 }, { "cell": 1, "ms": 100 }] }
  }
}
```

- 필수 상태는 `idle`, `walking`, `running`, `loading`, `working`, `thinking`, `searching`, `sleeping`, `success`, `error`, `celebration`이다. 제작 중에는 `idle`과 준비된 상태만 받을 수 있다. 공개판은 11개를 모두 공급한다.
- 각 동작은 `loop: boolean`, `poster`와 `frames: [{ cell, ms }]`를 가진다. `poster`는 해당 동작 안의 0부터 시작하는 정지 프레임 인덱스이며 생략하면 첫 장이다. `ms`는 양의 정수 밀리초다. 성공·오류·축하는 `loop: false`로 마지막 자세에 정지한다.
- 투명 PNG의 정사각 칸은 왼쪽 위부터 행 우선으로 번호를 매긴다. 두 크기와 외곽선 변형은 같은 열 수와 칸 번호를 쓴다. 경로는 매니페스트 상대다. `baseline`은 칸 아래에서 바닥선까지의 원도 px다. `sizes[n].light`는 원화이고 `sizes[n].dark`는 테를 더한 선택 파일이다. `dark`가 없으면 `light`를 쓴다.
- CHAR-04의 납품 크기는 32·64px다. 같은 로더를 쓰는 제품의 이전 원화 비교는 CHAR-02 매니페스트의 48px와 `walk` 동작도 읽을 수 있다.
- `origin.status`는 `pending`, `confirmed`, `new` 중 하나다. 원화 인계 전에는 `pending` 또는 매니페스트 404를 사용한다. 오류와 준비 중을 화면에서 구분한다.
- 개별 GIF 이름은 `gifs/{state}.gif`다. 동작 키의 철자를 그대로 쓴다. GIF는 사용자가 링크를 열 때 로드한다.

## ES 모듈

```js
import { loadMascot, createAnimator } from './animation.js';

const art = await loadMascot();
const player = createAnimator(canvas, art, {
  size: 32,
  clip: 'loading',
  autoplay: true,
  enabled: true,
  outline: false,
  onChange: ({ clip, frame, count, playing, ready, enabled, error, size, outline }) => {
    // frame은 0부터 시작한다. 상태 문구와 수치는 화면의 HTML에서 유지한다.
  },
});

await player.ready;
player.setClip('success', { autoplay: true });
await player.setOutline(true);
await player.setEnabled(false);
player.destroy();
```

`loadMascot(url?)`은 준비 상태를 확인하고 `sizes`, `baselines`, `clips`, `defaultSize`, `origin`을 제공한다. 기본 URL은 모듈 옆 `./art/manifest.json`이다. `createAnimator`는 `ready`, `setClip(id, { autoplay = false })`, `setSize(px)`, `setEnabled(boolean)`, `setOutline(boolean)`, `play()`, `pause()`, `seek(index)`, `step(offset)`, `destroy()`를 제공한다. `setTheme('light'|'dark')`는 CHAR-02 호환 별칭이며 페이지 테마와 외곽선은 UI에서 독립적으로 정할 수 있다. 제공된 동작은 `art.clips[id]`로 확인한다. `MOTION_STATES`는 공개하는 열한 동작, `SETTINGS`는 공유 설정 키의 모음이다.

움직임 줄이기는 자동 재생을 정지 포스터로 바꾼다. 모션 작업대의 명시적인 재생과 프레임 이동은 가능하다. `createAnimator`의 `visibilityTargets`에는 같은 프레임을 표시하는 보조 캔버스를 넘길 수 있다. 주 캔버스와 보조 캔버스가 모두 화면 밖에 있거나 탭이 숨겨지면 재생 타이머를 중단한다. `mascotStatus(error, enabled)`로 대기·실패·표시 끔 문구를 공유한다.

화면 간 옵션 키는 `char-04.theme` (`light|dark`), `char-04.character-visible` (`true|false`), `char-04.outline` (`true|false`), 동작 딥링크는 `motion.html?state={state}`다. 상대 경로를 사용하므로 실험 디렉터리나 공개 하위 경로에서 같은 링크가 작동한다.

외곽선 저장값이 없는 첫 방문은 인물이 놓이는 면을 기준으로 한다. 재킷과 바탕의 대비가 2:1 미만인 어두운 무대에서 기본으로 켜고, 밝은 무대에서는 선택지를 숨긴다. 어두운 무대에서 사용자가 바꾼 설정은 다음 방문 때 적용한다.
