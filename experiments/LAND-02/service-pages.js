import {
  lessons, findLesson, nextLesson, lessonURL, learningState, lessonStatus,
  markVisited, setComplete, subscribe, formatTime, captionsKey, isPositionUpdate,
} from './service-model.js';
import { mountPlayer } from './service-player.js';

const page = document.body.dataset.page;
const shapes = { new: 'todo', active: 'doing', complete: 'done' };
const labels = { new: '안 봄', active: '보는 중', complete: '완료' };
const icon = name => `<i data-icon="${name}" aria-hidden="true"></i>`;
const mark = '<span class="state" data-state="todo" aria-hidden="true"></span>';
const $ = (selector, parent = document) => parent.querySelector(selector);

function text(element, value) {
  if (element.textContent !== value) element.textContent = value;
}

function attr(element, name, value) {
  if (element.getAttribute(name) === value) return false;
  element.setAttribute(name, value);
  return true;
}

function refreshKit() {
  if (!window.KIT) return;
  window.KIT.refresh(document);
  document.body.classList.add('service-kit-ready');
}

function refreshActionFace(control) {
  const face = control.firstElementChild;
  // A new face takes both kit colors at once when a control changes role or world.
  face.replaceWith(face.cloneNode(true));
}

function setPrimary(control, primary) {
  if (control.classList.contains('btn') === primary) return;
  control.classList.toggle('btn', primary);
  control.classList.toggle('more', !primary);
  refreshActionFace(control);
}

function positionLabel(seconds) {
  return seconds > 0 ? formatTime(seconds) : '';
}

function availableLesson(state) {
  const unfinished = lesson => !state.records[lesson.id].complete;
  if (state.last && unfinished(state.last)) return state.last;
  if (state.last) {
    const later = lessons.slice(lessons.indexOf(state.last) + 1).find(unfinished);
    if (later) return later;
  }
  return lessons.find(unfinished) || null;
}

function describeStatus(state, lesson) {
  const status = lessonStatus(state, lesson);
  const time = positionLabel(state.records[lesson.id].position);
  return status === 'active' && time ? '보는 중 · ' + time : labels[status];
}

function updateMark(container, state, lesson) {
  attr(container, 'data-state', shapes[lessonStatus(state, lesson)]);
  const shape = $('.state', container);
  if (shape) attr(shape, 'data-state', shapes[lessonStatus(state, lesson)]);
}

function watch(update) {
  update(learningState());
  subscribe(key => {
    if (key !== captionsKey) update(learningState());
  });
}

function mountCatalog() {
  const list = $('#catalog-line');
  list.innerHTML = lessons.map(lesson => `
    <li class="catalog-stop" data-world="${lesson.id}">
      <a class="catalog-band" href="${lessonURL(lesson)}">
        <div class="catalog-copy">
          <strong class="num xl catalog-number">${lesson.number}</strong>
          <div>
            <p class="tag"><span class="sw" data-world="${lesson.id}" aria-hidden="true"></span><span>${lesson.topic}</span></p>
            <h2>${lesson.title}</h2>
            <p class="catalog-summary">${lesson.summary}</p>
            <p class="catalog-status">${mark}<span data-status></span></p>
            <span class="more catalog-action"><span>${icon('right')}<span data-action></span></span></span>
          </div>
        </div>
        <div class="stage catalog-scene" data-scene="${lesson.id}" aria-hidden="true"><canvas></canvas></div>
      </a>
    </li>`).join('');
  watch(state => {
    text($('[data-total]'), state.completed + ' / ' + lessons.length);
    const current = availableLesson(state);
    lessons.forEach((lesson, index) => {
      const item = list.children[index];
      const primary = lesson === current;
      const status = lessonStatus(state, lesson);
      const time = positionLabel(state.records[lesson.id].position);
      item.toggleAttribute('data-primary', primary);
      updateMark(item, state, lesson);
      text($('[data-status]', item), describeStatus(state, lesson));
      const action = $('.catalog-action', item);
      setPrimary(action, primary);
      text($('[data-action]', item), primary
        ? status === 'active' ? '이어서 보기' + (time ? ' · ' + time : '') : state.last ? '다음 수업' : '시작하기'
        : status === 'complete' ? '다시 보기' : '수업 보기');
    });
  });
}

