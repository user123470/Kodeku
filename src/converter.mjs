// Swing (.java) -> Pocket Code (.form.json) converter.
// Phase 1: parse simple Swing desktop UI structure into a form model.
// Returns { ok: true, form, report } or { ok: false, error }.
import { newForm, newComponent } from './swing.js';

// ---- component detection ----
const SWING_COMPONENT_TYPES = [
  'JButton', 'JLabel', 'JTextField', 'JTextArea',
  'JCheckBox', 'JRadioButton', 'JComboBox', 'JList',
  'JSlider', 'JProgressBar', 'JPanel'
];

export function findComponents(text) {
  const found = [];
  const typePattern = SWING_COMPONENT_TYPES.join('|');
  // Matches: varName = new Type("constructor text") OR new Type("text") OR new Type()
  const re = new RegExp(
    '(?:(?:\\w+\\s+)?(\\w+)\\s*=\\s*)?' +
    'new\\s+(' + typePattern + ')' +
    '\\s*\\(\\s*(?:"((?:[^"\\\\]|\\\\.)*)"\\s*)?\\)',
    'g'
  );
  let m;
  while ((m = re.exec(text)) !== null) {
    found.push({
      type: m[2],
      varName: m[1] || null,
      constructorText: m[3] !== undefined ? m[3].replace(/\\"/g, '"').replace(/\\\\/g, '\\') : null
    });
  }
  return found;
}

export function findFrameVar(text) {
  const re = new RegExp(
    '(?:(?:\\w+\\s+)?(\\w+)\\s*=\\s*)?' +
    'new\\s+JFrame\\s*\\('
  );
  const m = re.exec(text);
  return m ? m[1] || null : null;
}

// ---- bounds ----
export function extractBounds(text) {
  const bounds = {};
  const re = /(\w+)\.setBounds\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*\)/g;
  let m;
  while ((m = re.exec(text)) !== null) {
    bounds[m[1]] = { x: Number(m[2]), y: Number(m[3]), w: Number(m[4]), h: Number(m[5]) };
  }
  return bounds;
}

export function extractFrameBounds(text, frameVar) {
  if (!frameVar) return null;
  const re = new RegExp(frameVar + '\\.setSize\\(\\s*(\\d+)\\s*,\\s*(\\d+)\\s*\\)');
  const m = re.exec(text);
  if (!m) return null;
  return { width: Number(m[1]), height: Number(m[2]) };
}

export function extractFrameTitle(text, frameVar) {
  if (!frameVar) return null;
  const re = new RegExp(frameVar + '\\.setTitle\\(\\s*"((?:[^"\\\\]|\\\\.)*)"\\s*\\)');
  const m = re.exec(text);
  if (!m) return null;
  return m[1].replace(/\\"/g, '"').replace(/\\\\/g, '\\');
}

// ---- text ----
export function extractText(text) {
  const texts = {};
  const re = /(\w+)\.setText\(\s*"((?:[^"\\]|\\.)*)"\s*\)/g;
  let m;
  while ((m = re.exec(text)) !== null) {
    texts[m[1]] = m[2].replace(/\\"/g, '"').replace(/\\\\/g, '\\');
  }
  return texts;
}

// ---- action listeners ----
function findMatchingClose(text, openIndex) {
  let depth = 0;
  for (let i = openIndex; i < text.length; i++) {
    if (text[i] === '{') depth++;
    else if (text[i] === '}') { depth--; if (depth === 0) return i; }
  }
  return -1;
}

