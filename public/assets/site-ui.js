(() => {
  'use strict';
  const arrowPaths = {
    '↗': ['arrow-up-right', 'M7 17 17 7M8 7h9v9'],
    '↖': ['arrow-up-left', 'M17 17 7 7m0 9V7h9'],
    '↘': ['arrow-down-right', 'm7 7 10 10m0-9v9H8'],
    '↙': ['arrow-down-left', 'M17 7 7 17m9 0H7V8'],
    '→': ['arrow-right', 'M5 12h14m-6-6 6 6-6 6'],
    '←': ['arrow-left', 'M19 12H5m6 6-6-6 6-6'],
    '↓': ['chevron-down', 'm6 9 6 6 6-6'],
    '↑': ['chevron-up', 'm6 15 6-6 6 6'],
    '›': ['chevron-right', 'm9 18 6-6-6-6'],
    '»': ['chevron-right', 'm9 18 6-6-6-6'],
    '↵': ['enter', 'M19 15H8a4 4 0 0 1-4-4V8m0 0 4 0m-4 0 0 4']
  };
  const icon = glyph => {
    const [name, d] = arrowPaths[glyph];
    const span = document.createElement('span');
    span.className = `ui-icon ui-icon-${name}`;
    span.setAttribute('aria-hidden', 'true');
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 24 24'); svg.setAttribute('fill', 'none');
    svg.setAttribute('stroke', 'currentColor'); svg.setAttribute('stroke-width', '1.8');
    svg.setAttribute('stroke-linecap', 'round'); svg.setAttribute('stroke-linejoin', 'round');
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path'); path.setAttribute('d', d); svg.append(path); span.append(svg);
    return span;
  };
  function replaceArrows(root) {
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode(node) {
        if (!node.nodeValue || !/[↗↖↘↙→←↓↑›»↵]/.test(node.nodeValue)) return NodeFilter.FILTER_REJECT;
        if (node.parentElement?.closest('svg,.ui-icon,script,style,textarea,input,select,option')) return NodeFilter.FILTER_REJECT;
        return NodeFilter.FILTER_ACCEPT;
      }
    });
    const nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    for (const textNode of nodes) {
      const value = textNode.nodeValue;
      const fragment = document.createDocumentFragment();
      let from = 0;
      for (let i = 0; i < value.length; i++) {
        if (!arrowPaths[value[i]]) continue;
        if (i > from) fragment.append(document.createTextNode(value.slice(from, i)));
        fragment.append(icon(value[i])); from = i + 1;
      }
      if (from < value.length) fragment.append(document.createTextNode(value.slice(from)));
      textNode.replaceWith(fragment);
    }
  }
  let iconObserver;
  const runIcons = () => {
    replaceArrows(document.body);
    if (!iconObserver) {
      iconObserver = new MutationObserver(records => records.forEach(record => record.addedNodes.forEach(node => {
        if (node.nodeType === Node.TEXT_NODE) replaceArrows(node.parentElement || document.body);
        else if (node.nodeType === Node.ELEMENT_NODE && !node.matches('svg,.ui-icon')) replaceArrows(node);
      })));
      iconObserver.observe(document.body, { childList: true, subtree: true });
    }
  };

  let idCount = 0;
  function enhanceSelect(select) {
    if (select.dataset.ubEnhanced === 'true') return;
    select.dataset.ubEnhanced = 'true';
    const label = select.labels?.[0] || select.closest('label');
    const labelText = label ? label.childNodes[0]?.textContent?.trim() || label.textContent.trim().replace(/\s+/g, ' ') : select.getAttribute('aria-label') || 'Choose an option';
    const originalRequired = select.required;
    select.dataset.ubRequired = originalRequired ? 'true' : 'false';
    select.required = false;
    select.tabIndex = -1;
    select.setAttribute('aria-hidden', 'true');
    select.classList.add('ub-native-select');

    const wrapper = document.createElement('div'); wrapper.className = 'ub-select';
    const trigger = document.createElement('button'); trigger.type = 'button'; trigger.className = 'ub-select-trigger';
    trigger.setAttribute('role', 'combobox'); trigger.setAttribute('aria-haspopup', 'listbox'); trigger.setAttribute('aria-expanded', 'false');
    trigger.setAttribute('aria-label', labelText); trigger.setAttribute('aria-required', String(originalRequired));
    const value = document.createElement('span'); value.className = 'ub-select-value';
    const chevron = icon('↓'); chevron.classList.add('ub-select-chevron'); trigger.append(value, chevron);
    const list = document.createElement('div'); list.className = 'ub-select-options'; list.id = `ub-listbox-${++idCount}`; list.setAttribute('role', 'listbox'); list.setAttribute('aria-label', labelText); list.hidden = true;
    trigger.setAttribute('aria-controls', list.id);
    select.before(wrapper); wrapper.append(select, trigger, list);

    const options = () => [...select.options].map((option, index) => ({ option, index }));
    const syncValue = () => {
      const chosen = select.options[select.selectedIndex];
      value.textContent = chosen?.textContent?.trim() || 'Choose an option';
      trigger.disabled = select.disabled;
      trigger.classList.toggle('is-placeholder', !select.value);
      trigger.setAttribute('aria-invalid', select.getAttribute('aria-invalid') || 'false');
      list.replaceChildren();
      options().forEach(({ option, index }) => {
        const item = document.createElement('div'); item.className = 'ub-select-option'; item.id = `${list.id}-option-${index}`;
        item.setAttribute('role', 'option'); item.setAttribute('aria-selected', String(index === select.selectedIndex));
        item.setAttribute('aria-disabled', String(option.disabled)); item.tabIndex = option.disabled ? -1 : 0; item.textContent = option.textContent.trim();
        item.addEventListener('pointerdown', event => event.preventDefault());
        item.addEventListener('click', event => { event.preventDefault(); event.stopPropagation(); if (option.disabled) return; select.selectedIndex = index; select.dispatchEvent(new Event('input', { bubbles: true })); select.dispatchEvent(new Event('change', { bubbles: true })); syncValue(); close(); trigger.focus({ preventScroll: true }); });
        item.addEventListener('keydown', event => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); item.click(); } else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') { event.preventDefault(); moveFocus(event.key === 'ArrowDown' ? 1 : -1, index); } else if (event.key === 'Escape') { event.preventDefault(); close(); trigger.focus({ preventScroll: true }); } });
        list.append(item);
      });
    };
    const enabledItems = () => [...list.querySelectorAll('[role="option"]:not([aria-disabled="true"])')];
    const close = () => { list.hidden = true; trigger.setAttribute('aria-expanded', 'false'); wrapper.classList.remove('is-open'); };
    const focusItem = item => {
      if (!item) return;
      item.focus({ preventScroll: true });
      const bounds = item.getBoundingClientRect(), container = list.getBoundingClientRect();
      if (bounds.top < container.top) list.scrollTop -= container.top - bounds.top;
      else if (bounds.bottom > container.bottom) list.scrollTop += bounds.bottom - container.bottom;
    };
    const moveFocus = (delta, fromIndex = -1) => {
      const items = enabledItems(); if (!items.length) return;
      const active = Math.max(0, items.findIndex(item => item === document.activeElement));
      const target = fromIndex >= 0 ? Math.max(0, items.indexOf(list.children[fromIndex]) + delta) : (active + delta + items.length) % items.length;
      focusItem(items[Math.min(target, items.length - 1)]);
    };
    const open = () => {
      if (trigger.disabled) return;
      syncValue(); list.hidden = false; trigger.setAttribute('aria-expanded', 'true'); wrapper.classList.add('is-open');
      // Keep the menu within the viewport without moving the page. Focus must not
      // trigger browser scrolling; only the option list itself is scrollable.
      const rect = trigger.getBoundingClientRect();
      const nav = document.querySelector('.bottom-nav, .mobile-nav');
      const navRect = nav?.getBoundingClientRect();
      const visibleBottom = navRect && navRect.height && navRect.top > 0 ? Math.min(window.innerHeight, navRect.top) : window.innerHeight;
      const below = Math.max(0, visibleBottom - rect.bottom - 12);
      const above = Math.max(0, rect.top - 12);
      const showAbove = below < 150 && above > below;
      wrapper.classList.toggle('opens-above', showAbove);
      list.style.maxHeight = `${Math.max(60, Math.min(280, showAbove ? above : below))}px`;
      const selected = list.querySelector('[aria-selected="true"]:not([aria-disabled="true"])');
      focusItem(selected || enabledItems()[0]);

    };
    trigger.addEventListener('click', () => list.hidden ? open() : (close(), trigger.focus()));
    trigger.addEventListener('keydown', event => {
      if (event.key === 'ArrowDown' || event.key === 'ArrowUp') { event.preventDefault(); if (list.hidden) open(); else moveFocus(event.key === 'ArrowDown' ? 1 : -1); }
      else if (event.key === 'Escape' && !list.hidden) { event.preventDefault(); close(); }
      else if (event.key === 'Tab' && !list.hidden) close();
    });
    select.addEventListener('change', syncValue);
    select.addEventListener('input', syncValue);
    const selectObserver = new MutationObserver(syncValue);
    selectObserver.observe(select, { attributes: true, childList: true, subtree: true });
    const form = select.form;
    if (form && originalRequired) form.addEventListener('submit', event => {
      if (select.value) { trigger.removeAttribute('aria-invalid'); return; }
      event.preventDefault(); event.stopImmediatePropagation(); trigger.setAttribute('aria-invalid', 'true'); wrapper.classList.add('has-error'); trigger.focus();
      let error = wrapper.querySelector('.ub-select-error');
      if (!error) { error = document.createElement('span'); error.className = 'ub-select-error'; error.id = `${list.id}-error`; error.textContent = 'Choose an option.'; wrapper.append(error); trigger.setAttribute('aria-describedby', error.id); }
    }, true);
    syncValue();
  }

  function init() {
    runIcons();
    document.querySelectorAll('select').forEach(enhanceSelect);
    document.addEventListener('click', event => document.querySelectorAll('.ub-select.is-open').forEach(wrapper => {
      if (!wrapper.contains(event.target)) { wrapper.classList.remove('is-open'); const list = wrapper.querySelector('[role="listbox"]'); const trigger = wrapper.querySelector('[role="combobox"]'); if (list) list.hidden = true; if (trigger) trigger.setAttribute('aria-expanded', 'false'); }
    }));
    document.addEventListener('keydown', event => {
      if (event.key !== 'Escape') return;
      const wrapper = document.querySelector('.ub-select.is-open');
      if (wrapper) { wrapper.querySelector('.ub-select-trigger')?.focus({ preventScroll: true }); wrapper.classList.remove('is-open'); wrapper.querySelector('[role="listbox"]').hidden = true; wrapper.querySelector('[role="combobox"]').setAttribute('aria-expanded', 'false'); }
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, { once: true }); else init();
})();
