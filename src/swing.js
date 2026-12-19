// Swing form model: shared by the visual designer, the in-app preview and the
// generated Java source, so all three stay in sync from one <Name>.form.json.

export const isFormFile = p => /\.form\.json$/i.test(p || '');

export const PALETTE = [
  'JLabel', 'JButton', 'JTextField', 'JPasswordField', 'JTextArea',
  'JCheckBox', 'JRadioButton', 'JComboBox', 'JList', 'JSlider',
  'JProgressBar', 'JPanel'
];

export const SWING_TYPES = {
  JLabel: { short: 'Label', w: 120, h: 24, text: 'Label', hasText: true },
  JButton: { short: 'Button', w: 100, h: 32, text: 'Button', hasText: true, events: true, eventLabel: 'On click' },
  JTextField: { short: 'Text field', w: 140, h: 30, text: '', hasText: true, editable: true, events: true, eventLabel: 'On Enter' },
  JPasswordField: { short: 'Password', w: 140, h: 30, text: '', hasText: true, editable: true, events: true, eventLabel: 'On Enter' },
  JTextArea: { short: 'Text area', w: 180, h: 90, text: '', hasText: true, editable: true },
  JCheckBox: { short: 'Check box', w: 120, h: 26, text: 'Check Box', hasText: true, events: true, eventLabel: 'On click' },
  JRadioButton: { short: 'Radio', w: 120, h: 26, text: 'Radio Button', hasText: true, events: true, eventLabel: 'On click' },
  JComboBox: { short: 'Combo box', w: 140, h: 30, events: true, eventLabel: 'On change' },
  JList: { short: 'List', w: 150, h: 110, events: true, eventLabel: 'On selection change' },
  JSlider: { short: 'Slider', w: 180, h: 32, events: true, eventLabel: 'On change' },
  JProgressBar: { short: 'Progress', w: 180, h: 22 },
  JPanel: { short: 'Panel', w: 160, h: 110 }
};

export const ACTION_TYPES = [
  { id: 'message', label: 'Show message' },
  { id: 'setText', label: 'Set text' },
  { id: 'append', label: 'Append to text area' },
  { id: 'visible', label: 'Show / hide' },
  { id: 'enabled', label: 'Enable / disable' },
  { id: 'exit', label: 'Exit app' }
];
const ACTION_IDS = new Set(ACTION_TYPES.map(a => a.id));

const KEYWORDS = new Set(('abstract assert boolean break byte case catch char class const continue default do double ' +
  'else enum extends final finally float for goto if implements import instanceof int interface long native new ' +
  'package private protected public return short static strictfp super switch synchronized this throw throws ' +
  'transient try void volatile while true false null var record sealed permits yield').split(' '));

export const isJavaKeyword = s => KEYWORDS.has(String(s || ''));

export function isValidJavaIdent(s) {
  return /^[A-Za-z_$][A-Za-z0-9_$]*$/.test(String(s || '')) && !isJavaKeyword(s);
}

export function isValidPackageName(s) {
  const p = String(s || '');
  return p !== '' && p.split('.').every(seg => isValidJavaIdent(seg));
}

export function sanitizeClassName(raw) {
  let s = String(raw || '').replace(/\.java$/i, '').replace(/[^A-Za-z0-9_$]/g, '_');
  if (!s) s = 'Main';
  if (/^[0-9]/.test(s)) s = '_' + s;
  if (isJavaKeyword(s)) s += '_Form';
  return s;
}

export function classNameFromFormPath(path) {
  const b = String(path || '').split('/').pop().replace(/\.form\.json$/i, '');
  return sanitizeClassName(b);
}

export function javaPathFor(formPath, model) {
  const p = String(formPath || '');
  const dir = p.includes('/') ? p.slice(0, p.lastIndexOf('/')) : '';
  const cls = sanitizeClassName(model && model.className);
  return dir ? dir + '/' + cls + '.java' : cls + '.java';
}

const num = (v, def) => {
  const n = Number(v);
  return Number.isFinite(n) ? n : def;
};
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const round = (v, a, b) => clamp(Math.round(num(v, a)), a, b);
const str = v => (v == null ? '' : String(v));
const hex6 = /^#[0-9a-fA-F]{6}$/;

