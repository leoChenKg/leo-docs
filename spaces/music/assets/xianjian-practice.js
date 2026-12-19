// One practice stage, using the same guitar sample bank and stop/volume controls
// as the instrument. Only the mounted exercise receives input or playback frames.
function createPractice(player, panel) {
  const host = document.getElementById('xj-studio');
  const el = (id) => document.getElementById('xp-' + id);
  const list = (selector) => [...host.querySelectorAll(selector)];
  const theory = createPracticeTheory(player.tuning);
  const { roles, seq, locationId, readable, locationName, roots } = theory;
  let active,
    shown = new Map(),
    lastCols = 0,
    playing = '',
    timer,
    ringTimer;
  let current = null;
  const range = (g) => (g.lo === g.hi ? g.lo : g.lo + '–' + g.hi) + ' 品';
  const arrow =
    '<svg width="13" height="13" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M3 2.4Q3 1 4.4 1.8L14 7.3q1 .7 0 1.4l-9.6 5.5Q3 15 3 13.6Z"/></svg>';
  const stopIcon =
    '<svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><rect x="1" y="1" width="10" height="10" rx="1.5" fill="currentColor"/></svg>';
  const audioBtn = (id, txt, gold = false) =>
    '<button type="button" data-act="' +
    id +
    '" class="ctl' +
    (gold ? ' strong' : '') +
    '">' +
    (playing === id ? stopIcon + '停止' : arrow + txt) +
    '</button>';
  const btn = (id, txt, cls = '') =>
    '<button type="button" data-act="' + id + '" class="ctl ' + cls + '">' + txt + '</button>';

  const sign = (style, text) => '<span><i class="sign ' + style + '"></i>' + text + '</span>';
  const pill = (key, value, title, on) =>
    '<button type="button" data-' + key + '="' + value + '" aria-pressed="' + on + '">' + title + '</button>';
  const strip = (text, label = '') =>
    '<div class="tabs" role="group" aria-label="' + label + '">' + text + '</div>';
  const tools = (...buttons) => '<div class="row tools">' + buttons.join('') + '</div>';
  const select = (k, label, content) =>
    '<span class="selector"><select aria-label="' +
    label +
    '" data-field="' +
    k +
    '">' +
    content +
    '</select></span>';
  const option = (value, label, on) =>
    '<option value="' + value + '"' + (on ? ' selected' : '') + '>' + label + '</option>';
  const toneList = (g, degrees = false) =>
    '<div class="tones row">' +
    g.notes
      .map((t, r) =>
        g.small && !g.points.some((p) => p.role === r)
          ? ''
          : '<span><i class="pip p' +
            r +
            '"></i>' +
            roles[r] +
            ' <b>' +
            (degrees ? t.degree + ' · ' : '') +
            t.note +
            '</b></span>',
      )
      .join('') +
    '</div>';
  function digits(g, vs, old = false) {
    const prior = vs ? seq(vs) : null,
      values = seq(g);
    return (
      '<span class="code" aria-label="6 至 1 弦 ' +
      values.join(' ') +
      '">' +
      values
        .map(
          (v, i) =>
            '<span class="' + (prior && prior[i] !== v ? (old ? 'was' : 'different') : '') + '">' + v + '</span>',
        )
        .join('') +
      '</span>'
    );
  }
  function mini(g) {
    let lines = '';
    for (let i = 0; i < 6; i++) lines += '<path class="w" d="M3 ' + (5 + 7 * i) + 'H72"/>';
    for (let j = 0; j < 5; j++) lines += '<path class="w" d="M' + (4 + j * 17) + ' 2v41"/>';
    g.points.forEach(
      (p) =>
        (lines +=
          '<circle cx="' +
          (12.5 + (p.f - g.lo) * 17) +
          '" cy="' +
          (5 + 7 * (5 - p.i)) +
          '" r="' +
          (p.role === 0 ? 3.65 : 2.85) +
          '" class="' +
          (p.role === 0 ? 'r' : 'p') +
          '"/>'),
    );
    return '<svg viewBox="0 0 76 45" fill="none" aria-hidden="true">' + lines + '</svg>';
  }

  const rootSelect = (key) =>
    '<label class="choicehead"><span class="muted">根音</span>' +
    select('key', '根音', roots.map((n, i) => option(i, n, key === i)).join('')) +
    '</label>';
  const labels = (degrees) =>
    strip(pill('label', 0, '音名', !degrees) + pill('label', 1, '级数', degrees), '指板标记');
  function getColumns() {
    return Math.max(5, Math.min(11, Math.floor((el('neck').clientWidth - 60) / 55)));
  }

  // Exercise code supplies only the visible/clickable cells. A blank answer cell
  // must never expose a pitch in its text or accessible name.
  function board(cells, { low, high, degrees = false, exact = false, motion = null } = {}) {
    shown = new Map(cells.map((p) => [p.id, p]));
    low ??= Math.min(...cells.map((p) => p.f));
    high ??= Math.max(...cells.map((p) => p.f));
    lastCols = getColumns();
    const width = exact ? high - low + 1 : Math.max(lastCols, high - low + 1);
    const left = Math.max(0, Math.min(fretCount - width, Math.floor((high + low - width + 1) / 2)));
    const frets = Array.from({ length: width }, (_, i) => i + left);
    el('neck').classList.toggle('full', width === 21);
    const cols =
      width === 21
        ? 'repeat(21, minmax(0, 1fr))'
        : frets.map((f) => (f === 0 ? '0.93fr' : (1 - 0.017 * (f - left)).toFixed(3) + 'fr')).join(' ');
    el('nums').style.gridTemplateColumns = el('wood').style.gridTemplateColumns = cols;
    el('nums').innerHTML = frets
      .map((f) => '<span class="' + (f >= low && f <= high ? 'here' : '') + '">' + (f === 0 ? '0' : f) + '</span>')
      .join('');
    let out = frets
      .map((f, col) => {
        const inlay =
          f === 12
            ? '<i style="top:33.33%"></i><i style="top:66.67%"></i>'
            : [3, 5, 7, 9, 15, 17, 19].includes(f)
              ? '<i></i>'
              : '';
        return (
          '<div aria-hidden="true" class="fret ' +
          (f === 0 ? 'nut ' : '') +
          (f >= low && f <= high ? 'zone' : '') +
          '" style="grid-column:' +
          (col + 1) +
          '">' +
          inlay +
          '</div>'
        );
      })
      .join('');
    for (let i = 5; i >= 0; i--) {
      const gauge = [4.4, 3.65, 3.05, 2.5, 1.9, 1.45][i];
      out +=
        '<div aria-hidden="true" class="wire" style="top:calc(' +
        ((5.5 - i) / 6) * 100 +
        '% - ' +
        gauge / 2 +
        'px);height:' +
        gauge +
        'px"></div>';
      for (const [col, f] of frets.entries()) {
        const id = locationId(i, f),
          p = shown.get(id);
        if (!p) continue;
        const label = p.hidden ? '?' : (p.label ?? (degrees ? p.degree : p.note));
        const cls = p.hidden ? 'ask' : p.cls.includes('miss') ? 'miss' : p.cls;
        const color = cls.includes('other') ? ' style="--c:var(--tone' + p.role + ')"' : '';
        const dot = p.blank
          ? ''
          : '<span class="dot ' +
            cls +
            (label.length >= 3 ? ' compact' : '') +
            '"' +
            color +
            '>' +
            label +
            '</span>';
        const desc = p.blank
          ? locationName(p)
          : p.hidden
            ? locationName(p) + '，待辨认'
            : readable(p) + (p.flag ? '，' + p.flag : '');
        const grid = ' style="grid-row:' + (6 - i) + ';grid-column:' + (col + 1) + '"';
        out +=
          '<button type="button" class="cell" data-cell="' +
          id +
          '" aria-label="' +
          desc +
          '"' +
          grid +
          '>' +
          dot +
          '</button>';
      }
    }
    if (motion)
      for (const a of motion[0].points) {
        const b = motion[1].points.find((p) => p.i === a.i);
        if (!b || a.f === b.f) continue;
        const from = Math.min(a.f, b.f) - left + 1,
          to = Math.max(a.f, b.f) - left + 2;
        out +=
          '<span aria-hidden="true" class="motion" style="grid-row:' +
          (6 - a.i) +
          ';grid-column:' +
          from +
          '/' +
          to +
          ';transform:rotate(' +
          (a.f < b.f ? 0 : 180) +
          'deg)"><svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M2 8H14M9 3l5 5-5 5"/></svg></span>';
      }
    el('wood').innerHTML = out;
    // Do not leave a high-position question offscreen on a small phone.
    if (width === fretCount) {
      const focus = cells.find((p) => p.hidden || p.flag === '最低音' || p.flag === '起音');
      const neck = el('neck');
      if (focus && neck.scrollWidth > neck.clientWidth && neck.dataset.anchor !== focus.id) {
        const center = ((focus.f + 0.5) * el('wood').clientWidth) / width;
        neck.scrollLeft = center - neck.clientWidth / 2 + el('wood').offsetLeft;
      }
      neck.dataset.anchor = focus?.id || '';
    } else delete el('neck').dataset.anchor;
  }

  function announce(message) {
    el('live').textContent = message;
  }
  function refresh() {
    if (!active) return;
    const old = document.activeElement;
    const key = host.contains(old) && Object.keys(old.dataset)[0];
    active.render();
    if (key && !old.isConnected) {
      const target = host.querySelector('[data-' + key + '="' + old.dataset[key] + '"]');
      const fallback =
        host.querySelector('[data-act="again"],[data-act="next"]') || host.querySelector('[data-cell]');
      (target && !target.disabled ? target : fallback)?.focus({ preventScroll: true });
    }
  }
  function flash(notes) {
    clearTimeout(ringTimer);
    const ids = new Set(notes.map((p) => p.id));
    list('.cell').forEach((n) => n.classList.toggle('ring', ids.has(n.dataset.cell)));
    ringTimer = setTimeout(() => list('.ring').forEach((n) => n.classList.remove('ring')), 400);
  }
  function cancel() {
    clearTimeout(timer);
    clearTimeout(ringTimer);
    playing = '';
    current = null;
  }
  function halt() {
    cancel();
    player.stop();
  }
  function play(kind, steps) {
    if (kind === playing) {
      halt();
      refresh();
      return;
    }
    if (!steps.length) return;
    halt();
    active.message = '';
    playing = kind;
    function next(i) {
      current = steps[i];
      if (!current) {
        cancel();
        refresh();
        return;
      }
      refresh();
      const { points, hide, delay } = current;
      if (i && points.length > 1) player.stop();
      points.forEach((p, j) => player.play(p.i, p.f, points.length === 1 ? 0.84 : 0.68, j * 0.009));
      if (!hide) flash(points);
      timer = setTimeout(
        () => next(i + 1),
        i === steps.length - 1 ? 1300 : (delay ?? (points.length === 1 ? 530 : 1550)),
      );
    }
    next(0);
  }
  function tap(p, detail = readable(p)) {
    halt();
    active.message = detail;
    refresh();
    player.play(p.i, p.f, 0.84);
    flash([p]);
    announce(detail);
  }
  function update(text = '') {
    halt();
    active.message = '';
    refresh();
    announce(text || el('base').innerText);
  }
  const ui = {
    theory,
    el,
    board,
    play,
    tap,
    update,
    range,
    audioBtn,
    btn,
    sign,
    pill,
    strip,
    tools,
    select,
    option,
    toneList,
    digits,
    mini,
    rootSelect,
    labels,
    get frame() {
      return current;
    },
    get message() {
      return current?.detail || active.message || '';
    },
  };
  const exercises = {
    caged: createCaged(ui),
    ...createDrills(ui),
  };
  function show(mode) {
    active = exercises[mode];
    panel.hidden = !active;
    if (!active) return;
    active.message = '';
    host.dataset.exercise = mode;
    el('title').textContent = active.title;
    delete el('neck').dataset.anchor;
    announce('');
    panel.scrollTop = el('neck').scrollLeft = 0;
    refresh();
  }
  host.addEventListener('change', (event) => {
    const { field } = event.target.dataset;
    if (field) active.change(field, +event.target.value);
  });
  host.addEventListener('click', (event) => {
    const b = event.target.closest('button');
    if (!b || !active) return;
    if (b.dataset.cell) return active.tap(shown.get(b.dataset.cell));
    if (b.dataset.act === playing) {
      halt();
      refresh();
      return;
    }
    active.click(b.dataset);
  });
  el('wood').addEventListener('keydown', (event) => {
    const delta = { ArrowUp: [1, 0], ArrowDown: [-1, 0], ArrowRight: [0, 1], ArrowLeft: [0, -1] }[event.key];
    const p = shown.get(event.target.dataset.cell);
    if (!p || !delta) return;
    event.preventDefault();
    const [di, df] = delta;
    // Sparse chord shapes skip empty frets and muted strings.
    const choices = [...shown.values()].filter((a) =>
      di ? (a.i - p.i) * di > 0 : a.i === p.i && (a.f - p.f) * df > 0,
    );
    const rank = (a) => Math.abs(a.i - p.i) * fretCount + Math.abs(a.f - p.f);
    const target = choices.sort((a, b) => rank(a) - rank(b))[0];
    if (target) host.querySelector('[data-cell="' + target.id + '"]').focus();
  });
  new ResizeObserver(() => {
    if (active && getColumns() !== lastCols) refresh();
  }).observe(el('neck'));
  return { has: (mode) => Object.hasOwn(exercises, mode), show, refresh, cancel };
}
