function createDrills(ui) {
  const {
    el,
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
  } = ui;
  const {
    roots,
    roles,
    triads,
    inversions,
    triad,
    fretPoints,
    question,
    intervalNames,
    intervalTargets,
    distance,
    pitch,
    locationName,
    readable,
  } = ui.theory;
  const ranges = [
    [0, 5],
    [3, 8],
    [5, 10],
    [7, 12],
    [10, 15],
    [12, 17],
    [15, 20],
    [0, 20],
  ];
  const rangeMenu = (index) =>
    select(
      'window',
      '练习范围',
      ranges
        .map(([a, b], i) => option(i, (b - a === 20 ? '全指板 ' : '') + a + '–' + b + ' 品', index === i))
        .join(''),
    );
  const listen = (notes) => notes.map((p) => ({ points: [p], detail: readable(p) }));
  const run = (low, high, cells) => ui.board(cells, { low, high, exact: true });
  const legend = (content) => '<div class="legend">' + content + '</div>';
  const readout = (hint) =>
    '<span class="' + (ui.message ? 'read' : 'muted') + '">' + (ui.message || hint) + '</span>';
  const group = (key, text, values, selected) =>
    strip(values.map((v, i) => pill(key, i, v, selected === i)).join(''), text);
  function findNotes() {
    const state = { window: 0, string: 0, naturals: 1, task: 0 };
    let pool,
      round,
      done,
      revealed,
      perfect,
      score = 0,
      streak = 0,
      total = 0;
    const hits = new Set(),
      misses = new Set();
    function start() {
      pool = fretPoints(...ranges[state.window], state.string);
      round = question(pool, state.naturals, round?.pc);
      hits.clear();
      misses.clear();
      done = revealed = false;
      perfect = true;
    }
    function finish(show) {
      if (done) return;
      done = true;
      revealed = show;
      total++;
      if (perfect && !show) {
        score++;
        streak++;
      } else streak = 0;
    }
    function change(field, value) {
      if (state[field] === value) return;
      state[field] = value;
      start();
      ui.update(prompt());
    }
    function prompt() {
      return state.task === 2
        ? locationName(round.example) + ' 是什么音？'
        : (state.task === 1 ? '找齐 ' : '找到一处 ') + roots[round.pc];
    }
    function render() {
      const name = roots[round.pc],
        identify = state.task === 2;
      el('modes').innerHTML = group('task', '找音方式', ['按音找位', '找齐同名音', '看位认音'], state.task);
      el('controls').innerHTML =
        '<div class="row settings">' +
        rangeMenu(state.window) +
        select(
          'string',
          '指定琴弦',
          Array.from({ length: 7 }, (_, i) =>
            option(i, i ? '仅第 ' + i + ' 弦' : '所有琴弦', i === state.string),
          ).join(''),
        ) +
        group('naturals', '出题音名', ['十二音', '自然音'], state.naturals) +
        '</div>';
      const count = state.task === 1 ? hits.size + ' / ' + round.targets.length + ' 处' : '';
      const result = done ? (revealed ? '答案 · ' : '答对了 · ') + name : prompt();
      el('cap').innerHTML =
        '<div class="pair"><strong class="visible">' +
        result +
        '</strong><span>' +
        count +
        '</span></div>' +
        tools(
          audioBtn('hint', identify ? '听这个音' : '听目标音'),
          done ? '' : btn('show', '看答案'),
          btn('next', '下一题 →', 'strong'),
        );
      el('keyline').innerHTML =
        '<span>' +
        (done
          ? identify
            ? '问号处是 ' + pitch(round.example)
            : '金色双圈标出全部 ' + name
          : identify
            ? '看问号，在下方选音名'
            : state.task === 1
              ? '点出范围内所有 ' + name + '，不分八度'
              : '点任一处 ' + name + '，八度不限') +
        '</span>' +
        legend(
          (state.string ? '第 ' + state.string + ' 弦' : '全部六弦') +
            ' · ' +
            (state.naturals ? '自然音' : '含升降音'),
        );
      const cells = pool
        .map((p) => {
          const target = p.pc === round.pc;
          if (identify) {
            if (round.example.id !== p.id) return null;
            return { ...p, cls: done ? 'p0' : 'ask', hidden: !done };
          }
          if (hits.has(p.id) || (done && target)) return { ...p, cls: 'p0', flag: '正确位置' };
          if (misses.has(p.id)) return { ...p, cls: 'miss', flag: '再试一次' };
          return { ...p, cls: '', blank: true };
        })
        .filter(Boolean);
      run(...ranges[state.window], cells);
      const options = roots
        .map((n, i) => {
          if (state.naturals && n.length > 1) return '';
          const cls = misses.has(i) ? 'wrong' : done && i === round.pc ? 'correct' : '';
          return (
            '<button type="button" class="ctl ' +
            cls +
            '" data-answer="' +
            i +
            '" ' +
            (done ? 'disabled' : '') +
            '>' +
            n +
            '</button>'
          );
        })
        .join('');
      const hint = misses.size ? '再试一次' : '点弦上的小圆点选音';
      el('base').innerHTML =
        (identify ? '<div class="answers">' + options + '</div>' : '') +
        readout(done ? (revealed ? '跟着标记弹一遍' : '可以进入下一题') : identify ? '选择音名后核对' : hint);
      el('details').innerHTML =
        '<div class="row stats"><span>本轮 <b>' +
        total +
        '</b> 题</span><span>一次答对 <b>' +
        score +
        '</b></span><span>连续答对 <b>' +
        streak +
        '</b></span></div>' +
        btn('reset', '重新计分');
    }
    function tap(p) {
      if (state.task === 2 && !done) {
        ui.play('hint', [{ points: [round.example], hide: true, detail: locationName(round.example) }]);
        return;
      }
      if (done) return ui.tap(p);
      const correct = p.pc === round.pc;
      if (correct) {
        hits.add(p.id);
        if (state.task === 0 || hits.size === round.targets.length) finish(false);
      } else {
        perfect = false;
        misses.add(p.id);
      }
      ui.tap(p, (correct ? (done ? '答对了' : '找对一处') : '再试一次') + ' · ' + readable(p));
    }
    function click(d) {
      if (d.task) return change('task', +d.task);
      if (d.naturals) return change('naturals', +d.naturals);
      if (d.answer && !done) {
        const p = round.example;
        if (+d.answer === round.pc) {
          finish(false);
          ui.tap(p, '答对了 · ' + readable(p));
        } else {
          perfect = false;
          misses.add(+d.answer);
          ui.tap(p, '选了 ' + roots[+d.answer] + '，再试一次');
        }
        return;
      }
      if (d.act === 'hint')
        return ui.play('hint', [
          { points: [round.example], hide: !done, detail: done ? readable(round.example) : '先听音高，再找位置' },
        ]);
      if (d.act === 'show') finish(true);
      else if (d.act === 'next' || d.act === 'reset') {
        if (d.act === 'reset') score = streak = total = 0;
        else if (!done) finish(true);
        start();
      }
      ui.update(done ? '答案是 ' + roots[round.pc] : prompt());
    }
    start();
    return { title: '指板随机找音', render, click, change, tap };
  }
  function intervals() {
    const state = { window: 0, task: 0, direction: 0, step: 4, notes: 1 };
    const whole = fretPoints();
    let start = whole.find((p) => p.i === 1 && p.f === 3),
      end = null;
    const inside = (p) => p.f >= ranges[state.window][0] && p.f <= ranges[state.window][1];
    function targets() {
      if (state.task) return end ? [end] : [];
      return intervalTargets(whole, start, (state.direction ? -1 : 1) * state.step).sort(
        (a, b) => Number(inside(b)) - Number(inside(a)) || Math.abs(a.f - start.f) - Math.abs(b.f - start.f),
      );
    }
    function change(field, value) {
      state[field] = value;
      if (field === 'task') {
        if (value) start = null;
        end = null;
      }
      if (!start || !inside(start)) {
        start = state.task ? null : whole.find((p) => p.i === 1 && p.f === ranges[state.window][0] + 3);
        end = null;
      }
      if (end && !inside(end)) end = null;
      ui.update();
    }
    function render() {
      const [low, high] = ranges[state.window],
        measuring = state.task === 1;
      const goal = targets(),
        dest = goal[0];
      const visible = goal.filter(inside);
      const delta = dest ? dest.midi - start.midi : (state.direction ? -1 : 1) * state.step;
      const label = (delta ? (delta > 0 ? '上行' : '下行') : '同音') + ' · ' + Math.abs(delta) + ' 个半音';
      const result = !start ? '点第一个位置，选起音' : measuring && !end ? '选择第二个音' : distance(delta);
      const selector = select(
        'step',
        '目标音程',
        intervalNames.map((n, i) => option(i, n + ' · ' + i + ' 半音', state.step === i)).join(''),
      );
      el('modes').innerHTML = group('task', '探索方式', ['指定音程', '两点测距'], state.task);
      el('controls').innerHTML =
        '<div class="settings row">' +
        rangeMenu(state.window) +
        (measuring
          ? start
            ? btn('restart', '重新选起音')
            : ''
          : selector + group('direction', '方向', ['上行', '下行'], state.direction)) +
        group('notes', '音名显示', ['只看选音', '显示音名'], state.notes) +
        '</div>';
      const caption = measuring && !end ? '' : label;
      const canPair = visible.some((p) => p.i !== start.i);
      el('cap').innerHTML =
        '<div class="pair"><strong>' +
        (start ? pitch(start) : '') +
        (dest ? ' → ' + pitch(dest) : '') +
        '</strong><span class="visible">' +
        result +
        '</span><span class="muted">' +
        caption +
        '</span></div>' +
        (start
          ? tools(
              audioBtn('first', '听起音'),
              dest ? audioBtn('sequence', '先后听', true) : '',
              canPair ? audioBtn('together', '同时听') : '',
            )
          : '');
      el('keyline').innerHTML =
        '<span>' +
        (measuring
          ? end
            ? '再次点弦，开始下一组'
            : start
              ? '点另一处，测量实际音高差'
              : '可跨弦比较两个位置'
          : '点任一品格，更换起音') +
        '</span>' +
        legend(
          sign('new', '起音') + sign('add', '目标音') + (measuring ? '' : ' · 范围内 ' + visible.length + ' 处'),
        );
      run(
        low,
        high,
        whole.filter(inside).map((p) => {
          if (p.id === start?.id) return { ...p, cls: 'p0 after', flag: '起音' };
          const target = visible.find((b) => p.id === b.id);
          if (target) return { ...target, cls: 'p1', flag: '目标音' };
          return { ...p, cls: 'layer', blank: !state.notes };
        }),
      );
      let info =
        dest && !visible.length
          ? '目标音在所选范围外'
          : !dest && !measuring
            ? '目标音超出吉他音域，请换起音或方向'
            : dest && !canPair
              ? '同弦的两个音可以先后听'
              : '按半音数显示常用音程名';
      el('base').innerHTML =
        '<span>' +
        (start ? '起音　' + locationName(start) + ' · ' + pitch(start) : '等待选择起音') +
        '</span>' +
        readout(info);
      const targetsText = visible.map(locationName).join('　');
      el('details').innerHTML =
        '<div class="side"><strong>' +
        (dest ? '目标音 ' + pitch(dest) : measuring ? (start ? '等待第二个音' : '依次点两个音') : '超出 0–20 品') +
        '</strong><span class="muted">' +
        (targetsText ||
          (dest ? '换到全指板查看' : measuring ? '选高音或低音都可以' : '当前六根弦的音域是 E2 到 C6')) +
        '</span></div>' +
        (dest && !visible.length
          ? btn('full', '查看全指板', 'strong')
          : dest && measuring
            ? btn('swap', '交换起音与目标音')
            : '');
    }
    function tap(p) {
      const raw = whole.find((x) => x.id === p.id);
      if (state.task && start && !end) end = raw;
      else {
        start = raw;
        end = null;
      }
      ui.tap(raw, end ? '目标音 · ' + readable(raw) : state.task ? '再点一个位置' : '已更换起音');
    }
    function click(d) {
      for (const k of ['task', 'direction', 'notes']) if (d[k]) return change(k, +d[k]);
      if (d.act === 'full') return change('window', ranges.length - 1);
      if (d.act === 'swap') {
        [start, end] = [end, start];
        ui.update();
        return;
      }
      if (d.act === 'restart') {
        end = start = null;
        ui.update();
        return;
      }
      const goal = targets();
      if (d.act === 'first') ui.play('first', listen([start]));
      if (d.act === 'sequence') ui.play('sequence', listen([start, goal[0]]));
      if (d.act === 'together')
        ui.play('together', [
          {
            points: [start, goal.find((p) => inside(p) && p.i !== start.i)],
            detail: distance(goal[0].midi - start.midi),
          },
        ]);
    }
    return { title: '音程关系探索', render, click, change, tap };
  }
  function triadLab() {
    const s = { key: 0, q: 0, group: 0, inv: 0, label: 0, all: 0 };
    const get = (inv) => triad(s.key, s.q, s.group, inv);
    function change(field, value) {
      s[field] = value;
      ui.update();
    }
    function render() {
      const g = ui.frame?.grip || get(s.inv);
      const quality = triads[s.q];
      const [root, third, fifth] = g.notes;
      const between = (a, b) => (b.rel - a.rel === 4 ? '大三度' : '小三度') + '（' + (b.rel - a.rel) + '）';
      const buttons = triads
        .map((q, i) =>
          pill('q', i, '<b>' + roots[s.key] + q.suffix + '</b><span>' + q.short + '</span>', s.q === i),
        )
        .join('');
      const strings = ['3 · 2 · 1', '4 · 3 · 2', '5 · 4 · 3', '6 · 5 · 4'];
      const menu = select(
        'group',
        '弦组',
        strings.map((text, i) => option(i, text + ' 弦', i === s.group)).join(''),
      );
      el('modes').innerHTML = group('all', '音位显示', ['当前指法', '全部和弦音'], s.all);
      el('controls').innerHTML =
        '<div class="picker">' +
        rootSelect(s.key) +
        '<div class="quality" role="group" aria-label="三和弦性质">' +
        buttons +
        '</div>' +
        menu +
        labels(s.label) +
        '</div>' +
        '<div class="choices" role="group" aria-label="转位">' +
        inversions
          .map((name, i) => {
            const grip = get(i);
            return (
              '<button type="button" class="shape" data-inv="' +
              i +
              '" aria-pressed="' +
              (g.inv === i) +
              '"><span><b>' +
              name +
              ' · ' +
              grip.sym +
              '</b><small>' +
              grip.points.map((p) => p.note).join(' · ') +
              '</small></span>' +
              mini(grip) +
              '</button>'
            );
          })
          .join('') +
        '</div>';
      el('cap').innerHTML =
        '<div class="pair"><strong>' +
        g.sym +
        '</strong><span>' +
        quality.short +
        '和弦 · ' +
        inversions[g.inv] +
        '</span></div>' +
        tools(audioBtn('arp', '分解听'), audioBtn('block', '一起听', true), audioBtn('cycle', '依次听三种'));
      el('keyline').innerHTML =
        toneList(g, s.label) +
        legend(sign('new', '最低音') + sign('add', '当前指法') + (s.all ? sign('', '其他和弦音') : ''));
      let cells = [];
      if (s.all) {
        for (const p of fretPoints()) {
          const role = g.notes.findIndex((t) => t.pc === p.pc);
          if (role < 0 || g.points.some((k) => k.id === p.id)) continue;
          cells.push({ ...p, ...g.notes[role], role, cls: 'other', flag: '其他和弦音' });
        }
      }
      g.points.forEach((p, i) =>
        cells.push({ ...p, cls: 'p' + p.role + (i === 0 ? ' after' : ''), flag: i === 0 ? '最低音' : '当前指法' }),
      );
      // Keep the visible window fixed when changing the quality of one inversion.
      const base = triad(s.key, 0, s.group, g.inv);
      ui.board(cells, { degrees: s.label, low: s.all ? 0 : base.lo - 1, high: s.all ? 20 : base.hi + 1 });
      const bass = g.points[0];
      el('base').innerHTML =
        '<div class="row"><span>6 → 1 弦</span>' +
        digits(g) +
        '<span class="quiet">× 不弹 · 0 空弦</span></div>' +
        readout('最低音 ' + pitch(bass) + ' 是' + roles[bass.role]);
      el('details').innerHTML =
        '<div class="side"><strong>' +
        root.note +
        ' → ' +
        third.note +
        ' → ' +
        fifth.note +
        '　' +
        quality.degrees.join(' · ') +
        '</strong><span class="muted">按根音叠三度　' +
        between(root, third) +
        ' + ' +
        between(third, fifth) +
        ' 半音</span></div>' +
        '<div class="side"><strong>由低到高　' +
        g.points.map(pitch).join(' → ') +
        '</strong><span class="muted">' +
        g.points.map(locationName).join('　') +
        '</span></div>';
    }
    function click(d) {
      for (const k of ['q', 'inv', 'label', 'all']) if (d[k]) return change(k, +d[k]);
      const g = get(s.inv);
      if (d.act === 'arp') ui.play('arp', listen(g.points));
      if (d.act === 'block') ui.play('block', [{ points: g.points, detail: g.sym }]);
      if (d.act === 'cycle')
        ui.play(
          'cycle',
          inversions.map((name, i) => {
            const grip = get(i);
            return { points: grip.points, grip, detail: name + ' · 最低音 ' + pitch(grip.points[0]) };
          }),
        );
    }
    return { title: '三和弦可视化', render, change, click, tap: (p) => ui.tap(p) };
  }
  return { find: findNotes(), interval: intervals(), triad: triadLab() };
}
