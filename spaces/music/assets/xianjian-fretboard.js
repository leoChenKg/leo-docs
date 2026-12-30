// A classic script so the same player works both standalone and in the article's sandboxed frame.
/** @type {Record<string, [number[], string[]]>} */
const scalePatterns = {
  major: [
    [0, 2, 4, 5, 7, 9, 11],
    ['1', '2', '3', '4', '5', '6', '7'],
  ],
  minor: [
    [0, 2, 3, 5, 7, 8, 10],
    ['1', '2', '♭3', '4', '5', '♭6', '♭7'],
  ],
  major5: [
    [0, 2, 4, 7, 9],
    ['1', '2', '3', '5', '6'],
  ],
  minor5: [
    [0, 3, 5, 7, 10],
    ['1', '♭3', '4', '5', '♭7'],
  ],
};
const majorKeys = 'C D♭ D E♭ E F F♯ G A♭ A B♭ B'.split(' ');
const minorKeys = 'C C♯ D E♭ E F F♯ G G♯ A B♭ B'.split(' ');
const flatNames = 'C D♭ D E♭ E F G♭ G A♭ A B♭ B'.split(' ');
const keyNames = (type) => (type.startsWith('minor') ? minorKeys : majorKeys);

function scaleTones(root, type) {
  const [steps, degrees] = scalePatterns[type];
  const letters = 'CDEFGAB';
  const first = letters.indexOf(keyNames(type)[root][0]);
  return steps.map((step, index) => {
    // Spell by degree so, for example, the seventh of F♯ major is E♯.
    const degree = degrees[index];
    const letter = (first + Number(degree.at(-1)) - 1) % 7;
    const pc = (root + step) % 12;
    const offset = (pc - scalePatterns.major[0][letter] + 12) % 12;
    const name = letters[letter] + (offset === 1 ? '♯' : offset === 11 ? '♭' : '');
    return { pc, step, degree, name };
  });
}

function pitch(name, midi) {
  const octave = Math.floor(midi / 12) - 1;
  return name + (octave + (name === 'C♭' ? 1 : name === 'B♯' ? -1 : 0));
}

function ascendingOctave(positions, tones) {
  // Even the smallest six-fret window covers at least two octaves.
  const start = Math.min(...positions.filter((p) => p.t?.step === 0).map((p) => p.m));
  const byPitch = new Map();
  for (const p of positions) {
    if (!byPitch.has(p.m) || p.f < byPitch.get(p.m).f) byPitch.set(p.m, p);
  }
  return [...tones.map((t) => t.step), 12].map((step) => byPitch.get(start + step));
}

const fretCount = 21; // Open strings (0) through fret 20.
const compactTicks = [0, 3, 5, 7, 9, 12, 15, 17, 20];

function fretRange(width, start, full, minSpan = 0) {
  const span = full ? fretCount : Math.max(minSpan, width >= 560 ? 8 : 6);
  const first = Math.max(0, Math.min(start, fretCount - span));
  return { first, span };
}

