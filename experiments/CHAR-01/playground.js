(() => {
  'use strict';

  const $ = id => document.getElementById(id);
  const art = window.CHAR;
  const motionPreference = matchMedia('(prefers-reduced-motion: reduce)');
  const storageKeys = { theme: 'char-01.theme', visible: 'char-01.character-visible' };
  const params = new URLSearchParams(location.search);
  const labels = {
    idle: '대기', walking: '걷기', running: '달리기', loading: '불러오기', working: '작업',
    thinking: '생각', searching: '검색', sleeping: '잠들기', success: '성공', error: '오류', celebration: '축하',
  };
  const reports = {
    '2026-11': [['업무 도구', 126000], ['외주 제작', 248000], ['운영 비용', 76000]],
    '2026-10': [['업무 도구', 117000], ['외주 제작', 216000], ['운영 비용', 72000]],
  };
  const documents = [
    { title: '11월 비용 리포트', meta: '업무 · 11.28' },
    { title: '유리 온실 드로잉 노트', meta: '작업 기록 · 11.26' },
    { title: '온실 수업 자료', meta: '수업 · 11.19' },
    { title: '10월 비용 리포트', meta: '업무 · 10.30' },
  ];
  const previewMotion = { loading: 'loading', analysis: 'working', search: 'searching', empty: 'idle', success: 'success' };
  const raster = $('stage-sprite');
  const strip = $('frame-strip');
  const preview = $('preview-copy');
  const shade = value => value === 'dark' ? 'dark' : 'light';
  const read = key => { try { return localStorage.getItem(key); } catch { return null; } };
  const save = (key, value) => { try { localStorage.setItem(key, value); } catch { /* Usable without storage. */ } };
  const people = art?.list || [];
  const states = art?.states || Object.keys(labels);
  const sizes = art?.sizes || [32, 48, 64];
  const state = {
    person: people.find(item => item.id === params.get('character'))?.id || people[0]?.id,
    motion: states.includes(params.get('state')) ? params.get('state') : 'idle',
    size: sizes.includes(Number(params.get('size'))) ? Number(params.get('size')) : 48,
    visible: read(storageKeys.visible) !== 'false',
    theme: shade(read(storageKeys.theme)),
    context: 'analysis',
    period: '2026-11',
    search: '',
    savedReport: null,
    loaded: false,
  };
  const rim = () => state.theme === 'dark' ? '#bcbdd0' : null;
  const amountFormat = new Intl.NumberFormat('ko-KR');
  const money = value => amountFormat.format(value) + '원';
  const reportMonth = period => Number(period.slice(-2)) + '월';
  const radio = (name, value) => [...document.querySelectorAll(`input[name="${name}"]`)].find(el => el.value === String(value));
  const twoDigits = n => String(n).padStart(2, '0');
  let currentFrame = 0;
  let playing = false;
  let loadTimers = [];
  let previewSequenceKey;

  function drawChoice(label, name, value, checked, thumbnail = false) {
    const wrapper = document.createElement('label');
    wrapper.className = name === 'person' ? 'person' : 'motion';
    const input = document.createElement('input');
    Object.assign(input, { type: 'radio', name, value, checked });
    const content = document.createElement('span');
    if (thumbnail) {
      const sprite = document.createElement('canvas');
      sprite.width = sprite.height = 32;
      sprite.setAttribute('aria-hidden', 'true');
      content.append(sprite);
    }
    content.append(document.createTextNode(label));
    wrapper.append(input, content);
    return wrapper;
  }

  function sizeStage() {
    const picture = raster.parentElement;
    const available = picture.clientWidth;
    const target = available < 500 ? 240 : 352;
    const zoom = Math.max(1, Math.min(Math.floor(target / state.size), Math.floor(available / (state.size + 2))));
    picture.style.setProperty('--sprite-cell', zoom + 'px');
    raster.style.width = raster.style.height = state.size * zoom + 'px';
    $('display-label').textContent = '화면 ' + zoom + '배';
  }

  function drawMain(canvas, pose, index) {
    art.draw(canvas, state.person, pose, { size: state.size, rim: rim() });
    const person = people.find(item => item.id === state.person);
    canvas.setAttribute('aria-label', `${person.name} · ${labels[state.motion]} · ${index + 1}번 프레임`);
  }

  function updateTransport(info) {
    currentFrame = info.frame;
    const play = $('toggle-play');
    play.disabled = $('prev-frame').disabled = $('next-frame').disabled = !info.enabled || info.count < 2;
    play.querySelector('.play-mark').textContent = info.playing ? 'Ⅱ' : '▶';
    play.querySelector('.play-text').textContent = info.playing ? '일시정지' : '재생';
    $('frame-index').textContent = info.count ? `${twoDigits(info.frame + 1)} / ${twoDigits(info.count)}` : '—';
    if (strip.children.length !== info.count) {
      const items = Array.from({ length: info.count }, (_, index) => {
        const li = document.createElement('li');
        const button = document.createElement('button');
        button.type = 'button';
        button.dataset.frame = index;
        button.textContent = twoDigits(index + 1);
        button.setAttribute('aria-label', `${index + 1}번 프레임으로 이동`);
        li.append(button);
        return li;
      });
      strip.replaceChildren(...items);
    }
    [...strip.querySelectorAll('button')].forEach((button, index) => {
      button.disabled = !info.enabled;
      if (index === info.frame) button.setAttribute('aria-current', 'true');
      else button.removeAttribute('aria-current');
    });
    if (playing !== info.playing) {
      playing = info.playing;
      syncPreviewPlayback();
    }
  }

  const detailPlayer = CharacterPlayer.createPlayer($('preview-sprite'), (canvas, pose) => {
    art.draw(canvas, state.person, pose, { size: 48, rim: rim() });
  });
  const player = CharacterPlayer.createPlayer(raster, drawMain, updateTransport);

  function syncPreviewPlayback() {
    const active = playing && !motionPreference.matches && (state.context !== 'loading' || !state.loaded);
    if (active) detailPlayer.play();
    else detailPlayer.pause();
  }

  function refreshPreviewSprite() {
    if (!art || !state.person || !state.visible) return;
    const motion = state.context === 'loading' && state.loaded ? 'success' : previewMotion[state.context];
    const showFinalPose = state.context === 'success' && motionPreference.matches;
    const key = `${state.person}:${motion}:${showFinalPose}`;
    if (previewSequenceKey !== key) {
      previewSequenceKey = key;
      const sequence = art.frames(state.person, motion);
      const still = showFinalPose && !sequence.loop && sequence.frames.length;
      detailPlayer.setSequence(still ? { loop: false, frames: [sequence.frames.at(-1)] } : sequence);
    }
    syncPreviewPlayback();
  }

  function refreshArt() {
    const drawing = Boolean(art && state.person && state.visible);
    raster.hidden = !drawing;
    $('preview-art').hidden = !drawing;
    $('stage-message').hidden = drawing;
    $('stage-message').textContent = state.visible ? '캐릭터 원화를 불러올 수 없습니다.' : '캐릭터 표시가 꺼져 있습니다.';
    for (const [index, canvas] of [...$('people').querySelectorAll('canvas')].entries()) {
      canvas.hidden = !drawing;
      if (drawing) art.draw(canvas, people[index].id, art.pose.front, { size: 32, rim: rim(), prop: false, fx: false });
    }
    player.setEnabled(drawing);
    detailPlayer.setEnabled(drawing);
    if (!drawing) {
      player.pause();
      detailPlayer.pause();
    }
    refreshPreviewSprite();
  }

  function updateSelection() {
    const person = people.find(item => item.id === state.person);
    if (person) {
      $('person-name').textContent = person.name;
      $('person-description').textContent = person.blurb || '';
    }
    $('stage-state').textContent = labels[state.motion];
    $('raster-label').textContent = `${state.size} × ${state.size} px`;
    sizeStage();
    const query = new URLSearchParams({ state: state.motion, size: state.size });
    if (state.person) query.set('character', state.person);
    for (const link of document.querySelectorAll('[data-sheet]')) link.href = 'sheet.html?' + query;
  }

  function setSequence() {
    if (art && state.person) player.setSequence(art.frames(state.person, state.motion));
    refreshPreviewSprite();
  }

  const snapshot = period => ({ period, total: reports[period].reduce((sum, [, value]) => sum + value, 0) });
  const reportTotal = () => snapshot(state.period).total;
  const reportRows = () => reports[state.period].map(([label, value]) => `<li><span>${label}</span><strong>${money(value)}</strong></li>`).join('');
  const heading = (title, description) => `<h3>${title}</h3><p>${description}</p>`;
  function showAnalysis() {
    preview.innerHTML = heading('월간 비용 분석', '항목별 지출과 월 합계를 확인합니다.') +
      `<p class="preview-result">합계 <strong id="report-total">${money(reportTotal())}</strong></p>
      <ul id="report-rows">${reportRows()}</ul>
      <div class="preview-actions">
        <label>보고서 기간<select id="report-period">
          <option value="2026-11">2026년 11월</option><option value="2026-10">2026년 10월</option>
        </select></label>
        <button class="button" id="save-report" type="button">리포트 저장</button>
      </div>`;
    $('report-period').value = state.period;
    $('report-period').addEventListener('change', e => {
      state.period = e.target.value;
      $('report-total').textContent = money(reportTotal());
      $('report-rows').innerHTML = reportRows();
    });
    $('save-report').addEventListener('click', () => {
      state.savedReport = snapshot(state.period);
      switchContext('success', true);
    });
  }

  function showSearch() {
    preview.innerHTML = heading('작업 문서 검색', '리포트, 수업 자료, 드로잉 노트를 찾습니다.') +
      `<div class="preview-actions"><label for="document-search">검색어</label></div>
      <input id="document-search" type="search">
      <p class="preview-result" id="search-count" role="status"></p><ul id="search-results"></ul>`;
    const input = $('document-search');
    input.value = state.search;
    function filter() {
      state.search = input.value;
      const term = state.search.trim().toLocaleLowerCase('ko-KR');
      const matches = documents.filter(doc => (doc.title + ' ' + doc.meta).toLocaleLowerCase('ko-KR').includes(term));
      $('search-count').textContent = matches.length ? `검색 결과 ${matches.length}개` : '검색 결과가 없습니다.';
      $('search-results').innerHTML = matches.map(doc => `<li><strong>${doc.title}</strong><span>${doc.meta}</span></li>`).join('');
    }
    input.addEventListener('input', filter);
    filter();
  }

  function showEmpty() {
    const saved = state.savedReport;
    preview.innerHTML = heading('내 보관함', saved ? '저장한 리포트 1개를 보관하고 있습니다.' : '저장한 문서가 없습니다. 자주 보는 리포트를 보관해 보세요.') +
      (saved ? `<ul><li><strong>${reportMonth(saved.period)} 비용 리포트</strong><span>${money(saved.total)}</span></li></ul>` : '') +
      `<div class="preview-actions">
        <button class="button" type="button" id="toggle-saved">${saved ? '보관함 비우기' : '비용 리포트 담기'}</button>
      </div>`;
    $('toggle-saved').addEventListener('click', () => {
      state.savedReport = saved ? null : snapshot(state.period);
      showEmpty();
      $('toggle-saved').focus();
    });
  }

  function showSuccess() {
    const saved = state.savedReport;
    const finished = saved || snapshot('2026-11');
    const month = reportMonth(finished.period);
    preview.innerHTML = heading(
      saved ? '리포트 저장 완료' : '비용 집계 완료',
      saved ? `${month} 비용 리포트를 보관함에 저장했습니다.` : `${month} 비용 리포트의 집계가 끝났습니다.`,
    ) +
      `<p class="preview-result"><strong class="done-mark">✓ ${saved ? '저장됨' : '집계 완료'}</strong> · 합계 ${money(finished.total)}</p>
      <div class="preview-actions"><button class="button" type="button" id="open-report">리포트 보기</button></div>`;
    $('open-report').addEventListener('click', () => {
      state.period = finished.period;
      switchContext('analysis', true);
    });
  }

  function showLoading() {
    preview.innerHTML = heading('비용 리포트 불러오기', '업무 도구, 외주 제작, 운영 비용을 집계합니다.') +
      `<progress id="report-progress" value="0" max="3" aria-label="비용 항목 불러오기"></progress>
      <p class="preview-result" id="loading-status" role="status">불러오는 중 · 0 / 3 항목</p>
      <div class="preview-actions"><button class="button" id="reload-report" type="button">다시 불러오기</button></div>`;
    function start() {
      loadTimers.forEach(clearTimeout);
      state.loaded = false;
      $('report-progress').value = 0;
      $('loading-status').textContent = '불러오는 중 · 0 / 3 항목';
      refreshPreviewSprite();
      loadTimers = reports[state.period].map((_, index, rows) => setTimeout(() => {
        if (index === rows.length - 1) {
          $('report-progress').value = rows.length;
          $('loading-status').textContent = `3개 항목 불러오기 완료 · 합계 ${money(reportTotal())}`;
          state.loaded = true;
          refreshPreviewSprite();
        } else if (!motionPreference.matches) {
          $('report-progress').value = index + 1;
        }
      }, (index + 1) * 440));
    }
    $('reload-report').addEventListener('click', start);
    start();
  }

  const contexts = { loading: showLoading, analysis: showAnalysis, search: showSearch, empty: showEmpty, success: showSuccess };
  function switchContext(context, focus = false) {
    loadTimers.forEach(clearTimeout);
    state.context = context;
    radio('context', context).checked = true;
    contexts[context]();
    refreshPreviewSprite();
    if (focus) radio('context', context).focus();
  }

  function setTheme(value) {
    state.theme = shade(value);
    document.documentElement.dataset.theme = state.theme;
    radio('theme', state.theme).checked = true;
    refreshArt();
  }

  function setVisibility(value) {
    state.visible = value;
    $('characters-visible').checked = value;
    refreshArt();
  }

  $('people').replaceChildren(...people.map(person => drawChoice(person.name, 'person', person.id, person.id === state.person, true)));
  $('motions').replaceChildren(...states.map(id => drawChoice(labels[id], 'motion', id, id === state.motion)));
  radio('size', state.size).checked = true;
  $('frame-strip').addEventListener('click', e => {
    const button = e.target.closest('[data-frame]');
    if (button) seek(Number(button.dataset.frame));
  });
  function seek(index) {
    player.seek(index);
    $('play-status').textContent = `${currentFrame + 1}번 프레임`;
  }
  $('prev-frame').addEventListener('click', () => seek(currentFrame - 1));
  $('next-frame').addEventListener('click', () => seek(currentFrame + 1));
  $('toggle-play').addEventListener('click', () => {
    if (playing) player.pause();
    else player.play();
  });
  document.addEventListener('change', e => {
    const { name, value } = e.target;
    switch (name) {
      case 'person':
        state.person = value;
        updateSelection();
        setSequence();
        break;
      case 'motion':
        state.motion = value;
        updateSelection();
        setSequence();
        break;
      case 'theme':
        setTheme(value);
        save(storageKeys.theme, value);
        break;
      case 'size':
        state.size = Number(value);
        updateSelection();
        player.redraw();
        break;
      case 'context':
        switchContext(value);
        break;
    }
    if (e.target.id === 'characters-visible') {
      setVisibility(e.target.checked);
      save(storageKeys.visible, String(e.target.checked));
    }
  });
  addEventListener('storage', e => {
    if (e.key === storageKeys.theme || e.key === null) setTheme(read(storageKeys.theme));
    if (e.key === storageKeys.visible || e.key === null) setVisibility(read(storageKeys.visible) !== 'false');
  });
  motionPreference.addEventListener('change', () => {
    if (motionPreference.matches) player.pause();
    refreshPreviewSprite();
  });

  switchContext(state.context);
  updateSelection();
  setTheme(state.theme);
  setVisibility(state.visible);
  setSequence();
  if (!motionPreference.matches && state.visible) player.play();
  new ResizeObserver(sizeStage).observe(raster.parentElement);
  if (!art) {
    $('art-status').hidden = false;
    $('art-status').textContent = '원화 연결을 기다리는 중입니다.';
  }
})();
