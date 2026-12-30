(() => {
  const P = window.PRODUCTS, A = window.ART, TM = window.TIMING;
  const VIT = ['orrin', 'fenmoor', 'small', 'bright', 'kestrel', 'tallis', 'halden', 'softgel']; // "Featured" order
  const COF = ['pods', 'ground', 'beans', 'kilo'];
  const vit = P.run(VIT), cof = P.run(COF); // the real extension's results
  window.RESULTS = { vit, cof };

  gsap.config({ force3D: false }); // keep text crisp while zooming
  gsap.defaults({ ease: 'power3.out', duration: .6 });
  const tl = gsap.timeline({ paused: true });
  const SFX = window.SFX = [];
  const sfx = (name, t, gain = 0) => SFX.push({ name, t: +t.toFixed(3), gain });
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const seg = (n) => TM.segs[n][0];
  // Start time of the nth time a word is said inside a voice segment.
  const W = (s, word, n = 1) => {
    const hit = TM.words.filter((w) => w[3] === s && w[0].replace(/[^\w£'.]/g, '').replace(/\.$/, '').toLowerCase() === word.toLowerCase())[n - 1];
    if (!hit) throw new Error(`no "${word}" in ${s}`);
    return hit[1];
  };
  const stage = $('#stage');
  const add = (html, parent = stage) => { const d = document.createElement('div'); d.innerHTML = html.trim(); const e = d.firstChild; parent.appendChild(e); return e; };
  const scene = (id, html, wipe) => add(`<div class="sc${wipe ? ' wipe' : ''}" id="${id}">${html}</div>`);
  const words = (s) => s.split(' ').map((w) => `<span class="w">${w}</span>`).join(' ');
  const line = (s, id = '') => `<span class="line" id="${id}">${words(s)}</span>`;
  const rise = (el, t, o = {}) => tl.fromTo($$('.w', typeof el === 'string' ? $(el) : el), { yPercent: 118 }, { yPercent: 0, duration: .7, stagger: .06, ease: 'power4.out', ...o }, t);
  const drop = (el, t) => tl.to($$('.w', typeof el === 'string' ? $(el) : el), { yPercent: -118, duration: .4, stagger: .025, ease: 'power3.in' }, t);
  const tag = (id, x, y, w, h, fill, hole, text, size) => `<div class="tag" id="${id}" style="left:${x}px;top:${y}px;width:${w}px;height:${h}px">${A.tag(w, h, fill, hole)}<b style="left:${h * .8}px;font-size:${size || h * .58}px${fill === '#0a6b49' ? ';color:#fff' : ''}">${text}</b></div>`;
  const pop = (el, t, o = {}) => tl.fromTo(el, { scale: 0, autoAlpha: 0 }, { scale: 1, autoAlpha: 1, duration: .5, ease: 'back.out(1.7)', ...o }, t);
  const show = (id, t) => tl.set('#' + id, { autoAlpha: 1 }, t), hide = (id, t) => tl.set('#' + id, { autoAlpha: 0 }, t);
  // Next scene slides in with a price-tag point, led by a thin band of accent colour.
  function wipe(from, to, t, band) {
    const b = add(`<div class="sc wipe" style="background:${band}"></div>`); stage.insertBefore(b, $('#' + to));
    tl.set(b, { autoAlpha: 1 }, t).set('#' + to, { autoAlpha: 1 }, t)
      .fromTo(b, { '--x': '1920px' }, { '--x': '-280px', duration: .85, ease: 'power3.inOut' }, t)
      .fromTo('#' + to, { '--x': '1920px' }, { '--x': '-280px', duration: .85, ease: 'power3.inOut' }, t + .09)
      .set(b, { autoAlpha: 0 }, t + 1).set('#' + from, { autoAlpha: 0 }, t + 1);
    sfx('whoosh', t + .02, -3);
  }
  const card = (id, x, y, w, img, extra = '') => {
    const q = P[id], [a, b] = q.p.split('.');
    const title = q.t.replace(/(90 Capsules)$/, '<span class="mark"><s></s><span>$1</span></span>');
    return `<div class="card" data-id="${id}" style="left:${x}px;top:${y}px;width:${w}px"><div class="img" style="height:${img}px">${q.art()}</div><h2>${title}</h2><div class="stars">${q.s} ${P.stars(q.s)} <span>(${q.n})</span></div>
      <div class="price"><b><sup>£</sup>${a}<sup>${b}</sup></b>${q.u ? `<span class="unit">(£${q.u[0]}/${q.u[1]})</span>` : extra}</div><div class="badgebox"></div><div class="ship">FREE delivery <b>Tomorrow</b></div></div>`;
  };
  const CURSOR = '<svg class="cursor" viewBox="0 0 15 19"><path d="M1 1v14l3.600-3.300 2.300 5.600 2.700-1.100-2.300-5.500H12z" fill="#111" stroke="#fff" stroke-width="1.100" stroke-linejoin="round"/></svg>';
  const click = (cur, rip, x, y, t) => {
    tl.to(cur, { scale: .82, duration: .08, transformOrigin: '0 0', ease: 'power2.out' }, t - .07).to(cur, { scale: 1, duration: .2 }, t + .03);
    tl.set(rip, { left: x, top: y }, t - .01).fromTo(rip, { scale: .2, opacity: .9 }, { scale: 1.1, opacity: 0, duration: .5, ease: 'power2.out', immediateRender: false }, t);
    sfx('click', t - .02, 0);
  };
  const MENU = ['Featured', 'Price: Low to high', 'Price: High to low', 'Avg. Customer review', 'Newest arrivals', 'Best Sellers'];
  const LABEL = 'Price per unit: Low to high';

  /* ---------- A: which one is the better buy? ---------- */
  const DX = 24.5;
  const grid = (n, cols) => Array.from({ length: n }, (_, i) => `<i class="dot" style="left:${(i % cols) * DX}px;bottom:${Math.floor(i / cols) * DX}px"></i>`).join('');
  const vitC = { a: () => A.bottle({ c: '#f4f5f3', a: '#2f7d4f', ink: '#fff', text: '#1d5a37', brand: 'Orrin', name: ['Vitamin', 'C 1000'], qty: '20', unit: 'TABLETS', lid: '#2f7d4f' }), b: () => A.pouch({ c: '#e8741e', a: '#ffd76a', ink: '#6b2c00', brand: 'Brightday', name: ['Vitamin', 'C 1000'], qty: '365', unit: 'TABLETS' }) };
  scene('A', `<div class="abs floor"></div><h1><span class="line abs" id="a1" style="left:0;right:0">${words('Which one’s the better buy?')}</span><span class="line abs" id="a2" style="left:0;right:0">${words('Look again.')}</span></h1>
    <div class="abs" id="pa" style="left:420px;top:470px;height:360px;width:277px">${vitC.a()}</div>
    <div class="abs" id="pb" style="left:1186px;top:304px;height:532px;width:409px">${vitC.b()}</div>
    ${tag('ta', 393, 868, 330, 116, '#fff', '#f7cb2c', '£4.99')}${tag('tb', 1200, 868, 370, 116, '#fff', '#f7cb2c', '£12.95')}
    ${tag('ta2', 130, 868, 440, 116, '#fff', '#f7cb2c', '25p<i>a tablet</i>', 74)}${tag('tb2', 850, 868, 410, 116, '#0a6b49', '#f7cb2c', '4p<i>a tablet</i>', 74)}
    <div class="dots" id="da" style="left:440px;bottom:290px;width:123px;height:98px">${grid(20, 5)}</div><div class="count" id="ca" style="left:436px;top:560px">20<span>tablets</span></div>
    <div class="dots" id="db" style="left:1228px;bottom:290px;width:612px;height:368px">${grid(365, 25)}</div><div class="count" id="cb" style="left:1224px;top:300px"><b id="cbn" style="font-weight:inherit">0</b><span>tablets</span></div>`);
  show('A', 0);
  const w1 = $$('#a1 .w');
  ['which', "one's", 'the', 'better', 'buy'].forEach((w, i) => tl.fromTo(w1[i], { yPercent: 118 }, { yPercent: 0, duration: .6, ease: 'power4.out' }, W('hook', w) - .12));
  tl.fromTo('#pa', { y: 420, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: .75, ease: 'back.out(1.15)' }, .15); sfx('thud', .5, -4);
  tl.fromTo('#pb', { y: 560, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: .8, ease: 'back.out(1.1)' }, .35); sfx('thud', .78, -2);
  const t499 = W('hook', '£4.99'), t1295 = W('hook', '£12.95'), easy = W('hook', 'Easy');
  pop('#ta', t499 - .08, { transformOrigin: '0 50%' }); sfx('pop', t499 - .06);
  pop('#tb', t1295 - .08, { transformOrigin: '0 50%' }); sfx('pop', t1295 - .06);
  tl.to('#pa', { y: -46, duration: .22, ease: 'power2.out' }, easy).to('#pa', { y: 0, duration: .32, ease: 'bounce.out' }, easy + .22); sfx('thud', easy + .36, -8);
  tl.to(['#pb', '#tb'], { opacity: .38, duration: .35 }, easy);
  const look = W('look', 'Look');
  drop('#a1', look - .56); rise('#a2', look - .02);
  tl.to(['#pb', '#tb'], { opacity: 1, duration: .3 }, look);
  tl.to('#pa', { x: -290, duration: .8, ease: 'power3.inOut' }, look + .35).to('#ta', { x: -263, duration: .8, ease: 'power3.inOut' }, look + .35);
  tl.to('#pb', { x: -390, duration: .8, ease: 'power3.inOut' }, look + .4).to('#tb', { x: -350, duration: .8, ease: 'power3.inOut' }, look + .4); sfx('whoosh', look + .42, -9);
  const t20 = W('look', '20'), t365 = W('look', '365');
  tl.fromTo('#da .dot', { scale: 0 }, { scale: 1, duration: .3, stagger: .018, ease: 'back.out(2)' }, t20 - .1);
  tl.fromTo('#ca', { y: 30, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: .45 }, t20 - .05); sfx('pop', t20 - .06, -2);
  tl.fromTo('#db .dot', { scale: 0 }, { scale: 1, duration: .3, stagger: .0032, ease: 'back.out(2)' }, t365 - .15);
  tl.fromTo('#cb', { y: 30, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: .45 }, t365 - .15);
  tl.fromTo('#cbn', { textContent: 0 }, { textContent: 365, snap: { textContent: 1 }, duration: 1.15, ease: 'power1.out' }, t365 - .15); sfx('shuffle', t365 - .15, 0);
  const t25 = W('look', '25p'), t4 = W('look', '4p');
  const flip = (a, b, t) => tl.to(a, { rotationX: 90, duration: .2, ease: 'power2.in' }, t - .2).set(a, { autoAlpha: 0 }, t).set(b, { autoAlpha: 1 }, t).fromTo(b, { rotationX: -90 }, { rotationX: 0, duration: .5, ease: 'back.out(1.8)' }, t);
  flip('#ta', '#ta2', t25); sfx('pop', t25);
  flip('#tb', '#tb2', t4 - .04); sfx('chime', t4 - .06, -7);
  tl.to('#pb', { y: -54, duration: .24, ease: 'power2.out' }, t4).to('#pb', { y: 0, duration: .36, ease: 'bounce.out' }, t4 + .24);
  tl.to(['#pa', '#da', '#ca', '#ta2'], { opacity: .42, duration: .4 }, t4);

  /* ---------- B: Amazon's own sorting ---------- */
  const bIds = ['small', 'tallis', 'bright', 'halden', 'kestrel', 'fenmoor', 'orrin', 'tallis2', 'bright2'];
  scene('B', `<div class="copy"><h1>${line('You can', 'b1')}${line('sort by price.', 'b2')}</h1><h1 style="color:#0a6b49;margin-top:44px">${line('Not by price', 'b3')}${line('per unit.', 'b4')}</h1></div>
    <div class="copy" style="top:384px"><h1>${line('Some show', 'b5')}${line('no unit price', 'b6')}${line('at all.', 'b7')}</h1></div>
    <div class="win" id="bw" style="left:940px;top:100px;width:1180px;height:1120px;overflow:hidden">
      <div id="bs" class="abs" style="left:0;top:0;width:100%">${bIds.map((id, i) => card(id, 36 + (i % 3) * 376, 100 + Math.floor(i / 3) * 440, 352, 200, '<span class="none">no unit price</span>')).join('')}</div>
      <div class="info" style="top:0;border-radius:20px 0 0 0"><div>1-48 of 312 results for <em>"vitamin k2"</em></div></div></div>
    <div class="sortbtn abs" id="bb" style="left:1448px;top:113px;width:380px">Sort by: Price: Low to high</div>
    <div class="menu" id="bm" style="left:1384px;top:174px;width:444px">${MENU.map((m) => `<div><s></s><span>${m}</span></div>`).join('')}<div class="ghost" id="bg"><span>Price per unit?</span></div></div>`, 1);
  const tb = seg('problem') - .5; wipe('A', 'B', tb, '#0a6b49');
  const sortB = W('problem', 'sort') - .1, notB = W('problem', 'not') - .1, someB = W('problem', 'some') - .12;
  rise('#b1', W('problem', 'you') - .1); rise('#b2', sortB);
  tl.fromTo('#bm', { scale: .7, autoAlpha: 0 }, { scale: 1, autoAlpha: 1, duration: .4, ease: 'back.out(1.3)' }, sortB - .1); sfx('pop', sortB - .1, -5);
  tl.to($$('#bm s')[1], { opacity: 1, duration: .25 }, W('problem', 'price') - .05);
  rise('#b3', notB); rise('#b4', notB + .28);
  tl.fromTo('#bg', { height: 0, marginTop: 0, marginBottom: 0, opacity: 0 }, { height: 56, marginTop: 6, marginBottom: 8, opacity: 1, duration: .4 }, notB + .1);
  tl.fromTo('#bg', { x: 0 }, { x: 12, duration: .07, repeat: 5, yoyo: true, ease: 'sine.inOut' }, notB + .6).to('#bg', { x: 0, duration: .07 }, notB + 1.03);
  ['#b1', '#b2', '#b3', '#b4'].forEach((e) => drop(e, someB - .35));
  tl.to(['#bm'], { scale: .8, autoAlpha: 0, duration: .22, ease: 'power2.in' }, someB - .3);
  rise('#b5', someB + .02); rise('#b6', W('problem', 'show') - .05); rise('#b7', W('problem', 'at') - .08);
  tl.to('#bs', { y: -440, duration: .95, ease: 'power3.inOut' }, someB - .15); sfx('whoosh', someB, -10);
  const nones = $$('#bw .none');
  tl.fromTo(nones, { scale: 0, autoAlpha: 0 }, { scale: 1, autoAlpha: 1, transformOrigin: '0 50%', duration: .45, stagger: .16, ease: 'back.out(2)' }, W('problem', 'show')); sfx('pop', W('problem', 'show') + .04, -2); sfx('pop', W('problem', 'show') + .2, -3);
  tl.to($$('#bw .card').filter((c) => !$('.none', c)), { opacity: .4, duration: .4 }, W('problem', 'show'));

  /* ---------- C: the name ---------- */
  scene('C', `<h1 class="name">${line('Unit Price', 'c1')}${line('Sorter', 'c2')}</h1><div class="sub" id="c3">A free extension for Chrome</div>`, 1);
  const ICON = `<svg viewBox="16 16 96 96" width="100%" height="100%" style="display:block;overflow:visible"><defs><linearGradient id="it" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#17976b"/><stop offset="1" stop-color="#075f41"/></linearGradient><linearGradient id="ig" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFE468"/><stop offset="1" stop-color="#FFCF2E"/></linearGradient><linearGradient id="ip" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#E6F3EC"/></linearGradient></defs>
    <rect class="tile" x="16" y="16" width="96" height="96" rx="22" fill="url(#it)"/>${[[33.5, 68, 'ig'], [57, 80, 'ip'], [80.5, 92, 'ip']].map(([y, x, f]) => `<g class="it"><path d="M42 ${y} H${x} V${y + 14} H42 L34.5 ${y + 7} Z" fill="url(#${f})" stroke="url(#${f})" stroke-width="5" stroke-linejoin="round"/><circle cx="44" cy="${y + 7}" r="3" fill="#0A6647"/></g>`).join('')}</svg>`;
  const rv = seg('reveal'); wipe('B', 'C', rv - .62, '#ffdb47');
  // The icon lives above the scenes because it later flies into the browser's toolbar.
  const D = { x: 180, y: 64, w: 1560 }, slot = { x: D.x + D.w - 108, y: D.y + 11, s: 42 };

  /* ---------- D: how to use it ---------- */
  const cw = 354, gx = 24, col = (i) => 36 + (i % 4) * (cw + gx), rowY = (i) => 258 + Math.floor(i / 4) * 404;
  scene('D', `<div id="cam" class="abs" style="left:0;top:0;width:1920px;height:1080px"><div class="win" id="dw" style="left:${D.x}px;top:${D.y}px;width:${D.w}px;height:1180px;overflow:hidden">
      <div class="bar"><u></u><u></u><u></u><div class="url">amazon.co.uk</div></div>
      <div class="head"><span class="ph" id="ph">Search</span><span id="ty">${[...'vitamin k2'].map((c) => `<span class="ch" style="display:none">${c === ' ' ? '&nbsp;' : c}</span>`).join('')}</span><span class="caret" id="ct"></span><span class="go"><svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"><circle cx="10" cy="10" r="7"/><path d="M15.500 15.500 21 21"/></svg></span></div>
      <div class="info" id="di" style="top:158px"><div>1-48 of 312 results for <em>"vitamin k2"</em></div><div class="sortbtn" id="db1" style="width:420px"><span class="p1">Sort by: Featured</span><span class="p2" style="opacity:0">Sort by: ${LABEL}</span></div></div>
      <div id="dc" class="abs" style="left:0;top:0;width:100%;height:100%">${VIT.map((id, i) => card(id, col(i), rowY(i), cw, 176)).join('')}</div></div>
      <div class="menu" id="dm" style="left:${D.x + D.w - 36 - 420}px;top:${D.y + 158 + 68}px;width:420px">${[...MENU, LABEL].map((m, i) => `<div${i === 6 ? ' class="new"' : ''}><s></s><span>${m}</span></div>`).join('')}</div>
      <div class="ripple" id="rp"></div>${CURSOR}</div>
    <div class="legend" id="l1" style="background:#e7f4e4;color:#0f5132">Green: Amazon’s own unit price</div><div class="legend" id="l2" style="background:#fff4d6;color:#6b4e00">Amber: converted or worked out</div>`);
  const iconEl = add(`<div class="abs" id="icon" style="left:250px;top:285px;width:510px;height:510px;visibility:hidden">${ICON}</div>`);
  $$('.it', iconEl).forEach((g, i) => tl.fromTo(g, { x: 150, opacity: 0 }, { x: 0, opacity: 1, duration: .65, ease: 'back.out(1.25)' }, rv - .12 + i * .13));
  tl.set(iconEl, { autoAlpha: 1 }, rv - .14).fromTo($('.tile', iconEl), { scale: 0, transformOrigin: '50% 50%' }, { scale: 1, duration: .6, ease: 'back.out(1.5)' }, rv + .22);
  [0, 1, 2].forEach((i) => sfx('pop', rv - .02 + i * .13, -5)); sfx('chime', rv + .3, -4);
  rise('#c1', W('reveal', 'Unit') + .05); rise('#c2', W('reveal', 'Sorter') - .05);
  tl.fromTo('#c3', { y: 34, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: .55 }, W('reveal', 'free') - .2);
  const td = seg('search') - .72;
  drop('#c1', td - .1); drop('#c2', td - .06); tl.to('#c3', { autoAlpha: 0, y: -24, duration: .3 }, td - .1);
  show('D', td);
  tl.fromTo('#dw', { y: 1120 }, { y: 0, duration: .9, ease: 'power3.out' }, td); sfx('whoosh', td + .05, -4);
  tl.to(iconEl, { left: slot.x, top: slot.y, width: slot.s, height: slot.s, duration: .95, ease: 'power3.inOut' }, td);
  tl.call(() => {}, null, td + 1); sfx('pop', td + .9, -4);
  const barIcon = add(`<div class="abs" style="left:${slot.x - D.x}px;top:${slot.y - D.y}px;width:${slot.s}px;height:${slot.s}px;visibility:hidden">${ICON.replace(/\bi([tgp])\b(?=["\)])/g, 'j$1')}</div>`, $('#dw .bar'));
  tl.set(barIcon, { autoAlpha: 1 }, td + 1).set(iconEl, { autoAlpha: 0 }, td + 1);

  // camera: put stage point (x, y) in the middle at zoom s
  const cam = (x, y, s, t, d = 1, ease = 'power3.inOut') => tl.to('#cam', { x: 960 - x * s, y: 540 - y * s, scale: s, transformOrigin: '0 0', duration: d, ease }, t);
  tl.set('#cam', { x: 0, y: 0, scale: 1, transformOrigin: '0 0' }, 0);
  const cur = $('#D .cursor'), rip = '#rp', go = (x, y, t, d = .6) => tl.to(cur, { x, y, duration: d, ease: 'power2.inOut' }, t);
  tl.set(cur, { x: 1100, y: 1140 }, 0); tl.set(['#di', '#dc'], { autoAlpha: 0 }, 0); tl.set('#dm', { autoAlpha: 0 }, 0);
  tl.set('#ct', { opacity: 0 }, 0);
  const s0 = seg('search'), type = s0 + .55;
  go(520, 176, s0 - .25, .6); click(cur, rip, 522, 180, s0 + .38);
  cam(760, 330, 1.6, s0 - .15, .8); cam(960, 540, 1, type + .95, .8);
  tl.set('#ct', { opacity: 1 }, s0 + .4).set('#ph', { opacity: 0 }, type);
  $$('#ty .ch').forEach((c, i) => tl.set(c, { display: 'inline' }, type + i * .085 + (i % 3) * .012)); sfx('typing', type - .02, 0);
  tl.set('#ct', { opacity: 0 }, type + 1.0);
  const res = type + 1.05;
  tl.to('#di', { autoAlpha: 1, duration: .3 }, res).set('#dc', { autoAlpha: 1 }, res);
  tl.fromTo('#dc .card', { y: 60, opacity: 0 }, { y: 0, opacity: 1, duration: .5, stagger: .04 }, res); sfx('whoosh', res - .05, -10);
  // menu
  const bx = D.x + D.w - 36 - 210, by = D.y + 158 + 38, tOpen = W('search', 'Sort') + .12, iy = D.y + 158 + 68 + 8 + 6 * 52 + 26;
  go(bx + 90, by, res + .2, tOpen - res - .3); cam(1330, 420, 1.55, tOpen - .55, 1.1);
  click(cur, rip, bx + 92, by + 4, tOpen);
  tl.fromTo('#dm', { scale: .75, autoAlpha: 0 }, { scale: 1, autoAlpha: 1, duration: .35, ease: 'back.out(1.3)', immediateRender: false }, tOpen + .05);
  const rows = $$('#dm > div'), tPick = W('search', 'choose') - .1, tHit = tPick + .75, tGo = seg('search') + 6.95;
  go(bx + 40, iy, tPick, .75);
  rows.forEach((r, i) => { if (i < 6) { const at = tPick + .13 + i * .085; tl.to($('s', r), { opacity: .45, duration: .05 }, at).to($('s', r), { opacity: 0, duration: .12 }, at + .1); } });
  tl.to($('s', rows[6]), { opacity: 1, duration: .15 }, tHit - .12);
  tl.fromTo($('span', rows[6]), { scale: 1 }, { scale: 1.07, transformOrigin: '0 50%', duration: .3, ease: 'back.out(2)' }, W('search', 'Price') + .02);
  click(cur, rip, bx + 42, iy + 4, tGo);
  tl.set('#D .p1', { opacity: 0 }, tGo + .06).set('#D .p2', { opacity: 1 }, tGo + .06).to('#dm', { autoAlpha: 0, scale: .9, duration: .2, ease: 'power2.in' }, tGo + .06);
  // the page reorders
  cam(960, 540, 1, tGo + .1, .8); go(1560, 700, tGo + .5, .7);
  const tS = tGo + .55;
  vit.order.forEach((id, to) => {
    const from = VIT.indexOf(id), c = $(`#dc [data-id="${id}"]`), box = $('.badgebox', c), at = tS + to * .045;
    tl.set(c, { zIndex: 10 + (8 - to) }, tS - .01);
    tl.to(c, { left: col(to), top: rowY(to), duration: .85, ease: 'power3.inOut' }, at);
    if (from !== to) tl.to(c, { scale: 1.05, duration: .42, ease: 'sine.out' }, at).to(c, { scale: 1, duration: .43, ease: 'sine.in' }, at + .42);
    tl.fromTo(c, { boxShadow: '0 0 0 12px #fff, 0 0 0 rgba(3,40,27,0)' }, { boxShadow: '0 0 0 12px #fff, 0 26px 50px rgba(3,40,27,.28)', duration: .4 }, at).to(c, { boxShadow: '0 0 0 0 #fff, 0 0 0 rgba(3,40,27,0)', duration: .4 }, at + .5);
    box.innerHTML = vit.badge[id];
    const b = box.firstChild;
    tl.to(box, { height: 42, duration: .3 }, at + .62).fromTo(b, { scale: .3, autoAlpha: 0 }, { scale: 1, autoAlpha: 1, duration: .45, ease: 'back.out(1.8)' }, at + .68);
  });
  sfx('shuffle', tS + .02, 6); [0, 2, 4, 6].forEach((i) => sfx('pop', tS + .72 + i * .045, -7));
  // best value first
  const best = W('sorted', 'best') - .25, C = (i) => [D.x + col(i) + cw / 2, D.y + rowY(i) + 190];
  const first = $('#dc [data-id="' + vit.order[0] + '"]'); const ring = add('<div class="ring"></div>', first);
  cam(C(0)[0] + 330, C(0)[1] + 60, 1.62, best, 1); sfx('whoosh', best + .1, -10);
  tl.to($$('#dc .card').filter((c) => c !== first), { opacity: .3, duration: .5 }, best + .15);
  tl.fromTo(ring, { opacity: 0, scale: 1.12 }, { opacity: 1, scale: 1, duration: .45, ease: 'back.out(1.6)' }, best + .45); sfx('chime', best + .45, -9);
  go(1500, 1160, best, .6);

  // badges explained
  const e0 = seg('badges'), gT = W('badges', 'Green') - .12, aT = W('badges', 'Amber') - .12, all = $$('#dc .card');
  tl.to(ring, { opacity: 0, duration: .3 }, e0 - .2).to(all, { opacity: 1, duration: .4 }, e0 - .2);
  cam(960, 540, 1, e0 - .3, .9);
  tl.to(all.map((c) => $('.ppu-badge', c)), { scale: 1.07, duration: .22, stagger: { each: .05 }, ease: 'power2.out' }, W('badges', 'product')).to(all.map((c) => $('.ppu-badge', c)), { scale: 1, duration: .3, stagger: { each: .05 } }, W('badges', 'product') + .24);
  cam(D.x + col(0) + cw + gx / 2 + 20, D.y + rowY(0) + 246, 2.05, gT - .35, 1.1); sfx('whoosh', gT - .2, -11);
  const isGreen = (c) => vit.kind[c.dataset.id] === 'amazon';
  const focus = (on, t) => { tl.to(all.filter((c) => !on(c)), { opacity: .25, duration: .35 }, t).to(all.filter(on), { opacity: 1, duration: .35 }, t); };
  const legend = (id, a, b) => { tl.fromTo(id, { xPercent: -50, y: 190, autoAlpha: 0 }, { xPercent: -50, y: 0, autoAlpha: 1, duration: .5, ease: 'back.out(1.4)' }, a).to(id, { y: 190, autoAlpha: 0, duration: .3, ease: 'power2.in' }, b); sfx('pop', a + .05, -3); };
  focus(isGreen, gT); legend('#l1', gT, aT - .12); focus((c) => !isGreen(c), aT); legend('#l2', aT + .1, seg('maths') - .5);

  /* ---------- E: the maths on one product ---------- */
  scene('E', `<div class="eq" style="top:278px"><span class="op"></span><span id="q1">£14.28</span></div><div class="eq" style="top:456px"><span class="op" id="q2o">÷</span><span id="q2">90<small>capsules</small></span></div><div class="rule" id="q3"></div><div class="eq" style="top:702px"><span class="op" id="q4o">=</span><span id="q4">£0.16<small>each</small></span></div>
    ${card('orrin', 1010, 120, 780, 424, '<span class="none">no unit price</span>')}<div class="tip ppu-tooltip" data-source="calculated"></div><div class="ripple" id="re"></div>${CURSOR}`, 1);
  const m0 = seg('maths'), ec = $('#E .card'), eb = $('.badgebox', ec), em = $('.mark s', ec), tip = $('#E .tip'), cu2 = $('#E .cursor');
  eb.innerHTML = vit.badge.orrin; tip.textContent = vit.tip.orrin;
  wipe('D', 'E', m0 - .6, '#ffdb47');
  tl.fromTo(ec, { x: 260 }, { x: 0, duration: 1.0 }, m0 - .45);
  tl.fromTo($('.none', ec), { scale: 0, autoAlpha: 0 }, { scale: 1, autoAlpha: 1, transformOrigin: '0 50%', duration: .45, ease: 'back.out(2)' }, W('maths', 'no') - .05); sfx('pop', W('maths', 'no') - .03, -2);
  const up = (el, t) => tl.fromTo(el, { y: 60, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: .55, ease: 'back.out(1.3)' }, t);
  up('#q1', m0 + .3); sfx('pop', m0 + .35, -5);
  const pk = W('maths', 'pack') - .08;
  tl.fromTo(em, { scaleX: 0 }, { scaleX: 1, duration: .5, ease: 'power2.inOut' }, pk);
  up(['#q2o', '#q2'], pk + .42); sfx('pop', pk + .47, -4);
  const mt = W('maths', 'did');
  tl.fromTo('#q3', { scaleX: 0 }, { scaleX: 1, duration: .4, ease: 'power3.inOut' }, mt - .25); up(['#q4o', '#q4'], mt + .08); sfx('chime', mt + .12, -7);
  tl.fromTo(eb, { height: 0 }, { height: 78, duration: .35 }, mt + .3).fromTo(eb.firstChild, { scale: .3, autoAlpha: 0 }, { scale: 1, autoAlpha: 1, duration: .5, ease: 'back.out(1.7)' }, mt + .36); sfx('pop', mt + .4, -4);
  tl.to($('.none', ec), { autoAlpha: 0, scale: .6, duration: .25 }, mt + .3);
  const by2 = 120 + 34 + 424 + 24 + 46 + 36 + 32 + 2 + 76 + 6 + 33; // centre of the badge
  const hv = W('hover', 'Hover');
  tl.set(cu2, { x: 1250, y: 1130 }, 0).to(cu2, { x: 1074, y: by2 + 6, duration: .7, ease: 'power2.inOut' }, hv - .35);
  tl.set(tip, { left: 1044, bottom: 1080 - (by2 - 33) + 18 }, 0).fromTo(tip, { scale: .85, autoAlpha: 0 }, { scale: 1, autoAlpha: 1, duration: .25, ease: 'back.out(1.6)' }, hv + .38); sfx('pop', hv + .38, -2);

  /* ---------- F: groceries ---------- */
  const fw = 402, fx = (i) => 30 + i * (fw + 20);
  scene('F', `<h1>${line('Kilos and grams, compared fairly', 'f1')}</h1><div class="win" id="fwn" style="left:95px;top:262px;width:1730px;height:900px">${COF.map((id, i) => card(id, fx(i), 30, fw, 430)).join('')}</div>`, 1);
  const f0 = seg('coffee'); wipe('E', 'F', f0 - .62, '#ffdb47');
  rise('#f1', f0 - .05, { stagger: .07 });
  tl.fromTo('#fwn', { y: 240 }, { y: 0, duration: .9 }, f0 - .45);
  COF.forEach((id) => { $(`#F [data-id="${id}"] .badgebox`).innerHTML = cof.badge[id]; });
  const fc = (id) => $(`#F [data-id="${id}"]`), bdg = (id, t) => { const b = $('.badgebox', fc(id)); tl.fromTo(b, { height: 0 }, { height: 54, duration: .3 }, t).fromTo(b.firstChild, { scale: .3, autoAlpha: 0 }, { scale: 1, autoAlpha: 1, duration: .5, ease: 'back.out(1.7)' }, t + .04); sfx('pop', t + .05, -3); };
  const hl = (id, t) => tl.to($('.unit', fc(id)), { backgroundColor: '#ffdb47', color: '#053d2a', duration: .25 }, t).to($('.unit', fc(id)), { backgroundColor: 'rgba(255,219,71,0)', color: '#565959', duration: .4 }, t + 1.5);
  hl('kilo', W('coffee', 'Kilos')); hl('ground', W('coffee', 'grams'));
  const one = W('coffee', 'one') - .1; bdg('kilo', one); bdg('beans', one + .16); bdg('ground', one + .32);
  const slide = (id, i, t, d = .8) => tl.to(fc(id), { left: fx(i), duration: d, ease: 'power3.inOut' }, t);
  const cmp = W('coffee', 'compare') - .15, good = cof.order.slice(0, 3);
  good.forEach((id, i) => { tl.set(fc(id), { zIndex: 5 - i }, cmp); slide(id, i + 1, cmp + i * .05); }); sfx('shuffle', cmp, 4);
  const gr = W('grey', 'grey'); bdg('pods', gr - .12);
  tl.to(good.map(fc), { opacity: .35, duration: .35 }, gr - .25);
  const mv = W('grey', 'moved') - .08;
  tl.set(fc('pods'), { zIndex: 20 }, mv).to(good.map(fc), { opacity: 1, duration: .5 }, mv + .1);
  tl.to(fc('pods'), { y: -46, scale: 1.04, boxShadow: '0 0 0 14px #fff, 0 40px 70px rgba(3,40,27,.35)', duration: .3, ease: 'power2.out' }, mv).to(fc('pods'), { left: fx(3), duration: .85, ease: 'power3.inOut' }, mv + .12).to(fc('pods'), { y: 0, scale: 1, boxShadow: '0 0 0 0 #fff, 0 0 0 rgba(3,40,27,0)', duration: .35, ease: 'power2.in' }, mv + .78);
  good.forEach((id, i) => slide(id, i, mv + .2 + i * .06, .75)); sfx('whoosh', mv + .15, -6); sfx('thud', mv + 1.08, -5);

  /* ---------- G: private ---------- */
  scene('G', `${tag('g1', 210, 196, 900, 200, '#fff', '#ffdb47', 'No account', 116)}${tag('g2', 210, 440, 1080, 200, '#fff', '#ffdb47', 'No tracking', 116)}${tag('g3', 210, 684, 1500, 200, '#0a6b49', '#ffdb47', 'It all happens in your browser', 92)}`, 1);
  const p0 = seg('private'); wipe('F', 'G', p0 - .62, '#0a6b49');
  const inTag = (id, t) => { tl.fromTo(id, { x: 1800 }, { x: 0, duration: .75, ease: 'back.out(.9)' }, t); sfx('whoosh', t - .12, -7); };
  inTag('#g1', W('private', 'no') - .3); inTag('#g2', W('private', 'no', 2) - .3); inTag('#g3', W('private', 'Everything') - .25);

  /* ---------- H: end card ---------- */
  const steps = [['bright', 440, '£0.02', '#ffdb47'], ['tallis', 630, '£0.07', '#fff'], ['orrin', 820, '£0.16', '#fff']], hx = 1046, hy = [470, 612, 754];
  scene('H', `<div class="abs" id="hi" style="left:118px;top:146px;width:148px;height:148px">${ICON.replace(/\bi([tgp])\b(?=["\)])/g, 'k$1')}</div>
    <h1 class="name">${line('Unit Price Sorter', 'h1')}<span class="line" id="h2">${words('for Amazon')}</span></h1><div class="cta" id="h3">Add to Chrome, it’s free</div>
    <div class="foot">Independent project. Not affiliated with, endorsed by or sponsored by Amazon.</div>
    ${steps.map(([id, w, t, f], i) => `<div class="abs hp" style="left:${hx + w - 186}px;top:${hy[i] - 231}px;height:240px;width:185px">${P[id].art()}</div>`).join('')}${steps.map(([id, w, t, f], i) => tag('hs' + i, hx, hy[i], w, 112, f, '#0a6b49', `${t}<i>/ count</i>`, 68)).join('')}`, 1);
  const h0 = seg('cta'); wipe('G', 'H', h0 - .62, '#ffdb47');
  pop('#hi', h0 - .05); rise('#h1', W('cta', 'Unit') - .05); rise('#h2', W('cta', 'for') - .1);
  steps.forEach((s, i) => { const t = h0 + .2 + i * .22; tl.fromTo('#hs' + i, { x: 1000 }, { x: 0, duration: .75, ease: 'back.out(.8)' }, t); tl.fromTo($$('.hp')[i], { y: -620, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: .55, ease: 'bounce.out' }, t + .5); sfx('pop', t + .15, -6); sfx('thud', t + .7, -5); });
  pop('#h3', W('cta', 'Add') - .1); sfx('chime', W('cta', 'Add') - .06, -5);
  const rc = W('cta', 'really');
  tl.to('#h3', { scale: 1.05, duration: .25, ease: 'sine.inOut', repeat: 1, yoyo: true }, rc);
  tl.fromTo('#H .foot', { autoAlpha: 0 }, { autoAlpha: 1, duration: .6 }, W('cta', 'Add') + .4);

  tl.set({}, {}, TM.total);
  window.seek = (t) => { tl.seek(Math.min(t, TM.total), true); };
  window.seek(0);
  window.ready = document.fonts.ready.then(() => Promise.all(['800 60px "Schibsted Grotesk"', '900 60px "Schibsted Grotesk"', '700 60px "Schibsted Grotesk"', '500 30px Figtree', '600 30px Figtree', '700 30px Figtree', '400 30px Figtree'].map((f) => document.fonts.load(f)))).then(() => true);
  if (location.search.includes('play')) { const a = performance.now(); const f = () => { window.seek(((performance.now() - a) / 1000) % TM.total); requestAnimationFrame(f); }; f(); }
})();
