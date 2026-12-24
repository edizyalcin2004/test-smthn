import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const load = async (name) => import('data:text/javascript;base64,' + Buffer.from(readFileSync(new URL('../src/lib/' + name + '.js', import.meta.url), 'utf8')).toString('base64'));
const { compareDrugstoreBasket, eligiblePrice, cardNote, productOffers: offersOf } = await load('drugstoreBasket');
const { menuSections } = await load('menuSections');
const now = Date.parse('2026-12-07T12:00:00Z');
const offer = (store, price, extra = {}) => ({ store, price, in_stock: true, scraped_at: '2026-12-07T10:00:00Z', ...extra });
test('split basket selects each minimum, single-store totals cover the entire basket with quantities', () => {
  const items = [{ barcode: '1', offers: [offer('gratis', 10), offer('rossmann', 20)] }, { barcode: '2', offers: [offer('gratis', 30), offer('rossmann', 5)] }];
  const r = compareDrugstoreBasket(items, { 1: 2, 2: 3 }, [], now);
  assert.equal(r.splitCents, 3500);
  assert.equal(r.stores[0].store, 'rossmann');
  assert.equal(r.stores[0].cents, 5500);
  assert.equal(r.stores[1].cents, 11000);
  assert.equal(r.stores.find(s => s.store === 'watsons').cents, null);
});
test('member prices are opt-in, unavailable and stale offers cannot win', () => {
  const member = offer('gratis', 20, { member_price: 9 });
  assert.equal(eligiblePrice(member, [], now).cents, 2000);
  assert.equal(eligiblePrice(member, ['gratis'], now).cents, 900);
  for (const extra of [{ in_stock: false }, { in_stock: null }, { scraped_at: null }, { scraped_at: '2026-11-01' }, { scraped_at: '2027-01-01' }, { price: 0 }]) assert.equal(eligiblePrice(offer('gratis', 20, extra), [], now), null);
});
test('missing catalog items block totals instead of silently shrinking baskets', () => {
  const r = compareDrugstoreBasket([{ barcode: '1', offers: [offer('gratis', 10)] }], { 1: 1, 2: 1 }, [], now);
  assert.equal(r.splitCents, null); assert.equal(r.stores.every(s => !s.complete), true);
  assert.equal(compareDrugstoreBasket([], {}, [], now).splitCents, null);
});
test('menus lead, drinks follow, source item order is stable inside categories', () => {
  const list = [{ id: 1, category: 'İçecekler' }, { id: 2, category: 'Burgerler' }, { id: 3, category: 'Coca-Cola Fırsat Menüleri' }, { id: 4, category: 'Menüler' }, { id: 5, category: 'Tatlılar' }, { id: 6, category: 'Menüler' }];
  const sections = menuSections(list);
  assert.deepEqual(sections.map(s => s.cat), ['Coca-Cola Fırsat Menüleri', 'Menüler', 'Burgerler', 'Tatlılar', 'İçecekler']);
  assert.deepEqual(sections[1].items.map(i => i.id), [4, 6]);
});
test('product cards list fresh store prices; best badge only for a strict minimum across 2+ stores', async () => {
  const { productOffers } = await load('drugstoreBasket');
  const item = { offers: [offer('gratis', 30, { member_price: 25 }), offer('rossmann', 40), offer('watsons', 20, { in_stock: false })] };
  const rows = productOffers(item, [], now);
  assert.deepEqual(rows.map((r) => r.store), ['gratis', 'rossmann']);
  assert.equal(rows[0].best, true); assert.equal(rows[1].best, undefined);
  assert.equal(rows[0].cardCents, 2500);
  const carded = productOffers(item, ['gratis'], now);
  assert.equal(carded[0].cents, 2500); assert.equal(carded[0].cardCents, null);
  assert.equal(productOffers({ offers: [offer('gratis', 10)] }, [], now)[0].best, undefined);
  assert.equal(productOffers({ offers: [offer('gratis', 10), offer('rossmann', 10)] }, [], now).some((r) => r.best), false);
});
test('basket cards: best only when 2+ complete stores and a strict minimum', async () => {
  const { basketCards } = await load('drugstoreBasket');
  const items = [{ barcode: '1', offers: [offer('gratis', 10), offer('rossmann', 20)] }];
  const cards = basketCards(compareDrugstoreBasket(items, { 1: 1 }, [], now));
  assert.equal(cards[0].store, 'gratis'); assert.equal(cards[0].best, true);
  assert.equal(cards.filter((c) => c.best).length, 1);
  const solo = basketCards(compareDrugstoreBasket([{ barcode: '1', offers: [offer('gratis', 10)] }], { 1: 1 }, [], now));
  assert.equal(solo.some((c) => c.best), false);
});
test('Watsons stays a base price that can win, and always carries the card note; other stores never do', () => {
  const rows = offersOf({ offers: [offer('watsons', 20), offer('gratis', 30)] }, [], now);
  assert.equal(rows[0].store, 'watsons'); assert.equal(rows[0].member, false); assert.equal(rows[0].best, true);
  assert.equal(cardNote('watsons'), 'Watsons kart gerekebilir');
  for (const s of ['gratis', 'rossmann', 'migros']) assert.equal(cardNote(s), null);
});
