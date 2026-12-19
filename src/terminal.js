import jsSrc from './js-worker.wsrc';
import commonSrc from './common.wsrc';
import pySrc from './py-worker.wsrc';
import pyRunner from './py-runner.py';
import sqlSrc from './sql-worker.wsrc';
import luaSrc from './lua-worker.wsrc';

const MAX_CHARS = 2000000;

// Where each runtime's files live inside www/ (copied there by scripts/copy-runtimes.mjs).
const RUNTIME_DIR = { py: 'pyodide/', sql: 'sqljs/', lua: 'lua/' };
const SOURCES = {
  js: jsSrc,
  py: commonSrc + '\n' + pySrc.replace('__PY_RUNNER__', () => JSON.stringify(pyRunner)),
  sql: commonSrc + '\n' + sqlSrc,
  lua: commonSrc + '\n' + luaSrc
};

/* Terminal panel: live output + an input line the running program can read from.
   Languages: js (fresh worker per run) and py / sql / lua (worker kept alive between runs so the
   runtime only loads once; Stop discards it). */
export function createTerminal({ out, row, input, send, stopBtn, clearBtn, onChange }) {
  const pool = {};      // lang -> { w, url, ready } for persistent runtimes
  let cur = null;       // { lang, w, url, persistent }
  let total = 0;
  let queue = [];
  let raf = 0;
  let running = false;
  let history = [];     // command history
  let histIdx = -1;     // current history position

  const notify = () => { if (onChange) onChange(running); };

  function flush() {
    raf = 0;
    if (!queue.length) return;
    const frag = document.createDocumentFragment();
    let span = null, kind = null;
    for (const [k, t] of queue) {
      if (!span || k !== kind) {
        span = document.createElement('span');
        span.className = 't-' + k;
        frag.appendChild(span);
        kind = k;
      }
      span.textContent += t;
    }
    queue = [];
    const stick = out.scrollHeight - out.scrollTop - out.clientHeight < 40;
    out.appendChild(frag);
    if (stick) out.scrollTop = out.scrollHeight;
  }

  function write(kind, text) {
    if (!text) return;
    total += text.length;
    queue.push([kind, text]);
    if (!raf) raf = requestAnimationFrame(flush);
  }

  // Strip ANSI escape codes for clean terminal output
  function stripAnsi(text) {
    return text.replace(/\u001b\[[0-9;]*[a-zA-Z]/g, '')
               .replace(/\u001b\].*?\u0007/g, '')
               .replace(/\u001b\[[0-9;]*[mKHJ]/g, '');
  }

  // Terminal settings
  let tFontSize = 14;
  let tFontFamily = 'monospace';
  let tWrap = false;
  let tLineHeight = 1.4;

  function applyFontSize() {
    out.style.fontSize = tFontSize + 'px';
  }
  function applyFontFamily() {
    out.style.fontFamily = tFontFamily;
  }
  function applyWrap() {
    out.style.whiteSpace = tWrap ? 'pre-wrap' : 'pre';
  }
  function applyLineHeight() {
    out.style.lineHeight = tLineHeight;
  }

  function destroy(e) {
    try { e.w.terminate(); } catch (_) {}
    if (e.url) URL.revokeObjectURL(e.url);
    if (e.lang && pool[e.lang] === e) delete pool[e.lang];
  }

  // Ends the current run: hides the input row and drops the worker unless it is a reusable runtime.
  function endRun(discardRuntime) {
    const c = cur;
    cur = null;
    running = false;
    row.hidden = true;
    if (stopBtn) stopBtn.hidden = true;
    if (c && (!c.persistent || discardRuntime)) destroy(c);
    notify();
  }

  function finish(msg, discardRuntime) {
    flush();
    endRun(discardRuntime);
    write('dim', '\n' + msg + '\n');
    flush();
  }

  function stop() {
    if (!running) return;
    finish('Process stopped', true);
  }

  function submit() {
    if (!running || !cur) return;
    const v = input.value;
    if (!v.trim()) return;
    input.value = '';
    write('in', '\u00bb ' + v + '\n');
    // Add to history (avoid duplicates)
    if (history.length === 0 || history[history.length - 1] !== v) {
      history.push(v);
    }
    histIdx = history.length;
    cur.w.postMessage({ type: 'line', s: v });
    input.focus();
  }

  input.addEventListener('keydown', e => {
    if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); submit(); }
    // History navigation with Up/Down arrows
    else if (e.key === 'ArrowUp' && running) {
      e.preventDefault();
      if (histIdx > 0) {
        histIdx--;
        input.value = history[histIdx];
      }
    }
    else if (e.key === 'ArrowDown' && running) {
      e.preventDefault();
      if (histIdx < history.length - 1) {
        histIdx++;
        input.value = history[histIdx];
      } else {
        histIdx = history.length;
        input.value = '';
      }
    }
    else if (e.key === 'Escape') {
      input.value = '';
    }
  });
  if (send) send.addEventListener('click', submit);
  if (stopBtn) stopBtn.addEventListener('click', stop);
  if (clearBtn) clearBtn.addEventListener('click', clearOutput);

  function clearOutput() {
    if (raf) { cancelAnimationFrame(raf); raf = 0; }
    queue = [];
    total = 0;
    out.textContent = '';
    input.value = '';
  }

  function spawn(lang) {
    const url = URL.createObjectURL(new Blob([SOURCES[lang]], { type: 'text/javascript' }));
    const w = new Worker(url);
    return { lang, w, url, ready: lang === 'js', persistent: lang !== 'js' };
  }

  function attach(entry) {
    const w = entry.w;
    w.onmessage = ev => {
      if (!cur || cur.w !== w) return;
      const { t, s } = ev.data;
      if (t === 'ready') entry.ready = true;
      else if (t === 'out') write('out', stripAnsi(s));
      else if (t === 'err') write('err', stripAnsi(s));
      else if (t === 'in') { write('out', s); input.focus(); }
      else if (t === 'clear') { queue = []; if (raf) { cancelAnimationFrame(raf); raf = 0; } out.textContent = ''; }
      else if (t === 'done') finish('Process finished with exit code ' + (s | 0), !entry.ready);
      if (total > MAX_CHARS && running) finish('Output limit reached, process stopped', true);
    };
    w.onerror = ev => {
      if (!cur || cur.w !== w) return;
      ev.preventDefault();
      write('err', 'Runner error: ' + (ev.message || 'unknown') + '\n');
      finish('Process finished with exit code 1', true);
    };
  }

  function run(lang, code) {
    if (!SOURCES[lang]) return false;
    if (running) endRun(true);
    clearOutput();
    let entry = pool[lang];
    try {
      if (!entry) {
        entry = spawn(lang);
        if (entry.persistent) pool[lang] = entry;
        attach(entry);
        if (entry.persistent) {
          const base = new URL(RUNTIME_DIR[lang], document.baseURI).href;
          entry.w.postMessage({ type: 'init', base });
        }
      }
    } catch (e) {
      write('err', 'Could not start the runner: ' + (e && e.message ? e.message : e) + '\n');
      flush();
      return false;
    }
    cur = entry;
    running = true;
    row.hidden = false;
    if (stopBtn) stopBtn.hidden = false;
    notify();
    entry.w.postMessage({ type: 'run', code });
    return true;
  }

  function showError(text) {
    if (running) endRun(true);
    clearOutput();
    write('err', text + '\n');
    flush();
  }

  return {
    run,
    runJS: code => run('js', code),
    showError,
    stop,
    clearOutput,
    setFontSize: s => { tFontSize = Math.max(8, Math.min(48, s)); applyFontSize(); },
    setFontFamily: f => { tFontFamily = f; applyFontFamily(); },
    setWrap: w => { tWrap = !!w; applyWrap(); },
    setLineHeight: h => { tLineHeight = parseFloat(h) || 1.4; applyLineHeight(); },
    copyOutput: () => {
      const text = out.textContent || out.innerText || '';
      navigator.clipboard.writeText(text).catch(() => {
        // Fallback for older browsers
        const ta = document.createElement('textarea');
        ta.value = text;
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
      });
      return text;
    },
    isRunning: () => running,
    languages: () => Object.keys(SOURCES)
  };
}
