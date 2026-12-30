const test = require('node:test');
const assert = require('node:assert/strict');
const P = require('../src/unitprice.js');

const near = (a, b, eps = 1e-6) => assert.ok(Math.abs(a - b) < eps, `${a} ≈ ${b}`);

test('parseNumber handles locales', () => {
  assert.equal(P.parseNumber('12.95'), 12.95);
  assert.equal(P.parseNumber('0,04'), 0.04);
  assert.equal(P.parseNumber('1,234.56'), 1234.56);
  assert.equal(P.parseNumber('1.234,56'), 1234.56);
  assert.equal(P.parseNumber('1,234'), 1234);
});

test('parsePrice: symbol before and after', () => {
  assert.deepEqual(P.parsePrice('£12.95'), { value: 12.95, currency: '£' });
  assert.deepEqual(P.parsePrice('12,95 €'), { value: 12.95, currency: '€' });
  assert.deepEqual(P.parsePrice('$1,299.00'), { value: 1299, currency: '$' });
});

test('parseUnitPriceText: Amazon formats', () => {
  let u = P.parseUnitPriceText('(£0.04/count)');
  assert.equal(u.family, 'count'); near(u.perBase, 0.04); assert.equal(u.label, 'count');

  u = P.parseUnitPriceText('£9.99 (£0.08 / count) RRP: £13.99');
  near(u.perBase, 0.08);

  u = P.parseUnitPriceText('£9.99 (£3.17 / 100 g)');
  assert.equal(u.family, 'mass'); near(u.perBase, 0.0317); assert.equal(u.label, '100 g');

  u = P.parseUnitPriceText('($0.50/Ounce)');
  assert.equal(u.family, 'mass'); near(u.perBase, 0.5 / 28.349523125);

  u = P.parseUnitPriceText('($0.21/Fl Oz)');
  assert.equal(u.family, 'volume');

  u = P.parseUnitPriceText('12,95 € (0,04 €/Stück)');
  assert.equal(u.family, 'count'); near(u.perBase, 0.04);

  u = P.parseUnitPriceText('(1,23 €/kg)');
  assert.equal(u.family, 'mass'); near(u.perBase, 0.00123);

  assert.equal(P.parseUnitPriceText('£12.95 RRP: £16.99'), null);
});

test('parseTitleQuantities: supplements from the screenshot', () => {
  let q = P.parseTitleQuantities('Vitamin K2 MK7 200mcg 1 Year Supply - Vegan Menaquinone-7 365 Tablets');
  assert.equal(q.count, 365); assert.equal(q.mass, null);

  q = P.parseTitleQuantities('EVO NUTRITION Vitamin K2 MK-7 200mcg | 365 Vegetarian and Vegan Tablets (not Capsules) | 1-A-Day');
  assert.equal(q.count, 365);

  q = P.parseTitleQuantities('Vitamin K2 MK7 600mcg by NutriZing - 90 Capsules - Fermented Natto Based Vegan Vitamin K');
  assert.equal(q.count, 90);

  q = P.parseTitleQuantities('Pure Creatine Monohydrate Powder - 315g (90 Servings)');
  near(q.mass, 315); assert.equal(q.servings, 90); assert.equal(q.count, null);

  q = P.parseTitleQuantities('Vitamin D3 4000 IU & K2 100µg Tablets');
  assert.equal(q.count, null, 'dosage must not be taken as a count');
});

test('parseTitleQuantities: multipacks and volumes', () => {
  assert.equal(P.parseTitleQuantities('Vitamin C 60 Capsules (Pack of 3)').count, 180);
  near(P.parseTitleQuantities('Sparkling Water 6 x 330 ml').volume, 1980);
  near(P.parseTitleQuantities('Olive Oil 1L').volume, 1000);
  near(P.parseTitleQuantities('Protein Powder 2.27kg').mass, 2270);
  assert.equal(P.parseTitleQuantities('Coffee Pods 2 x 50 pods').count, 100);
});

test('chooseTargetUnit picks the dominant family and label', () => {
  const ups = ['(£0.04/count)', '(£0.03/count)', '(£3.17 / 100 g)', '(£0.18/count)'].map(P.parseUnitPriceText);
  assert.deepEqual(P.chooseTargetUnit(ups), { family: 'count', label: 'count', baseQty: 1 });
});

test('resolve: Amazon, converted, calculated, incomparable', () => {
  const target = { family: 'count', label: 'count', baseQty: 1 };
  let r = P.resolveProductUnitPrice({ price: 12.95, currency: '£', unitPrice: P.parseUnitPriceText('(£0.04/count)'), title: '' }, target);
  assert.equal(r.source, 'amazon'); near(r.value, 0.04);

  r = P.resolveProductUnitPrice({ price: 9.99, currency: '£', unitPrice: P.parseUnitPriceText('(£3.00/100 count)'), title: '' }, target);
  assert.equal(r.source, 'converted'); near(r.value, 0.03);

  r = P.resolveProductUnitPrice({ price: 16.6, currency: '£', unitPrice: null, title: 'NutriZing - 90 Capsules' }, target);
  assert.equal(r.source, 'calculated'); near(r.value, 16.6 / 90);

  r = P.resolveProductUnitPrice({ price: 9.99, currency: '£', unitPrice: P.parseUnitPriceText('(£3.17 / 100 g)'), title: 'Creatine 315g' }, target);
  assert.equal(r.otherFamily, true);

  const mass = { family: 'mass', label: 'kg', baseQty: 1000 };
  r = P.resolveProductUnitPrice({ price: 20, currency: '£', unitPrice: P.parseUnitPriceText('(£2.00/100 g)'), title: '' }, mass);
  assert.equal(r.source, 'converted'); near(r.value, 20);
});

test('compareResolved orders cheapest first, others then unknowns', () => {
  const t = { family: 'count', label: 'count', baseQty: 1 };
  const items = [
    { index: 0, resolved: null },
    { index: 1, resolved: { family: 'mass', perBase: 0.01 } },
    { index: 2, resolved: { family: 'count', perBase: 0.18 } },
    { index: 3, resolved: { family: 'count', perBase: 0.03 } },
  ];
  const order = items.slice().sort((a, b) => P.compareResolved(a, b, t.family)).map((i) => i.index);
  assert.deepEqual(order, [3, 2, 1, 0]);
});

test('formatMoney', () => {
  assert.equal(P.formatMoney(0.0356, '£'), '£0.036');
  assert.equal(P.formatMoney(12.5, '£'), '£12.50');
  assert.equal(P.formatMoney(0.04, '€'), '0,04 €');
  assert.equal(P.formatMoney(0.02, '£'), '£0.02');
  assert.equal(P.formatMoney(0.005, '£'), '£0.005');
  assert.equal(P.formatMoney(0.0306, '£'), '£0.031');
  assert.equal(P.formatMoney(1, '£'), '£1.00');
});
