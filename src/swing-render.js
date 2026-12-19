// Renders one Swing component as DOM. The same renderer drives the design
// canvas (static) and the Preview tab (interactive), styled like Swing Metal.
import { SWING_TYPES } from './swing.js';

export function renderSwingComponent(comp, opts) {
  const o = opts || {};
  const interactive = !!o.interactive;
  const scale = o.scale || 1;
  const st = o.state || {};
  const h = o.handlers || {};
  const type = comp.type;
  const meta = SWING_TYPES[type] || {};
  const text = st.text !== undefined ? st.text : (comp.text || '');
  const enabled = st.enabled !== undefined ? st.enabled : comp.enabled !== false;
  const checked = st.checked !== undefined ? st.checked : !!comp.selected;
  const fontSize = Math.max(1, (Number(comp.fontSize) || 13) * scale);

  const common = (el, allowBg) => {
    el.classList.add('sw', 'sw-' + String(type).toLowerCase());
    el.style.fontSize = fontSize.toFixed(2) + 'px';
    if (comp.bold) el.style.fontWeight = '700';
    if (comp.foreground) el.style.color = comp.foreground;
    if (comp.background && allowBg !== false) el.style.backgroundColor = comp.background;
    if (!enabled) el.classList.add('dis');
    if (!interactive) el.setAttribute('aria-hidden', 'true');
    return el;
  };

  if (type === 'JLabel') {
    const el = common(document.createElement('div'));
    el.classList.add('swlabel');
    el.textContent = text;
    return el;
  }

  if (type === 'JPanel') {
    const el = common(document.createElement('div'));
    el.classList.add('swpanel');
    return el;
  }

  if (type === 'JButton') {
    const el = document.createElement(interactive ? 'button' : 'div');
    common(el);
    el.classList.add('swbutton');
    if (interactive) {
      el.type = 'button';
      el.disabled = !enabled;
      el.onclick = () => { if (enabled && h.trigger) h.trigger(); };
    }
    el.textContent = text;
    return el;
  }

  if (type === 'JTextField' || type === 'JPasswordField') {
    const pw = type === 'JPasswordField';
    if (interactive) {
      const el = document.createElement('input');
      el.type = pw ? 'password' : 'text';
      common(el);
      el.classList.add('swfield');
      el.value = text;
      el.disabled = !enabled;
      el.autocomplete = 'off';
      el.spellcheck = false;
      el.oninput = () => { if (h.inputText) h.inputText(el.value); };
      el.onkeydown = e => {
        if (e.key === 'Enter' && enabled && h.trigger) { e.preventDefault(); h.trigger(); }
      };
      return el;
    }
    const el = common(document.createElement('div'));
    el.classList.add('swfield');
    el.textContent = pw ? '•'.repeat(String(text).length) : text;
    return el;
  }

  if (type === 'JTextArea') {
    if (interactive) {
      const el = document.createElement('textarea');
      common(el);
      el.classList.add('swarea');
      if (comp.lineWrap) el.classList.add('wrap');
      el.value = text;
      el.disabled = !enabled;
      el.readOnly = comp.editable === false;
      el.spellcheck = false;
      el.oninput = () => { if (h.inputText) h.inputText(el.value); };
      return el;
    }
    const el = common(document.createElement('div'));
    el.classList.add('swarea');
    if (comp.lineWrap) el.classList.add('wrap');
    el.textContent = text;
    return el;
  }

  if (type === 'JCheckBox' || type === 'JRadioButton') {
    const radio = type === 'JRadioButton';
    const el = document.createElement(interactive ? 'label' : 'div');
    common(el);
    el.classList.add(radio ? 'swradio' : 'swcheck');
    if (interactive) {
      const inp = document.createElement('input');
      // Both are checkboxes underneath so a single JRadioButton can be toggled
      // off again, matching a bare Swing JRadioButton without a ButtonGroup.
      inp.type = 'checkbox';
      inp.className = 'swc' + (radio ? ' swr' : '');
      inp.checked = checked;
      inp.disabled = !enabled;
      inp.onchange = () => { if (h.toggle) h.toggle(inp.checked); };
      el.appendChild(inp);
    } else {
      const box = document.createElement('span');
      box.className = 'swc' + (checked ? ' on' : '');
      el.appendChild(box);
    }
    const sp = document.createElement('span');
    sp.className = 'swctxt';
    sp.textContent = text;
    el.appendChild(sp);
    return el;
  }

  if (type === 'JComboBox') {
    const items = comp.items && comp.items.length ? comp.items : [''];
    const wrap = document.createElement('div');
    common(wrap);
    wrap.classList.add('swcombo');
    if (interactive) {
      const sel = document.createElement('select');
      sel.className = 'swselect';
      items.forEach((it, i) => {
        const op = document.createElement('option');
        op.value = String(i);
        op.textContent = it;
        sel.appendChild(op);
      });
      const idx = Math.max(0, Math.min(items.length - 1, st.comboIndex !== undefined ? st.comboIndex : 0));
      sel.selectedIndex = idx;
      sel.disabled = !enabled;
      sel.onchange = () => { if (h.changeCombo) h.changeCombo(sel.selectedIndex); };
      wrap.appendChild(sel);
    } else {
      const sp = document.createElement('span');
      sp.className = 'swctxt';
      sp.textContent = items[0] || '';
      wrap.appendChild(sp);
    }
    const arr = document.createElement('span');
    arr.className = 'swarr';
    arr.setAttribute('aria-hidden', 'true');
    wrap.appendChild(arr);
    return wrap;
  }

  if (type === 'JList') {
    const items = comp.items && comp.items.length ? comp.items : [''];
    const el = document.createElement('div');
    common(el);
    el.classList.add('swlist');
    let cur = st.listIndex !== undefined ? st.listIndex : -1;
    items.forEach((it, i) => {
      const row = document.createElement('div');
      row.className = 'swli' + (i === cur ? ' sel' : '');
      row.textContent = it;
      if (interactive) {
        row.onclick = () => {
          if (!enabled || i === cur) return;
          cur = i;
          [...el.children].forEach((r, j) => r.classList.toggle('sel', j === i));
          if (h.selectList) h.selectList(i);
        };
      }
      el.appendChild(row);
    });
    if (interactive) el.tabIndex = 0;
    return el;
  }

  if (type === 'JSlider') {
    const min = Number.isFinite(Number(comp.min)) ? Number(comp.min) : 0;
    let max = Number(comp.max);
    if (!Number.isFinite(max) || max <= min) max = min + 100;
    const raw = st.value !== undefined ? st.value : comp.value;
    const val = Math.max(min, Math.min(max, Number.isFinite(Number(raw)) ? Number(raw) : min));
    const pct = max === min ? 0 : ((val - min) / (max - min)) * 100;
    const el = document.createElement('div');
    common(el);
    el.classList.add('swslider');
    if (interactive) {
      const inp = document.createElement('input');
      inp.type = 'range';
      inp.className = 'swrange';
      inp.min = String(min);
      inp.max = String(max);
      inp.step = '1';
      inp.value = String(val);
      inp.disabled = !enabled;
      inp.oninput = () => { if (h.inputValue) h.inputValue(Number(inp.value)); };
      el.appendChild(inp);
    } else {
      const tr = document.createElement('div');
      tr.className = 'swtrack';
      const th = document.createElement('div');
      th.className = 'swthumb';
      th.style.left = pct + '%';
      tr.appendChild(th);
      el.appendChild(tr);
    }
    return el;
  }

  if (type === 'JProgressBar') {
    const min = Number.isFinite(Number(comp.min)) ? Number(comp.min) : 0;
    let max = Number(comp.max);
    if (!Number.isFinite(max) || max <= min) max = min + 100;
    const raw = st.value !== undefined ? st.value : comp.value;
    const val = Math.max(min, Math.min(max, Number.isFinite(Number(raw)) ? Number(raw) : min));
    const pct = max === min ? 0 : ((val - min) / (max - min)) * 100;
    const el = common(document.createElement('div'));
    el.classList.add('swprogress');
    const fill = document.createElement('div');
    fill.className = 'swfill';
    fill.style.width = pct + '%';
    el.appendChild(fill);
    return el;
  }

  const fallback = common(document.createElement('div'));
  fallback.classList.add('swlabel');
  fallback.textContent = meta.short || type;
  return fallback;
}
