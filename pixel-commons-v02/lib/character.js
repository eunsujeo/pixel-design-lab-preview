const manifestURL = new URL('./assets/character/manifest.json', import.meta.url);
// Asset bundlers discover these literal URLs and may rename or inline each file.
// External manifests keep their own unmodified, manifest-relative filenames.
const bundledSheets = new Map([
  ['atlas-32.png', new URL('./assets/character/atlas-32.png', import.meta.url)],
  ['atlas-32-dark.png', new URL('./assets/character/atlas-32-dark.png', import.meta.url)],
  ['atlas-64.png', new URL('./assets/character/atlas-64.png', import.meta.url)],
  ['atlas-64-dark.png', new URL('./assets/character/atlas-64-dark.png', import.meta.url)],
]);
// Each directional atlas uses 17 poses per side: idle (7), walk (4), run (6).
const travelSheets = {
  32: [new URL('./assets/character/directions-32.png', import.meta.url), new URL('./assets/character/directions-32-dark.png', import.meta.url)],
  64: [new URL('./assets/character/directions-64.png', import.meta.url), new URL('./assets/character/directions-64-dark.png', import.meta.url)],
};
const nativeFacing = {
  idle: 'front', walking: 'right', running: 'right', loading: 'front', working: 'front',
  thinking: 'front', searching: 'right', sleeping: 'front', success: 'front', error: 'front', celebration: 'front',
};
const directions = new Set(['native', 'front', 'left', 'right']);
const posesPerSide = 17;
const idleTurnDuration = 80;

const assets = new Map();
const images = new Map();

export const MOTION_STATES = Object.freeze([
  'idle', 'walking', 'running', 'loading', 'working', 'thinking', 'searching', 'sleeping', 'success', 'error', 'celebration',
]);
class ArtworkPending extends Error {}