export function extractActionListeners(text) {
  const actions = {};
  const re = /(\w+)\.addActionListener\s*\(\s*e\s*->\s*\{/g;
  let m;
  while ((m = re.exec(text)) !== null) {
    const varName = m[1];
    const bodyStart = m.index + m[0].length - 1;
    const closeIndex = findMatchingClose(text, bodyStart);
    if (closeIndex === -1) continue;
    const body = text.slice(bodyStart + 1, closeIndex);
    const statements = body.split(';').map(s => s.trim()).filter(s => s.length > 0);
    actions[varName] = statements;
  }
  return actions;
}

// ---- normalize actions ----
export function normalizeActions(statements) {
  const out = [];
  for (const stmt of statements) {
    // setText
    const mSet = stmt.match(/(\w+)\.setText\(\s*"((?:[^"\\]|\\.)*)"\s*\)/);
    if (mSet) {
      out.push({ type: 'setText', targetVar: mSet[1], text: mSet[2].replace(/\\"/g, '"') });
      continue;
    }
    // append
    const mApp = stmt.match(/(\w+)\.append\(\s*"((?:[^"\\]|\\.)*)"\s*\)/);
    if (mApp) {
      out.push({ type: 'append', targetVar: mApp[1], text: mApp[2].replace(/\\"/g, '"') });
      continue;
    }
    // JOptionPane message
    const mMsg = stmt.match(/JOptionPane\.showMessageDialog\s*\(\s*\w+\s*,\s*"((?:[^"\\]|\\.)*)"\s*\)/);
    if (mMsg) {
      out.push({ type: 'message', message: mMsg[1].replace(/\\"/g, '"') });
      continue;
    }
    // setVisible
    const mVis = stmt.match(/(\w+)\.setVisible\(\s*(true|false)\s*\)/);
    if (mVis) {
      out.push({ type: 'visible', targetVar: mVis[1], value: mVis[2] === 'true' });
      continue;
    }
    // setEnabled
    const mEn = stmt.match(/(\w+)\.setEnabled\(\s*(true|false)\s*\)/);
    if (mEn) {
      out.push({ type: 'enabled', targetVar: mEn[1], value: mEn[2] === 'true' });
      continue;
    }
    // setSelected (checkbox / radio)
    const mSel = stmt.match(/(\w+)\.setSelected\(\s*(true|false)\s*\)/);
    if (mSel) {
      out.push({ type: 'selected', targetVar: mSel[1], value: mSel[2] === 'true' });
      continue;
    }
    // setSelectedIndex (combo box / list)
    const mIdx = stmt.match(/(\w+)\.setSelectedIndex\(\s*(\d+)\s*\)/);
    if (mIdx) {
      out.push({ type: 'selectedIndex', targetVar: mIdx[1], value: Number(mIdx[2]) });
      continue;
    }
    // System.exit
    if (/System\.exit\(\s*\d+\s*\)/.test(stmt)) {
      out.push({ type: 'exit' });
      continue;
    }
    // Unknown statement - skipped
  }
  return out;
}

// ---- main converter ----
export function convertJavaToForm(javaText, fallbackClass) {
  const text = String(javaText || '');
  const form = newForm(fallbackClass || 'Main');

  const comps = findComponents(text);
  const bounds = extractBounds(text);
  const texts = extractText(text);
  const rawActions = extractActionListeners(text);
  const frameVar = findFrameVar(text);
  const frameBounds = extractFrameBounds(text, frameVar);
  const frameTitle = extractFrameTitle(text, frameVar);

  // Apply JFrame properties to form
  if (frameTitle) form.title = frameTitle;
  if (frameBounds) {
    form.width = frameBounds.width;
    form.height = frameBounds.height;
  }

  // Meta info per Swing type
  const META = {
    JButton: { hasText: true, events: true },
    JLabel: { hasText: true },
    JTextField: { hasText: true, editable: true },
    JTextArea: { hasText: true, editable: true },
    JCheckBox: { hasText: true },
    JRadioButton: { hasText: true },
    JComboBox: { events: true },
    JList: { events: true },
    JSlider: { events: true },
    JProgressBar: {},
    JPanel: {}
  };

  // Build constructor text map from component declarations
  const constructorTexts = {};
  for (const c of comps) {
    if (c.varName && c.constructorText) constructorTexts[c.varName] = c.constructorText;
  }

  // Pass 1: create all components and build varName -> id map
  const varToId = {};
  const javaVarOfId = {};
  const components = [];
  for (const c of comps) {
    const comp = newComponent(c.type, components, 0, 0);
    if (c.varName) {
      varToId[c.varName] = comp.id;
      javaVarOfId[comp.id] = c.varName;
    }
    components.push(comp);
  }

  // Pass 2: apply bounds, text, and actions
  let actionsImported = 0;
  let actionsSkipped = 0;

  for (const comp of components) {
    const vname = javaVarOfId[comp.id] || comp.name;
    const meta = META[comp.type] || {};

    // Apply bounds
    if (bounds[vname]) {
      comp.x = Math.max(0, bounds[vname].x);
      comp.y = Math.max(0, bounds[vname].y);
      comp.w = bounds[vname].w;
      comp.h = bounds[vname].h;
    }

    // Apply text: constructor text first, then setText overrides
    if (meta.hasText) {
      if (constructorTexts[vname] !== undefined) {
        comp.text = constructorTexts[vname];
      }
      if (texts[vname] !== undefined) {
        comp.text = texts[vname];
      }
    }

    // Apply actions
    if (meta.events && rawActions[vname]) {
      const normalized = normalizeActions(rawActions[vname]);
      comp.actions = normalized.map(a => {
        let resolved = { ...a };
        if (a.targetVar) {
          // If target is the component itself, use its own id
          if (a.targetVar === vname) {
            resolved.target = comp.id;
          } else if (varToId[a.targetVar]) {
            resolved.target = varToId[a.targetVar];
          } else {
            actionsSkipped++;
            return null; // target not found
          }
        }
        actionsImported++;
        return resolved;
      }).filter(Boolean);
    }
  }

  form.components = components;

  const report = {
    componentsFound: comps.length,
    componentsImported: components.length,
    actionsImported,
    actionsSkipped,
    frameTitle: frameTitle !== null,
    frameSize: frameBounds !== null
  };

  return { ok: true, form, report };
}
