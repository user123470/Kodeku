// Phase 2: Centralized language registry.
// Every language has its own configuration: id, name, extensions, parser,
// diagnostics (linting), formatter, icons, and optional runtime.
// Backward-compatible kind() mapping is preserved for existing callers.

import {linter} from '@codemirror/lint';
import {javascript} from '@codemirror/lang-javascript';
import {python} from '@codemirror/lang-python';
import {html} from '@codemirror/lang-html';
import {css} from '@codemirror/lang-css';
import {json} from '@codemirror/lang-json';
import {markdown} from '@codemirror/lang-markdown';
import {java} from '@codemirror/lang-java';
import {cpp} from '@codemirror/lang-cpp';
import {rust} from '@codemirror/lang-rust';
import {go} from '@codemirror/lang-go';
import {php} from '@codemirror/lang-php';
import {sql} from '@codemirror/lang-sql';
import {yaml} from '@codemirror/lang-yaml';
import {xml} from '@codemirror/lang-xml';
import {StreamLanguage} from '@codemirror/language';
import {kotlin,csharp} from '@codemirror/legacy-modes/mode/clike';
import {HighlightStyle,tags as t} from '@codemirror/language';

import {RAW_LINTERS, lintText, getLinter} from './lint.mjs';

// ---- Language capability flags ----
const CAP_EDIT = 1;       // syntax highlighting + editing
const CAP_ANALYZE = 2;    // diagnostics / linting
const CAP_RUN = 4;        // can be executed / previewed
const CAP_FORMAT = 8;     // can be formatted

// ---- Icon helper ----
const ICON=(color,label,textColor='#fff')=>[color,label,textColor];

// ---- Language registry ----
// Each entry: {id, name, extensions, parser, capabilities, icon, linter, formatter, runtime}
export const LANGUAGES = new Map();
export const EXT_TO_LANG = new Map();   // extension (lowercase, no dot) -> language id
export const LANG_TO_EXT = new Map();   // language id -> primary extension

function register(id, config){
  const lang = {
    id,
    name: config.name || id,
    extensions: config.extensions || [],
    parser: config.parser || null,
    capabilities: config.capabilities || CAP_EDIT,
    icon: config.icon || ICON('#7B7F87','·'),
    linter: config.linter || null,
    formatter: config.formatter || null,
    runtime: config.runtime || null,
    snippetPrefixes: config.snippetPrefixes || [],
    projectFiles: config.projectFiles || [],
  };
  LANGUAGES.set(id, lang);
  LANG_TO_EXT.set(id, config.extensions[0] || id);
  for(const ext of config.extensions){
    EXT_TO_LANG.set(ext.toLowerCase().replace(/^\./,''), id);
  }
  return lang;
}

// ---- Language definitions ----

// JavaScript (distinct from TypeScript)
register('js', {
  name: 'JavaScript',
  extensions: ['js','mjs','cjs'],
  parser: () => javascript({jsx:false,typescript:false}),
  capabilities: CAP_EDIT | CAP_ANALYZE | CAP_RUN | CAP_FORMAT,
  icon: ICON('#F0B400','JS'),
  linter: () => getLinter('js'),
  runtime: 'js',
  snippetPrefixes: ['clg','log','fn','for','if','imp','exp'],
  projectFiles: ['package.json'],
});

// TypeScript (distinct from JavaScript)
register('ts', {
  name: 'TypeScript',
  extensions: ['ts','mts','cts'],
  parser: () => javascript({jsx:false,typescript:true}),
  capabilities: CAP_EDIT | CAP_ANALYZE | CAP_FORMAT,
  icon: ICON('#3178C6','TS'),
  linter: () => getLinter('ts'),
  runtime: null,
  snippetPrefixes: ['clg','log','fn','interface','type'],
  projectFiles: ['tsconfig.json','package.json'],
});

// JSX (distinct from JavaScript)
register('jsx', {
  name: 'JSX',
  extensions: ['jsx'],
  parser: () => javascript({jsx:true,typescript:false}),
  capabilities: CAP_EDIT | CAP_ANALYZE | CAP_RUN | CAP_FORMAT,
  icon: ICON('#F0B400','JSX'),
  linter: () => getLinter('jsx'),
  runtime: 'js',
  snippetPrefixes: ['clg','component','rfc','useState','useEffect'],
  projectFiles: ['package.json'],
});

// TSX (distinct from TypeScript)
register('tsx', {
  name: 'TSX',
  extensions: ['tsx'],
  parser: () => javascript({jsx:true,typescript:true}),
  capabilities: CAP_EDIT | CAP_ANALYZE | CAP_FORMAT,
  icon: ICON('#3178C6','TSX'),
  linter: () => getLinter('tsx'),
  runtime: null,
  snippetPrefixes: ['clg','component','rfc','useState','useEffect','interface'],
  projectFiles: ['tsconfig.json','package.json'],
});