export function newForm(className, title) {
  const cls = sanitizeClassName(className || 'Main');
  return {
    version: 1,
    className: cls,
    title: title || cls,
    width: 480,
    height: 320,
    background: '#EEEEEE',
    components: []
  };
}

function nextId(comps) {
  let max = 0;
  for (const c of comps) {
    const m = /^c(\d+)$/.exec(c.id || '');
    if (m) max = Math.max(max, Number(m[1]));
  }
  return 'c' + (max + 1);
}

export function uniqueName(type, comps) {
  const used = new Set(comps.map(c => c.name));
  const base = 'j' + String(type).slice(1);
  for (let i = 1; ; i++) {
    const n = base + i;
    if (!used.has(n)) return n;
  }
}

export function newComponent(type, comps, x, y) {
  const meta = SWING_TYPES[type];
  if (!meta) throw new Error('Unknown component ' + type);
  const c = {
    id: nextId(comps),
    type,
    name: uniqueName(type, comps),
    x: Math.round(num(x, 0)),
    y: Math.round(num(y, 0)),
    w: meta.w,
    h: meta.h
  };
  if (meta.hasText) c.text = meta.text || '';
  c.fontSize = 13;
  c.bold = false;
  c.foreground = '';
  c.background = '';
  c.enabled = true;
  c.visible = true;
  c.tooltip = '';
  if (type === 'JCheckBox' || type === 'JRadioButton') c.selected = false;
  if (meta.editable) c.editable = true;
  if (type === 'JTextArea') c.lineWrap = false;
  if (type === 'JComboBox') c.items = ['Option 1', 'Option 2', 'Option 3'];
  if (type === 'JList') c.items = ['Item 1', 'Item 2', 'Item 3'];
  if (type === 'JSlider' || type === 'JProgressBar') { c.min = 0; c.max = 100; c.value = 50; }
  if (meta.events) c.actions = [];
  return c;
}

export function actionTargets(form, actionType, sourceId) {
  const comps = (form && form.components) || [];
  if (actionType === 'setText') return comps.filter(c => SWING_TYPES[c.type] && SWING_TYPES[c.type].hasText);
  if (actionType === 'append') return comps.filter(c => c.type === 'JTextArea');
  if (actionType === 'visible' || actionType === 'enabled') return comps.slice();
  return [];
}

export function validTargetFor(form, actionType, targetId) {
  const t = ((form && form.components) || []).find(c => c.id === targetId);
  if (!t || !SWING_TYPES[t.type]) return null;
  if (actionType === 'setText') return SWING_TYPES[t.type].hasText ? t : null;
  if (actionType === 'append') return t.type === 'JTextArea' ? t : null;
  if (actionType === 'visible' || actionType === 'enabled') return t;
  return null;
}

export function defaultAction(type, form, source) {
  const t = actionTargets(form, type, source && source.id)[0];
  if (type === 'message') return { type, message: 'Message' };
  if (type === 'setText') return { type, target: t ? t.id : '', text: 'Text' };
  if (type === 'append') return { type, target: t ? t.id : '', text: 'Line' };
  if (type === 'visible' || type === 'enabled') return { type, target: t ? t.id : '', value: true };
  return { type: 'exit' };
}

function normalizeAction(a) {
  if (!a || typeof a !== 'object' || !ACTION_IDS.has(a.type)) return null;
  if (a.type === 'message') return { type: 'message', message: str(a.message) };
  if (a.type === 'setText') return { type: 'setText', target: str(a.target), text: str(a.text) };
  if (a.type === 'append') return { type: 'append', target: str(a.target), text: str(a.text) };
  if (a.type === 'visible') return { type: 'visible', target: str(a.target), value: a.value !== false };
  if (a.type === 'enabled') return { type: 'enabled', target: str(a.target), value: a.value !== false };
  return { type: 'exit' };
}

