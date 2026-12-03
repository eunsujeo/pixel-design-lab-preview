const enhanced = new WeakMap();
const interactionLocks = new WeakMap();
export const INTERACTION_STATES = Object.freeze(['default', 'hover', 'active', 'focus', 'disabled', 'loading', 'error']);
const interactionMessages = {
  default: '',
  hover: '포인터를 올렸을 때의 모양입니다.',
  active: '누르는 동안의 모양입니다.',
  focus: '키보드 초점 표시의 모양입니다. Tab으로 견본을 직접 탐색할 수 있습니다.',
  disabled: '이 상태에서는 작업할 수 없습니다.',
  loading: '작업을 처리하고 있습니다.',
  error: '작업 중 오류가 발생했습니다. 다시 시도하세요.',
};
const part = {
  tabs: '[data-pc-tabs]',
  tab: 'button[role="tab"]',
  tooltip: '.pc-tooltip',
  container: '[data-pc-container]',
  dropdown: '.pc-dropdown',
  menuButton: 'button[data-pc-menu-button]',
  menuItem: ':is(button,a)[role="menuitem"]',
};
const states = new Set(['ready', 'loading', 'empty', 'error', 'success', 'disabled']);
const tones = new Set(['neutral', 'accent', 'success', 'warning', 'danger']);

function tabsIn(list) {
  return [...list.querySelectorAll(part.tab)].filter(tab => tab.closest('[role="tablist"]') === list);
}

function panelFor(tab, group) {
  const id = tab.getAttribute('aria-controls');
  if (!id) return null;
  const panel = tab.ownerDocument.getElementById(id);
  return panel?.matches('[role="tabpanel"]') && panel.closest(part.tabs) === group ? panel : null;
}

function available(tab) {
  return !tab.disabled && tab.getAttribute('aria-disabled') !== 'true';
}

function selectTab(tab, group) {
  const panel = panelFor(tab, group);
  if (!panel || !available(tab)) return;
  const changed = tab.getAttribute('aria-selected') !== 'true';
  for (const candidate of tabsIn(tab.closest('[role="tablist"]'))) {
    const current = candidate === tab;
    const candidatePanel = panelFor(candidate, group);
    candidate.tabIndex = current ? 0 : -1;
    candidate.setAttribute('aria-selected', String(current));
    if (candidatePanel) candidatePanel.hidden = !current;
  }
  if (changed) group.dispatchEvent(new CustomEvent('pc:tabchange', { bubbles: true, detail: { tab, panel } }));
}

