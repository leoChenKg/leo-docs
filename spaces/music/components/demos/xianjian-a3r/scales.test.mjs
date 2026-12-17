import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';

// Load the exact classic script used by the sandboxed instrument without mounting its UI.
const source = new URL('../../../assets/xianjian-fretboard.js', import.meta.url);
const music = {};
runInNewContext(readFileSync(source, 'utf8'), music);

const intervals = {
  major: [0, 2, 4, 5, 7, 9, 11],
  minor: [0, 2, 3, 5, 7, 8, 10],
  major5: [0, 2, 4, 7, 9],
  minor5: [0, 3, 5, 7, 10],
};

test('Key spelling and octave labels respect diatonic degrees', () => {
  const names = (pc, type) => music.scaleTones(pc, type).map(t => t.name).join(' ');
  assert.equal(names(0, 'major'), 'C D E F G A B');
  assert.equal(names(6, 'major'), 'F♯ G♯ A♯ B C♯ D♯ E♯');
  assert.equal(names(3, 'minor'), 'E♭ F G♭ A♭ B♭ C♭ D♭');
  assert.equal(music.pitch('C♭', 59), 'C♭4');
  assert.equal(music.pitch('B', 59), 'B3');
  assert.equal(names(9, 'minor5'), 'A C D E G');
  assert.equal(names(10, 'major5'), 'B♭ C D F G');
  assert.equal(music.scaleTones(9, 'minor5').map(t => t.degree).join(' '), '1 ♭3 4 5 ♭7');
});

test('All 48 scales sound the intended intervals and use unique note letters', () => {
  const natural = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  for (const [type, steps] of Object.entries(intervals)) {
    for (let root = 0; root < 12; root++) {
      const tones = music.scaleTones(root, type);
      assert.deepEqual(Array.from(tones, t => t.step), steps);
      assert.equal(new Set(tones.map(t => t.name[0])).size, steps.length);
      for (const { pc, step, name } of tones) {
        assert.equal(pc, (root + step) % 12);
        const offset = name.endsWith('♯') ? 1 : name.endsWith('♭') ? -1 : 0;
        assert.equal((natural[name[0]] + offset + 12) % 12, pc);
      }
    }
  }
});

test('The full fretboard always includes open strings and fret 20, even from a high position', () => {
  for (const width of [320, 375, 559, 560, 768, 1280]) {
    const segment = music.fretRange(width, 15, false);
    assert.equal(segment.span, width < 560 ? 6 : 8);
    assert.equal(segment.first + segment.span - 1, 20);
    const full = music.fretRange(width, segment.first, true);
    assert.equal(full.first, 0);
    assert.equal(full.span, 21);
  }
});

test('Each mobile, desktop and full fret range can play a complete octave from its lowest tonic', () => {
  const tuning = [40, 45, 50, 55, 59, 64];
  for (const [type, steps] of Object.entries(intervals)) {
    for (let root = 0; root < 12; root++) {
      const tones = music.scaleTones(root, type);
      for (const span of [6, 8, 21]) {
        for (let start = 0; start <= 21 - span; start++) {
          const positions = tuning.flatMap((open, i) => Array.from({ length: span }, (_, index) => {
            const f = start + index;
            const m = open + f;
            return { i, f, m, t: tones.find(t => t.pc === m % 12) };
          }));
          const path = music.ascendingOctave(positions, tones);
          const low = tuning[0] + start;
          const first = low + ((root - low % 12 + 12) % 12);
          assert.deepEqual(Array.from(path, p => p.m - first), [...steps, 12]);
          assert.ok(path.every(p => positions.includes(p)));
        }
      }
    }
  }
});
