export function specimen(host) {
  if (!document.querySelector('link[data-specimens]')) {
    const css = document.createElement('link');
    css.rel = 'stylesheet';
    css.href = new URL('./specimens.css', import.meta.url);
    css.dataset.specimens = '';
    document.head.append(css);
  }
  const section = document.createElement('div');
  section.className = 'pc-reference-sample';
  host.append(section);
  return section;
}
