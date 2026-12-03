const css = new URL('./direction-workbench.css', import.meta.url);
const moving = new Set(['walking','running']);
const authored = new Set(['idle', ...moving]);

export const directionControls = `
  <label>방향<br><select class="pc-select" data-facing>
    <option value="native">기본 원도</option><option value="front">정면 · 대기</option>
    <option value="left">왼쪽</option><option value="right">오른쪽</option>
  </select></label>
  <label>무대 바탕<br><select class="pc-select" data-ground>
    <option value="theme">문서 테마</option><option value="day">밝게</option><option value="night">어둡게</option>
  </select></label>
  <label class="pc-char-inlinecheck"><input type="checkbox" data-shuttle> 일정 거리 왕복</label>`;

export const directionProof = `
  <link rel="stylesheet" href="${css}">
  <div class="pc-motion-stops" hidden>
    <button class="pc-button" type="button" data-endpoint="start">왼쪽 끝에 놓기</button>
    <button class="pc-button" type="button" data-endpoint="end">오른쪽 끝에 놓기</button>
    <output data-span aria-live="off"></output>
  </div>
  <details class="pc-direction-proof">
    <summary>왼쪽 전용 원도와 반전 비교</summary>
    <p>같은 장에서 앞머리와 귀 안쪽의 픽셀을 비교하세요.</p>
    <label class="pc-char-inlinecheck"><input type="checkbox" data-head checked> 얼굴 확대</label>
    <div class="pc-direction-pair">
      <figure><canvas data-left width="64" height="64" aria-hidden="true"></canvas><figcaption>왼쪽 전용 원도</figcaption></figure>
      <figure><canvas data-mirror width="64" height="64" aria-hidden="true"></canvas><figcaption>오른쪽 원도의 좌우 반전</figcaption></figure>
    </div>
    <output data-proof-label></output>
  </details>`;