function routeMarkup(list, rich) {
  list.innerHTML = lessons.map(lesson => `
    <li data-state="todo">
      <a href="${lessonURL(lesson)}">
        <span class="service-route-stop">${mark}<span class="num">${lesson.number}</span></span>
        ${rich ? `<span class="sw" data-world="${lesson.id}" aria-hidden="true"></span>` : ''}
        <span class="service-route-name">${lesson.name}</span>
        <span class="service-route-status${rich ? '' : ' sr'}" data-status></span>
      </a>
    </li>`).join('');
}

function updateRoute(list, state, current) {
  lessons.forEach((lesson, index) => {
    const item = list.children[index];
    const link = $('a', item);
    updateMark(item, state, lesson);
    if (lesson === current) attr(link, 'aria-current', 'step');
    else link.removeAttribute('aria-current');
    text($('[data-status]', item), describeStatus(state, lesson));
  });
}

function mountLearning() {
  const line = $('#learning-route');
  const records = $('#learning-records');
  const start = $('.learning-start');
  const statement = $('[data-statement]');
  const notice = $('[data-record-notice]');
  routeMarkup(line, true);
  const narrow = matchMedia('(max-width: 43rem)');
  const updateLayout = () => line.classList.toggle('v', narrow.matches);
  narrow.addEventListener('change', updateLayout);
  updateLayout();
  records.innerHTML = lessons.map(lesson => `
    <li class="learning-record">
      <div class="record-heading">${mark}<span class="num">${lesson.number}</span><h3>${lesson.title}</h3></div>
      <span class="record-status" data-status></span>
      <div class="record-controls">
        <a class="more record-link" href="${lessonURL(lesson)}">보기</a>
        <button class="more record-undo" type="button" data-undo="${lesson.id}" hidden>완료 취소</button>
      </div>
    </li>`).join('');

  records.addEventListener('click', event => {
    const button = event.target.closest('[data-undo]');
    if (!button) return;
    const lesson = findLesson(button.dataset.undo);
    setComplete(lesson, false);
    text(notice, lesson.name + ' 수업의 완료를 취소했습니다.');
    $('.record-link', button.closest('li')).focus();
  });

  watch(state => {
    const next = availableLesson(state);
    const allDone = next === null;
    const resume = next && lessonStatus(state, next) === 'active';
    const time = next ? positionLabel(state.records[next.id].position) : '';
    if (attr(document.body, 'data-world', allDone ? 'dawn' : (state.last || next).id)) refreshActionFace(start);
    updateRoute(line, state, state.last || next);
    if (allDone) text(statement, '세 역의 수업을 모두 마쳤습니다.');
    else if (!state.last && state.completed === 0) text(statement, '첫 수업에서 여정을 시작해 보세요.');
    else {
      const arrival = resume && time ? next.name + ' ' + time + '에서 멈춰 있습니다.' : '다음 역은 ' + next.name + '입니다.';
      const milestones = ['아직 완료한 수업이 없습니다.', '세 역 중 한 역을 지났습니다.', '세 역 중 두 역을 지났습니다.'];
      text(statement, milestones[state.completed] + ' ' + arrival);
    }
    attr(start, 'href', lessonURL(next || lessons[0]));
    text($('[data-start-label]', start), allDone ? '처음부터 다시 보기' : !state.last && state.completed === 0
      ? '1강부터 출발' : (resume ? '이어서 보기' : '다음 수업') + ' · ' + Number(next.number) + '강' + (time ? ' ' + time : ''));

    lessons.forEach((lesson, index) => {
      const row = records.children[index];
      const complete = state.records[lesson.id].complete;
      const time = positionLabel(state.records[lesson.id].position);
      updateMark(row, state, lesson);
      text($('[data-status]', row), complete ? '완료' : time ? '마지막 위치 ' + time : labels[lessonStatus(state, lesson)]);
      text($('.record-link', row), complete ? '다시 보기' : '보기');
      $('.record-undo', row).hidden = !complete;
    });
  });
}