function navigateTabs(event, tab, group) {
  const list = tab.closest('[role="tablist"]');
  if (!list || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
  const tabs = tabsIn(list).filter(candidate => available(candidate) && panelFor(candidate, group));
  const current = tabs.indexOf(tab);
  if (current === -1) return;
  const vertical = list.getAttribute('aria-orientation') === 'vertical';
  const rtl = getComputedStyle(list).direction === 'rtl';
  const backward = vertical ? 'ArrowUp' : rtl ? 'ArrowRight' : 'ArrowLeft';
  const forward = vertical ? 'ArrowDown' : rtl ? 'ArrowLeft' : 'ArrowRight';
  const indices = {
    Home: 0,
    End: tabs.length - 1,
    [backward]: (current + tabs.length - 1) % tabs.length,
    [forward]: (current + 1) % tabs.length,
  };
  if (!Object.hasOwn(indices, event.key)) return;
  event.preventDefault();
  const next = tabs[indices[event.key]];
  selectTab(next, group);
  next.focus();
}

function dropdownParts(trigger) {
  const group = trigger.parentElement;
  if (!group?.matches(part.dropdown)) return null;
  const menu = group.querySelector(':scope > .pc-dropdown-menu[role="menu"]');
  if (!menu?.id || menu.id !== trigger.getAttribute('aria-controls')) return null;
  return { group, trigger, menu };
}

function closeDropdown(dropdown, restoreFocus = false) {
  dropdown.trigger.setAttribute('aria-expanded', 'false');
  dropdown.menu.hidden = true;
  if (restoreFocus && dropdown.trigger.isConnected) dropdown.trigger.focus();
}

function bindDropdowns(root, doc, signal) {
  let opened;
  function close(restoreFocus = false) {
    if (opened) closeDropdown(opened, restoreFocus);
    opened = null;
  }

  function items(menu) {
    return [...menu.querySelectorAll(part.menuItem)].filter(item => item.closest('[role="menu"]') === menu && available(item) && !item.hidden);
  }

  function open(trigger, last = false) {
    const dropdown = dropdownParts(trigger);
    if (!dropdown || !available(trigger)) return;
    close();
    opened = dropdown;
    trigger.setAttribute('aria-expanded', 'true');
    dropdown.menu.hidden = false;
    const options = items(dropdown.menu);
    options.at(last ? -1 : 0)?.focus();
  }

  root.addEventListener('click', event => {
    const trigger = event.target.closest?.(part.menuButton);
    if (trigger && root.contains(trigger)) {
      if (opened?.trigger === trigger && !opened.menu.hidden) close(true);
      else if (available(trigger)) open(trigger);
      return;
    }
    const item = event.target.closest?.(part.menuItem);
    if (!opened || opened.menu.hidden || !item || item.closest('[role="menu"]') !== opened.menu) return;
    if (!available(item)) {
      event.preventDefault();
      return;
    }
    const { group } = opened;
    close(true);
    if (item.hasAttribute('data-pc-action')) {
      group.dispatchEvent(new CustomEvent('pc:menuaction', { bubbles: true, detail: { item, action: item.dataset.pcAction } }));
    }
  }, { signal });

  root.addEventListener('keydown', event => {
    if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
    const { key, target } = event;
    if (target.matches?.(part.menuButton) && (key === 'ArrowUp' || key === 'ArrowDown') && dropdownParts(target)) {
      event.preventDefault();
      open(target, key === 'ArrowUp');
      return;
    }
    if (!opened || opened.menu.hidden || !opened.group.contains(target)) return;
    if (key === 'Escape') {
      event.preventDefault();
      close(true);
      return;
    }
    if (key === 'Tab') {
      close(true);
      return;
    }
    const options = items(opened.menu);
    const index = options.indexOf(target);
    if (index === -1 || !options.length) return;
    const move = { ArrowUp: (index + options.length - 1) % options.length, ArrowDown: (index + 1) % options.length, Home: 0, End: options.length - 1 };
    if (!Object.hasOwn(move, key)) return;
    event.preventDefault();
    options[move[key]].focus();
  }, { signal });

  doc.addEventListener('pointerdown', event => {
    if (opened && !opened.group.contains(event.target)) close();
  }, { signal });
  root.addEventListener('focusout', () => {
    queueMicrotask(() => {
      if (opened && !opened.group.contains(doc.activeElement)) close();
    });
  }, { signal });

  return close;
}

export function setCurrent(nav, link, kind = 'page') {
  const selector = 'nav:is(.pc-nav,.pc-sidebar)';
  if (!nav.matches(selector) || !link.matches('a[href]') || link.closest(selector) !== nav || !['page', 'location'].includes(kind)) return false;
  for (const item of nav.querySelectorAll('a[aria-current]')) {
    if (item !== link && item.closest(selector) === nav) item.removeAttribute('aria-current');
  }
  link.setAttribute('aria-current', kind);
  return true;
}

export function enhance(root = document) {
  if (enhanced.has(root)) return enhanced.get(root);
  const controller = new AbortController();
  const { signal } = controller;
  const doc = root.ownerDocument || root;
  const closeMenu = bindDropdowns(root, doc, signal);
  const dialogs = new Map();
  const trackedDialogs = new WeakSet();
  const closest = (target, selector) => {
    const node = target.closest?.(selector);
    return root.contains(node) ? node : null;
  };

  root.addEventListener('click', event => {
    const opener = closest(event.target, '[data-pc-open]');
    if (opener && !opener.matches(':disabled,[aria-disabled="true"]')) {
      const dialog = opener.ownerDocument.getElementById(opener.dataset.pcOpen);
      if (dialog?.matches('dialog.pc-dialog') && root.contains(dialog)) {
        event.preventDefault();
        if (!dialog.open) {
          dialog.showModal();
          dialogs.set(dialog, opener);
          if (!trackedDialogs.has(dialog)) {
            trackedDialogs.add(dialog);
            dialog.addEventListener('close', () => {
              if (dialog.open) return;
              const trigger = dialogs.get(dialog);
              dialogs.delete(dialog);
              const active = doc.activeElement;
              if (trigger?.isConnected && (!active || active === doc.body || dialog.contains(active))) trigger.focus();
            }, { signal });
          }
        }
      }
      return;
    }
    const tab = closest(event.target, part.tab);
    const group = tab && closest(tab, part.tabs);
    if (group && tab.closest('[role="tablist"]')) selectTab(tab, group);
  }, { signal });

  root.addEventListener('change', event => {
    const select = closest(event.target, 'select[data-pc-interaction-select]');
    const group = select && closest(select, '[data-pc-interaction]');
    if (group && INTERACTION_STATES.includes(select.value)) {
      setInteractionState(group, select.value, select.selectedOptions[0]?.dataset.message);
    }
  }, { signal });

  root.addEventListener('keydown', event => {
    if (event.defaultPrevented) return;
    const tab = closest(event.target, part.tab);
    const group = tab && closest(tab, part.tabs);
    if (group) navigateTabs(event, tab, group);
  }, { signal });

  doc.addEventListener('keydown', event => {
    if (event.key !== 'Escape' || event.defaultPrevented) return;
    const tooltips = [...root.querySelectorAll('.pc-tooltip:is(:hover, :focus-within):not([data-pc-tip-dismissed])')];
    if (!tooltips.length) return;
    for (const tooltip of tooltips) tooltip.setAttribute('data-pc-tip-dismissed', '');
    event.preventDefault();
  }, { signal });

  function resetTooltip(event) {
    const tooltip = closest(event.target, part.tooltip);
    if (!tooltip?.hasAttribute('data-pc-tip-dismissed') || tooltip.contains(event.relatedTarget)) return;
    queueMicrotask(() => {
      if (!tooltip.matches(':hover, :focus-within')) tooltip.removeAttribute('data-pc-tip-dismissed');
    });
  }
  root.addEventListener('pointerout', resetTooltip, { signal });
  root.addEventListener('focusout', resetTooltip, { signal });

  const cleanup = () => {
    if (signal.aborted) return;
    controller.abort();
    closeMenu();
    for (const dialog of dialogs.keys()) dialog.close();
    dialogs.clear();
    enhanced.delete(root);
  };
  enhanced.set(root, cleanup);
  return cleanup;
}

export function showToast(region, message, { tone = 'neutral', duration = 0 } = {}) {
  const doc = region.ownerDocument;
  const opener = doc.activeElement;
  const toast = doc.createElement('div');
  toast.className = 'pc-toast';
  toast.dataset.tone = tones.has(tone) ? tone : 'neutral';
  const text = doc.createElement('span');
  text.setAttribute('role', tone === 'danger' ? 'alert' : 'status');
  const dismiss = doc.createElement('button');
  dismiss.className = 'pc-icon-button';
  dismiss.type = 'button';
  dismiss.setAttribute('aria-label', '알림 닫기');
  dismiss.textContent = '×';
  toast.append(text, dismiss);
  region.append(toast);
  const announce = requestAnimationFrame(() => { text.textContent = message; });
  const timeout = duration > 0 ? setTimeout(remove, duration) : null;
  function remove() {
    clearTimeout(timeout);
    cancelAnimationFrame(announce);
    toast.remove();
  }
  dismiss.addEventListener('click', () => {
    const restoreFocus = doc.activeElement === dismiss;
    remove();
    if (restoreFocus) {
      if (opener?.isConnected && opener !== doc.body) opener.focus();
      else {
        if (!region.hasAttribute('tabindex')) region.tabIndex = -1;
        region.focus();
      }
    }
  });
  return remove;
}

export function setStatus(container, state, message) {
  if (!states.has(state)) throw new RangeError('Unknown component state: ' + state);
  container.setAttribute('data-pc-container', '');
  container.dataset.state = state;
  const ownParts = selector => [...container.querySelectorAll(selector)].filter(node => node.closest(part.container) === container);
  const busy = ownParts('[data-pc-content]')[0] || container;
  busy.setAttribute('aria-busy', String(state === 'loading'));
  for (const panel of ownParts('[data-pc-when]')) {
    panel.hidden = !panel.dataset.pcWhen.split(/\s+/).includes(state);
  }
  if (message !== undefined) {
    for (const status of ownParts('[data-pc-status]')) {
      if (status.textContent !== message) status.textContent = message;
    }
  }
}

export function setInteractionState(group, state, message = interactionMessages[state]) {
  if (!INTERACTION_STATES.includes(state)) throw new RangeError('Unknown interaction state: ' + state);
  const content = group.querySelector(':scope > [data-pc-interaction-content]');
  const notice = group.querySelector(':scope > [data-pc-interaction-message]');
  const select = group.querySelector(':scope > [data-pc-interaction-select], :scope > [data-pc-interaction-tools] > [data-pc-interaction-select]');
  if (!content) throw new TypeError('Missing data-pc-interaction-content');
  const blocked = state === 'disabled' || state === 'loading';
  const original = interactionLocks.get(content);
  if (blocked) {
    if (!original) interactionLocks.set(content, { inert: content.inert, busy: content.getAttribute('aria-busy') });
    for (const dialog of content.querySelectorAll('dialog[open]')) dialog.close();
    for (const trigger of content.querySelectorAll(part.menuButton + '[aria-expanded="true"]')) {
      const dropdown = dropdownParts(trigger);
      if (dropdown) closeDropdown(dropdown);
    }
    content.inert = true;
    if (state === 'loading') content.setAttribute('aria-busy', 'true');
    else if (original?.busy != null) content.setAttribute('aria-busy', original.busy);
    else if (original) content.removeAttribute('aria-busy');
  } else if (original) {
    content.inert = original.inert;
    if (original.busy === null) content.removeAttribute('aria-busy');
    else content.setAttribute('aria-busy', original.busy);
    interactionLocks.delete(content);
  }
  group.dataset.interactionState = state;
  if (select && select.value !== state && [...select.options].some(option => option.value === state)) select.value = state;
  if (notice && notice.textContent !== message) notice.textContent = message;
}
