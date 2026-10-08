import GUI from 'lil-gui';
import controls from '../../config/controls.json';
import { SAVE_KEY, clearSaved, writeSaved } from '../config/settings.js';

/**
 * Build the settings panel from `config/controls.json`.
 * `handlers` maps the names used in that file (`onChange`, `onFinishChange`, `action`) to functions.
 */
export function createPanel(params, handlers) {
  const gui = new GUI({ title: 'Liquid settings' });
  const byKey = {};

  for (const folder of controls.folders) {
    const f = gui.addFolder(folder.name);
    for (const c of folder.controls) {
      if (c.type === 'action') {
        const fn = handlers[c.action];
        if (!fn) throw new Error(`panel: no handler for action "${c.action}"`);
        f.add({ run: fn }, 'run').name(c.label);
        continue;
      }
      let ctl;
      if (c.type === 'color') ctl = f.addColor(params, c.key);
      else if (c.type === 'select') ctl = f.add(params, c.key, c.options);
      else if (c.type === 'boolean') ctl = f.add(params, c.key);
      else ctl = f.add(params, c.key, c.min, c.max, c.step);
      if (c.label) ctl.name(c.label);
      for (const ev of ['onChange', 'onFinishChange']) {
        if (!c[ev]) continue;
        if (!handlers[c[ev]]) throw new Error(`panel: no handler "${c[ev]}" for ${c.key}`);
        ctl[ev](handlers[c[ev]]);
      }
      byKey[c.key] = ctl;
    }
  }

  const saveCtl = gui
    .add(
      {
        save() {
          const ok = writeSaved(params);
          saveCtl.name(ok ? 'Saved ✓' : 'Could not save');
          setTimeout(() => saveCtl.name('Save settings'), 1500);
        },
      },
      'save',
    )
    .name('Save settings');

  gui
    .add(
      {
        reset() {
          clearSaved();
          location.reload();
        },
      },
      'reset',
    )
    .name('Reset to defaults');

  gui
    .add(
      {
        copy() {
          const json = JSON.stringify(params, null, 2);
          navigator.clipboard?.writeText(json);
          console.log(json);
        },
      },
      'copy',
    )
    .name('Copy settings (JSON)');

  gui.close();
  return { gui, controllers: byKey, styleTempos: controls.styleTempos, SAVE_KEY };
}
