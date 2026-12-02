const manifestURL = new URL('./art/manifest.json', import.meta.url);
const assets = new Map();
const images = new Map();

class ArtworkPending extends Error {}

export function mascotStatus(error, enabled = true) {
  if (!enabled) return '마스코트 표시가 꺼져 있습니다.';
  if (error instanceof ArtworkPending) return '승인 원화를 확인하고 있습니다.';
  return error ? '원화 파일을 불러올 수 없습니다.' : '원화를 불러오고 있습니다.';
}

export function mascotOriginLabel(origin) {
  return origin.status === 'new' ? '새로 그린 견본' : '출처를 확인한 원화';
}

function cache(map, key, request) {
  if (!map.has(key)) {
    map.set(key, request().catch(error => {
      map.delete(key);
      throw error;
    }));
  }
  return map.get(key);
}

function loadImage(url) {
  return cache(images, url, async () => {
    const image = new Image();
    image.src = url;
    await image.decode();
    return image;
  });
}

export function loadMascot(url = manifestURL) {
  const source = new URL(url, document.baseURI);
  return cache(assets, source.href, async () => {
    const response = await fetch(source);
    if (response.status === 404) throw new ArtworkPending();
    if (!response.ok) throw new Error('Mascot manifest unavailable: ' + response.status);
    return makeAsset(await response.json(), source);
  });
}

function makeAsset(manifest, source) {
  if (manifest.origin?.status === 'pending') throw new ArtworkPending();
  const sizes = Object.keys(manifest.sizes || {}).map(Number).sort((a, b) => a - b);
  const validCell = cell => Number.isInteger(cell) && cell >= 0;
  const clips = manifest.clips || {};
  const expressions = manifest.expressions || {};
  const columns = manifest.grid?.cols;
  const baselines = {};
  if (manifest.version !== 1 || !Number.isInteger(columns) || columns < 1 || !sizes.length ||
      !['confirmed', 'new'].includes(manifest.origin?.status)) {
    throw new Error('Invalid mascot manifest');
  }
  for (const size of sizes) {
    const { light, baseline } = manifest.sizes[size];
    if (!Number.isInteger(size) || size < 1 || typeof light !== 'string' ||
        !Number.isInteger(baseline) || baseline < 0 || baseline >= size) {
      throw new Error('Invalid mascot size: ' + size);
    }
    baselines[size] = baseline;
  }
  for (const [id, clip] of Object.entries(clips)) {
    if (typeof clip.loop !== 'boolean' || !Array.isArray(clip.frames) || !clip.frames.length ||
        clip.frames.some(frame => !validCell(frame.cell) || !Number.isInteger(frame.ms) || frame.ms <= 0) ||
        (clip.poster != null && (!validCell(clip.poster) || clip.poster >= clip.frames.length))) {
      throw new Error('Invalid mascot clip: ' + id);
    }
  }
  if (!clips.idle || Object.values(expressions).some(expression => !validCell(expression.cell))) {
    throw new Error('Invalid mascot poses');
  }

  const lastCell = Math.max(
    ...Object.values(clips).flatMap(clip => clip.frames.map(frame => frame.cell)),
    ...Object.values(expressions).map(expression => expression.cell),
  );

  async function sheet(size, theme) {
    const files = manifest.sizes[size];
    const path = theme === 'dark' && files?.dark ? files.dark : files?.light;
    if (typeof path !== 'string' || !path) throw new Error('Mascot atlas unavailable: ' + size);
    const url = new URL(path, source);
    if (url.origin !== source.origin) throw new Error('Mascot atlas must use the manifest origin');
    const image = await loadImage(url.href);
    const rows = image.naturalHeight / size;
    if (image.naturalWidth !== columns * size || !Number.isInteger(rows) || columns * rows <= lastCell) {
      throw new Error('Invalid mascot atlas grid: ' + url.pathname);
    }

    return {
      draw(canvas, cell) {
        if (canvas.width !== size) canvas.width = size;
        if (canvas.height !== size) canvas.height = size;
        const context = canvas.getContext('2d');
        context.imageSmoothingEnabled = false;
        context.clearRect(0, 0, size, size);
        context.drawImage(image, (cell % columns) * size, Math.floor(cell / columns) * size,
          size, size, 0, 0, size, size);
      },
    };
  }

  return {
    name: manifest.name || '마스코트',
    origin: manifest.origin,
    sizes,
    baselines,
    defaultSize: sizes.includes(manifest.defaultSize) ? manifest.defaultSize : sizes.at(-1),
    clips,
    expressions,
    sheet,
  };
}

