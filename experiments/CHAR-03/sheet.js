(() => {
  'use strict';

  const $ = id => document.getElementById(id);
  const sizes = [32, 48, 64, 128];
  const views = { front: '정면', side: '오른측면', 'three-quarter': '3/4', neutral: '기본 얼굴' };
  const expressions = { neutral: '기본', smile: '미소', thinking: '생각', sleepy: '졸림', flustered: '당황' };
  const imageCache = new Map();
  const slots = new Map();
  const state = { view: 'front', size: 64 };

  function element(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function loadImage(path) {
    if (!imageCache.has(path)) {
      const pending = new Image();
      pending.decoding = 'async';
      pending.src = path;
      imageCache.set(path, pending.decode().then(() => pending, error => {
        imageCache.delete(path);
        throw error;
      }));
    }
    return imageCache.get(path);
  }

  function fit(slot) {
    if (!slot.sprite) return;
    const w = slot.root.clientWidth - 14;
    const h = slot.root.clientHeight - 14;
    const zoom = Math.max(1, Math.min(slot.maximum, Math.floor(Math.min(w, h) / slot.size)));
    slot.sprite.style.setProperty('--extent', slot.size * zoom + 'px');
    slot.sprite.style.setProperty('--pixel', zoom + 'px');
    slot.sprite.dataset.enlarged = String(zoom > 1);
    slot.root.dataset.zoom = zoom;
    if (slot.caption && slot.maximum > 1) slot.caption.textContent = '검토 · ' + zoom + '배';
    if (slot.root === main.root) showCaption(zoom);
  }

  const observer = new ResizeObserver(entries => {
    for (const entry of entries) fit(slots.get(entry.target));
  });

  function addSlot(root, maximum, caption) {
    const slot = { root, maximum, caption, sprite: null, key: '' };
    slots.set(root, slot);
    observer.observe(root);
    return slot;
  }

  function note(slot, text) {
    slot.sprite = null;
    delete slot.root.dataset.zoom;
    slot.root.replaceChildren(element('p', 'sprite-note', text));
    if (slot.caption && slot.maximum > 1) slot.caption.textContent = '검토';
  }

  function showCaption(zoom) {
    $('plate-caption').textContent = `${views[state.view]} · ${state.size} × ${state.size}px${zoom ? ' · ' + zoom + '배' : ''}`;
  }

  function viewLabel() {
    return state.view === 'neutral' ? 'SD 흉상 기본 얼굴' : 'SD 전신 ' + views[state.view];
  }

  async function render(slot, pose, size, label) {
    const key = pose + '-' + size;
    if (slot.key === key && slot.root.dataset.status !== 'missing') return;
    const request = Symbol(key);
    slot.request = request;
    slot.key = key;
    slot.size = size;
    slot.root.dataset.pose = pose;
    slot.root.dataset.size = size;
    slot.root.dataset.status = 'loading';
    note(slot, '원화를 불러오고 있습니다.');

    try {
      const decoded = await loadImage('art/' + key + '.png');
      if (slot.request !== request) return;
      if (decoded.naturalWidth !== size || decoded.naturalHeight !== size) {
        slot.root.dataset.status = 'invalid';
        note(slot, '원도 크기를 확인할 수 없습니다.');
        return;
      }
      const sprite = element('span', 'sprite');
      const img = decoded.cloneNode();
      img.width = size;
      img.height = size;
      img.alt = label + ' · ' + size + 'px';
      await img.decode();
      if (slot.request !== request) return;
      sprite.append(img);
      slot.sprite = sprite;
      slot.root.replaceChildren(sprite);
      slot.root.dataset.status = 'ready';
      fit(slot);
    } catch {
      if (slot.request !== request) return;
      slot.root.dataset.status = 'missing';
      note(slot, slot === main ? 'SD 원화를 준비하고 있습니다.' : '원화 준비 중');
    }
  }

  const main = addSlot($('main-plate'), 5);
  const expressionSlots = Object.entries(expressions).map(([pose, label]) => {
    const li = element('li', 'expression');
    const figure = element('figure');
    const root = element('div', 'sprite-plate');
    figure.append(root, element('figcaption', '', label));
    li.append(figure);
    $('expression-plates').append(li);
    return { pose, label, slot: addSlot(root, 3) };
  });

  const resolutionSlots = sizes.map(size => {
    const li = element('li', 'resolution');
    li.dataset.size = size;
    li.append(element('h3', '', `${size} × ${size}px`));
    const content = element('div', 'resolution-content');
    li.append(content);
    $('resolution-plates').append(li);
    const range = [1, 4].map(maximum => {
      const figure = element('figure');
      const root = element('div', 'sprite-plate');
      const caption = element('figcaption', '', maximum === 1 ? '원도 · 1배' : '검토');
      figure.append(root, caption);
      content.append(figure);
      return addSlot(root, maximum, caption);
    });
    return { size, range };
  });

  function showView() {
    showCaption();
    $('sd-plate-type').textContent = state.view === 'neutral' ? '새 SD 흉상' : '새 SD 전신';
    $('size-view').textContent = views[state.view] + ' · ' + sizes.join(' / ') + 'px';
    render(main, state.view, state.size, viewLabel());
    for (const { size, range } of resolutionSlots) {
      for (const slot of range) render(slot, state.view, size, viewLabel());
    }
  }

  function showExpressions() {
    $('expressions').dataset.size = state.size;
    $('expression-size').textContent = `${state.size} × ${state.size}px 원도`;
    for (const { pose, label, slot } of expressionSlots) render(slot, pose, state.size, 'SD 표정 ' + label);
  }

  document.addEventListener('change', ({ target }) => {
    if (target.name === 'view') {
      state.view = target.value;
      showView();
    }
    if (target.name === 'size') {
      state.size = Number(target.value);
      showCaption();
      render(main, state.view, state.size, viewLabel());
      showExpressions();
    }
    if (target.name === 'tone') {
      for (const board of document.querySelectorAll('[data-board]')) board.dataset.tone = target.value;
    }
    if (target.id === 'show-grid') document.body.dataset.grid = String(target.checked);
  });

  showView();
  showExpressions();
})();