// Python
register('py', {
  name: 'Python',
  extensions: ['py','pyw'],
  parser: () => python(),
  capabilities: CAP_EDIT | CAP_ANALYZE | CAP_FORMAT,
  icon: ICON('#3E7BFA','PY'),
  linter: () => getLinter('py'),
  runtime: null,
  snippetPrefixes: ['def','class','ifmain','pr','inp'],
  projectFiles: ['requirements.txt','pyproject.toml','setup.py'],
});

// HTML
register('html', {
  name: 'HTML',
  extensions: ['html','htm'],
  parser: () => html(),
  capabilities: CAP_EDIT | CAP_ANALYZE | CAP_RUN | CAP_FORMAT,
  icon: ICON('#E8590C','H'),
  linter: () => getLinter('html'),
  runtime: 'html',
  snippetPrefixes: ['div','span','a','img','link','script','style'],
  projectFiles: ['index.html'],
});

// CSS
register('css', {
  name: 'CSS',
  extensions: ['css'],
  parser: () => css(),
  capabilities: CAP_EDIT | CAP_ANALYZE | CAP_FORMAT,
  icon: ICON('#A64CDB','C'),
  linter: () => getLinter('css'),
  runtime: null,
  snippetPrefixes: ['cls','id','flex','grid','media'],
  projectFiles: ['styles.css','style.css'],
});

// JSON
register('json', {
  name: 'JSON',
  extensions: ['json'],
  parser: () => json(),
  capabilities: CAP_EDIT | CAP_ANALYZE | CAP_FORMAT,
  icon: ICON('#7B7F87','{}'),
  linter: () => getLinter('json'),
  runtime: null,
  snippetPrefixes: [],
  projectFiles: ['package.json','tsconfig.json','composer.json','go.mod'],
});

// Markdown
register('md', {
  name: 'Markdown',
  extensions: ['md','markdown'],
  parser: () => markdown(),
  capabilities: CAP_EDIT | CAP_ANALYZE | CAP_FORMAT,
  icon: ICON('#5F6368','M'),
  linter: () => getLinter('md'),
  runtime: null,
  snippetPrefixes: ['h1','h2','code','list','table'],
  projectFiles: ['README.md'],
});

// Java
register('java', {
  name: 'Java',
  extensions: ['java'],
  parser: () => java(),
  capabilities: CAP_EDIT | CAP_ANALYZE | CAP_FORMAT,
  icon: ICON('#E76F00','J'),
  linter: () => getLinter('java'),
  runtime: null,
  snippetPrefixes: ['psvm','sout','class','fori','ifn'],
  projectFiles: ['pom.xml','build.gradle','Main.java'],
});

// Kotlin
register('kt', {
  name: 'Kotlin',
  extensions: ['kt','kts'],
  parser: () => StreamLanguage.define(kotlin),
  capabilities: CAP_EDIT | CAP_ANALYZE | CAP_FORMAT,
  icon: ICON('#7F52FF','K'),
  linter: () => getLinter('kt'),
  runtime: null,
  snippetPrefixes: ['main','fun','class','for','ifn'],
  projectFiles: ['build.gradle.kts','settings.gradle.kts'],
});

// C
register('c', {
  name: 'C',
  extensions: ['c','h'],
  parser: () => cpp(),
  capabilities: CAP_EDIT | CAP_ANALYZE | CAP_FORMAT,
  icon: ICON('#5C8DBC','C'),
  linter: () => getLinter('c'),
  runtime: null,
  snippetPrefixes: ['main','inc','for','if','printf'],
  projectFiles: ['Makefile','CMakeLists.txt'],
});

// C++
register('cpp', {
  name: 'C++',
  extensions: ['cpp','cc','cxx','hpp','hh'],
  parser: () => cpp(),
  capabilities: CAP_EDIT | CAP_ANALYZE | CAP_FORMAT,
  icon: ICON('#5C8DBC','C+'),
  linter: () => getLinter('cpp'),
  runtime: null,
  snippetPrefixes: ['main','inc','cout','class','for'],
  projectFiles: ['Makefile','CMakeLists.txt'],
});

// C#
register('cs', {
  name: 'C#',
  extensions: ['cs'],
  parser: () => StreamLanguage.define(csharp),
  capabilities: CAP_EDIT | CAP_ANALYZE | CAP_FORMAT,
  icon: ICON('#68217A','C#'),
  linter: () => getLinter('cs'),
  runtime: null,
  snippetPrefixes: ['class','for','if','prop','ctor'],
  projectFiles: ['*.csproj'],
});

// Rust
register('rs', {
  name: 'Rust',
  extensions: ['rs'],
  parser: () => rust(),
  capabilities: CAP_EDIT | CAP_ANALYZE | CAP_FORMAT,
  icon: ICON('#B7410E','RS'),
  linter: () => getLinter('rs'),
  runtime: null,
  snippetPrefixes: ['fn','impl','struct','enum','main'],
  projectFiles: ['Cargo.toml'],
});

