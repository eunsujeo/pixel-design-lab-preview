# 데이터 시각화

`lib/pixel-commons.css`를 로드한 뒤 ES 모듈의 `chart`를 가져온다. 차트 한 개는 DOM 요소 한 개를 사용한다.

```js
import { chart } from './lib/charts.js';

const plot = chart(document.querySelector('#traffic'), {
  type: 'area',
  title: '시간대별 순유입',
  labels: ['09시', '12시', '15시', '18시'],
  values: [24, -8, null, 37],
  unit: '명'
});
plot.update({ values: [31, 0, null, 42] });
// 화면을 제거할 때
plot.destroy();
```

| type | 입력과 읽는 방법 |
| --- | --- |
| `counter` | `values: [1234]`. 이전 값에서 새 값까지 센다. |
| `digits` | `values: [9999.5]`. 소수점을 기준으로 바뀐 자리만 움직인다. |
| `bar`, `line`, `area`, `sparkline` | 숫자 배열. 막대와 면은 0을 기준으로 하며, 결측 지점에서 선과 면이 끊어진다. |
| `donut` | 음이 아닌 구성량 배열. 항목 이름은 `labels`, 조각의 비율은 값의 합으로 계산한다. |
| `heatmap` | 순서가 있는 숫자 배열. `columns: 7`이면 일곱 칸씩 배치한다. 셀을 누르거나 화살표로 이동하면 정확한 값을 읽을 수 있다. |
| `progress` | `values: [82], max: 120`. 막대의 길이는 0~100% 사이이고 원수치와 초과율은 표시된다. |
| `timeline` | `values: [{label: '접수', status: 'done', detail: '09:15'}, {label: '검토', status: 'active'}]`. 상태는 `done`, `active`, `pending`, `error`다. |

- 값은 유한한 숫자 또는 `null`이다. 0은 관측값이며 `null`은 미수집이다. 빈 배열도 사용할 수 있다. 금액·시간·개수 단위는 `unit`, 숫자 지역 형식은 `locale`로 지정한다. `precision`은 표시할 소수 자릿수다. 직접 표기하려면 단위까지 포함한 `format: n => formatter.format(n)`을 전달한다.
- `compact: true`는 작은 인라인 추세도에 맞춰 제목과 숫자를 줄이고 데이터 표를 접은 자리까지 생략한다. 해당 화면에서 정확한 값을 별도로 제공하는 경우에 쓴다.
- `update({ ... })`는 제공한 옵션만 교체한다. `labels`를 제공하는 경우 값과 길이가 맞아야 한다. 항목 수를 바꿀 때 두 배열을 함께 전달한다. `destroy()`는 애니메이션·관찰자·미디어 설정 구독을 정리한다.
- `motion: false`는 즉시 갱신한다. 시스템의 동작 줄이기를 존중한다. `pixel: 'quiet' | 'expressive'`는 스타일만 바꾸며, 생략하면 상위 요소의 픽셀 강도를 따른다. 데이터 표와 접근성 상태는 전환을 기다리지 않고 새 값을 제공한다.
