import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { JSDOM } from 'jsdom';

const root = new URL('../../', import.meta.url);
const tick = () => new Promise(resolve => setImmediate(resolve));

async function page(t, name, { stored = '{}', denyRead = false, denyWrite = false, clipboard, shared } = {}) {
  const html = await readFile(new URL(`app/templates/${name}.html`, root), 'utf8');
  const dom = new JSDOM(html, { url: 'https://example.test/', runScripts: 'outside-only' });
  t.after(() => dom.window.close());
  const { window } = dom;
  const errors = [];
  window.addEventListener('error', event => { errors.push(event.error); event.preventDefault(); });
  const storage = shared ?? { value: stored };
  Object.defineProperty(window, 'localStorage', { get() {
    if (denyRead) throw new window.DOMException('Storage blocked', 'SecurityError');
    return {
      getItem: () => storage.value,
      setItem: (_key, value) => {
        if (denyWrite) throw new window.DOMException('Storage full', 'QuotaExceededError');
        storage.value = value;
      },
    };
  } });
  Object.defineProperty(window.navigator, 'clipboard', { value: clipboard });
  try {
    window.eval(await readFile(new URL('app/static/learning_support.js', root), 'utf8'));
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
  }
  window.eval(await readFile(new URL(`app/static/${name}.js`, root), 'utf8'));
  const byId = id => window.document.getElementById(id);
  const choose = (id, value) => {
    byId(id).value = value;
    byId(id).dispatchEvent(new window.Event('change', { bubbles: true }));
  };
  t.after(() => assert.deepEqual(errors, [], 'page events must not throw'));
  return { window, byId, choose, get saved() { return storage.value; } };
}

for (const name of ['learn', 'learn_lab']) {
  for (const stored of ['null', '[]', '17', 'true', '"damaged"', '{bad json']) {
    test(`${name} recovers from saved shape ${stored}`, async t => {
      const p = await page(t, name, { stored });
      if (name === 'learn') {
        assert.equal(p.window.document.querySelectorAll('#checklist input').length, 5);
      } else {
        assert.match(p.byId('step-title').textContent, /^Step 1 of 3:/);
      }
    });
  }
}

test('dashboard accepts only boolean checklist entries and preserves valid progress', async t => {
  const p = await page(t, 'learn', { stored: '{"beginner":{"0":"false","1":true},"intermediate":null}' });
  const boxes = p.window.document.querySelectorAll('#checklist input');
  assert.equal(boxes[0].checked, false);
  assert.equal(boxes[1].checked, true);
  p.choose('track-select', 'intermediate');
  assert.equal(p.window.document.querySelectorAll('#checklist input:checked').length, 0);
});

for (const mode of ['read', 'write']) {
  test(`dashboard retains this-page progress when storage ${mode} is denied`, async t => {
    const p = await page(t, 'learn', { denyRead: mode === 'read', denyWrite: mode === 'write' });
    const box = p.window.document.querySelector('#checklist input');
    box.checked = true;
    box.dispatchEvent(new p.window.Event('change', { bubbles: true }));
    p.choose('track-select', 'intermediate');
    p.choose('track-select', 'beginner');
    assert.equal(p.window.document.querySelector('#checklist input').checked, true);
    assert.match(p.byId('progress-storage-status').textContent, /this page only/i);
    assert.equal(p.saved, '{}');
  });
  test(`lab retains each scenario step when storage ${mode} is denied`, async t => {
    const p = await page(t, 'learn_lab', { denyRead: mode === 'read', denyWrite: mode === 'write' });
    p.byId('next-step').click();
    p.choose('scenario-select', 'failing-ci');
    p.byId('next-step').click();
    p.byId('next-step').click();
    p.choose('scenario-select', 'first-pr');
    assert.match(p.byId('step-title').textContent, /^Step 2 of 3:/);
    p.byId('reset-step').click();
    assert.match(p.byId('step-title').textContent, /^Step 1 of 3:/);
    p.choose('scenario-select', 'failing-ci');
    assert.match(p.byId('step-title').textContent, /^Step 3 of 3:/);
    assert.match(p.byId('progress-storage-status').textContent, /this page only/i);
  });
}

