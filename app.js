const lessons = [
  {
    id: 'greenhouse',
    title: '네 가지 녹색으로 깊이 만들기',
    topic: '색과 명도',
    summary: '유리 온실의 잎을 네 가지 녹색으로 나누어 가까운 부분과 먼 부분을 구분합니다.',
  },
  {
    id: 'night-train',
    title: '창문 간격으로 움직임 그리기',
    topic: '간격과 리듬',
    summary: '밤 기차의 밝은 창문 사이 간격을 바꾸어 한 장의 그림에 움직임을 표현합니다.',
  },
  {
    id: 'alley',
    title: '반사로 젖은 골목 그리기',
    topic: '빛과 반사',
    summary: '간판의 색을 물웅덩이에 옮기고 가로로 끊어 그려 젖은 바닥을 표현합니다.',
  },
];

const legacyKey = 'pixel-workshop.class-01.v1';
const storagePrefix = 'pixel-workshop.class-01.v2.';
const lastLessonKey = storagePrefix + 'last-lesson';
const captionsKey = storagePrefix + 'captions';
const courseView = document.querySelector('#course');
const learningView = document.querySelector('#learning-view');
const lessonView = document.querySelector('#lesson-view');
const courseStart = document.querySelector('#start-course');
let progress = loadProgress();
let captionsEnabled = readSaved(captionsKey) !== 'off';
let activePlayer;

function readSaved(key) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function lessonField(id, field) {
  return storagePrefix + id + '.' + field;
}

function loadProgress() {
  let legacy;
  try {
    legacy = JSON.parse(readSaved(legacyKey) || 'null');
  } catch {
    legacy = null;
  }
  const last = readSaved(lastLessonKey) ?? legacy?.lastLesson;
  return {
    lastLesson: lessons.some(lesson => lesson.id === last) ? last : null,
    lessons: Object.fromEntries(lessons.map(({ id }) => {
      const entry = legacy?.lessons?.[id];
      const savedPosition = readSaved(lessonField(id, 'position'));
      const savedComplete = readSaved(lessonField(id, 'complete'));
      const position = savedPosition === null ? entry?.position : Number(savedPosition);
      return [id, {
        position: Number.isFinite(position) && position > 0 ? position : 0,
        complete: savedComplete === null ? entry?.complete === true : savedComplete === 'true',
      }];
    })),
  };
}

function writeSaved(key, value) {
  try {
    localStorage.setItem(key, String(value));
  } catch {
    // Playback and completion controls continue to work for the current tab.
  }
}

function lessonURL(id) {
  return '#lesson/' + id;
}

function number(index) {
  return String(index + 1).padStart(2, '0');
}

function clock(seconds) {
  const whole = Math.floor(seconds);
  return Math.floor(whole / 60) + ':' + String(whole % 60).padStart(2, '0');
}

function completedCount() {
  return lessons.filter(lesson => progress.lessons[lesson.id].complete).length;
}

function courseStatus(hasLesson) {
  return `<div class="course-progress${hasLesson ? ' course-progress-compact' : ''}">
    <div><strong>수강 진도</strong><span class="progress-label" data-type-role="body"></span></div>
    <progress value="0" max="${lessons.length}" aria-label="수강 진도"></progress>
  </div>`;
}

function statusOfLesson(id) {
  const record = progress.lessons[id];
  if (record.complete) return '완료';
  if (id === progress.lastLesson || record.position > 0) return '학습 중';
  return '';
}

function syllabus(currentId) {
  return `<ol class="syllabus">${lessons.map((lesson, index) => `
    <li>
      <a href="${lessonURL(lesson.id)}" data-lesson="${lesson.id}"${lesson.id === currentId ? ' aria-current="page"' : ''}>
        <span class="syllabus-number" data-type-role="body">${number(index)}</span>
        <span class="syllabus-text"><strong data-type-role="card">${lesson.title}</strong><span data-type-role="body">${lesson.topic}</span></span>
        <span class="syllabus-status" data-type-role="body" hidden></span><span class="syllabus-arrow" aria-hidden="true">↗</span>
      </a>
    </li>`).join('')}</ol>`;
}

