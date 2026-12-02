(() => {
  if (document.documentElement.dataset.direction !== 'c') return;

  // Each mark describes one move used in the lesson: build tone, separate, reflect.
  const symbols = [
    'M1 7h6v2H1zm2-3h6v2H3zm2-3h6v2H5z',
    'M1 2h2v6H1zm4 0h2v6H5zm5 0h1v6h-1z',
    'M1 2h2v2h6V2h2v3H9v1H3V5H1zm2 5h6v1H3zm2 2h2v1H5z'
  ];
  function icon(index) {
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', '0 0 12 11');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('focusable', 'false');
    svg.setAttribute('class', 'c-glyph');
    const shape = document.createElementNS(ns, 'path');
    shape.setAttribute('d', symbols[index]);
    shape.setAttribute('fill', 'currentColor');
    svg.append(shape);
    return svg;
  }

  const hero = document.querySelector('#home');
  if (hero && !hero.querySelector('.c-keys')) {
    const studio = hero.querySelector('.studio');
    const consolePanel = document.createElement('div');
    consolePanel.className = 'c-console';
    studio.before(consolePanel);
    consolePanel.append(studio);
    const keys = document.createElement('nav');
    keys.className = 'c-keys';
    keys.setAttribute('aria-label', '기법별 수업 바로가기');
    document.querySelectorAll('#plates .plate').forEach((plate, index) => {
      const title = plate.querySelector('h3').textContent;
      const metadata = plate.querySelector('.plate-meta');
      const key = document.createElement('a');
      key.className = 'c-key';
      key.href = plate.getAttribute('href');
      key.setAttribute('aria-label', title);
      const number = document.createElement('span');
      number.className = 'c-key-number';
      number.textContent = metadata.firstElementChild.textContent;
      const topic = document.createElement('span');
      topic.className = 'c-key-topic';
      topic.textContent = metadata.children[1].textContent;
      key.append(number, icon(index), topic);
      keys.append(key);
      const plateIcon = icon(index);
      plateIcon.classList.add('c-card-glyph');
      plate.prepend(plateIcon);
    });
    consolePanel.append(keys);
    const heading = hero.querySelector('h1');
    const pixel = document.createElement('strong');
    pixel.className = 'c-title-glyph';
    pixel.textContent = '픽셀';
    heading.replaceChildren('한 칸씩 그리는', document.createElement('br'), pixel, ' 아트', heading.querySelector('span'));
  }

  const lessonIds = ['greenhouse', 'night-train', 'alley'];

  function updateCourseMarks() {
    const panel = document.querySelector('.continue-panel');
    if (panel) {
      const id = panel.querySelector('.button')?.hash.slice('#lesson/'.length);
      const index = lessonIds.indexOf(id);
      if (index !== -1 && panel.dataset.cTechnique !== id) {
        panel.dataset.cTechnique = id;
        panel.querySelector('.c-resume-glyph')?.remove();
        const mark = icon(index);
        mark.classList.add('c-resume-glyph');
        panel.querySelector('.eyebrow').after(mark);
      }
    }
    const current = document.querySelector('.syllabus [aria-current]')?.dataset.lesson;
    const index = lessonIds.indexOf(current);
    const heading = document.querySelector('.lesson-heading');
    if (heading && index !== -1 && !heading.querySelector('.c-glyph')) heading.prepend(icon(index));
  }
  updateCourseMarks();
  window.addEventListener('hashchange', updateCourseMarks);
  document.addEventListener('study:updated', updateCourseMarks);
})();