export function normalizeForm(raw, fallbackClass) {
  const cls = sanitizeClassName((raw && raw.className) || fallbackClass || 'Main');
  const form = newForm(cls, raw && raw.title != null ? str(raw.title) : undefined);
  if (!raw || typeof raw !== 'object') return form;
  form.title = raw.title != null ? str(raw.title) : cls;
  form.width = raw.width == null ? 480 : round(raw.width, 200, 1600);
  form.height = raw.height == null ? 320 : round(raw.height, 160, 1200);
  form.background = hex6.test(raw.background || '') ? raw.background.toUpperCase() : '#EEEEEE';
  if (raw.packageName && isValidPackageName(raw.packageName)) form.packageName = str(raw.packageName);
  const list = Array.isArray(raw.components) ? raw.components : [];
  const comps = [];
  for (const r of list) {
    if (!r || typeof r !== 'object' || !SWING_TYPES[r.type]) continue;
    const type = r.type, meta = SWING_TYPES[type];
    let id = str(r.id);
    if (!/^[A-Za-z0-9_-]{1,40}$/.test(id) || comps.some(c => c.id === id)) id = nextId(comps);
    let name = str(r.name);
    if (!isValidJavaIdent(name) || comps.some(c => c.name === name)) name = uniqueName(type, comps);
    const maxW = form.width, maxH = form.height;
    const w = round(r.w, 12, maxW);
    const h = round(r.h, 10, maxH);
    const c = {
      id, type, name,
      x: clamp(round(r.x, 0, maxW), 0, Math.max(0, form.width - w)),
      y: clamp(round(r.y, 0, maxH), 0, Math.max(0, form.height - h)),
      w, h
    };
    if (meta.hasText) c.text = str(r.text);
    c.fontSize = r.fontSize == null ? 13 : round(r.fontSize, 8, 72);
    c.bold = !!r.bold;
    c.foreground = hex6.test(r.foreground || '') ? r.foreground.toUpperCase() : '';
    c.background = hex6.test(r.background || '') ? r.background.toUpperCase() : '';
    c.enabled = r.enabled !== false;
    c.visible = r.visible !== false;
    c.tooltip = str(r.tooltip);
    if (type === 'JCheckBox' || type === 'JRadioButton') c.selected = !!r.selected;
    if (meta.editable) c.editable = r.editable !== false;
    if (type === 'JTextArea') c.lineWrap = !!r.lineWrap;
    if (type === 'JComboBox' || type === 'JList') {
      const items = Array.isArray(r.items) ? r.items.map(str) : [];
      c.items = items.length ? items : (type === 'JComboBox' ? ['Option 1', 'Option 2', 'Option 3'] : ['Item 1', 'Item 2', 'Item 3']);
    }
    if (type === 'JSlider' || type === 'JProgressBar') {
      let min = Math.round(num(r.min, 0)), max = Math.round(num(r.max, 100));
      if (max <= min) max = min + 1;
      if (type === 'JSlider') { min = clamp(min, -100000, 100000); max = clamp(max, min + 1, 100000); }
      c.min = min; c.max = max;
      c.value = clamp(clamp(Math.round(num(r.value, min)), min, max), min, max);
    }
    if (meta.events) {
      const acts = Array.isArray(r.actions) ? r.actions.map(normalizeAction).filter(Boolean) : [];
      c.actions = acts;
    }
    comps.push(c);
  }
  form.components = comps;
  return form;
}

export function parseForm(text, fallbackClass) {
  const src = String(text == null ? '' : text);
  if (!src.trim()) return { ok: true, form: newForm(fallbackClass || 'Main') };
  let raw;
  try { raw = JSON.parse(src); }
  catch (e) { return { ok: false, error: (e && e.message) || 'Invalid JSON' }; }
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { ok: false, error: 'A form file must contain a JSON object.' };
  }
  try { return { ok: true, form: normalizeForm(raw, fallbackClass) }; }
  catch (e) { return { ok: false, error: 'Invalid form data.' }; }
}

export function serializeForm(form) {
  return JSON.stringify(normalizeForm(form, form && form.className), null, 2) + '\n';
}

export function starterSwingForm() {
  const f = newForm('Main', 'My Swing App');
  const label = newComponent('JLabel', f.components, 24, 24);
  label.name = 'nameLabel'; label.text = 'Enter your name:'; label.w = 220; f.components.push(label);
  const field = newComponent('JTextField', f.components, 24, 56);
  field.name = 'nameField'; field.w = 260; f.components.push(field);
  const btn = newComponent('JButton', f.components, 296, 56);
  btn.name = 'helloButton'; btn.text = 'Say Hello'; btn.w = 120; f.components.push(btn);
  const status = newComponent('JLabel', f.components, 24, 112);
  status.name = 'statusLabel'; status.text = 'Ready'; status.w = 300; f.components.push(status);
  f.height = 240;
  btn.actions = [
    { type: 'setText', target: status.id, text: 'Hello from Pocket Code!' },
    { type: 'message', message: 'Hello from Pocket Code!' }
  ];
  return f;
}

