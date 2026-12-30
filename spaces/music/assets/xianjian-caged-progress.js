// A tab records only the lesson or exercise it changed. Replaying a whole
// cached snapshot could undo a reset or bring back an already solved mistake.
function createCagedProgress({ ids, levels, types, forms, stringGroups, major, qualities }, onChange) {
  const key = 'xianjian:caged:v1';
  const embedded = window.parent !== window;
  let raw = null,
    ready = !embedded,
    busy = 0,
    unavailable = false;
  const pending = [];
  // Only restore bounded question parameters. Prompts and answers are always
  // regenerated locally, never interpreted as markup from browser storage.
  function read(data) {
    const progress = { last: ids[0], levels: {}, misses: [], version: 5 };
    try {
      const record = JSON.parse(data);
      if (!record || !ids.includes(record.last)) return progress;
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
              (r.quality == null || qualities.includes(r.quality)) &&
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
    return progress;
  }

  function apply(progress, { reset, lesson, level, recipe, missed }) {
    if (reset) return read(null);
    if (lesson) {
      progress.last = lesson;
      progress.levels[lesson] = Math.max(progress.levels[lesson] || 0, level);
    }
    if (recipe) {
      progress.misses = progress.misses.filter((r) => r.seed !== recipe.seed || r.type !== recipe.type);
      if (missed) progress.misses = [...progress.misses, recipe].slice(-40);
    }
    return progress;
  }

  let current = read(null);
  function receive(data) {
    const first = !ready;
    ready = true;
    raw = data;
    const next = pending.reduce(apply, read(raw));
    if (!first && JSON.stringify(next) === JSON.stringify(current)) return;
    current = next;
    onChange(current, first);
  }

  function refresh() {
    if (unavailable) return;
    try {
      raw = localStorage.getItem(key);
    } catch {
      unavailable = true;
      return;
    }
    receive(raw);
  }

  function commit() {
    if (!pending.length) return;
    try {
      const latest = read(localStorage.getItem(key));
      raw = JSON.stringify(pending.reduce(apply, latest));
      localStorage.setItem(key, raw);
    } catch {
      unavailable = true;
    }
    busy = 0;
    pending.length = 0;
    if (!unavailable) receive(raw);
  }

  function flush() {
    if (!ready || busy || !pending.length || unavailable) return;
    busy = pending.length;
    if (embedded) {
      window.parent.postMessage(
        { type: 'xianjian:progress-write', base: raw, data: JSON.stringify(current) },
        '*',
      );
      return;
    }
    // Serialize read/modify/write with other tabs, including article hosts.
    if (navigator.locks) navigator.locks.request(key, commit).catch(commit);
    else commit();
  }

  if (embedded) {
    let closing = false;
    window.addEventListener('message', (event) => {
      if (event.source !== window.parent) return;
      const { type, data, saved } = event.data ?? {};
      if (type === 'xianjian:close') closing = true;
      else if (unavailable) return;
      else if (type === 'xianjian:progress-result' && busy) {
        // Only acknowledge the batch sent. Edits made while waiting are replayed
        // on the latest snapshot, as is the whole batch if the base changed.
        if (saved) pending.splice(0, busy);
        busy = 0;
      } else if (type !== 'xianjian:progress') return;
      if (event.data.unavailable) {
        unavailable = true;
        if (!ready) receive(null);
        pending.length = 0;
      } else if (type !== 'xianjian:close') {
        receive(data);
        flush();
      }
      if (closing && !pending.length) {
        window.parent.postMessage({ type: 'xianjian:closed' }, '*');
        closing = false;
      }
    });
    window.parent.postMessage({ type: 'xianjian:progress-read' }, '*');
  } else {
    try {
      raw = localStorage.getItem(key);
      current = read(raw);
    } catch {
      unavailable = true;
    }
    window.addEventListener('storage', (e) => {
      if (e.key === key || e.key === null) refresh();
    });
    window.addEventListener('focus', refresh);
    window.addEventListener('pagehide', commit);
  }

  return {
    current: () => current,
    update(change) {
      current = apply(current, change);
      if (!unavailable) {
        pending.push(change);
        flush();
      }
      return current;
    },
  };
}