export function createAnimator(canvas, asset, options = {}) {
  const preference = matchMedia('(prefers-reduced-motion: reduce)');
  const onChange = options.onChange || (() => {});
  let size = asset.sizes.includes(options.size) ? options.size : asset.defaultSize;
  let theme = options.theme === 'dark' ? 'dark' : 'light';
  let clip = asset.clips.idle;
  let frame = clip.poster ?? 0;
  let sheet;
  let timer;
  let revision = 0;
  let enabled = options.enabled !== false;
  let visible = false;
  let playing = false;
  let destroyed = false;
  let error = null;
  canvas.hidden = true;

  const count = () => clip.frames.length;
  const poster = () => clip.poster ?? 0;
  const report = () => onChange({ frame, count: count(), playing, ready: Boolean(sheet), enabled, error });

  function draw() {
    if (enabled && sheet) sheet.draw(canvas, clip.frames[frame].cell);
    report();
  }

  function schedule(deadline = performance.now() + clip.frames[frame].ms) {
    clearTimeout(timer);
    if (!enabled || !playing || !sheet || !visible || document.hidden || count() < 2) return;
    timer = setTimeout(() => {
      if (frame === count() - 1 && !clip.loop) {
        playing = false;
        report();
        return;
      }
      frame = (frame + 1) % count();
      draw();
      schedule(deadline + clip.frames[frame].ms);
    }, Math.max(0, deadline - performance.now()));
  }

  const visibilityChanged = () => schedule();

  async function refreshSheet() {
    const load = ++revision;
    if (!enabled || destroyed) return;
    sheet = undefined;
    error = null;
    canvas.hidden = true;
    schedule();
    report();
    try {
      const next = await asset.sheet(size, theme);
      if (load !== revision) return;
      sheet = next;
      canvas.hidden = false;
      draw();
      schedule();
    } catch (cause) {
      if (load !== revision) return;
      error = cause;
      playing = false;
      report();
    }
  }

  function begin(sequence, autoplay) {
    clip = sequence;
    playing = enabled && count() > 1 && autoplay && !preference.matches;
    frame = playing ? 0 : poster();
    draw();
    schedule();
  }

  function motionChanged() {
    if (!preference.matches) return;
    playing = false;
    frame = poster();
    draw();
    schedule();
  }

  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    schedule();
  });
  observer.observe(canvas);
  document.addEventListener('visibilitychange', visibilityChanged);
  preference.addEventListener('change', motionChanged);

  const player = {
    ready: refreshSheet(),
    setClip(id, { autoplay = false } = {}) {
      if (asset.clips[id]) begin(asset.clips[id], autoplay);
    },
    setExpression(id) {
      const expression = asset.expressions[id];
      if (expression) begin({ loop: false, frames: [{ cell: expression.cell, ms: 1 }] }, false);
    },
    setSize(value) {
      if (!asset.sizes.includes(value) || value === size) return Promise.resolve();
      size = value;
      return refreshSheet();
    },
    setTheme(value) {
      if ((value !== 'light' && value !== 'dark') || value === theme) return Promise.resolve();
      theme = value;
      return refreshSheet();
    },
    setEnabled(value) {
      if (value === enabled) return Promise.resolve();
      enabled = value;
      if (enabled) return refreshSheet();
      ++revision;
      sheet = undefined;
      playing = false;
      canvas.hidden = true;
      schedule();
      report();
      return Promise.resolve();
    },
    play() {
      if (!enabled || !sheet || count() < 2 || playing) return;
      if (!clip.loop && frame === count() - 1) frame = 0;
      playing = true;
      draw();
      schedule();
    },
    pause() {
      playing = false;
      schedule();
      report();
    },
    seek(index) {
      if (!Number.isInteger(index)) return;
      playing = false;
      frame = Math.max(0, Math.min(count() - 1, index));
      draw();
      schedule();
    },
    destroy() {
      destroyed = true;
      ++revision;
      clearTimeout(timer);
      observer.disconnect();
      document.removeEventListener('visibilitychange', visibilityChanged);
      preference.removeEventListener('change', motionChanged);
    },
  };
  return player;
}
