// Fictional products. u = the unit price the shop itself shows, or null when it shows none.
(() => {
  const A = window.ART;
  // The art numbers its gradients b1, g2...; prefix them so they can't clash with element ids here.
  for (const k of ['pouch', 'bottle', 'carton']) { const f = A[k]; A[k] = (p) => f(p).replace(/\b([bpgcl]\d+)(?=["')])/g, 'art-$1'); }
  const P = {
    bright: { t: 'Brightday Vitamin D3 + K2 4000 IU, 400 Tablets', p: '9.95', u: ['0.02', 'count'], s: 4.7, n: '2.9K', art: () => A.pouch({ c: '#e8741e', a: '#ffd76a', ink: '#6b2c00', brand: 'Brightday', name: ['Vitamin', 'D3 + K2'], qty: '400', unit: 'TABLETS' }) },
    halden: { t: 'Halden Vitamin K2 MK-7 200mcg, 365 Tablets', p: '9.99', u: ['2.74', '100 count'], s: 4.6, n: '3.3K', art: () => A.bottle({ c: '#173a6b', a: '#173a6b', ink: '#fff', brand: 'Halden', name: ['Vitamin', 'K2 MK-7'], qty: '365', unit: 'TABLETS', lid: '#dfe5ec' }) },
    fenmoor: { t: 'Fenmoor Vitamin K2 MK-7 200mcg, 365 Vegan Tablets', p: '12.95', u: ['0.04', 'count'], s: 4.8, n: '1.2K', art: () => A.bottle({ c: '#6a3512', a: '#f0b429', ink: '#3d1d06', brand: 'Fenmoor', name: ['Vitamin', 'K2'], qty: '365', unit: 'TABLETS', lid: '#2b2b2b', label: '#fbf3e2' }) },
    softgel: { t: 'Halden Vitamin D3 + K2 Daily, 180 Softgels', p: '10.80', u: ['0.06', 'count'], s: 4.5, n: '1.9K', art: () => A.pouch({ c: '#1b6f8a', a: '#cdeef2', ink: '#0d4152', brand: 'Halden', name: ['D3 + K2', 'Daily'], qty: '180', unit: 'SOFTGELS' }) },
    tallis: { t: 'Tallis Vitamin K2 MK-7 100mcg, 120 Capsules', p: '8.99', u: ['0.07', 'count'], s: 4.5, n: '860', art: () => A.bottle({ c: '#4b2e83', a: '#d8c7ff', ink: '#35196b', brand: 'Tallis', name: ['Vitamin', 'K2 100'], qty: '120', unit: 'CAPSULES', lid: '#f1eef8' }) },
    small: { t: 'Fenmoor Vitamin K2 100mcg, 60 Tablets', p: '6.49', u: ['0.11', 'count'], s: 4.3, n: '410', art: () => A.bottle({ c: '#8c2f2f', a: '#f3c9b8', ink: '#5c1a1a', brand: 'Fenmoor', name: ['Vitamin', 'K2 100'], qty: '60', unit: 'TABLETS', lid: '#f6efe9' }) },
    tallis2: { t: 'Tallis Vitamin K2 MK-7 100mcg, 240 Capsules', p: '15.49', u: ['0.06', 'count'], s: 4.6, n: '730', art: () => A.bottle({ c: '#4b2e83', a: '#d8c7ff', ink: '#35196b', brand: 'Tallis', name: ['Vitamin', 'K2 100'], qty: '240', unit: 'CAPSULES', lid: '#f1eef8' }) },
    bright2: { t: 'Brightday Vitamin K2 Drops, 30 ml', p: '16.99', u: null, s: 4.4, n: '350', art: () => A.bottle({ c: '#d5651a', a: '#ffd76a', ink: '#6b2c00', brand: 'Brightday', name: ['Vitamin', 'K2 Drops'], qty: '30 ml', unit: 'DROPS', lid: '#2b2b2b' }) },
    orrin: { t: 'Orrin Vitamin K2 600mcg, 90 Capsules', p: '14.28', u: null, s: 4.7, n: '512', art: () => A.bottle({ c: '#f4f5f3', a: '#2f7d4f', ink: '#fff', text: '#1d5a37', brand: 'Orrin', name: ['Vitamin', 'K2 600'], qty: '90', unit: 'CAPSULES', lid: '#2f7d4f' }) },
    kestrel: { t: 'Kestrel D3 + K2 Berry, 60 Gummies', p: '11.99', u: null, s: 4.4, n: '1K', art: () => A.pouch({ c: '#a3265f', a: '#ffc4dc', ink: '#6d0f3b', brand: 'Kestrel', name: ['D3 + K2', 'Gummies'], qty: '60', unit: 'GUMMIES' }) },
    pods: { t: 'Kestrel Espresso Pods, Intensity 9, 40 Capsules', p: '11.60', u: ['0.29', 'count'], s: 4.5, n: '4.4K', art: () => A.carton({ c: '#3b2a6b', a: '#c9b8ff', ink: '#2a1a57', brand: 'Kestrel', name: ['Espresso', 'Pods'], qty: '40', unit: 'CAPSULES' }) },
    ground: { t: 'Fenmoor Medium Roast Ground Coffee, 227g', p: '4.50', u: ['1.98', '100 g'], s: 4.4, n: '980', art: () => A.pouch({ c: '#b5482a', a: '#f7dcc0', ink: '#6b2410', valve: 1, brand: 'Fenmoor', name: ['Medium', 'Roast'], qty: '227 g', unit: 'GROUND' }) },
    beans: { t: 'Halden Colombian Coffee Beans, 500g', p: '8.25', u: null, s: 4.6, n: '1.7K', art: () => A.pouch({ c: '#1f5b63', a: '#bfe6dd', ink: '#0d3a40', valve: 1, brand: 'Halden', name: ['Colombia', 'Beans'], qty: '500 g', unit: 'WHOLE BEAN' }) },
    kilo: { t: 'Orrin House Espresso Coffee Beans, 1kg', p: '13.99', u: ['13.99', 'kg'], s: 4.7, n: '8.1K', art: () => A.pouch({ c: '#26211e', a: '#e9c46a', ink: '#3a2a08', valve: 1, brand: 'Orrin', name: ['House', 'Espresso'], qty: '1 kg', unit: 'WHOLE BEAN' }) },
  };
  let sid = 0;
  P.stars = (v) => {
    const star = 'M7 .8l1.900 4 4.400.5-3.200 3 .9 4.300L7 10.500l-4 2.100.9-4.300-3.200-3 4.400-.5z', id = 'st' + sid++;
    const five = [0, 1, 2, 3, 4].map((i) => `<path transform="translate(${i * 14.5})" d="${star}"/>`).join('');
    return `<svg width="94" height="18" viewBox="0 0 73 14"><clipPath id="${id}"><rect width="${v / 5 * 72.5}" height="14"/></clipPath><g fill="#e3e5e5">${five}</g><g fill="#de7921" clip-path="url(#${id})">${five}</g></svg>`;
  };

  // Run the real extension over a list; returns its order plus each product's badge and tooltip.
  P.run = (ids) => {
    document.querySelector('#boot')?.remove();
    const host = document.createElement('div');
    host.style.cssText = 'position:absolute;left:-9999px;width:900px';
    host.innerHTML = '<div class="s-main-slot">' + ids.map((id) => {
      const q = P[id];
      return `<div data-asin="${id}" data-component-type="s-search-result"><div data-cy="title-recipe"><h2>${q.t}</h2></div><div data-cy="price-recipe"><span class="a-price" data-a-size="xl"><span class="a-offscreen">£${q.p}</span></span>${q.u ? ` <span class="a-size-base a-color-secondary">(<span class="a-price a-text-price"><span class="a-offscreen">£${q.u[0]}</span><span aria-hidden="true">£${q.u[0]}</span></span>/${q.u[1]})</span>` : ''}</div></div>`;
    }).join('') + '</div>';
    document.body.appendChild(host);
    window.__ppu.activate();
    const out = { order: [], badge: {}, tip: {}, kind: {} };
    host.querySelectorAll('[data-asin]').forEach((c) => {
      const b = c.querySelector('.ppu-badge'), id = c.dataset.asin;
      out.order.push(id); out.badge[id] = b.outerHTML; out.tip[id] = b.dataset.ppuTip; out.kind[id] = b.dataset.source;
    });
    host.remove();
    return out;
  };
  window.PRODUCTS = P;
})();