export function directionWorkbench(doc, getPlayer, getAsset, signal) {
  const one = selector => doc.querySelector(selector);
  const clip = one('[data-clip]'), facing = one('[data-facing]'), ground = one('[data-ground]');
  const shuttle = one('[data-shuttle]'), stops = one('.pc-motion-stops');
  const floor = one('.pc-motion-floor'), stage = one('.pc-char-stage');
  const sprite = floor.querySelector('canvas');
  const proof = one('.pc-direction-proof');
  const rendered = [one('[data-left]'), one('[data-mirror]')];
  const media = matchMedia('(prefers-reduced-motion: reduce)');
  const frames = rendered.map(() => document.createElement('canvas'));
  let snapshot, sheetKey = '', sheets, fetchRevision = 0;
  let offset = 0, span = 0, origin = 0, pixel = 1, stepSign = 1, lastFrame;
  let active = false, disposed = false;
  const getDirection = () => shuttle.checked ? (stepSign > 0 ? 'right' : 'left') : facing.value;
  const stopsAllowed = () => moving.has(clip.value);
  const canMove = () => !media.matches && document.documentElement.dataset.motion !== 'off';

  function coordinates() {
    const boxWidth = floor.clientWidth;
    const size = Number(one('[data-size]').value);
    const display = sprite.getBoundingClientRect().width || parseInt(getComputedStyle(floor).getPropertyValue('--pose-size'));
    if (!display || !boxWidth) return;
    pixel = Math.max(1, Math.round(display / size));
    // An identical runway spans 48 native 64px cells at most. Both endpoints
    // always leave the whole cel inside the stage, including its optional rim.
    span = Math.max(0, Math.min(Math.floor((boxWidth - display) / pixel), size * .75));
    origin = Math.round((boxWidth - display - span * pixel) / 2);
    offset = Math.min(offset, span);
    floor.style.setProperty('--track-length', span * pixel + 'px');
    floor.style.setProperty('--sole-gap', (getAsset()?.baselines[size] ?? 0) * pixel + 'px');
    stops.querySelector('output').textContent = '편도 ' + span * pixel + 'px';
    position();
  }
  function position() {
    floor.style.setProperty('--pose-left', origin + offset * pixel + 'px');
  }
  function controls() {
    const supports = authored.has(clip.value);
    if (!stopsAllowed()) shuttle.checked = false;
    if (!supports || (facing.value === 'front' && clip.value !== 'idle')) facing.value = 'native';
    shuttle.disabled = !stopsAllowed();
    facing.disabled = !supports || shuttle.checked;
    facing.querySelector('[value="front"]').disabled = clip.value !== 'idle';
    proof.hidden = !supports;
    stops.hidden = !shuttle.checked;
    floor.toggleAttribute('data-shuttle-active', shuttle.checked);
    stage.dataset.nativeSize = one('[data-size]').value;
    syncGround();
    coordinates();
  }
  function syncGround() {
    stage.dataset.backdrop = proof.dataset.backdrop = ground.value;
    proof.dataset.nativeSize = one('[data-size]').value;
    stage.toggleAttribute('data-night', ground.value === 'night');
  }
  function applyDirection() {
    return getPlayer()?.setDirection(getDirection());
  }
  function resetRoute() {
    stepSign = 1;
    lastFrame = undefined;
    offset = 0;
    controls();
    applyDirection();
  }
  function drawProof() {
    if (!proof.open || proof.hidden || !snapshot || !sheets || disposed) return;
    const frame = getAsset().clips[snapshot.clip]?.frames[snapshot.frame];
    if (!frame) return;
    const size = snapshot.size;
    const crop = one('[data-head]').checked ? size / 2 : size;
    const left = (size - crop) / 2;
    sheets.forEach((sheet, i) => {
      sheet.draw(frames[i], frame.cell);
      const canvas = rendered[i];
      if (canvas.width !== crop) canvas.width = canvas.height = crop;
      const ctx = canvas.getContext('2d');
      ctx.clearRect(0,0,crop,crop);
      ctx.save();
      if (i === 1) {
        ctx.translate(crop,0);
        ctx.scale(-1,1);
      }
      ctx.drawImage(frames[i],left,0,crop,crop,0,0,crop,crop);
      ctx.restore();
      canvas.hidden = false;
    });
    one('[data-proof-label]').textContent = (snapshot.frame + 1) + ' / ' + snapshot.count + ' 프레임 · ' + size + 'px · ' + (snapshot.outline ? '외곽선 켬' : '외곽선 끔');
  }
  function refreshProof() {
    if (!proof.open || proof.hidden || !snapshot || !getAsset()) return;
    const { size, outline } = snapshot;
    const key = size + ':' + outline;
    if (key === sheetKey) return drawProof();
    sheetKey = key;
    sheets = undefined;
    const revision = ++fetchRevision;
    rendered.forEach(c => { c.hidden = true; });
    one('[data-proof-label]').textContent = '두 방향 원화 불러오는 중';
    Promise.all(['left','right'].map(f => getAsset().sheet(size,outline,f))).then(pair => {
      if (revision !== fetchRevision || disposed) return;
      sheets = pair;
      drawProof();
    }).catch(() => {
      if (revision !== fetchRevision || disposed) return;
      one('[data-proof-label]').textContent = '방향 원화를 불러올 수 없습니다.';
    });
  }
  function update(next) {
    snapshot = next;
    if (shuttle.checked && next.ready && next.playing && canMove() && next.renderedDirection !== 'front') {
      if (lastFrame !== undefined && lastFrame !== next.frame) {
        const stride = Math.max(1, Math.round(next.size / (next.clip === 'running' ? 9 : 18)));
        offset = Math.max(0, Math.min(span, offset + stepSign * stride));
        position();
        if ((stepSign > 0 && offset === span) || (stepSign < 0 && offset === 0)) {
          stepSign *= -1;
          // Store the frame first: setDirection() may synchronously notify us.
          lastFrame = next.frame;
          applyDirection();
        }
      }
      lastFrame = next.frame;
    } else lastFrame = undefined;
    refreshProof();
  }
  const on = (target, event, fn) => target.addEventListener(event, fn, { signal });
  on(clip, 'change', resetRoute);
  on(facing, 'change', applyDirection);
  on(shuttle, 'change', resetRoute);
  on(ground, 'change', syncGround);
  on(one('[data-head]'), 'change', drawProof);
  on(proof, 'toggle', () => {
    if (proof.open && !sheets) sheetKey = '';
    refreshProof();
  });
  on(one('[data-size]'), 'change', () => { controls(); lastFrame = undefined; });
  on(stops, 'click', e => {
    const button = e.target.closest('[data-endpoint]');
    if (!button) return;
    const atStart = button.dataset.endpoint === 'start';
    const player = getPlayer();
    player?.pause();
    offset = atStart ? 0 : span;
    stepSign = atStart ? 1 : -1;
    lastFrame = undefined;
    position();
    applyDirection();
  });
  const observer = new ResizeObserver(coordinates);
  observer.observe(floor);
  controls();
  function connect() {
    if (active) return;
    active = true;
    controls();
    applyDirection();
    if (new URL(location.href).searchParams.get('study') === 'direction') {
      requestAnimationFrame(() => {
        if (disposed) return;
        const heading = one('#pc-motion-heading');
        heading.scrollIntoView({ block:'start' });
        heading.focus({ preventScroll:true });
      });
    }
  }
  return { getDirection, update, connect, destroy() { disposed = true; observer.disconnect(); } };
}
