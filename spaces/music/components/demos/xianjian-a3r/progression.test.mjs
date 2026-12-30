import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';

const context = {};
for (const file of ['fretboard', 'caged-chords', 'caged-music', 'caged-progression', 'caged-jam']) {
  runInNewContext(
    readFileSync(new URL('../../../assets/xianjian-' + file + '.js', import.meta.url), 'utf8'),
    context,
  );
}
const tuning = [40, 45, 50, 55, 59, 64];
const music = context.createCagedMusic({
  tuning,
  names: 'C C♯ D D♯ E F F♯ G G♯ A A♯ B'.split(' '),
  shapes: {
    C: [-1, 3, 2, 0, 1, 0],
    A: [-1, 0, 2, 2, 2, 0],
    G: [3, 2, 0, 0, 0, 3],
    E: [0, 2, 2, 1, 0, 0],
    D: [-1, -1, 0, 2, 3, 2],
  },
});
const progression = context.createCagedProgression(music);
const byKey = new Map(music.points.map((p) => [p.key, p]));
const jam = context.createCagedJam(music, { byKey });
const defaults = context.cagedJamDefaults;

test('Local voicings fit one window and movement includes the return to I in every key', () => {
  for (let pc = 0; pc < 12; pc++)
    for (const strings of ['321', '432', '543', '654']) {
      const routes = progression.positions(pc, strings);
      assert.ok(routes.length);
      const windows = new Set();
      for (const { chords, cost, min, max } of routes) {
        assert.ok(max - min < 6);
        assert.ok(!windows.has(min + '-' + max));
        windows.add(min + '-' + max);
        assert.ok(cost >= routes[0].cost);
        let sum = 0,
          prev = chords.at(-1);
        for (const c of chords) {
          assert.equal(c.strings, strings);
          assert.deepEqual(new Set(c.notes.map((p) => p.m % 12)), new Set(c.tones.map((t) => t.pc)));
          for (const [i, p] of c.notes.entries()) {
            assert.ok(p.f >= min && p.f <= max);
            sum += Math.abs(p.f - prev.notes[i].f);
          }
          prev = c;
        }
        assert.equal(sum, cost);
      }
    }
  assert.equal(progression.positions(0, '321')[0].cost, 12);
});

test('The four-beat transport starts at the selected bar and separates backing and solo notes', () => {
  const s = defaults('closeMove');
  const backing = jam.demo(s, 'follow');
  assert.equal(backing.length, 16);
  for (const [i, frame] of backing.entries()) {
    assert.equal(frame.bar, (2 + Math.floor(i / 4)) % 4);
    assert.equal(frame.beat, i % 4);
    assert.equal(frame.beats, 1);
    assert.equal(frame.notes.length, i % 4 === 0 ? 3 : 0);
  }
  assert.ok(jam.demo(s, 'free').every((f) => !f.notes.length));
  const melody = jam.demo(defaults('arrange'), 'lead');
  assert.deepEqual(
    Array.from(
      melody.flatMap((f) => f.notes),
      (p) => p.m,
    ),
    [67, 67, 69, 69],
  );
  const line = jam.demo(defaults('linkPentatonic'), 'demo');
  assert.deepEqual(
    Array.from(line.slice(2, 5), (f) => f.notes[0].key),
    ['4-5', '4-3', '3-4'],
  );
  for (let pc = 0; pc < 12; pc++) {
    for (const approach of ['local', 'open']) {
      const state = { ...defaults('linkPentatonic', pc), approach };
      const { chords } = jam.region(state);
      const frames = jam.demo(state, 'demo');
      for (const frame of frames) {
        if (frame.beat === 1) continue;
        const pitch = frame.notes[0].m % 12;
        if (frame.beat === 3) assert.ok([0, 2, 4, 7, 9].includes((pitch - pc + 12) % 12));
        else assert.equal(pitch, chords[frame.bar].tones[1].pc);
      }
    }
  }
});

test('A pentatonic passing note can target the next chord without being shared', () => {
  const s = defaults('linkPentatonic');
  const { pins } = jam.board(s, new Map());
  assert.match(pins.get('4-3').css, /hollow/);
  assert.doesNotMatch(pins.get('4-3').css, /shared/);
  assert.match(pins.get('5-3').css, /shared/);
  assert.ok([...pins.values()].filter((v) => v.css.includes('shared')).every((v) => v.text === 'G'));
  assert.equal(jam.board({ ...s, focus: 'off' }, new Map()).pins.size, 0);
  const open = defaults('openLoop');
  assert.ok(jam.board(open, new Map()).pins.has('0--1'));
  assert.ok(jam.board({ ...open, bar: 1 }, new Map()).reserveMute);
});

test('Replay preserves offbeat hits, silent beats and the F to C transition; a new take replaces the last', () => {
  const s = defaults('localLoop');
  const seq = { tick: 2, beatMs: 500, deadline: 1500 };
  s.bar = 3;
  s.beat = 2;
  jam.record(s, seq, byKey.get('4-6'), 1125);
  jam.record(s, seq, byKey.get('5-5'), 1375);
  s.bar = 0;
  s.beat = 0;
  jam.record(s, { ...seq, tick: 4, deadline: 2500 }, byKey.get('3-5'), 2000);
  const frames = jam.demo(s, 'take');
  assert.deepEqual(
    Array.from(frames, (f) => [f.bar, f.beat, f.notes[0]?.key, f.beats]),
    [
      [3, 2, undefined, 0.25],
      [3, 2, '4-6', 0.5],
      [3, 2, '5-5', 0.25],
      [3, 3, undefined, 1],
      [0, 0, '3-5', 1],
    ],
  );
  jam.record(s, { tick: 0, beatMs: 500, deadline: 500 }, byKey.get('4-5'), 0);
  assert.equal(s.take.length, 1);
  assert.equal(jam.demo(s, 'take')[0].notes[0].key, '4-5');
});