function updateCourseStatus(view) {
  const done = completedCount();
  const description = `총 ${lessons.length}강 중 ${done}강 완료`;
  const bar = view.querySelector('progress');
  bar.value = done;
  bar.setAttribute('aria-label', description);
  view.querySelector('.progress-label').textContent = description;
  for (const link of view.querySelectorAll('[data-lesson]')) {
    const status = statusOfLesson(link.dataset.lesson);
    const badge = link.querySelector('.syllabus-status');
    badge.textContent = status;
    badge.hidden = !status;
    link.querySelector('.syllabus-arrow').hidden = Boolean(status);
  }
}

function updateHome() {
  const ongoing = lessons.find(lesson => lesson.id === progress.lastLesson);
  courseStart.href = lessonURL(ongoing?.id || lessons[0].id);
  const action = !ongoing ? '강의 시작하기' : completedCount() === lessons.length ? '강의 다시 보기' : '이어서 보기';
  courseStart.firstChild.textContent = action + ' ';
  for (const plate of document.querySelectorAll('[data-plate]')) {
    const status = statusOfLesson(plate.dataset.plate);
    plate.textContent = status;
    plate.hidden = !status;
  }
}

function renderLearning() {
  learningView.innerHTML = `
    <section class="wrap inner-page learning-page" aria-labelledby="learning-title">
      <header class="inner-heading">
        <p class="eyebrow" data-type-role="body"><span class="pixel-dot" aria-hidden="true"></span> 픽셀 아트 입문</p>
        <h1 id="learning-title" data-type-role="heading" tabindex="-1">내 학습</h1>
        <p class="learning-state" data-type-role="body"></p>
      </header>
      <div class="learning-layout">
        <section class="continue-panel" aria-labelledby="continue-title">
          <img width="320" height="170" alt="">
          <div>
            <p class="eyebrow" data-type-role="body"></p>
            <h2 id="continue-title" data-type-role="section"></h2>
            <p class="last-position" data-type-role="body"></p>
            <a class="button button-primary" data-type-role="body" href="#lesson/greenhouse"><span class="continue-label"></span> <span aria-hidden="true">↗</span></a>
          </div>
        </section>
        <section class="learning-syllabus" aria-labelledby="learning-syllabus-title">
          ${courseStatus(false)}
          <h2 id="learning-syllabus-title" data-type-role="section">내 수업 목록</h2>
          ${syllabus()}
        </section>
      </div>
    </section>`;
  updateLearning();
}

function updateLearning() {
  const latest = lessons.find(lesson => lesson.id === progress.lastLesson);
  const target = latest || lessons[0];
  const record = progress.lessons[target.id];
  const allDone = completedCount() === lessons.length;
  const panel = learningView.querySelector('.continue-panel');
  const image = panel.querySelector('img');
  const source = `media/${target.id}.png`;
  if (image.getAttribute('src') !== source) image.src = source;
  learningView.querySelector('.learning-state').textContent = allDone ? '모든 수업을 완료했습니다.' :
    latest ? '마지막으로 연 수업에서 학습을 이어갈 수 있습니다.' : '첫 번째 수업부터 시작해 보세요.';
  panel.querySelector('.eyebrow').textContent = latest ? '마지막으로 본 수업' : '첫 번째 수업';
  panel.querySelector('h2').textContent = target.title;
  panel.querySelector('.last-position').textContent = record.position > 0 ? '마지막 재생 위치 ' + clock(record.position) : target.topic;
  panel.querySelector('a').href = lessonURL(target.id);
  panel.querySelector('.continue-label').textContent = allDone ? '마지막 수업 다시 보기' : latest ? '이어서 보기' : '첫 수업 시작하기';
  updateCourseStatus(learningView);
}

