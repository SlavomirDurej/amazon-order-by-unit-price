/*
 * Adds "Price per unit: Low to high" to Amazon's search sort dropdown and,
 * when chosen, reorders the results on the page by their price per unit.
 */
(function () {
  'use strict';
  const PPU = globalThis.PPU;
  if (!PPU || window.__ppuLoaded) return;
  window.__ppuLoaded = true;

  const VALUE = 'ppu-unit-price-asc';
  const LABEL = 'Price per unit: Low to high';
  const STORE_KEY = 'ppu-active-query';
  const SELECT_ID = 's-result-sort-select';

  let active = false;
  let sorting = false;
  let resultsObserver = null;

  // ---------- result extraction ----------

  function mainSlot() {
    return document.querySelector('.s-main-slot') || document.querySelector('[data-component-type="s-search-results"] .s-result-list');
  }

  function resultCards(slot) {
    return Array.from(slot.children).filter(
      (el) => el.matches('[data-component-type="s-search-result"]') && el.getAttribute('data-asin')
    );
  }

  /** Text of a node as the user sees it: drop screen-reader duplicates and our own badge. */
  function visibleText(node) {
    const clone = node.cloneNode(true);
    clone.querySelectorAll('.a-offscreen, .ppu-badge, script, style').forEach((n) => n.remove());
    return clone.textContent.replace(/\s+/g, ' ');
  }

  function readTitle(card) {
    const h = card.querySelector('h2');
    const t = (h && (h.getAttribute('aria-label') || h.textContent)) || '';
    // Brand line and subtitle can carry pack size too ("90 Capsules - Fermented...").
    const extra = Array.from(card.querySelectorAll('[data-cy="title-recipe"], .a-size-base-plus, .a-size-medium'))
      .map((n) => n.textContent)
      .join(' ');
    return (t + ' ' + extra).replace(/\s+/g, ' ').trim();
  }

  function readPrice(card) {
    // The main price: an .a-price that is not a struck-through / secondary ("a-text-price") one.
    const candidates = card.querySelectorAll('.a-price:not(.a-text-price)');
    for (const el of candidates) {
      if (el.closest('.ppu-badge')) continue;
      const off = el.querySelector('.a-offscreen');
      const p = PPU.parsePrice(off ? off.textContent : el.textContent);
      if (p && p.value > 0) return p;
    }
    return null;
  }

  function readUnitPrice(card) {
    // Usually: <span class="a-size-base a-color-secondary">(<span class="a-price a-text-price">…£0.04…</span>/count)</span>
    for (const el of card.querySelectorAll('.a-price.a-text-price')) {
      const host = el.parentElement;
      if (!host || el.closest('.ppu-badge')) continue;
      const text = visibleText(host);
      if (!text.includes('/')) continue;
      const up = PPU.parseUnitPriceText(text);
      if (up) return up;
    }
    // Fallback: anywhere in the card's visible text.
    return PPU.parseUnitPriceText(visibleText(card));
  }

  function collect(slot) {
    return resultCards(slot).map((card, index) => {
      const price = readPrice(card);
      return {
        card,
        index,
        title: readTitle(card),
        price: price ? price.value : null,
        currency: (price && price.currency) || null,
        unitPrice: readUnitPrice(card),
      };
    });
  }

  // ---------- badges ----------

  function renderBadge(item, target) {
    let badge = item.card.querySelector('.ppu-badge');
    const r = item.resolved;
    if (!r) {
      if (badge) badge.remove();
      return;
    }
    if (!badge) {
      badge = document.createElement('div');
      badge.className = 'ppu-badge';
      const anchor =
        item.card.querySelector('[data-cy="price-recipe"]') ||
        (item.card.querySelector('.a-price') || {}).parentElement ||
        item.card.querySelector('h2');
      if (anchor && anchor.parentElement) anchor.insertAdjacentElement('afterend', badge);
      else item.card.prepend(badge);
    }
    const currency = (item.unitPrice && item.unitPrice.currency) || item.currency || '';
    const money = PPU.formatMoney(r.value, currency);
    const kind = r.otherFamily ? 'other' : r.source;
    badge.dataset.source = kind;
    badge.textContent = '';

    const up = item.unitPrice;
    const amazonUnit = up ? PPU.formatMoney(up.value, up.currency || currency) + '/' + up.label : '';
    let tip = '';
    let icon = null;
    if (kind === 'calculated') {
      icon = 'info';
      tip = 'Calculated: ' + r.note.replace(/^from /, '') + ' = ' + money + ' / ' + r.label + '.\n' +
        (up ? 'Amazon shows ' + amazonUnit + ', which is a different unit.' : 'Amazon shows no unit price for this product.');
    } else if (kind === 'converted') {
      icon = 'info';
      tip = 'Converted from Amazon\'s ' + amazonUnit + ' = ' + money + ' / ' + r.label + '.';
    } else if (kind === 'other') {
      icon = 'warning';
      tip = 'Not comparable: Amazon prices this per ' + r.label + ', and its size in ' + target.label +
        ' units isn\'t known.\nListed after the products that can be compared per ' + target.label + '.';
    } else {
      tip = 'Amazon\'s unit price.';
    }

    if (icon) badge.appendChild(makeIcon(icon));
    const strong = document.createElement('strong');
    strong.textContent = money + ' / ' + r.label;
    badge.appendChild(strong);
    badge.removeAttribute('title');
    badge.dataset.ppuTip = tip;
    badge.tabIndex = 0;
    badge.setAttribute('aria-label', money + ' per ' + r.label + '. ' + tip);
  }

  // ---------- tooltip ----------
  // One element on <body>, position: fixed, so result cards with overflow: hidden can't clip it.

  let tipEl = null;
  let tipFor = null;

  function showTip(badge) {
    const text = badge.dataset.ppuTip;
    if (!text) return;
    if (!tipEl) {
      tipEl = document.createElement('div');
      tipEl.className = 'ppu-tooltip';
      tipEl.setAttribute('role', 'tooltip');
      document.body.appendChild(tipEl);
    }
    tipFor = badge;
    tipEl.dataset.source = badge.dataset.source || '';
    tipEl.textContent = text;
    tipEl.classList.remove('ppu-below');
    tipEl.style.left = '0px';
    tipEl.style.top = '0px';
    tipEl.classList.add('ppu-visible');

    const b = badge.getBoundingClientRect();
    const t = tipEl.getBoundingClientRect();
    const margin = 8;
    let top = b.top - t.height - margin;
    if (top < margin) {
      top = b.bottom + margin;
      tipEl.classList.add('ppu-below');
    }
    // Line the tooltip up with the badge's left edge (where the icon is), kept on screen.
    let left = Math.min(Math.max(b.left, margin), window.innerWidth - t.width - margin);
    tipEl.style.left = Math.round(left) + 'px';
    tipEl.style.top = Math.round(top) + 'px';
    // Arrow points at the icon, or at the badge's left part when there is none.
    const icon = badge.querySelector('.ppu-icon');
    const ax = icon ? icon.getBoundingClientRect().left + 7 : b.left + 16;
    tipEl.style.setProperty('--ppu-arrow-x', Math.round(Math.min(Math.max(ax - left, 12), t.width - 12)) + 'px');
  }

  function hideTip() {
    tipFor = null;
    if (tipEl) tipEl.classList.remove('ppu-visible');
  }

  function badgeFrom(e) {
    return e.target && e.target.closest ? e.target.closest('.ppu-badge') : null;
  }

  document.addEventListener('mouseover', (e) => {
    const b = badgeFrom(e);
    if (b && b !== tipFor) showTip(b);
    else if (!b && tipFor) hideTip();
  }, true);
  document.addEventListener('focusin', (e) => {
    const b = badgeFrom(e);
    if (b) showTip(b);
  }, true);
  document.addEventListener('focusout', (e) => {
    if (badgeFrom(e) === tipFor) hideTip();
  }, true);
  window.addEventListener('scroll', hideTip, { passive: true, capture: true });
  window.addEventListener('resize', hideTip);
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') hideTip();
  });

  const SVG_NS = 'http://www.w3.org/2000/svg';
  function makeIcon(type) {
    const svg = document.createElementNS(SVG_NS, 'svg');
    svg.setAttribute('viewBox', '0 0 16 16');
    svg.setAttribute('width', '15');
    svg.setAttribute('height', '15');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('class', 'ppu-icon ppu-icon-' + type);
    const add = (tag, attrs) => {
      const el = document.createElementNS(SVG_NS, tag);
      for (const k in attrs) el.setAttribute(k, attrs[k]);
      svg.appendChild(el);
    };
    if (type === 'info') {
      add('circle', { cx: 8, cy: 8, r: 7, fill: 'none', stroke: 'currentColor', 'stroke-width': 1.5 });
      add('circle', { cx: 8, cy: 4.75, r: 1, fill: 'currentColor' });
      add('rect', { x: 7.25, y: 6.75, width: 1.5, height: 5, rx: 0.75, fill: 'currentColor' });
    } else {
      add('path', { d: 'M8 1.5 15 14H1z', fill: 'none', stroke: 'currentColor', 'stroke-width': 1.5, 'stroke-linejoin': 'round' });
      add('rect', { x: 7.25, y: 5.5, width: 1.5, height: 4.5, rx: 0.75, fill: 'currentColor' });
      add('circle', { cx: 8, cy: 11.9, r: 0.95, fill: 'currentColor' });
    }
    return svg;
  }

  // ---------- sorting ----------

  function sortResults() {
    const slot = mainSlot();
    if (!slot) return;
    sorting = true;
    try {
      const items = collect(slot);
      const target = PPU.chooseTargetUnit(items.map((i) => i.unitPrice));
      // No Amazon unit prices at all: fall back to counting items from titles.
      const effTarget = target || { family: 'count', label: 'count', baseQty: 1 };
      for (const item of items) {
        item.resolved = PPU.resolveProductUnitPrice(item, effTarget);
        renderBadge(item, effTarget);
      }
      const sorted = items.slice().sort((a, b) => PPU.compareResolved(a, b, effTarget.family));

      // Keep non-product widgets where they are: reuse the slots product cards occupied.
      const markers = items.map((item) => {
        const m = document.createComment('ppu');
        slot.insertBefore(m, item.card);
        return m;
      });
      sorted.forEach((item, i) => markers[i].parentNode.replaceChild(item.card, markers[i]));
      document.documentElement.dataset.ppuSorted = effTarget.label;
    } finally {
      // Let our own mutations flush before watching again.
      setTimeout(() => (sorting = false), 0);
    }
  }

  function watchResults() {
    if (resultsObserver) return;
    let timer = null;
    resultsObserver = new MutationObserver(() => {
      if (!active || sorting) return;
      clearTimeout(timer);
      timer = setTimeout(sortResults, 300);
    });
    const container = document.querySelector('#search') || document.body;
    resultsObserver.observe(container, { childList: true, subtree: true });
  }

  function activate() {
    active = true;
    try { sessionStorage.setItem(STORE_KEY, queryKey()); } catch (e) {}
    setPrompt(LABEL);
    const select = document.getElementById(SELECT_ID);
    if (select) select.value = VALUE;
    sortResults();
    watchResults();
  }

  function deactivate() {
    active = false;
    try { sessionStorage.removeItem(STORE_KEY); } catch (e) {}
  }

  function queryKey() {
    const p = new URLSearchParams(location.search);
    return [p.get('k') || '', p.get('i') || '', p.get('rh') || '', p.get('node') || ''].join('|');
  }

  // ---------- dropdown integration ----------

  function setPrompt(text) {
    const select = document.getElementById(SELECT_ID);
    const container = select && select.closest('.a-dropdown-container');
    const prompt = (container && container.querySelector('.a-dropdown-prompt')) || document.querySelector('#a-autoid-0-announce .a-dropdown-prompt');
    if (prompt) prompt.textContent = text;
  }

  function addNativeOption() {
    const select = document.getElementById(SELECT_ID);
    if (!select || select.querySelector('option[value="' + VALUE + '"]')) return !!select;
    const opt = document.createElement('option');
    opt.value = VALUE;
    opt.textContent = LABEL;
    select.appendChild(opt);
    // Amazon submits the sort form on change; stop that for our value.
    select.addEventListener(
      'change',
      (e) => {
        if (select.value === VALUE) {
          e.stopImmediatePropagation();
          activate();
        } else {
          deactivate();
        }
      },
      true
    );
    const form = select.form;
    if (form) {
      form.addEventListener(
        'submit',
        (e) => {
          if (select.value === VALUE) {
            e.preventDefault();
            e.stopImmediatePropagation();
          }
        },
        true
      );
    }
    return true;
  }

  /** Amazon renders the open dropdown as a popover list; make sure our item is in it. */
  function injectPopoverItem(list) {
    if (!list || list.querySelector('.ppu-dropdown-item')) return;
    // Amazon may have built the popover from the <select>, our option included.
    const existing = list.querySelector('a[data-value*="' + VALUE + '"]');
    if (existing) {
      (existing.closest('li') || existing).classList.add('ppu-dropdown-item');
      return;
    }
    const sample = list.querySelector('li.a-dropdown-item');
    const li = sample ? sample.cloneNode(true) : document.createElement('li');
    li.classList.add('ppu-dropdown-item');
    li.classList.add('a-dropdown-item');
    li.setAttribute('role', 'option');
    let a = li.querySelector('a');
    if (!a) {
      a = document.createElement('a');
      a.className = 'a-dropdown-link';
      li.appendChild(a);
    }
    a.classList.remove('a-active');
    if (active) a.classList.add('a-active');
    a.removeAttribute('id');
    a.setAttribute('href', '#');
    a.setAttribute('data-value', JSON.stringify({ stringVal: VALUE }));
    a.textContent = LABEL;
    list.appendChild(li);
    if (active) list.querySelectorAll('a.a-active').forEach((x) => x !== a && x.classList.remove('a-active'));
  }

  function findSortPopoverLists(root) {
    const out = new Set();
    const scope = root && root.querySelectorAll ? root : document;
    scope.querySelectorAll('a[id^="' + SELECT_ID + '_"]').forEach((a) => {
      const ul = a.closest('ul');
      if (ul) out.add(ul);
    });
    return Array.from(out);
  }

  function closePopover(fromEl) {
    // Clicking the dropdown button toggles the popover closed; Escape also works for AUI.
    const pop = fromEl && fromEl.closest('.a-popover');
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', keyCode: 27, bubbles: true }));
    if (pop) {
      pop.style.display = 'none';
      pop.setAttribute('aria-hidden', 'true');
    }
    const btn = document.querySelector('.a-button-dropdown.a-button-focus, .a-button-dropdown[aria-expanded="true"]');
    if (btn) btn.classList.remove('a-button-focus');
  }

  function onDocumentClick(e) {
    const link = e.target.closest && e.target.closest('a.a-dropdown-link, li.a-dropdown-item');
    if (!link) return;
    const li = link.closest('li') || link;
    const isOurs = li.classList.contains('ppu-dropdown-item') || (link.getAttribute('data-value') || '').includes(VALUE);
    if (isOurs) {
      e.preventDefault();
      e.stopImmediatePropagation();
      closePopover(link);
      // A popover reused later should show the right item as active.
      const ul = li.closest('ul');
      if (ul) ul.querySelectorAll('a.a-active').forEach((x) => x.classList.remove('a-active'));
      const a = li.querySelector('a');
      if (a) a.classList.add('a-active');
      activate();
    } else if (li.querySelector('a[id^="' + SELECT_ID + '_"]') || (link.id || '').startsWith(SELECT_ID + '_')) {
      // A native sort option: Amazon will navigate; forget our sort.
      deactivate();
    }
  }

  function onDocumentKey(e) {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    const li = document.activeElement && document.activeElement.closest && document.activeElement.closest('.ppu-dropdown-item');
    if (!li) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    closePopover(li);
    activate();
  }

  function watchPopovers() {
    findSortPopoverLists(document).forEach(injectPopoverItem);
    new MutationObserver((muts) => {
      for (const m of muts) {
        for (const n of m.addedNodes) {
          if (n.nodeType !== 1) continue;
          findSortPopoverLists(n.parentElement || n).forEach(injectPopoverItem);
        }
      }
      if (active && !sorting) {
        // Amazon may rewrite the button label after a popover closes.
        const prompt = document.querySelector('.a-dropdown-container .a-dropdown-prompt');
        const select = document.getElementById(SELECT_ID);
        if (prompt && select && select.closest('.a-dropdown-container').contains(prompt) && prompt.textContent !== LABEL) setPrompt(LABEL);
      }
    }).observe(document.body, { childList: true, subtree: true });
  }

  // ---------- fallback control (no sort dropdown on the page) ----------

  function addFallbackButton() {
    if (document.querySelector('.ppu-fallback')) return;
    const slot = mainSlot();
    if (!slot) return;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'ppu-fallback';
    btn.textContent = 'Sort by price per unit';
    btn.addEventListener('click', activate);
    slot.parentElement.insertBefore(btn, slot);
  }

  // ---------- boot ----------

  function init() {
    if (!mainSlot()) return false;
    document.addEventListener('click', onDocumentClick, true);
    document.addEventListener('keydown', onDocumentKey, true);
    const hasDropdown = addNativeOption();
    if (!hasDropdown) addFallbackButton();
    watchPopovers();
    let wasActive = false;
    try { wasActive = sessionStorage.getItem(STORE_KEY) === queryKey(); } catch (e) {}
    // If Amazon ever submitted the form with our value, the reloaded page carries s=<VALUE>.
    if (new URLSearchParams(location.search).get('s') === VALUE) wasActive = true;
    if (wasActive) activate();
    // Expose for debugging from the console.
    window.__ppu = { activate, sortResults, collect: () => collect(mainSlot()) };
    return true;
  }

  if (!init()) {
    // Results can arrive after document_idle on some layouts.
    const obs = new MutationObserver(() => {
      if (init()) obs.disconnect();
    });
    obs.observe(document.documentElement, { childList: true, subtree: true });
    setTimeout(() => obs.disconnect(), 15000);
  }
})();
