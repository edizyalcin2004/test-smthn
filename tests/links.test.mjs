import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { HOME, START, edges, hello, message, where } from '../src/links.js';

test('Doybi screens stay in the app', () => {
  for (const u of [START, START + '#compare/68', START + 'index.html?x=1#home', 'about:blank']) assert.equal(where(u), 'stay', u);
});

test('platforms and stores open outside', () => {
  for (const u of ['https://www.yemeksepeti.com/restaurant/abc', 'https://tgoyemek.com/x', 'https://www.gratis.com/p-1', HOME + '/privacy', 'mailto:a@b.co'])
    assert.equal(where(u), 'open', u);
});

test('look-alikes and odd schemes are not trusted', () => {
  assert.equal(where(HOME + '.evil.com/web/app/'), 'open');            // shown by the browser, never inside Doybi
  assert.equal(where('https://pryce-backend-production.up.railway.app@evil.com/web/app/'), 'block');
  for (const u of ['http://pryce-backend-production.up.railway.app/web/app/', 'javascript:alert(1)', 'file:///etc/hosts', 'intent://x#Intent;end', '', null])
    assert.equal(where(u), 'block', String(u));
});

test('messages count only from Doybi pages', () => {
  assert.deepEqual(message(START, '{"t":"copy","text":"KOD100"}'), { t: 'copy', text: 'KOD100' });
  assert.deepEqual(message(START + '#deals', '{"t":"buzz","x":1}'), { t: 'buzz' });
  for (const [u, d] of [['https://evil.com/', '{"t":"copy","text":"x"}'], [START, 'no json'], [START, '{"t":"open"}'], [START, '{"t":"copy","text":5}'], ['about:blank', '{"t":"ready"}'], [START, 'null']])
    assert.equal(message(u, d), null, u + d);
});

test('the page is told the phone and its edges', () => {
  const window = {}; new Function('window', hello({ os: 'ios', version: '1.0.0', top: 59, bottom: 34 }))(window);
  assert.deepEqual(window.DOYBI_PHONE, { os: 'ios', version: '1.0.0', top: 59, bottom: 34 });
  let told = 0; new Function('window', 'dispatchEvent', 'Event', edges({ top: 0, bottom: 21 }))(window, () => { told += 1; }, class {});
  assert.equal(window.DOYBI_PHONE.bottom, 21); assert.equal(told, 1);
});

test('app.json and package.json carry the same version', () => {
  const [a, p] = ['app.json', 'package.json'].map((f) => JSON.parse(readFileSync(new URL('../' + f, import.meta.url))));
  assert.equal(a.expo.version, p.version);
});

test('the Android app asks for nothing it does not need', () => {
  const { android } = JSON.parse(readFileSync(new URL('../app.json', import.meta.url))).expo;
  for (const p of ['READ_EXTERNAL_STORAGE', 'WRITE_EXTERNAL_STORAGE', 'SYSTEM_ALERT_WINDOW']) assert.ok(android.blockedPermissions.includes('android.permission.' + p), p);
});
