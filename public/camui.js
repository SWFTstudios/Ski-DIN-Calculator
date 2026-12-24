/* The action camera panel. It sits beside the picture instead of over it, so every change shows on the mountain straight away.
   `get` and `set` read and write the settings, `close` is called when the panel shuts.
   The video editor uses it too, with `done` on the button and no slow motion, because each clip has its own speed. */
function makeCamPanel(el, { get, set, close, done = 'Ride', slow = true }) {
  const C = ACTIONCAM; let open = '';
  const opt = (v, n, now) => `<option value="${v}" ${String(now) === String(v) ? 'selected' : ''}>${n}</option>`;
  const pick = (key, label, items, now) => `<label>${label}<select data-cam-set="${key}">${items}</select></label>`;
  const list = (items, now) => Object.entries(items).map(([v, n]) => opt(v, n, now)).join('');
  const group = (items, by, now) => { const out = {}; for (const [v, x] of Object.entries(items)) (out[x[by]] ||= []).push(opt(v, (by === 'brand' ? x.brand + ' ' : '') + x.name, now)); return Object.entries(out).map(([g, o]) => `<optgroup label="${g}">${o.join('')}</optgroup>`).join(''); };
  const SAY = {
    tilt: v => v ? Math.abs(v) + '° ' + (v > 0 ? 'up' : 'down') : 'Level', pan: v => v ? Math.abs(v) + '° ' + (v > 0 ? 'left' : 'right') : 'Straight', stick: v => (+v).toFixed(1) + ' m',
    zoom: v => (+v).toFixed(2).replace(/0$/, '') + '×', ev: v => (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v).toFixed(1), wb: v => +v ? v + ' K' : 'Auto'
  };
  const slide = (key, label, step, now, [a, b] = C.LIMITS[key]) => `<label class="slide"><span>${label}<output>${SAY[key](now)}</output></span><input type="range" data-cam-set="${key}" min="${a}" max="${b}" step="${step}" value="${now}"></label>`;
  const same = (s, p) => Object.keys(p).every(k => k === 'name' || s[k] === p[k]);
  function field(s) { // what the lens sees on this screen
    const c = document.getElementById('canvas'), f = C.field(C.optics(s, c.clientWidth / c.clientHeight || 1.6)); return `${Math.round(f.across)}° across, ${Math.round(f.up)}° up and down`;
  }
  function draw() {
    const s = get(), cam = C.CAMERAS[s.camera], mount = C.MOUNTS[s.mount], lens = C.LENS[s.lens], planet = lens.kind === 'planet', at = el.scrollTop;
    el.innerHTML = `<div class="head"><h2>Action camera</h2><button data-cam-done class="main">${done}</button></div>
    <div class="presets" role="group" aria-label="Ready-made setups">${Object.entries(C.SETS).map(([k, p]) => `<button data-cam-preset="${k}" aria-pressed="${same(s, p)}">${p.name}</button>`).join('')}</div>
    ${pick('camera', 'Camera', group(C.CAMERAS, 'brand', s.camera))}
    <fieldset><legend>Lens</legend><div class="lenses">${cam.lenses.map(l => `<button data-cam-lens="${l}" aria-pressed="${s.lens === l}">${C.lensName(s.camera, l)}</button>`).join('')}</div>
      <p>${lens.note} ${planet ? '' : field(s) + '.'}</p></fieldset>
    ${planet ? '' : pick('mount', 'Where it’s mounted', group(C.MOUNTS, 'group', s.mount))}
    ${slide('tilt', 'Tilt up or down', 1, s.tilt)}
    ${slide('pan', mount.group === 'Selfie stick' || planet ? 'Swing around you' : 'Turn left or right', 5, s.pan)}
    ${mount.stick || planet ? slide('stick', 'Stick length', .1, s.stick) : ''}
    ${slide('zoom', 'Zoom', .05, s.zoom)}
    ${pick('stable', 'Stabilization', list(cam.stable, s.stable))}
    ${pick('look', 'Color', list(cam.looks, s.look))}
    <details ${open.includes('light') ? 'open' : ''} data-part="light"><summary>Exposure and shutter</summary>
      ${slide('ev', 'Exposure', .5, s.ev)}
      ${slide('wb', 'White balance', 100, s.wb || 5600).replace(SAY.wb(s.wb || 5600), SAY.wb(s.wb))}
      <button data-cam-auto ${s.wb ? '' : 'disabled'}>White balance back to auto</button>
      ${pick('shutter', 'Shutter', ['auto', 'nd', 60, 120, 240, 480, 1000, 4000].map(k => opt(k, C.SHUTTER[k], s.shutter)).join(''))}
      <div class="settingsPair">${pick('iso', 'ISO', list(C.ISO, s.iso))}${pick('sharp', 'Sharpness', list(C.SHARP, s.sharp))}</div></details>
    <details ${open.includes('video') ? 'open' : ''} data-part="video"><summary>Video</summary>
      <div class="settingsPair">${pick('fps', 'Frames a second', [0, 24, 30, 60].map(k => opt(k, C.FPS[k], s.fps)).join(''))}${pick('frame', 'Picture shape', Object.keys(C.FRAMES).map(k => opt(k, C.FRAMES[k], s.frame)).join(''))}</div>
      ${slow ? pick('slow', 'Slow motion', list(C.SLOW, s.slow)) : ''}
      <label class="tick"><input type="checkbox" data-cam-set="wet" ${s.wet ? 'checked' : ''}>Snow on the lens after a hard landing</label></details>
    <button data-cam-reset>Start over</button>`;
    el.scrollTop = at;
  }
  const change = o => { set(C.clean({ ...get(), ...o })); };
  el.addEventListener('input', e => { const k = e.target.dataset.camSet; if (k && e.target.type === 'range') { change({ [k]: +e.target.value }); e.target.previousElementSibling.querySelector('output').textContent = SAY[k](e.target.value); if (k === 'wb') el.querySelector('[data-cam-auto]').disabled = false; } });
  el.addEventListener('change', e => { const k = e.target.dataset.camSet; if (!k || e.target.type === 'range') return; change({ [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }); const id = `[data-cam-set="${k}"]`; draw(); el.querySelector(id)?.focus({ preventScroll: true }); });
  el.addEventListener('toggle', e => { const p = e.target.dataset?.part; if (p) open = e.target.open ? open + p : open.replace(p, ''); }, true);
  el.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
    if ('camDone' in d) return hide();
    if (d.camPreset) set(C.clean({ ...C.SETS[d.camPreset] })); else if (d.camLens) change({ lens: d.camLens }); else if ('camAuto' in d) change({ wb: 0 }); else if ('camReset' in d) set(C.clean()); else return;
    draw(); el.querySelector(d.camPreset ? `[data-cam-preset="${d.camPreset}"]` : d.camLens ? `[data-cam-lens="${d.camLens}"]` : '[data-cam-done]')?.focus({ preventScroll: true });
  });
  el.addEventListener('keydown', e => { if (e.key === 'Escape') { e.preventDefault(); hide(); } e.stopPropagation(); });
  function show() { el.hidden = false; draw(); el.scrollTop = 0; el.querySelector('[data-cam-done]').focus({ preventScroll: true }); }
  function hide() { if (el.hidden) return; el.hidden = true; close(); }
  return { show, hide, draw, get open() { return !el.hidden; } };
}
