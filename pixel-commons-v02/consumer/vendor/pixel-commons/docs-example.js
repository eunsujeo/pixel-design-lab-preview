// Document-site copy controls. This module has no dependency on the site's router.
export function example(host, title, source) {
  if (!document.querySelector('link[data-pc-code]')) {
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = new URL('./docs-example.css', import.meta.url);
    link.dataset.pcCode = '';
    document.head.append(link);
  }
  const panel = document.createElement('details');
  panel.className = 'pc-code-example';
  const summary = document.createElement('summary');
  summary.textContent = title || '사용 예제';
  const copy = document.createElement('button');
  copy.className = 'pc-button';
  copy.type = 'button';
  copy.textContent = '코드 복사';
  const pre = document.createElement('pre');
  const code = document.createElement('code');
  code.textContent = source;
  pre.append(code);
  const notice = document.createElement('span');
  notice.setAttribute('role','status');
  let copying = false;
  copy.addEventListener('click', async () => {
    if (copying) return;
    copying = true;
    try {
      await navigator.clipboard.writeText(source);
      notice.textContent = '복사했습니다.';
    } catch {
      const range = document.createRange();
      range.selectNodeContents(code);
      const selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      notice.textContent = document.execCommand('copy') ? '복사했습니다.' : '코드를 선택했습니다. 복사 단축키를 사용하세요.';
    } finally {
      copying = false;
    }
  });
  panel.append(summary,pre,copy,notice);
  host.append(panel);
  return panel;
}