function mountLesson() {
  const id = new URLSearchParams(location.search).get('id');
  const lesson = id === null ? lessons[0] : findLesson(id);
  const line = $('#lesson-route');
  routeMarkup(line, false);
  if (!lesson) {
    $('.lesson-missing').hidden = false;
    watch(state => updateRoute(line, state, null));
    return;
  }

  document.title = lesson.title + ' · 픽셀 공방';
  attr(document.body, 'data-world', lesson.id);
  $('[data-lesson-body]').hidden = false;
  text($('#lesson-title'), lesson.title);
  text($('[data-lesson-number]'), Number(lesson.number) + '강');
  text($('[data-topic]'), lesson.topic);
  text($('.lesson-summary'), lesson.summary);
  text($('.lesson-practice span'), lesson.practice);
  markVisited(lesson);

  const following = nextLesson(lesson);
  const next = $('.lesson-next');
  next.href = following ? lessonURL(following) : 'learning.html';
  text($('[data-next-label]', next), following ? '다음 역 · ' + following.number + ' ' + following.name : '내 학습 보기');

  const container = $('.lesson-player');
  const video = $('video', container);
  attr(video, 'aria-label', lesson.title + ' 영상');
  attr($('.lesson-scene'), 'data-scene', lesson.id);
  const play = $('.lesson-play');
  const restart = $('.lesson-restart');
  const retry = $('[data-video-error] button');
  const complete = $('.lesson-complete');
  const note = $('.completion-notice');
  let started = false;
  let done = false;
  let retryFocus = false;

  function updatePriority() {
    const isReady = container.dataset.playerState === 'ready';
    const inError = container.dataset.playerState === 'error';
    const showPlay = !started && isReady;
    play.hidden = !showPlay;
    play.disabled = !isReady;
    const resume = showPlay && video.currentTime > .01;
    restart.hidden = !resume;
    text($('[data-play-label]'), resume ? formatTime(video.currentTime) + '부터 이어 보기' : '영상 재생');
    setPrimary(play, !done);
    setPrimary(complete, started && !done && !inError);
    setPrimary(next, done);
    text($('[data-complete-label]'), done ? '완료 취소' : '수업 완료로 표시');
    $('.lesson-completed').hidden = !done;

    $('.lesson-preplay').hidden = started && !inError;
    video.tabIndex = started && !inError ? 0 : -1;
  }

  function start(fromBeginning) {
    if (fromBeginning) video.currentTime = 0;
    started = true;
    updatePriority();
    video.play().then(() => video.focus()).catch(() => {
      started = false;
      updatePriority();
      play.focus();
    });
  }

  container.addEventListener('service:media', () => {
    const loading = container.dataset.playerState === 'loading';
    if (loading) started = false;
    if (Number.isFinite(video.duration)) {
      const duration = $('[data-duration]');
      text(duration, formatTime(Math.round(video.duration)));
      duration.hidden = false;
    }
    updatePriority();
    if (retryFocus && !loading) {
      (play.hidden ? retry : play).focus();
      retryFocus = false;
    }
  });
  play.addEventListener('click', () => start(false));
  restart.addEventListener('click', () => start(true));
  retry.addEventListener('click', () => { retryFocus = document.activeElement === retry; });
  complete.addEventListener('click', () => {
    const wasDone = learningState().records[lesson.id].complete;
    setComplete(lesson, !wasDone);
    text(note, wasDone ? '완료를 취소했습니다.' : '이 수업을 완료했습니다.');
  });
  video.addEventListener('playing', () => { started = true; updatePriority(); });
  function update(state) {
    done = state.records[lesson.id].complete;
    updateRoute(line, state, lesson);
    updatePriority();
  }
  update(learningState());
  subscribe(key => {
    if (key !== captionsKey && !isPositionUpdate(key)) update(learningState());
  });
  mountPlayer(container, lesson);
}

if (page === 'catalog') mountCatalog();
else if (page === 'learning') mountLearning();
else if (page === 'lesson') mountLesson();
refreshKit();
if (!window.KIT) window.addEventListener('DOMContentLoaded', refreshKit, { once: true });
document.body.dataset.serviceReady = '';
