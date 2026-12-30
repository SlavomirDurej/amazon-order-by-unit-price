// Shared artwork for the store images: fictional product packs drawn as SVG.
(function () {
  let uid = 0;
  const shade = (hex, k) => {
    const n = parseInt(hex.slice(1), 16), t = k < 0 ? 0 : 255, a = Math.abs(k);
    return '#' + [16, 8, 0].map((s) => { const c = (n >> s) & 255; return Math.round(c + (t - c) * a).toString(16).padStart(2, '0'); }).join('');
  };
  const F = "font-family=\"'Schibsted Grotesk','Segoe UI',sans-serif\"";
  const text = (x, y, s, size, fill, w = 800, extra = '') =>
    `<text x="${x}" y="${y}" text-anchor="middle" ${F} font-weight="${w}" font-size="${size}" fill="${fill}" ${extra}>${s}</text>`;
  const lines = (x, y, arr, size, lh, fill, w) => arr.map((s, i) => text(x, y + i * lh, s, size, fill, w, 'letter-spacing="-.4"')).join('');
  const wrap = (body, defs) => `<svg class="pack" viewBox="0 0 200 260" xmlns="http://www.w3.org/2000/svg"><defs>${defs}</defs><ellipse cx="100" cy="250" rx="74" ry="6" fill="#0b2a1f" opacity=".20" filter="url(#b${uid})"/>${body}</svg>`;
  const blur = () => `<filter id="b${uid}" x="-30%" y="-200%" width="160%" height="500%"><feGaussianBlur stdDeviation="4"/></filter>`;

  // p: { c: pack colour, a: accent, ink: label ink, brand, name: [lines], qty }
  function pouch(p) {
    uid++;
    const { c, a } = p, on = p.on || '#fff';
    const d = 'M30 14 Q100 10 170 14 L172 44 Q180 130 176 226 Q174 246 160 247 Q100 252 40 247 Q26 246 24 226 Q20 130 28 44 Z';
    const defs = blur() + `<linearGradient id="p${uid}"><stop offset="0" stop-color="${shade(c, -.28)}"/><stop offset=".12" stop-color="${c}"/><stop offset=".27" stop-color="${shade(c, .2)}"/><stop offset=".45" stop-color="${c}"/><stop offset=".85" stop-color="${shade(c, -.08)}"/><stop offset="1" stop-color="${shade(c, -.34)}"/></linearGradient>
      <linearGradient id="g${uid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".26"/></linearGradient><clipPath id="c${uid}"><path d="${d}"/></clipPath>`;
    const crimps = [20, 25, 30, 35].map((y) => `<path d="M28 ${y} H172" stroke="#000" stroke-opacity=".13" stroke-width="1.300"/><path d="M28 ${y + 1.4} H172" stroke="#fff" stroke-opacity=".16" stroke-width="1"/>`).join('');
    return wrap(`<path d="${d}" fill="url(#p${uid})"/><g clip-path="url(#c${uid})">${crimps}
      <path d="M20 170 Q100 150 180 170 V260 H20 Z" fill="${a}"/><path d="M20 170 Q100 150 180 170 V260 H20 Z" fill="url(#g${uid})"/>
      <path d="M34 60 Q28 140 36 236" stroke="#fff" stroke-opacity=".28" stroke-width="7" fill="none" stroke-linecap="round" filter="url(#b${uid})"/>
      <path d="M22 232 Q100 216 178 232" stroke="#000" stroke-opacity=".14" stroke-width="2" fill="none"/></g>
      ${p.valve ? `<circle cx="100" cy="54" r="5" fill="#000" fill-opacity=".22"/><circle cx="100" cy="54" r="2" fill="#fff" fill-opacity=".5"/>` : ''}
      ${text(100, 80, p.brand, 17, on, 700)}<path d="M84 90 H116" stroke="${on}" stroke-opacity=".5" stroke-width="1.500"/>
      ${lines(100, 118, p.name, 26, 27, on, 900)}${text(100, 205, p.qty, 25, p.ink, 900)}${text(100, 222, p.unit, 12.5, p.ink, 700)}`, defs);
  }

  function bottle(p) {
    uid++;
    const { c, a } = p;
    const d = 'M62 50 H138 Q140 62 154 68 Q166 74 166 92 V228 Q166 247 147 247 H53 Q34 247 34 228 V92 Q34 74 46 68 Q60 62 62 50 Z';
    const cyl = (id, k) => `<linearGradient id="${id}"><stop offset="0" stop-color="${shade(k, -.36)}"/><stop offset=".14" stop-color="${k}"/><stop offset=".27" stop-color="${shade(k, .26)}"/><stop offset=".42" stop-color="${k}"/><stop offset=".8" stop-color="${shade(k, -.12)}"/><stop offset="1" stop-color="${shade(k, -.42)}"/></linearGradient>`;
    const defs = blur() + cyl('p' + uid, c) + cyl('l' + uid, p.lid || '#f2f4f3') + `<linearGradient id="g${uid}"><stop offset="0" stop-color="#000" stop-opacity=".24"/><stop offset=".16" stop-color="#000" stop-opacity="0"/><stop offset=".27" stop-color="#fff" stop-opacity=".28"/><stop offset=".42" stop-color="#fff" stop-opacity="0"/><stop offset=".8" stop-color="#000" stop-opacity=".04"/><stop offset="1" stop-color="#000" stop-opacity=".28"/></linearGradient>`;
    const ridges = Array.from({ length: 17 }, (_, i) => `<path d="M${58 + i * 5.25} 19 V44" stroke="#000" stroke-opacity=".10" stroke-width="1.500"/>`).join('');
    return wrap(`<path d="${d}" fill="url(#p${uid})"/><rect x="54" y="12" width="92" height="38" rx="6" fill="url(#l${uid})"/>${ridges}
      <rect x="34" y="96" width="132" height="128" fill="${p.label || '#fff'}"/><rect x="34" y="182" width="132" height="42" fill="${a}"/><rect x="34" y="96" width="132" height="128" fill="url(#g${uid})"/>
      ${text(100, 117, p.brand, 14, p.text || c, 700)}${lines(100, 142, p.name, 23, 24, p.text || c, 900)}${text(100, 205, p.qty, 21, p.ink, 900)}${text(100, 218, p.unit, 10.5, p.ink, 700)}`, defs);
  }

  function carton(p) {
    uid++;
    const { c, a } = p;
    const defs = blur() + `<linearGradient id="p${uid}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${shade(c, .14)}"/><stop offset="1" stop-color="${c}"/></linearGradient>`;
    return wrap(`<path d="M22 84 L44 66 H178 L156 84 Z" fill="${shade(c, .3)}"/><path d="M156 84 L178 66 V226 L156 247 Z" fill="${shade(c, -.3)}"/><rect x="22" y="84" width="134" height="163" fill="url(#p${uid})"/>
      <path d="M22 190 H156 V247 H22 Z" fill="${a}"/><path d="M156 190 L178 170 V226 L156 247 Z" fill="${shade(a, -.24)}"/>
      ${text(89, 110, p.brand, 15, '#fff', 700)}${lines(89, 140, p.name, 25, 26, '#fff', 900)}${text(89, 219, p.qty, 25, p.ink, 900)}${text(89, 235, p.unit, 12, p.ink, 700)}`, defs);
  }

  // Price tag from the icon, any size. Used in the promo art.
  function tag(w, h, fill, hole) {
    const r = h * .17, p = h * .46;
    return `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" style="display:block;overflow:visible"><path d="M${p} ${r} H${w - r} V${h - r} H${p} L${r} ${h / 2} Z" fill="${fill}" stroke="${fill}" stroke-width="${2 * r}" stroke-linejoin="round"/><circle cx="${p + h * .1}" cy="${h / 2}" r="${h * .1}" fill="${hole}"/></svg>`;
  }
  window.ART = { pouch, bottle, carton, tag };
})();