function renderLesson(lesson) {
  const index = lessons.indexOf(lesson);
  const next = lessons[index + 1];
  progress.lastLesson = lesson.id;
  writeSaved(lastLessonKey, lesson.id);

  lessonView.innerHTML = `
    <section class="wrap inner-page lesson-page" aria-labelledby="lesson-title">
      <a class="back-link" data-type-role="body" href="#curriculum"><span aria-hidden="true">←</span> 수업 목차</a>
      <header class="inner-heading lesson-heading">
        <p class="eyebrow" data-type-role="body"><span class="pixel-dot" aria-hidden="true"></span> ${number(index)}번째 수업 · ${lesson.topic}</p>
        <h1 id="lesson-title" data-type-role="heading" tabindex="-1">${lesson.title}</h1>
      </header>
      <div class="lesson-layout">
        <div class="lesson-content">
          <div class="video-frame">
            <video controls playsinline preload="metadata" data-lesson-src="media/${lesson.id}.mp4" poster="media/${lesson.id}.png"
              aria-label="${lesson.title} 영상">
              <track src="media/${lesson.id}.vtt" kind="captions" label="한국어" srclang="ko">
              이 브라우저에서 영상 플레이어를 열 수 없습니다.
            </video>
            <p class="video-loading" role="status">영상을 불러오는 중입니다.</p>
          </div>
          <div class="mobile-captions" hidden>
            <p class="caption-text"></p>
            <button class="caption-toggle" data-type-role="body" type="button" aria-pressed="true">한국어 자막 <span aria-hidden="true"></span></button>
          </div>
          <div class="video-notice" hidden>
            <p role="status">영상을 불러오지 못했습니다.</p>
            <button class="button button-quiet" data-type-role="body" type="button">다시 불러오기</button>
          </div>
          <p class="lesson-summary" data-type-role="body">${lesson.summary}</p>
          <div class="lesson-actions">
            <button class="button button-primary complete-button" data-type-role="body" type="button"></button>
            ${next
              ? `<a href="${lessonURL(next.id)}" class="button button-quiet" data-type-role="body">다음 수업 <span aria-hidden="true">→</span></a>
                 <span class="next-title" data-type-role="body">${next.title}</span>`
              : '<a href="#learning" class="button button-quiet" data-type-role="body">내 학습 보기 <span aria-hidden="true">→</span></a>'}
          </div>
          <p id="completion-message" class="sr" role="status"></p>
        </div>
        <aside class="lesson-sidebar" aria-labelledby="lesson-syllabus-title">
          <h2 id="lesson-syllabus-title" data-type-role="section">픽셀 아트 입문</h2>
          ${courseStatus(true)}
          <nav aria-label="수업 목차">${syllabus(lesson.id)}</nav>
        </aside>
      </div>
    </section>`;

  const complete = lessonView.querySelector('.complete-button');
  const completionMessage = lessonView.querySelector('#completion-message');
  function updateCompletion() {
    complete.textContent = progress.lessons[lesson.id].complete ? '완료됨 · 완료 취소' : '수업 완료로 표시';
    updateCourseStatus(lessonView);
  }
  complete.addEventListener('click', () => {
    const record = progress.lessons[lesson.id];
    const saved = readSaved(lessonField(lesson.id, 'complete'));
    record.complete = !(saved === null ? record.complete : saved === 'true');
    writeSaved(lessonField(lesson.id, 'complete'), record.complete);
    updateCompletion();
    completionMessage.textContent = record.complete ? '이 수업을 완료했습니다.' : '이 수업의 완료 표시를 취소했습니다.';
  });
  updateCompletion();
  bindPlayer(lessonView.querySelector('video'), lesson.id, updateCompletion);
}

