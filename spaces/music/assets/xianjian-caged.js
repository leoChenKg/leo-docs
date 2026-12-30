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
  const stageNames = [
    '指板认知',
    '五种基础指型与根音',
    '指型移动与移调',
    '五型连接',
    '音程与三和弦',
    '琶音',
    '音阶系统',
    '和弦扩展',
    '综合应用',
  ];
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
    next: '判断相邻指型',
    shared: '找共享音',
    connect: '补全下一型',
    order: '五型排序',
    map: '全指板还原',
    transpose: '换调定位',
    interval: '识别音程',
    locate: '定位音程',
    third: '补回三音',
    triad: '构建三和弦',
    inversion: '识别转位',
    voice: '还原指定转位',
    chordTones: '找全和弦内音',
    follow: '跟灯演奏',
    degrees: '按级数演奏',
    memory: '记忆复弹',
    descend: '琶音下行',
    arpBridge: '跨把位琶音',
    addPenta: '补五声音阶',
    addScale: '补自然音阶',
    extract: '从音阶找和弦',
    scaleDegree: '定位音级',
    scaleRun: '一个八度演奏',
    relative: '关系大小调',
    scaleBridge: '跨把位音阶',
    changeThird: '大小转换',
    addSeventh: '添加七音',
    suspend: '挂二与挂四',
    formula: '认音程公式',
    repair: '和弦纠错',
    construct: '独立构建',
    hear: '对比听辨',
    openLoop: '低把位进行',
    localLoop: '局部三和弦进行',
    closeMove: '就近连接',
    landRoot: '根音落点',
    landTone: '和弦音落点',
    linkPentatonic: '五声音阶连接',
    topVoice: '固定高音配和弦',
    arrange: '连续旋律编配',
    mixed: '混合练习',
  };
  const stringGroups = { 654: '6、5、4 弦', 543: '5、4、3 弦', 432: '4、3、2 弦', 321: '3、2、1 弦' };
  const inversions = ['原位', '第一转位', '第二转位'];
  const degrees = ['1', '3', '5'];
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
  const setup = {
    type: 'name',
    shape: '',
    pc: '',
    strings: '',
    mode: '',
    quality: '',
    simple: '',
    max: '12',
    count: '5',
    help: 'none',
  };
  const isStudy = () => tab === 'learn' && phase === 0;
  const question = () => (tab === 'practice' ? round?.current : tab === 'learn' ? quiz : null);
  const lessonFor = (type) => lessons.find((l) => l.type === type) || lessons.find((l) => stepOf(l) === 2);
  const current = () => (tab === 'explore' ? explore : study);
  const stepOf = (l) => Number(l.id[0]);
  const connecting = () => isStudy() && stepOf(lesson) === 4;
  const harmony = () => (isStudy() || tab === 'explore') && ['intervals', 'triads'].includes(current().layer);
  const melody = () => (isStudy() || tab === 'explore') && current().layer === 'melody';
  const extending = () => (isStudy() || tab === 'explore') && current().layer === 'extensions';
  const jamming = () => (isStudy() || tab === 'explore') && current().layer === 'jam';
  const jamType = (type) => groups[8].includes(type);
  const extensionType = (type) => groups[7].includes(type);
  const hiddenChord = (a) => a && extensionType(a.q.type) && a.q.kind === 'choice' && !a.submitted;
  const pathType = (type) => groups[5].includes(type) || groups[6].includes(type);
  const setLevel = (value) => {
    progress.levels[lesson.id] = Math.max(progress.levels[lesson.id] || 0, value);
    save();
  };
  function save() {
    const data = JSON.stringify({ ...progress, version: 5 });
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
              (r.strings == null || (typeof r.strings === 'string' && Object.hasOwn(stringGroups, r.strings))) &&
              (r.pc == null || (Number.isInteger(r.pc) && major[r.pc])) &&
              (r.lesson == null || ids.includes(r.lesson)) &&
              (r.quality == null || music.qualities.includes(r.quality)) &&
              (r.simple == null || typeof r.simple === 'boolean') &&
              (r.minor == null || typeof r.minor === 'boolean') &&
              [undefined, 5, 12, 20].includes(r.max) &&
              [undefined, 0, 1, 2].includes(r.variant),
          )
          .slice(-40)
          .map((r) => {
            if (r.type !== 'mixed' || r.legacy || record.version === 5) return r;
            return { ...r, legacy: [2, 3, 4].includes(record.version) ? record.version : true };
          });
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
    if (jamType(lesson.type)) return cagedJamDefaults(lesson.type);
    if (extensionType(lesson.type)) return cagedExtensionDefaults(lesson.type);
    if (pathType(lesson.type)) return cagedPathDefaults(lesson.type);
    if (stepOf(lesson) === 4) {
      const pair = ['4.2', '4.3'].includes(id);
      return {
        form: pair ? 'A' : 'C',
        offset: pair ? 3 : 0,
        filter: pair ? 'pair' : id === '4.1' ? 'build' : 'all',
        layer: 'shape',
        label: 'name',
        direction: 'up',
        style: 'strum',
      };
    }
    if (stepOf(lesson) === 5) {
      return {
        form: 'A',
        offset: 3,
        layer: ['5.1', '5.2', '5.3'].includes(id) ? 'intervals' : 'triads',
        strings: '321',
        inversion: 0,
        label: 'degree',
        sameString: id === '5.1',
        degrees: id === '5.3' ? ['1', '5'] : [...degrees],
      };
    }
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
    if (q?.q.kind === 'progression') {
      const { type, pc, group, route, steps } = q.q;
      const s = cagedJamDefaults(type, pc, group);
      if (s.approach === 'near' && route) s.approach = 'local';
      return { ...s, route, bar: steps[q.step].index };
    }
    if (q && extensionType(q.q.type)) {
      const { type, shape, offset, quality, simple } = q.q;
      // A blind comparison must open at the same reference for every answer.
      if (hiddenChord(q)) return { ...cagedExtensionDefaults(''), form: shape, offset };
      const defaults = cagedExtensionDefaults(type);
      return {
        ...defaults,
        form: shape,
        offset,
        quality,
        simple,
        reference: quality === 'major' ? 'minor' : defaults.reference === quality ? 'major' : defaults.reference,
      };
    }
    if (q && pathType(q.q.type)) {
      const { type, shape, offset, layer, minor, cross } = q.q;
      return { ...cagedPathDefaults(type), form: shape, offset, pathLayer: layer, minor, cross };
    }
    if (q && (groups[3].includes(q.q.type) || groups[4].includes(q.q.type))) {
      const { type, pc, shape, strings, inversion } = q.q;
      const g = closest(shape || 'A', pc, q.offset);
      const layer = strings ? 'triads' : groups[4].includes(type) ? 'intervals' : 'shape';
      const keys = q.q.given || (q.submitted ? [...q.result.right, ...q.result.missing] : q.values);
      const voicing = strings && music.triads(pc, strings).find((v) => v.notes.every((p) => keys.includes(p.key)));
      return {
        form: g.form,
        offset: g.offset,
        label: layer === 'shape' ? 'name' : 'degree',
        filter: type === 'shared' ? 'pair' : ['map', 'order'].includes(type) ? 'all' : 'single',
        layer,
        strings: strings || '321',
        inversion: voicing?.inversion ?? inversion ?? 0,
        bassFret: voicing?.notes[0].f,
        degrees: [...degrees],
        lock: '',
        degree: '',
        direction: 'up',
        style: 'strum',
      };
    }
    if (!q && stepOf(lesson) >= 4) {
      const other = study.filter === 'other' && neighbor(grip(study.form, study.offset));
      const filter = study.filter === 'build' ? 'all' : other ? 'single' : study.filter;
      return {
        ...study,
        form: other ? other.form : study.form,
        offset: other ? other.offset : study.offset,
        filter: filter || 'single',
        lock: '',
        degree: '',
        degrees: [...(study.degrees || degrees)],
      };
    }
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
    `<label class="xc-select ${cls}"><span>${name}</span><select data-ctl="${action}" aria-label="${name}">${(options instanceof
    Map
      ? [...options]
      : Object.entries(options)
    )
      .map(([v, text]) => `<option value="${v}" ${String(value) === v ? 'selected' : ''}>${text}</option>`)
      .join('')}</select>${svg('chevron')}</label>`;
  const formLabels = Object.fromEntries(forms.map((f) => [f, f + ' 型']));
  const roots = Object.fromEntries(majorKeys.map((n, i) => [i, n]));
  const line = (...args) => '<div class="xc-line">' + args.join('') + '</div>';
  const info = (text) => '<p class="xc-copy">' + text + '</p>';
  const badge = (t) => '<span class="xc-badge">' + t + '</span>';
  const qualityOptions = new Map([['', '随机']]);
  for (const key of music.qualities) qualityOptions.set(key, music.qualityNames[key]);
  const controls = { button, group, select, line, place, formLabels, ranges, byKey, roots };
  const paths = createCagedPaths(music, controls);
  const extensions = createCagedExtensions(music, controls);
  const jam = createCagedJam(music, { ...controls, stringGroups });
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
    if (jamming()) return jam.controls(study);
    if (extending()) return extensions.controls(study);
    if (melody()) return paths.controls(study, stepOf(lesson) === 6);
    if (connecting()) return connectionControls();
    if (harmony()) return harmonyControls();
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

  function positionControls(s, g) {
    const list = major[g.pc];
    const index = list.findIndex((v) => v.offset === g.offset);
    return line(
      button('← 上一把位', 'neighbor', -1, null, '', s.lock === 'shape' || index === 0),
      button('下一把位 →', 'neighbor', 1, null, '', s.lock === 'shape' || index === list.length - 1),
    );
  }

  function connectionControls() {
    const s = study,
      g = grip(s.form, s.offset);
    const other = neighbor(g);
    const shown = s.filter === 'other' ? other : g;
    const filters = {
      single: g.form + ' 型',
      other: other.form + ' 型',
      pair: '两型叠加',
      shared: '只看共享音',
      build: '逐型加入',
      all: '完整分布',
    };
    return (
      line(
        line(select('根音', 'root', roots, g.pc), group('起始指型', 'form', formLabels, s.form)),
        positionControls(s, g),
        ranges(),
      ) +
      line(
        select('显示', 'filter', filters, s.filter, 'xc-compare'),
        tourOptions(s),
        '<b>' +
          g.name +
          ' 大三和弦 · ' +
          shown.form +
          ' 型　' +
          shown.offset +
          '～' +
          Math.max(...shown.frets) +
          ' 品</b>',
      )
    );
  }

  function tourOptions(s) {
    return line(
      select('演示', 'style', { strum: '扫弦', split: '逐弦分解' }, s.style || 'strum'),
      select('方向', 'direction', { up: '低到高', down: '高到低', both: '往返' }, s.direction || 'up'),
    );
  }

  function layerControl(s) {
    return select(
      '图层',
      'layer',
      {
        shape: '和弦指法',
        root: '仅根音',
        intervals: '音程对照',
        triads: '局部三和弦',
        melody: '琶音与音阶',
        extensions: '和弦扩展',
        jam: '综合应用',
        arp: '和弦内音',
        major5: '大调五声音阶',
        major: '自然大调',
      },
      s.layer,
    );
  }

  // Choose an ascending set relative to the first root position. If a voicing
  // would cross fret 20, use its lower octave on the same three strings.
  function voicings(s) {
    const options = music.triads(grip(s.form, s.offset).pc, s.strings);
    const root = options.findIndex((v) => v.inversion === 0);
    return inversions.map((_, i) => options[root + i] || options.find((v) => v.inversion === i));
  }

  function harmonyNotes(s) {
    const g = grip(s.form, s.offset);
    if (s.layer === 'triads') {
      const chosen = s.bassFret != null && music.triads(g.pc, s.strings).find((v) => v.notes[0].f === s.bassFret);
      return (chosen || voicings(s)[s.inversion]).notes;
    }
    if (!s.sameString) return g.notes;
    const { i, f } = g.notes[0];
    const start = f + 7 < fretCount ? f : f - 12;
    return [0, 4, 7].map((step) => point(i, start + step));
  }

  function harmonyControls() {
    const s = current(),
      g = grip(s.form, s.offset);
    const triad = s.layer === 'triads';
    const settings = line(
      select('根音', 'root', roots, g.pc),
      triad ? select('弦组', 'strings', stringGroups, s.strings) : select('指型', 'form', formLabels, s.form),
    );
    const choices = triad
      ? line(group('三和弦转位', 'inversion', inversions, s.inversion), button('下一转位 →', 'invert'))
      : group('观察方式', 'basis', { string: '同弦推算', grip: '回到指型' }, s.sameString ? 'string' : 'grip');
    const chips = scaleTones(g.pc, 'major')
      .filter((t) => degrees.includes(t.degree))
      .map((t) =>
        button(
          t.degree + ' · ' + t.name + '　' + t.step + ' 半音',
          'component',
          t.degree,
          s.degrees.includes(t.degree),
        ),
      );
    return (
      (tab === 'explore' ? title(g.name + ' 大三和弦', '探索', layerControl(s)) : '') +
      '<div class="xc-line xc-harmony">' +
      settings +
      choices +
      ranges() +
      '</div>' +
      line(
        '<div class="xc-components" role="group" aria-label="选择一个或多个和弦音">' + chips.join('') + '</div>',
        line(
          '<span>可多选试听</span>',
          group('标记', 'label', { name: '音名', degree: '级数', pitch: '音高' }, s.label),
        ),
      )
    );
  }

  function exploreControls() {
    if (jamming()) return title('综合应用', '探索', layerControl(explore)) + jam.controls(explore);
    if (extending()) return title('和弦扩展', '探索', layerControl(explore)) + extensions.controls(explore);
    if (melody()) return title('琶音与音阶', '探索', layerControl(explore)) + paths.controls(explore, false);
    if (harmony()) return harmonyControls();
    const s = explore,
      g = grip(s.form, s.offset);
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
        layerControl(s),
        select(
          '突出',
          'degree',
          { '': '所有音程', ...Object.fromEntries(intervals.map((t) => [t.degree, t.degree + ' · ' + t.name])) },
          s.degree,
        ),
        group('标记', 'label', labels, s.label),
        positionControls(s, g),
      )
    );
  }

  function detail() {
    if (extending()) return extensions.detail(current(), picked, sequence?.items[sequence.index - 1]?.now);
    if (melody()) return paths.detail(current(), picked);
    if (picked) {
      if (stepOf(lesson) === 1 && isStudy()) return place(picked) + ' · ' + sound(picked);
      const pc = grip(current().form, current().offset).pc;
      const interval = tone(picked.m, pc);
      const now = sequence?.items[sequence.index - 1]?.now;
      return (
        (now ? now + '　' : '') +
        place(picked) +
        ' · ' +
        sound(picked, pc) +
        ' · ' +
        (interval ? interval.degree + ' 级' : '音阶外')
      );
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
    if (harmony()) {
      const notes = harmonyNotes(s);
      const names = notes.map((p) => nameOf(p.m, g.pc)).join('  ');
      if (s.layer === 'intervals') {
        if (s.sameString)
          return '第 ' + (6 - notes[0].i) + ' 弦 · ' + notes.map((p) => p.f + ' 品 ' + sound(p, g.pc)).join(' → ');
        return g.name + ' 大三和弦 · ' + g.form + ' 型　' + names;
      }
      const source = major[g.pc].find((v) => notes.every((p) => v.frets[p.i] === p.f));
      const bass = nameOf(notes[0].m, g.pc);
      return [
        g.name + (s.inversion ? '/' + bass : '') + ' · ' + inversions[s.inversion],
        '最低音 ' + bass + '，根音 ' + g.name,
        notes.map((p) => p.f).join(' ') + ' 品 · ' + names,
        source ? '取自 ' + source.form + ' 型' : '',
      ]
        .filter(Boolean)
        .join('　');
    }
    if (connecting()) {
      const other = neighbor(g);
      if (['pair', 'shared'].includes(s.filter)) {
        const same = music.shared(g, other);
        return (
          g.form +
          ' / ' +
          other.form +
          ' 型 · ' +
          (same.map((p) => place(p) + ' ' + nameOf(p.m, g.pc)).join('、') || '没有同弦同品的共享音')
        );
      }
      if (s.filter === 'build' || s.filter === 'all')
        return connectionShapes(s, g)
          .map((v) => v.form)
          .join(' → ');
      const shown = s.filter === 'other' ? other : g;
      return shown.form + ' 型　' + shown.frets.map((f) => (f < 0 ? '×' : f)).join(' ');
    }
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
  function speedControl() {
    return select(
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
      speedControl(),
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
    if (jamming()) {
      foot.innerHTML =
        jam.transport(current(), sequence, paused, lastType, speedControl(), picked) +
        (isStudy()
          ? '<div class="xc-task">' +
            info(lesson.task) +
            line(
              go('开始跟练', 'phase', 1),
              button(index === ids.length - 1 ? '去专项练习' : '下一课 →', 'nextLesson'),
            ) +
            '</div>'
          : '');
      return;
    }
    const chord = tab === 'explore' || stepOf(lesson) > 1;
    const showingPath = melody();
    let legend = chord ? '<span class="xc-key">根音</span>　● 指法' : '点弦听音';
    if (extending())
      legend = '<span class="xc-key">根音</span>　● 和弦音　<span class="xc-extra">◎ 变化音</span>　◌ 对照位置';
    else if (showingPath) legend = paths.legend(current());
    else if (harmony()) {
      legend = '<span class="xc-key">根音</span>　● 和弦音';
      if (current().layer === 'triads') legend += '　<span class="xc-extra">▢ 最低音</span>';
    } else if (connecting() || tab === 'explore') {
      if (['pair', 'shared'].includes(current().filter)) legend += '　<span class="xc-shared">◎ 共享位置</span>';
    }
    if (tab === 'explore') {
      if (['arp', 'major5', 'major'].includes(explore.layer)) legend += '　<span class="xc-extra">● 附加音</span>';
      if (explore.label === 'blank') legend = '点弦揭示音名';
    }
    const listening = extending()
      ? line(button('听对比', 'listen', 'compare'), button('逐弦分解', 'listen', 'split'))
      : showingPath
        ? paths.actions(current(), isStudy() && stepOf(lesson) === 6)
        : harmony()
          ? line(
              button('听所选音', 'listen', 'chord'),
              current().layer === 'triads' ? voicingActions(current()) : '',
            )
          : connecting()
            ? line(button('听当前指型', 'listen', 'chord'), button('连续五型', 'listen', 'tour'))
            : '';
    const actions =
      tab === 'explore'
        ? listening ||
          line(
            button('听和弦', 'listen', 'chord'),
            button('听分解', 'listen', 'split'),
            button('听琶音', 'listen', 'arp'),
            button('听音阶', 'listen', 'scale'),
            explore.lock === 'shape' ? '' : line(tourOptions(explore), button('连续五型', 'listen', 'tour')),
          )
        : line(
            listening || (chord ? button('听和弦', 'listen', 'chord') : ''),
            button('重新学习', 'lesson', lesson.id),
            go('开始跟练', 'phase', 1),
          );
    foot.innerHTML =
      (extending() ? extensions.comparison(current()) : '') +
      (showingPath ? paths.strip(current(), sequence) : '') +
      `<div class="xc-status"><span>${legend}</span><output aria-live="polite">${detail()}</output></div>` +
      line('<div class="xc-transport">' + playback() + '</div>', actions) +
      (isStudy()
        ? `<div class="xc-task">${info(lesson.task)}${button(index === ids.length - 1 ? '去专项练习' : '下一课 →', 'nextLesson')}</div>`
        : '');
    if (showingPath && sequence) {
      const step = foot.querySelector('.xc-steps [aria-pressed="true"]');
      if (step instanceof HTMLElement)
        step.parentElement.scrollLeft = step.offsetLeft - step.parentElement.clientWidth / 2;
    }
  }

  function voicingActions(s) {
    const bass = harmonyNotes(s)[0];
    const other = music
      .triads(grip(s.form, s.offset).pc, s.strings)
      .find((v) => v.inversion === s.inversion && v.notes[0].f !== bass.f);
    return (
      button('连听三种转位', 'listen', 'inversions') +
      (other ? button(other.notes[0].f < bass.f ? '低八度' : '高八度', 'octave', other.notes[0].f) : '')
    );
  }

  // The practice and lesson views use exactly the same input and grading rules.
  function fresh(recipe, help) {
    const q = make(recipe.type, recipe);
    return {
      q,
      recipe,
      offset: q.offset ?? 0,
      step: 0,
      values:
        q.kind === 'progression'
          ? q.steps.map(jam.initial)
          : q.kind === 'grip' || q.kind === 'build'
            ? [...q.given]
            : [],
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
    const hasStrings = ['triad', 'inversion', 'voice', 'localLoop', 'closeMove', 'arrange'].includes(type);
    const hasRange = groups[0].includes(type) || ['triad', 'voice'].includes(type);
    const hasShape =
      pathType(type) ||
      extensionType(type) ||
      (groups[1].includes(type) && type !== 'identify') ||
      groups[2].includes(type) ||
      ['next', 'shared', 'connect', 'transpose', 'interval', 'locate', 'third'].includes(type);
    const hasNote =
      jamType(type) ||
      pathType(type) ||
      extensionType(type) ||
      ['find', 'all', 'move', 'shift', 'anchor'].includes(type) ||
      groups[3].includes(type) ||
      groups[4].includes(type);
    const opts = { type };
    if (hasShape && setup.shape) opts.shape = setup.shape;
    if (hasNote && setup.pc !== '') opts.pc = Number(setup.pc);
    if (hasStrings && setup.strings) opts.strings = setup.strings;
    if (groups[6].includes(type) && setup.mode) opts.minor = setup.mode === 'minor';
    if (['repair', 'construct'].includes(type) && setup.quality) opts.quality = setup.quality;
    if (type === 'construct' && setup.simple) opts.simple = setup.simple === 'simple';
    if (hasRange) opts.max = Number(setup.max);
    return { opts, hasShape, hasNote, hasRange, hasStrings };
  }
  function practiceSetup() {
    const { hasShape, hasNote, hasRange, hasStrings } = practiceOptions();
    const ranges = { 12: '0～12 品', 20: '0～20 品' };
    return `<div class="xc-config">${title('今天练什么？', '专项练习')}
      ${info('选择一个题型，或用混合练习检查九个阶段。作答后可以回看解析，单独重练错题。')}
      <div class="xc-types">${groups
        .map(
          (entries, i) =>
            `<div><b>${stageNames[i]}</b>${line(...entries.map((v) => button(types[v], 'type', v, v === setup.type)))}</div>`,
        )
        .join('')}</div>
      ${line(
        hasShape
          ? select(
              groups[6].includes(setup.type) ? '大调指型' : '指型',
              'shape',
              { ...formLabels, '': '随机' },
              setup.shape,
            )
          : '',
        groups[6].includes(setup.type)
          ? select('调式', 'mode', { '': '随机', major: '大调', minor: '小调' }, setup.mode)
          : '',
        hasNote
          ? select(
              jamType(setup.type)
                ? '大调'
                : groups[6].includes(setup.type)
                  ? '关系调'
                  : groups.slice(3).some((g) => g.includes(setup.type))
                    ? '根音'
                    : '目标音',
              'pc',
              {
                ...(groups[6].includes(setup.type)
                  ? majorKeys.map((name, i) => name + ' / ' + music.relativeMinors[(i + 9) % 12] + 'm')
                  : ['find', 'all'].includes(setup.type)
                    ? player.names
                    : majorKeys),
                '': '随机',
              },
              setup.pc,
            )
          : '',
        ['repair', 'construct'].includes(setup.type)
          ? select('和弦类型', 'quality', qualityOptions, setup.quality)
          : '',
        setup.type === 'construct'
          ? select('按法', 'simple', { '': '随机', full: '完整按法', simple: '简化按法' }, setup.simple)
          : '',
        hasStrings ? select('弦组', 'strings', { ...stringGroups, '': '随机' }, setup.strings) : '',
        hasRange ? select('范围', 'max', hasStrings ? ranges : { 5: '0～5 品', ...ranges }, setup.max) : '',
        select('数量', 'count', { 5: '5 题', 10: '10 题', 20: '20 题', 0: '不限' }, setup.count),
        select('提示', 'help', { none: '无提示', part: '部分提示', full: '完整提示' }, setup.help),
      )}
      ${line(button('混合练习', 'type', 'mixed', setup.type === 'mixed'), go('开始练习', 'start'), progress.misses.length ? button('重练错题 · ' + progress.misses.length, 'misses') : '')}</div>`;
  }
  function report() {
    const { total, alone, helped, revealed, skipped, errors } = round;
    const weak = [...round.weak].map((type) => types[type]);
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
      weak: new Set(),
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
        if (
          !prev ||
          prev.prompt !== q.prompt ||
          prev.quality !== q.quality ||
          String(prev.given) !== String(q.given)
        )
          break;
      }
      shell.parentElement.scrollTop = 0;
    }
    focusQuestion();
  }
  function hintStart(a) {
    const { q } = a;
    if (pathType(q.type) || extensionType(q.type) || q.kind === 'progression') return pathView(q.min, q.max).start;
    if (q.kind !== 'voicing' || (!a.submitted && a.hint !== 2)) return q.start;
    const answer = a.result || grade(q, a.values);
    const frets = [...answer.right, ...answer.missing].map((key) => byKey.get(key).f);
    return Math.max(0, Math.min(...frets) - 1);
  }
  function focusQuestion() {
    const q = question().q;
    render({
      start: hintStart(question()),
      full:
        !pathType(q.type) &&
        q.max > 5 &&
        ['points', 'voicing'].includes(q.kind) &&
        part('main').clientWidth >= 850,
      live: false,
    });
    if (pathType(q.type) || extensionType(q.type) || q.kind === 'progression') shell.parentElement.scrollTop = 0;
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
      if (!correct) {
        round.errors.push(recipe);
        round.weak.add(a.q.type);
      }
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
    if (a.q.kind === 'progression') {
      a.step = Math.max(
        0,
        a.result.results.findIndex((r) => !r.ok),
      );
      render({ start: hintStart(a) });
      return;
    }
    const firstMiss = byKey.get(a.result.missing[0]);
    if (a.q.kind === 'order') render({ full: true });
    else if (a.q.kind === 'voicing') render({ start: hintStart(a) });
    else if (a.q.kind === 'move') render({ start: Math.max(0, Number(a.q.answer[0]) - 1) });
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
      line(`<p class="xc-question">${q.prompt}</p>`, hiddenChord(a) ? '' : ranges()) +
      (q.kind === 'progression' ? jam.header(a) : '') +
      (q.kind === 'move' && !a.submitted
        ? line(transposer(offset, 11), '<span>拖动亮点或逐品移动，× 保持不动</span>')
        : '')
    );
  }
  function orderControls(a) {
    const { q, values, submitted } = a;
    const buttons = q.choices.map((v) => button(v + ' 型', 'order', v, values.includes(v), '', submitted));
    const slots = q.answer.map((correct, i) => {
      const value = values[i];
      const cls = submitted && value ? (value === correct ? 'xc-right' : 'xc-wrong') : '';
      return '<span class="' + cls + '">' + (value || '·') + '</span>';
    });
    return line(
      '<div class="xc-choices">' + buttons.join('') + '</div>',
      '<div class="xc-order" aria-label="所选顺序">' + slots.join(' → ') + '</div>',
    );
  }

  function answerControls(a) {
    const { q, values, submitted, result } = a;
    const chosen = selection(a);
    const guide = a.hint === 2 || (tab === 'learn' && phase === 1);
    const progressing = q.kind === 'progression';
    const step = progressing ? q.steps[a.step] : null;
    const answered = progressing ? values.some((v, i) => v.length > Number(!!q.steps[i].top)) : chosen.length;
    const checking = guide && answered && !submitted ? grade(q, chosen) : null;
    const choices =
      (progressing ? jam.answerControls(a, sequence, paused, speedControl()) : '') +
      (extensionType(q.type) ? extensions.answerControls(a, sequence, paused, speedControl()) : '') +
      (q.kind === 'path'
        ? paths.take(a, sequence, paused, speedControl(), checking)
        : q.kind === 'choice'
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
          : q.kind === 'order'
            ? orderControls(a)
            : '');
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
      if (['grip', 'points', 'voicing', 'build'].includes(q.kind))
        message += `　✓ ${result.right.length}　误选 ${result.wrong.length}　遗漏 ${result.missing.length}`;
      if (q.kind === 'path')
        message += '　命中 ' + result.matches.filter(Boolean).length + ' / ' + q.answer.length + ' 音';
      const next =
        tab === 'practice'
          ? go(round.limit === round.total ? '查看结果' : '下一题', 'next')
          : phase === 3
            ? go(lesson === lessons.at(-1) ? '去专项练习' : '下一课', 'nextLesson')
            : go(phases[phase + 1], 'phase', phase + 1);
      return (
        choices +
        `<div class="xc-answer" data-ok="${ok}" role="status"><b>${message}</b>${info(progressing ? '逐步点选上方和弦，核对每一步的音位。' : result.explain || q.explain)}</div>` +
        line(button('重新练习', 'redo'), button('查看原理', 'principle'), next)
      );
    }
    const caption = progressing
      ? '第 ' + (a.step + 1) + ' / ' + q.steps.length + ' 步'
      : q.kind === 'build'
        ? '已选 ' + values.length + ' / ' + q.strings.length + ' 弦'
        : q.kind === 'path'
          ? '已弹 ' + values.length + ' / ' + q.answer.length + ' 音'
          : q.kind === 'grip'
            ? '已选 ' + values.length + ' / 6 弦'
            : q.kind === 'voicing'
              ? '已选 ' + values.length + ' / 3 弦'
              : q.kind === 'order'
                ? '依次点选，再点一次取消'
                : q.kind === 'points'
                  ? '已选 ' + values.length + ' 处'
                  : '';
    let help = a.hint ? step?.hint || q.hint : '';
    if (a.hint === 2) {
      if (q.kind === 'order') help += ' 顺序为 ' + q.answer.join(' → ') + '。';
      else if (q.kind === 'path') help += q.type === 'memory' ? '听完再复弹。' : '跟着亮点逐音弹奏。';
      else if (progressing) help += ' 虚线为一种可行选法。';
      else help += q.kind === 'choice' ? ' 正确选项已标出。' : ' 虚线圈提示目标位置。';
    }
    const progressText =
      feedback ||
      (q.kind === 'path' && checking?.ok
        ? '已弹完，提交核对。'
        : ((progressing ? checking?.results[a.step].message : checking?.message) ??
          (a.retry ? '正在重练，保留首次成绩。' : a.assisted ? '已借助自由探索。' : '')));
    return (
      choices +
      `<div class="xc-feedback" role="status">${[caption, help, progressText].filter(Boolean).join('　') || '先试听，再选择答案。'}</div>` +
      line(
        line(
          button(progressing ? '清空本步' : '清空', 'clear'),
          button(a.hint ? '加强提示' : '提示', 'hint', '', null, '', a.hint >= 2),
          button('查看答案', 'reveal'),
        ),
        line(tab === 'practice' ? button('跳过', 'skip') : '', go('提交答案', 'submit', '', !answered)),
      )
    );
  }

  function drawPanel() {
    const q = question();
    part('board').hidden = (tab === 'practice' && !q) || Boolean(hiddenChord(q));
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
      render(lessonView());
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
    const triad = degrees.includes(t.degree);
    return {
      shape: inShape && triad,
      root: !t.step,
      arp: triad,
      major5: triad || ['2', '6'].includes(t.degree),
      major: true,
    }[layer];
  }
  function connectionShapes(s, g) {
    if (s.filter === 'all') return major[g.pc];
    if (s.filter === 'build') return major[g.pc].filter((v) => v.offset <= g.offset);
    if (s.filter === 'other') return [neighbor(g)];
    if (['pair', 'shared'].includes(s.filter)) return [g, neighbor(g)];
    return [g];
  }
  function pathView(min, max) {
    // Keep the whole position reachable after a phone rotates back to portrait.
    const { span } = fretRange(0, 0, false);
    const inset = Math.max(0, Math.floor((span - (max - min + 1)) / 2));
    return { start: Math.max(0, min - inset), full: false };
  }
  function lessonView() {
    const s = current();
    if (jamming()) {
      const { min, max } = jam.region(s);
      return pathView(min, max);
    }
    if (extending() || melody()) {
      const { min, max } = extending() ? extensions.bounds(s) : paths.region(s);
      return pathView(min, max);
    }
    if (harmony()) {
      const frets = harmonyNotes(s).map((p) => p.f);
      const first = Math.min(...frets);
      const { span } = fretRange(part('main').clientWidth, 0, false);
      const size = Math.max(...frets) - first + 1;
      return { start: Math.max(0, first - Math.floor((span - size) / 2)), full: size > span };
    }
    if (connecting() || tab === 'explore') {
      const g = grip(s.form, s.offset);
      const shapes = connectionShapes(s, g);
      const from = Math.min(...shapes.map((v) => v.offset));
      const last = Math.max(...shapes.flatMap((v) => v.frets));
      return { start: from, full: s.filter === 'all' || last - from >= 6 };
    }
    return { start: Math.max(0, s.offset - 1), full: lesson.id === '1.7' };
  }
  function harmonyPins(pins) {
    const s = current();
    const pc = grip(s.form, s.offset).pc;
    const triad = s.layer === 'triads';
    const notes = harmonyNotes(s);
    for (const p of notes) {
      const t = tone(p.m, pc);
      if (!s.degrees.includes(t.degree)) continue;
      const bass = triad && p === notes[0];
      pins.set(p.key, {
        text: s.label === 'pitch' ? sound(p, pc) : s.label === 'name' ? t.name : t.degree,
        css: (t.step ? '' : 'root') + (bass ? ' bass' : ''),
        label: sound(p, pc) + '，' + t.degree + ' 级' + (bass ? '，最低音' : ''),
      });
    }
    const strings = triad ? s.strings : s.sameString ? String(6 - notes[0].i) : '';
    return { pins, strings, allow3D: true };
  }
  function markBands(shapes, offset = -1) {
    if (view.live) return;
    const last = view.first + view.span - 1;
    for (const [row, v] of shapes.entries()) {
      const from = Math.max(v.offset, view.first),
        to = Math.min(last, Math.max(...v.frets));
      if (from > to) continue;
      const band = document.createElement('span');
      band.textContent = v.form;
      band.title = v.form + ' 型 · ' + v.offset + '～' + Math.max(...v.frets) + ' 品';
      band.style.gridArea = (row % 2) + 1 + ' / ' + (from - view.first + 1) + ' / auto / ' + (to - view.first + 2);
      band.className = 'xc-band-' + v.form;
      if (v.offset === offset) band.classList.add('xc-band-current');
      bands.append(band);
    }
  }
  function exploration(pins) {
    const s = current(),
      g = grip(s.form, s.offset);
    const overlay = s.filter === 'pair' || s.filter === 'shared';
    const other = neighbor(g);
    const shapes = connectionShapes(s, g);
    if (s.filter !== 'single' && s.label !== 'blank') markBands(shapes, g.offset);
    if (s.label !== 'blank') {
      const current = new Set(g.notes.map((p) => p.key));
      const common = overlay ? music.shared(g, other) : [];
      const inShape = new Set(shapes.flatMap((v) => v.notes.map((p) => p.key)));
      for (const p of points) {
        const t = tone(p.m, g.pc);
        if (!t || (s.degree && t.degree !== s.degree)) continue;
        const shared = common.includes(p);
        if (s.filter === 'shared' && !shared) continue;
        const chord = inShape.has(p.key);
        const triad = degrees.includes(t.degree);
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
    if (q.kind === 'progression')
      return jam.questionPins(a, pins, submitted ? result : hint ? grade(q, values) : null);
    if (extensionType(q.type))
      return extensions.questionPins(a, pins, submitted ? result : hint ? grade(q, values) : null);
    if (q.kind === 'path') return paths.takePins(pins, a, sequence, hint ? grade(q, values) : null);
    if (q.kind === 'order') {
      if (hint || submitted) {
        const cycle = major[q.pc].slice(0, forms.length);
        markBands(cycle);
        for (const g of cycle) {
          g.notes.forEach((p) =>
            pins.set(p.key, { text: nameOf(p.m, q.pc), css: p.m % 12 === q.pc ? 'root' : '' }),
          );
        }
      }
      return { pins, allow3D: false };
    }
    if (q.type === 'map' && (hint || submitted)) markBands(major[q.pc]);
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
      const fixed = q.kind === 'grip';
      pins.set(key, {
        text: fixed ? nameOf(byKey.get(key).m, q.pc) : '',
        css: fixed ? (q.type === 'connect' ? 'shared' : 'root') : 'target dot',
        label: '题目给定',
      });
    }
    if (q.kind !== 'choice') {
      const gradeNow = submitted ? result : hint ? grade(q, values) : null;
      if (hint)
        for (const k of gradeNow.missing)
          if (!pins.has(k) || q.kind === 'points') pins.set(k, { text: '', css: 'ghost', label: '提示位置' });
      for (const k of values) {
        if (q.type === 'connect' && q.given.includes(k)) continue;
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
            text:
              q.type === 'chord' || groups[4].includes(q.type) || q.type === 'next' || pathType(q.type)
                ? nameOf(p.m, q.pc)
                : player.names[p.m % 12],
            css: p.m % 12 === (q.minor ? (q.pc + 9) % 12 : q.pc) ? 'root' : '',
          });
      }
    }
    return {
      pins,
      strings: q.strings,
      min: q.min,
      max: q.min != null ? q.max : undefined,
      hideTuning: !submitted && q.type === 'name',
      mute: q.kind === 'grip',
      allow3D: false,
    };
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
    if (jamming()) return jam.board(current(), pins);
    if (extending()) return extensions.board(current(), pins);
    if (melody()) return paths.board(current(), pins, markBands);
    if (harmony()) return harmonyPins(pins);
    if (tab === 'explore' || connecting()) return exploration(pins);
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
    if (p && jamming() && sequence && !paused && ['follow', 'free'].includes(lastType)) {
      picked = p;
      jam.record(current(), sequence, p, performance.now());
      player.play(i, f, 0.84);
      mark(k);
      drawFoot();
      return;
    }
    if (sequence) stop(false);
    if (p) player.play(i, f, 0.84);
    if (a) {
      const { q } = a;
      if (q.kind === 'progression') {
        if (!a.submitted && p) feedback = jam.pick(a, p);
        drawPanel();
        redraw();
        return;
      }
      if (a.submitted || !['points', 'grip', 'voicing', 'path', 'build'].includes(q.kind)) {
        if (q.kind === 'path' || extensionType(q.type)) drawFoot();
        return;
      }
      if (q.strings && !q.strings.includes(String(6 - i))) {
        feedback =
          '请在 ' + (stringGroups[q.strings] || q.strings.split('').join('、') + ' 弦') + ' 上各选一个位置。';
        drawFoot();
        return;
      }
      if (f > q.max || (q.min != null && f < q.min)) {
        feedback = '题目范围是 ' + (q.min ?? 0) + '～' + q.max + ' 品。';
        drawFoot();
        return;
      }
      if (q.kind === 'grip' && q.given.some((key) => key[0] === String(i))) {
        feedback = q.type === 'connect' ? '这是两型的共享音，保持原位。' : '这根弦的根音已给定，试试其他弦。';
        drawFoot();
        return;
      }
      feedback = '';
      if (q.kind === 'path') {
        if (a.values.length === q.answer.length) feedback = '已弹完。可以撤回一音，或提交答案。';
        else {
          const trial = [...a.values, k];
          const result = a.hint === 2 && grade(q, trial);
          if (result && !result.matches.at(-1)) feedback = result.message;
          else a.values.push(k);
        }
        followTarget(a);
        return;
      }
      if (a.values.includes(k)) a.values = a.values.filter((v) => v !== k);
      else {
        if (q.kind === 'grip' || q.kind === 'voicing' || q.kind === 'build')
          a.values = a.values.filter((v) => v[0] !== String(i));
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
  function followTarget(a) {
    const key = a.hint === 2 && a.q.type !== 'memory' && a.q.answer[a.values.length];
    const target = key && byKey.get(key);
    if (target && !view.full && (target.f < view.first || target.f >= view.first + view.span))
      show({ start: Math.max(0, target.f - 2) });
    else redraw();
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
    if (update && active) {
      if (question()?.q.kind === 'path') redraw();
      drawFoot();
    }
  }
  function connectionPath(type, s, g) {
    const other = neighbor(g);
    if (type === 'chord') return [{ notes: (s.filter === 'other' ? other : g).notes, beats: 1 }];
    if (s.filter === 'shared' && type !== 'tour') {
      const notes = music.shared(g, other);
      if (s.direction === 'down') notes.reverse();
      if (s.style !== 'split') return [{ notes, beats: 2 }];
      return s.direction === 'both' ? notes.concat(notes.slice(0, -1).reverse()) : notes;
    }
    let list =
      type === 'tour' || s.filter === 'build'
        ? major[g.pc].slice(0, forms.length)
        : connectionShapes(s, g)
            .slice()
            .sort((a, b) => a.offset - b.offset);
    if (s.direction === 'down') list.reverse();
    if (s.direction === 'both') list = list.concat(list.slice(0, -1).reverse());
    return list.flatMap((v) => {
      // Keep both shapes in the comparison. Touring the whole neck moves the active shape instead.
      const chord = type === 'tour' || ['build', 'all'].includes(s.filter) ? v : null;
      const now = v.form + ' 型';
      if (s.style === 'split') {
        return v.notes.map((p, i) => ({ ...p, now, chord: i === 0 ? chord : null }));
      }
      return [{ notes: v.notes, beats: 2, chord, now }];
    });
  }
  function demoPath(type) {
    const a = question();
    if (a?.q.kind === 'progression') return jam.answerDemo(a, type);
    if (jamming()) return jam.demo(current(), type);
    if (a && extensionType(a.q.type)) return extensions.answerDemo(a, type);
    if (extending()) return extensions.demo(current(), type);
    if (a?.q.kind === 'path') return (type === 'recording' ? a.values : a.q.answer).map((key) => byKey.get(key));
    const s = current(),
      g = grip(s.form, s.offset);
    if (melody()) return paths.demo(s, type);
    if (connecting() || (tab === 'explore' && type === 'tour')) {
      if (type === 'tour' && !['build', 'all'].includes(s.filter)) s.filter = 'single';
      return connectionPath(type, s, g);
    }
    if (harmony()) {
      if (type === 'inversions') {
        s.degrees = [...degrees];
        return voicings(s).map(({ notes, inversion }) => ({ notes, inversion, beats: 2 }));
      }
      const notes = harmonyNotes(s).filter((p) => s.degrees.includes(tone(p.m, g.pc).degree));
      return type === 'chord' && !s.sameString ? [{ notes, beats: 2 }] : notes;
    }
    if (tab === 'explore') {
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
    if (melody() && ['chord', 'split', 'arp', 'scale'].includes(type)) {
      const s = current();
      s.pathLayer =
        type === 'arp' ? 'arp' : type === 'scale' ? (s.pathLayer === 'penta' ? 'penta' : 'scale') : 'shape';
      s.trace = type === 'arp' || type === 'scale';
      s.degree = '';
      drawPanel();
      redraw();
    }
    lastType = type;
    const items = demoPath(type);
    if (!items.length) return;
    sequence = { items, index: 0, tick: -1 };
    if (question()?.q.kind === 'path') redraw();
    advance();
    if ((jamming() && type !== 'bar') || question()?.q.kind === 'progression') {
      const bars = part('bars');
      const viewport = shell.parentElement;
      const offset = bars.getBoundingClientRect().top - viewport.getBoundingClientRect().top;
      if (offset < 0) viewport.scrollTop += offset - 6;
    }
  }
  // Use a single playhead for the beat display, accompaniment and replay.
  // Schedule against cumulative time so a slow board redraw doesn't shift
  // every subsequent downbeat.
  function advanceBar(item) {
    const seq = sequence;
    seq.tick++;
    seq.beatMs = 60000 / bpm;
    seq.deadline = (seq.deadline ?? performance.now()) + item.beats * seq.beatMs;
    if (item.step != null) {
      question().step = item.step;
      feedback = '';
      drawPanel();
      redraw();
    } else {
      const s = current();
      const changed = s.bar !== item.bar || seq.tick === 0;
      s.bar = item.bar;
      s.beat = item.beat;
      jam.sync(s, top);
      if (changed) {
        picked = null;
        redraw();
      }
      if (seq.tick === 0) drawFoot();
      else if (changed) foot.querySelector('output').textContent = '';
    }
    for (const p of item.notes)
      player.play(p.i, p.f, lastType === 'follow' ? 0.43 : item.notes.length > 1 ? 0.65 : 0.84);
    mark(jamming() && current().focus === 'off' ? null : item.notes[0]?.key);
    timer = setTimeout(advance, Math.max(0, seq.deadline - performance.now()));
  }
  function advance() {
    if (!sequence || paused) return;
    if (sequence.index >= sequence.items.length) {
      const repeat = jamming()
        ? current().repeat && ['demo', 'follow', 'free', 'lead'].includes(lastType)
        : looping;
      if (repeat && !question()) sequence.index = 0;
      else {
        sequence = null;
        picked = null;
        mark(null);
        if (question()?.q.kind === 'path') redraw();
        drawFoot();
        return;
      }
    }
    const item = sequence.items[sequence.index++];
    if (item.bar != null || item.step != null) return advanceBar(item);
    const { chord, notes } = item;
    const p = notes ? notes[0] : item;
    picked = p;
    if (item.inversion != null) {
      current().inversion = item.inversion;
      current().bassFret = null;
      drawPanel();
      show({ start: lessonView().start });
    } else if (chord) {
      Object.assign(current(), { form: chord.form, offset: chord.offset });
      drawPanel();
      show(connecting() && current().filter === 'build' ? lessonView() : { start: Math.max(0, chord.offset - 1) });
    } else if (!item.hidden && !view.full && (p.f < view.first || p.f >= view.first + view.span))
      show({ start: Math.max(0, p.f - 1) });
    if (notes) {
      if (item.now && (extending() || question()?.q.type === 'hear')) player.stop();
      let index = 0;
      const strum = () => {
        const note = notes[index++];
        mark(item.hidden ? null : note.key);
        player.play(note.i, note.f, 0.73);
        if (index < notes.length) timer = setTimeout(strum, 36);
        else timer = setTimeout(advance, (60000 / bpm) * item.beats - 36 * (notes.length - 1));
      };
      strum();
    } else {
      mark(p.key);
      player.play(p.i, p.f, 0.83);
      const beat = 60000 / bpm;
      if (sequence.items[sequence.index]?.key === p.key) {
        // Let a repeated note flash twice at the same fret.
        const gap = Math.min(90, beat / 5);
        timer = setTimeout(() => {
          mark(null);
          timer = setTimeout(advance, gap);
        }, beat - gap);
      } else timer = setTimeout(advance, beat);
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
        : { ...(q ? { start: hintStart(question()), full: false } : lessonView()), live: false },
    );
    shell.parentElement.scrollTop = 0;
  }
  function changeView(action, value) {
    const s = current(),
      g = grip(s.form, s.offset);
    const list = major[g.pc];
    if (['root', 'strings', 'inversion', 'invert', 'layer'].includes(action)) s.bassFret = null;
    if (['neighbor', 'root', 'form'].includes(action)) {
      const to =
        connecting() && action === 'root' && ['all', 'build'].includes(s.filter)
          ? major[Number(value)][0]
          : action === 'neighbor'
            ? list[list.findIndex((v) => v.offset === g.offset) + Number(value)]
            : closest(
                action === 'form' ? value : s.form,
                action === 'root' ? Number(value) : g.pc,
                action === 'form' ? 0 : s.offset,
              );
      s.offset = to.offset;
      s.form = to.form;
      if (!connecting() && s.filter === 'all') s.filter = 'single';
      render(extending() && view.full ? {} : lessonView());
      return;
    }
    if (extending() && ['quality', 'simple', 'reference', 'third', 'seventh'].includes(action)) {
      extensions.change(s, action, value);
      const { min, max } = extensions.bounds(s);
      const fits = min >= view.first && max < view.first + fretRange(0, 0, false).span;
      render(view.full || fits ? {} : pathView(min, max));
      return;
    }
    if (action === 'tonality') {
      s.minor = value === 'minor';
      s.degree = '';
    } else if (action === 'cross') s.cross = !s.cross;
    else if (action === 'trace') {
      s.trace = value === 'path';
      s.degree = '';
    } else if (action === 'pathLayer') {
      s.pathLayer = value;
      s.trace = false;
      s.degree = '';
    } else if (action === 'emphasis') s.degree = s.degree === value ? '' : value;
    else if (action === 'component') {
      if (!s.degrees.includes(value)) s.degrees.push(value);
      else s.degrees = s.degrees.length === 1 ? [...degrees] : s.degrees.filter((v) => v !== value);
    } else if (action === 'basis') s.sameString = value === 'string';
    else if (action === 'invert') s.inversion = (s.inversion + 1) % inversions.length;
    else if (action === 'inversion') s.inversion = Number(value);
    else if (action === 'octave') s.bassFret = Number(value);
    else if (action === 'layer') {
      if (value === 'jam') {
        Object.assign(s, cagedJamDefaults('', g.pc));
        render(lessonView());
        return;
      }
      if (value === 'extensions') {
        Object.assign(s, cagedExtensionDefaults(''), { form: g.form, offset: g.offset });
        render(lessonView());
        return;
      }
      if (value === 'melody') {
        Object.assign(s, cagedPathDefaults('relative'), { form: g.form, offset: g.offset, label: 'name' });
        render(lessonView());
        return;
      }
      Object.assign(s, {
        layer: value,
        degree: '',
        inversion: 0,
        strings: '321',
        degrees: [...degrees],
        sameString: false,
      });
      if (harmony()) Object.assign(s, { lock: '', label: 'degree' });
    } else {
      s[action] = value;
      if (action === 'filter') s.degree = '';
    }
    render(
      ['filter', 'layer', 'invert', 'inversion', 'strings', 'basis', 'octave', 'cross'].includes(action)
        ? lessonView()
        : {},
    );
  }
  function principle(a) {
    const l =
      lessons.find((v) => v.id === a.recipe.lesson) ||
      (groups[1].includes(a.q.type) && lessons.find((v) => v.shape === a.q.shape && stepOf(v) === 2)) ||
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
      case 'jamStep':
        a.step = Number(value);
        render();
        return;
      case 'bar':
        current().bar = Number(value);
        startPlayback('bar');
        return;
      case 'playPoint': {
        const p = byKey.get(value);
        if (!view.full && (p.f < view.first || p.f >= view.first + view.span))
          show({ start: Math.max(0, p.f - 2) });
        pick(p.i, p.f);
        return;
      }
      case 'play':
        if (!sequence) startPlayback('demo');
        else if (paused) {
          paused = false;
          if (sequence.remaining != null) {
            sequence.deadline = performance.now() + sequence.remaining;
            timer = setTimeout(advance, sequence.remaining);
            drawFoot();
          } else advance();
        } else {
          clearTimeout(timer);
          paused = true;
          if (sequence.deadline != null) sequence.remaining = Math.max(0, sequence.deadline - performance.now());
          else sequence.index--;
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
        if (jamming()) current().repeat = !current().repeat;
        else looping = !looping;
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
        setup.strings = '';
        setup.mode = '';
        setup.quality = '';
        setup.simple = '';
        if (setup.max === '5' && ['triad', 'voice'].includes(value)) setup.max = '12';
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
      case 'order':
        a.values = a.values.includes(value) ? a.values.filter((v) => v !== value) : [...a.values, value];
        drawFoot();
        return;
      case 'undo':
        stop(false);
        a.values.pop();
        feedback = '';
        followTarget(a);
        return;
      case 'hint':
        a.hint++;
        render(a.q.kind === 'voicing' && a.hint === 2 ? { start: hintStart(a) } : {});
        return;
      case 'submit':
        submit();
        return;
      case 'reveal':
        submit(true);
        return;
      case 'restoreGrip':
        a.values = [...a.q.given];
        focusQuestion();
        return;
      case 'clear':
        if (a.q.kind === 'progression') {
          a.values[a.step] = jam.initial(a.q.steps[a.step]);
          focusQuestion();
          return;
        }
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
    if (jamming() && action !== 'layer') {
      const s = current();
      if (action === 'focus' || action === 'label') {
        s[action] = value;
        if (action === 'focus' && sequence) {
          if (lastType === 'demo') {
            // Keep the current beat and the original loop start.
            sequence.items = jam.demo({ ...s, bar: sequence.items[0].bar }, lastType);
          } else if (lastType === 'lead' && value !== 'top') stop(false);
          if (value === 'off') mark(null);
        }
        drawPanel();
        redraw();
        return;
      }
      if (action === 'jamKey') {
        s.tonic = Number(value);
        s.offset = closest(s.form, s.tonic).offset;
      }
      if (action === 'jamGroup') s.group = value;
      if (action === 'approach') s.approach = value;
      s.route = action === 'position' ? Number(value) : 0;
      s.beat = 0;
      s.take = [];
      render(lessonView());
      return;
    }
    if (tab === 'practice') {
      setup[action] = value;
      render();
      return;
    }
    if (tab === 'explore' || connecting() || harmony() || melody() || extending()) {
      changeView(action, value);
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
    if (
      active &&
      (!question() || ['path', 'progression'].includes(question().q.kind) || extensionType(question().q.type))
    )
      drawFoot();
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
    if (e.target instanceof HTMLSelectElement && e.target.dataset.ctl)
      handle(e.target.dataset.ctl, e.target.value);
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
      show(question() ? { start: hintStart(question()), full: false } : lessonView());
    },
    leave() {
      active = false;
      bands.replaceChildren();
      shell.after(app);
      shell.hidden = true;
      dialog.close();
    },
    prepare,
    minSpan() {
      const q = question()?.q;
      const bounds =
        q?.kind === 'progression' || q?.cross
          ? q
          : jamming()
            ? jam.region(current())
            : melody() && current().cross
              ? paths.region(current())
              : null;
      return bounds ? bounds.max - bounds.min + 1 : 0;
    },
    pick,
    drag,
    stop,
  };
}
