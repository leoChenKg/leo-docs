import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';

const context = {};
for (const file of ['fretboard', 'caged-chords', 'caged-music']) {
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
const intervals = {
  major: [0, 4, 7],
  minor: [0, 3, 7],
  maj7: [0, 4, 7, 11],
  7: [0, 4, 7, 10],
  m7: [0, 3, 7, 10],
  sus2: [0, 2, 7],
  sus4: [0, 5, 7],
};

test('The A-shaped C family changes the intended voices and spells its thirds and sevenths', () => {
  const g = music.grip('A', 3);
  for (const [quality, symbol, notes, full, simple] of [
    ['major', 'C', 'C E G', 'x35553', 'xxx553'],
    ['minor', 'Cm', 'C E♭ G', 'x35543', 'xxx543'],
    ['maj7', 'Cmaj7', 'C E G B', 'x35453', 'x3x45x'],
    ['7', 'C7', 'C E G B♭', 'x35353', 'x3x35x'],
    ['m7', 'Cm7', 'C E♭ G B♭', 'x35343', 'x3x34x'],
    ['sus2', 'Csus2', 'C D G', 'x35533', 'xxx533'],
    ['sus4', 'Csus4', 'C F G', 'x35563', 'xxx563'],
  ]) {
    const chord = music.extension(g, quality);
    assert.equal(chord.name, symbol);
    assert.equal(chord.tones.map((t) => t.name).join(' '), notes);
    const diagram = (v) => v.frets.map((f) => (f < 0 ? 'x' : f)).join('');
    assert.equal(diagram(chord), full);
    assert.equal(diagram(music.extension(g, quality, true)), simple);
  }
  assert.equal(
    music
      .chordInfo(1, 'm7')
      .tones.map((t) => t.name)
      .join(' '),
    'D♭ F♭ A♭ C♭',
  );
  assert.equal(
    music
      .chordInfo(6, '7')
      .tones.map((t) => t.name)
      .join(' '),
    'F♯ A♯ C♯ E',
  );
});

test('Complete and reduced voicings preserve bass, pitch classes and playability across the neck', () => {
  for (const g of music.major.flat())
    for (const [quality, steps] of Object.entries(intervals))
      for (const simple of [false, true]) {
        const v = music.extension(g, quality, simple);
        const expected = steps.filter((n) => !simple || steps.length === 3 || n !== 7);
        const high = Math.max(...v.frets);
        const min = Math.max(0, high - 4);
        const max = Math.min(20, min + 5);
        const solutions = music.chordSolutions(v, min, max);
        const label = [g.name, g.form, g.offset, quality, simple].join(' ');
        assert.deepEqual(
          Array.from(v.tones, (t) => t.step),
          steps,
          label,
        );
        assert.deepEqual(
          Array.from(solutions[0], (p) => p.key),
          Array.from(v.notes, (p) => p.key),
          label,
        );
        assert.equal(v.strings, v.frets.map((f, i) => (f === -1 ? '' : 6 - i)).join(''), label);
        if (simple) assert.equal(v.notes.length, 3);
        for (const notes of solutions) {
          assert.equal(notes.map((p) => 6 - p.i).join(''), v.strings, label);
          const held = notes.filter((p) => p.f > 0).map((p) => p.f);
          assert.ok(Math.max(...held) - Math.min(...held) <= 3, label);
          for (const p of notes) {
            assert.ok(p.f >= min && p.f <= max);
            assert.equal(p.m, tuning[p.i] + p.f);
          }
          assert.equal(Math.min(...notes.map((p) => p.m)) % 12, g.pc, label);
          const actual = [...new Set(notes.map((p) => (p.m - g.pc) % 12))].sort((a, b) => a - b);
          assert.deepEqual(actual, expected, label);
        }
      }
});