function bindCaptions(video, signal) {
  const trackElement = video.querySelector('track');
  const track = trackElement.track;
  const panel = lessonView.querySelector('.mobile-captions');
  const text = panel.querySelector('.caption-text');
  const button = panel.querySelector('button');
  const mobile = matchMedia('(max-width: 43rem)');
  const options = { signal };
  let nativeFullscreen = false;
  let nativeReady = false;
  let inline = false;
  let mode;

  function updateCue() {
    if (panel.hidden || !captionsEnabled) return;
    const caption = Array.from(track.activeCues || [], cue => cue.getCueAsHTML().textContent).join('\n');
    if (text.textContent !== caption) text.textContent = caption;
  }

  function sync() {
    const fullscreen = nativeFullscreen || video.webkitDisplayingFullscreen || document.fullscreenElement === video;
    inline = mobile.matches && !fullscreen;
    mode = captionsEnabled ? (inline ? 'hidden' : 'showing') : 'disabled';
    if (track.mode !== mode) track.mode = mode;
    panel.hidden = !inline;
    video.classList.toggle('uses-inline-captions', inline);
    text.hidden = !captionsEnabled;
    button.setAttribute('aria-pressed', String(captionsEnabled));
    button.querySelector('span').textContent = captionsEnabled ? '켜짐' : '꺼짐';
    updateCue();
  }

  function setCaptions(enabled) {
    captionsEnabled = enabled;
    writeSaved(captionsKey, enabled ? 'on' : 'off');
    sync();
  }

  button.addEventListener('click', () => setCaptions(!captionsEnabled), options);
  track.addEventListener('cuechange', updateCue, options);
  trackElement.addEventListener('load', updateCue, options);
  video.addEventListener('seeked', updateCue, options);
  video.textTracks.addEventListener('change', () => {
    if (track.mode === mode) return;
    if (nativeReady && !inline) setCaptions(track.mode !== 'disabled');
    else sync();
  }, options);
  video.addEventListener('emptied', () => {
    nativeReady = false;
  }, options);
  video.addEventListener('loadedmetadata', () => {
    sync();
    nativeReady = true;
  }, options);
  mobile.addEventListener('change', sync, options);
  document.addEventListener('fullscreenchange', sync, options);
  video.addEventListener('webkitbeginfullscreen', () => {
    nativeFullscreen = true;
    sync();
  }, options);
  video.addEventListener('webkitendfullscreen', () => {
    nativeFullscreen = false;
    sync();
  }, options);
  sync();
  return sync;
}

function bindPlayer(video, lessonId, updateCompletion) {
  const notice = lessonView.querySelector('.video-notice');
  const loading = lessonView.querySelector('.video-loading');
  const controller = new AbortController();
  const options = { signal: controller.signal };
  const positionKey = lessonField(lessonId, 'position');
  const syncCaptions = bindCaptions(video, controller.signal);
  let canSave = false;
  let lastPlaybackPosition = 0;
  let request;
  let mediaURL;

  function restore() {
    if (!Number.isFinite(video.duration)) return;
    const saved = readSaved(positionKey);
    const position = saved === null ? progress.lessons[lessonId].position : Number(saved);
    if (position > 0 && position < video.duration - 0.3) video.currentTime = position;
    lastPlaybackPosition = video.currentTime;
    canSave = true;
    loading.hidden = true;
    notice.hidden = true;
  }

  function remember(force = false) {
    if (!canSave || video.readyState === 0 || !Number.isFinite(video.currentTime)) return;
    if (Math.abs(video.currentTime - lastPlaybackPosition) < (force ? 0.001 : 0.5)) return;
    // Compare with this player, so an idle tab never overwrites a newer seek in another tab.
    lastPlaybackPosition = video.currentTime;
    progress.lessons[lessonId].position = lastPlaybackPosition;
    writeSaved(positionKey, lastPlaybackPosition);
  }

  video.addEventListener('loadedmetadata', restore, options);
  video.addEventListener('timeupdate', () => remember(), options);
  for (const name of ['seeked', 'pause', 'ended']) {
    video.addEventListener(name, () => remember(true), options);
  }

  function showError() {
    canSave = false;
    loading.hidden = true;
    notice.hidden = false;
  }

  function releaseSource() {
    request?.abort();
    if (!mediaURL) return;
    const url = mediaURL;
    mediaURL = null;
    video.pause();
    video.removeAttribute('src');
    video.load();
    URL.revokeObjectURL(url);
  }

  async function loadVideo(retry = false) {
    canSave = false;
    releaseSource();
    loading.hidden = false;
    notice.hidden = true;
    const download = new AbortController();
    request = download;
    try {
      // The full response lets the browser seek within the small, local recording.
      const response = await fetch(video.dataset.lessonSrc, {
        signal: download.signal,
        cache: retry ? 'reload' : 'default',
      });
      if (!response.ok) throw new Error('Video request failed');
      const file = await response.blob();
      if (download.signal.aborted) return;
      mediaURL = URL.createObjectURL(file);
      video.src = mediaURL;
    } catch {
      if (!download.signal.aborted) showError();
    }
  }

  video.addEventListener('error', () => {
    if (mediaURL && video.error) showError();
  }, options);
  notice.querySelector('button').addEventListener('click', () => loadVideo(true), options);
  function dispose() {
    controller.abort();
    releaseSource();
  }
  activePlayer = { remember, updateCompletion, syncCaptions, dispose };
  loadVideo();
}

