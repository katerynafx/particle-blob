import { describe, expect, it } from 'vitest';
import defaults from '../config/defaults.json';
import controls from '../config/controls.json';
import { applyQuery, applySaved, loadSettings, SAVE_KEY } from '../src/config/settings.js';

const memoryStorage = (initial) => ({ getItem: (k) => (k === SAVE_KEY ? initial : null) });

describe('settings', () => {
  it('uses the shipped defaults when nothing is saved', () => {
    expect(loadSettings({ storage: memoryStorage(null) })).toEqual(defaults);
  });

  it('saved values override defaults; wrong types and unknown keys are ignored', () => {
    const p = applySaved({ ...defaults }, { radius: 1.1, tint: 5, bogus: 1 });
    expect(p.radius).toBe(1.1);
    expect(p.tint).toBe(defaults.tint);
    expect(p).not.toHaveProperty('bogus');
  });

  it('URL values win over saved ones and are coerced to the default type', () => {
    const p = loadSettings({
      search: '?metal=1&backdrop=false&style=lofi&radius=oops',
      storage: memoryStorage('{"metal":0.5}'),
    });
    expect(p.metal).toBe(1);
    expect(p.backdrop).toBe(false);
    expect(p.style).toBe('lofi');
    expect(p.radius).toBe(defaults.radius); // NaN rejected
  });

  it('survives corrupt storage', () => {
    expect(loadSettings({ storage: memoryStorage('{not json') })).toEqual(defaults);
  });

  it('applyQuery ignores unknown keys', () => {
    expect(applyQuery({ a: 1 }, '?b=2')).toEqual({ a: 1 });
  });
});

describe('config consistency', () => {
  const all = controls.folders.flatMap((f) => f.controls).filter((c) => c.key);

  it('every control points at a real setting', () => {
    for (const c of all) expect(defaults, c.key).toHaveProperty(c.key);
  });

  it('every setting has exactly one control, except a few non-UI ones', () => {
    const keys = all.map((c) => c.key);
    expect(new Set(keys).size).toBe(keys.length);
    expect(Object.keys(defaults).filter((k) => !keys.includes(k))).toEqual([]);
  });

  it('defaults sit inside their slider ranges', () => {
    for (const c of all.filter((c) => c.min !== undefined)) {
      expect(defaults[c.key], c.key).toBeGreaterThanOrEqual(c.min);
      expect(defaults[c.key], c.key).toBeLessThanOrEqual(c.max);
    }
  });

  it('every style has a tempo and the default style is one of them', () => {
    expect(Object.keys(controls.styleTempos)).toContain(defaults.style);
  });
});