// Go
register('go', {
  name: 'Go',
  extensions: ['go'],
  parser: () => go(),
  capabilities: CAP_EDIT | CAP_ANALYZE | CAP_FORMAT,
  icon: ICON('#00ADD8','GO'),
  linter: () => getLinter('go'),
  runtime: null,
  snippetPrefixes: ['func','main','for','if','import'],
  projectFiles: ['go.mod'],
});

// PHP
register('php', {
  name: 'PHP',
  extensions: ['php','phtml'],
  parser: () => php(),
  capabilities: CAP_EDIT | CAP_ANALYZE | CAP_FORMAT,
  icon: ICON('#777BB4','PHP'),
  linter: () => getLinter('php'),
  runtime: null,
  snippetPrefixes: ['class','function','for','if','echo'],
  projectFiles: ['composer.json'],
});

// SQL
register('sql', {
  name: 'SQL',
  extensions: ['sql'],
  parser: () => sql(),
  capabilities: CAP_EDIT | CAP_ANALYZE | CAP_FORMAT,
  icon: ICON('#C0392B','SQL'),
  linter: () => getLinter('sql'),
  runtime: null,
  snippetPrefixes: ['select','insert','update','create'],
  projectFiles: ['schema.sql'],
});

// YAML
register('yaml', {
  name: 'YAML',
  extensions: ['yml','yaml'],
  parser: () => yaml(),
  capabilities: CAP_EDIT | CAP_ANALYZE | CAP_FORMAT,
  icon: ICON('#CB171E','Y'),
  linter: () => getLinter('yaml'),
  runtime: null,
  snippetPrefixes: [],
  projectFiles: ['docker-compose.yml','.github/workflows/*.yml'],
});

// XML
register('xml', {
  name: 'XML',
  extensions: ['xml','svg'],
  parser: () => xml(),
  capabilities: CAP_EDIT | CAP_ANALYZE | CAP_FORMAT,
  icon: ICON('#E8590C','<>'),
  linter: () => getLinter('xml'),
  runtime: null,
  snippetPrefixes: [],
  projectFiles: ['pom.xml','build.xml','AndroidManifest.xml'],
});

// Plain text (fallback)
register('txt', {
  name: 'Plain text',
  extensions: ['txt','text','log'],
  parser: null,
  capabilities: CAP_EDIT,
  icon: ICON('#7B7F87','·'),
  linter: null,
  runtime: null,
  snippetPrefixes: [],
  projectFiles: [],
});

// Swing Form (internal)
register('form', {
  name: 'Swing Form',
  extensions: ['form.json'],
  parser: () => json(),
  capabilities: CAP_EDIT | CAP_ANALYZE,
  icon: ICON('#3574F0','UI'),
  linter: () => getLinter('json'),
  runtime: null,
  snippetPrefixes: [],
  projectFiles: [],
});

// ---- Lookup helpers ----

export function getLanguage(id){
  return LANGUAGES.get(id) || null;
}

export function languageForExtension(ext){
  return EXT_TO_LANG.get(ext.toLowerCase().replace(/^\./,'')) || 'txt';
}

export function languageForPath(path){
  if(!path) return 'txt';
  const base = path.split('/').pop();
  const dot = base.lastIndexOf('.');
  if(dot < 0) return 'txt';
  return languageForExtension(base.slice(dot + 1));
}

// Backward-compatible kind(): returns the old-style "kind" string.
// Maps new language ids to legacy kinds for existing code paths.
const LEGACY_KIND_MAP = {
  js:'js', ts:'js', jsx:'js', tsx:'js',
  py:'py', html:'html', htm:'html', css:'css', json:'json', md:'md',
  java:'java', kt:'kt', c:'cpp', h:'cpp', cpp:'cpp', cc:'cpp', hpp:'cpp',
  cs:'cs', rs:'rs', go:'go', php:'php', sql:'sql', yml:'yaml', yaml:'yaml',
  xml:'xml', svg:'xml', txt:'txt', form:'form',
};
export function kindId(path){
  return LEGACY_KIND_MAP[languageForPath(path)] || 'txt';
}

export function isRunnable(id){
  const lang = LANGUAGES.get(id);
  return !!(lang && (lang.capabilities & CAP_RUN));
}

export function hasLint(id){
  const lang = LANGUAGES.get(id);
  return !!(lang && (lang.capabilities & CAP_ANALYZE) && lang.linter);
}

export function hasFormat(id){
  const lang = LANGUAGES.get(id);
  return !!(lang && (lang.capabilities & CAP_FORMAT));
}

export function languageIcon(id){
  const lang = LANGUAGES.get(id);
  return lang ? lang.icon : ICON('#7BF','·');
}

export function allLanguages(){
  return Array.from(LANGUAGES.values());
}

// Legacy aliases for backward compatibility
export const LG = Object.fromEntries(allLanguages().map(l => [l.id, l.name]));
export const IC = Object.fromEntries(allLanguages().map(l => [l.id, l.icon]));
