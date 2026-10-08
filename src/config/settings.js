import defaults from '../../config/defaults.json';

export const SAVE_KEY = 'liquid-blob-settings';

/** Copy of the shipped defaults (never mutate the imported object). */
export function createDefaults() {
  return { ...defaults };
}

/** Apply saved values: unknown keys and values of the wrong type are ignored. */
export function applySaved(params, saved) {
  if (!saved || typeof saved !== 'object') return params;
  for (const k in saved) {
    if (k in params && typeof saved[k] === typeof params[k]) params[k] = saved[k];
  }
  return params;
}

/** Apply `?key=value` overrides, coerced to the type of the default. */
export function applyQuery(params, search) {
  for (const [k, v] of new URLSearchParams(search)) {
    if (!(k in params)) continue;
    const type = typeof params[k];
    if (type === 'number') {
      const n = parseFloat(v);
      if (!Number.isNaN(n)) params[k] = n;
    } else if (type === 'boolean') params[k] = v === 'true';
    else params[k] = v;
  }
  return params;
}

export function readSaved(storage = globalThis.localStorage) {
  try {
    return JSON.parse(storage.getItem(SAVE_KEY) || 'null');
  } catch {
    return null; // storage unavailable or corrupt: just use the defaults
  }
}

export function writeSaved(params, storage = globalThis.localStorage) {
  try {
    storage.setItem(SAVE_KEY, JSON.stringify(params));
    return true;
  } catch {
    return false;
  }
}

export function clearSaved(storage = globalThis.localStorage) {
  try {
    storage.removeItem(SAVE_KEY);
  } catch {
    /* ignore */
  }
}

/** defaults < saved (localStorage) < URL query */
export function loadSettings({ search = '', storage } = {}) {
  const params = createDefaults();
  applySaved(params, readSaved(storage));
  applyQuery(params, search);
  return params;
}