export function mascotStatus(error, enabled = true) {
  if (!enabled) return '캐릭터 표시가 꺼져 있습니다.';
  if (error instanceof ArtworkPending) return '동작 원화를 준비하고 있습니다.';
  return error ? '원화 파일을 불러올 수 없습니다.' : '원화를 불러오고 있습니다.';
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
    const { light, dark, baseline } = manifest.sizes[size];
    if (!Number.isSafeInteger(size) || size < 1 || typeof light !== 'string' || !light || (dark != null && (typeof dark !== 'string' || !dark)) ||
        !Number.isInteger(baseline) || baseline < 0 || baseline >= size) {
      throw new Error('Invalid mascot size: ' + size);
    }
    baselines[size] = baseline;
  }
  for (const [id, clip] of Object.entries(clips)) {
    if (!clip || typeof clip.loop !== 'boolean' || !Array.isArray(clip.frames) || !clip.frames.length ||
        clip.frames.some(frame => !frame || !validCell(frame.cell) || !Number.isSafeInteger(frame.ms) || frame.ms < 1 || frame.ms > 2147483647) ||
        (clip.poster != null && (!validCell(clip.poster) || clip.poster >= clip.frames.length))) {
      throw new Error('Invalid mascot clip: ' + id);
    }
  }
  if (!clips.idle || Object.values(expressions).some(expression => !expression || !validCell(expression.cell))) {
    throw new Error('Invalid mascot poses');
  }

  const lastCell = Math.max(
    ...Object.values(clips).flatMap(clip => clip.frames.map(frame => frame.cell)),
    ...Object.values(expressions).map(expression => expression.cell),
  );

  async function sheet(size, outline = false, direction = 'native') {
    const files = manifest.sizes[size];
    const dark = outline === true || outline === 'dark';
    const path = dark && files?.dark ? files.dark : files?.light;
    if (typeof path !== 'string' || !path) throw new Error('Mascot atlas unavailable: ' + size);
    const builtIn = source.href === manifestURL.href;
    const bundled = builtIn ? bundledSheets.get(path) : undefined;
    const url = bundled ?? new URL(path, source);
    if (!bundled && url.origin !== source.origin) throw new Error('Mascot atlas must use the manifest origin');
    const side = builtIn && (direction === 'left' || direction === 'right');
    const [base, travel] = await Promise.all([
      loadImage(url.href),
      side ? loadImage(travelSheets[size][dark ? 1 : 0].href) : undefined,
    ]);
    const rows = base.naturalHeight / size;
    if (base.naturalWidth !== columns * size || !Number.isInteger(rows) || columns * rows <= lastCell) {
      throw new Error('Invalid mascot atlas grid: ' + url.pathname);
    }
    if (travel && (travel.naturalWidth !== columns * size || travel.naturalHeight !== 5 * size)) {
      throw new Error('Invalid directional mascot atlas: ' + size);
    }

    return {
      facing(clipId, cell) {
        if (!builtIn) return null;
        if (travel && cell < posesPerSide) return direction;
        return nativeFacing[clipId] ?? null;
      },
      draw(canvas, cell, forceOriginal = false) {
        const directional = travel && cell < posesPerSide && !forceOriginal;
        const index = directional && direction === 'right' ? posesPerSide + cell : cell;
        if (canvas.width !== size) canvas.width = size;
        if (canvas.height !== size) canvas.height = size;
        const context = canvas.getContext('2d');
        context.imageSmoothingEnabled = false;
        context.clearRect(0, 0, size, size);
        context.drawImage(directional ? travel : base, (index % columns) * size, Math.floor(index / columns) * size,
          size, size, 0, 0, size, size);
      },
    };
  }

  return {
    revision: manifest.revision,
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
  const previousRendering = canvas.style.imageRendering;
  canvas.style.imageRendering = 'pixelated';
  const onChange = options.onChange || (() => {});
  let size = asset.sizes.includes(options.size) ? options.size : asset.defaultSize;
  let outline = options.outline ?? (options.theme === 'dark');
  let direction = directions.has(options.direction) ? options.direction : 'native';
  let id = Object.hasOwn(asset.clips, options.clip) ? options.clip : 'idle';
  let clip = asset.clips[id];
  let sheet;
  let renderedDirection = null;
  let timer;
  let revision = 0;
  let turn;
  let pendingSheet;
  let enabled = options.enabled !== false;
  let visible = false;
  let playing = enabled && options.autoplay === true && clip.frames.length > 1 && !preference.matches;
  let frame = playing ? 0 : clip.poster ?? 0;
  let destroyed = false;
  let error = null;
  canvas.hidden = true;

  const count = () => clip.frames.length;
  const poster = () => clip.poster ?? 0;
  const cell = () => clip.frames[frame].cell;
  const facing = () => turn ? 'front' : sheet?.facing?.(id, cell()) ?? null;
  const report = () => onChange({
    clip: id, frame, count: count(), playing, ready: Boolean(sheet), enabled, error, size, outline,
    direction, renderedDirection: enabled && sheet ? renderedDirection : null,
  });

  function draw() {
    if (enabled && sheet) {
      if (turn) sheet.draw(canvas, asset.clips.idle.frames[0].cell, true);
      else sheet.draw(canvas, cell());
      renderedDirection = facing();
    }
    report();
  }

  function schedule(deadline = performance.now() + clip.frames[frame].ms) {
    clearTimeout(timer);
    timer = undefined;
    if (!enabled || !playing || !sheet || !visible || document.hidden || turn || count() < 2) return;
    timer = setTimeout(() => {
      if (frame === count() - 1 && !clip.loop) {
        playing = false;
        report();
        return;
      }
      frame = (frame + 1) % count();
      draw();
      const now = performance.now();
      const delay = clip.frames[frame].ms;
      schedule((now - deadline >= delay ? now : deadline) + delay);
    }, Math.max(0, deadline - performance.now()));
  }

  const visibilityChanged = () => schedule();

  function finishTurn() {
    if (!turn) return;
    clearTimeout(turn.timer);
    turn.resolve();
    turn = undefined;
  }

  // Hold the front pose for one contact beat, then start a fresh gait cycle.
  function startTurn() {
    clearTimeout(timer);
    timer = undefined;
    const hold = id === 'idle' ? idleTurnDuration : clip.frames[0].ms;
    return new Promise(resolve => {
      turn = { resolve, timer: setTimeout(() => {
        finishTurn();
        frame = 0;
        draw();
        schedule();
      }, hold) };
      draw();
    });
  }

  async function refreshSheet(retarget = false) {
    const load = ++revision;
    const previousClip = id;
    const oldFacing = renderedDirection;
    if (turn) frame = 0;
    finishTurn();
    if (!enabled || destroyed) return;
    const keepVisible = retarget && sheet;
    error = null;
    if (!keepVisible) {
      sheet = undefined;
      canvas.hidden = true;
      schedule();
    }
    report();
    try {
      const next = await asset.sheet(size, outline, direction);
      if (load !== revision) return;
      sheet = next;
      canvas.hidden = false;
      const nextFacing = facing();
      const reverse = (oldFacing === 'left' && nextFacing === 'right') || (oldFacing === 'right' && nextFacing === 'left');
      if (keepVisible && previousClip === id && reverse && playing && visible && !document.hidden && !preference.matches) {
        await startTurn();
      } else {
        draw();
      }
      if (timer === undefined && load === revision) schedule();
    } catch (cause) {
      if (load !== revision) return;
      error = cause;
      playing = false;
      schedule();
      report();
    }
  }

  function requestSheet(retarget) {
    pendingSheet = refreshSheet(retarget);
    return pendingSheet;
  }

  function begin(clipId, sequence, autoplay) {
    if (destroyed) return;
    finishTurn();
    id = clipId;
    clip = sequence;
    playing = enabled && count() > 1 && autoplay && !preference.matches;
    frame = playing ? 0 : poster();
    draw();
    schedule();
  }

  function motionChanged() {
    if (!preference.matches) return;
    finishTurn();
    playing = false;
    frame = poster();
    draw();
    schedule();
  }

  const inView = new Set();
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (entry.isIntersecting) inView.add(entry.target);
      else inView.delete(entry.target);
    }
    const anyVisible = inView.size > 0;
    if (visible === anyVisible) return;
    visible = anyVisible;
    schedule();
  });
  observer.observe(canvas);
  for (const target of options.visibilityTargets ?? []) observer.observe(target);
  document.addEventListener('visibilitychange', visibilityChanged);
  preference.addEventListener('change', motionChanged);

  const player = {
    ready: requestSheet(),
    setDirection(value = 'native') {
      if (destroyed || !directions.has(value)) return Promise.resolve();
      if (value === direction && !error) return pendingSheet;
      direction = value;
      if (!enabled) {
        report();
        return Promise.resolve();
      }
      return requestSheet(true);
    },
    setClip(clipId, { autoplay = false } = {}) {
      if (Object.hasOwn(asset.clips, clipId)) begin(clipId, asset.clips[clipId], autoplay);
    },
    setExpression(expressionId) {
      if (!Object.hasOwn(asset.expressions, expressionId)) return;
      const { cell } = asset.expressions[expressionId];
      begin(expressionId, { loop: false, frames: [{ cell, ms: 1 }] }, false);
    },
    setSize(value) {
      if (!asset.sizes.includes(value) || value === size) return Promise.resolve();
      size = value;
      return requestSheet();
    },
    setTheme(value) {
      if (value !== 'light' && value !== 'dark') return Promise.resolve();
      return player.setOutline(value === 'dark');
    },
    setOutline(value) {
      if (destroyed || typeof value !== 'boolean' || value === outline) return Promise.resolve();
      outline = value;
      return requestSheet();
    },
    setEnabled(value) {
      if (destroyed || typeof value !== 'boolean' || value === enabled) return Promise.resolve();
      enabled = value;
      if (enabled) return requestSheet();
      finishTurn();
      ++revision;
      sheet = undefined;
      error = null;
      playing = false;
      canvas.hidden = true;
      schedule();
      report();
      return Promise.resolve();
    },
    play() {
      if (destroyed || !enabled || !sheet || count() < 2 || playing) return;
      if (!clip.loop && frame === count() - 1) frame = 0;
      playing = true;
      draw();
      schedule();
    },
    pause() {
      if (destroyed) return;
      finishTurn();
      playing = false;
      schedule();
      draw();
    },
    seek(index) {
      if (destroyed || !Number.isInteger(index)) return;
      finishTurn();
      playing = false;
      frame = Math.max(0, Math.min(count() - 1, index));
      draw();
      schedule();
    },
    step(offset) {
      if (!Number.isSafeInteger(offset)) return;
      player.seek(((frame + offset % count()) % count() + count()) % count());
    },
    destroy() {
      finishTurn();
      destroyed = true;
      ++revision;
      clearTimeout(timer);
      canvas.hidden = true;
      canvas.style.imageRendering = previousRendering;
      observer.disconnect();
      document.removeEventListener('visibilitychange', visibilityChanged);
      preference.removeEventListener('change', motionChanged);
    },
  };
  return player;
}

/**
 * Mount the approved character on an existing canvas. Abort the scope or
 * call player.destroy() when the page that owns the canvas is removed.
 */
export async function character(canvas, options = {}) {
  const { state = 'idle', manifest = manifestURL, signal, onChange, ...settings } = options;
  if (!canvas || typeof canvas.getContext !== 'function') {
    throw new TypeError('character() requires a canvas');
  }
  signal?.throwIfAborted();
  canvas.hidden = true;
  const art = await loadMascot(manifest);
  signal?.throwIfAborted();
  let failure;
  const player = createAnimator(canvas, art, {
    ...settings,
    clip: state,
    autoplay: settings.autoplay ?? true,
    onChange(snapshot) {
      failure = snapshot.error;
      onChange?.(snapshot);
    },
  });
  const dispose = player.destroy;
  player.destroy = () => {
    signal?.removeEventListener('abort', player.destroy);
    dispose();
  };
  signal?.addEventListener('abort', player.destroy, { once: true });
  // A caller can abort from the first onChange callback during construction.
  if (signal?.aborted) player.destroy();
  await player.ready;
  signal?.throwIfAborted();
  if (failure) {
    player.destroy();
    throw failure;
  }
  return player;
}