function closePlayer() {
  if (!activePlayer) return;
  activePlayer.remember(true);
  activePlayer.dispose();
  activePlayer = null;
}

function render(initial = false) {
  closePlayer();
  const fragment = location.hash.slice(1) || 'home';
  const lesson = fragment.startsWith('lesson/') && lessons.find(item => lessonURL(item.id) === location.hash);
  const learning = fragment === 'learning';
  const curriculum = fragment === 'curriculum';
  courseView.hidden = Boolean(lesson || learning);
  learningView.hidden = !learning;
  lessonView.hidden = !lesson;
  if (!lesson) lessonView.replaceChildren();
  if (!learning) learningView.replaceChildren();

  let currentNav;
  let heading;
  if (lesson) {
    renderLesson(lesson);
    document.title = lesson.title + ' · 픽셀 공방';
    currentNav = 'curriculum';
    heading = lessonView.querySelector('h1');
  } else if (learning) {
    renderLearning();
    document.title = '내 학습 · 픽셀 공방';
    currentNav = 'learning';
    heading = learningView.querySelector('h1');
  } else {
    updateHome();
    document.title = '픽셀 공방 · 픽셀 아트 입문';
    currentNav = curriculum ? 'curriculum' : 'home';
    heading = document.querySelector(curriculum ? '#curriculum-title' : '#home-title');
  }

  for (const link of document.querySelectorAll('[data-nav]')) {
    if (link.dataset.nav === currentNav) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  }

  if (curriculum) document.querySelector('#curriculum').scrollIntoView();
  else if (!initial) window.scrollTo(0, 0);
  if (!initial) heading.focus({ preventScroll: true });
}

document.querySelector('.skip').addEventListener('click', event => {
  event.preventDefault();
  document.querySelector('#main').focus();
});
window.addEventListener('hashchange', () => render());
window.addEventListener('storage', event => {
  if (event.key !== null && event.key !== legacyKey && !event.key.startsWith(storagePrefix)) return;
  if (event.key === null || event.key === captionsKey) {
    captionsEnabled = readSaved(captionsKey) !== 'off';
    activePlayer?.syncCaptions();
    if (event.key === captionsKey) return;
  }
  progress = loadProgress();
  if (activePlayer) activePlayer.updateCompletion();
  else if (!learningView.hidden) updateLearning();
  else updateHome();
});
window.addEventListener('pagehide', closePlayer);
window.addEventListener('pageshow', event => {
  if (!event.persisted) return;
  progress = loadProgress();
  captionsEnabled = readSaved(captionsKey) !== 'off';
  render(true);
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden) activePlayer?.remember(true);
});
render(true);
