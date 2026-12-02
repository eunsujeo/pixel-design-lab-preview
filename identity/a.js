(() => {
  const root = document.documentElement;
  if (root.dataset.direction !== 'a') return;

  const ns = 'http://www.w3.org/2000/svg';

  function icon(name) {
    const svg = document.createElementNS(ns, 'svg');
    const symbol = document.createElementNS(ns, 'use');
    svg.classList.add('study-icon');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('focusable', 'false');
    symbol.setAttribute('href', 'identity/a-marks.svg#' + name);
    svg.append(symbol);
    return svg;
  }

  function mountCourse() {
    const hero = document.querySelector('.hero');
    const list = document.querySelector('#plates');
    if (!hero || !list) return;

    const panel = document.createElement('nav');
    panel.className = 'a-course-index';
    panel.setAttribute('aria-label', '수업 바로가기');
    const caption = document.createElement('div');
    caption.className = 'a-index-heading';
    caption.innerHTML = '<strong>수업 바로가기</strong><span></span>';
    caption.lastElementChild.textContent = list.children.length + '강';
    const entries = document.createElement('ol');
    const marks = ['tone', 'rhythm', 'reflect'];
    Array.from(list.children).forEach((item, i) => {
      const plate = item.querySelector('.plate');
      const [number, topic] = plate.querySelector('.plate-meta').children;
      const index = document.createElement('span');
      index.className = 'a-index-number';
      index.dataset.typeRole = 'body';
      index.textContent = number.textContent;
      const label = document.createElement('span');
      label.dataset.typeRole = 'body';
      label.textContent = topic.textContent;
      const link = document.createElement('a');
      link.href = plate.getAttribute('href');
      link.setAttribute('aria-label', number.textContent + ' ' + topic.textContent + ' · ' + plate.querySelector('h3').textContent);
      link.append(index, icon(marks[i] || 'inspect'), label, icon('arrow'));
      const entry = document.createElement('li');
      entry.append(link);
      entries.append(entry);

      const thumbnail = icon(marks[i] || 'inspect');
      thumbnail.classList.add('a-card-mark');
      plate.prepend(thumbnail);
      plate.querySelector('.plate-arrow')?.replaceChildren(icon('arrow'));
    });
    panel.append(caption, entries);
    hero.append(panel);
  }

  function updateMountedViews() {
    const learning = document.querySelector('.continue-panel');
    if (learning && !learning.querySelector('.a-learning-mark')) {
      const mark = document.createElement('span');
      mark.className = 'a-learning-mark';
      mark.setAttribute('aria-hidden', 'true');
      mark.append(icon('inspect'));
      learning.prepend(mark);
    }

    if (root.dataset.art === 'off') {
      const frame = document.querySelector('.video-frame');
      const video = frame?.querySelector('video');
      if (video && !frame.querySelector('.a-player-start')) {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'a-player-start';
        button.append(icon('play'), document.createTextNode('영상 재생'));
        button.addEventListener('click', () => {
          video.play().then(() => video.focus()).catch(() => video.focus());
        });
        frame.append(button);
      }
    }

    for (const status of document.querySelectorAll('.plate-status, .syllabus-status')) {
      status.toggleAttribute('data-a-done', status.textContent.trim() === '완료');
    }
    const complete = document.querySelector('.complete-button');
    if (complete) complete.toggleAttribute('data-a-done', complete.textContent.startsWith('완료됨'));
  }

  function mount() {
    if (root.dataset.studyPage === 'parts') {
      const mark = document.querySelector('.direction-proof .proof-wordmark');
      const digits = document.querySelector('.direction-proof .proof-numbers');
      if (mark) mark.dataset.typeRole = 'wordmark';
      if (digits) digits.dataset.typeRole = 'body';
      for (const number of document.querySelectorAll('.parts-main .syllabus-number, .parts-main .progress-label')) {
        number.dataset.typeRole = 'body';
      }
      document.querySelector('.parts-field')?.prepend(icon('search'));
    }
    if (root.dataset.studyPage !== 'classroom') return;
    mountCourse();
    updateMountedViews();
    document.addEventListener('study:updated', updateMountedViews);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount, { once: true });
  else mount();
})();
