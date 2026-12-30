import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';

const script = readFileSync(new URL('../../../assets/xianjian-caged-progress.js', import.meta.url), 'utf8');
const key = 'xianjian:caged:v1';
const course = {
  ids: ['1.1', '9.3'],
  levels: ['new', 'seen', 'guided', 'alone', 'transfer'],
  types: { name: 'name', mixed: 'mixed' },
};
const first = { lesson: '1.1', level: 3 };
const last = { lesson: '9.3', level: 1 };
const recipe = { type: 'name', seed: 42 };
const miss = { recipe, missed: true };
const empty = { last: '1.1', levels: {}, misses: [], version: 5 };

function player({ storage, locks } = {}) {
  const handlers = {};
  const out = [];
  const window = { addEventListener: (event, fn) => (handlers[event] = fn) };
  window.parent = storage ? window : { postMessage: (data) => out.push(data) };
  const context = { window, localStorage: storage, navigator: { locks } };
  runInNewContext(script, context);
  const store = context.createCagedProgress(course, () => {});
  return {
    update: store.update,
    state: () => JSON.parse(JSON.stringify(store.current())),
    receive: (type, fields, source = window.parent) => handlers.message({ source, data: { type, ...fields } }),
    handlers,
    out,
  };
}

test('Stale tabs edit only their lesson and question, even before storage events arrive', () => {
  const storage = new Map();
  const env = { storage: { getItem: (k) => storage.get(k), setItem: (k, v) => storage.set(k, v) } };
  const a = player(env),
    b = player(env);
  a.update(first);
  b.update(last);
  b.update(miss);
  a.update({ lesson: '1.1', level: 1 });
  assert.deepEqual(a.state().levels, { 1.1: 3, 9.3: 1 });
  assert.deepEqual(a.state().misses, [recipe]);
  b.update({ recipe, missed: false });
  a.update(last);
  assert.deepEqual(a.state().misses, []);
  a.update(miss);
  b.update({ reset: true });
  a.update(last);
  assert.deepEqual(JSON.parse(storage.get(key)), { ...empty, last: '9.3', levels: { 9.3: 1 } });
  b.handlers.storage({ key });
  assert.deepEqual(a.state(), b.state());
  storage.clear();
  b.handlers.storage({ key: null });
  assert.deepEqual(b.state(), empty);
});

test('Concurrent standalone updates use the latest record when granted the lock', () => {
  const writes = [];
  let raw = null;
  const env = {
    storage: { getItem: () => raw, setItem: (_, data) => (raw = data) },
    locks: {
      request: async (id, commit) => {
        assert.equal(id, key);
        writes.push(commit);
      },
    },
  };
  const a = player(env),
    b = player(env);
  a.update(first);
  b.update(last);
  b.update(miss);
  assert.equal(writes.length, 2);
  writes.forEach((commit) => commit());
  a.handlers.focus();
  assert.deepEqual(a.state().levels, { 1.1: 3, 9.3: 1 });
  assert.deepEqual(a.state().misses, [recipe]);
});

test('An iframe rebases conflicting batches and waits for a queued reset before closing', () => {
  const p = player();
  assert.equal(p.out.shift().type, 'xianjian:progress-read');
  p.update(last);
  p.receive('xianjian:progress', { data: null }, {});
  assert.equal(p.out.length, 0);
  p.receive('xianjian:progress', { data: null });
  assert.equal(p.out.shift().base, null);
  p.update(miss);
  const other = JSON.stringify({ ...empty, levels: { 1.1: 3 } });
  p.receive('xianjian:progress-result', { saved: false, data: other });
  const retry = p.out.shift();
  assert.equal(retry.base, other);
  assert.deepEqual(JSON.parse(retry.data).levels, { 1.1: 3, 9.3: 1 });
  assert.deepEqual(JSON.parse(retry.data).misses, [recipe]);
  p.update({ reset: true });
  p.receive('xianjian:close');
  assert.equal(p.out.length, 0);
  p.receive('xianjian:progress-result', { saved: true, data: retry.data });
  const clear = p.out.shift();
  assert.equal(clear.base, retry.data);
  assert.deepEqual(JSON.parse(clear.data), empty);
  assert.equal(p.out.length, 0);
  p.receive('xianjian:progress-result', { saved: true, data: clear.data });
  assert.equal(p.out.shift().type, 'xianjian:closed');
  p.receive('xianjian:progress', { data: other });
  assert.deepEqual(p.state().levels, { 1.1: 3 });
});

test('Blocked storage preserves this session, including edits made before the first reply', () => {
  const frame = player();
  frame.update(first);
  frame.receive('xianjian:progress', { unavailable: true });
  assert.equal(frame.state().levels['1.1'], 3);
  const tab = player({
    storage: {
      getItem() {
        throw new Error('blocked');
      },
    },
  });
  tab.update(first);
  for (const p of [tab, frame]) {
    p.update(miss);
    assert.deepEqual(p.state(), { ...empty, levels: { 1.1: 3 }, misses: [recipe] });
    p.update({ reset: true });
    assert.deepEqual(p.state(), empty);
  }
});

test('Rebasing preserves legacy mixed questions and the latest 40 valid misses', () => {
  for (const version of [undefined, 1, 2, 3, 4, 5]) {
    const misses = Array.from({ length: 42 }, (_, seed) => ({ type: 'mixed', seed }));
    misses.push({ type: 'invalid', seed: 50 }, { type: 'name', seed: 'invalid' });
    let raw = JSON.stringify({ ...empty, version, misses });
    const p = player({ storage: { getItem: () => raw, setItem: (_, value) => (raw = value) } });
    p.update(last);
    p.update(first);
    const saved = JSON.parse(raw);
    assert.equal(saved.version, 5);
    assert.equal(saved.misses.length, 40);
    assert.equal(saved.misses[0].seed, 2);
    assert.equal(saved.misses[0].legacy, version === 5 ? undefined : version >= 2 ? version : true);
  }
});
