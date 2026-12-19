import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';

// Exercise the same classic scripts loaded by both the sandbox and standalone page.
const context = {};
for (const script of ['fretboard', 'theory', 'caged', 'drills']) {
  const path = new URL('../../../assets/xianjian-' + script + '.js', import.meta.url);
  runInNewContext(readFileSync(path, 'utf8'), context);
}
const tuning = [40, 45, 50, 55, 59, 64];
const music = context.createPracticeTheory(tuning);
const degrees = [
  [0, 4, 7],
  [0, 3, 7],
  [0, 4, 7, 10],
  [0, 4, 7, 11],
  [0, 3, 7, 10],
];
const patterns = [
  [0, 2, 4, 5, 7, 9, 11],
  [0, 2, 3, 5, 7, 8, 10],
  [0, 2, 4, 7, 9],
  [0, 3, 5, 7, 10],
  [0, 2, 4, 5, 7, 9, 10],
  [0, 2, 3, 5, 7, 9, 10],
];
function verify(p) {
  assert.ok(p.f >= 0 && p.f <= 20);
  assert.equal(p.midi, tuning[p.i] + p.f);
  assert.equal(p.midi % 12, p.pc);
  const [, name, accidental, octave] = music.pitch(p).match(/^([A-G])([♭♯]*)([0-9]+)$/);
  const natural = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  const delta = accidental.length * (accidental.includes('♯') ? 1 : -1);
  assert.equal(12 * (Number(octave) + 1) + natural[name] + delta, p.midi);
}
test('Each CAGED grip contains the requested chord. Three-string sevenths omit only the fifth', () => {
  for (let k = 0; k < 12; k++)
    for (const [q, expected] of degrees.entries()) {
      const shapes = music.five(k, q);
      assert.equal(new Set(shapes.map((g) => g.shape.id)).size, 5);
      for (const [index, g] of shapes.entries()) {
        const small = music.makeGrip(g.shape, g.offset, q, true);
        assert.equal(small.points.length, 3);
        for (const grip of [g, small]) {
          for (const p of grip.points) {
            verify(p);
            assert.equal((p.midi - k) % 12, expected[p.role]);
          }
          const actual = [...new Set(grip.points.map((p) => (p.midi - k) % 12))].sort((a, b) => a - b);
          assert.deepEqual(
            actual,
            expected.filter((n) => !(grip.small && q > 1 && n === 7)),
          );
        }
        const next = shapes[index + 1] || music.makeGrip(shapes[0].shape, shapes[0].offset + 12, q);
        assert.ok(g.offset < next.offset && next.hi <= 20);
        const shared = music.common(g, next);
        if (!shared.length) assert.ok(music.commonPitch({ base: g, next }).every((p) => p.pc === k));
        for (let other = 0; other < 5; other++)
          if (q !== other) {
            const target = music.makeGrip(g.shape, g.offset, other);
            assert.ok(music.changeList(g, target).length);
            assert.notEqual(music.seq(g).join(), music.seq(target).join());
          }
      }
    }
});
test('A-shape C to Cm moves only string 2. C7 exposes B-flat outside major', () => {
  const a = (q) => music.five(0, q).find((g) => g.shape.id === 'A');
  assert.equal(music.seq(a(0)).join(' '), '× 3 5 5 5 3');
  assert.equal(music.seq(a(1)).join(' '), '× 3 5 5 4 3');
  assert.equal(music.common(a(0), a(1)).length, 4);
  assert.equal(music.changeList(a(0), a(1))[0].note, 'E → E♭');
  assert.equal(
    music
      .scalePositions(a(2), 0)
      .out.map((n) => n.note)
      .join(),
    'B♭',
  );
  assert.equal(music.scalePositions(a(2), 4).out.length, 0);
});
test('All 1800 overlays preserve chord tones and play exactly one ascending octave', () => {
  for (let k = 0; k < 12; k++)
    for (let q = 0; q < 5; q++)
      for (const g of music.five(k, q)) {
        for (const [idx, steps] of patterns.entries()) {
          const { line, cells, out } = music.scalePositions(g, idx);
          assert.deepEqual(
            Array.from(line, (p) => p.midi - line[0].midi),
            [...steps, 12],
          );
          for (const p of cells) {
            verify(p);
            assert.equal(p.inScale, steps.includes((p.midi - k) % 12));
            assert.ok(p.inScale || p.role >= 0);
          }
          assert.ok(g.points.every((p) => cells.some((c) => c.id === p.id && c.role === p.role)));
          if (idx === music.qualities[q].fit) assert.equal(out.length, 0);
        }
      }
});
test('Triads on four string groups preserve stacking, intervals, and the correct bass in every inversion', () => {
  const expected = [
    [0, 4, 7],
    [0, 3, 7],
    [0, 3, 6],
    [0, 4, 8],
  ];
  for (let k = 0; k < 12; k++)
    for (let q = 0; q < 4; q++)
      for (let group = 0; group < 4; group++)
        for (let inv = 0; inv < 3; inv++) {
          const grip = music.triad(k, q, group, inv);
          assert.equal(grip.points.length, 3);
          for (const [i, p] of grip.points.entries()) {
            verify(p);
            assert.equal(p.i, 3 - group + i);
            assert.equal(p.role, (inv + i) % 3);
            assert.equal((p.midi - k) % 12, expected[q][p.role]);
            if (i) assert.ok(grip.points[i - 1].midi < p.midi);
          }
        }
  assert.deepEqual(
    [0, 1, 2].map((inv) =>
      music
        .triad(0, 0, 0, inv)
        .points.map((p) => p.f)
        .join('-'),
    ),
    ['5-5-3', '9-8-8', '12-13-12'],
  );
  assert.equal(music.triad(0, 1, 0, 1).sym, 'Cm/E♭');
  assert.equal(
    music
      .triad(0, 0, 1, 0)
      .points.map((p) => p.f)
      .join('-'),
    '10-9-8',
  );
});
test('Random questions on every single string and on the full neck are solvable without repeating a prompt', () => {
  for (const low of [0, 3, 5, 7, 10, 12, 15])
    for (const high of [low + 5, 20]) {
      for (let string = 0; string <= 6; string++)
        for (const naturals of [true, false]) {
          const pool = music.fretPoints(low, high, string);
          let previous;
          for (const sample of [0, 0, 0.5, 0.9999, 0.9999]) {
            const { pc, example, targets } = music.question(pool, naturals, previous, () => sample);
            assert.notEqual(pc, previous);
            assert.ok(targets.includes(example));
            assert.equal(targets.length, pool.filter((p) => p.pc === pc).length);
            for (const p of targets) {
              assert.ok(p.f >= low && p.f <= high);
              assert.ok(!string || 6 - p.i === string);
              if (naturals) assert.match(p.note, /^[A-G]$/);
            }
            previous = pc;
          }
        }
    }
});
test('Interval targets distinguish unisons, octaves, descending intervals and out-of-range notes', () => {
  const pool = music.fretPoints();
  assert.equal(pool.length, 126);
  for (const start of pool)
    for (let d = -12; d <= 12; d++) {
      const targets = music.intervalTargets(pool, start, d);
      assert.equal(targets.length, pool.filter((p) => p.midi === start.midi + d).length);
      for (const p of targets) {
        verify(p);
        assert.equal(p.midi - start.midi, d);
      }
    }
  assert.equal(music.distance(0), '纯一度');
  assert.equal(music.distance(-12), '纯八度');
  assert.equal(music.distance(16), '1 个八度 + 大三度');
  const c = pool.find((p) => p.midi === 60);
  assert.equal(music.pitch(music.intervalTargets(pool, c, -4)[0]), 'A♭3');
  const a = pool.find((p) => p.midi === 57);
  assert.equal(music.pitch(music.intervalTargets(pool, a, 4)[0]), 'C♯4');
});

