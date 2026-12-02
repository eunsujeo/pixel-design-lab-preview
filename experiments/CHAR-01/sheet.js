(() => {
  const $ = id => document.getElementById(id);
  const themeKey = 'char-01.theme';
  const visibilityKey = 'char-01.character-visible';
  const params = new URLSearchParams(location.search);
  let shown = true;
  let action = 'idle';
  let baseSize = 48;
  let theme = 'light';
  try {
    shown = localStorage.getItem(visibilityKey) !== 'false';
    const stored = localStorage.getItem(themeKey);
    if (stored === 'light' || stored === 'dark') theme = stored;
  } catch {}
  const art = window.CHAR;
  let hideNames = false;
  let active;
  const drawings = [];
  // Claude의 art-brief.md에 적힌 의상을 시트용 짧은 캡션으로 옮겼다.
  const clothing = {
    hangyeol: '겨자색 후드티, 남색 일자 바지, 흰 운동화',
    soi: '청록 카디건, 크림색 셔츠, 자주색 통바지, 납작한 구두',
    daon: '벽돌색 누빔 조끼, 회색 긴팔, 밑단을 접은 청바지, 갈색 부츠'
  };

  function element(tag, text, className) {
    const node = document.createElement(tag);
    if (text !== undefined) node.textContent = text;
    if (className) node.className = className;
    return node;
  }

  function nameOf(person) {
    return hideNames ? '인물 ' + (art.list.indexOf(person) + 1) : person.name;
  }

  function query(id = active) {
    return new URLSearchParams({character: id, state: action, size: baseSize});
  }

  function syncLinks() {
    const queryString = '?' + query();
    document.querySelectorAll('.player-link').forEach(link => { link.href = 'index.html' + queryString; });
    document.querySelector('a[aria-current="page"]').href = 'sheet.html' + queryString;
  }

  function saveSelection() {
    history.replaceState(history.state, '', location.pathname + '?' + query() + location.hash);
    syncLinks();
  }

  function themeControl() {
    document.documentElement.dataset.theme = theme;
    const isDark = theme === 'dark';
    $('theme').textContent = isDark ? '밝게 보기' : '어둡게 보기';
  }

  // 레이아웃 폭에 맞춰 원본 픽셀을 정수 배로만 확대한다.
  function fitBox(box) {
    const canvas = box.firstElementChild;
    const zoom = Math.max(1, Math.min(Number(box.dataset.zoom), Math.floor(box.clientWidth / canvas.width)));
    canvas.style.width = canvas.width * zoom + 'px';
    canvas.style.height = canvas.height * zoom + 'px';
  }

  const observer = new ResizeObserver(entries => {
    for (const entry of entries) fitBox(entry.target);
  });

  function draw(record) {
    const {canvas, person, pose, size, silhouette} = record;
    if (!shown) return;
    art.draw(canvas, person.id, pose(), {
      size,
      silhouette: silhouette && getComputedStyle(document.documentElement).getPropertyValue('--ink').trim(),
      rim: theme === 'dark' && !silhouette ? '#bcbdd0' : null,
      prop: false,
      fx: false
    });
  }

  function specimen(person, pose, size, options = {}) {
    const canvas = element('canvas');
    canvas.width = size;
    canvas.height = size;
    canvas.setAttribute('role', 'img');
    if (options.silhouette) canvas.className = 'silhouette';
    canvas.setAttribute('aria-label', nameOf(person) + ' ' + options.label);
    const record = {canvas, person, pose, size, silhouette: Boolean(options.silhouette)};
    draw(record);
    drawings.push(record);
    return canvas;
  }

  function poseBox(person, pose, label, zoom, silhouette) {
    const box = element('div', undefined, 'canvas-box');
    box.dataset.zoom = zoom;
    box.append(specimen(person, pose, baseSize, {label, silhouette}));
    observer.observe(box);
    return box;
  }

  function selectedPose(person) {
    const sequence = art.frames(person.id, $('expression').value).frames;
    return sequence[Math.floor(sequence.length / 2)] || art.pose.front;
  }

  function colors(person) {
    const wrap = element('div', undefined, 'colors');
    const palette = [...new Set(Object.values(person.palette))];
    wrap.setAttribute('role', 'img');
    wrap.setAttribute('aria-label', nameOf(person) + ' 팔레트 ' + palette.join(', '));
    for (const color of palette) {
      const chip = element('span');
      chip.style.backgroundColor = color;
      chip.title = color;
      wrap.append(chip);
    }
    return wrap;
  }

  function lineup() {
    const table = element('table', undefined, 'table');
    table.append(element('caption', '세 인물의 원화 비교', 'sr'));
    const columns = element('colgroup');
    columns.append(element('col', undefined, 'row-label'));
    const peopleColumn = element('col');
    peopleColumn.span = art.list.length;
    columns.append(peopleColumn);
    table.append(columns);
    const header = table.createTHead().insertRow();
    for (const person of [null, ...art.list]) {
      const th = element('th');
      if (person) {
        const link = element('a', nameOf(person));
        link.setAttribute('aria-label', nameOf(person) + ' 모션 재생기');
        link.href = 'index.html?' + query(person.id);
        th.append(link);
      } else th.textContent = '원화';
      th.scope = 'col';
      header.append(th);
    }
    const body = table.createTBody();
    const expression = $('expression').selectedOptions[0].textContent;
    const rows = [
      ['정면', p => poseBox(p, () => art.pose.front, '정면', 4, false)],
      ['측면', p => poseBox(p, () => art.pose.side, '측면', 3, false)],
      ['실루엣', p => poseBox(p, () => art.pose.front, '정면 실루엣', 3, true)],
      [expression, p => poseBox(p, () => selectedPose(p), expression + ' 표정', 3, false)],
      ['의상', p => element('p', clothing[p.id] || p.blurb, 'description')],
      ['팔레트', colors]
    ];
    for (const [label, content] of rows) {
      const row = body.insertRow();
      const th = element('th', label);
      th.scope = 'row';
      row.append(th);
      for (const person of art.list) row.insertCell().append(content(person));
    }
    $('lineup').replaceChildren(table);
  }

  function sizes() {
    const person = art.list.find(p => p.id === active);
    $('sizes').replaceChildren(...art.sizes.map(size => {
      const article = element('article', undefined, 'size');
      article.append(element('h3', size + ' × ' + size + 'px'));
      const pair = element('div', undefined, 'specimens');
      for (const zoom of [1, 192 / size]) {
        const figure = element('figure');
        const canvas = specimen(person, () => art.pose.front, size, {label: size + 'px 원도'});
        canvas.style.width = size * zoom + 'px';
        canvas.style.height = size * zoom + 'px';
        figure.append(canvas, element('figcaption', zoom === 1 ? '원본 1:1' : zoom + '배 확대'));
        pair.append(figure);
      }
      article.append(pair);
      return article;
    }));
  }

  function originals() {
    $('original-files').replaceChildren(...art.list.map(person => {
      const li = element('li');
      li.append(element('strong', nameOf(person)));
      for (const [prefix,label] of [['character','원화 PNG'],['motions','모션 스트립 PNG']]) {
        const link = element('a', label);
        link.href = '../../reviews/evidence/CHAR-01/' + prefix + '-' + person.id + '.png';
        link.setAttribute('aria-label', nameOf(person) + ' ' + label);
        li.append(link);
      }
      return li;
    }));
  }

  function render() {
    observer.disconnect();
    drawings.length = 0;
    $('study-person').replaceChildren(...art.list.map(person => {
      const option = element('option', nameOf(person));
      option.value = person.id;
      return option;
    }));
    $('study-person').value = active;
    document.body.dataset.art = shown ? 'on' : 'off';
    $('show-art').checked = shown;
    syncLinks();
    lineup();
    sizes();
    originals();
    for (const box of document.querySelectorAll('.canvas-box')) fitBox(box);
  }

  function restorePreferences() {
    try {
      const savedTheme = localStorage.getItem(themeKey);
      const savedShown = localStorage.getItem(visibilityKey) !== 'false';
      const changedTheme = (savedTheme === 'dark' || savedTheme === 'light') && savedTheme !== theme;
      if (!changedTheme && savedShown === shown) return;
      if (changedTheme) theme = savedTheme;
      shown = savedShown;
      themeControl();
      if (art && active) render();
    } catch {}
  }

  window.addEventListener('pageshow', restorePreferences);
  window.addEventListener('storage', event => {
    if (!event.key || event.key === themeKey || event.key === visibilityKey) restorePreferences();
  });
  themeControl();
  $('theme').addEventListener('click', () => {
    theme = theme === 'dark' ? 'light' : 'dark';
    try { localStorage.setItem(themeKey, theme); } catch {}
    themeControl();
    for (const record of drawings) draw(record);
  });
  if (!art || !art.list.length) {
    $('load-status').textContent = '캐릭터 원화를 불러오지 못했습니다.';
    return;
  }
  active = art.list.find(person => person.id === params.get('character'))?.id || art.list[0].id;
  const requestedSize = Number(params.get('size'));
  if (art.sizes.includes(requestedSize)) baseSize = requestedSize;
  $('base-size').value = baseSize;
  const stateKeys = Array.isArray(art.states) ? art.states.map(state => state.id || state) : Object.keys(art.states);
  if (stateKeys.includes(params.get('state'))) action = params.get('state');
  if ([...$('expression').options].some(option => option.value === action)) $('expression').value = action;
  $('show-art').addEventListener('change', event => {
    shown = event.target.checked;
    try { localStorage.setItem(visibilityKey, String(shown)); } catch {}
    render();
  });
  $('base-size').addEventListener('change', event => {
    baseSize = Number(event.target.value);
    saveSelection();
    render();
  });
  $('hide-names').addEventListener('change', event => { hideNames = event.target.checked; render(); });
  $('expression').addEventListener('change', event => {
    action = event.target.value;
    saveSelection();
    render();
  });
  $('study-person').addEventListener('change', event => { active = event.target.value; saveSelection(); render(); });
  render();
})();
