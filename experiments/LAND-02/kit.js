/* kit.js — 공용 키트의 움직이는 부분
   아이콘, 칸 글자 제목(canvas[data-kan]), 장면 띠(.stage[data-scene]), 망점 전환(.dither)을 올린다.
   DOM을 다시 그린 뒤에는 KIT.refresh(root)를 부른다. 여러 번 불러도 같은 결과가 나온다. */
window.KIT = (() => {
  'use strict';
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  PX.setStill(still);
  const all = (sel, root) => [...(root.matches && root.matches(sel) ? [root] : []), ...root.querySelectorAll(sel)];
  const unit = () => parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--u')) || 4;

  /* 칸 글자 제목. data-size: l(굵은 획, 큰 칸) · m(굵은 획) · s(가는 획)
     글자색은 CSS color, data-accent 에 적은 글자만 --light 로 칠한다. 폭이 모자라면 낱말에서 줄을 바꾼다. */
  const SIZE = { l: { t: 2, H: 18, W: 15, track: 2 }, m: { t: 2, H: 18, W: 15, track: 2 }, s: { t: 1, H: 13, W: 11, track: 1 } };
  function kan(cv) {
    const text = cv.dataset.kan || '', size = cv.dataset.size || 'l', o = SIZE[size] || SIZE.l, narrow = innerWidth <= 600;
    let cell = +cv.dataset.cell || (size === 'l' ? (narrow ? 2 : 3) : 2);
    const host = cv.parentElement, cs = getComputedStyle(host), avail = host.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
    let lines = text.split('|'), T = KAN.typeset(lines, o);
    if (avail > 0 && T.cols * cell > avail && lines.length === 1 && text.includes(' ')) {   // 낱말 단위로 줄바꿈
      const words = text.split(' '); lines = [''];
      for (const w of words) { const cur = lines[lines.length - 1], next = cur ? cur + ' ' + w : w; if (cur && KAN.typeset([next], o).cols * cell > avail) lines.push(w); else lines[lines.length - 1] = next; }
      T = KAN.typeset(lines, o);
    }
    while (cell > 1 && avail > 0 && T.cols * cell > avail) cell--;
    const st = getComputedStyle(cv), accent = cv.dataset.accent || '', light = st.getPropertyValue('--light').trim() || '#ffc95c';
    KAN.draw(cv, T, cell, c => accent.includes(c.glyph) ? light : st.color, 0);
    cv._kan = text + '|' + size + '|' + cell + '|' + st.color + '|' + avail;
  }

  /* 장면 띠 */
  function scene(el) {
    const id = el.dataset.scene, cv = el.querySelector('canvas');
    if (!cv || !window.SCENES) return;
    if (el._kit && el._kit.id === id) { if (!el._kit.st.buf) el._kit.st.fit(); return; }
    if (el._kit) { const i = PX.scenes.indexOf(el._kit.st); if (i >= 0) PX.scenes.splice(i, 1); el._kit.ro.disconnect(); }
    const def = SCENES.strip(id); if (!def) return;
    const st = PX.mount(cv, def); let last = '';
    const ro = new ResizeObserver(() => { const b = el.getBoundingClientRect(), key = Math.round(b.width) + 'x' + Math.round(b.height); if (key !== last) { last = key; st.fit(); } });
    ro.observe(el); el._kit = { id, st, ro };
    st.fit();
  }

  /* 망점 전환: data-a 색에서 data-b 색으로 */
  function dither(el) {
    const u = unit(), cv = el.querySelector('canvas') || el.appendChild(document.createElement('canvas')), w = Math.ceil(el.clientWidth / u), h = Math.ceil(el.clientHeight / u);
    if (!w || !h) return;
    const buf = new PX.Buf(w, h), a = PX.hex(el.dataset.a), b = PX.hex(el.dataset.b);
    for (let y = 0; y < h; y++) { const f = (y + .5) / h; for (let x = 0; x < w; x++) buf.d[y * w + x] = PX.bayer(x, y) < f ? b : a; }
    cv.width = w; cv.height = h; cv.style.width = w * u + 'px'; cv.style.height = h * u + 'px';
    cv.getContext('2d').putImageData(buf.img, 0, 0);
  }

  /* 큰 노선·세로 노선: 선을 역 표식의 실제 높이에 맞춘다(배치는 화면마다 다르다) */
  function rail(ol) {
    const li = ol.querySelector(':scope > li'), mark = li && li.querySelector('.state'); if (!mark) return;
    const a = li.getBoundingClientRect(), b = mark.getBoundingClientRect();
    if (b.height) ol.style.setProperty('--rail-y', (b.top + b.height / 2 - a.top).toFixed(1) + 'px');
  }

  function refresh(root = document) {
    PX.icons(root);
    for (const ol of all('.route.train, .route.v', root)) rail(ol);
    if (window.KAN) for (const cv of all('canvas[data-kan]', root)) kan(cv);
    for (const el of all('.stage[data-scene]', root)) scene(el);
    for (const el of all('.dither[data-a]', root)) dither(el);
  }

  refresh();
  let rz; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => refresh(), 140); });
  // data-world 가 바뀌면 글자색도 바뀐다
  new MutationObserver(() => { if (window.KAN) for (const cv of document.querySelectorAll('canvas[data-kan]')) kan(cv); }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-world'], subtree: true });
  // 노선이 가로·세로로 바뀌거나 글꼴이 늦게 오면 선 높이를 다시 잰다
  const rails = () => { for (const ol of document.querySelectorAll('.route.train, .route.v')) rail(ol); };
  new MutationObserver(ms => { if (ms.some(m => m.target.classList && m.target.classList.contains('route'))) rails(); }).observe(document.documentElement, { attributes: true, attributeFilter: ['class'], subtree: true });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(rails);

  return { refresh, kan, still, unit };
})();
