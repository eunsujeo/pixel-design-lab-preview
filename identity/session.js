(() => {
  const root = document.documentElement;
  const direction = root.dataset.direction;
  const art = root.dataset.art;
  const params = new URLSearchParams({ d: direction, art });
  const page = root.dataset.studyPage;
  const names = {base:'Baseline', a:'Refined Pixel', b:'Editorial Pixel', c:'Expressive Pixel'};
  const paths = {'index.html':'study.html', 'typography.html':'study-type.html'};
  for (const a of document.querySelectorAll('a[href]')) {
    const original = a.getAttribute('href');
    if (paths[original]) a.href = paths[original] + '?' + params;
  }

  // Keep the player and its controls active. An empty transparent poster avoids
  // browsers substituting a decoded first frame for the hidden illustration.
  if (art === 'off' && page === 'classroom') {
    const hidePoster = () => {
      const video = document.querySelector('video');
      if (video) video.poster = 'data:image/gif;base64,R0lGODlhAQABAAD/ACwAAAAAAQABAAACADs=';
    };
    hidePoster();
    window.addEventListener('hashchange', hidePoster);
  }

  const footer = document.createElement('nav');
  footer.className = 'experiment-footer';
  footer.setAttribute('aria-label', '디자인 실험');
  const edition = document.createElement('strong');
  edition.textContent = names[direction];
  const hub = document.createElement('a');
  hub.textContent = '같은 화면 비교';
  const alternate = document.createElement('a');
  alternate.textContent = art === 'on' ? '그림 끄기' : '그림 켜기';
  const updateLinks = () => {
    const hash = location.hash.slice(1);
    const screen = page === 'classroom' ? (hash.startsWith('lesson/') ? 'lesson' : ['curriculum','learning'].includes(hash) ? hash : 'home') : page;
    const compare = new URLSearchParams({screen, left: 'base', right: direction === 'base' ? 'a' : direction, art});
    if (hash.startsWith('lesson/')) compare.set('lesson',hash.slice(7));
    hub.href = 'compare.html?' + compare;
    hub.target = '_top';
    const other = new URL(location.href);
    other.searchParams.set('art',art === 'on' ? 'off' : 'on');
    alternate.href = other;
  };
  updateLinks();
  window.addEventListener('hashchange',updateLinks);
  footer.append(edition, hub, alternate);
  document.body.append(footer);
  if (direction !== 'base') {
    for (const file of ['shared', direction]) {
      const script = document.createElement('script');
      script.src = 'identity/' + file + '.js';
      script.async = false;
      document.head.append(script);
    }
  }
})();
