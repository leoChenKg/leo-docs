// The controller owns the lesson and answer state. The fretboard owns the
// viewport, WebGL projection, string hit testing and the instrument samples.
function createCaged({ player, app, redraw, show, mark }) {
  const music = createCagedMusic(player);
  const { forms, points, major, grip, closest, tone, nameOf } = music;
  const { lessons, make, grade, groups } = createCagedCourse(player, music);
  const shell = document.getElementById('xjc-shell');
  const part = (name) => /** @type {HTMLElement} */ (shell.querySelector('.xc-' + name));
  const tabs = part('tabs'),
    route = part('route'),
    top = part('top'),
    foot = part('foot'),
    dialog = document.createElement('dialog');
  dialog.className = 'xc-dialog';
  dialog.setAttribute('aria-label', 'CAGED 学习记录与原理');
  shell.append(dialog);
  const stageNames = ['指板认知', '五种基础指型与根音', '指型移动与移调'];
  const phases = ['学一学', '跟着练', '自己练', '换一个试试'];
  const levels = ['未开始', '学习中', '已跟练', '已独立完成', '已通过迁移练习'];
  const types = {
    name: '看位置识音',
    find: '看音名找位置',
    all: '找全同名音',
    octave: '找高八度',
    unison: '同音异弦',
    bass: '5、6 弦速记',
    identify: '指型识别',
    roots: '根音定位',
    complete: '由根音补全',
    restore: '还原指型',
    string: '逐弦识音',
    move: '移动指型',
    shift: '按半音移调',
    chord: '识别移动和弦',
    anchor: '从根音构建',
    mixed: '混合练习',
  };
  const ids = lessons.map((l) => l.id);
  const labels = { name: '音名', pitch: '音高', degree: '级数', dot: '圆点', blank: '空指板' };
  const storageKey = 'xianjian:caged:v1';
  const embedded = window.parent !== window;
  const initial = location.hash.slice(7);
  const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
  const byKey = new Map(points.map((p) => [p.key, p]));
  const point = (i, f) => byKey.get(i + '-' + f);
  const place = (p) => 6 - p.i + ' 弦 ' + (p.f ? p.f + ' 品' : '空弦');
  const sound = (p, pc = 0) => pitch(nameOf(p.m, pc), p.m);
  const signed = (n) => (n > 0 ? '+' + n : String(n));
  let progress = { last: ids[0], levels: {}, misses: [] };
  const bands = document.createElement('div');
  bands.className = 'xc-bands';
  app.querySelector('.xj-counts').before(bands);
  let active = false,
    restored = !embedded,
    touched = false,
    view = { first: 0, span: 8, full: false, live: false };
  let tab = initial === 'explore' || initial === 'practice' ? initial : 'learn';
  let lesson = lessons[0],
    phase = 0,
    openStage = 1,
    menu = false,
    collapsed = false;
  let study,
    explore,
    quiz,
    round,
    feedback = '',
    picked = null;
  const tempo = /** @type {HTMLInputElement} */ (document.getElementById('bpm'));
  let bpm = Number(tempo.value),
    looping = false,
    sequence = null,
    timer,
    paused = false;
  const setup = { type: 'name', shape: '', pc: '', max: '12', count: '5', help: 'none' };
  const isStudy = () => tab === 'learn' && phase === 0;
  const question = () => (tab === 'practice' ? round?.current : tab === 'learn' ? quiz : null);
  const lessonFor = (type) => lessons.find((l) => l.type === type) || lessons.find((l) => stepOf(l) === 2);
  const current = () => (tab === 'explore' ? explore : study);
  const stepOf = (l) => Number(l.id[0]);
  const setLevel = (value) => {
    progress.levels[lesson.id] = Math.max(progress.levels[lesson.id] || 0, value);
    save();
  };
  function save() {
    const data = JSON.stringify(progress);
    if (embedded) window.parent.postMessage({ type: 'xianjian:progress-write', data }, '*');
    else
      try {
        localStorage.setItem(storageKey, data);
      } catch {
        /* Private browsing may disable storage. */
      }
  }
  // Only restore bounded question parameters. Prompts and answers are always
  // regenerated locally, never interpreted as markup from browser storage.
  function read(data) {
    try {
      const record = JSON.parse(data);
      if (!record || !ids.includes(record.last)) return;
      progress.last = record.last;
      for (const id of ids) {
        const v = record.levels?.[id];
        if (Number.isInteger(v) && levels[v]) progress.levels[id] = v;
      }
      if (Array.isArray(record.misses))
        progress.misses = record.misses
          .filter(
            (r) =>
              r &&
              Object.hasOwn(types, r.type) &&
              Number.isInteger(r.seed) &&
              (r.shape == null || forms.includes(r.shape)) &&
              (r.pc == null || (Number.isInteger(r.pc) && major[r.pc])) &&
              (r.lesson == null || ids.includes(r.lesson)) &&
              [undefined, 5, 12, 20].includes(r.max) &&
              [undefined, 0, 1, 2].includes(r.variant),
          )
          .slice(-40);
    } catch {
      /* Invalid records can be discarded. */
    }
  }
  function resume() {
    const id = ids.includes(initial) ? initial : progress.last;
    lesson = lessons[ids.indexOf(id)];
    openStage = stepOf(lesson);
    study = studyDefaults();
  }
  resume();
  if (!embedded) {
    try {
      read(localStorage.getItem(storageKey));
      resume();
    } catch {}
  } else {
    function restore(e) {
      if (e.source !== window.parent || e.data?.type !== 'xianjian:progress') return;
      window.removeEventListener('message', restore);
      restored = true;
      if (touched) return;
      read(e.data.data);
      resume();
      if (active && tab === 'learn') showLesson(lesson.id);
    }
    window.addEventListener('message', restore);
    window.parent.postMessage({ type: 'xianjian:progress-read' }, '*');
  }

  function studyDefaults() {
    const id = lesson.id;
    const reference = id === '1.4' ? point(3, 5) : id === '1.5' || id === '1.7' ? point(1, 3) : point(0, 0);
    const form = lesson.shape || (id === '3.4' ? 'A' : 'E');
    const offset = id === '3.3' || id === '3.4' ? 3 : id === '3.5' ? 5 : 0;
    return {
      form,
      offset,
      base: offset,
      ref: reference,
      natural: false,
      relation: id === '1.4' ? 'same' : id === '1.5' ? 'up' : 'name',
      filter: 'all',
      ghost: true,
      label: stepOf(lesson) === 1 ? 'pitch' : 'name',
    };
  }
  function exploreFromLesson() {
    const q = question();
    const fromNote = (q && !q.q.shape) || (!q && stepOf(lesson) === 1);
    const form = q?.q.shape || (fromNote ? 'C' : study.form);
    const offset = fromNote && q ? closest('C', q.q.pc).offset : (q?.offset ?? (fromNote ? 0 : study.offset));
    return { form, offset, filter: 'single', layer: 'shape', degree: '', label: 'name', lock: '', previous: null };
  }
  explore = exploreFromLesson();
  const svg = (id) => `<svg class="ic" aria-hidden="true"><use href="#${id}"/></svg>`;
  /** @param {string | number} [value] */
  const button = (text, action, value = '', on = null, cls = '', disabled = false) =>
    `<button type="button" class="${cls}" data-act="${action}" data-val="${value}" ${on == null ? '' : 'aria-pressed="' + on + '"'} ${disabled ? 'disabled' : ''}>${text}</button>`;
  /** @param {string | number} [value] */
  const go = (text, action, value = '', disabled = false) =>
    button(text + '<span aria-hidden="true">→</span>', action, value, null, 'xc-go', disabled);
  const group = (name, action, options, value, cls = '') =>
    `<div class="xc-group ${cls}" role="group" aria-label="${name}">${Object.entries(options)
      .map(([v, text]) => button(text, action, v, String(value) === v))
      .join('')}</div>`;
  const select = (name, action, options, value, cls = '') =>
    `<label class="xc-select ${cls}"><span>${name}</span><select data-ctl="${action}" aria-label="${name}">${Object.entries(
      options,
    )
      .map(([v, text]) => `<option value="${v}" ${String(value) === v ? 'selected' : ''}>${text}</option>`)
      .join('')}</select>${svg('chevron')}</label>`;
  const formLabels = Object.fromEntries(forms.map((f) => [f, f + ' 型']));
  const roots = Object.fromEntries(majorKeys.map((n, i) => [i, n]));
  const line = (...args) => '<div class="xc-line">' + args.join('') + '</div>';
  const info = (text) => '<p class="xc-copy">' + text + '</p>';
  const badge = (t) => '<span class="xc-badge">' + t + '</span>';
  function title(name, prefix, after = '') {
    return `<div class="xc-heading"><h2>${prefix ? badge(prefix) : ''}${name}</h2>${after}</div>`;
  }

  function drawMenu() {
    tabs.innerHTML = `<div class="xc-tabs-in">
      ${tab === 'learn' ? button('<span aria-hidden="true">☰</span> 目录', 'menu', '', menu, 'xc-toggle') : ''}
      ${group('CAGED 练习入口', 'tab', { learn: '系统学习', explore: '自由探索', practice: '专项练习' }, tab, 'xc-navigation')}
      ${button('学习记录', 'history', '', null, 'xc-history')}</div>`;
    route.hidden = tab !== 'learn';
    shell.classList.toggle('xc-fold', collapsed);
    shell.classList.toggle('xc-open', menu);
    if (route.hidden) return;
    const complete = Object.values(progress.levels).filter((v) => v >= 3).length;
    route.innerHTML =
      `<div class="xc-route-head"><strong>学习路线</strong><span>${complete} / ${lessons.length}</span></div>
      <div class="xc-progress"><i style="width:${(complete / lessons.length) * 100}%"></i></div>` +
      stageNames
        .map((name, i) => {
          const n = i + 1;
          return (
            button(`<span>0${n}</span>${name}${svg('chevron')}`, 'stage', n, openStage === n, 'xc-stage') +
            (openStage === n
              ? '<div class="xc-topics">' +
                lessons
                  .filter((l) => stepOf(l) === n)
                  .map((l) => {
                    const level = progress.levels[l.id] || 0;
                    return button(
                      `<span>${l.id}</span>${l.title}<small aria-label="${levels[level]}">${level >= 3 ? '✓' : level ? '◐' : '○'}</small>`,
                      'lesson',
                      l.id,
                      l === lesson,
                    );
                  })
                  .join('') +
                '</div>'
              : '')
          );
        })
        .join('');
  }
  function ranges() {
    return group('指板范围', 'range', { segment: '分段', full: '全指板' }, view.full ? 'full' : 'segment');
  }
  function transposer(offset, limit) {
    return line(
      button('−1 品', 'delta', -1, null, '', offset === 0),
      `<b class="xc-value">${offset} 品</b>`,
      button('+1 品', 'delta', 1, null, '', offset === limit),
    );
  }
  function studyControls() {
    const { id } = lesson,
      s = study,
      g = grip(s.form, s.offset);
    let controls;
    if (stepOf(lesson) === 1) {
      if (['1.4', '1.5', '1.7'].includes(id)) {
        controls = line(
          `<b>${place(s.ref)} · ${sound(s.ref)}</b>`,
          group(
            '音高关系',
            'relation',
            { name: '同名音', same: '同音高', up: '高八度', down: '低八度' },
            s.relation,
          ),
        );
      } else
        controls = line(
          id === '1.1'
            ? '<b>6 → 1 弦　E A D G B E</b>'
            : select(
                '琴弦',
                'wire',
                Object.fromEntries(
                  player.tuning
                    .slice(0, id === '1.6' ? 2 : 6)
                    .map((m, i) => [i, 6 - i + ' 弦 · ' + pitch(player.names[m % 12], m)]),
                ),
                s.ref.i,
              ),
          id === '1.1'
            ? ''
            : group('音符', 'natural', { all: '全部音', natural: '自然音' }, s.natural ? 'natural' : 'all'),
          id === '1.1' ? '' : button('下一品 →', 'step'),
        );
    } else if (stepOf(lesson) === 2) {
      controls = line(
        `<b>${g.name} 大三和弦</b>`,
        group(
          '显示内容',
          'filter',
          { all: '完整指型', root: '只看根音', other: '其他音', dot: '隐藏音名' },
          s.filter,
        ),
      );
    } else {
      controls = line(
        select('指型', 'form', formLabels, s.form),
        transposer(s.offset, music.maxOffset(s.form)),
        button('保留原指型', 'ghost', '', s.ghost),
        `<b class="xc-value">${g.name} 大三和弦 · ${signed(s.offset - s.base)} 半音</b>`,
      );
    }
    return line(controls, ranges());
  }

  function exploreControls() {
    const s = explore,
      g = grip(s.form, s.offset),
      list = major[g.pc];
    const index = list.findIndex((v) => v.offset === g.offset);
    const changes =
      s.lock === 'shape'
        ? select('根音', 'root', roots, g.pc)
        : s.lock === 'chord'
          ? group('切换指型', 'form', formLabels, s.form)
          : line(select('根音', 'root', roots, g.pc), group('切换指型', 'form', formLabels, s.form));
    const intervals = scaleTones(g.pc, 'major').filter((t) => inLayer(s.layer, t, true));
    return (
      title(
        g.name + ' 大三和弦 · ' + g.form + ' 型',
        '探索',
        group('锁定条件', 'lock', { '': '自由切换', shape: '锁定指型', chord: '锁定和弦' }, s.lock),
      ) +
      line(
        changes,
        group('显示范围', 'filter', { single: '单型', all: '全部', pair: '相邻', shared: '共享音' }, s.filter),
        ranges(),
      ) +
      line(
        select(
          '图层',
          'layer',
          { shape: '和弦指法', root: '仅根音', arp: '和弦内音', major5: '大调五声音阶', major: '自然大调' },
          s.layer,
        ),
        select(
          '突出',
          'degree',
          { '': '所有音程', ...Object.fromEntries(intervals.map((t) => [t.degree, t.degree + ' · ' + t.name])) },
          s.degree,
        ),
        group('标记', 'label', labels, s.label),
        line(
          button('← 上一把位', 'neighbor', -1, null, '', s.lock === 'shape' || index === 0),
          button('下一把位 →', 'neighbor', 1, null, '', s.lock === 'shape' || index === list.length - 1),
        ),
      )
    );
  }

  function detail() {
    if (picked) {
      if (stepOf(lesson) === 1 && isStudy()) return place(picked) + ' · ' + sound(picked);
      const pc = grip(current().form, current().offset).pc;
      const interval = tone(picked.m, pc);
      return place(picked) + ' · ' + sound(picked, pc) + ' · ' + (interval ? interval.degree + ' 级' : '音阶外');
    }
    if (isStudy() && stepOf(lesson) === 1) {
      const s = study;
      if (['1.4', '1.5', '1.7'].includes(lesson.id)) {
        const target = related(s);
        return target.length ? '全指板匹配 ' + target.length + ' 处' : '超出当前吉他音域，请换一个参考音';
      }
      return place(s.ref) + ' · ' + sound(s.ref);
    }
    const s = current(),
      g = grip(s.form, s.offset);
    if (tab === 'explore' && s.label === 'blank') return '';
    const extra =
      tab === 'explore' && ['pair', 'shared'].includes(s.filter) ? ' / ' + neighbor(g).form + ' 型' : '';
    return (
      g.form +
      ' 型' +
      extra +
      '　' +
      g.frets.map((f) => (f < 0 ? '×' : f)).join(' ') +
      '　·　' +
      g.notes
        .filter((p) => p.m % 12 === g.pc)
        .map(place)
        .join('、') +
      ' 为根音'
    );
  }
  function playback() {
    const playing = sequence && !paused;
    return line(
      button(
        svg(playing ? 'xc-pause' : 'play') + (paused ? '继续' : playing ? '暂停' : '播放示范'),
        'play',
        '',
        null,
        'xc-play',
      ),
      button(svg('stop') + '停止', 'stop', '', null, '', !sequence && !picked),
      button('重播', 'replay'),
      select(
        '速度',
        'bpm',
        {
          40: '40 BPM',
          60: '60 BPM',
          80: '80 BPM',
          90: '90 BPM',
          100: '100 BPM',
          120: '120 BPM',
          [bpm]: bpm + ' BPM',
        },
        bpm,
      ),
      button('循环', 'loop', '', looping),
    );
  }
  function drawFoot() {
    const q = question();
    if (q) {
      foot.innerHTML = answerControls(q);
      return;
    }
    if (tab === 'practice') {
      foot.innerHTML = '';
      return;
    }
    const index = ids.indexOf(lesson.id);
    const chord = tab === 'explore' || stepOf(lesson) > 1;
    let legend = chord ? '<span class="xc-key">根音</span>　● 指法' : '点弦听音';
    if (tab === 'explore') {
      if (['pair', 'shared'].includes(explore.filter)) legend += '　<span class="xc-shared">◎ 共享位置</span>';
      if (['arp', 'major5', 'major'].includes(explore.layer)) legend += '　<span class="xc-extra">● 附加音</span>';
      if (explore.label === 'blank') legend = '点弦揭示音名';
    }
    const actions =
      tab === 'explore'
        ? line(
            button('听和弦', 'listen', 'chord'),
            button('听分解', 'listen', 'split'),
            button('听琶音', 'listen', 'arp'),
            button('听音阶', 'listen', 'scale'),
            button('连续五型', 'listen', 'tour', null, '', explore.lock === 'shape'),
          )
        : line(
            chord ? button('听和弦', 'listen', 'chord') : '',
            button('重新学习', 'lesson', lesson.id),
            go('开始跟练', 'phase', 1),
          );
    foot.innerHTML =
      `<div class="xc-status"><span>${legend}</span><output aria-live="polite">${detail()}</output></div>` +
      line('<div class="xc-transport">' + playback() + '</div>', actions) +
      (isStudy()
        ? `<div class="xc-task">${info(lesson.task)}${button(index === ids.length - 1 ? '去专项练习' : '下一课 →', 'nextLesson')}</div>`
        : '');
  }

  // The practice and lesson views use exactly the same input and grading rules.
  function fresh(recipe, help) {
    const q = make(recipe.type, recipe);
    return {
      q,
      recipe,
      offset: q.offset ?? 0,
      values: q.kind === 'grip' ? [...q.given] : [],
      help,
      hint: help === 'full' ? 2 : help === 'part' ? 1 : 0,
      reviewed: false,
      submitted: false,
    };
  }
  function selection(a) {
    return a.q.kind === 'move' ? [String(a.offset)] : a.values;
  }
  function practiceOptions() {
    const type = setup.type;
    const hasRange = groups[0].includes(type);
    const hasShape = !hasRange && type !== 'mixed' && type !== 'identify';
    const hasNote = ['find', 'all', 'move', 'shift', 'anchor'].includes(type);
    const opts = { type };
    if (hasShape && setup.shape) opts.shape = setup.shape;
    if (hasNote && setup.pc !== '') opts.pc = Number(setup.pc);
    if (hasRange) opts.max = Number(setup.max);
    return { opts, hasShape, hasNote, hasRange };
  }
  function practiceSetup() {
    const { hasShape, hasNote, hasRange } = practiceOptions();
    return `<div class="xc-config">${title('今天练什么？', '专项练习')}
      ${info('选择一个题型，或用混合练习检查三个阶段。作答后可以回看解析，单独重练错题。')}
      <div class="xc-types">${groups
        .map(
          (entries, i) =>
            `<div><b>${stageNames[i]}</b>${line(...entries.map((v) => button(types[v], 'type', v, v === setup.type)))}</div>`,
        )
        .join('')}</div>
      ${line(
        hasShape ? select('指型', 'shape', { ...formLabels, '': '随机' }, setup.shape) : '',
        hasNote
          ? select(
              '目标音',
              'pc',
              { ...(['find', 'all'].includes(setup.type) ? player.names : majorKeys), '': '随机' },
              setup.pc,
            )
          : '',
        hasRange ? select('范围', 'max', { 5: '0～5 品', 12: '0～12 品', 20: '0～20 品' }, setup.max) : '',
        select('数量', 'count', { 5: '5 题', 10: '10 题', 20: '20 题', 0: '不限' }, setup.count),
        select('提示', 'help', { none: '无提示', part: '部分提示', full: '完整提示' }, setup.help),
      )}
      ${line(button('混合练习', 'type', 'mixed', setup.type === 'mixed'), go('开始练习', 'start'), progress.misses.length ? button('重练错题 · ' + progress.misses.length, 'misses') : '')}</div>`;
  }
  function report() {
    const { total, alone, helped, revealed, skipped, errors } = round;
    const weak = [...new Set(errors.map((r) => types[r.type]))];
    return `<div class="xc-config">${title('本轮完成', '共 ' + total + ' 题')}
      <div class="xc-summary">${Object.entries({
        独立完成: alone,
        借助提示: helped,
        答错或查答案: revealed,
        跳过: skipped,
      })
        .map(([name, count]) => `<div><strong>${count}</strong>${name}</div>`)
        .join('')}</div>
      ${info(weak.length ? '建议再练练 ' + weak.join('、') : '这一轮没有错题。试试更换指型或把位。')}
      ${line(errors.length ? go('重练本轮错题', 'retryErrors') : '', button('再来一组', 'start'), button('返回设置', 'setup'))}</div>`;
  }
  function startRound(queue = null) {
    round = {
      queue,
      limit: queue ? queue.length : Number(setup.count),
      total: 0,
      alone: 0,
      helped: 0,
      revealed: 0,
      skipped: 0,
      errors: [],
      current: null,
    };
    tab = 'practice';
    nextQuestion();
  }
  const seed = () => Math.floor(Math.random() * 2 ** 32);
  function nextQuestion() {
    if (round.limit && round.total >= round.limit) {
      round.current = null;
      render();
      return;
    }
    const prev = round.current?.q;
    if (round.queue) round.current = fresh(round.queue[round.total], 'none');
    else {
      const { opts } = practiceOptions();
      for (let attempt = 0; attempt < 10; attempt++) {
        round.current = fresh({ ...opts, seed: seed() }, setup.help);
        const q = round.current.q;
        if (!prev || prev.prompt !== q.prompt || String(prev.given) !== String(q.given)) break;
      }
    }
    focusQuestion();
  }
  function focusQuestion() {
    const q = question().q;
    render({
      start: q.start,
      full: q.max > 5 && q.kind === 'points' && part('main').clientWidth >= 850,
      live: false,
    });
  }
  function record(a, skip = false) {
    const { recipe } = a;
    if (a.retry) return;
    const correct = a.result?.ok && !a.reviewed && !skip;
    const helped = a.hint || a.assisted;
    const same = (r) => r.seed === recipe.seed && r.type === recipe.type;
    progress.misses = progress.misses.filter((r) => !same(r));
    if (!correct) progress.misses = [...progress.misses, recipe].slice(-40);
    if (tab === 'practice') {
      round.total++;
      if (skip) round.skipped++;
      else if (!correct) round.revealed++;
      else if (helped) round.helped++;
      else round.alone++;
      if (!correct) round.errors.push(recipe);
    } else if (correct) {
      setLevel(helped ? 2 : phase + 1);
      return;
    }
    save();
  }
  function submit(reveal = false) {
    const a = question();
    if (a.submitted) return;
    a.reviewed = reveal;
    a.result = grade(a.q, selection(a));
    a.submitted = true;
    record(a);
    const firstMiss = byKey.get(a.result.missing[0]);
    if (a.q.kind === 'move') render({ start: Math.max(0, Number(a.q.answer[0]) - 1) });
    else if (firstMiss && !view.full && (firstMiss.f < view.first || firstMiss.f >= view.first + view.span))
      render({ start: Math.max(0, firstMiss.f - 2) });
    else render();
  }
  function questionHeader(a) {
    const { q, offset } = a;
    const intro =
      tab === 'practice'
        ? title(
            types[q.type],
            '第 ' +
              (round.total + (a.submitted || a.retry ? 0 : 1)) +
              ' 题' +
              (round.limit ? ' / ' + round.limit : ''),
            button('结束练习', 'finish'),
          )
        : '';
    return (
      intro +
      line(`<p class="xc-question">${q.prompt}</p>`, ranges()) +
      (q.kind === 'move' && !a.submitted
        ? line(transposer(offset, 11), '<span>拖动亮点或逐品移动，× 保持不动</span>')
        : '')
    );
  }
  function answerControls(a) {
    const { q, values, submitted, result } = a;
    const chosen = selection(a);
    const guide = a.hint === 2 || (tab === 'learn' && phase === 1);
    const checking = guide && chosen.length ? grade(q, chosen) : null;
    const choices =
      q.kind === 'choice'
        ? '<div class="xc-choices">' +
          q.choices
            .map((c) =>
              button(
                c,
                'choice',
                c,
                values.includes(c),
                (submitted || a.hint === 2) && q.answer.includes(c)
                  ? 'xc-right'
                  : submitted && values.includes(c)
                    ? 'xc-wrong'
                    : '',
                submitted,
              ),
            )
            .join('') +
          '</div>'
        : '';
    if (submitted) {
      const ok = result.ok && !a.reviewed;
      let message = a.reviewed
        ? '已查看答案'
        : ok
          ? a.retry
            ? '重练正确 · 保留首次成绩'
            : a.assisted
              ? '回答正确 · 借助探索'
              : '回答正确'
          : result.message;
      if (q.kind === 'grip' || q.kind === 'points')
        message += `　✓ ${result.right.length}　误选 ${result.wrong.length}　遗漏 ${result.missing.length}`;
      const next =
        tab === 'practice'
          ? go(round.limit === round.total ? '查看结果' : '下一题', 'next')
          : phase === 3
            ? go(lesson === lessons.at(-1) ? '去专项练习' : '下一课', 'nextLesson')
            : go(phases[phase + 1], 'phase', phase + 1);
      return (
        choices +
        `<div class="xc-answer" data-ok="${ok}" role="status"><b>${message}</b>${info(q.explain)}</div>` +
        line(button('重新练习', 'redo'), button('查看原理', 'principle'), next)
      );
    }
    const caption =
      q.kind === 'grip'
        ? '已选 ' + values.length + ' / 6 弦'
        : q.kind === 'points'
          ? '已选 ' + values.length + ' 处'
          : '';
    let help = a.hint ? q.hint : '';
    if (a.hint === 2) help += q.kind === 'choice' ? ' 正确选项已标出。' : ' 虚线圈提示目标位置。';
    const progressText =
      feedback ||
      (checking?.message ?? (a.retry ? '正在重练，保留首次成绩。' : a.assisted ? '已借助自由探索。' : ''));
    return (
      choices +
      `<div class="xc-feedback" role="status">${[caption, help, progressText].filter(Boolean).join('　') || '先试听，再选择答案。'}</div>` +
      line(
        line(
          button('清空', 'clear'),
          button(a.hint ? '加强提示' : '提示', 'hint', '', null, '', a.hint >= 2),
          button('查看答案', 'reveal'),
        ),
        line(tab === 'practice' ? button('跳过', 'skip') : '', go('提交答案', 'submit', '', !chosen.length)),
      )
    );
  }

  function drawPanel() {
    const q = question();
    part('board').hidden = tab === 'practice' && !q;
    if (tab === 'practice') {
      top.innerHTML = q ? questionHeader(q) : round ? report() : practiceSetup();
    } else if (tab === 'explore') top.innerHTML = exploreControls();
    else
      top.innerHTML =
        title(lesson.title, lesson.id, group('学习步骤', 'phase', phases, phase, 'xc-phase')) +
        (q ? questionHeader(q) : info(lesson.text) + studyControls());
    drawFoot();
  }
  function render(position = {}) {
    lastType = 'demo';
    feedback = '';
    stop(false);
    const focus = document.activeElement;
    const inside = focus instanceof HTMLElement && shell.contains(focus) && !app.contains(focus);
    drawMenu();
    drawPanel();
    show(position);
    if (inside && !focus.isConnected) {
      const controls = /** @type {NodeListOf<HTMLElement>} */ (shell.querySelectorAll('[data-act],[data-ctl]'));
      const replacement = [...controls].find(
        (el) =>
          el.tagName === focus.tagName &&
          el.dataset.act === focus.dataset.act &&
          el.dataset.val === focus.dataset.val &&
          el.dataset.ctl === focus.dataset.ctl,
      );
      replacement?.focus({ preventScroll: true });
    }
  }
  function showLesson(id, step = 0) {
    lesson = lessons[ids.indexOf(id)];
    openStage = stepOf(lesson);
    menu = false;
    progress.last = lesson.id;
    phase = step;
    tab = 'learn';
    setLevel(1);
    if (step) {
      quiz = fresh(
        { type: lesson.type, lesson: id, variant: step - 1, seed: seed() },
        step === 1 ? 'full' : 'none',
      );
      focusQuestion();
    } else {
      quiz = null;
      study = studyDefaults();
      render({ start: Math.max(0, study.offset - 1), full: id === '1.7' });
    }
    shell.parentElement.scrollTop = 0;
  }
  function history(confirm = false) {
    dialog.innerHTML =
      title(confirm ? '清空本地学习记录？' : '学习记录', '', button('关闭', 'close')) +
      (confirm
        ? info('将删除课程进度和错题，操作无法撤销。') +
          line(button('取消', 'history'), button('确认清空', 'reset'))
        : info('保存在当前浏览器。目录中的 ✓ 代表已独立完成。') +
          line(
            button('继续学习 · ' + progress.last, 'lesson', progress.last),
            button('重练错题 · ' + progress.misses.length, 'misses', '', null, '', !progress.misses.length),
          ) +
          lessons
            .map((l) =>
              button(
                `${l.id}　${l.title}<span>${levels[progress.levels[l.id] || 0]}</span>`,
                'lesson',
                l.id,
                null,
                'xc-record',
              ),
            )
            .join('') +
          button('清空记录', 'confirm'));
    if (!dialog.open) dialog.showModal();
  }

  function neighbor(g) {
    const list = major[g.pc],
      index = list.findIndex((v) => v.offset === g.offset);
    return list[index + 1] || list[index - 1];
  }
  function related(s) {
    const ref = s.ref;
    if (s.relation === 'name') return points.filter((p) => p.m % 12 === ref.m % 12);
    return points.filter((p) => p.m === ref.m + { up: 12, down: -12, same: 0 }[s.relation]);
  }
  function basics(pins) {
    const s = study,
      id = lesson.id;
    let shown, line;
    if (['1.4', '1.5', '1.7'].includes(id)) {
      shown = related(s);
      const other = shown.find((p) => Math.abs(p.i - s.ref.i) === 2);
      if (other) line = [s.ref.key, other.key];
    } else {
      shown = points.filter((p) =>
        id === '1.1'
          ? p.f === 0
          : (id === '1.6' ? p.i < 2 : p.i === s.ref.i) && (!s.natural || player.names[p.m % 12].length === 1),
      );
    }
    for (const p of shown) pins.set(p.key, { text: sound(p), css: '' });
    pins.set(s.ref.key, { text: sound(s.ref), css: 'root' });
    return { pins, line, allow3D: true };
  }
  function markShape(pins, g, label, filter = 'all') {
    g.frets.forEach((f, i) => {
      if (f < 0) {
        pins.set(i + '--1', { css: 'mute', text: '×' });
        return;
      }
      const p = point(i, f),
        t = tone(p.m, g.pc);
      if ((filter === 'root' && t.step) || (filter === 'other' && !t.step)) return;
      pins.set(p.key, {
        text: label === 'degree' ? t.degree : label === 'pitch' ? sound(p, g.pc) : label === 'dot' ? '' : t.name,
        css: (t.step ? '' : 'root ') + (label === 'dot' ? 'dot' : ''),
      });
    });
  }
  function inLayer(layer, t, inShape) {
    const triad = ['1', '3', '5'].includes(t.degree);
    return {
      shape: inShape && triad,
      root: !t.step,
      arp: triad,
      major5: triad || ['2', '6'].includes(t.degree),
      major: true,
    }[layer];
  }
  function exploration(pins) {
    const s = explore,
      g = grip(s.form, s.offset);
    const overlay = s.filter === 'pair' || s.filter === 'shared';
    const other = neighbor(g);
    const shapes = s.filter === 'all' ? major[g.pc] : overlay ? [g, other] : [g];
    if (!view.live && s.filter !== 'single' && s.label !== 'blank') {
      const last = view.first + view.span - 1;
      for (const [row, v] of shapes.entries()) {
        const from = Math.max(v.offset, view.first),
          to = Math.min(last, Math.max(...v.frets));
        if (from > to) continue;
        const band = document.createElement('span');
        band.textContent = v.form;
        band.title = v.form + ' 型 · ' + v.offset + '～' + Math.max(...v.frets) + ' 品';
        band.style.gridArea =
          (row % 2) + 1 + ' / ' + (from - view.first + 1) + ' / auto / ' + (to - view.first + 2);
        band.className = 'xc-band-' + v.form;
        bands.append(band);
      }
    }
    if (s.label !== 'blank') {
      const current = new Set(g.notes.map((p) => p.key));
      const matches = new Set(other.notes.map((p) => p.key));
      const inShape = new Set(shapes.flatMap((v) => v.notes.map((p) => p.key)));
      for (const p of points) {
        const t = tone(p.m, g.pc);
        if (!t || (s.degree && t.degree !== s.degree)) continue;
        const shared = overlay && current.has(p.key) && matches.has(p.key);
        if (s.filter === 'shared' && !shared) continue;
        const chord = inShape.has(p.key);
        const triad = ['1', '3', '5'].includes(t.degree);
        const penta = triad || ['2', '6'].includes(t.degree);
        if (!inLayer(s.layer, t, chord)) continue;
        const css = [
          !t.step ? 'root' : '',
          shared ? 'shared' : chord ? (overlay && !current.has(p.key) ? 'extra' : '') : penta ? 'extra' : 'hollow',
          s.label === 'dot' ? 'dot' : '',
        ].join(' ');
        const text = { degree: t.degree, name: t.name, pitch: sound(p, g.pc), dot: '' }[s.label];
        pins.set(p.key, { text, css, label: (text || '音符') + (shared ? '，共享位置' : '') });
      }
      if (s.filter === 'single' && s.layer === 'shape' && !s.degree)
        g.frets.forEach((f, i) => {
          if (f < 0) pins.set(i + '--1', { text: '×', css: 'mute' });
        });
    } else if (picked) pins.set(picked.key, { text: sound(picked, g.pc), css: 'selected' });
    return { pins, allow3D: true };
  }
  function questionPins(pins, a) {
    const { q, values, submitted, result } = a;
    const hint = a.hint >= 2 && !submitted;
    if (q.kind === 'move') {
      const offset = submitted ? Number(q.answer[0]) : a.offset;
      if (hint || submitted) {
        const ghost = grip(q.shape, submitted ? a.offset : Number(q.answer[0]));
        ghost.notes.forEach((p) => pins.set(p.key, { text: '', css: 'ghost' }));
      }
      markShape(pins, grip(q.shape, offset), submitted || hint ? 'name' : 'dot');
      return { pins, barre: offset, draggable: !submitted, allow3D: false };
    }
    for (const key of q.given || []) {
      pins.set(key, {
        text: q.kind === 'grip' ? nameOf(byKey.get(key).m, q.pc) : '',
        css: q.kind === 'grip' ? 'root' : 'target dot',
        label: '题目给定',
      });
    }
    if (q.kind !== 'choice') {
      if (hint)
        for (const k of q.answer)
          if (!pins.has(k) || q.kind === 'points') pins.set(k, { text: '', css: 'ghost', label: '提示位置' });
      const gradeNow = submitted ? result : hint ? grade(q, values) : null;
      for (const k of values) {
        const correct = gradeNow?.right.includes(k);
        pins.set(k, {
          text: !gradeNow ? '●' : correct ? '✓' : '×',
          css: !gradeNow ? 'selected' : correct ? 'selected right' : 'selected wrong',
          label: !gradeNow ? '已选' : correct ? '正确' : '误选',
        });
      }
      if (submitted) for (const k of result.missing) pins.set(k, { text: '+', css: 'missing', label: '遗漏' });
    } else if (submitted && q.given) {
      for (const k of q.given) {
        const p = byKey.get(k);
        if (p)
          pins.set(k, {
            text: q.type === 'chord' ? nameOf(p.m, q.pc) : player.names[p.m % 12],
            css: p.m % 12 === q.pc ? 'root' : '',
          });
      }
    }
    return { pins, hideTuning: !submitted && q.type === 'name', mute: q.kind === 'grip', allow3D: false };
  }
  function prepare(next) {
    bands.replaceChildren();
    const before = view.full;
    view = next;
    if (before !== next.full) drawPanel();
    const pins = new Map(),
      a = question();
    if (a) return questionPins(pins, a);
    if (tab === 'practice') return { pins, allow3D: false };
    if (tab === 'explore') return exploration(pins);
    if (stepOf(lesson) === 1) return basics(pins);
    const s = study;
    const moving = stepOf(lesson) === 3;
    if (moving && s.ghost && s.base !== s.offset) {
      for (const p of grip(s.form, s.base).notes) pins.set(p.key, { text: '', css: 'ghost' });
    }
    markShape(pins, grip(s.form, s.offset), s.filter === 'dot' ? 'dot' : s.label, s.filter);
    return { pins, draggable: moving, barre: moving ? s.offset : undefined, allow3D: true };
  }

  function pick(i, f) {
    touched = true;
    const p = point(i, f),
      k = i + '-' + f,
      a = question();
    if (sequence) stop(false);
    if (p) player.play(i, f, 0.84);
    if (a) {
      const { q } = a;
      if (a.submitted || !['points', 'grip'].includes(q.kind)) return;
      if (f > q.max) {
        feedback = '题目范围是 0～' + q.max + ' 品。';
        drawFoot();
        return;
      }
      if (q.kind === 'grip' && q.given.some((key) => key[0] === String(i))) {
        feedback = '这根弦的根音已给定，试试其他弦。';
        drawFoot();
        return;
      }
      feedback = '';
      if (a.values.includes(k)) a.values = a.values.filter((v) => v !== k);
      else {
        if (q.kind === 'grip') a.values = a.values.filter((v) => v[0] !== String(i));
        a.values.push(k);
      }
      redraw();
      drawFoot();
      return;
    }
    if (!p) return;
    picked = p;
    if (isStudy() && stepOf(lesson) === 1) {
      study.ref = p;
      drawPanel();
      redraw();
    } else if (tab === 'explore' && explore.label === 'blank') redraw();
    mark(k);
    drawFoot();
  }
  function drag(delta) {
    const a = question();
    if (a && (a.submitted || a.q.kind !== 'move')) return;
    const s = a || study;
    const form = a ? a.q.shape : s.form;
    s.offset = clamp(s.offset + delta, 0, a ? 11 : music.maxOffset(form));
    const end = Math.max(...grip(form, s.offset).frets);
    const start = s.offset < view.first || end >= view.first + view.span ? Math.max(s.offset - 1, 0) : view.first;
    render({ start });
  }

  // Playback always goes through the original sample player. One timer and
  // one playhead serve manual pauses, navigation, replay and backgrounding.
  function stop(update = true) {
    clearTimeout(timer);
    sequence = null;
    paused = false;
    picked = null;
    player.stop();
    mark(null);
    if (update && active) drawFoot();
  }
  function demoPath(type) {
    const s = current(),
      g = grip(s.form, s.offset);
    if (tab === 'explore') {
      if (type === 'tour' && s.lock !== 'shape') {
        const list = major[g.pc].slice(0, 5);
        return list.map((chord) => ({ chord, notes: chord.notes, beats: 2 }));
      }
      if (type === 'arp' || type === 'scale')
        return music.octave(g, type === 'arp' ? 'arp' : s.layer === 'major5' ? 'major5' : 'major');
    }
    if (isStudy() && stepOf(lesson) === 1) {
      if (lesson.id === '1.1') return points.filter((p) => p.f === 0);
      if (['1.4', '1.5', '1.7'].includes(lesson.id))
        return [
          s.ref,
          ...related(s)
            .filter((p) => p.key !== s.ref.key)
            .sort((a, b) => a.m - b.m),
        ];
      return points.filter(
        (p) =>
          (lesson.id === '1.6' ? p.i <= 1 : p.i === s.ref.i) &&
          p.f <= (lesson.id === '1.2' ? 3 : 12) &&
          (!s.natural || player.names[p.m % 12].length === 1),
      );
    }
    if (type === 'demo' && isStudy() && stepOf(lesson) === 3) {
      const shifts = { 3.1: [0, 1, 3, 8], 3.2: [0, 1], 3.3: [3, 5, 4], 3.4: [0, 3], 3.5: [5, 7, 3] };
      return shifts[lesson.id].map((n) => {
        const chord = grip(s.form, n);
        return { chord, notes: chord.notes, beats: 2 };
      });
    }
    if (type === 'chord') return [{ notes: g.notes, beats: 1 }];
    return g.notes;
  }
  let lastType = 'demo';
  function startPlayback(type) {
    stop(false);
    lastType = type;
    const items = demoPath(type);
    sequence = { items, index: 0 };
    advance();
  }
  function advance() {
    if (!sequence || paused) return;
    if (sequence.index >= sequence.items.length) {
      if (looping) sequence.index = 0;
      else {
        sequence = null;
        picked = null;
        mark(null);
        drawFoot();
        return;
      }
    }
    const item = sequence.items[sequence.index++];
    const { chord, notes } = item;
    const p = notes ? notes[0] : item;
    picked = p;
    if (chord) {
      Object.assign(current(), { form: chord.form, offset: chord.offset });
      drawPanel();
      show({ start: Math.max(0, chord.offset - 1) });
    } else if (!view.full && (p.f < view.first || p.f >= view.first + view.span))
      show({ start: Math.max(0, p.f - 1) });
    if (notes) {
      let index = 0;
      const strum = () => {
        const note = notes[index++];
        mark(note.key);
        player.play(note.i, note.f, 0.73);
        if (index < notes.length) timer = setTimeout(strum, 36);
        else timer = setTimeout(advance, (60000 / bpm) * item.beats - 36 * (notes.length - 1));
      };
      strum();
    } else {
      mark(p.key);
      player.play(p.i, p.f, 0.83);
      timer = setTimeout(advance, 60000 / bpm);
    }
    drawFoot();
  }

  function changeTab(value) {
    if (value === tab) return;
    if (value === 'explore') {
      if (question() && !question().submitted) question().assisted = true;
      if (tab === 'learn' || round?.current) explore = exploreFromLesson();
      explore.previous = { start: view.first, full: view.full, live: view.live, tab };
    }
    const returning = tab === 'explore' && explore.previous?.tab === value;
    tab = value;
    menu = false;
    const q = question()?.q;
    render(
      returning
        ? explore.previous
        : { start: q?.start ?? Math.max(0, current().offset - 1), full: false, live: false },
    );
    shell.parentElement.scrollTop = 0;
  }
  function changeExplore(action, value) {
    const s = explore,
      g = grip(s.form, s.offset);
    const list = major[g.pc];
    if (['neighbor', 'root', 'form'].includes(action)) {
      const to =
        action === 'neighbor'
          ? list[list.findIndex((v) => v.offset === g.offset) + Number(value)]
          : closest(
              action === 'form' ? value : s.form,
              action === 'root' ? Number(value) : g.pc,
              action === 'form' ? 0 : s.offset,
            );
      s.offset = to.offset;
      s.form = to.form;
      if (s.filter === 'all') s.filter = 'single';
      render({ start: Math.max(0, s.offset - 1), full: false });
      return;
    }
    s[action] = value;
    if (action === 'layer' || action === 'filter') s.degree = '';
    if (action === 'filter' && value === 'all') {
      render({ full: true });
      return;
    }
    if (action === 'filter' && value === 'single') {
      render({ start: Math.max(0, s.offset - 1), full: false });
      return;
    }
    if (action === 'filter' && ['pair', 'shared'].includes(value)) {
      const other = neighbor(g);
      const from = Math.min(g.offset, other.offset);
      const last = Math.max(...g.frets, ...other.frets);
      render({ start: from, full: last - from >= view.span });
      return;
    }
    render();
  }
  function principle(a) {
    const l =
      lessons.find((v) => v.id === a.recipe.lesson) ||
      lessons.find((v) => v.shape === a.q.shape && stepOf(v) === 2 && a.q.max === 5) ||
      lessonFor(a.q.type);
    dialog.innerHTML =
      title(l.title, l.id) +
      info(l.text) +
      info(l.task) +
      line(button('返回练习', 'close'), button('打开课程', 'lesson', l.id));
    dialog.showModal();
  }
  function handle(action, value) {
    touched = true;
    const a = question();
    switch (action) {
      case 'menu':
        if (matchMedia('(max-width: 980px)').matches) menu = !menu;
        else collapsed = !collapsed;
        drawMenu();
        return;
      case 'stage':
        openStage = openStage === +value ? 0 : +value;
        drawMenu();
        return;
      case 'history':
        history();
        return;
      case 'confirm':
        history(true);
        return;
      case 'close':
        dialog.close();
        return;
      case 'reset':
        dialog.close();
        progress = { last: ids[0], levels: {}, misses: [] };
        save();
        round = null;
        tab = 'learn';
        phase = 0;
        quiz = null;
        lesson = lessons[0];
        openStage = 1;
        study = studyDefaults();
        render({ start: 0, full: false, live: false });
        return;
      case 'lesson':
        dialog.close();
        showLesson(value);
        return;
      case 'tab':
        changeTab(value);
        return;
      case 'phase':
        if (+value !== phase) showLesson(lesson.id, Number(value));
        return;
      case 'nextLesson': {
        const next = lessons[ids.indexOf(lesson.id) + 1];
        if (next) showLesson(next.id);
        else changeTab('practice');
        return;
      }
      case 'range':
        render({ full: value === 'full' });
        return;
      case 'play':
        if (!sequence) startPlayback('demo');
        else if (paused) {
          paused = false;
          advance();
        } else {
          clearTimeout(timer);
          paused = true;
          sequence.index--;
          player.stop();
          drawFoot();
        }
        return;
      case 'bpm':
        tempo.value = value;
        tempo.dispatchEvent(new Event('input'));
        return;
      case 'stop':
        stop();
        return;
      case 'listen':
        startPlayback(value);
        return;
      case 'loop':
        looping = !looping;
        drawFoot();
        return;
      case 'replay':
        startPlayback(lastType);
        return;
      case 'delta':
        drag(Number(value));
        return;
      case 'type':
        setup.type = value;
        setup.pc = '';
        setup.shape = '';
        render();
        return;
      case 'start':
        startRound();
        return;
      case 'misses':
        dialog.close();
        startRound([...progress.misses]);
        return;
      case 'retryErrors':
        startRound([...round.errors]);
        return;
      case 'finish':
        round.current = null;
        render();
        return;
      case 'setup':
        round = null;
        render();
        return;
      case 'principle':
        principle(a);
        return;
      case 'skip':
        record(a, true);
        nextQuestion();
        return;
      case 'next':
        nextQuestion();
        return;
      case 'choice':
        feedback = '';
        a.values = [value];
        drawFoot();
        return;
      case 'hint':
        a.hint++;
        render();
        return;
      case 'submit':
        submit();
        return;
      case 'reveal':
        submit(true);
        return;
      case 'clear':
        a.values = a.q.kind === 'grip' ? [...a.q.given] : [];
        a.offset = a.q.offset ?? 0;
        focusQuestion();
        return;
      case 'redo':
        if (tab === 'practice') round.current = fresh(a.recipe, 'none');
        else quiz = fresh(a.recipe, phase === 1 ? 'full' : 'none');
        question().retry = true;
        focusQuestion();
        return;
    }
    if (tab === 'practice') {
      setup[action] = value;
      render();
      return;
    }
    if (tab === 'explore') {
      changeExplore(action, value);
      return;
    }
    switch (action) {
      case 'wire':
        study.ref = point(Number(value), 0);
        render({ start: 0 });
        return;
      case 'natural':
        study.natural = value === 'natural';
        break;
      case 'step': {
        let next = study.ref.f;
        do next = (next + 1) % fretCount;
        while (study.natural && player.names[point(study.ref.i, next).m % 12].length > 1);
        if (!view.full && (next < view.first || next >= view.first + view.span)) show({ start: next });
        pick(study.ref.i, next);
        return;
      }
      case 'form':
        study.form = value;
        study.offset = clamp(study.offset, 0, music.maxOffset(value));
        break;
      case 'ghost':
        study.ghost = !study.ghost;
        break;
      default:
        study[action] = value;
    }
    render();
  }

  function syncTempo() {
    bpm = Number(tempo.value);
    if (active && !question()) drawFoot();
  }
  tempo.addEventListener('input', syncTempo);
  for (const id of ['slower', 'faster']) document.getElementById(id).addEventListener('click', syncTempo);

  shell.addEventListener('click', (e) => {
    if (!(e.target instanceof Element)) return;
    const control = /** @type {HTMLButtonElement | null} */ (e.target.closest('[data-act]'));
    if (!control) {
      if (menu && !route.contains(e.target)) {
        menu = false;
        drawMenu();
      }
      return;
    }
    handle(control.dataset.act, control.dataset.val);
    if (e.detail === 0 && !control.isConnected) {
      const replacement = [...shell.querySelectorAll('button')].find(
        (b) => b.dataset.act === control.dataset.act && b.dataset.val === control.dataset.val && !b.disabled,
      );
      (replacement || top.querySelector('button') || tabs.querySelector('button'))?.focus({ preventScroll: true });
    }
  });
  shell.addEventListener('change', (e) => {
    if (e.target instanceof HTMLSelectElement && e.target.dataset.ctl) handle(e.target.dataset.ctl, e.target.value);
  });
  shell.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && menu) {
      menu = false;
      drawMenu();
    }
  });
  return {
    enter() {
      active = true;
      shell.hidden = false;
      part('board').append(app);
      if (tab === 'learn') {
        progress.last = lesson.id;
        if (!progress.levels[lesson.id]) progress.levels[lesson.id] = 1;
        if (restored || touched) save();
      }
      drawMenu();
      drawPanel();
      show({
        start: question()?.q.start ?? Math.max(0, current().offset - 1),
        full: isStudy() && lesson.id === '1.7',
      });
    },
    leave() {
      active = false;
      bands.replaceChildren();
      shell.after(app);
      shell.hidden = true;
      dialog.close();
    },
    prepare,
    pick,
    drag,
    stop,
  };
}
