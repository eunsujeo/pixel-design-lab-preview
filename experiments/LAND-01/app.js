/* app.js — 장면을 올리고, 방문자가 직접 만져 볼 수 있게 잇는다. */
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const { hex: H, clamp, bayer, typeset } = PX;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  PX.setStill(still);
  PX.icons();
  const press = (btns, on) => btns.forEach(b => b.setAttribute('aria-pressed', String(on(b))));
  const dpr = () => Math.min(3, Math.ceil(window.devicePixelRatio || 1));

  /* 칸 글자를 캔버스에 찍는다. paint(cell) → 색 또는 null */
  function cells(canvas, T, cell, paint, gap = 1) {
    const k = dpr(), ctx = canvas.getContext('2d');
    if (canvas.width !== T.cols * cell * k) { canvas.width = T.cols * cell * k; canvas.height = T.rows * cell * k; canvas.style.width = T.cols * cell + 'px'; canvas.style.height = T.rows * cell + 'px'; }
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    for (const c of T.cells) { const col = paint(c); if (!col) continue; ctx.fillStyle = col; ctx.fillRect(c.x * cell * k, c.y * cell * k, (cell - gap) * k, (cell - gap) * k); }
  }

  /* ───────── HERO ───────── */
  const heroEl = $('.hero'), heroDef = SCENES.hero(), hero = PX.mount($('#hero-scene'), heroDef);
  const head = { T: null, cell: 12, start: 0, heat: null, on: true };

  heroDef.after = st => {
    const { s, w, hz, pins } = st.env;
    document.documentElement.style.setProperty('--u', s + 'px');
    for (const el of $$('.pin')) { const [x, y] = pins[el.dataset.pin]; el.style.left = Math.min(Math.round(x) * s, st.env.cssW - el.offsetWidth) + 'px'; el.style.top = (y + (el.dataset.pin === 't' ? 9 : 4)) * s + 'px'; }
    // 제목: 들어가는 가장 큰 칸으로
    const avail = heroEl.clientWidth - parseFloat(getComputedStyle($('.hero-copy')).left) * 2;
    const two = typeset(['한 칸씩 그리는', '픽셀 아트.']), three = typeset(['한 칸씩', '그리는', '픽셀 아트.']);
    const pick = [[two, s * 3], [two, s * 2], [three, s * 2]].find(([T, c]) => T.cols * c <= avail) || [three, Math.floor(avail / three.cols)];
    head.T = pick[0]; head.cell = pick[1];
    const r = PX.rng(3);
    for (const c of head.T.cells) { c.born = c.ch * 2.6 + r() * 5; c.heat = 0; }
    head.start = performance.now(); head.live = true;
    const hc = $('.hero-copy'), x0 = hc.offsetLeft / s, y0 = hc.offsetTop / s;
    heroDef.avoid = { x0: x0 - 2, y0: y0 - 2, x1: x0 + head.T.cols * head.cell / s + 2, y1: y0 + head.T.rows * head.cell / s + 2 };
    st.render();
  };

  function drawHead(now) {
    requestAnimationFrame(drawHead);
    if (!head.T || !head.on) return;
    const f = still ? 1e4 : (now - head.start) / 30, blink = Math.floor(now / 520) % 2 === 0;
    if (!head.live && head.blink === blink) return;
    head.blink = blink; let live = f < head.T.chars * 2.6 + 12;
    cells($('#headline'), head.T, head.cell, c => {
      if (f < c.born) return null;
      if (c.glyph === '.') return blink || still ? '#ffc95c' : null;
      if (c.heat > 0) { c.heat -= .035; live = true; return c.heat > .6 ? '#ffc95c' : c.heat > .25 ? '#ffe1a0' : '#f8efdc'; }
      return f < c.born + 5 ? '#ffc95c' : '#f8efdc';
    }, head.cell > 6 ? 1 : 0);
    head.live = live;
  }
  requestAnimationFrame(drawHead);
  new IntersectionObserver(e => { head.on = e[0].isIntersecting; }).observe(heroEl);

  // 제목 위를 지나가면 칸이 잠깐 빛난다
  heroEl.addEventListener('pointermove', e => {
    if (!head.T || still) return;
    const b = $('#headline').getBoundingClientRect(), x = (e.clientX - b.left) / head.cell, y = (e.clientY - b.top) / head.cell;
    if (x < -2 || y < -2 || x > head.T.cols + 2 || y > head.T.rows + 2) return;
    for (const c of head.T.cells) if ((c.x + .5 - x) ** 2 + (c.y + .5 - y) ** 2 < 5) { c.heat = 1; head.live = true; }
  });

  // 하늘을 누르면 별 한 칸
  $('.hero > .stage').addEventListener('click', e => {
    const { s, w, hz } = hero.env, b = hero.canvas.getBoundingClientRect(), x = (e.clientX - b.left) / s, y = (e.clientY - b.top) / s;
    if (y > hz - 4 || heroDef.mine.length > 240) return;
    heroDef.mine.push({ x: x / w, y: y / hz, ph: hero.t % 30 });
    $('#star-count').textContent = `하늘에 찍은 별 ${heroDef.mine.length}칸`;
    hero.render();
  });

  /* ───────── 망점 전환 · 숫자 ───────── */
  function dithers() {
    const u = hero.s;
    for (const el of $$('.dither')) {
      const cv = el.firstChild || el.appendChild(document.createElement('canvas')), w = Math.ceil(el.clientWidth / u), h = Math.ceil(el.clientHeight / u);
      const buf = new PX.Buf(w, h), a = H(el.dataset.a), b = H(el.dataset.b);
      for (let y = 0; y < h; y++) { const f = (y + .5) / h; for (let x = 0; x < w; x++) buf.d[y * w + x] = bayer(x, y) < f ? b : a; }
      cv.width = w; cv.height = h; cv.style.width = w * u + 'px'; cv.style.height = h * u + 'px';
      cv.getContext('2d').putImageData(buf.img, 0, 0);
    }
  }
  function numerals() {
    for (const cv of $$('.num')) {
      const T = typeset([cv.dataset.num]), p = cv.dataset.pal.split(','), cell = innerWidth < 900 ? hero.s * 2 : hero.s * 3;
      cells(cv, T, cell, c => p[Math.min(3, c.y * 4 / 11 | 0)]);
    }
  }

  /* ───────── 01 온실 ───────── */
  const leafDef = SCENES.leaves(), leaf = PX.mount($('#leaf-scene'), leafDef), mini = $('#leaf-mini'), sw = $$('.swatches button');
  const paintLeaf = leaf.render;
  leaf.render = () => { paintLeaf(); if (leaf.buf) { mini.width = leaf.buf.w; mini.height = leaf.buf.h; mini.style.width = leaf.buf.w + 'px'; mini.getContext('2d').drawImage(leaf.canvas, 0, 0); } };
  leafDef.after = st => { for (const li of $$('.notes li')) { const [x, y] = st.env.notes[li.dataset.note]; li.style.setProperty('--x', Math.round(x) * st.s + 'px'); li.style.setProperty('--y', Math.round(y) * st.s + 'px'); } };
  function setGreens(n) {
    leafDef.state.n = n = clamp(n, 2, 4);
    press(sw, b => +b.dataset.n <= n);
    $('#leaf-count').textContent = `지금 ${n}색` + (n === 2 ? ' · 한 덩어리' : '');
    for (const li of $$('.notes li')) li.classList.toggle('off', +li.dataset.min > n);
    leaf.render();
  }
  sw.forEach(b => b.addEventListener('click', () => { const n = +b.dataset.n; setGreens(n === leafDef.state.n ? n - 1 : Math.max(2, n)); demo.done = true; }));
  setGreens(4);
  // 처음 보일 때 한 번: 두 색 → 세 색 → 네 색
  const demo = { done: still };
  new IntersectionObserver((es, io) => {
    if (!es[0].isIntersecting || demo.done) return; io.disconnect();
    [2, 3, 4].forEach((n, i) => setTimeout(() => { if (!demo.done || n === 4) setGreens(demo.done ? leafDef.state.n : n); }, i * 800));
  }, { threshold: .55 }).observe($('.stage.arch'));

  /* ───────── 02 밤 기차 ───────── */
  const trainDef = SCENES.train(), train = PX.mount($('#train-scene'), trainDef), rb = $$('.rhythm button');
  rb.forEach(b => b.addEventListener('click', () => {
    const m = b.dataset.mode; trainDef.state.mode = m; $('.tiles').dataset.mode = m; press(rb, x => x.dataset.mode === m);
    if (still) { trainDef.state.k = m === 'pair' ? 1 : 0; train.render(); }
  }));
  let ticking = false;
  function onScroll() {
    ticking = false;
    const b = train.canvas.parentElement.getBoundingClientRect(), p = clamp((innerHeight - b.top) / (innerHeight + b.height), 0, 1);
    if (p !== trainDef.state.p) { trainDef.state.p = p; if (b.bottom > 0 && b.top < innerHeight) train.render(); }
    $('.dock').classList.toggle('show', scrollY > heroEl.offsetHeight * .7);
  }
  addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });

  /* ───────── 03 골목 ───────── */
  const s3 = $('.s3'), alleyDef = SCENES.alley(), alley = PX.mount($('#alley-scene'), alleyDef), mirror = $('.mirror');
  let slices = [];
  const MS = 1.2;   // 젖은 바닥의 반사는 간판보다 조금 길게 늘어진다
  function measureAlley() {
    const o = s3.getBoundingClientRect(), g = $('.sign-slot').getBoundingClientRect(), t = $('.sign').getBoundingClientRect(), c = $('.s3-copy').getBoundingClientRect();
    alleyDef.state.gyCss = g.bottom - o.top;
    alleyDef.state.box = { x: t.left - o.left, y: t.top - o.top, w: t.width, h: t.height };
    alleyDef.state.avoid = { x: c.left - o.left, y: 0, w: c.width, h: c.bottom - o.top };
    // 제목의 반사: 뒤집은 글자를 가로 띠로 썬다
    const S = hero.s * 2, band = S / MS, n = Math.ceil(t.height * MS / S);
    mirror.style.setProperty('--th', t.height + 'px');
    mirror.innerHTML = Array.from({ length: n }, () => `<span class="sl">${$('.sign').innerHTML}</span>`).join('');
    slices = $$('.sl', mirror);
    slices.forEach((el, i) => { el.style.top = t.height * MS + 'px'; el.style.width = Math.ceil(t.width) + 1 + 'px'; el.style.setProperty('--b', i * band + 'px'); });
    shimmer();
  }
  function shimmer() {
    const broken = s3.dataset.mirror === 'broken', S = hero.s * 2, band = S / MS, n = slices.length, th = parseFloat(mirror.style.getPropertyValue('--th')), tick = Date.now() / 600 | 0;
    slices.forEach((el, i) => {
      const k = PX.hash(i, 7), hide = broken && (k % 5 === 0 || i > n * .7 && k % 2), gapPx = !broken ? -1 : hide ? band : band * (.3 + (k % 3) * .12);
      el.style.setProperty('--a', Math.max(0, th - (i + 1) * band + gapPx) + 'px');
      el.style.setProperty('--dx', (broken ? ((PX.hash(i, still ? 1 : tick) % 5) - 2) * hero.s * (1 + (i / n * 2 | 0)) : 0) + 'px');
      el.style.setProperty('--k', (broken ? 78 - 46 * i / n : 58) + '%');
    });
  }
  if (!still) setInterval(() => { if (alley.visible) shimmer(); }, 600);
  const dots = $$('.dot'), segs = $$('.s3 .seg');
  dots.forEach(b => b.addEventListener('click', () => {
    s3.dataset.sign = alleyDef.state.sign = b.dataset.sign; s3.dataset.light = getComputedStyle(b).getPropertyValue('--c').trim();
    press(dots, x => x === b); alley.render(); syncLight();
  }));
  segs.forEach(b => b.addEventListener('click', () => {
    s3.dataset.mirror = alleyDef.state.mirror = b.dataset.mirror; press(segs, x => x === b);
    if (still) alleyDef.state.k = b.dataset.mirror === 'broken' ? 1 : 0;
    shimmer(); alley.render();
  }));

  /* ───────── 연습: 열여섯 칸 ───────── */
  const pad = $('#pad'), pctx = pad.getContext('2d'), INK = [, '#12291f', '#2e6a44', '#62ab52', '#cdea6e'];
  const P = { d: new Uint8Array(256), ink: 4, cur: -1, cell: 26, targets: [], done: false, blink: true, kb: false };
  // 잎 두 장. T는 방문자가 채울 '빛' 세 칸
  const EXAMPLE = [
    '................', '.............b..', '............bbb.', '..d........bbbb.', '..dd......bbbbb.', '..dTdc....bbbbb.', '..ddddcc.bbbbbb.', '...dddccc.bbbbb.',
    '...ddddccc.bbbb.', '....dTdcccc.bb..', '....ddddcccc.b..', '.....dTdcccc.b..', '......ddcccc.b..', '.......dcccbb...', '........ccbb....', '.........b......'];
  function example() { return Uint8Array.from(EXAMPLE.join(''), ch => ({ '.': 1, b: 2, c: 3, d: 4, T: 3 })[ch]); }
  function resetPad(blank) {
    P.d = blank ? new Uint8Array(256).fill(1) : example(); P.targets = []; P.done = false;
    if (!blank) P.targets = [...EXAMPLE.join('')].flatMap((ch, i) => ch === 'T' ? [i] : []);
    const msg = $('#pad-msg'); msg.classList.remove('done');
    msg.textContent = blank ? '빈 화면입니다. 어두운 잎부터 한 장, 그 위에 밝은 잎을 조금 겹쳐 그려 보세요.' : '잎 두 장은 그려 두었습니다. 깜빡이는 세 칸에 가장 밝은 녹색을 찍어 앞잎을 앞으로 꺼내 보세요.';
    drawPad();
  }
  function drawPad() {
    const k = dpr(), c = P.cell;
    if (pad.width !== 16 * c * k) { pad.width = pad.height = 16 * c * k; pad.style.width = pad.style.height = 16 * c + 'px'; }
    pctx.setTransform(k, 0, 0, k, 0, 0);
    for (let i = 0; i < 256; i++) { pctx.fillStyle = INK[P.d[i]]; pctx.fillRect((i & 15) * c, (i >> 4) * c, c, c); }
    pctx.fillStyle = 'rgba(238,240,210,.07)';
    for (let i = 1; i < 16; i++) { pctx.fillRect(i * c, 0, 1, 16 * c); pctx.fillRect(0, i * c, 16 * c, 1); }
    const box = (i, col, t) => { const x = (i & 15) * c, y = (i >> 4) * c; pctx.fillStyle = col; pctx.fillRect(x, y, c, t); pctx.fillRect(x, y + c - t, c, t); pctx.fillRect(x, y, t, c); pctx.fillRect(x + c - t, y, t, c); };
    if (P.blink || still) for (const i of P.targets) if (P.d[i] !== 4) box(i, '#cdea6e', Math.max(2, c >> 3));
    if (P.cur >= 0) box(P.cur, '#f8efdc', 2);
  }
  function dab(i) {
    if (i < 0 || i > 255 || P.d[i] === P.ink) return;
    P.d[i] = P.ink;
    if (!P.done && P.targets.length && P.targets.every(t => P.d[t] === 4)) {
      P.done = true; const msg = $('#pad-msg'); msg.classList.add('done');
      msg.textContent = '완성입니다. 가장 밝은 세 칸이 앞잎을 앞으로 꺼냈습니다. 영상에서 이 그림을 처음부터 이어 그립니다.';
    }
    drawPad();
  }
  const cellAt = e => { const b = pad.getBoundingClientRect(), x = (e.clientX - b.left) / P.cell | 0, y = (e.clientY - b.top) / P.cell | 0; return x < 0 || y < 0 || x > 15 || y > 15 ? -1 : y * 16 + x; };
  pad.addEventListener('pointerdown', e => { pad.setPointerCapture(e.pointerId); P.down = true; P.kb = false; dab(cellAt(e)); });
  pad.addEventListener('pointermove', e => { const i = cellAt(e); if (P.down) dab(i); if (i !== P.cur) { P.cur = i; drawPad(); } });
  pad.addEventListener('pointerup', () => { P.down = false; });
  pad.addEventListener('pointerleave', () => { if (!P.kb) { P.cur = -1; drawPad(); } });
  pad.addEventListener('keydown', e => {
    const mv = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -16, ArrowDown: 16 }[e.key];
    if (mv) { e.preventDefault(); P.kb = true; const n = (P.cur < 0 ? 119 : P.cur) + mv; if (n >= 0 && n < 256 && !(Math.abs(mv) === 1 && (n >> 4) !== ((n - mv) >> 4))) P.cur = n; else if (P.cur < 0) P.cur = 119; drawPad(); }
    else if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); dab(P.cur); }
    else if (/^[1-4]$/.test(e.key)) pickInk(+e.key);
  });
  const inks = $$('.pal button');
  function pickInk(n) { P.ink = n; inks.forEach(b => b.setAttribute('aria-checked', String(+b.dataset.ink === n))); }
  inks.forEach(b => b.addEventListener('click', () => pickInk(+b.dataset.ink)));
  $('#pad-reset').addEventListener('click', () => resetPad(false));
  $('#pad-clear').addEventListener('click', () => resetPad(true));
  if (!still) setInterval(() => { P.blink = !P.blink; if (P.targets.length && !P.done) drawPad(); }, 480);

  function endHead() {
    const avail = $('.end .wrap').clientWidth - parseFloat(getComputedStyle($('.end .wrap')).paddingLeft) * 2;
    const one = typeset(['첫 칸을 찍어 보세요']), two = typeset(['첫 칸을', '찍어 보세요']);
    const T = one.cols * hero.s * 2 <= avail ? one : two, cell = Math.min(hero.s * 3, Math.floor(avail / T.cols));
    cells($('#end-headline'), T, cell, c => c.glyph === '칸' ? '#e8735a' : '#120f2e', cell > 6 ? 1 : 0);
    P.cell = clamp(Math.floor(Math.min(avail, 448) / 16), 12, 28);
  }

  /* ───────── 도크: 지금 장면의 빛을 행동색으로 ───────── */
  const chips = $$('.chip'), marked = $$('[data-light][id]');
  let current = null;
  function syncLight() { document.documentElement.style.setProperty('--light', current ? current.dataset.light : '#ffc95c'); $('.dock').style.setProperty('--btn-shadow', current ? getComputedStyle(current).getPropertyValue('--btn-shadow') : '#7a3a12'); }
  const io = new IntersectionObserver(es => {
    for (const e of es) if (e.isIntersecting) current = e.target; else if (current === e.target) current = null;
    chips.forEach(c => c.classList.toggle('on', !!current && c.dataset.for === current.id));
    syncLight();
  }, { rootMargin: '-50% 0px -50% 0px' });
  marked.forEach(el => io.observe(el));

  /* ───────── 맞추기 ───────── */
  function fitAll() {
    hero.fit();               // 배율(--u)을 먼저 정한다
    dithers(); numerals(); endHead();
    leaf.fit(); train.fit();
    measureAlley(); alley.fit();
    resetPadSize(); onScroll();
  }
  function resetPadSize() { drawPad(); }
  resetPad(false);
  fitAll();
  document.fonts.ready.then(fitAll);
  let rz; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(fitAll, 140); });
})();