test('normal progress writes preserve the existing storage format', async t => {
  const dashboard = await page(t, 'learn');
  const box = dashboard.window.document.querySelector('#checklist input');
  box.checked = true;
  box.dispatchEvent(new dashboard.window.Event('change'));
  assert.equal(JSON.parse(dashboard.saved).beginner['0'], true);
  assert.match(dashboard.byId('progress-storage-status').textContent, /saved in this browser/i);
  const lab = await page(t, 'learn_lab', { stored: '{"first-pr":1,"failing-ci":2}' });
  assert.match(lab.byId('step-title').textContent, /^Step 2 of 3:/);
  lab.byId('next-step').click();
  assert.equal(JSON.parse(lab.saved)['first-pr'], 2);
  assert.equal(JSON.parse(lab.saved)['failing-ci'], 2);
});

test('two dashboard pages preserve each other’s unrelated checklist edits', async t => {
  const shared = { value: '{}' };
  const first = await page(t, 'learn', { shared });
  const second = await page(t, 'learn', { shared });
  second.choose('track-select', 'intermediate');
  const check = (p, index) => {
    const box = p.window.document.querySelectorAll('#checklist input')[index];
    box.checked = true;
    box.dispatchEvent(new p.window.Event('change'));
  };
  check(first, 0);
  check(second, 1);
  check(first, 2);
  const saved = JSON.parse(shared.value);
  assert.equal(saved.beginner['0'], true);
  assert.equal(saved.beginner['2'], true);
  assert.equal(saved.intermediate['1'], true);
});

test('two lab pages preserve each other’s unrelated scenario progress', async t => {
  const shared = { value: '{}' };
  const first = await page(t, 'learn_lab', { shared });
  const second = await page(t, 'learn_lab', { shared });
  second.choose('scenario-select', 'failing-ci');
  first.byId('next-step').click();
  second.byId('next-step').click();
  assert.equal(JSON.parse(shared.value)['first-pr'], 1);
  assert.equal(JSON.parse(shared.value)['failing-ci'], 1);
});

for (const button of ['copy-command', 'copy-output']) {
  for (const mode of ['missing', 'denied']) {
    test(`${button} offers exact manual-copy text when clipboard is ${mode}`, async t => {
      const p = await page(t, 'learn_lab', { clipboard: mode === 'missing' ? undefined : {
        writeText: async () => { throw new Error('Permission denied'); },
      } });
      const expected = button === 'copy-command'
        ? p.byId('command-box').textContent.replace(/^\$\s*/, '')
        : p.byId('output-box').textContent;
      p.byId(button).click();
      await tick();
      assert.equal(p.byId('manual-copy').hidden, false);
      const field = p.byId('copy-text');
      assert.equal(field.value, expected);
      assert.equal(field.selectionStart, 0);
      assert.equal(field.selectionEnd, expected.length);
      assert.equal(p.window.document.activeElement, field);
      assert.match(p.byId('copy-status').textContent, /copy manually/i);
      assert.doesNotMatch(p.byId('copy-status').textContent, /^Copied/);
    });
  }
  test(`${button} confirms only a successful clipboard write`, async t => {
    const writes = [];
    const p = await page(t, 'learn_lab', { clipboard: { writeText: async text => writes.push(text) } });
    p.byId(button).click();
    await tick();
    assert.equal(writes.length, 1);
    assert.equal(writes[0].startsWith('$ '), false);
    assert.match(p.byId('copy-status').textContent, /^Copied/);
    assert.equal(p.byId('manual-copy').hidden, true);
  });
}

test('a late clipboard result cannot attach old feedback to the next step', async t => {
  let reject;
  const pending = new Promise((_resolve, no) => { reject = no; });
  const p = await page(t, 'learn_lab', { clipboard: { writeText: () => pending } });
  p.byId('copy-command').click();
  p.byId('next-step').click();
  reject(new Error('Permission denied'));
  await tick();
  assert.match(p.byId('step-title').textContent, /^Step 2 of 3:/);
  assert.equal(p.byId('manual-copy').hidden, true);
  assert.equal(p.byId('copy-status').textContent, '');
});
