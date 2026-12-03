import { character, mascotStatus } from '../lib/character.js';
import { example } from '../lib/docs-example.js';

const art = new URL('../lib/assets/character/', import.meta.url);
const css = new URL('./character-study.css', import.meta.url);
const sizes = [32, 48, 64, 128];
const views = [['front', '정면'], ['three-quarter', '3/4'], ['side', '측면']];
const expressions = [['neutral', '기본'], ['smile', '미소'], ['thinking', '생각'], ['sleepy', '졸림'], ['flustered', '당황']];
const labels = new Map([...views, ...expressions]);

function picks(entries, thumbnails) {
  return entries.map(([id, label]) => `<button type="button" class="pc-char-pick" data-pose="${id}"
    aria-pressed="${id === 'front'}">${thumbnails ? `<img src="${art}poses/${id}-32.png" width="32" height="32" alt="">` : ''}${label}</button>`).join('');
}

export function render(host) {
  const life = new AbortController();
  const doc = document.createElement('div');
  doc.className = 'pc-character-doc';
  doc.innerHTML = `
    <link rel="stylesheet" href="${css}">
    <section class="pc-char-block" aria-labelledby="pc-char-poses">
      <h2 id="pc-char-poses">캐릭터 원화</h2>
      <div class="pc-char-workbench">
        <figure class="pc-char-stage">
          <img data-main width="64" height="64" alt="검은 단발과 남색 재킷을 입은 대표 캐릭터의 정면">
          <figcaption data-caption></figcaption>
        </figure>
        <div class="pc-char-controls">
          <fieldset><legend>전신 시점</legend><div class="pc-char-types">${picks(views, false)}</div></fieldset>
          <fieldset><legend>얼굴 표정</legend><div class="pc-char-types">${picks(expressions, true)}</div></fieldset>
          <label class="pc-char-inlinecheck"><input data-rim type="checkbox"> 어두운 바탕용 테</label>
          <a data-png download>64px 원화 PNG</a>
        </div>
      </div>
    </section>
    <section class="pc-char-block" aria-labelledby="pc-char-sizes">
      <h2 id="pc-char-sizes">원본 크기 비교</h2>
      <div class="pc-char-native">${sizes.map(n => `<figure><img data-native="${n}" width="${n}" height="${n}" alt=""><figcaption>${n} × ${n}</figcaption></figure>`).join('')}</div>
    </section>
    <section class="pc-char-block" aria-labelledby="pc-char-product">
      <h2 id="pc-char-product">제품에 놓아 보기</h2>
      <div class="pc-char-statusrow" data-pixel="quiet">
        <canvas data-actor width="32" height="32" aria-hidden="true" hidden></canvas>
        <div class="pc-char-statuscopy" role="status"><strong data-job>보고서 준비 완료</strong><span data-detail>주간 활동 · 7일</span></div>
        <button type="button" class="pc-button" data-run>요약 만들기</button>
      </div>
      <label class="pc-char-inlinecheck"><input data-enabled type="checkbox" checked> 상태 옆에 캐릭터 표시</label>
      <p data-image-status class="pc-char-note" role="status"></p>
    </section>`;
  host.replaceChildren(doc);

  const one = selector => doc.querySelector(selector);
  const rim = one('[data-rim]');
  const enabled = one('[data-enabled]');
  const run = one('[data-run]');
  const feedback = one('[data-image-status]');
  let pose = 'front';
  let state = 'idle';
  let timer;
  let player;
  const motionOn = () => document.documentElement.dataset.motion !== 'off';
  const motion = new MutationObserver(() => {
    player?.setClip(state, { autoplay: motionOn() });
  });
  motion.observe(document.documentElement, { attributes: true, attributeFilter: ['data-motion'] });

  function showArt() {
    const folder = rim.checked ? 'poses/dark/' : 'poses/';
    one('.pc-char-stage').toggleAttribute('data-night', rim.checked);
    one('.pc-char-native').toggleAttribute('data-night', rim.checked);
    const url = size => new URL(`${folder}${pose}-${size}.png`, art).href;
    const hero = one('[data-main]');
    hero.src = url(64);
    hero.alt = `검은 단발과 남색 재킷을 입은 대표 캐릭터 · ${labels.get(pose)}`;
    one('[data-caption]').textContent = `${labels.get(pose)} · 64 × 64`;
    one('[data-png]').href = url(64);
    doc.querySelectorAll('[data-native]').forEach(image => {
      image.src = url(image.dataset.native);
      image.alt = `${labels.get(pose)} ${image.dataset.native}px`;
    });
    doc.querySelectorAll('[data-pose]').forEach(button => {
      button.setAttribute('aria-pressed', String(button.dataset.pose === pose));
    });
  }

  doc.querySelectorAll('[data-pose]').forEach(button => {
    button.addEventListener('click', () => { pose = button.dataset.pose; showArt(); });
  });
  rim.addEventListener('change', () => { showArt(); player?.setOutline(rim.checked); });
  enabled.addEventListener('change', async () => {
    if (!player) return;
    await player.setEnabled(enabled.checked);
    if (!life.signal.aborted && enabled.checked) player.setClip(state, { autoplay: motionOn() });
  });
  run.addEventListener('click', () => {
    clearTimeout(timer);
    run.disabled = true;
    state = 'working';
    one('[data-job]').textContent = '주간 보고서 작성 중';
    one('[data-detail]').textContent = '7일간의 활동을 정리하고 있습니다.';
    player?.setClip(state, { autoplay: motionOn() });
    timer = setTimeout(() => {
      state = 'success';
      one('[data-job]').textContent = '주간 보고서를 만들었습니다';
      one('[data-detail]').textContent = '7일 · 활동 기록 24건';
      run.textContent = '다시 만들기';
      run.disabled = false;
      player?.setClip(state, { autoplay: motionOn() });
    }, 1250);
  });
  showArt();

  character(one('[data-actor]'), {
    state, size: 32, autoplay: motionOn(), signal: life.signal,
    onChange({ ready, enabled: visible, error }) {
      if (life.signal.aborted) return;
      const message = error || (!ready && visible) ? mascotStatus(error) : '';
      if (feedback.textContent !== message) feedback.textContent = message;
    },
  }).then(async result => {
    if (life.signal.aborted) return;
    player = result;
    await player.setEnabled(enabled.checked);
    await player.setOutline(rim.checked);
    if (!life.signal.aborted && enabled.checked) player.setClip(state, { autoplay: motionOn() });
  }).catch(error => {
    if (!life.signal.aborted) feedback.textContent = mascotStatus(error);
  });

  example(doc, '제품 상태에 캐릭터 연결하기', `<canvas id="mascot" width="32" height="32" aria-hidden="true"></canvas>
<p id="status" role="status">보고서 작성 중</p>
<button type="button" id="finish">작업 완료</button>

<script type="module">
  import { character } from './lib/character.js';

  const player = await character(document.querySelector('#mascot'), {
    state: 'working', size: 32
  });

  document.querySelector('#finish').addEventListener('click', () => {
    document.querySelector('#status').textContent = '보고서를 만들었습니다';
    player.setClip('success', { autoplay: true });
  });
  window.addEventListener('pagehide', () => player.destroy(), { once: true });
<\/script>`);
  return () => { clearTimeout(timer); motion.disconnect(); life.abort(); };
}
