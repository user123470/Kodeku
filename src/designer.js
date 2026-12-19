// WindowBuilder-style Swing GUI designer: palette, canvas with move/resize
// handles and alignment guides, property sheet, declarative actions and an
// interactive Preview driven by the same form model as the Java generator.
import {
  SWING_TYPES, PALETTE, ACTION_TYPES, isFormFile, newComponent, actionTargets,
  defaultAction, validTargetFor, parseForm, serializeForm, classNameFromFormPath,
  isValidJavaIdent, isValidPackageName, javaPathFor
} from './swing.js';
import { renderSwingComponent } from './swing-render.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const el = (tag, cls, text) => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  return e;
};
const baseName = p => (p ? p.slice(p.lastIndexOf('/') + 1) : '');
const clone = v => JSON.parse(JSON.stringify(v));

export function createDesigner(hooks) {
  const D = {
    hooks, root: null, built: false, path: null, model: null, text: null, error: null,
    mode: 'design', sel: null, zoom: 1, propsOpen: true, timer: 0, dirty: false,
    rev: 0, saving: null, again: false, pv: null, guideLayer: null, dragGuides: []
  };
  const wide = () => !!(hooks.isWide && hooks.isWide());
  const active = () => !!(D.root && !D.root.hidden && D.path);
  const ensureBuilt = () => { if (!D.built) build(); };

  function build() {
    D.built = true;
    const root = hooks.root;
    D.root = root;
    root.innerHTML = `
      <div class="dbar">
        <div class="dseg" role="tablist" aria-label="Designer mode">
          <button type="button" data-m="design" role="tab">Design</button>
          <button type="button" data-m="preview" role="tab">Preview</button>
        </div>
        <span class="dname" id="dname"></span>
        <div class="dbaracts">
          <button type="button" class="dicon" id="dzout" aria-label="Zoom out" title="Zoom out">−</button>
          <span class="dzval" id="dzval" title="Zoom level">100%</span>
          <button type="button" class="dicon" id="dzin" aria-label="Zoom in" title="Zoom in">+</button>
          <button type="button" class="dbtn" id="dfit" title="Fit form to screen">Fit</button>
          <button type="button" class="dbtn" id="dpvrst" title="Restart preview" hidden>Restart</button>
          <button type="button" class="dbtn" id="djava" title="Open generated Java file">Java</button>
        </div>
      </div>
      <div class="dmain">
        <div class="dpal" id="dpal" aria-label="Components"></div>
        <div class="dcwrap" id="dcwrap"><div class="dzoom" id="dzoom"></div></div>
        <section class="dprops" id="dprops" aria-label="Properties">
          <button type="button" class="dph" id="dph" aria-expanded="true"><span id="dptitle">Properties</span><span class="dchev" aria-hidden="true">▾</span></button>
          <div class="dpb" id="dpb"></div>
        </section>
      </div>
      <div class="derror" id="derror" hidden></div>`;
    const pal = root.querySelector('#dpal');
    for (const type of PALETTE) {
      const meta = SWING_TYPES[type];
      const chip = el('div', 'dpchip');
      const grip = el('button', 'dpgrip', '⠿');
      grip.type = 'button';
      grip.title = 'Drag onto canvas';
      grip.setAttribute('aria-label', 'Drag ' + meta.short + ' onto canvas');
      grip.addEventListener('pointerdown', e => startPaletteDrag(e, type));
      const add = el('button', 'dpadd', meta.short);
      add.type = 'button';
      add.title = 'Add ' + type;
      add.setAttribute('aria-label', 'Add ' + meta.short);
      add.onclick = () => addComp(type);
      chip.append(grip, add);
      pal.appendChild(chip);
    }
    root.querySelectorAll('.dseg button').forEach(b => {
      b.onclick = () => { if (!D.model) return; setMode(b.dataset.m); };
    });
    root.querySelector('#dzout').onclick = () => setZoom(D.zoom - 0.1);
    root.querySelector('#dzin').onclick = () => setZoom(D.zoom + 0.1);
    root.querySelector('#dfit').onclick = () => { D.zoom = fitZoom(); renderAll(); };
    root.querySelector('#dpvrst').onclick = () => restartPreview();
    root.querySelector('#djava').onclick = openJava;
    root.querySelector('#dph').onclick = () => { D.propsOpen = !D.propsOpen; applyPropsOpen(); };
  }

  function fitZoom() {
    const wrap = D.root && D.root.querySelector('#dcwrap');
    const w = (wrap && wrap.clientWidth) || 360, h = (wrap && wrap.clientHeight) || 320;
    const W = (D.model && D.model.width) || 480, H = (D.model && D.model.height) || 320;
    const availW = Math.max(80, w - 34), availH = Math.max(80, h - 34 - (D.mode === 'preview' ? 30 : 0));
    const z = Math.min(availW / W, availH / H, 1);
    return Math.round(clamp(z, 0.3, 1) * 100) / 100;
  }

  function setZoom(z) {
    if (!D.model) return;
    D.zoom = Math.round(clamp(z, 0.3, 2) * 100) / 100;
    renderAll();
  }

  function applyPropsOpen() {
    if (!D.built) return;
    const p = D.root.querySelector('#dprops'), h = D.root.querySelector('#dph');
    p.classList.toggle('closed', !D.propsOpen);
    h.setAttribute('aria-expanded', D.propsOpen ? 'true' : 'false');
  }

  function showError() {
    const box = D.root.querySelector('#derror');
    box.innerHTML = '';
    const inner = el('div', 'derrbox');
    inner.append(
      el('b', '', "Can't open this form"),
      el('p', 'dmsg', D.error || 'Invalid JSON'),
      el('p', 'dhint', 'Fix the JSON by hand, or create a new Swing form from a Java file.')
    );
    const b = el('button', 'dbtn', 'Edit as text');
    b.type = 'button';
    b.onclick = () => { if (D.path && hooks.editRaw) hooks.editRaw(D.path); };
    inner.appendChild(b);
    box.appendChild(inner);
    box.hidden = false;
    if (D.root.querySelector('#dname')) D.root.querySelector('#dname').textContent = baseName(D.path);
  }

  function hideError() {
    const box = D.root && D.root.querySelector('#derror');
    if (box) box.hidden = true;
  }

  function show(path, text, opts) {
    ensureBuilt();
    opts = opts || {};
    const same = D.path === path && D.model && D.text === text;
    if (same) {
      hideError();
      if (opts.mode && opts.mode !== D.mode) setMode(opts.mode);
      else { renderAll(); }
      if (hooks.onState) hooks.onState();
      return true;
    }
    if (D.timer) { clearTimeout(D.timer); D.timer = 0; }
    D.dirty = false; D.saving = null; D.again = false; D.rev = 0; D.pv = null;
    D.path = path;
    const res = parseForm(text, classNameFromFormPath(path));
    if (!res.ok) {
      D.model = null; D.text = null; D.error = res.error || 'Invalid JSON'; D.sel = null;
      showError();
      if (hooks.onState) hooks.onState();
      return false;
    }
    D.error = null;
    D.model = res.form;
    D.text = serializeForm(D.model);
    D.sel = null;
    D.mode = opts.mode === 'preview' ? 'preview' : 'design';
    D.propsOpen = wide();
    hideError();
    if (!String(text == null ? '' : text).trim()) markChanged(false);
    D.zoom = fitZoom();
    renderAll();
    if (hooks.onState) hooks.onState();
    return true;
  }

  function reset() {
    if (D.timer) { clearTimeout(D.timer); D.timer = 0; }
    D.path = null; D.model = null; D.text = null; D.error = null; D.sel = null; D.pv = null;
    D.dirty = false; D.saving = null; D.again = false; D.rev = 0; D.mode = 'design';
    if (D.root) D.root.hidden = true;
  }

  function markChanged(canvas) {
    if (!D.model) return;
    D.text = serializeForm(D.model);
    D.rev++; D.dirty = true;
    if (hooks.modelChanged) hooks.modelChanged(D.path, D.text, D.model);
    scheduleSave();
    if (canvas !== false && D.mode === 'design') renderCanvas();
  }
  const commit = markChanged;

  function scheduleSave() {
    if (D.timer) clearTimeout(D.timer);
    D.timer = setTimeout(() => { D.timer = 0; flush(); }, 450);
  }

  async function flush() {
    if (D.timer) { clearTimeout(D.timer); D.timer = 0; }
    if (!D.model || !D.dirty) return true;
    if (D.saving) { D.again = true; return D.saving; }
    const rev = D.rev, path = D.path, model = clone(D.model);
    const p = (async () => {
      let ok = false;
      try {
        ok = await Promise.resolve().then(() => hooks.saveModel(model, path));
      } catch (e) { ok = false; }
      D.saving = null;
      if (ok && D.rev === rev) D.dirty = false;
      if (ok && D.dirty && (D.rev !== rev || D.again)) scheduleSave();
      D.again = false;
      return ok;
    })();
    D.saving = p;
    return p;
  }

  function setMode(mode, restart) {
    if (!D.model || D.error) return;
    if (mode === 'preview') {
      if (D.mode !== 'preview' || restart) D.pv = null;
      D.mode = 'preview';
      ensurePreview();
    } else D.mode = 'design';
    D.zoom = fitZoom();
    renderAll();
    if (hooks.onState) hooks.onState();
  }

  function renderAll() {
    if (!D.model) return;
    const root = D.root;
    root.classList.toggle('pv', D.mode === 'preview');
    root.querySelectorAll('.dseg button').forEach(b => {
      const on = b.dataset.m === D.mode;
      b.classList.toggle('on', on);
      b.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    root.querySelector('#dname').textContent = basenameTitle(D.path, D.model);
    root.querySelector('#dpvrst').hidden = D.mode !== 'preview';
    root.querySelector('#dzval').textContent = Math.round(D.zoom * 100) + '%';
    applyPropsOpen();
    if (D.mode === 'preview') { ensurePreview(); renderPreview(); }
    else { renderCanvas(); renderProps(); }
  }

  function basenameTitle(path, model) {
    return baseName(path) + ' · ' + model.className + '.java';
  }

  // ---- canvas ----
  function renderCanvas() {
    const z = D.zoom, model = D.model, zoomBox = D.root.querySelector('#dzoom');
    zoomBox.innerHTML = '';
    zoomBox.style.width = Math.round(model.width * z) + 'px';
    zoomBox.style.height = Math.round(model.height * z) + 'px';
    const form = el('div', 'dform');
    form.style.width = Math.round(model.width * z) + 'px';
    form.style.height = Math.round(model.height * z) + 'px';
    form.style.background = model.background;
    form.addEventListener('pointerdown', e => {
      if (e.target === form || e.target.classList.contains('dempty') || e.target.classList.contains('dguides')) {
        e.preventDefault();
        selectForm();
      }
    });
    if (!model.components.length) form.appendChild(el('div', 'dempty', 'Tap a component to add it'));
    for (const comp of model.components) {
      const w = el('div', 'dcomp' + (comp.id === D.sel ? ' on' : '') + (comp.visible === false ? ' ghost' : ''));
      w.dataset.id = comp.id;
      w.style.left = Math.round(comp.x * z) + 'px';
      w.style.top = Math.round(comp.y * z) + 'px';
      w.style.width = Math.round(comp.w * z) + 'px';
      w.style.height = Math.round(comp.h * z) + 'px';
      w.appendChild(renderSwingComponent(comp, { interactive: false, scale: z }));
      w.addEventListener('pointerdown', e => {
        if (e.target.closest('.dhandle')) return;
        if (e.button === 2) return;
        e.preventDefault(); e.stopPropagation();
        if (D.sel !== comp.id) selectComp(comp.id);
        startDrag(e, comp, 'move');
      });
      if (comp.id === D.sel) {
        for (const dir of ['nw', 'n', 'ne', 'e', 'se', 's', 'sw', 'w']) {
          const hd = el('div', 'dhandle dh-' + dir);
          hd.dataset.dir = dir;
          hd.addEventListener('pointerdown', e => {
            if (e.button === 2) return;
            e.preventDefault(); e.stopPropagation();
            startDrag(e, comp, dir);
          });
          w.appendChild(hd);
        }
      }
      form.appendChild(w);
    }
    const guides = el('div', 'dguides');
    form.appendChild(guides);
    D.guideLayer = guides;
    zoomBox.appendChild(form);
  }

  function selectComp(id) {
    if (D.sel === id) {
      if (!wide()) { D.propsOpen = true; applyPropsOpen(); }
      return;
    }
    D.sel = id;
    if (!wide()) D.propsOpen = true;
    renderCanvas(); renderProps(); applyPropsOpen();
    if (hooks.onState) hooks.onState();
  }

  function selectForm() {
    D.sel = null;
    if (!wide()) D.propsOpen = true;
    renderCanvas(); renderProps(); applyPropsOpen();
    if (hooks.onState) hooks.onState();
  }

  function snapCandidates(model, excludeId) {
    const xs = [0, model.width / 2, model.width], ys = [0, model.height / 2, model.height];
    for (const c of model.components) {
      if (c.id === excludeId) continue;
      xs.push(c.x, c.x + c.w / 2, c.x + c.w);
      ys.push(c.y, c.y + c.h / 2, c.y + c.h);
    }
    return { xs, ys };
  }

  function snapMove(comp, nx, ny) {
    const model = D.model, th = Math.max(4, 7 / D.zoom);
    const { xs, ys } = snapCandidates(model, comp.id);
    const guides = [];
    const anchorsX = [[0, nx], [comp.w / 2, nx + comp.w / 2], [comp.w, nx + comp.w]];
    const anchorsY = [[0, ny], [comp.h / 2, ny + comp.h / 2], [comp.h, ny + comp.h]];
    let bestX = null, bestY = null;
    for (const [, av] of anchorsX) for (const c of xs) {
      const d = c - av;
      if (Math.abs(d) <= th && (!bestX || Math.abs(d) < Math.abs(bestX.d))) bestX = { d, c };
    }
    if (bestX) { nx += bestX.d; guides.push({ axis: 'x', pos: bestX.c }); }
    for (const [, av] of anchorsY) for (const c of ys) {
      const d = c - av;
      if (Math.abs(d) <= th && (!bestY || Math.abs(d) < Math.abs(bestY.d))) bestY = { d, c };
    }
    if (bestY) { ny += bestY.d; guides.push({ axis: 'y', pos: bestY.c }); }
    D.dragGuides = guides;
    return { x: nx, y: ny };
  }

  function resizeComp(comp, dir, start, dx, dy) {
    const model = D.model, th = Math.max(4, 7 / D.zoom);
    const { xs, ys } = snapCandidates(model, comp.id);
    let l = start.cx, t = start.cy, r = start.cx + start.cw, b = start.cy + start.ch;
    if (dir.includes('e')) r = start.cx + start.cw + dx;
    if (dir.includes('w')) l = start.cx + dx;
    if (dir.includes('s')) b = start.cy + start.ch + dy;
    if (dir.includes('n')) t = start.cy + dy;
    const guides = [];
    const trySnap = (val, cands) => {
      let best = null;
      for (const c of cands) {
        const d = c - val;
        if (Math.abs(d) <= th && (!best || Math.abs(d) < Math.abs(best.d))) best = { d, c };
      }
      return best;
    };
    if (dir.includes('e')) { const s = trySnap(r, xs); if (s) { r += s.d; guides.push({ axis: 'x', pos: s.c }); } }
    if (dir.includes('w')) { const s = trySnap(l, xs); if (s) { l += s.d; guides.push({ axis: 'x', pos: s.c }); } }
    if (dir.includes('s')) { const s = trySnap(b, ys); if (s) { b += s.d; guides.push({ axis: 'y', pos: s.c }); } }
    if (dir.includes('n')) { const s = trySnap(t, ys); if (s) { t += s.d; guides.push({ axis: 'y', pos: s.c }); } }
    l = Math.max(0, l); t = Math.max(0, t);
    r = Math.min(model.width, r); b = Math.min(model.height, b);
    const minW = 24, minH = 20;
    if (r - l < minW) { if (dir.includes('w')) l = Math.max(0, r - minW); else r = Math.min(model.width, l + minW); }
    if (b - t < minH) { if (dir.includes('n')) t = Math.max(0, b - minH); else b = Math.min(model.height, t + minH); }
    comp.x = Math.round(l); comp.y = Math.round(t);
    comp.w = Math.round(r - l); comp.h = Math.round(b - t);
    D.dragGuides = guides;
  }

  function applyDragDom(comp) {
    const z = D.zoom;
    const w = D.root.querySelector('#dzoom .dcomp[data-id="' + comp.id + '"]');
    if (w) {
      w.style.left = Math.round(comp.x * z) + 'px';
      w.style.top = Math.round(comp.y * z) + 'px';
      w.style.width = Math.round(comp.w * z) + 'px';
      w.style.height = Math.round(comp.h * z) + 'px';
    }
    if (D.guideLayer) {
      D.guideLayer.innerHTML = '';
      for (const g of D.dragGuides || []) {
        const d = el('div', 'dguide ' + (g.axis === 'x' ? 'gv' : 'gh'));
        if (g.axis === 'x') d.style.left = Math.round(g.pos * z) + 'px';
        else d.style.top = Math.round(g.pos * z) + 'px';
        D.guideLayer.appendChild(d);
      }
    }
    syncGeomInputs(comp);
  }

  function syncGeomInputs(comp) {
    const body = D.root && D.root.querySelector('#dpb');
    if (!body || D.sel !== comp.id) return;
    for (const k of ['x', 'y', 'w', 'h']) {
      const i = body.querySelector('[data-f="' + k + '"]');
      if (i && document.activeElement !== i) i.value = String(comp[k]);
    }
  }

  function startDrag(e, comp, dir) {
    if (D.mode !== 'design' || !D.model) return;
    const start = { x: e.clientX, y: e.clientY, cx: comp.x, cy: comp.y, cw: comp.w, ch: comp.h };
    const zoom = D.zoom;
    let moved = false;
    D.dragGuides = [];
    const onMove = ev => {
      const dx = (ev.clientX - start.x) / zoom, dy = (ev.clientY - start.y) / zoom;
      if (!moved && Math.abs(ev.clientX - start.x) + Math.abs(ev.clientY - start.y) < 4) return;
      moved = true;
      if (dir === 'move') {
        let nx = start.cx + dx, ny = start.cy + dy;
        const s = snapMove(comp, nx, ny);
        nx = clamp(Math.round(s.x), 0, Math.max(0, D.model.width - comp.w));
        ny = clamp(Math.round(s.y), 0, Math.max(0, D.model.height - comp.h));
        comp.x = nx; comp.y = ny;
      } else {
        resizeComp(comp, dir, start, dx, dy);
      }
      applyDragDom(comp);
    };
    const onUp = () => {
      document.removeEventListener('pointermove', onMove);
      document.removeEventListener('pointerup', onUp);
      document.removeEventListener('pointercancel', onUp);
      if (moved) {
        comp.x = Math.round(comp.x); comp.y = Math.round(comp.y);
        comp.w = Math.round(comp.w); comp.h = Math.round(comp.h);
        D.dragGuides = [];
        commit();
      }
    };
    document.addEventListener('pointermove', onMove);
    document.addEventListener('pointerup', onUp);
    document.addEventListener('pointercancel', onUp);
  }

  function addComp(type, x, y) {
    if (D.mode !== 'design' || !D.model) return;
    const meta = SWING_TYPES[type], form = D.model;
    let px = x, py = y;
    if (px == null || py == null) {
      const n = form.components.length;
      px = 24 + (n % 9) * 18; py = 24 + (n % 9) * 18;
      let guard = 0;
      while (form.components.some(c => c.x === px && c.y === py) && guard++ < 40) { px += 18; py += 18; }
    }
    const c = newComponent(type, form.components, 0, 0);
    c.w = Math.min(c.w, form.width); c.h = Math.min(c.h, form.height);
    c.x = clamp(Math.round(px), 0, Math.max(0, form.width - c.w));
    c.y = clamp(Math.round(py), 0, Math.max(0, form.height - c.h));
    form.components.push(c);
    D.sel = c.id;
    if (!wide()) D.propsOpen = true;
    commit();
    renderProps(); applyPropsOpen();
    if (hooks.onState) hooks.onState();
  }

  function nextFreeId(comps) {
    let max = 0;
    for (const c of comps) {
      const m = /^c(\d+)$/.exec(c.id || '');
      if (m) max = Math.max(max, Number(m[1]));
    }
    return 'c' + (max + 1);
  }

  function uniqueCopyName(src, comps) {
    const used = new Set(comps.map(c => c.name));
    const base = String(src.name).replace(/\d+$/, '') || ('j' + src.type.slice(1));
    for (let i = 1; ; i++) {
      const cand = base + i;
      if (isValidJavaIdent(cand) && !used.has(cand)) return cand;
    }
  }

  function duplicateComp() {
    if (!D.sel || !D.model) return;
    const src = D.model.components.find(c => c.id === D.sel);
    if (!src) return;
    const comps = D.model.components;
    const copy = clone(src);
    copy.id = nextFreeId(comps);
    copy.name = uniqueCopyName(src, comps);
    copy.x = clamp(src.x + 12, 0, Math.max(0, D.model.width - copy.w));
    copy.y = clamp(src.y + 12, 0, Math.max(0, D.model.height - copy.h));
    if (Array.isArray(copy.actions)) {
      copy.actions = copy.actions.map(a => ({ ...a, target: a.target === src.id ? copy.id : a.target }));
    }
    comps.push(copy);
    D.sel = copy.id;
    if (!wide()) D.propsOpen = true;
    commit();
    renderProps(); applyPropsOpen();
    if (hooks.onState) hooks.onState();
  }

  function deleteComp() {
    if (!D.sel || !D.model) return;
    const id = D.sel;
    D.model.components = D.model.components.filter(c => c.id !== id);
    for (const c of D.model.components) {
      if (Array.isArray(c.actions)) c.actions = c.actions.filter(a => a.target !== id);
    }
    D.sel = null;
    commit();
    renderProps(); applyPropsOpen();
    if (hooks.onState) hooks.onState();
  }

  function moveZ(dir) {
    if (!D.sel || !D.model) return;
    const arr = D.model.components, i = arr.findIndex(c => c.id === D.sel), j = i + dir;
    if (i < 0 || j < 0 || j >= arr.length) return;
    [arr[i], arr[j]] = [arr[j], arr[i]];
    commit();
  }

  function startPaletteDrag(e, type) {
    if (D.mode !== 'design' || !D.model) return;
    e.preventDefault();
    const meta = SWING_TYPES[type];
    const ghost = el('div', 'dghost', meta.short);
    document.body.appendChild(ghost);
    const move = ev => {
      ghost.style.left = ev.clientX + 'px';
      ghost.style.top = ev.clientY + 'px';
    };
    move(e);
    const up = ev => {
      document.removeEventListener('pointermove', move);
      document.removeEventListener('pointerup', up);
      document.removeEventListener('pointercancel', up);
      ghost.remove();
      const form = D.root.querySelector('#dzoom .dform');
      if (!form) return;
      const r = form.getBoundingClientRect();
      if (ev.clientX >= r.left && ev.clientX <= r.right && ev.clientY >= r.top && ev.clientY <= r.bottom) {
        addComp(type, (ev.clientX - r.left) / D.zoom - meta.w / 2, (ev.clientY - r.top) / D.zoom - meta.h / 2);
      }
    };
    document.addEventListener('pointermove', move);
    document.addEventListener('pointerup', up);
    document.addEventListener('pointercancel', up);
  }

  // ---- properties ----
  function fieldRow(label, node) {
    const r = el('div', 'drow');
    r.append(el('span', 'dlbl', label), node);
    return r;
  }
  function sectionHead(t) { return el('div', 'dsec', t); }
  function checkField(text, checked, onSet) {
    const l = el('label', 'dchk');
    const i = document.createElement('input');
    i.type = 'checkbox';
    i.checked = !!checked;
    i.onchange = () => onSet(i.checked);
    l.append(i, document.createTextNode(text));
    return l;
  }
  function numInput(get, set, min, max, opts) {
    opts = opts || {};
    const i = document.createElement('input');
    i.type = 'number'; i.className = 'dnum' + (opts.cls ? ' ' + opts.cls : '');
    i.inputMode = 'numeric';
    if (min != null) i.min = String(min);
    if (max != null) i.max = String(max);
    i.value = String(get());
    if (opts.aria) i.setAttribute('aria-label', opts.aria);
    if (opts.f) i.dataset.f = opts.f;
    const apply = () => {
      const v = parseInt(i.value, 10);
      if (!Number.isFinite(v)) return;
      set(clamp(v, min, max));
    };
    i.oninput = () => { if (i.value === '' || i.value === '-') return; apply(); };
    i.onblur = () => {
      const v = parseInt(i.value, 10);
      if (i.value === '' || !Number.isFinite(v)) { i.value = String(get()); return; }
      apply(); i.value = String(get());
    };
    return i;
  }
  function numCell(label, input) {
    const s = el('span', 'dnf');
    s.append(el('em', '', label), input);
    return s;
  }
  function colorRow(label, current, fallback, onSet) {
    const wrap = el('div', 'dcolor');
    const inp = document.createElement('input');
    inp.type = 'color'; inp.className = 'dcol';
    inp.value = /^#[0-9a-fA-F]{6}$/.test(current || '') ? current : fallback;
    inp.setAttribute('aria-label', label);
    const auto = el('button', 'dauto', current ? 'Clear' : 'Default');
    auto.type = 'button'; auto.title = 'Use the default Swing color';
    inp.oninput = () => { auto.textContent = 'Clear'; onSet(inp.value.toUpperCase()); };
    inp.onchange = () => { auto.textContent = 'Clear'; onSet(inp.value.toUpperCase()); };
    auto.onclick = () => { onSet(''); auto.textContent = 'Default'; inp.value = fallback; };
    wrap.append(inp, auto);
    return fieldRow(label, wrap);
  }

  function renderProps() {
    const body = D.root.querySelector('#dpb'), title = D.root.querySelector('#dptitle');
    body.innerHTML = '';
    if (!D.model) return;
    if (D.sel == null) {
      title.textContent = 'Form';
      renderFormProps(body);
      applyPropsOpen();
      return;
    }
    const comp = D.model.components.find(c => c.id === D.sel);
    if (!comp) {
      D.sel = null;
      title.textContent = 'Form';
      renderFormProps(body);
      applyPropsOpen();
      return;
    }
    title.textContent = comp.name;
    renderCompProps(body, comp);
    applyPropsOpen();
  }

  function renderFormProps(body) {
    const model = D.model;
    body.appendChild(el('div', 'dinfo', model.className + '.java · ' + model.width + '×' + model.height + ' · null layout'));
    const ti = document.createElement('input');
    ti.type = 'text'; ti.className = 'dtxt'; ti.value = model.title || '';
    ti.autocapitalize = 'off'; ti.setAttribute('aria-label', 'Window title');
    ti.oninput = () => { model.title = ti.value; commit(false); };
    body.appendChild(fieldRow('Title', ti));
    const pi = document.createElement('input');
    pi.type = 'text'; pi.className = 'dtxt mono'; pi.value = model.packageName || '';
    pi.placeholder = 'default package'; pi.autocapitalize = 'off'; pi.autocomplete = 'off'; pi.spellcheck = false;
    pi.setAttribute('aria-label', 'Package');
    pi.oninput = () => {
      const v = pi.value.trim();
      const ok = !v || isValidPackageName(v);
      pi.classList.toggle('bad', !ok);
      if (ok) {
        if (v) model.packageName = v; else delete model.packageName;
        commit(false);
      }
    };
    pi.onblur = () => { pi.value = model.packageName || ''; pi.classList.remove('bad'); };
    body.appendChild(fieldRow('Package', pi));
    body.appendChild(colorRow('Background', model.background, '#EEEEEE', v => {
      model.background = v || '#EEEEEE'; commit();
    }));
    body.appendChild(sectionHead('Window'));
    const g = el('div', 'dgrid2');
    g.append(
      numCell('W', numInput(() => model.width, v => {
        model.width = clamp(v, 200, 1600);
        for (const c of model.components) {
          c.w = Math.min(c.w, model.width); c.x = Math.min(c.x, Math.max(0, model.width - c.w));
        }
        commit();
      }, 200, 1600, { aria: 'Window width' })),
      numCell('H', numInput(() => model.height, v => {
        model.height = clamp(v, 160, 1200);
        for (const c of model.components) {
          c.h = Math.min(c.h, model.height); c.y = Math.min(c.y, Math.max(0, model.height - c.h));
        }
        commit();
      }, 160, 1200, { aria: 'Window height' }))
    );
    body.appendChild(fieldRow('Size', g));
    body.appendChild(el('div', 'dinfo', 'Edits save to this .form.json and regenerate the .java file.'));
  }

  function makeSelect(options, value, onchange, aria) {
    const s = document.createElement('select');
    s.className = 'dsel';
    if (aria) s.setAttribute('aria-label', aria);
    for (const [v, l] of options) {
      const o = document.createElement('option');
      o.value = v; o.textContent = l;
      s.appendChild(o);
    }
    s.value = value;
    s.onchange = () => onchange(s.value);
    return s;
  }

  function renderCompProps(body, comp) {
    const meta = SWING_TYPES[comp.type], model = D.model;
    if (!meta) return;
    const bar = el('div', 'dactrow');
    const mk = (label, cls, fn, title) => {
      const b = el('button', 'dab ' + (cls || ''), label);
      b.type = 'button';
      if (title) b.title = title;
      b.onclick = fn;
      return b;
    };
    bar.append(
      mk('Duplicate', '', duplicateComp, 'Duplicate component'),
      mk('Forward', '', () => moveZ(1), 'Bring forward'),
      mk('Back', '', () => moveZ(-1), 'Send backward'),
      mk('Delete', 'dgr', deleteComp, 'Delete component')
    );
    body.appendChild(bar);

    const ni = document.createElement('input');
    ni.type = 'text'; ni.className = 'dtxt mono'; ni.value = comp.name;
    ni.autocapitalize = 'off'; ni.autocomplete = 'off'; ni.spellcheck = false;
    ni.setAttribute('aria-label', 'Variable name');
    ni.oninput = () => {
      const v = ni.value.trim();
      const ok = isValidJavaIdent(v) && !model.components.some(c => c.id !== comp.id && c.name === v);
      ni.classList.toggle('bad', !ok);
      if (ok) {
        comp.name = v;
        const t = D.root.querySelector('#dptitle');
        if (t) t.textContent = v;
        commit(false);
      }
    };
    ni.onblur = () => { ni.value = comp.name; ni.classList.remove('bad'); };
    body.appendChild(fieldRow('Name', ni));

    if (meta.hasText) {
      let ti;
      if (comp.type === 'JTextArea') {
        ti = document.createElement('textarea');
        ti.className = 'dtxt'; ti.rows = 2; ti.value = comp.text || '';
      } else {
        ti = document.createElement('input');
        ti.type = 'text'; ti.className = 'dtxt'; ti.value = comp.text || ''; ti.autocapitalize = 'off';
      }
      ti.setAttribute('aria-label', 'Text');
      ti.oninput = () => { comp.text = ti.value; commit(); };
      body.appendChild(fieldRow('Text', ti));
    }
    if (comp.type === 'JComboBox' || comp.type === 'JList') {
      const ta = document.createElement('textarea');
      ta.className = 'dtxt'; ta.rows = 3; ta.title = 'One item per line';
      ta.value = (comp.items || []).join('\n');
      ta.setAttribute('aria-label', 'Items, one per line');
      ta.oninput = () => { comp.items = ta.value.split('\n'); commit(); };
      body.appendChild(fieldRow('Items', ta));
    }
    const checks = [];
    if (comp.type === 'JCheckBox' || comp.type === 'JRadioButton') {
      checks.push(checkField('Selected', comp.selected, v => { comp.selected = v; commit(); }));
    }
    if (meta.editable) {
      checks.push(checkField('Editable', comp.editable !== false, v => { comp.editable = v; commit(); }));
    }
    if (comp.type === 'JTextArea') {
      checks.push(checkField('Line wrap', comp.lineWrap, v => { comp.lineWrap = v; commit(); }));
    }
    if (checks.length) {
      const wrap = el('div', 'dchkline');
      checks.forEach(c => wrap.appendChild(c));
      body.appendChild(wrap);
    }
    if (comp.type === 'JSlider' || comp.type === 'JProgressBar') {
      const g = el('div', 'dgrid3');
      g.append(
        numCell('Min', numInput(() => comp.min, v => {
          comp.min = v; if (comp.max <= comp.min) comp.max = comp.min + 1;
          comp.value = clamp(comp.value, comp.min, comp.max); commit();
        }, -100000, 100000, { aria: 'Minimum' })),
        numCell('Max', numInput(() => comp.max, v => {
          comp.max = Math.max(comp.min + 1, v);
          comp.value = clamp(comp.value, comp.min, comp.max); commit();
        }, -100000, 100000, { aria: 'Maximum' })),
        numCell('Value', numInput(() => comp.value, v => {
          comp.value = clamp(v, comp.min, comp.max); commit();
        }, -100000, 100000, { aria: 'Value' }))
      );
      body.appendChild(fieldRow('Range', g));
    }

    body.appendChild(sectionHead('Layout'));
    const pos = el('div', 'dgrid2');
    pos.append(
      numCell('X', numInput(() => comp.x, v => { comp.x = clamp(v, 0, Math.max(0, model.width - comp.w)); commit(); }, 0, model.width, { aria: 'X position', f: 'x' })),
      numCell('Y', numInput(() => comp.y, v => { comp.y = clamp(v, 0, Math.max(0, model.height - comp.h)); commit(); }, 0, model.height, { aria: 'Y position', f: 'y' }))
    );
    body.appendChild(fieldRow('Position', pos));
    const sz = el('div', 'dgrid2');
    sz.append(
      numCell('W', numInput(() => comp.w, v => { comp.w = clamp(v, 12, model.width - comp.x); commit(); }, 12, model.width, { aria: 'Width', f: 'w' })),
      numCell('H', numInput(() => comp.h, v => { comp.h = clamp(v, 10, model.height - comp.y); commit(); }, 10, model.height, { aria: 'Height', f: 'h' }))
    );
    body.appendChild(fieldRow('Size', sz));

    body.appendChild(sectionHead('Style'));
    const fl = el('div', 'dfontline');
    fl.append(
      numInput(() => comp.fontSize, v => { comp.fontSize = v; commit(); }, 8, 72, { aria: 'Font size' }),
      checkField('Bold', comp.bold, v => { comp.bold = v; commit(); })
    );
    body.appendChild(fieldRow('Font', fl));
    body.appendChild(colorRow('Foreground', comp.foreground, '#000000', v => { comp.foreground = v; commit(); }));
    body.appendChild(colorRow('Background', comp.background, comp.type === 'JPanel' ? '#EEEEEE' : '#EEEEEE', v => { comp.background = v; commit(); }));

    body.appendChild(sectionHead('Behavior'));
    const en = el('div', 'dchkline');
    en.append(
      checkField('Enabled', comp.enabled !== false, v => { comp.enabled = v; commit(); }),
      checkField('Visible', comp.visible !== false, v => { comp.visible = v; commit(); })
    );
    body.appendChild(en);
    const tt = document.createElement('input');
    tt.type = 'text'; tt.className = 'dtxt'; tt.value = comp.tooltip || '';
    tt.setAttribute('aria-label', 'Tooltip');
    tt.oninput = () => { comp.tooltip = tt.value; commit(false); };
    body.appendChild(fieldRow('Tooltip', tt));

    if (meta.events) {
      body.appendChild(sectionHead('Actions · ' + meta.eventLabel));
      const list = comp.actions || (comp.actions = []);
      if (!list.length) body.appendChild(el('div', 'dinfo', 'No actions yet.'));
      list.forEach((act, idx) => {
        const ar = el('div', 'actrow');
        const top = el('div', 'acttop');
        const typeSel = makeSelect(ACTION_TYPES.map(t => [t.id, t.label]), act.type, v => {
          list[idx] = defaultAction(v, model, comp);
          commit(false); renderProps();
        }, 'Action type');
        const rm = el('button', 'dab dgr', '×');
        rm.type = 'button'; rm.title = 'Remove action'; rm.setAttribute('aria-label', 'Remove action');
        rm.onclick = () => { list.splice(idx, 1); commit(false); renderProps(); };
        top.append(typeSel, rm);
        ar.appendChild(top);
        if (act.type === 'message' || act.type === 'setText' || act.type === 'append') {
          const inp = document.createElement('input');
          inp.type = 'text'; inp.className = 'dtxt'; inp.autocapitalize = 'off';
          inp.value = act.type === 'message' ? (act.message || '') : (act.text || '');
          inp.placeholder = act.type === 'message' ? 'Message' : (act.type === 'append' ? 'Text (adds a new line)' : 'Text');
          inp.setAttribute('aria-label', inp.placeholder);
          inp.oninput = () => {
            if (act.type === 'message') act.message = inp.value; else act.text = inp.value;
            commit(false);
          };
          ar.appendChild(fieldRow(act.type === 'message' ? 'Message' : 'Text', inp));
        }
        if (act.type === 'setText' || act.type === 'append' || act.type === 'visible' || act.type === 'enabled') {
          const cands = actionTargets(model, act.type, comp.id);
          const opts = cands.map(c => [c.id, c.name]);
          const has = cands.some(c => c.id === act.target);
          if (act.target && !has) opts.unshift([act.target, '(missing target)']);
          if (!act.target || !has) opts.unshift(['', 'Select target…']);
          const sel = makeSelect(opts, act.target || '', v => { act.target = v; commit(false); }, 'Target component');
          ar.appendChild(fieldRow('Target', sel));
        }
        if (act.type === 'visible' || act.type === 'enabled') {
          const opts = act.type === 'visible' ? [['true', 'Show'], ['false', 'Hide']] : [['true', 'Enable'], ['false', 'Disable']];
          const sel = makeSelect(opts, act.value !== false ? 'true' : 'false', v => { act.value = v === 'true'; commit(false); }, 'Value');
          ar.appendChild(fieldRow('Set', sel));
        }
        body.appendChild(ar);
      });
      const add = el('button', 'daddact', '+ Add action');
      add.type = 'button';
      add.onclick = () => {
        (comp.actions || (comp.actions = [])).push(defaultAction('message', model, comp));
        commit(false); renderProps();
      };
      body.appendChild(add);
    }
  }

  async function openJava() {
    if (!D.model) return;
    const path = D.path, model = clone(D.model);
    let ok = false;
    try {
      if (D.dirty) ok = await flush();
      else ok = await hooks.saveModel(model, path);
    } catch (e) { ok = false; }
    if (ok && hooks.openJava) hooks.openJava(javaPathFor(path, model), model);
  }
  // ---- preview ----
  function ensurePreview() {
    if (D.pv || !D.model) return;
    const states = {};
    for (const c of D.model.components) {
      states[c.id] = {
        text: c.text !== undefined ? c.text : '',
        checked: !!c.selected,
        comboIndex: 0,
        listIndex: -1,
        value: c.value !== undefined ? c.value : 0,
        visible: c.visible !== false,
        enabled: c.enabled !== false
      };
    }
    D.pv = { states, closed: false };
  }

  function renderPreview() {
    const model = D.model, z = D.zoom;
    const zoomBox = D.root.querySelector('#dzoom');
    zoomBox.innerHTML = '';
    const contentW = Math.max(1, Math.round(model.width * z));
    const contentH = Math.max(1, Math.round(model.height * z));
    const win = el('div', 'dwin');
    win.style.width = contentW + 'px';
    const bar = el('div', 'dwbar');
    bar.append(el('span', 'dwtitle', model.title || ''), el('span', 'dwdots'));
    const dots = bar.lastChild;
    for (let i = 0; i < 3; i++) dots.appendChild(el('i'));
    const form = el('div', 'dform pv');
    form.style.width = contentW + 'px';
    form.style.height = contentH + 'px';
    form.style.background = model.background;
    for (const comp of model.components) {
      const st = D.pv.states[comp.id] || {};
      const w = el('div', 'dcomp pvc');
      w.dataset.id = comp.id;
      w.style.left = Math.round(comp.x * z) + 'px';
      w.style.top = Math.round(comp.y * z) + 'px';
      w.style.width = Math.round(comp.w * z) + 'px';
      w.style.height = Math.round(comp.h * z) + 'px';
      if (st.visible === false) w.style.display = 'none';
      w.appendChild(renderSwingComponent(comp, { interactive: true, scale: z, state: st, handlers: previewHandlers(comp) }));
      form.appendChild(w);
    }
    if (D.pv.closed) {
      form.classList.add('dead');
      form.appendChild(closedOverlay());
    }
    win.append(bar, form);
    zoomBox.style.width = contentW + 'px';
    zoomBox.style.height = 'auto';
    zoomBox.appendChild(win);
  }

  function closedOverlay() {
    const o = el('div', 'pvclosed');
    o.append(el('b', '', 'Window closed'), el('span', '', 'System.exit(0)'));
    const b = el('button', '', 'Restart');
    b.type = 'button';
    b.onclick = () => restartPreview();
    o.appendChild(b);
    return o;
  }

  function previewHandlers(comp) {
    const id = comp.id;
    const get = () => D.pv.states[id] || (D.pv.states[id] = {});
    return {
      trigger: () => fireActions(comp),
      inputText: v => { get().text = v; },
      inputValue: v => { get().value = v; fireActions(comp); },
      changeCombo: i => { get().comboIndex = i; fireActions(comp); },
      selectList: i => { get().listIndex = i; fireActions(comp); },
      toggle: c => { get().checked = c; fireActions(comp); }
    };
  }

  function fireActions(comp) {
    if (!D.pv || D.pv.closed) return;
    runPreviewActions(comp.actions || []);
  }

  async function runPreviewActions(actions) {
    const pv = D.pv;
    if (!pv) return;
    for (const a of (actions || [])) {
      if (!D.pv || D.pv.closed || D.pv !== pv) break;
      if (!a || !ACTION_TYPES.some(t => t.id === a.type)) continue;
      if (a.type === 'message') { await pvMessage(a.message || ''); continue; }
      if (a.type === 'exit') { pvClose(); break; }
      const target = validTargetFor(D.model, a.type, a.target);
      if (!target) continue;
      const st = D.pv.states[target.id] || (D.pv.states[target.id] = {});
      if (a.type === 'setText') { st.text = a.text || ''; refreshPvComp(target); }
      else if (a.type === 'append') { st.text = (st.text || '') + (a.text || '') + '\n'; refreshPvComp(target, true); }
      else if (a.type === 'visible') { st.visible = a.value !== false; refreshPvComp(target); }
      else if (a.type === 'enabled') { st.enabled = a.value !== false; refreshPvComp(target); }
    }
  }

  function refreshPvComp(comp, scroll) {
    const w = D.root.querySelector('#dzoom .dform.pv .dcomp[data-id="' + comp.id + '"]');
    if (!w) return;
    const st = D.pv.states[comp.id] || {};
    w.style.display = st.visible === false ? 'none' : '';
    w.innerHTML = '';
    w.appendChild(renderSwingComponent(comp, { interactive: true, scale: D.zoom, state: st, handlers: previewHandlers(comp) }));
    if (scroll) {
      const ta = w.querySelector('textarea.swarea');
      if (ta) ta.scrollTop = ta.scrollHeight;
    }
  }

  function pvMessage(msg) {
    return new Promise(res => {
      const d = el('div', 'pvd');
      const box = el('div', 'pvbox');
      box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true');
      const head = el('div', 'pvh', 'Message');
      const body = el('div', 'pvm', msg);
      const foot = el('div', 'pvf');
      const ok = el('button', 'pvok', 'OK');
      ok.type = 'button';
      foot.appendChild(ok);
      box.append(head, body, foot);
      d.appendChild(box);
      document.body.appendChild(d);
      const onKey = e => {
        if (e.key === 'Enter' || e.key === 'Escape') {
          e.preventDefault(); e.stopImmediatePropagation();
          close();
        }
      };
      const close = () => {
        document.removeEventListener('keydown', onKey, true);
        d.remove();
        res();
      };
      ok.onclick = close;
      document.addEventListener('keydown', onKey, true);
      ok.focus();
    });
  }

  function pvClose() {
    if (!D.pv || D.pv.closed) return;
    D.pv.closed = true;
    const form = D.root.querySelector('#dzoom .dform.pv');
    if (form && !form.classList.contains('dead')) {
      form.classList.add('dead');
      form.appendChild(closedOverlay());
    }
  }

  function restartPreview() {
    if (!D.model) return;
    D.pv = null;
    ensurePreview();
    D.mode = 'preview';
    renderAll();
    if (hooks.onState) hooks.onState();
  }

  function preview() {
    if (!D.model || D.error) return;
    D.pv = null; D.mode = 'preview';
    ensurePreview();
    D.zoom = fitZoom();
    renderAll();
    if (hooks.onState) hooks.onState();
  }

  function design() {
    if (!D.model || D.error) return;
    D.mode = 'design';
    if (!wide()) D.propsOpen = true;
    D.zoom = fitZoom();
    renderAll();
    if (hooks.onState) hooks.onState();
  }

  function key(e) {
    if (!active() || !D.model || D.error) return false;
    const t = e.target;
    const typing = t && (/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) || t.isContentEditable);
    if (e.key === 'Escape') {
      if (D.mode === 'design' && D.sel && !typing) {
        D.sel = null; renderCanvas(); renderProps(); applyPropsOpen();
        if (hooks.onState) hooks.onState();
        return true;
      }
      return false;
    }
    if (typing || D.mode !== 'design') return false;
    if (e.key === 'Delete' || e.key === 'Backspace') {
      if (!D.sel) return false;
      deleteComp();
      return true;
    }
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'd') {
      if (!D.sel) return false;
      duplicateComp();
      return true;
    }
    if (D.sel && !e.ctrlKey && !e.metaKey && !e.altKey && e.key.startsWith('Arrow')) {
      const comp = D.model.components.find(c => c.id === D.sel);
      if (!comp) return false;
      const step = e.shiftKey ? 10 : 1;
      if (e.key === 'ArrowLeft') comp.x = Math.max(0, comp.x - step);
      else if (e.key === 'ArrowRight') comp.x = Math.min(Math.max(0, D.model.width - comp.w), comp.x + step);
      else if (e.key === 'ArrowUp') comp.y = Math.max(0, comp.y - step);
      else if (e.key === 'ArrowDown') comp.y = Math.min(Math.max(0, D.model.height - comp.h), comp.y + step);
      else return false;
      applyDragDom(comp);
      commit();
      return true;
    }
    return false;
  }
  return {
    show, reset, flush, setMode, preview, design, key,
    isActive: active,
    activePath: () => D.path,
    mode: () => D.mode,
    selectedName: () => {
      const c = D.model && D.model.components.find(x => x.id === D.sel);
      return c ? c.name : '';
    },
    model: () => D.model
  };
}
