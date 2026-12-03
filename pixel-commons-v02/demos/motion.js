import { character, loadMascot, mascotStatus, MOTION_STATES } from '../lib/character.js';
import { directionWorkbench, directionControls, directionProof } from './direction-workbench.js';
import { syncMotion } from './sync-motion.js';
import { example } from '../lib/docs-example.js';

const css = new URL('./character-study.css', import.meta.url);
const gifs = new URL('../lib/assets/character/gifs/', import.meta.url);
const names = {
  idle: '대기', walking: '걷기', running: '달리기', loading: '로딩', working: '작업',
  thinking: '생각', searching: '검색', sleeping: '잠듦', success: '성공', error: '오류', celebration: '축하',
};
const intervals = [
  ['press', '누름'], ['fast', '색 전환'], ['frame', '한 걸음'], ['base', '패널 이동'], ['scene', '장면 전환'],
];

export function render(host) {
  const life = new AbortController();
  const doc = document.createElement('div');
  doc.className = 'pc-character-doc';
  doc.innerHTML = `
    <link rel="stylesheet" href="${css}">
    <section class="pc-char-block" data-sync></section>
    <section class="pc-char-block" aria-labelledby="pc-motion-heading">
      <h2 id="pc-motion-heading" tabindex="-1">방향과 프레임</h2>
      <div class="pc-char-workbench">
        <figure class="pc-char-stage">
          <div class="pc-motion-floor"><canvas width="64" height="64" aria-hidden="true" hidden></canvas></div>
          <figcaption data-summary></figcaption>
        </figure>
        <div class="pc-char-controls">
          <label><span>동작</span><br><select class="pc-select" data-clip>
            ${MOTION_STATES.map(name => `<option value="${name}" ${name === 'walking' ? 'selected' : ''}>${names[name]} · ${name}</option>`).join('')}
          </select></label>
          <label><span>원도 크기</span><br><select class="pc-select" data-size><option value="32">32 × 32</option><option value="64" selected>64 × 64</option></select></label>
          ${directionControls}
          <label class="pc-char-inlinecheck"><input type="checkbox" data-outline> 어두운 바탕용 테</label>
          <div class="pc-char-actions"><button type="button" class="pc-button" data-play disabled>재생</button>
            <button type="button" class="pc-button" data-next disabled>다음 프레임</button></div>
          <a data-gif>기본 원도 걷기 GIF 열기</a>
          <p class="pc-char-note" data-feedback role="status">원화를 불러오고 있습니다.</p>
        </div>
      </div>
      ${directionProof}
      <div class="pc-char-track" role="group" aria-label="프레임과 지속 시간"></div>
      <output data-frame aria-live="off"></output>
    </section>
    <section class="pc-char-block" aria-labelledby="pc-time-heading">
      <h2 id="pc-time-heading">인터페이스의 박자</h2>
      <p class="pc-char-note">표식을 함께 움직여 조작과 화면 전환에 쓰는 시간을 비교합니다.</p>
      <div class="pc-char-tokens">${intervals.map(([id,label]) => `
        <div class="pc-char-token" data-token="${id}" style="--travel:var(--pc-time-${id});--curve:var(--pc-ease)">
          <span>${label}</span><div class="pc-char-rail" aria-hidden="true"><i class="pc-char-chip"></i></div>
          <output></output>
        </div>`).join('')}</div>
      <div class="pc-char-actions"><button type="button" class="pc-button" data-travel>함께 움직이기</button></div>
    </section>`;
  host.replaceChildren(doc);
  const cleanupSync = syncMotion(doc.querySelector('[data-sync]'));
  const one = selector => doc.querySelector(selector);
  const clip = one('[data-clip]');
  const size = one('[data-size]');
  const outline = one('[data-outline]');
  const track = one('.pc-char-track');
  const feedback = one('[data-feedback]');
  const play = one('[data-play]');
  const next = one('[data-next]');
  let player;
  let art;
  let current;
  let currentTimeline;
  const motionOn = () => document.documentElement.dataset.motion !== 'off';
  const direction = directionWorkbench(doc, () => player, () => art, life.signal);
  const motion = new MutationObserver(() => {
    player?.setClip(clip.value, { autoplay: motionOn() });
  });
  motion.observe(document.documentElement, { attributes: true, attributeFilter: ['data-motion'] });

  function drawTimeline(id) {
    if (!art || id === currentTimeline) return;
    const seq = art.clips[id];
    currentTimeline = id;
    track.replaceChildren(...seq.frames.map((frame, i) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.dataset.index = i;
      btn.setAttribute('aria-label', `${i+1}번째 프레임, ${frame.ms}밀리초`);
      btn.innerHTML = `${String(i+1).padStart(2, '0')}<small>${frame.ms}ms</small>`;
      btn.addEventListener('click', () => player?.seek(i));
      return btn;
    }));
  }

  function update(snap) {
    if (life.signal.aborted) return;
    current = snap;
    direction.update(snap);
    drawTimeline(snap.clip);
    const seq = art.clips[snap.clip];
    const cycle = seq.frames.reduce((sum, f) => sum + f.ms, 0);
    const facing = { front: '정면', left: '왼쪽', right: '오른쪽' }[snap.renderedDirection] || '기존 시점';
    const summary = `${names[snap.clip]} · ${facing} · ${snap.size}px`;
    one('[data-summary]').textContent = summary;
    one('[data-frame]').textContent = `${snap.frame+1} / ${snap.count} 프레임 · 전체 ${(cycle/1000).toLocaleString('ko-KR')}초`;
    for (const btn of track.children) btn.setAttribute('aria-pressed', String(+btn.dataset.index === snap.frame));
    next.disabled = !snap.ready;
    play.disabled = !snap.ready || media.matches || !motionOn();
    play.textContent = snap.playing ? '일시정지' : '재생';
    const message = snap.ready ? '' : mascotStatus(snap.error);
    if (message !== feedback.textContent) feedback.textContent = message;
    feedback.hidden = !message;
  }

  function gifLink() {
    const key = clip.value;
    one('[data-gif]').href = new URL(`${key}.gif`, gifs).href;
    one('[data-gif]').textContent = `기본 원도 ${names[key]} GIF 열기`;
  }

  clip.addEventListener('change', () => {
    gifLink();
    player?.setClip(clip.value, { autoplay: motionOn() });
  });
  size.addEventListener('change', () => player?.setSize(Number(size.value)));
  outline.addEventListener('change', () => {
    player?.setOutline(outline.checked);
  });
  play.addEventListener('click', () => current?.playing ? player.pause() : player?.play());
  next.addEventListener('click', () => player?.step(1));
  gifLink();

  let end = false;
  const tokens = [...doc.querySelectorAll('[data-token]')];
  const media = matchMedia('(prefers-reduced-motion: reduce)');
  function syncTiming() {
    tokens.forEach(row => {
      row.querySelector('output').textContent = getComputedStyle(row).getPropertyValue(`--pc-time-${row.dataset.token}`).trim();
    });
  }
  media.addEventListener('change', () => {
    syncTiming();
    if (current) update(current);
  }, { signal: life.signal });
  syncTiming();
  one('[data-travel]').addEventListener('click', () => {
    end = !end;
    tokens.forEach(row => { row.dataset.end = String(end); });
  });

  (async () => {
    art = await loadMascot();
    if (life.signal.aborted) return;
    player = await character(one('canvas'), {
      state: clip.value, size: Number(size.value), outline: outline.checked, autoplay: motionOn(), direction: direction.getDirection(),
      signal: life.signal, onChange: update, visibilityTargets: [track],
    });
    if (life.signal.aborted) return;
    direction.connect();
    if (current.clip !== clip.value) player.setClip(clip.value, { autoplay: motionOn() });
    await player.setSize(Number(size.value));
    await player.setOutline(outline.checked);
  })().catch(error => {
    if (life.signal.aborted) return;
    feedback.hidden = false;
    feedback.textContent = mascotStatus(error);
  });

  example(doc, '동작 전환과 한 프레임 이동', `<canvas id="motion" width="64" height="64" aria-label="캐릭터 동작" role="img"></canvas>
<button type="button" id="celebrate">축하 재생</button>
<button type="button" id="step">다음 프레임</button>
<script type="module">
  import { character } from './lib/character.js';

  const player = await character(document.querySelector('#motion'), {
    state: 'walking', size: 64
  });
  document.querySelector('#celebrate').addEventListener('click', () => {
    player.setClip('celebration', { autoplay: true });
  });
  document.querySelector('#step').addEventListener('click', () => player.step(1));
  window.addEventListener('pagehide', () => player.destroy(), { once: true });
<\/script>`);
  example(doc, 'UI 전환에 모션 토큰 쓰기', `.indicator {
  transform: translateX(0);
  transition: transform var(--pc-time-base) var(--pc-ease);
}
.indicator[data-complete="true"] {
  transform: translateX(2rem);
}`);
  example(doc, '방향이 있는 걸음', `const player = await character(canvas, {
  state: 'walking', direction: 'left', size: 64, autoplay: true
});
await player.setDirection('right');
// 승인된 원래 시점으로 돌아갑니다.
await player.setDirection();`);
  return () => { direction.destroy(); cleanupSync(); motion.disconnect(); life.abort(); };
}
