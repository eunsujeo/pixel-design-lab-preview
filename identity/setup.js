(() => {
  const query = new URLSearchParams(location.search);
  const root = document.documentElement;
  const direction = ['a', 'b', 'c'].includes(query.get('d')) ? query.get('d') : 'base';
  root.dataset.direction = direction;
  root.dataset.art = query.get('art') === 'off' ? 'off' : 'on';
  if (direction === 'base') return;
  for (const file of ['shared', direction]) {
    const style = document.createElement('link');
    style.rel = 'stylesheet';
    style.href = 'identity/' + file + '.css';
    document.head.append(style);
  }
})();
