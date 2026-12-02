(() => {
  'use strict';

  const hero = document.querySelector('.lang-hero');
  const stage = hero.querySelector('.stage');
  const copy = hero.querySelector('.lang-copy');
  const headline = document.querySelector('#headline');
  const headlineText = document.querySelector('#headline-text');
  const paint = document.querySelector('.lang-paint');
  const paintButton = document.querySelector('#paint-next');
  const paintWorld = document.querySelector('#paint-world');
  const pins = [...hero.querySelectorAll('[data-station]')];
  const worlds = new Map([
    ['dawn', '노을'],
    ['greenhouse', '온실'],
    ['night-train', '밤 기차'],
    ['alley', '골목'],
  ]);
  const order = [...worlds.keys()];
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const scene = SCENES.hero();
  const palettes = new Map([['dawn', null]]);
  const newColorAt = Array(16).fill(null);

  let current = 'dawn';
  let selected = 'dawn';
  let hovered = null;
  let focused = null;
  let dissolve = 0;

  const lightness = c => (54 * (c & 255) + 183 * (c >>> 8 & 255) + 19 * (c >>> 16 & 255)) / (255 * 256);

  function readPalette(style) {
    const colors = ['--w1', '--w2', '--w3', '--w4', '--light'].map(name => PX.hex(style.getPropertyValue(name).trim()));
    // The kit reuses the fourth color as the action light. Keep their paint levels distinct.
    if (colors[3] === colors[4]) colors[3] = PX.mix(colors[2], colors[3], .58);
    return colors;
  }

  function skyLightness(y0, y1, stops, flat) {
    const rows = new Float32Array(y1);
    const height = Math.max(1, y1 - y0 - 1);
    let band = 0;
    for (let y = y0; y < y1; y++) {
      const position = (y - y0) / height;
      while (band < stops.length - 2 && position > stops[band + 1][0]) band++;
      const [start, dark] = stops[band];
      const [end, light] = stops[band + 1];
      const mix = PX.clamp(((position - start) / (end - start) - flat) / (1 - 2 * flat), 0, 1);
      rows[y] = lightness(dark) * (1 - mix) + lightness(light) * mix;
    }
    return rows;
  }

  function repaint(buf, env) {
    if (newColorAt.every(palette => palette === null)) return;
    for (let y = 0; y < buf.h; y++) {
      for (let x = 0; x < buf.w; x++) {
        const palette = newColorAt[Math.floor(PX.bayer(x, y) * 16)];
        if (!palette) continue;
        const i = y * buf.w + x;
        const source = buf.d[i];
        // Quantize the sky's tone once, before the source artwork's Bayer pattern.
        const level = (source === env.sky[i] ? env.skyLightness[y] : lightness(source)) * 4;
        const band = Math.floor(level);
        // Keep the source sky's large flat tones clear of the transition band.
        const edge = PX.clamp((level - band - .38) / .15, 0, 1);
        buf.d[i] = palette[band + Number(PX.bayer(x + 1, y + 2) < edge)];
      }
    }
  }

  const artwork = PX.mount(document.querySelector('#hero-scene'), {
    scale: () => parseFloat(getComputedStyle(hero).getPropertyValue('--u')),
    layout(buf, env) {
      // The source composes its skyline at 74% of its layout height. Draw the reflection to the full frame.
      scene.layout({
        h: Math.round(buf.h * .58 / .74),
        w: buf.w,
        d: buf.d,
        bands(y0, y1, stops, flat = .22) {
          buf.bands(y0, y1, stops, flat);
          env.skyLightness = skyLightness(y0, y1, stops, flat);
        },
      }, env);
      if (env.s === 4) env.moon.y = 21;
      const bounds = stage.getBoundingClientRect();
      const textAreas = [headline, copy.querySelector('.lang-lede'), copy.querySelector('.lang-actions')]
        .map(el => el.getBoundingClientRect());
      const clearance = 8;
      env.stars = env.stars.filter(star => star.k <= .5 || !textAreas.some(box => (
        star.x * env.s + bounds.left >= box.left - clearance &&
        star.x * env.s + bounds.left < box.right + clearance &&
        star.y * env.s + bounds.top >= box.top - clearance &&
        star.y * env.s + bounds.top < box.bottom + clearance
      )));
    },
    draw(buf, t, env) {
      scene.draw(buf, t, env);
      repaint(buf, env);
    },
  });

  function drawHeadline(style = getComputedStyle(hero)) {
    const narrow = copy.clientWidth < 670;
    const lines = narrow ? ['한 칸씩 그리는', '픽셀 아트'] : ['한 칸씩 그리는 픽셀 아트'];
    const layout = (window.HAND || window.KAN).typeset(lines, { H: 18, W: 15, t: 2, track: 2, space: 5, lead: 3 });
    const cell = Math.max(1, Math.min(narrow ? 3 : 5, Math.floor(copy.clientWidth / layout.cols)));
    const light = style.getPropertyValue('--light').trim();
    const ink = style.getPropertyValue('--text').trim();
    KAN.draw(headline, layout, cell, c => c.glyph === '칸' ? light : ink);
    headline.hidden = false;
    headlineText.classList.add('sr');
  }

  function changeWorld() {
    const next = hovered || focused || selected;
    if (next === current) return;
    current = next;
    hero.dataset.world = next;
    const style = getComputedStyle(hero);
    if (!palettes.has(next)) palettes.set(next, readPalette(style));
    const palette = palettes.get(next);
    paintWorld.textContent = worlds.get(next);
    drawHeadline(style);

    cancelAnimationFrame(dissolve);
    if (motion.matches) {
      newColorAt.fill(palette);
      artwork.render();
      return;
    }
    let frame = 0;
    function reveal() {
      const rank = frame * 2;
      newColorAt.fill(palette, rank, rank + 2);
      artwork.render();
      frame++;
      dissolve = frame < 8 ? requestAnimationFrame(reveal) : 0;
    }
    dissolve = requestAnimationFrame(reveal);
  }

  for (const pin of pins) {
    const id = pin.dataset.station;
    pin.addEventListener('pointerenter', e => {
      if (e.pointerType === 'touch') return;
      hovered = id;
      selected = 'dawn';
      changeWorld();
    });
    pin.addEventListener('pointerleave', () => {
      if (hovered !== id) return;
      hovered = null;
      changeWorld();
    });
    pin.addEventListener('focus', () => {
      if (!pin.matches(':focus-visible')) return;
      focused = id;
      selected = 'dawn';
      changeWorld();
    });
    pin.addEventListener('blur', () => {
      if (focused !== id) return;
      focused = null;
      changeWorld();
    });
  }

  paintButton.addEventListener('click', () => {
    selected = order[(order.indexOf(current) + 1) % order.length];
    hovered = focused = null;
    changeWorld();
  });

  function syncMotion() {
    PX.setStill(motion.matches);
    if (!motion.matches) return;
    cancelAnimationFrame(dissolve);
    newColorAt.fill(palettes.get(current));
    artwork.render();
  }

  function syncProgress(detail) {
    const button = document.querySelector('#start');
    const land = new URL('../LAND-02/', location.href);
    button.href = new URL(detail.href, land).href;
    button.querySelector('#start-label').textContent = detail.label || '1강부터 시작하기';
    const count = document.querySelector('.lang-count');
    count.hidden = detail.completed === 0;
    count.textContent = `${detail.completed}/${detail.total}`;
    for (const pin of pins) {
      const state = detail.stations[pin.dataset.station];
      pin.querySelector('.state').dataset.state = state.shape;
      pin.querySelector('[data-status]').textContent = state.word;
    }
  }

  PX.icons(hero);
  syncMotion();
  motion.addEventListener('change', syncMotion);
  paint.hidden = false;
  drawHeadline();
  artwork.fit();
  document.fonts.ready.then(artwork.fit);
  new ResizeObserver(() => artwork.fit()).observe(stage);
  new ResizeObserver(() => drawHeadline()).observe(copy);
  window.addEventListener('land:progress', e => syncProgress(e.detail));
  if (window.LAND_PROGRESS) syncProgress(window.LAND_PROGRESS);
})();
