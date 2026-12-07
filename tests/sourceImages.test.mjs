import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const source = readFileSync(new URL('../src/lib/sourceImages.js', import.meta.url), 'utf8');
const { sourceImageUrl, restaurantImage } = await import('data:text/javascript;base64,' + Buffer.from(source).toString('base64'));
test('source photos preserve real URLs and reject ambiguous or disabled sources', () => {
  assert.equal(sourceImageUrl('https://cdn.tgoapps.com/item.jpg'), 'https://cdn.tgoapps.com/item.jpg');
  for (const value of [null, '/Files/Product/a.jpg', 'http://example.com/a.jpg', 'javascript:alert(1)', 'https://user:pass@example.com/a.jpg', 'https://cdn.getiryemek.com/a.jpg']) assert.equal(sourceImageUrl(value), null);
  assert.equal(sourceImageUrl('https://www.rossmann.com.tr/a.jpg', ['www.rossmann.com.tr']), null);
});
test('restaurant artwork comes from its own logo or menu only', () => {
  assert.equal(restaurantImage({ logo_url: 'https://example.com/logo.png', menu_items: [{ image_url: 'https://example.com/food.jpg' }] }), 'https://example.com/logo.png');
  assert.equal(restaurantImage({ menu_items: [{ image_url: '/unknown.jpg' }, { image_url: 'https://example.com/food.jpg' }] }), 'https://example.com/food.jpg');
  assert.equal(restaurantImage({}), null);
});
