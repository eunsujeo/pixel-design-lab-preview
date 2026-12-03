# Pixel Commons v0.2.0

한국어 제품 인터페이스용 디자인 토큰, 네이티브 HTML 컨트롤, 픽셀 아이콘, 데이터 시각화와 캐릭터 재생기를 담은 ES 모듈 패키지다. [문서와 서비스 사례](https://eunsujeo.github.io/pixel-design-lab-preview/pixel-commons-v02/)

## 가져오기

[패키지](https://eunsujeo.github.io/pixel-design-lab-preview/pixel-commons-v02/downloads/pixel-commons-ui-0.2.0.tgz)를 내려받아 프로젝트에서 설치한다.

```sh
npm install ./pixel-commons-ui-0.2.0.tgz
```

CSS 파일을 가져올 수 있는 번들러에서는 아래와 같이 사용한다.

```js
import '@pixel-commons/ui/style.css';
import { enhance, chart, icon } from '@pixel-commons/ui';

const root = document.querySelector('main');
const dispose = enhance(root);
root.querySelector('button').append(icon('reload'));
const timeline = chart(root.querySelector('.history'), {
  type: 'line', title: '처리량', unit: '건',
  labels: ['월', '화', '수'], values: [0, null, 12]
});
root.querySelector('button').onclick = () => timeline.update({ values: [0, 3, 15] });
// 화면을 제거할 때 timeline.destroy()와 dispose()를 호출한다.
```

정적 HTML에서는 압축을 풀고 `package/lib/` 전체를 `vendor/pixel-commons/`에 복사한다. 아래 예제는 HTTP 서버에서 그대로 실행할 수 있다.

```html
<!doctype html>
<html lang="ko" data-theme="light" data-pixel="quiet" data-accent="blue">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>주간 처리량</title>
<link rel="stylesheet" href="./vendor/pixel-commons/pixel-commons.css">
<main><h1>주간 처리량</h1><div class="history"></div><button class="pc-button" type="button">다음 주</button></main>
<script type="module">
  import { chart, enhance } from './vendor/pixel-commons/index.js';
  enhance(document.querySelector('main'));
  const view = chart(document.querySelector('.history'), {
    type: 'bar', values: [0, null, 12], labels: ['월', '화', '수'], unit: '건'
  });
  document.querySelector('button').onclick = () => view.update({ values:[0, 8, 17] });
</script>
</html>
```

## 자산과 설정

서비스에서 사용하는 모듈만 가져올 수 있다. 패키지 하위 진입점은 `/components`, `/icons`, `/charts`, `/character`, `/tokens.css`, `/style.css`다. 서체와 아틀라스는 모듈 기준 상대 경로에 둔다. 아이콘은 현재 글자색을 상속한다. 캐릭터는 소비자가 요청한 화면에서 로딩한다.

Galmuri11과 Pretendard의 원 저작권 표시와 SIL OFL 1.1 라이선스는 `lib/assets/fonts/licenses/`에 있다. 캐릭터의 정지 원화는 CHAR-03R, 모션 아틀라스·시간표는 CHAR-04.3에서 가져왔다. [캐릭터 제작·교정 기록](https://github.com/eunsujeo/pixel-design-lab-preview/blob/main/experiments/CHAR-04/art-direction.md)

## 저장소에서 실행

저장소 루트에서 `python3 -m http.server 4180 --bind 127.0.0.1`로 서버를 열고 [문서 사이트](http://127.0.0.1:4180/pixel-commons-v02/)에 접속한다. 패키지는 `pixel-commons-v02/`에서 `npm pack --pack-destination downloads`로 다시 만들 수 있다. [Codex·Claude용 Skill](https://eunsujeo.github.io/pixel-design-lab-preview/pixel-commons-v02/downloads/pixel-commons-skill.tar.gz)

패키지와 Skill 묶음을 함께 재생성하려면 저장소 루트에서 `python3 pixel-commons-v02/tools/package.py`를 실행한다. `python3 pixel-commons-v02/tools/check-package.py`는 다운로드 SHA-256, 묶음과 현재 소스의 일치, CHAR-04.3 아틀라스와 GIF의 바이트 보존을 확인한다.

## v0.2에서 달라진 사용법

기존 import, HTML 클래스, 메서드와 상태 이름을 그대로 쓸 수 있다. 새 색 관계를 쓰려면 문서 루트 또는 패널에 `data-palette="bloom"`, `slate`, `apricot` 중 하나를 지정한다. 팔레트를 생략하면 v0.1의 색을 유지한다. light-dark()를 지원하지 않는 브라우저는 기존 문서 테마로 표시한다. 한 페이지에서 두 바탕을 대조할 때는 각 견본에 `data-theme`과 `data-palette`를 함께 지정한다.

[같은 조작부로 v0.1과 대조](https://eunsujeo.github.io/pixel-design-lab-preview/pixel-commons-v02/compare.html) · [부품별 사용 예제](https://eunsujeo.github.io/pixel-design-lab-preview/pixel-commons-v02/#components) · [독립 프로젝트에서 사용한 화면](https://eunsujeo.github.io/pixel-design-lab-preview/pixel-commons-v02/consumer/)

## 캐릭터의 이동 방향

기본 호출은 원래 동작과 방향을 유지한다. 승인된 정면 대기를 보려면 `{ state: 'idle', direction: 'front' }`, 좌우 시점에서는 `'left'` 또는 `'right'`를 사용한다. 걷기와 달리기의 원래 시점은 오른쪽이다.

```js
import { character } from '@pixel-commons/ui/character';

const actor = await character(canvas, {
  state: 'walking', size: 32, direction: 'left', autoplay: true
});
await actor.setDirection('right');
await actor.setDirection('native'); // 이 동작의 원래 시점
// 화면을 제거할 때 actor.destroy()
```

[걷기·달리기 왕복과 반전 비교](https://eunsujeo.github.io/pixel-design-lab-preview/pixel-commons-v02/?study=direction#motion)

`setDirection()`은 원래 시점으로 복귀한다. `onChange`의 `direction`은 요청값, `renderedDirection`은 해당 장의 실제 시점이다. 방향 정보가 없는 외부 매니페스트는 자기 스프라이트를 계속 사용하고 실제 방향은 `null`로 보고한다. 재생 중 좌우를 바꾸면 승인된 정면 자세를 거쳐 새 방향의 첫 접지 장을 한 박자 표시한다. 멈춘 상태와 동작 줄이기에서는 현재 프레임의 새 방향을 곧바로 표시한다.