// ---- Java source generator (standard Swing, no dependencies) ----

function jstr(s) {
  return '"' + str(s)
    .replace(/\\/g, '\\\\')
    .replace(/"/g, '\\"')
    .replace(/\n/g, '\\n')
    .replace(/\r/g, '\\r')
    .replace(/\t/g, '\\t') + '"';
}

function colorExpr(hex) {
  const m = /^#([0-9a-fA-F]{6})$/.exec(hex || '');
  if (!m) return 'new Color(238, 238, 238)';
  const n = parseInt(m[1], 16);
  return 'new Color(' + ((n >> 16) & 255) + ', ' + ((n >> 8) & 255) + ', ' + (n & 255) + ')';
}

function ctorJava(comp) {
  const t = comp.type, items = (comp.items || []).map(jstr).join(', ');
  switch (t) {
    case 'JLabel': return 'JLabel(' + jstr(comp.text) + ')';
    case 'JButton': return 'JButton(' + jstr(comp.text) + ')';
    case 'JCheckBox': return 'JCheckBox(' + jstr(comp.text) + ')';
    case 'JRadioButton': return 'JRadioButton(' + jstr(comp.text) + ')';
    case 'JTextField': return comp.text ? 'JTextField(' + jstr(comp.text) + ')' : 'JTextField()';
    case 'JPasswordField': return comp.text ? 'JPasswordField(' + jstr(comp.text) + ')' : 'JPasswordField()';
    case 'JTextArea': return comp.text ? 'JTextArea(' + jstr(comp.text) + ')' : 'JTextArea()';
    case 'JComboBox': return 'JComboBox<>(new String[] {' + items + '})';
    case 'JList': return 'JList<>(new String[] {' + items + '})';
    case 'JSlider': return 'JSlider(' + comp.min + ', ' + comp.max + ', ' + comp.value + ')';
    case 'JProgressBar': return 'JProgressBar(' + comp.min + ', ' + comp.max + ')';
    case 'JPanel': return 'JPanel()';
  }
  return 'JPanel()';
}

function actionJava(a, form, ind) {
  if (!a || !ACTION_IDS.has(a.type)) return null;
  if (a.type === 'message') return ind + 'JOptionPane.showMessageDialog(frame, ' + jstr(a.message) + ');';
  if (a.type === 'exit') return ind + 'System.exit(0);';
  const target = validTargetFor(form, a.type, a.target);
  if (!target) return null;
  if (a.type === 'setText') return ind + target.name + '.setText(' + jstr(a.text) + ');';
  if (a.type === 'append') return ind + target.name + '.append(' + jstr(str(a.text) + '\n') + ');';
  if (a.type === 'visible') return ind + target.name + '.setVisible(' + (a.value !== false ? 'true' : 'false') + ');';
  if (a.type === 'enabled') return ind + target.name + '.setEnabled(' + (a.value !== false ? 'true' : 'false') + ');';
  return null;
}

function componentJava(comp, form) {
  const I = '        ', meta = SWING_TYPES[comp.type], out = [];
  out.push(I + comp.name + ' = new ' + ctorJava(comp) + ';');
  if (comp.type === 'JTextArea' && comp.lineWrap) {
    out.push(I + comp.name + '.setLineWrap(true);');
    out.push(I + comp.name + '.setWrapStyleWord(true);');
  }
  if ((comp.type === 'JCheckBox' || comp.type === 'JRadioButton') && comp.selected) {
    out.push(I + comp.name + '.setSelected(true);');
  }
  if (comp.type === 'JProgressBar') out.push(I + comp.name + '.setValue(' + comp.value + ');');
  if (meta.editable && comp.editable === false) out.push(I + comp.name + '.setEditable(false);');
  out.push(I + comp.name + '.setBounds(' + comp.x + ', ' + comp.y + ', ' + comp.w + ', ' + comp.h + ');');
  out.push(I + comp.name + '.setFont(new Font("Dialog", Font.' + (comp.bold ? 'BOLD' : 'PLAIN') + ', ' + comp.fontSize + '));');
  if (comp.foreground) out.push(I + comp.name + '.setForeground(' + colorExpr(comp.foreground) + ');');
  if (comp.background) {
    if (comp.type === 'JLabel') out.push(I + comp.name + '.setOpaque(true);');
    out.push(I + comp.name + '.setBackground(' + colorExpr(comp.background) + ');');
  }
  if (!comp.enabled) out.push(I + comp.name + '.setEnabled(false);');
  if (!comp.visible) out.push(I + comp.name + '.setVisible(false);');
  if (comp.tooltip) out.push(I + comp.name + '.setToolTipText(' + jstr(comp.tooltip) + ');');
  out.push(I + 'contentPane.add(' + comp.name + ');');
  const events = meta.events && Array.isArray(comp.actions) ? comp.actions : [];
  if (events.length) {
    if (comp.type === 'JList') {
      const body = events.map(a => actionJava(a, form, I + '        ')).filter(Boolean);
      if (body.length) {
        out.push(I + comp.name + '.addListSelectionListener(e -> {');
        out.push(I + '    if (!e.getValueIsAdjusting()) {');
        out.push(...body);
        out.push(I + '    }');
        out.push(I + '});');
      }
    } else {
      const body = events.map(a => actionJava(a, form, I + '    ')).filter(Boolean);
      if (body.length) {
        const method = comp.type === 'JSlider' ? 'addChangeListener' : 'addActionListener';
        out.push(I + comp.name + '.' + method + '(e -> {');
        out.push(...body);
        out.push(I + '});');
      }
    }
  }
  return out;
}

export function generateJava(form) {
  const f = normalizeForm(form, form && form.className);
  const comps = f.components;
  const usesOptionPane = comps.some(c => (c.actions || []).some(a => a.type === 'message'));
  const swingImports = new Set(['javax.swing.JFrame', 'javax.swing.JPanel']);
  for (const c of comps) swingImports.add('javax.swing.' + c.type);
  if (usesOptionPane) swingImports.add('javax.swing.JOptionPane');
  const imports = ['java.awt.Color', 'java.awt.EventQueue', 'java.awt.Font', ...[...swingImports].sort()];
  const L = [];
  if (f.packageName) L.push('package ' + f.packageName + ';', '');
  for (const im of imports) L.push('import ' + im + ';');
  L.push('', 'public class ' + f.className + ' {');
  L.push('    private JFrame frame;', '    private JPanel contentPane;');
  for (const c of comps) L.push('    private ' + c.type + ' ' + c.name + ';');
  L.push('', '    public static void main(String[] args) {');
  L.push('        EventQueue.invokeLater(() -> {', '            try {');
  L.push('                ' + f.className + ' window = new ' + f.className + '();');
  L.push('                window.frame.setVisible(true);', '            } catch (Exception e) {',
    '                e.printStackTrace();', '            }', '        });', '    }');
  L.push('', '    public ' + f.className + '() {', '        initialize();', '    }', '');
  L.push('    private void initialize() {');
  L.push('        frame = new JFrame();');
  L.push('        frame.setTitle(' + jstr(f.title) + ');');
  L.push('        frame.setDefaultCloseOperation(JFrame.EXIT_ON_CLOSE);');
  L.push('        // The content pane is ' + f.width + ' x ' + f.height + '; the window bounds add title bar and borders.');
  L.push('        frame.setBounds(100, 100, ' + (f.width + 16) + ', ' + (f.height + 39) + ');');
  L.push('        frame.setLocationRelativeTo(null);', '');
  L.push('        contentPane = new JPanel();', '        contentPane.setLayout(null);');
  L.push('        contentPane.setBackground(' + colorExpr(f.background) + ');');
  L.push('        frame.setContentPane(contentPane);', '');
  for (const c of comps) {
    L.push(...componentJava(c, f));
    L.push('');
  }
  if (L[L.length - 1] === '') L.pop();
  L.push('    }', '}', '');
  return L.join('\n');
}