// Test drill transitions independently of DOM layout and sample playback.
function exercise(mode) {
  const panels = new Map();
  const empty = () => '';
  let controller;
  const ui = {
    theory: music,
    el(key) {
      if (!panels.has(key)) panels.set(key, { innerHTML: '' });
      return panels.get(key);
    },
    board(cells) {
      ui.cells = cells;
    },
    play(kind, steps) {
      ui.playback = { kind, steps };
    },
    tap() {
      controller.render();
    },
    update() {
      controller.render();
    },
    pill: empty,
    strip: empty,
    tools: empty,
    btn: empty,
    audioBtn: empty,
    select: empty,
    option: empty,
    sign: empty,
    rootSelect: empty,
    labels: empty,
    mini: empty,
    toneList: empty,
    digits: empty,
    range: empty,
  };
  controller = mode === 'caged' ? context.createCaged(ui) : context.createDrills(ui)[mode];
  controller.render();
  return { ui, controller };
}
test('A revealed or retried random question cannot receive first-try credit or score twice', () => {
  const { controller: c, ui } = exercise('find');
  c.click({ task: '2' });
  const answer = ui.cells[0];
  assert.equal(answer.hidden, true);
  c.click({ answer: String((answer.pc + 1) % 12) });
  c.click({ answer: String(answer.pc) });
  assert.match(ui.el('details').innerHTML, /一次答对 <b>0/);
  assert.ok(!ui.cells[0].hidden);
  c.click({ act: 'next' });
  c.click({ answer: String(ui.cells[0].pc) });
  c.tap(ui.cells[0]);
  assert.match(ui.el('details').innerHTML, /本轮 <b>2/);
  assert.match(ui.el('details').innerHTML, /连续答对 <b>1/);
  c.click({ act: 'next' });
  c.click({ act: 'show' });
  assert.match(ui.el('details').innerHTML, /连续答对 <b>0/);
  assert.match(ui.el('details').innerHTML, /一次答对 <b>1/);
  c.click({ act: 'reset' });
  assert.match(ui.el('details').innerHTML, /本轮 <b>0/);
});
test('Finding every occurrence counts unique frets and stays within the chosen range', () => {
  const { ui, controller: c } = exercise('find');
  c.click({ task: '1' });
  c.change('string', 5);
  c.change('window', 7);
  c.click({ act: 'hint' });
  const pc = ui.playback.steps[0].points[0].pc;
  const answer = ui.cells.filter((p) => p.pc === pc);
  assert.ok(answer.every((p) => p.i === 1));
  for (const p of answer) c.tap(p);
  assert.match(ui.el('details').innerHTML, /一次答对 <b>1/);
  assert.ok(ui.cells.every((p) => p.blank || p.pc === pc));
});
test('Two-point measurement awaits both taps, supports swapping and can restart', () => {
  const { ui, controller: c } = exercise('interval');
  const point = (i, f) => ui.cells.find((p) => p.i === i && p.f === f);
  c.click({ task: '1' });
  assert.ok(!ui.cells.some((p) => p.flag));
  c.tap(point(3, 5));
  assert.equal(point(3, 5).flag, '起音');
  c.tap(point(4, 1));
  assert.match(ui.el('cap').innerHTML, /纯一度/);
  c.tap(point(1, 3));
  c.tap(point(3, 5));
  assert.match(ui.el('cap').innerHTML, /上行 · 12/);
  c.click({ act: 'swap' });
  assert.match(ui.el('cap').innerHTML, /下行 · 12/);
  c.click({ act: 'restart' });
  assert.ok(!ui.cells.some((p) => p.flag));
  c.click({ task: '0' });
  c.click({ direction: '1' });
  c.tap(point(0, 0));
  assert.match(ui.el('details').innerHTML, /超出/);
});
test('CAGED keeps root and shape across compare, scale, bridge and recall', () => {
  const { ui, controller: c } = exercise('caged');
  c.change('other', 2);
  c.click({ act: 'swap' });
  c.click({ view: 'scale' });
  c.change('scale', 0);
  assert.ok(ui.cells.some((p) => p.note === 'B♭' && p.cls.includes('off')));
  c.click({ view: 'link' });
  c.click({ act: 'two' });
  assert.equal(ui.playback.steps.length, 2);
  c.click({ view: 'quiz' });
  assert.ok(ui.cells.every((p) => p.hidden));
  for (const p of ui.cells.filter((p) => p.role === 0)) c.tap(p);
  assert.ok(ui.cells.every((p) => !p.hidden));
  c.click({ view: 'learn' });
  c.click({ display: 'small' });
  assert.deepEqual(
    Array.from(ui.cells, (p) => p.role),
    [0, 3, 1],
  );
});
