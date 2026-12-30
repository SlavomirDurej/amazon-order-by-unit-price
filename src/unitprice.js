/*
 * Unit-price parsing and conversion. Pure functions, no DOM access.
 * Loaded as a content script (attaches to globalThis.PPU) and by Node tests (module.exports).
 */
(function (root) {
  'use strict';

  // ---------- number & currency ----------

  const CURRENCY_RE = '(?:US\\$|CA\\$|A\\$|AU\\$|R\\$|S\\$|MX\\$|AED|SAR|EGP|TL|zł|kr|CHF|₹|£|\\$|€|¥|￥)';

  /** Parse "1,234.56" / "1.234,56" / "0,04" / "12.95" into a number. */
  function parseNumber(str) {
    if (str == null) return NaN;
    let s = String(str).replace(/[\s\u00a0\u202f']/g, '');
    if (!/\d/.test(s)) return NaN;
    const lastDot = s.lastIndexOf('.');
    const lastComma = s.lastIndexOf(',');
    if (lastDot !== -1 && lastComma !== -1) {
      // Whichever separator comes last is the decimal one.
      if (lastComma > lastDot) s = s.replace(/\./g, '').replace(',', '.');
      else s = s.replace(/,/g, '');
    } else if (lastComma !== -1) {
      const decimals = s.length - lastComma - 1;
      const commas = (s.match(/,/g) || []).length;
      // "0,04" / "12,9" -> decimal; "1,234" -> thousands.
      s = commas === 1 && decimals !== 3 ? s.replace(',', '.') : s.replace(/,/g, '');
    } else if (lastDot !== -1) {
      const dots = (s.match(/\./g) || []).length;
      if (dots > 1) s = s.replace(/\./g, '');
    }
    const n = parseFloat(s.replace(/[^\d.\-]/g, ''));
    return Number.isFinite(n) ? n : NaN;
  }

  /** Parse a price string such as "£12.95", "12,95 €", "$1,299.00". */
  function parsePrice(text) {
    if (!text) return null;
    const t = String(text).replace(/\u00a0/g, ' ').trim();
    const before = t.match(new RegExp('(' + CURRENCY_RE + ')\\s*(\\d[\\d.,\\s]*)'));
    const after = t.match(new RegExp('(\\d[\\d.,\\s]*?)\\s*(' + CURRENCY_RE + ')'));
    let m = null;
    if (before && (!after || before.index <= after.index)) m = { currency: before[1], amount: before[2] };
    else if (after) m = { currency: after[2], amount: after[1] };
    if (!m) return null;
    const value = parseNumber(m.amount.trim());
    if (!Number.isFinite(value)) return null;
    return { value, currency: m.currency };
  }

  // ---------- units ----------

  // family: count | mass (base g) | volume (base ml) | length (base m) | area (base m2) | serving
  const UNIT_DEFS = [
    // count family
    { re: /^(?:count|counts|ct|cnt|units?|each|ea|items?|pieces?|pcs?|pc|stück|stk|stuck|pièces?|piece|unités?|pezz[io]|unidad(?:es)?|uds?|sztuk[ai]?|szt|stuks?|st|tablets?|tabs?|capsules?|caps|softgels?|gummies|gummy|pills?|lozenges?|sachets?|pods?|bags?|teabags?|rolls?|sheets?|wipes?|bars?|cans?|bottles?|tablette?n?|kapseln?)$/i, family: 'count', factor: 1 },
    { re: /^(?:servings?|portions?|portionen|doses?)$/i, family: 'serving', factor: 1 },
    // mass
    { re: /^(?:kg|kgs|kilo|kilos|kilograms?|kilogramm|kilogrammes?)$/i, family: 'mass', factor: 1000 },
    { re: /^(?:g|gr|grams?|gramm|grammes?|gramos?|grammi)$/i, family: 'mass', factor: 1 },
    { re: /^(?:mg|milligrams?)$/i, family: 'mass', factor: 0.001 },
    { re: /^(?:mcg|µg|μg|ug|micrograms?)$/i, family: 'mass', factor: 0.000001 },
    { re: /^(?:oz|ounces?|onzas?)$/i, family: 'mass', factor: 28.349523125 },
    { re: /^(?:lb|lbs|pounds?)$/i, family: 'mass', factor: 453.59237 },
    // volume
    { re: /^(?:fl\.?\s*oz|fluid\s*ounces?|floz)$/i, family: 'volume', factor: 29.5735295625 },
    { re: /^(?:l|ltr|ltrs|litres?|liters?|liter|litro?s?)$/i, family: 'volume', factor: 1000 },
    { re: /^(?:ml|millilitres?|milliliters?|milliliter)$/i, family: 'volume', factor: 1 },
    { re: /^(?:cl|centilitres?|centiliters?)$/i, family: 'volume', factor: 10 },
    { re: /^(?:dl|decilitres?|deciliters?)$/i, family: 'volume', factor: 100 },
    { re: /^(?:gal|gallons?)$/i, family: 'volume', factor: 3785.411784 },
    { re: /^(?:qt|quarts?)$/i, family: 'volume', factor: 946.352946 },
    { re: /^(?:pt|pints?)$/i, family: 'volume', factor: 473.176473 },
    // length
    { re: /^(?:m|metres?|meters?|meter|metro?s?)$/i, family: 'length', factor: 1 },
    { re: /^(?:cm|centimetres?|centimeters?)$/i, family: 'length', factor: 0.01 },
    { re: /^(?:mm|millimetres?|millimeters?)$/i, family: 'length', factor: 0.001 },
    { re: /^(?:ft|feet|foot)$/i, family: 'length', factor: 0.3048 },
    { re: /^(?:yd|yards?)$/i, family: 'length', factor: 0.9144 },
    // area
    { re: /^(?:m2|m²|sq\.?\s*m|square\s*met(?:re|er)s?)$/i, family: 'area', factor: 1 },
    { re: /^(?:sq\.?\s*ft|square\s*f(?:ee|oo)t)$/i, family: 'area', factor: 0.09290304 },
  ];

  function lookupUnit(word) {
    const w = String(word).trim().replace(/\.$/, '');
    for (const d of UNIT_DEFS) if (d.re.test(w)) return { family: d.family, factor: d.factor };
    return null;
  }

  /**
   * Parse a unit spec such as "count", "100 g", "Fl Oz", "kg", "100 Count", "Stück".
   * Returns { family, baseQty, label } where baseQty is the amount of base unit
   * (g / ml / m / item) the price refers to.
   */
  function parseUnitSpec(spec) {
    if (!spec) return null;
    const s = String(spec).replace(/\u00a0/g, ' ').replace(/[()]/g, '').trim();
    const m = s.match(/^(\d+(?:[.,]\d+)?)?\s*(.+?)\s*$/);
    if (!m) return null;
    const qty = m[1] ? parseNumber(m[1]) : 1;
    const unit = lookupUnit(m[2]);
    if (!unit || !(qty > 0)) return null;
    return { family: unit.family, baseQty: qty * unit.factor, label: s.toLowerCase() };
  }

  /**
   * Find Amazon's own unit price in a block of text, e.g.
   *   "(£0.04/count)", "£3.17 / 100 g", "($0.50/Ounce)", "(0,04 €/Stück)", "1,23 €/kg".
   */
  function parseUnitPriceText(text) {
    if (!text) return null;
    const t = String(text).replace(/\u00a0/g, ' ');
    const priceBefore = '(' + CURRENCY_RE + '\\s*\\d[\\d.,]*|\\d[\\d.,]*\\s*' + CURRENCY_RE + ')';
    const re = new RegExp(priceBefore + '\\s*\\/\\s*([\\d.,]*\\s*[A-Za-zÀ-ÿµμ²][A-Za-zÀ-ÿµμ².\\s]{0,24}?)\\s*(?:\\)|$|\\n|,(?!\\d)|;|\\|)', 'g');
    let m;
    while ((m = re.exec(t))) {
      const price = parsePrice(m[1]);
      const unit = parseUnitSpec(m[2]);
      if (price && unit) {
        return {
          value: price.value,
          currency: price.currency,
          family: unit.family,
          baseQty: unit.baseQty,
          label: unit.label,
          perBase: price.value / unit.baseQty,
        };
      }
    }
    return null;
  }

  // ---------- quantity from product title ----------

  const COUNT_WORDS = 'tablets?|tabs?|capsules?|caps|vegicaps|veggie\\s*caps(?:ules)?|softgels?|soft\\s*gels?|gummies|gummy|pills?|lozenges?|count|ct|pcs|pieces?|sachets?|pods?|tea\\s*bags?|bags?|rolls?|sheets?|wipes?|bars?|cans?|bottles?|chews?|capsulas|cápsulas|comprimidos|kapseln|tabletten|stück|gélules|comprimés|compresse|capsule';

  /**
   * Pull package quantities out of a product title.
   * Returns { count, mass (g), volume (ml), servings } — each a number or null.
   * Dosage amounts in mg/mcg/µg/IU are deliberately ignored (they describe the
   * active ingredient, not the package size).
   */
  function parseTitleQuantities(title) {
    const out = { count: null, mass: null, volume: null, servings: null };
    if (!title) return out;
    const t = ' ' + String(title).replace(/\u00a0/g, ' ') + ' ';

    // multipack: "Pack of 3", "3-Pack", "3 x 500ml", "Set of 2"
    let multiplier = 1;
    const packOf = t.match(/\b(?:pack|set|case|box)\s+of\s+(\d{1,3})\b/i) || t.match(/\b(\d{1,3})\s*-?\s*(?:pack|pk)\b/i);
    if (packOf) multiplier = parseInt(packOf[1], 10) || 1;

    const nxm = t.match(/\b(\d{1,3})\s*[x×]\s*(\d+(?:[.,]\d+)?)\s*(kg|g|ml|cl|l|litres?|liters?|oz|fl\.?\s*oz|lb|lbs|tablets?|capsules?|caps|softgels?|gummies|count|ct|pcs|pieces?|bags?|pods?|sachets?)\b/i);

    function add(kind, value) {
      if (!(value > 0)) return;
      if (out[kind] == null || value > out[kind]) out[kind] = value;
    }

    if (nxm) {
      const n = parseInt(nxm[1], 10);
      const q = parseNumber(nxm[2]);
      const unit = nxm[3];
      const u = lookupUnit(unit);
      if (u && u.family === 'count') add('count', n * q);
      else if (u && u.family === 'mass') add('mass', n * q * u.factor);
      else if (u && u.family === 'volume') add('volume', n * q * u.factor);
      else if (/^(?:count|ct|pcs|pieces?|tablets?|capsules?|caps|softgels?|gummies|bags?|pods?|sachets?)$/i.test(unit)) add('count', n * q);
    }

    // counts: "365 Tablets", "90 Capsules", "120 Count", "60ct"
    // Up to three plain words may sit between the number and the noun ("365 Vegetarian and Vegan Tablets"),
    // but never a dosage unit ("200 mcg Tablets" is not 200 tablets).
    const filler = '(?:\\s+(?!(?:mg|mcg|µg|μg|ug|iu|g|kg|ml|l|x)\\b)[A-Za-zÀ-ÿ][A-Za-zÀ-ÿ-]*){0,3}';
    const countRe = new RegExp('(?:^|[^\\d.,])(\\d{1,5})' + filler + '\\s*(?:x\\s*)?(?:' + COUNT_WORDS + ')\\b', 'gi');
    let m;
    const counts = [];
    while ((m = countRe.exec(t))) counts.push(parseInt(m[1], 10));
    if (counts.length && out.count == null) out.count = Math.max(...counts) * multiplier;

    // mass: only g/kg/oz/lb (never mg/mcg — those are dosages)
    const massRe = /(?:^|[^\d.,])(\d+(?:[.,]\d+)?)\s*(kg|kgs|kilograms?|g|gr|grams?|gramm|oz|ounces?|lbs?|pounds?)(?![a-z])/gi;
    const masses = [];
    while ((m = massRe.exec(t))) {
      const u = lookupUnit(m[2]);
      // "Fl Oz" belongs to volume
      if (/^oz$/i.test(m[2]) && /fl\.?\s*$/i.test(t.slice(0, m.index + m[0].indexOf(m[2])))) continue;
      if (u) masses.push(parseNumber(m[1]) * u.factor);
    }
    if (masses.length && out.mass == null) out.mass = Math.max(...masses) * multiplier;

    const volRe = /(?:^|[^\d.,])(\d+(?:[.,]\d+)?)\s*(ml|millilitres?|milliliters?|cl|l|ltr|litres?|liters?|fl\.?\s*oz|gallons?|gal)(?![a-z])/gi;
    const vols = [];
    while ((m = volRe.exec(t))) {
      const u = lookupUnit(m[2]);
      if (u) vols.push(parseNumber(m[1]) * u.factor);
    }
    if (vols.length && out.volume == null) out.volume = Math.max(...vols) * multiplier;

    const serv = t.match(/(\d{1,4})\s*(?:servings?|portions?|portionen|doses?)\b/i);
    if (serv) out.servings = parseInt(serv[1], 10) * multiplier;

    return out;
  }

  // ---------- choosing a display unit ----------

  const FAMILY_FALLBACK_LABEL = { count: 'count', mass: '100 g', volume: '100 ml', length: 'm', area: 'm²', serving: 'serving' };

  /**
   * Given the unit prices Amazon shows on the page, choose the comparison unit:
   * the family that occurs most often, and within it the label used most often.
   */
  function chooseTargetUnit(unitPrices) {
    const fam = {};
    for (const u of unitPrices) {
      if (!u) continue;
      const f = (fam[u.family] = fam[u.family] || { n: 0, labels: {} });
      f.n++;
      const key = String(u.baseQty);
      if (!f.labels[key]) f.labels[key] = { n: 0, label: u.label };
      f.labels[key].n++;
    }
    let best = null;
    for (const [family, f] of Object.entries(fam)) if (!best || f.n > best.n) best = { family, n: f.n, labels: f.labels };
    if (!best) return null;
    let bestKey = null;
    for (const [k, v] of Object.entries(best.labels)) if (!bestKey || v.n > best.labels[bestKey].n) bestKey = k;
    return { family: best.family, label: best.labels[bestKey].label, baseQty: parseFloat(bestKey) };
  }

  function familyQuantityFromTitle(q, family) {
    if (!q) return null;
    if (family === 'count') return q.count;
    if (family === 'mass') return q.mass;
    if (family === 'volume') return q.volume;
    if (family === 'serving') return q.servings;
    return null;
  }

  /**
   * Work out a product's price in the target unit.
   * product: { price: number|null, unitPrice: parsed|null, title: string }
   * Returns { perBase, display, source: 'amazon'|'converted'|'calculated', note } or null.
   */
  function resolveProductUnitPrice(product, target) {
    if (!target) {
      return product.unitPrice ? { perBase: product.unitPrice.perBase, family: product.unitPrice.family, value: product.unitPrice.value, label: product.unitPrice.label, source: 'amazon' } : null;
    }
    const up = product.unitPrice;
    if (up && up.family === target.family) {
      const sameUnit = Math.abs(up.baseQty - target.baseQty) < 1e-9;
      return {
        perBase: up.perBase,
        family: target.family,
        value: up.perBase * target.baseQty,
        label: target.label,
        source: sameUnit ? 'amazon' : 'converted',
        note: sameUnit ? '' : 'from ' + formatMoney(up.value, up.currency) + '/' + up.label,
      };
    }
    // Missing or in another family: try computing from the item price and title quantity.
    const qty = familyQuantityFromTitle(parseTitleQuantities(product.title), target.family);
    if (product.price > 0 && qty > 0) {
      const perBase = product.price / qty;
      return {
        perBase,
        family: target.family,
        value: perBase * target.baseQty,
        label: target.label,
        source: 'calculated',
        note: 'from ' + formatMoney(product.price, product.currency) + ' ÷ ' + formatQty(qty, target.family),
      };
    }
    if (up) return { perBase: up.perBase, family: up.family, value: up.value, label: up.label, source: 'amazon', otherFamily: true };
    return null;
  }

  function formatQty(qty, family) {
    const r = (x) => (Math.round(x * 100) / 100).toString();
    if (family === 'mass') return qty >= 1000 ? r(qty / 1000) + ' kg' : r(qty) + ' g';
    if (family === 'volume') return qty >= 1000 ? r(qty / 1000) + ' l' : r(qty) + ' ml';
    if (family === 'serving') return r(qty) + ' servings';
    return r(qty) + ' items';
  }

  function formatMoney(value, currency) {
    const cur = currency || '';
    let digits = 2;
    if (value > 0 && value < 0.1) digits = 3;
    if (value > 0 && value < 0.01) digits = 4;
    // Keep at least two decimals, drop trailing zeros beyond that: 0.020 -> 0.02, 0.0350 -> 0.035.
    const num = value.toFixed(digits).replace(/(\.\d\d\d*?)0+$/, '$1');
    return /^(?:€|kr|zł|TL)$/.test(cur) ? num.replace('.', ',') + ' ' + cur : cur + num;
  }

  /** Comparator: lowest unit price first; target-family first; unknowns last. */
  function compareResolved(a, b, targetFamily) {
    const rank = (r) => (!r ? 2 : r.family === targetFamily ? 0 : 1);
    const ra = rank(a.resolved), rb = rank(b.resolved);
    if (ra !== rb) return ra - rb;
    if (ra === 2) return a.index - b.index;
    if (ra === 1 && a.resolved.family !== b.resolved.family) return a.resolved.family < b.resolved.family ? -1 : 1;
    const d = a.resolved.perBase - b.resolved.perBase;
    return d !== 0 ? d : a.index - b.index;
  }

  const api = {
    parseNumber,
    parsePrice,
    parseUnitSpec,
    parseUnitPriceText,
    parseTitleQuantities,
    chooseTargetUnit,
    resolveProductUnitPrice,
    compareResolved,
    formatMoney,
    FAMILY_FALLBACK_LABEL,
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.PPU = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