function createFretboard(player) {
  const { tuning, shapes, names, stage, model } = player;
  const one = (selector) => document.querySelector(selector);
  const all = (selector) => [...document.querySelectorAll(selector)];
  const root = one('#xj-scale-view');
  const app = one('.xj-app');
  const board = one('.xj-strings');
  const counts = one('.xj-counts');
  const rail = one('.xj-drag');
  const detail = one('.xj-detail');
  const tonic = one('#xj-root');
  const kind = one('#xj-kind');
  const play = one('.xj-play');
  const modelButton = one('.xj-model');
  const tip = one('#tip');
  const nodeMap = new Map();
  const fingers = new Map();
  const answer = field('span', 'xj-pin xj-answer');
  const state = {
    mode: 'guitar', pc: 0, type: 'major', label: 'name', start: 0, solo: null, live: false,
    range: new URLSearchParams(location.search).get('range') === 'full' ? 'full' : 'segment',
  };
  // A lesson can set its own viewport without changing the user's scale practice.
  const cagedView = { start: 0, full: false, live: false };
  let lesson, entering = false, marked = null;
  const isCaged = () => state.mode === 'caged';
  const isScale = () => state.mode === 'scale';
  const isBlank = () => isScale() && state.label === 'blank';
  const isFull = () => isCaged() ? cagedView.full : isScale() && state.range === 'full';
  const scaleName = () => tones[0].name + ' ' + kind.selectedOptions[0].textContent;
  const active = () => state.mode !== 'guitar';
  const pressed = (el, value) => el.setAttribute('aria-pressed', String(value));
  const stringPosition = (i, f) => 6 - i + ' 弦 · ' + (f ? f + ' 品' : '空弦');
  const clamp = (n, low, high) => Math.max(low, Math.min(n, high));
  let width,
    first,
    span,
    positions = [],
    tones = [];
  let picked = null,
    demo = false,
    timer;

  function field(tag, className, text) {
    const el = document.createElement(tag);
    el.className = className;
    if (text != null) el.textContent = text;
    return el;
  }

  function locate(i, f) {
    const m = tuning[i] + f;
    const t = tones.find((t) => t.pc === m % 12);
    const fallback = tones.some((t) => t.name.includes('♭')) ? flatNames : names;
    const name = isScale() ? (t?.name ?? fallback[m % 12]) : names[m % 12];
    return { i, f, m, t, name, key: i + '-' + f, full: pitch(name, m) };
  }

  function silence() {
    clearTimeout(timer);
    demo = false;
    picked = null;
    player.stop();
  }

  function change(options) {
    silence();
    Object.assign(state, options);
    draw();
  }

  function setLive(live) {
    fingers.clear();
    state.live = live;
    stage.hidden = active() && !live;
    app.classList.toggle('xj-live', live);
    pressed(modelButton, live);
    if (live) one('.xj-neck').prepend(stage);
    else if (stage.parentNode !== root.parentNode) root.before(stage);
    if (!live) model?.focusNeck(null);
    player.resetHands();
  }

  function changeMode(mode, live = false) {
    if (isCaged()) {
      caged.stop();
      caged.leave();
      marked = null;
      lesson = null;
    } else silence();
    state.mode = mode;
    state.solo = null;
    all('.xj-modes [data-mode]').forEach((b) => pressed(b, b.dataset.mode === mode));
    root.hidden = !active();
    root.classList.toggle('xjc-active', isCaged());
    one('#console').hidden = active();
    play.hidden = !active() || isCaged();
    if (active()) root.after(tip);
    else stage.append(tip);
    if (isCaged()) {
      entering = true;
      caged.enter();
      entering = false;
      live = cagedView.live;
    }
    setLive(live);
    if (active()) {
      draw();
      root.scrollTop = 0;
    }
    if (window.parent !== window) {
      window.parent.postMessage({ type: 'xianjian:mode', mode }, '*');
    }
  }

  function drawControls() {
    app.classList.toggle('xj-blank', isBlank());
    app.classList.toggle('xj-full', isFull());
    modelButton.hidden = !model?.has3D || (isCaged() && !lesson.allow3D);
    one('.xj-tools').hidden = !isScale();
    one('.xj-locator').hidden = !isScale() && !isCaged();
    one('.xj-notes').hidden = !isScale() || isBlank();
    one('.xj-grip').hidden = isScale() || isCaged();
    one('.xj-status').hidden = isCaged();
    if (isCaged()) return;
    if (!isScale()) {
      const row = one('.xj-chords');
      if (row.dataset.menu !== player.chords.join()) {
        row.dataset.menu = player.chords.join();
        row.replaceChildren(
          ...player.chords.map((name) => {
            const button = field('button', '', name);
            button.dataset.chord = name;
            button.onclick = () => {
              player.selectChord(name);
              change({});
            };
            return button;
          }),
        );
      }
      all('.xj-chords [data-chord]').forEach((b) => pressed(b, b.dataset.chord === player.chord));
      one('.xj-legend').innerHTML = '<span>● 按弦</span><span>○ 空弦</span><span>× 不弹</span>';
      return;
    }

    all('.xj-tools [data-range]').forEach((b) => pressed(b, b.dataset.range === state.range));
    all('.xj-tools [data-label]').forEach((b) => pressed(b, b.dataset.label === state.label));
    const keys = keyNames(state.type);
    if (tonic.options[1]?.text !== keys[1]) {
      tonic.replaceChildren(...keys.map((name, index) => new Option(name, String(index))));
    }
    tonic.value = String(state.pc);
    if (isBlank()) {
      one('.xj-legend').textContent = scaleName();
      return;
    }
    one('.xj-legend').innerHTML = '<span><i class="xj-tonic"></i>主音</span><span><i></i>其余音级</span>';
    const row = one('.xj-notes');
    const signature = state.type + '-' + state.pc;
    if (row.dataset.tones === signature) return;
    row.dataset.tones = signature;
    row.replaceChildren(
      ...tones.map((t) => {
        const button = field('button', '', t.name);
        button.dataset.tone = t.pc;
        button.append(field('small', '', t.degree));
        button.setAttribute('aria-label', '突出显示所有 ' + t.name + '，' + t.degree + ' 级');
        button.onclick = () => {
          silence();
          state.solo = state.solo === t.pc ? null : t.pc;
          if (state.solo !== null) {
            const note = positions
              .filter((p) => p.t?.pc === t.pc)
              .sort((a, b) => Math.abs(a.m - 60) - Math.abs(b.m - 60))[0];
            player.play(note.i, note.f, 0.82);
          }
          light();
        };
        return button;
      }),
    );
  }

  // Lesson markers are also the complete set of clues visible to assistive technology.
  // Never pull an answer from the tuning table for a blank button or a hidden label.
  function drawLessonPosition(cell, i, f) {
    const key = i + '-' + f;
    const pin = lesson.pins.get(key);
    const label = f < 0 ? 6 - i + ' 弦 · 不弹' : stringPosition(i, f);
    const description = pin?.label || (f >= 0 && pin?.text);
    cell.setAttribute('aria-label', label + (description ? '，' + description : ''));
    cell.dataset.key = key;
    if (f >= 0 && (f < lesson.min || f > lesson.max)) cell.classList.add('xjc-outside');
    if (!f) cell.dataset.open = '';
    // Enter each string once with Tab, then traverse its frets with arrows.
    if (f > first) cell.tabIndex = -1;
    if (pin) {
      const dot = field('span', 'xj-pin ' + pin.css, f < 0 ? '×' : pin.text);
      if (pin.step != null) dot.dataset.step = pin.step;
      // At 21 columns on a phone, place the octave below the note instead of
      // clipping the accidental or reducing the whole fretboard to unlabelled dots.
      if (isFull() && !state.live && width <= 495 && /^[A-G][♯♭]?\d$/.test(pin.text)) {
        dot.classList.add('xjc-pitch');
        dot.textContent = pin.text.slice(0, -1);
        dot.append(field('span', '', pin.text.at(-1)));
      }
      cell.append(dot);
      if (dot.classList.contains('selected')) pressed(cell, true);
      if (lesson.draggable && !state.live && f >= 0 && !dot.classList.contains('ghost')) {
        cell.classList.add('xjc-grab');
        cell.onpointerdown = startDrag;
      }
    } else if (f < 0) cell.textContent = '×';
    if (cell.tagName === 'BUTTON') cell.onclick = () => caged.pick(i, f);
    nodeMap.set(key, cell);
  }

  function drawNeck() {
    const blank = isBlank();
    const activeCell = document.activeElement;
    const focused = isCaged() && activeCell instanceof HTMLElement && board.contains(activeCell) ? activeCell.dataset : null;
    const frets = Array.from({ length: span }, (_, index) => first + index);
    // The 0 column is an independent playing area to the left of the nut.
    const widthUnit = (f) => (f === 0 ? 0.87 : 2 ** (-(f - first - 1) / 12));
    // Reserve room for the answer at fret 20. On narrow screens give each fret an equal target.
    const minWidth = isFull() ? 40 : 0;
    const columns = isFull() && width < 900
      ? 'repeat(' + span + ', minmax(0, 1fr)) clamp(0px, 19px - 2vw, 13px)'
      : frets.map((f) => 'minmax(' + minWidth + 'px, ' + widthUnit(f).toFixed(3) + 'fr)').join(' ');
    app.style.setProperty('--grid', columns);
    const lines = one('.xj-frets');
    counts.replaceChildren();
    lines.replaceChildren();
    for (const f of frets) {
      const label = field('div', '', f);
      label.dataset.fret = f;
      counts.append(label);
      const area = field('div', 'xj-fret' + (f === 0 ? ' open' : ''));
      if ([3, 5, 7, 9, 12, 15, 17, 19].includes(f)) {
        for (const y of f === 12 ? [33.33, 66.67] : [50]) {
          const dot = field('span', 'xj-inlay');
          dot.style.top = y + '%';
          area.append(dot);
        }
      }
      lines.append(area);
    }

    positions = [];
    nodeMap.clear();
    board.replaceChildren();
    board.classList.toggle('dot', isScale() && state.label === 'dot');
    const withMute = isCaged() && (lesson.mute || lesson.reserveMute || tuning.some((_, i) => lesson.pins.has(i + '--1')));
    app.classList.toggle('xjc-with-mute', withMute);
    app.classList.toggle('xjc-tuning-hidden', Boolean(lesson?.hideTuning));
    // Audio and chord shapes run low to high. The uppermost visual string is high E.
    for (let i = tuning.length - 1; i >= 0; i--) {
      const row = field('div', 'xj-wire' + (i > 3 ? ' steel' : ''));
      if (lesson?.strings && !lesson.strings.includes(String(6 - i))) row.classList.add('xjc-muted-row');
      row.style.setProperty('--gauge', [4.3, 3.7, 3.1, 2.6, 2, 1.5][i] + 'px');
      const note = names[tuning[i] % 12],
        openPitch = pitch(note, tuning[i]);
      const string = '第 ' + (6 - i) + ' 弦';
      const label = field(isScale() || isCaged() ? 'button' : 'span', 'xj-tuning', lesson?.hideTuning ? 6 - i : note);
      if (!lesson?.hideTuning) label.append(field('sub', '', openPitch.slice(note.length)));
      if (isScale() || isCaged()) {
        label.dataset.tuning = i;
        label.setAttribute('aria-label', '弹奏' + string + '空弦' + (lesson?.hideTuning ? '' : ' ' + openPitch));
        label.onclick = () => playOne(locate(i, 0));
      }
      row.setAttribute('role', 'group');
      row.setAttribute('aria-label', string + (lesson?.hideTuning ? '' : '，空弦音 ' + openPitch));
      row.append(label);
      if (withMute && (lesson.mute || lesson.pins.has(i + '--1'))) {
        const mute = field(lesson.mute ? 'button' : 'span', 'xjc-mute');
        drawLessonPosition(mute, i, -1);
        row.append(mute);
      }
      for (const f of frets) {
        const p = locate(i, f);
        const cell = field('button', 'xj-cell');
        row.append(cell);
        if (isCaged()) {
          drawLessonPosition(cell, i, f);
          positions.push(p);
          continue;
        }
        let pin, text, info;
        if (isScale()) {
          pin = p.t ? (p.t.step === 0 ? ' root' : '') : ' out';
          text = p.t && state.label === 'degree' ? p.t.degree : p.name;
          info = p.t ? (p.t.step === 0 ? '主音' : p.t.degree + ' 级') : '音阶外';
        } else {
          const fret = shapes[player.chord][i];
          if (fret < 0 && !f) {
            cell.disabled = true;
            pin = ' mute';
            text = '×';
            info = '不弹';
          } else if (fret === f) {
            pin = f ? ' root' : ' opened';
            text = p.name;
            info = f ? '按弦' : '空弦';
          } else {
            cell.disabled = true;
            continue;
          }
        }
        cell.dataset.key = p.key;
        if (!f) cell.dataset.open = '';
        cell.setAttribute('aria-label', stringPosition(i, f) + (blank ? '' : '，' + p.full + '，' + info));
        if (!blank) cell.append(field('span', 'xj-pin' + pin, text));
        if (!cell.disabled) {
          positions.push(p);
          nodeMap.set(p.key, cell);
          cell.onclick = () => playOne(p);
        }
      }
      board.append(row);
    }
    if (isCaged()) {
      if (lesson.line) board.prepend(field('span', 'xjc-octave'));
      if (lesson.barre != null) board.prepend(field('span', 'xjc-barre'));
      if (!state.live) positionGuides();
      // A pick may redraw the lesson. Keep keyboard navigation on the same string.
      if (focused) {
        const target = focused.key ? nodeMap.get(focused.key) : board.querySelector('[data-tuning="' + focused.tuning + '"]');
        target?.focus({ preventScroll: true });
      }
    }
    if (state.live) model.focusNeck(neckView);
    if (isScale() || isCaged()) drawLocator();
  }

  function positionGuides() {
    if (!isCaged()) return;
    function center(cell) {
      if (state.live) return [parseFloat(cell.style.left), parseFloat(cell.style.top)];
      return [cell.offsetLeft + cell.offsetWidth / 2, cell.parentElement.offsetTop + cell.offsetHeight / 2];
    }
    function connect(selector, keys) {
      const guide = board.querySelector(selector);
      const [a, b] = keys.map((key) => nodeMap.get(key));
      guide.hidden = !a || !b;
      if (guide.hidden) return;
      const [x, y] = center(a);
      const [u, v] = center(b);
      guide.style.left = x + 'px';
      guide.style.top = y + 'px';
      guide.style.width = Math.hypot(u - x, v - y) + 'px';
      guide.style.transform = 'translateY(-50%) rotate(' + Math.atan2(v - y, u - x) + 'rad)';
    }
    if (lesson.line) connect('.xjc-octave', lesson.line);
    if (lesson.barre != null) connect('.xjc-barre', ['5-' + lesson.barre, '0-' + lesson.barre]);
  }

  function startDrag(event) {
    if (!event.isPrimary || event.button !== 0) return;
    const cell = event.currentTarget;
    // Fret widths are unequal, so snap to real column centers, including the open strings.
    const centers = [...counts.children].map((el) => {
      const rect = el.getBoundingClientRect();
      return rect.left + rect.width / 2;
    });
    const origin = Number(cell.dataset.key.slice(2)) - first;
    const moving = [...board.querySelectorAll('.xjc-grab .xj-pin, .xjc-barre')];
    let delta = 0;
    board.setPointerCapture(event.pointerId);
    board.onpointermove = (e) => {
      if (e.pointerId !== event.pointerId) return;
      const x = centers[origin] + e.clientX - event.clientX;
      const index = centers.reduce((best, value, j) =>
        Math.abs(value - x) < Math.abs(centers[best] - x) ? j : best, origin);
      if (index - origin === delta) return;
      delta = index - origin;
      for (const el of moving) el.style.translate = centers[index] - centers[origin] + 'px';
    };
    board.onpointerup = board.onpointercancel = board.onlostpointercapture = (e) => {
      if (e.pointerId !== event.pointerId || e.target !== board) return;
      board.onpointermove = board.onpointerup = board.onpointercancel = board.onlostpointercapture = null;
      for (const el of moving) el.style.translate = '';
      if (e.type !== 'pointerup' || !cell.isConnected) return;
      // The board captures the pointer, so the native click no longer lands on a note.
      if (delta) caged.drag(delta);
      else cell.click();
    };
  }

  function drawLocator() {
    const last = first + span - 1;
    one('.xj-span').textContent = first + ' – ' + last + ' 品';
    one('.xj-map-row').hidden = isFull();
    if (isFull()) return;
    rail.max = fretCount - span;
    rail.value = first;
    rail.style.setProperty('--thumb', (span / fretCount) * 100 + '%');
    rail.setAttribute('aria-valuetext', first + ' 到 ' + last + ' 品');
    one('.xj-left').disabled = first === 0;
    one('.xj-right').disabled = last === fretCount - 1;
    const ticks = width < 475 ? compactTicks : [...compactTicks, 19];
    one('.xj-ticks').replaceChildren(
      ...Array.from({ length: fretCount }, (_, f) => field('span', '', ticks.includes(f) ? f : '')),
    );
  }

  function pen(el) {
    const w = el.clientWidth,
      h = el.clientHeight,
      ratio = Math.min(2, window.devicePixelRatio || 1);
    if (!w || !h) return null;
    el.width = Math.round(w * ratio);
    el.height = Math.round(h * ratio);
    const c = el.getContext('2d');
    c.setTransform(ratio, 0, 0, ratio, 0, 0);
    return { c, w, h };
  }
  function wood() {
    if (!active() || state.live) return;
    const p = pen(one('.xj-grain'));
    if (!p) return;
    const { c, w, h } = p;
    const base = c.createLinearGradient(0, 0, 0, h);
    for (const [at, color] of [
      [0, '#2b1b14'],
      [0.27, '#553522'],
      [0.45, '#472c1e'],
      [0.62, '#503123'],
      [1, '#261912'],
    ])
      base.addColorStop(at, color);
    c.fillStyle = base;
    c.fillRect(0, 0, w, h);
    let n = 25103;
    const random = () => ((n = (n * 16807) % 2147483647) - 1) / 2147483646;
    for (let j = 0; j < h * 4; j++) {
      const y = random() * h,
        x = random() * w * 1.7 - w * 0.75,
        l = random() * w * 0.95;
      c.beginPath();
      c.moveTo(x, y);
      c.bezierCurveTo(
        x + l * 0.32,
        y - 1 + random() * 2,
        x + l * 0.6,
        y + random() * 4 - 2,
        x + l,
        y + random() * 1.75 - 1,
      );
      c.lineWidth = random() * 0.95 + 0.18;
      c.strokeStyle = random() > 0.65 ? '#e6985730' : '#14080353';
      c.stroke();
    }
    const shine = c.createLinearGradient(0, 0, w, 0);
    shine.addColorStop(0, '#27110555');
    shine.addColorStop(0.4, '#efb17e09');
    shine.addColorStop(1, '#0c08074a');
    c.fillStyle = shine;
    c.fillRect(0, 0, w, h);
  }
  function mini() {
    if ((!isScale() && !isCaged()) || isFull()) return;
    const p = pen(one('.xj-mini'));
    if (!p) return;
    const { c, w, h } = p;
    const css = getComputedStyle(app);
    const color = (k) => css.getPropertyValue(k).trim();
    const strings = color('--track'),
      pearl = color('--pearl'),
      gold = color('--window'),
      ground = color('--rail');
    c.fillStyle = strings;
    for (let j = 1; j < fretCount; j++) c.fillRect((j * w) / fretCount - 0.32, 0, 0.64, h);
    for (let i = 0; i < 6; i++) {
      const y = 6 + ((5 - i) * (h - 12)) / 5;
      c.fillStyle = strings;
      c.fillRect(0, y - 0.33, w, 0.66);
      if (isBlank()) continue;
      for (let f = 0; f < fretCount; f++) {
        const key = i + '-' + f;
        const pin = lesson?.pins.get(key);
        const t = isScale() && tones.find((t) => t.pc === (tuning[i] + f) % 12);
        if (!t && !pin) continue;
        const base = isCaged() ? pin.css?.split(' ').includes('root') : !t.step;
        const x = ((0.5 + f) * w) / fretCount;
        c.globalAlpha = state.solo != null && state.solo !== t.pc ? 0.23 : 1;
        const playing = isCaged() ? marked === key : picked?.key === key;
        c.fillStyle = playing || base ? gold : pearl;
        c.beginPath();
        c.arc(x, y, playing ? 3.5 : base ? 2.95 : 1.8, 0, Math.PI * 2);
        c.fill();
        if (base) {
          c.fillStyle = ground;
          c.beginPath();
          c.arc(x, y, 1, 0, Math.PI * 2);
          c.fill();
        }
        c.globalAlpha = 1;
      }
    }
  }

  function mark(key) {
    if (!isCaged()) return;
    marked = key;
    if (entering) return;
    const cell = key && nodeMap.get(key);
    board.querySelectorAll('.playing').forEach((el) => el.classList.remove('playing'));
    if (cell) cell.classList.add('playing');
    if (cell?.hasAttribute('data-open')) cell.parentElement.firstElementChild.classList.add('playing');
    for (const el of counts.children) el.classList.toggle('xj-on', el.dataset.fret === key?.slice(2));
    mini();
  }

  function light() {
    if (isCaged()) return mark(marked);
    one('.xj-play-icon').hidden = demo;
    one('.xj-stop-icon').hidden = !demo;
    one('.xj-action').textContent = demo ? '停止' : isScale() ? '听音阶' : '下扫';
    all('.xj-notes [data-tone]').forEach((button) => {
      const pc = Number(button.dataset.tone);
      pressed(button, state.solo === pc);
      button.classList.toggle('xj-now', picked?.m % 12 === pc);
    });
    all('.xj-counts [data-fret]').forEach((el) => el.classList.toggle('xj-on', picked?.f === Number(el.dataset.fret)));
    all('.xj-tuning').forEach((el, row) => {
      el.classList.toggle('playing', isScale() && picked?.f === 0 && picked.i === tuning.length - 1 - row);
    });
    // Move a single answer between frets. Hover and automatic playback reveal nothing.
    answer.remove();
    if (isBlank() && picked) {
      answer.textContent = picked.name;
      nodeMap.get(picked.key)?.append(answer);
    }
    for (const p of positions) {
      const cell = nodeMap.get(p.key);
      cell.classList.toggle('playing', picked?.key === p.key);
      cell.classList.toggle('dim', state.solo !== null && p.t && state.solo !== p.t.pc);
    }
    if (picked) {
      let label = stringPosition(picked.i, picked.f) + ' · ' + picked.full;
      if (isScale()) label += ' · ' + (picked.t ? picked.t.degree + ' 级' : '音阶外');
      detail.textContent = label;
    } else if (!isScale()) {
      detail.textContent = player.chord + '  ' + shapes[player.chord].map((f) => (f < 0 ? '×' : f)).join(' ');
    } else if (state.solo !== null) {
      const count = positions.filter((p) => p.t?.pc === state.solo).length;
      detail.textContent = tones.find((t) => t.pc === state.solo).name + ' · 当前 ' + count + ' 处';
    } else detail.textContent = isBlank() ? '' : scaleName();
    mini();
  }

  function playOne(p) {
    if (isCaged()) return caged.pick(p.i, p.f);
    if (demo) silence();
    state.solo = null;
    picked = p;
    player.play(p.i, p.f, 0.84);
    light();
  }

  function stop() {
    if (isCaged()) return caged.stop();
    silence();
    light();
  }

  function playDemo() {
    if (demo) return stop();
    silence();
    state.solo = null;
    demo = true;
    const path = isScale() ? ascendingOctave(positions, tones) : positions.slice().reverse();
    const delay = isScale() ? 470 : 40;
    function next(index) {
      if (index === path.length) {
        demo = false;
        picked = null;
        light();
        return;
      }
      const note = path[index];
      picked = isBlank() ? null : note;
      player.play(note.i, note.f, isScale() ? 0.84 : 0.72);
      light();
      timer = setTimeout(() => next(index + 1), index === path.length - 1 ? 730 : delay);
    }
    next(0);
  }

  // Use the same projection and fret/string geometry as the instrument's ray caster.
  // The half-turn puts the nut on the left and the plain high E string at the top.
  const neckView = {
    frame(guitar, camera, w, h, tilt, turn, zoom, dx, dy) {
      const { fretX } = player;
      const left = fretX(first - 1);
      const right = fretX(first + span - 1);
      const inset = parseFloat(getComputedStyle(counts).paddingLeft);
      const pixels = Math.min((w - inset - (isFull() ? 36 : 20)) / (left - right), (h - 50) / 0.62) * zoom;
      guitar.rotation.set(-tilt, -turn, Math.PI, 'ZXY');
      camera.zoom = (2 * camera.position.z * Math.tan((camera.fov * Math.PI) / 360) * pixels) / h;
      camera.updateProjectionMatrix();
      guitar.position.set(-(left + right) / 2, 0, -0.14).applyQuaternion(guitar.quaternion);
      guitar.position.x += (dx + inset / 2) / pixels;
      guitar.position.y += (14 - dy) / pixels;
    },
    project(toScreen, facing) {
      board.hidden = !facing;
      if (!facing) return;
      const { fretX, stringY, stringZ } = player;
      const margin = parseFloat(getComputedStyle(counts).paddingLeft);
      for (const p of positions) {
        const x = (fretX(p.f) + fretX(p.f - 1)) / 2;
        const [left, top] = toScreen(x, stringY(p.i, x), stringZ(x));
        const [u, v] = toScreen(x, stringY(p.i + 1, x), stringZ(x));
        const spacing = Math.hypot(left - u, top - v);
        const cell = nodeMap.get(p.key);
        cell.style.left = left + 'px';
        cell.style.top = top + 'px';
        cell.style.setProperty('--spacing', spacing + 'px');
        cell.style.setProperty('--pin', clamp(spacing * 0.75, 3, 33) + 'px');
        cell.classList.toggle('small', spacing < (isFull() ? 13 : 23));
        if (p.i === tuning.length - 1) {
          const number = counts.children[p.f - first];
          number.style.left = left + 'px';
          number.hidden = left < margin || (isFull() && width < 620 && !compactTicks.includes(p.f));
        }
        if (p.f === first) {
          const label = cell.parentElement.firstElementChild;
          // Keep all six open-string labels legible when zooming out.
          const labelSpacing = Math.max(spacing, 20);
          label.style.top = top + (2.5 - p.i) * (labelSpacing - spacing) + 'px';
          label.style.setProperty('--spacing', labelSpacing + 'px');
          const mute = nodeMap.get(p.i + '--1');
          if (mute) mute.style.top = label.style.top;
        }
      }
      positionGuides();
    },
  };

  function draw() {
    width = app.clientWidth;
    const start = isCaged() ? cagedView.start : isScale() ? state.start : 0;
    ({ first, span } = fretRange(width, start, isFull(), isCaged() ? caged.minSpan() : 0));
    if (isScale() && !isFull()) state.start = first;
    if (isCaged()) {
      if (!isFull()) cagedView.start = first;
      const viewport = { first, span, full: isFull(), live: state.live };
      lesson = caged.prepare(viewport);
      if (state.live && !lesson.allow3D) {
        cagedView.live = false;
        setLive(false);
        lesson = caged.prepare({ ...viewport, live: false });
      }
    } else tones = scaleTones(state.pc, state.type);
    board.hidden = false;
    drawControls();
    drawNeck();
    light();
  }

  function show(options = {}) {
    const { start, full } = cagedView;
    Object.assign(cagedView, options);
    cagedView.live = Boolean(cagedView.live && model?.has3D);
    if (!isCaged() || entering) return;
    if (cagedView.live !== state.live) setLive(cagedView.live);
    draw();
    if (state.live && (start !== cagedView.start || full !== isFull())) model.reset();
  }

  function move(start) {
    if (isCaged()) return show({ start });
    change({ start });
    if (state.live) model.reset();
  }

  const caged = window.createCaged({
    player, app, redraw: () => show(), show, mark,
  });
  for (const button of all('.xj-modes [data-mode]')) {
    button.onclick = () => {
      if (button.dataset.mode !== state.mode) changeMode(button.dataset.mode);
    };
  }
  for (const button of all('.xj-tools [data-range]')) {
    button.onclick = () => {
      if (state.range === button.dataset.range) return;
      change({ range: button.dataset.range });
      if (state.live) model.reset();
    };
  }
  for (const button of all('.xj-tools [data-label]')) {
    button.onclick = () => {
      state.label = button.dataset.label;
      if (isBlank()) {
        state.solo = null;
        picked = null;
      }
      draw();
    };
  }
  tonic.onchange = () => change({ pc: Number(tonic.value), solo: null });
  kind.onchange = () => change({ type: kind.value, solo: null });
  rail.oninput = () => move(Number(rail.value));
  one('.xj-left').onclick = () => move(first - 1);
  one('.xj-right').onclick = () => move(first + 1);
  play.onclick = playDemo;
  modelButton.hidden = !model?.has3D;
  modelButton.onclick = () => isCaged() ? show({ live: !state.live }) : changeMode('scale', !state.live);

  board.addEventListener('keydown', (event) => {
    const key = event.target.dataset.key;
    if ((!isScale() && !isCaged()) || !key) return;
    const delta = { ArrowUp: [1, 0], ArrowDown: [-1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] }[event.key];
    if (!delta) return;
    event.preventDefault();
    const i = Number(key[0]), f = Number(key.slice(2));
    const next = f < 0 && delta[1] > 0 ? first : f + delta[1];
    if (next < 0) {
      if (isCaged() && lesson.mute && next === -1) nodeMap.get(i + delta[0] + '--1')?.focus();
      return;
    }
    if (next >= fretCount) return;
    if (next < first || next >= first + span) move(first + delta[1]);
    nodeMap.get(i + delta[0] + '-' + next)?.focus();
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && active()) stop();
  });
  window.addEventListener('pagehide', () => {
    if (active()) stop();
  });
  new ResizeObserver(() => {
    if (!active() || width === app.clientWidth) return;
    if (isCaged()) draw();
    else change({});
  }).observe(app);
  new ResizeObserver(() => {
    wood();
    if (!state.live) positionGuides();
  }).observe(one('.xj-grain'));

  one('.xj-modes').hidden = false;
  if (location.hash === '#scale-blank') state.label = 'blank';
  if (location.hash === '#scale' || location.hash === '#scale-blank') changeMode('scale');
  if (/^#caged(?:-|$)/.test(location.hash)) changeMode('caged');
  return {
    get active() {
      return active();
    },
    get in3D() {
      return state.live;
    },
    stop,
    pick(i, fret) {
      playOne(locate(i, fret));
    },
    finger(id, i, fret) {
      if (i == null) return fingers.delete(id);
      const note = locate(i, fret);
      if (fingers.get(id) !== note.key) {
        fingers.set(id, note.key);
        playOne(note);
      }
    },
  };
}
