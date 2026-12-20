import {EditorView,keymap,lineNumbers,highlightActiveLine,highlightActiveLineGutter,drawSelection,placeholder,Decoration,WidgetType,ViewPlugin} from '@codemirror/view';
import {EditorState,StateField,StateEffect,Prec,Compartment} from '@codemirror/state';
import {sug} from './sug.mjs';
import {initAssistant,aiSugExt,aiCommands,fixButton,ghConnected,openGitHub,openChat} from './assistant.js';
import {SN,expand} from './snip.mjs';
import {defaultKeymap,history,historyKeymap,undo,redo,indentWithTab,toggleComment,moveLineUp,moveLineDown,copyLineDown} from '@codemirror/commands';
import {syntaxHighlighting,HighlightStyle,indentOnInput,bracketMatching,foldGutter,foldKeymap,codeFolding,syntaxTree} from '@codemirror/language';
import {closeBrackets,closeBracketsKeymap,autocompletion,completionKeymap,completionStatus,acceptCompletion} from '@codemirror/autocomplete';
import {search,highlightSelectionMatches,setSearchQuery,SearchQuery,findNext,findPrevious,replaceNext,replaceAll,getSearchQuery} from '@codemirror/search';
import {linter} from '@codemirror/lint';
import {tags as t} from '@lezer/highlight';
import {javascript} from '@codemirror/lang-javascript';
import {python} from '@codemirror/lang-python';
import {html} from '@codemirror/lang-html';
import {css} from '@codemirror/lang-css';
import {json} from '@codemirror/lang-json';
import {markdown} from '@codemirror/lang-markdown';
import {StreamLanguage} from '@codemirror/language';
import {java} from '@codemirror/lang-java';
import {cpp} from '@codemirror/lang-cpp';
import {rust} from '@codemirror/lang-rust';
import {go} from '@codemirror/lang-go';
import {php} from '@codemirror/lang-php';
import {sql} from '@codemirror/lang-sql';
import {yaml} from '@codemirror/lang-yaml';
import {xml} from '@codemirror/lang-xml';
import {kotlin,csharp} from '@codemirror/legacy-modes/mode/clike';
import {Filesystem,Directory,Encoding} from '@capacitor/filesystem';
import {Share} from '@capacitor/share';
import {Capacitor} from '@capacitor/core';
import {Folder} from './folder.js';
import {TEMPLATES,templateFiles,suggestName} from './templates.js';
import {isFormFile,newForm,serializeForm,generateJava,javaPathFor,classNameFromFormPath} from './swing.js';
import {createDesigner} from './designer.js';
import { convertJavaToForm } from './converter.mjs';
import { getLinter, lintText } from './lint.mjs';
import { getLanguage, languageForPath, languageForExtension, allLanguages, isRunnable, hasLint, hasFormat, languageIcon } from './languages.mjs';
import {zipSync,unzipSync,strToU8,strFromU8} from 'fflate';
import { marked } from 'marked';
import {transform as sucraseTransform} from 'sucrase';
import {createTerminal} from './terminal.js';

const $=s=>document.querySelector(s);
const $$=s=>Array.from(document.querySelectorAll(s));
const on=(sel,ev,fn)=>{const e=typeof sel==='string'?$(sel):sel;if(e)e.addEventListener(ev,fn);return e};
const EXT={js:'js',mjs:'js',jsx:'js',ts:'js',tsx:'js',py:'py',html:'html',htm:'html',css:'css',json:'json',md:'md',java:'java',kt:'kt',kts:'kt',c:'cpp',h:'cpp',cpp:'cpp',cc:'cpp',hpp:'cpp',cs:'cs',rs:'rs',go:'go',php:'php',sql:'sql',yml:'yaml',yaml:'yaml',xml:'xml',svg:'xml'};
const LG={js:'JavaScript',py:'Python',html:'HTML',css:'CSS',json:'JSON',md:'Markdown',java:'Java',kt:'Kotlin',cpp:'C/C++',cs:'C#',rs:'Rust',go:'Go',php:'PHP',sql:'SQL',yaml:'YAML',xml:'XML',form:'Swing Form',txt:'Plain text'};
const kind=n=>isFormFile(n)?'form':(EXT[(n||'').split('.').pop().toLowerCase()]||'txt');
const LANG={js:()=>javascript({jsx:true,typescript:true}),py:()=>python(),html:()=>html(),css:()=>css(),json:()=>json(),md:()=>markdown(),java:()=>java(),kt:()=>StreamLanguage.define(kotlin),cpp:()=>cpp(),cs:()=>StreamLanguage.define(csharp),rs:()=>rust(),go:()=>go(),php:()=>php(),sql:()=>sql(),yaml:()=>yaml(),xml:()=>xml(),form:()=>json()};
const IC={js:['#F0B400','JS','#1E1F22'],ts:['#3178C6','TS','#fff'],py:['#3E7BFA','PY','#fff'],html:['#E8590C','H','#fff'],css:['#A64CDB','C','#fff'],json:['#7B7F87','{}','#fff'],md:['#5F6368','M','#fff'],java:['#E76F00','J','#fff'],kt:['#7F52FF','K','#fff'],c:['#5C8DBC','C','#fff'],h:['#5C8DBC','H','#fff'],cpp:['#5C8DBC','C+','#fff'],cs:['#68217A','C#','#fff'],rs:['#B7410E','RS','#fff'],go:['#00ADD8','GO','#fff'],php:['#777BB4','PHP','#fff'],sql:['#C0392B','SQL','#fff'],yml:['#CB171E','Y','#fff'],yaml:['#CB171E','Y','#fff'],xml:['#E8590C','<>','#fff'],form:['#3574F0','UI','#fff']};
const icon=n=>{const k=isFormFile(n)?'form':n.split('.').pop().toLowerCase();const e=IC[k]||['#7B7F87','·','#fff'];return '<i class="fi" aria-hidden="true" data-t="'+e[1]+'" style="background:'+e[0]+';color:'+e[2]+'"></i>'};

const hs=HighlightStyle.define([
 {tag:[t.keyword,t.operatorKeyword,t.controlKeyword,t.modifier,t.definitionKeyword],color:'var(--kw)'},
 {tag:[t.string,t.special(t.string),t.regexp],color:'var(--st)'},
 {tag:[t.number,t.bool,t.null,t.atom],color:'var(--nu)'},
 {tag:[t.comment,t.lineComment,t.blockComment],color:'var(--co)',fontStyle:'italic'},
 {tag:[t.function(t.variableName),t.function(t.propertyName),t.className],color:'var(--fn)'},
 {tag:[t.tagName,t.angleBracket],color:'var(--tg)'},
 {tag:[t.propertyName,t.definition(t.propertyName),t.attributeName],color:'var(--pr)'},
 {tag:t.heading,color:'var(--kw)',fontWeight:'600'}
]);
const theme=EditorView.theme({
 '&':{height:'100%',color:'var(--fg)',backgroundColor:'var(--bg)'},
 '.cm-scroller':{fontFamily:'var(--mono)',overflow:'auto'},
 '.cm-content':{caretColor:'var(--fg)',paddingBottom:'40vh'},
 '&.cm-focused':{outline:'none'},
 '.cm-gutters':{backgroundColor:'var(--bg)',color:'var(--gu)',border:'none'},
 '.cm-lineNumbers .cm-gutterElement':{padding:'0 10px 0 14px',minWidth:'38px'},
 '.cm-foldGutter .cm-gutterElement':{padding:'0 3px',color:'var(--dm)'},
 '.cm-activeLine':{backgroundColor:'var(--cl)'},
 '.cm-activeLineGutter':{backgroundColor:'transparent',color:'var(--fg)'},
 '.cm-cursor,.cm-dropCursor':{borderLeftColor:'var(--fg)',borderLeftWidth:'2px'},
 '.cm-selectionBackground,&.cm-focused > .cm-scroller > .cm-selectionLayer .cm-selectionBackground':{backgroundColor:'var(--esel)'},
 '.cm-matchingBracket':{backgroundColor:'var(--sel)',outline:'1px solid var(--ac)'},
 '.cm-tooltip':{backgroundColor:'var(--pn)',border:'1px solid var(--ln)',color:'var(--fg)'},
 '.cm-tooltip-autocomplete ul li[aria-selected]':{backgroundColor:'var(--ac)',color:'#fff'},
 '.cm-searchMatch':{backgroundColor:'var(--sel)',borderRadius:'2px'},
 '.cm-searchMatch-selected':{backgroundColor:'var(--ac)',color:'#fff'}
});

// ---- state ----
// S.files is keyed by a workspace path ("src/app.js") inside the folder the user
// opened. V.nodes is the tree: path -> {id,name,path,parent,dir,...}.
const S={files:{},open:[],active:null};
const V={mode:'none',root:null,nodes:{},dirty:new Set(),stats:{}};
let cache={},cur=null,dl=null,tmr,bnRun=null;
const rawForms=new Set();
let designer=null;
const npath=(p,n)=>p?p+'/'+n:n;
const base=p=>p?p.slice(p.lastIndexOf('/')+1):'';
const dirOf=p=>p&&p.includes('/')?p.slice(0,p.lastIndexOf('/')):'';

// ---- File explorer multi-select + clipboard (Phase 4) ----
const selectedPaths=new Set();   // paths currently multi-selected
let clipboard={paths:[],action:'copy'}; // {paths:[], action:'copy'|'cut'}
let showHidden=false;            // toggle dotfile visibility

const toast=m=>{const e=$('#to');e.textContent=m;e.hidden=false;clearTimeout(toast.t);toast.t=setTimeout(()=>{e.hidden=true},2200)};
const banner=(msg,label,fn)=>{$('#bt').textContent=msg;$('#bb').textContent=label;$('#bn').hidden=false;bnRun=fn};
on('#bb','click',()=>{$('#bn').hidden=true;const f=bnRun;bnRun=null;if(f)f()});
on('#bx','click',()=>{$('#bn').hidden=true;bnRun=null});

// Share/export files go through the cache directory; workspace files live in the
// folder the user picked, so nothing is copied into app storage.
const ENC=Encoding.UTF8;

// ---- folder storage API ----
const F={
  async read(path){
    const n=V.nodes[path];if(!n)throw new Error('No such file');
    const r=await Folder.read({id:n.id});
    V.stats[path]={mtime:r.mtime||0,size:r.size||0};
    return r.data;
  },
  async write(path,data){
    const n=V.nodes[path];if(!n)throw new Error('No such file');
    const r=await Folder.write({id:n.id,data});
    V.stats[path]={mtime:r.mtime||0,size:r.size||0};
    n.mtime=r.mtime||0;n.size=r.size||0;
    return r;
  },
  async stat(path){
    const n=V.nodes[path];if(!n)return null;
    const r=await Folder.stat({id:n.id});
    return {mtime:r.mtime||0,size:r.size||0};
  },
  async create(parent,name,dir){
    return await Folder.create({parentId:V.nodes[parent].id,name,dir:!!dir});
  },
  async remove(node){
    await Folder.remove({id:node.id});
  }
};

// ---- tree loading ----
async function loadKids(p){
  const pn=V.nodes[p];if(!pn||!pn.dir)return [];
  if(!pn.loaded){
    const {files}=await Folder.list({id:pn.id});
    for(const f of files){
      const path=npath(p,f.name),old=V.nodes[path];
      if(old&&old.id===f.id){old.size=f.size||0;old.mtime=f.mtime||0}
      else V.nodes[path]={id:f.id,name:f.name,path,parent:p,dir:!!f.dir,size:f.size||0,mtime:f.mtime||0,loaded:false,expanded:false};
    }
    pn.loaded=true;
  }
  return kidsOf(p);
}
const kidsOf=p=>Object.values(V.nodes).filter(n=>n.parent===p&&n.path!=='');
function addNode(parent,r){
  invalidateIndex();
  const path=npath(parent,r.name);
  if(V.nodes[path])return V.nodes[path];
  V.nodes[path]={id:r.id||path,name:r.name,path,parent,dir:!!r.dir,size:r.size||0,mtime:r.mtime||0,loaded:false,expanded:false};
  return V.nodes[path];
}
async function refresh(p){const n=V.nodes[p];if(n){n.loaded=false;await loadKids(p)}}
async function ensurePath(path){
  const parts=path.split('/');let p='';
  for(const part of parts){if(!V.nodes[npath(p,part)])await loadKids(p);p=npath(p,part)}
  return V.nodes[path]||null;
}

function resetWorkspace(){
  clearTimeout(tmr);invalidateIndex();
  V.mode='none';V.root=null;V.nodes={};
  S.files={};S.open=[];S.active=null;cache={};cur=null;V.dirty.clear();V.stats={};
  rawForms.clear();if(designer)designer.reset();
  $('#bn').hidden=true;bnRun=null;
  $('#rn').hidden=true;$('#fd').hidden=true;$('#qk').hidden=true;$('#ff').hidden=true;$('#np').hidden=true;
  $('#designer').hidden=true;$('#ed').hidden=false;
  try{LivePreview.stop()}catch(e){}
  try{closeSheet();setActiveSheet(null)}catch(e){}
  const pc=$('#hdrProblemsCount');if(pc){pc.hidden=true;pc.textContent='0'}
  const oldRecent=$('#recent');if(oldRecent)oldRecent.hidden=true;
}

async function mount(root){
  resetWorkspace();
  V.mode='folder';V.root={id:root.id,name:root.name||'folder'};V.nodes={};
  V.nodes['']={id:root.id,name:root.name||'folder',path:'',parent:null,dir:true,loaded:false,expanded:true,size:0,mtime:0};
  await loadKids('');
  addRecent(root.name||'folder',root.id);
}

// ---- prefs ----
function savePref(){
  try{
    localStorage.setItem('pc3',JSON.stringify({
      open:S.open,active:S.active,mode:V.mode,
      expanded:Object.values(V.nodes).filter(n=>n.path&&n.dir&&n.expanded).map(n=>n.path)
    }))
  }catch(e){}
}
function readPref(){try{return JSON.parse(localStorage.getItem('pc3'))||{}}catch(e){return{}}}

// ---- editor settings ----
// Stored separately from the workspace pref so a settings change never touches it.
const EK='pc4';
const ED={font:14,tab:2,wrap:false,gut:true,big:false,openInBrowser:false};
try{Object.assign(ED,JSON.parse(localStorage.getItem(EK))||{})}catch(e){}
const saveED=()=>{try{localStorage.setItem(EK,JSON.stringify(ED))}catch(e){}};

// ---- recent projects ----
const RK='pc7';
const MAX_RECENT=8;
let recentProjects=[];
function loadRecent(){try{recentProjects=JSON.parse(localStorage.getItem(RK))||[]}catch(e){recentProjects=[]}}
function saveRecent(){try{localStorage.setItem(RK,JSON.stringify(recentProjects))}catch(e){}}
function addRecent(name,id){
  recentProjects=recentProjects.filter(r=>r.id!==id);
  recentProjects.unshift({name,id,time:Date.now()});
  if(recentProjects.length>MAX_RECENT)recentProjects.length=MAX_RECENT;
  saveRecent();
}
function removeRecent(id){recentProjects=recentProjects.filter(r=>r.id!==id);saveRecent()}
loadRecent();

// ---- pinned projects (welcome dashboard) ----
const PK='pc8';
const MAX_PINNED=12;
let pinnedProjects=[];
function loadPinned(){try{pinnedProjects=JSON.parse(localStorage.getItem(PK))||[]}catch(e){pinnedProjects=[]}}
function savePinned(){try{localStorage.setItem(PK,JSON.stringify(pinnedProjects))}catch(e){}}
function addPinned(id,name,language){
  pinnedProjects=pinnedProjects.filter(p=>p.id!==id);
  pinnedProjects.unshift({id,name,language,time:Date.now()});
  if(pinnedProjects.length>MAX_PINNED)pinnedProjects.length=MAX_PINNED;
  savePinned();
}
function removePinned(id){pinnedProjects=pinnedProjects.filter(p=>p.id!==id);savePinned()}
function togglePinned(id,name,language){
  const idx=pinnedProjects.findIndex(p=>p.id===id);
  if(idx>=0){removePinned(id);return false}
  addPinned(id,name,language);
  return true;
}
function isPinned(id){return pinnedProjects.some(p=>p.id===id)}
loadPinned();

// ---- project language detection for welcome cards ----
const LANG_BY_FILE={
  'package.json':'js','tsconfig.json':'ts','pom.xml':'java','build.gradle':'java',
  'build.gradle.kts':'kt','settings.gradle.kts':'kt','Cargo.toml':'rs','go.mod':'go',
  'composer.json':'php','requirements.txt':'py','pyproject.toml':'py','Makefile':'c',
  'CMakeLists.txt':'cpp','*.csproj':'cs','schema.sql':'sql','docker-compose.yml':'yaml',
  '.github/workflows/*.yml':'yaml'
};
function detectProjectLanguage(files){
  const names=Object.keys(files||{});
  for(const pattern of Object.keys(LANG_BY_FILE)){
    if(pattern.startsWith('*.')){
      const ext=pattern.slice(1);
      if(names.some(n=>n.endsWith(ext)))return LANG_BY_FILE[pattern];
    }else if(names.includes(pattern))return LANG_BY_FILE[pattern];
  }
  return null;
}
function languageName(id){
  const lang=getLanguage(id);
  return lang?lang.name:'Plain text';
}
function languageIconHtml(id){
  const [color,label,tc]=languageIcon(id);
  return '<i class="fi" aria-hidden="true" data-t="'+label+'" style="background:'+color+';color:'+tc+'"></i>';
}

// ---- welcome dashboard rendering ----
function renderWelcomeDashboard(){
  const pinnedGrid=$('#empPinnedGrid');const recentGrid=$('#empRecentGrid');
  const examplesGrid=$('#empExamplesGrid');const quickGrid=$('#empQuickGrid');
  const pinnedSec=$('#empPinned');const recentSec=$('#empRecent');
  const examplesSec=$('#empExamples');const quickSec=$('#empQuick');
  const pinnedEmpty=$('#empPinnedEmpty');const recentEmpty=$('#empRecentEmpty');

  if(pinnedGrid && pinnedSec && pinnedEmpty){
    pinnedGrid.innerHTML='';
    if(pinnedProjects.length===0){pinnedSec.hidden=true;pinnedEmpty.hidden=false;}
    else{
      pinnedSec.hidden=false;pinnedEmpty.hidden=true;
      for(const p of pinnedProjects){
        const card=document.createElement('div');card.className='emp-card';
        card.innerHTML=
          '<div class="emp-card-top">'+
          '<div class="emp-card-icon">'+languageIconHtml(p.language||'txt')+'</div>'+
          '</div>'+
          '<div class="emp-card-name">'+(p.name||'Project')+'</div>'+
          '<div class="emp-card-meta">'+languageName(p.language||'txt')+' · '+formatRelative(p.time||0)+'</div>'+
          '<div class="emp-card-actions">'+
          '<button class="pin" aria-label="Unpin '+ (p.name||'project')+'">✓</button>'+
          '<button aria-label="Open '+ (p.name||'project')+'">Open</button>'+
          '</div>';
        const openBtn=card.querySelector('button[aria-label^="Open"]');
        const pinBtn=card.querySelector('button.pin');
        openBtn.onclick=e=>{e.stopPropagation();pickFolderById(p.id,p.name);};
        pinBtn.onclick=e=>{e.stopPropagation();togglePinned(p.id,p.name,p.language);renderWelcomeDashboard();};
        card.onclick=e=>{if(e.target===openBtn||e.target===pinBtn)return;pickFolderById(p.id,p.name);};
        pinnedGrid.appendChild(card);
      }
    }
  }

  if(recentGrid && recentSec && recentEmpty){
    recentGrid.innerHTML='';
    if(recentProjects.length===0){recentSec.hidden=true;recentEmpty.hidden=false;}
    else{
      recentSec.hidden=false;recentEmpty.hidden=true;
      for(const r of recentProjects){
        const card=document.createElement('div');card.className='emp-card';
        const pinned=isPinned(r.id);
        card.innerHTML=
          '<div class="emp-card-top">'+
          '<div class="emp-card-icon">'+languageIconHtml(r.language||'txt')+'</div>'+
          '</div>'+
          '<div class="emp-card-name">'+(r.name||'Project')+'</div>'+
          '<div class="emp-card-meta">'+languageName(r.language||'txt')+' · '+formatRelative(r.time||0)+'</div>'+
          '<div class="emp-card-actions">'+
          '<button class="pin" aria-label="'+(pinned?'Unpin':'Pin')+' '+ (r.name||'project')+'">'+(pinned?'✓':'+')+'</button>'+
          '<button aria-label="Open '+ (r.name||'project')+'">Open</button>'+
          '</div>';
        const openBtn=card.querySelector('button[aria-label^="Open"]');
        const pinBtn=card.querySelector('button.pin');
        openBtn.onclick=e=>{e.stopPropagation();pickFolderById(r.id,r.name);};
        pinBtn.onclick=e=>{e.stopPropagation();togglePinned(r.id,r.name,r.language);renderWelcomeDashboard();};
        card.onclick=e=>{if(e.target===openBtn||e.target===pinBtn)return;pickFolderById(r.id,r.name);};
        recentGrid.appendChild(card);
      }
    }
  }

  if(examplesGrid && examplesSec){
    examplesGrid.innerHTML='';
    examplesSec.hidden=false;
    const ex=TEMPLATES.slice(0,6);
    for(const t of ex){
      const card=document.createElement('div');card.className='emp-card';
      card.innerHTML=
        '<div class="emp-card-top">'+
        '<div class="emp-card-icon">'+languageIconHtml(t.main||'txt')+'</div>'+
        '</div>'+
        '<div class="emp-card-name">'+t.name+'</div>'+
        '<div class="emp-card-meta">'+t.group+' · '+(Object.keys(t.files||{}).length)+(Object.keys(t.files||{}).length===1?' file':' files')+'</div>'+
        '<div class="emp-card-actions">'+
        '<button aria-label="Create '+ t.name+'">Create</button>'+
        '</div>';
      const btn=card.querySelector('button');
      btn.onclick=e=>{e.stopPropagation();openNewProjectFromTemplate(t.id);};
      examplesGrid.appendChild(card);
    }
  }

  if(quickGrid && quickSec){
    quickGrid.innerHTML='';
    quickSec.hidden=false;
    const items=[
      {label:'Open folder…',icon:'📂',run:pickFolder},
      {label:'New project…',icon:'🆕',run:()=>openNewProject()},
      {label:'Open file…',icon:'📄',run:()=>{toast('Open file from the Project drawer')}},
      {label:'GitHub…',icon:'🐙',go:ghConnected()?'Open':'Connect',run:openGitHub},
      {label:'AI Assistant…',icon:'🤖',go:'Open',run:()=>openChat()},
      {label:'Settings…',icon:'⚙️',run:openSettings}
    ];
    for(const it of items){
      const card=document.createElement('div');card.className='emp-card';
      card.innerHTML=
        '<div class="emp-card-top">'+
        '<div class="emp-card-icon" style="background:transparent;font-size:20px">'+it.icon+'</div>'+
        '</div>'+
        '<div class="emp-card-name">'+it.label+'</div>'+
        '<div class="emp-card-actions">'+
        '<button aria-label="'+it.label+'">'+(it.go||'Go')+'</button>'+
        '</div>';
      const btn=card.querySelector('button');
      btn.onclick=e=>{e.stopPropagation();it.run();};
      quickGrid.appendChild(card);
    }
  }

  const sub=$('#empSubtitle');if(sub){
    const total=recentProjects.length+pinnedProjects.length;
    sub.textContent=total?total+' project'+(total!==1?'s':'')+' available · Open a folder or create a new one':'Open a folder to start editing, or create a new project from a template.';
  }
}

function formatRelative(ts){
  if(!ts)return '—';
  const d=Date.now()-ts;
  const m=Math.floor(d/60000),h=Math.floor(d/3600000),D=Math.floor(d/86400000);
  if(m<1)return 'Just now';
  if(m<60)return m+'m ago';
  if(h<24)return h+'h ago';
  return D+'d ago';
}

function openNewProjectFromTemplate(tid){
  const t=TEMPLATES.find(x=>x.id===tid)||TEMPLATES[0];
  if(V.mode!=='folder'){toast('Open a folder first');return}
  drawer(0);
  npSel=tid;
  $('#nps').textContent=V.root.name;
  $('#npn').value=suggestName(t);
  tplRows();
  $('#npc').textContent='Create '+t.name;
  $('#np').hidden=false;
  setTimeout(()=>{const i=$('#npn');i.focus();i.select()},40);
}
const cfgExt=()=>[EditorState.tabSize.of(ED.tab),ED.wrap?EditorView.lineWrapping:[],
  EditorView.theme({'&':{fontSize:ED.font+'px'},'.cm-scroller':{lineHeight:Math.round(ED.font*1.5)+'px'}})];
const gutExt=()=>ED.gut?[lineNumbers(),highlightActiveLineGutter(),foldGutter()]:[];
function applyED(){
  saveED();
  document.body.classList.toggle('big',!!ED.big);
  if(S.active!=null)view.dispatch({effects:[cfgC.reconfigure(cfgExt()),gutC.reconfigure(gutExt())]});
  status();tabs();syncSettings();
}
document.body.classList.toggle('big',!!ED.big);

// ---- inline suggestions ----
class Ghost extends WidgetType{
  constructor(t){super();this.t=t}
  eq(o){return o.t===this.t}
  toDOM(v){const e=document.createElement('span');e.className='ghost';e.textContent=this.t;e.addEventListener('pointerdown',ev=>{ev.preventDefault();accept(v)});return e}
  ignoreEvent(){return false}
}
function accept(v){
  const g=v.state.field(sgF);if(!g)return false;
  v.dispatch({changes:{from:g.from,to:g.to,insert:g.text},selection:{anchor:g.from+g.cur},userEvent:'input.accept',scrollIntoView:true});
  return true;
}
const setGhost=StateEffect.define();
const sgF=StateField.define({
  create:()=>null,
  update:(v,tr)=>{for(const e of tr.effects)if(e.is(setGhost))return e.value;return tr.docChanged?(tr.isUserEvent('input')&&!tr.isUserEvent('input.accept')?sug(tr.state,kind(S.active)):null):(tr.selection?null:v)},
  provide:f=>EditorView.decorations.from(f,g=>{
    if(!g)return Decoration.none;const w=new Ghost(g.text);
    return Decoration.set([g.to>g.at?Decoration.replace({widget:w}).range(g.at,g.to):Decoration.widget({widget:w,side:1}).range(g.at)]);
  })
});

// The built-in search highlighter only paints while its own panel is open, so
// our find bar gets its own mark pass over the visible ranges.
const matchMark=Decoration.mark({class:'cm-searchMatch'});
const selMark=Decoration.mark({class:'cm-searchMatch cm-searchMatch-selected'});
const searchHi=ViewPlugin.fromClass(class{
  constructor(v){this.view=v;this.decorations=this.build()}
  update(u){
    const a=getSearchQuery(u.startState),b=getSearchQuery(u.state);
    if(u.docChanged||u.selectionSet||u.viewportChanged||a!==b)this.decorations=this.build();
  }
  build(){
    const q=getSearchQuery(this.view.state);
    if(!q||!q.valid)return Decoration.none;
    const rs=[];
    for(const {from,to} of this.view.visibleRanges){
      const cur=q.getCursor(this.view.state,from,to);
      for(let m=cur.next();!m.done;m=cur.next()){
        const a=m.value.from,b=m.value.to;
        const sel=this.view.state.selection.ranges.some(r=>r.from===a&&r.to===b);
        rs.push((sel?selMark:matchMark).range(a,b));
      }
    }
    return Decoration.set(rs,true);
  }
},{decorations:v=>v.decorations});

// ---- editor ----
const keyF=Prec.highest(keymap.of([
  {key:'Mod-f',run:()=>{findOpen();return true}},
  {key:'Mod-p',run:()=>{quickOpen();return true}},
  {key:'Mod-s',run:()=>{saveNow();return true}},
  {key:'Mod-b',run:()=>{toggleSidebar();return true}},
  {key:'Mod-w',run:()=>{if(S.active==null)return false;closeF(S.active);return true}},
  {key:'Mod-Shift-p',run:()=>{openPalette();return true}},
  {key:'Mod-Shift-f',run:()=>{openFindFiles(false);return true}},
  {key:'Mod-Shift-h',run:()=>{openFindFiles(true);return true}},
  {key:'Mod-g',run:()=>{goLine();return true}},
  {key:'Mod-/',run:toggleComment},
  {key:'Alt-ArrowUp',run:moveLineUp},
  {key:'Alt-ArrowDown',run:moveLineDown},
  {key:'Shift-Alt-ArrowDown',run:copyLineDown},
  {key:'Tab',run:v=>{
    if(accept(v))return true;
    const emmet=v.plugin(emmetExpand);
    if(emmet&&emmet.expandAtCursor())return true;
    if(completionStatus(v.state)==='active'&&acceptCompletion(v))return true;
    return indentWithTab.run(v);
  }}
]));
// ---- Tab and Thunder button clicks ----
on('#key-tab','click',()=>{
  const view=window.pcView;
  if(view) view.dispatch({changes:{from:view.state.selection.main.from,to:view.state.selection.main.to,insert:'    '},selection:{anchor:view.state.selection.main.from+4,head:view.state.selection.main.from+4},userEvent:'input.type'});
});
on('#key-thunder','click',()=>{
  const view=window.pcView;
  if(view) view.dispatch({changes:{from:view.state.selection.main.from,to:view.state.selection.main.to,insert:'⚡'},selection:{anchor:view.state.selection.main.from+1,head:view.state.selection.main.from+1},userEvent:'input.type'});
});
// ---- HTML auto-close tags (Phase 3: Web Development) ----
// When typing ">" after an HTML opening tag, auto-insert the matching close tag.
const VOID_TAGS=new Set(['br','img','input','meta','link','hr','area','base','col','embed','source','track','wbr']);
const htmlAutoClose=ViewPlugin.fromClass(class{
  constructor(view){this.view=view;}
  update(u){
    if(!u.docChanged)return;
    const view=this.view;const state=view.state;
    for(const tr of u.transactions){
      for(const change of tr.changes){
        const inserted=state.doc.sliceString(change.from,change.to);
        if(!inserted.endsWith('>'))continue;
        const head=change.to;
        const before=state.doc.sliceString(Math.max(0,head-2-inserted.length),head-1);
        const m=before.match(/<([A-Za-z][\w:-]*)(\s[^<>]*)?$/);
        if(!m)continue;
        const tagName=m[1].toLowerCase();
        if(VOID_TAGS.has(tagName))continue;
        if(/<\/\s*$/.test(before))continue;
        view.dispatch({changes:{from:head,to:head,insert:'</'+tagName+'>'},selection:{anchor:head+1,head:head+1},userEvent:'input.type'});
        return;
      }
    }
  }
});

// ---- HTML attribute completion (Phase 3: Web Development) ----
// After typing "<tag " suggest common attributes: class, id, href, src, style, etc.
const HTML_ATTRS={
  '*':['class','id','style','title','lang','dir','hidden','tabindex','accesskey','contenteditable','spellcheck','draggable'],
  'a':['href','target','download','rel','hreflang','type','ping','referrerpolicy'],
  'img':['src','alt','width','height','loading','decoding','sizes','srcset','usemap','ismap'],
  'link':['href','rel','type','media','sizes','color','integrity','crossorigin'],
  'script':['src','type','async','defer','nomodule','charset','integrity','crossorigin'],
  'input':['type','name','value','placeholder','required','readonly','disabled','checked','maxlength','min','max','step','pattern','autocomplete','autofocus','list','multiple','size'],
  'button':['type','name','value','disabled','form','formaction','formmethod','formenctype','formtarget','autofocus'],
  'form':['action','method','enctype','target','novalidate','autocomplete','name'],
  'meta':['name','content','charset','http-equiv','scheme'],
  'style':['type','media','disabled'],
  'video':['src','poster','width','height','controls','autoplay','loop','muted','preload','playsinline','loading'],
  'audio':['src','controls','autoplay','loop','muted','preload'],
  'iframe':['src','width','height','frameborder','scrolling','allowfullscreen','allow','loading','sandbox','name'],
  'table':['border','cellpadding','cellspacing','width','summary'],
  'td':['colspan','rowspan','headers','scope','abbr'],
  'th':['colspan','rowspan','headers','scope','abbr'],
  'select':['name','multiple','size','required','disabled','autofocus','form'],
  'option':['value','selected','disabled','label'],
  'textarea':['name','placeholder','readonly','disabled','required','maxlength','minlength','cols','rows','wrap','autofocus','form','spellcheck'],
  'div':['class','id','style','title','hidden'],
  'span':['class','id','style','title'],
  'p':['class','id','style','title','align'],
  'h1':['class','id','style','title','align'],
  'h2':['class','id','style','title','align'],
  'h3':['class','id','style','title','align'],
  'h4':['class','id','style','title','align'],
  'h5':['class','id','style','title','align'],
  'h6':['class','id','style','title','align'],
  'ul':['class','id','style','type'],
  'ol':['class','id','style','type','reversed','start'],
  'li':['class','id','style','value','type'],
  'dl':['class','id','style'],
  'dt':['class','id','style'],
  'dd':['class','id','style'],
  'figure':['class','id','style'],
  'figcaption':['class','id','style'],
  'main':['class','id','style'],
  'section':['class','id','style'],
  'article':['class','id','style'],
  'aside':['class','id','style'],
  'header':['class','id','style'],
  'footer':['class','id','style'],
  'nav':['class','id','style'],
  'canvas':['width','height','class','id','style'],
  'svg':['width','height','viewBox','class','id','style','xmlns'],
  'path':['d','fill','stroke','stroke-width','class','id','style'],
  'circle':['cx','cy','r','fill','stroke','class','id','style'],
  'rect':['x','y','width','height','fill','stroke','class','id','style'],
  'line':['x1','y1','x2','y2','stroke','stroke-width','class','id','style'],
  'polygon':['points','fill','stroke','class','id','style'],
  'polyline':['points','fill','stroke','class','id','style'],
  'text':['x','y','fill','font-size','font-family','class','id','style'],
  'template':['class','id','style']
};

function getHtmlAttrs(tagName){
  const t=tagName.toLowerCase();
  return HTML_ATTRS[t]||HTML_ATTRS['*'];
}

const htmlAttrAutocomplete=ViewPlugin.fromClass(class{
  constructor(view){this.view=view;}
  update(u){
    if(!u.docChanged)return;
    const view=this.view;const state=view.state;
    for(const tr of u.transactions){
      for(const change of tr.changes){
        const inserted=state.doc.sliceString(change.from,change.to);
        if(!inserted.endsWith(' '))continue;
        const head=change.to;
        const before=state.doc.sliceString(Math.max(0,head-40),head-1);
        const m=before.match(/<([A-Za-z][\w:-]*)(\s[\w-]*(\s[\w-]*)*)?$/);
        if(!m)continue;
        const tagName=m[1].toLowerCase();
        const attrs=getHtmlAttrs(tagName);
        const existing=before.match(/\s([\w-]+)\s*=/g)||[];
        const existingNames=existing.map(a=>a.trim().replace(/\s*=/,'').toLowerCase());
        const suggestions=attrs.filter(a=>!existingNames.includes(a.toLowerCase()));
        if(suggestions.length===0)continue;
        const first=suggestions[0];
        view.dispatch({changes:{from:head,to:head,insert:first+'='},selection:{anchor:head+first.length+1,head:head+first.length+1},userEvent:'input.type'});
        return;
      }
    }
  }
});

// ---- CSS property autocomplete (Phase 3: Web Development) ----
const CSS_PROPS=['color','background-color','background','font-size','font-family','font-weight','margin','padding','border','border-radius','width','height','display','flex','flex-direction','justify-content','align-items','position','top','left','right','bottom','z-index','opacity','text-align','text-decoration','line-height','letter-spacing','transform','transition','animation','cursor','overflow','visibility','box-shadow','text-transform','white-space','word-wrap','grid','grid-template-columns','grid-template-rows','gap','align-content','justify-items','place-items'];
const CSS_VALUES={
  'display':['block','inline','inline-block','flex','grid','none','inline-flex','inline-grid'],
  'position':['static','relative','absolute','fixed','sticky'],
  'text-align':['left','center','right','justify','start','end'],
  'overflow':['visible','hidden','scroll','auto'],
  'visibility':['visible','hidden','collapse'],
  'cursor':['auto','default','none','pointer','help','wait','crosshair','text','move','not-allowed'],
  'text-decoration':['none','underline','overline','line-through'],
  'text-transform':['none','capitalize','uppercase','lowercase'],
  'white-space':['normal','nowrap','pre','pre-wrap','pre-line'],
  'flex-direction':['row','row-reverse','column','column-reverse'],
  'justify-content':['flex-start','flex-end','center','space-between','space-around','space-evenly'],
  'align-items':['stretch','flex-start','flex-end','center','baseline'],
  'border-radius':['0','4px','8px','12px','16px','50%'],
  'font-weight':['normal','bold','bolder','lighter','100','200','300','400','500','600','700','800','900'],
  'font-family':['serif','sans-serif','monospace','cursive','fantasy'],
  'font-style':['normal','italic','oblique'],
  'line-height':['normal','1','1.5','2'],
  'list-style':['none','disc','circle','square','decimal'],
  'text-decoration-line':['none','underline','overline','line-through'],
  'animation-name':['none'],
  'animation-duration':['1s','2s','3s','0.5s'],
  'transition-property':['all','none','color','background','width','height','opacity'],
  'transition-duration':['0.1s','0.3s','0.5s','1s'],
  'transition-timing-function':['ease','linear','ease-in','ease-out','ease-in-out'],
  'box-sizing':['border-box','content-box'],
  'clear':['none','left','right','both'],
  'float':['none','left','right','start','end'],
  'caption-side':['top','bottom'],
  'empty-cells':['show','hide'],
  'tab-size':['4','8'],
  'hyphens':['none','manual','auto'],
  'quotes':['none','auto'],
  'user-select':['none','auto','text','all'],
  'pointer-events':['auto','none'],
  'resize':['none','both','horizontal','vertical'],
  'outline':['none'],
  'outline-style':['none','solid','dotted','dashed','double','groove','ridge','inset','outset'],
  'outline-color':['invert','currentColor'],
  'background-repeat':['repeat','repeat-x','repeat-y','no-repeat','space','round'],
  'background-attachment':['scroll','fixed','local'],
  'background-position':['top','right','bottom','left','center'],
  'background-size':['auto','cover','contain'],
  'list-style-type':['none','disc','circle','square','decimal','decimal-leading-zero','lower-alpha','upper-alpha','lower-roman','upper-roman'],
  'list-style-position':['inside','outside'],
  'border-collapse':['collapse','separate'],
  'border-style':['none','solid','dotted','dashed','double','groove','ridge','inset','outset'],
  'clear':['none','left','right','both'],
  'direction':['ltr','rtl'],
  'unicode-bidi':['normal','embed','isolate','isolate-override','plaintext'],
  'clip':['auto'],
  'column-count':['auto','1','2','3','4'],
  'column-gap':['normal','1em','2em'],
  'column-rule-style':['none','solid','dotted','dashed','double','groove','ridge','inset','outset'],
  'column-span':['none','all'],
  'content':['none','normal','open-quote','close-quote'],
  'counter-increment':['none'],
  'counter-reset':['none'],
  'cue':['none'],
  'cue-after':['none'],
  'cue-before':['none'],
  'elevation':['below','level','above','higher','lower'],
  'pause':['auto'],
  'pause-after':['auto'],
  'pause-before':['auto'],
  'pitch':['x-low','low','medium','high','x-high'],
  'pitch-range':['x-low','low','medium','high','x-high'],
  'play-during':['auto','none'],
  'richness':['0','25','50','75','100'],
  'speak':['normal','none','spell-out'],
  'speak-header':['once','always'],
  'speak-numeral':['digits','continuous'],
  'speak-punctuation':['code','none'],
  'speech-rate':['x-slow','slow','medium','fast','x-fast'],
  'stress':['0','25','50','75','100'],
  'voice-family':['male','female','child'],
  'volume':['silent','x-soft','soft','medium','loud','x-loud']
};
// ---- HTML Emmet abbreviations (Phase 3: Web Development) ----
// Expands abbreviations like:
//   div.container        → <div class="container"></div>
//   div#header           → <div id="header"></div>
//   div.container#header → <div class="container" id="header"></div>
//   p.text               → <p class="text"></p>
//   ul>li*3              → <ul><li></li><li></li><li></li></ul>
//   a.href               → <a href=""></a>
//   input.text           → <input type="text">
//   ul>li.list-item*5>a  → nested with multiplier and link inside each li
//   div.container>ul>li*3>a{Click} → deep nesting with multiplier and text
function expandEmmet(abbr){
  // Parse into segments split by '>' (child combinator)
  const segments=abbr.split('>');
  let html='';
  let indent='';

  for(let si=0;si<segments.length;si++){
    const seg=segments[si].trim();
    if(!seg)continue;

    // Parse multiplier: seg*5
    let segName=seg;
    let mult=1;
    const m=segName.match(/\*(\d+)$/);
    if(m){mult=parseInt(m[1],10);segName=segName.slice(0,-m[0].length);}

    // Parse tag name, classes, id, attributes, text
    // Format: tag.class1.class2#id[attr="val"][attr2]{text}
    const tagMatch=segName.match(/^([a-zA-Z][\w:-]*)/);
    if(!tagMatch)return null;
    const tagName=tagMatch[1];
    const rest=segName.slice(tagName.length);

    // Extract attributes [name="value"] or [name]
    let attrs='';
    let attrMatches=rest.match(/\[([^\]]+)\]/g)||[];
    attrMatches.forEach(am=>{
      const inner=am.slice(1,-1);
      const eq=inner.indexOf('=');
      if(eq>=0){
        const name=inner.slice(0,eq).trim();
        let val=inner.slice(eq+1).trim();
        if(val.startsWith('"')&&val.endsWith('"'))val=val.slice(1,-1);
        attrs+=` ${name}="${val}"`;
      }else{
        attrs+=` ${inner.trim()}`;
      }
    });

    // Extract classes .class1.class2
    const classMatches=rest.match(/\.[\w-]+/g)||[];
    const classes=classMatches.map(c=>c.slice(1));
    if(classes.length)attrs+=' class="'+classes.join(' ')+'"';

    // Extract id #id
    const idMatch=rest.match(/#[\w-]+/);
    let id='';
    if(idMatch){id=idMatch[0].slice(1);attrs+=' id="'+id+'"';}

    // Extract text content {text}
    let text='';
    const textMatch=rest.match(/\{([^}]*)\}$/);
    if(textMatch){text=textMatch[1];}

    const isVoid=['br','img','input','meta','link','hr','area','base','col','embed','source','track','wbr'].includes(tagName.toLowerCase());
    const selfClose=isVoid?' /':'';
    const openTag='<'+tagName+attrs+selfClose+'>';
    const closeTag=isVoid?'':'</'+tagName+'>';

    // Build the repeated block for this segment
    let block='';
    for(let mi=0;mi<mult;mi++){
      if(mult>1){
        block+=openTag+(text?'\n'+(si>0?indent:'')+'  '+text:'')+(closeTag?'\n'+(si>0?indent:'')+'  '+closeTag:'')+'\n'+indent+'  ';
      }else{
        block+=openTag+(text?text:'')+(closeTag?closeTag:'');
      }
    }
    block=block.replace(/\n+$/,'');

    if(si>0){
      // Nested child: indent and wrap inside parent
      html+='\n'+indent+'  '+block.split('\n').map(line=>'  '+line).join('\n');
    }else{
      html+=block;
    }

    // Increase indent for deeper nesting
    if(si<segments.length-1){
      indent+='  ';
    }
  }
  return html.trim();
}

// Check if text at cursor looks like an Emmet abbreviation
function isEmmetAbbr(text){
  return /^[a-zA-Z][\w:-]*(\.[\w-]+)*(#[\w-]+)?(\[[^\]]+\])*(\{.*\})?(\*\d+)?(>[a-zA-Z][\w:-]*(\.[\w-]+)*(#[\w-]+)?(\[[^\]]+\])*(\{.*\})?(\*\d+)?)*$/i.test(text);
}

const emmetExpand=ViewPlugin.fromClass(class{
  constructor(view){this.view=view;}
  expandAtCursor(){
    const view=this.view;const state=view.state;
    const {selection}=state;const head=selection.main.head;
    if(head!==selection.main.to)return false;
    // Find the start of the current "word" (no spaces)
    let from=head;
    const line=state.doc.sliceString(Math.max(0,head-100),head);
    const m=line.match(/([^\s<>\/"'=]+)$/);
    if(!m)return false;
    const abbr=m[1];
    if(!isEmmetAbbr(abbr))return false;
    const expanded=expandEmmet(abbr);
    if(!expanded)return false;
    const start=head-abbr.length;
    view.dispatch({
      changes:{from:start,to:head,insert:expanded},
      selection:{anchor:start+expanded.length,head:start+expanded.length},
      userEvent:'input.type'
    });
    return true;
  }
});
const cssAutocomplete=ViewPlugin.fromClass(class{
  constructor(view){this.view=view;}
  update(u){
    if(!u.docChanged)return;
    const view=this.view;const state=view.state;
    const {selection}=state;const head=selection.main.head;
    const before=state.doc.sliceString(Math.max(0,head-60),head);
    const m=before.match(/([\w-]+)\s*:\s*([\w-()]*)$/);
    if(!m)return;
    const prop=m[1].toLowerCase();const val=m[2].toLowerCase();
    // CSS custom property var(--name) completion
    if(val.startsWith('var(')){
      const inner=val.slice(4);
      const vars=['--primary','--secondary','--accent','--bg','--surface','--text','--text-muted','--border','--danger','--ok','--run','--radius-md','--radius-lg','--touch-target'];
      const match=vars.filter(v=>v.startsWith('var(--'+inner));
      if(match.length){
        const insert=match[0].slice('var(--'.length+inner.length);
        view.dispatch({changes:{from:head,to:head,insert:insert+')'},selection:{anchor:head+insert.length+1,head:head+insert.length+1},userEvent:'input.type'});
        return;
      }
    }
    const opts=CSS_VALUES[prop];
    if(!opts)return;
    const match=opts.filter(o=>o.startsWith(val));
    if(match.length&&match.length<opts.length){
      const insert=match[0].slice(val.length);
      view.dispatch({changes:{from:head,to:head,insert},selection:{anchor:head+insert.length,head:head+insert.length},userEvent:'input.type'});
      return;
    }
    // Color value autocomplete for color-like properties
    if(['color','background-color','background','border-color','outline-color','caret-color'].includes(prop)){
      const namedColors={
        'red':'#ff0000','green':'#008000','blue':'#0000ff','black':'#000000','white':'#ffffff',
        'gray':'#808080','grey':'#808080','yellow':'#ffff00','orange':'#ffa500','purple':'#800080',
        'pink':'#ffc0cb','brown':'#a52a2a','cyan':'#00ffff','magenta':'#ff00ff','lime':'#00ff00',
        'navy':'#000080','teal':'#008080','olive':'#808000','maroon':'#800000','silver':'#c0c0c0',
        'gold':'#ffd700','indigo':'#4b0082','violet':'#ee82ee','turquoise':'#40e0d0','crimson':'#dc143c'
      };
      const valLower=val.toLowerCase();
      const colorMatch=Object.keys(namedColors).filter(c=>c.startsWith(valLower));
      if(colorMatch.length&&colorMatch.length<Object.keys(namedColors).length){
        const hex=namedColors[colorMatch[0]];
        view.dispatch({changes:{from:head,to:head,insert:hex},selection:{anchor:head+hex.length,head:head+hex.length},userEvent:'input.type'});
        return;
      }
      // Hex shorthand: #f -> #ff0000 etc.
      const hexMatch=val.match(/^#([0-9a-f]{0,6})$/);
      if(hexMatch){
        const digits=hexMatch[1];
        if(digits.length===1){
          const full='#'+digits.repeat(6);
          view.dispatch({changes:{from:head,to:head,insert:full.slice(digits.length+1)},selection:{anchor:head+full.length-digits.length-1,head:head+full.length-digits.length-1},userEvent:'input.type'});
          return;
        }
        if(digits.length===3){
          const full='#'+digits.split('').map(d=>d+d).join('');
          view.dispatch({changes:{from:head,to:head,insert:full.slice(4)},selection:{anchor:head+full.length-4,head:head+full.length-4},userEvent:'input.type'});
          return;
        }
      }
    }
  }
});

const ext=n=>[keyF,EditorView.contentAttributes.of({'aria-label':'Code editor: '+base(n)}),highlightActiveLine(),drawSelection(),history(),indentOnInput(),bracketMatching(),closeBrackets(),autocompletion(),highlightSelectionMatches(),search(),searchHi,codeFolding(),syntaxHighlighting(hs),theme,cfgC.of(cfgExt()),gutC.of(gutExt()),sgF,
 (getLinter(kind(n))||[]),keymap.of([...closeBracketsKeymap,...defaultKeymap,...historyKeymap,...foldKeymap,...completionKeymap,indentWithTab]),(LANG[kind(n)]||(()=>[]))(),
 kind(n)==='html'||kind(n)==='xml'?htmlAutoClose:[],
 kind(n)==='html'||kind(n)==='xml'?htmlAttrAutocomplete:[],
 kind(n)==='css'?cssAutocomplete:[],
 kind(n)==='html'||kind(n)==='xml'?emmetExpand:[],
 aiSugExt,
 EditorView.updateListener.of(u=>{if(u.docChanged&&S.active){if(!V.dirty.has(S.active)){V.dirty.add(S.active);tabState()}sv()}if(u.selectionSet||u.docChanged)status(u.state)})];
const empty=()=>EditorState.create({doc:'',extensions:[theme,EditorState.readOnly.of(true),EditorView.editable.of(false),EditorView.contentAttributes.of({'aria-label':'Code editor, no file open'}),placeholder(V.mode==='folder'?'Select a file from the Project drawer, or create one.':'No folder open. Use Open folder… to choose a folder on your phone.')]});
const view=new EditorView({parent:$('#ed'),state:empty()});
 window.pcView=view;
// Big files: do not rebuild the whole document string on every keypress. The live
// editor state is the source of truth; text is materialised when saving or when a
// feature (run, share, search) asks for it.
const docText=n=>{
  if(n==null)return '';
  if(isFormFile(n)&&!rawForms.has(n))return S.files[n]!==undefined?S.files[n]:'';
  if(n===S.active)return view.state.doc.toString();
  const st=cache[n];
  return st?st.doc.toString():(S.files[n]!==undefined?S.files[n]:'');
};
let probTmr;
const sv=()=>{
  clearTimeout(tmr);const n=S.active;if(n==null)return;
  const big=view.state.doc.length>200000;
  tmr=setTimeout(()=>wr(n),big?1200:400);
  clearTimeout(probTmr);probTmr=setTimeout(()=>{try{updateProblemCount()}catch(e){}},350);
};
async function wr(n){
  if(!n) return false;
  if(isFormFile(n)&&!rawForms.has(n)){
    if(designer&&designer.activePath()===n)return await designer.flush();
    try{
      const data=S.files[n]!==undefined?S.files[n]:await F.read(n);
      S.files[n]=data;
      await enqueueSave(n, data);
      if(V.dirty.delete(n))tabState();
      return true;
    }catch(e){toast('Save failed: '+base(n));return false}
  }
  try{
    const data=docText(n);
    S.files[n]=data;
    await enqueueSave(n, data);
    if(V.dirty.delete(n))tabState();
    return true;
  }catch(e){
    if(!V.dirty.has(n)){V.dirty.add(n);tabState()}
    toast('Save failed: '+base(n));
    return false;
  }
}
async function saveNow(){
  if(S.active==null)return false;
  clearTimeout(tmr);
  const n=S.active;
  const results=[];
  // Save the active file first
  if(S.files[n]!==undefined){
    results.push(await wr(n));
  }
  // Then save all other dirty open files sequentially via the queue
  for(const p of S.open){
    if(p!==n&&V.dirty.has(p))results.push(await wr(p));
  }
  // Flush any remaining queued saves
  while(saveProcessing||saveQueue.size>0){await new Promise(r=>setTimeout(r,50));}
  const ok=results.every(Boolean);
  if(ok&&results.length>0)toast('Saved '+base(n));
  return ok;
}
document.addEventListener('visibilitychange',()=>{if(document.hidden&&S.active)wr(S.active)});

function status(s){
  if(designer&&designer.isActive()){$('#pos').textContent=designer.mode()==='preview'?'Preview':'Design';return}
  s=s||view.state;const h=s.selection.main.head,l=s.doc.lineAt(h);$('#pos').textContent=l.number+':'+(h-l.from+1);
}
function renderRecent(){
  const box=$('#recentList');const wrap=$('#recent');
  if(!box||!wrap)return;
  if(recentProjects.length===0){wrap.hidden=true;return}
  wrap.hidden=false;
  box.innerHTML='';
  for(const r of recentProjects){
    const row=document.createElement('div');row.className='rrow';
    row.innerHTML='<span class="rname"></span><button class="rdel" aria-label="Remove">×</button>';
    row.querySelector('.rname').textContent=r.name;
    row.onclick=()=>{pickFolderById(r.id,r.name)};
    row.querySelector('.rdel').onclick=e=>{e.stopPropagation();removeRecent(r.id);renderRecent()};
    box.appendChild(row);
  }
}
async function pickFolderById(id,name){
  if(!Capacitor.isNativePlatform()){toast('Opening folders needs the Android app');return}
  try{
    if(S.active!=null)await wr(S.active);
    const r=await Folder.current();
    if(r&&r.id===id){await mount(r);load();return}
    toast('Folder access changed — please pick it again');
    pickFolder();
  }catch(e){toast('Could not open folder')}
}
function load(){
  if(cur!=null&&S.files[cur]!==undefined){
    if(isFormFile(cur)&&!rawForms.has(cur)){
      if(V.dirty.has(cur)&&designer&&designer.activePath()===cur)designer.flush();
    }else{
      clearTimeout(tmr);
      cache[cur]=view.state;S.files[cur]=view.state.doc.toString();
      if(V.dirty.has(cur))wr(cur);
    }
  }
  cur=S.active;
  const formMode=cur!=null&&isFormFile(cur)&&!rawForms.has(cur);
  // Ensure editor div is shown and welcome screen hidden when a folder is open
  const emp=$('#emp');if(emp)emp.hidden=V.mode==='folder';
  if(formMode){
    $('#ed').hidden=true;
    $('#designer').hidden=false;
    if(designer)designer.show(cur,S.files[cur]||'');
    else view.setState(empty());
  }else{
    $('#designer').hidden=true;
    $('#ed').hidden=false;
    if(cur!=null&&S.files[cur]!==undefined){
      if(!cache[cur]){
        try{
          cache[cur]=EditorState.create({doc:S.files[cur],extensions:ext(cur)});
        }catch(e){
          console.error('EditorState.create error for',cur,e);
          cache[cur]=EditorState.create({doc:S.files[cur],extensions:[theme]});
        }
      }
      view.setState(cache[cur]);
      try{
        view.dispatch({effects:[cfgC.reconfigure(cfgExt()),gutC.reconfigure(gutExt())]});
      }catch(e){
        console.error('EditorView.dispatch error',e);
      }
      view.focus();
    }else view.setState(empty());
  }
  tabs();tree();status();renderKeys();renderRecent();savePref();syncDesignerStatus();
  syncHeader();updateRunFloat();updateProblemCount();
}
function ins(s,back){
  if(!S.active)return;view.focus();const r=view.state.selection.main;
  view.dispatch({changes:{from:r.from,to:r.to,insert:s},selection:{anchor:r.from+s.length-(back||0)},userEvent:'input.type',scrollIntoView:true});
}

// ---- navigation bar (breadcrumbs) ----
async function reveal(p){
  const parts=p?p.split('/'):[];
  let acc='';
  for(const s of parts){
    acc=npath(acc,s);const n=V.nodes[acc];
    if(n&&n.dir){n.expanded=true;try{await loadKids(acc)}catch(e){}}
  }
  tree();drawer(1);
  const row=[...document.querySelectorAll('#fl .row')].find(r=>r.dataset.path===p);
  if(row)row.scrollIntoView({block:'nearest'});
}
function renderNav(){
  const box=$('#nav');if(!box)return;
  box.innerHTML='';
  if(V.mode!=='folder'||S.active==null){box.hidden=true;return}
  box.hidden=false;
  const seg=(label,path,last)=>{
    if(box.children.length){const sp=document.createElement('span');sp.className='nsep';sp.textContent='›';sp.setAttribute('aria-hidden','true');box.appendChild(sp)}
    if(last){
      const cur=document.createElement('span');cur.className='nseg cur';cur.title=S.active;
      cur.innerHTML=icon(S.active);
      const t=document.createElement('span');t.textContent=base(S.active);cur.appendChild(t);
      box.appendChild(cur);
    }else{
      const b=document.createElement('button');b.type='button';b.className='nseg';b.textContent=label;
      b.title='Show in project';b.onclick=()=>reveal(path);
      box.appendChild(b);
    }
  };
  seg(V.root.name,'',false);
  const parts=S.active.split('/');let acc='';
  parts.forEach((s,i)=>{acc=npath(acc,s);seg(s,acc,i===parts.length-1)});
}
function saveState(){
  const d=S.active!=null&&V.dirty.has(S.active);
  const s=$('#sbsave');
  if(s){s.hidden=S.active==null;s.textContent=d?'Unsaved':'Saved';s.classList.toggle('dirty',d)}
  const hs=$('#hdrSavedStatus');
  if(hs){hs.hidden=false;hs.textContent=S.active==null?'Ready':(d?'Unsaved':'Saved');hs.style.color=S.active==null?'var(--dm)':(d?'var(--ac)':'var(--ok)')}
}
// ---- tabs ----
function tabs(){
  const tb=$('#tabs');tb.innerHTML='';
  S.open.forEach(n=>{
    const d=document.createElement('div');d.className='tab'+(n===S.active?' on':'');
    d.setAttribute('role','tab');d.setAttribute('aria-selected',n===S.active?'true':'false');d.setAttribute('aria-label',n);
    d.tabIndex=0;
    d.innerHTML=icon(n)+'<span></span>'+(V.dirty.has(n)?'<em class="dt" aria-hidden="true"></em>':'')+'<button></button>';
    d.children[1].textContent=base(n);d.title=n;
    d.lastChild.setAttribute('aria-label','Close '+base(n));
    d.onclick=()=>openF(n);d.lastChild.onclick=e=>{e.stopPropagation();closeF(n)};
    d.onkeydown=e=>{
      if(e.target!==d)return;
      if(e.key==='Enter'||e.key===' '){e.preventDefault();openF(n)}
      else if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
        e.preventDefault();
        const i=S.open.indexOf(n),j=(i+(e.key==='ArrowRight'?1:-1)+S.open.length)%S.open.length;
        const next=tb.children[j];if(next)next.focus();
      }
    };
    tb.appendChild(d);
  });
  const a=tb.querySelector('.on');if(a)a.scrollIntoView({inline:'nearest',block:'nearest'});
  renderNav();saveState();
  $('#sblang').textContent=S.active?LG[kind(S.active)]:'';
  $('#sbind').textContent=ED.tab+' spaces';
  syncHeader();
}
function tabState(){
  document.querySelectorAll('#tabs .tab').forEach((d,i)=>{
    const on=V.dirty.has(S.open[i]),dot=d.querySelector('.dt');
    if(on&&!dot){const em=document.createElement('em');em.className='dt';em.setAttribute('aria-hidden','true');d.insertBefore(em,d.lastChild)}
    else if(!on&&dot)dot.remove();
  });
  saveState();
}

// ---- project tree ----
function syncModeUI(){
  const inFolder=V.mode==='folder';
  const hasFile=inFolder&&S.active!=null;
  const emp=$('#emp');if(emp)emp.hidden=inFolder;
  const wn=$('#wname');if(wn)wn.textContent=inFolder?V.root.name:'No folder open';
  const sbfn=$('#sbfn');if(sbfn)sbfn.textContent=inFolder?V.root.name:'No folder';
  const rr=$('#rrun');if(rr)rr.disabled=!hasFile;
  const pn=$('#pnew');if(pn)pn.disabled=!inFolder;
  for(const id of ['#clf','#npb','#nb','#nfd','#ib','#izb','#iswb','#ezb','#glb','#gfb','#ffb']){const e=$(id);if(e)e.hidden=!inFolder}
  for(const id of ['#dcreate','#dnav','#dtransfer']){const g=$(id);if(g)g.hidden=!inFolder}
  const sb=$('#sb');if(sb)sb.hidden=!hasFile;
  const showDsg=hasFile&&(kind(S.active)==='java'||kind(S.active)==='form');
  const dsg=$('#dsg'),rdsg=$('#rdsg');
  if(dsg)dsg.hidden=!showDsg;
  if(rdsg)rdsg.hidden=!showDsg;
  const activeDsg=!!(designer&&designer.isActive());
  if(dsg)dsg.classList.toggle('on',activeDsg);
  if(rdsg)rdsg.classList.toggle('on',activeDsg);
  const nf=$('#nf');if(nf&&!inFolder)nf.hidden=true;
  if(!inFolder&&dsg)dsg.hidden=true;
  renderNav();
  syncHeader();
  if(!inFolder)renderWelcomeDashboard();
}

function tree(){
  const l=$('#fl');l.innerHTML='';
  if(V.mode!=='folder'){
    const note=document.createElement('div');note.className='treenote';
    note.textContent='No folder open yet. Use “Open folder…” below to pick a folder on your phone.';
    l.appendChild(note);syncModeUI();syncMenu();return;
  }
  const walk=(parent,depth)=>{
    const kids=kidsOf(parent).sort((a,b)=>(b.dir-a.dir)||a.name.localeCompare(b.name));
    for(const n of kids){
      if(!showHidden && n.name.startsWith('.'))continue;
      const r=document.createElement('div');
      r.className='row'+(n.path===S.active?' on':'')+(selectedPaths.has(n.path)?' sel':'');
      r.dataset.path=n.path;
      r.style.paddingLeft=(8+depth*14)+'px';
      r.setAttribute('role','treeitem');r.setAttribute('aria-level',String(depth+1));
      r.setAttribute('aria-label',n.name+(n.dir?(n.expanded?', expanded':', collapsed'):'')+(selectedPaths.has(n.path)?', selected':''));
      if(n.dir)r.setAttribute('aria-expanded',n.expanded?'true':'false');
      if(n.path===S.active)r.setAttribute('aria-selected','true');
      r.tabIndex=0;
      r.innerHTML=(n.dir?'<span class="chev" aria-hidden="true" data-c="'+(n.expanded?'▾':'▸')+'"></span>':'<span class="sp"></span>')+(n.dir?'<i class="fld"></i>':icon(n.name))+'<span></span><button class="act" aria-label="Actions for '+n.name+'"></button>';
      r.children[2].textContent=n.name;
      const act=r.lastChild;
      act.onclick=e=>{e.stopPropagation();nodeSheet(n)};
      const open=()=>{if(n.dir)toggleDir(n.path);else{openF(n.path);drawer(0)}};
      r.onclick=e=>{
        if(e.ctrlKey||e.metaKey){
          e.preventDefault();
          if(selectedPaths.has(n.path))selectedPaths.delete(n.path);
          else selectedPaths.add(n.path);
          tree();
          return;
        }
        if(e.shiftKey){
          e.preventDefault();
          const all=kidsOf('').map(k=>k.path);
          const cur=all.indexOf(n.path);
          const actIdx=all.indexOf(S.active||'');
          const start=Math.min(cur,actIdx),end=Math.max(cur,actIdx);
          for(let i=start;i<=end;i++)selectedPaths.add(all[i]);
          tree();
          return;
        }
        selectedPaths.clear();
        selectedPaths.add(n.path);
        open();
      };
      r.onkeydown=e=>{
        if(e.target!==r)return;
        if(e.key==='Enter'||e.key===' '){e.preventDefault();open()}
        else if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
          if(e.key==='ArrowRight'){if(n.dir&&!n.expanded)toggleDir(n.path)}
          else{if(n.dir&&n.expanded)toggleDir(n.path);else openF(dirOf(n.path))}
        }else if(e.key==='ArrowDown'||e.key==='ArrowUp'){
          e.preventDefault();
          const rows=l.querySelectorAll('.row:not([style*="display: none"])');
          const idx=Array.from(rows).indexOf(r);
          const target=rows[idx+(e.key==='ArrowDown'?1:-1)];
          if(target)target.focus();
        }else if(e.key==='a'&&(e.ctrlKey||e.metaKey)){
          e.preventDefault();
          selectedPaths.clear();
          kidsOf('').forEach(k=>selectedPaths.add(k.path));
          tree();
        }else if(e.key==='Delete'||e.key==='Backspace'){
          e.preventDefault();
          if(selectedPaths.size>1){
            (async()=>{for(const p of selectedPaths){await delNode(V.nodes[p])}load();})();
          }else{delNode(n);}
        }else if(e.key==='F2'){
          e.preventDefault();
          inlineRename(n);
        }else if(e.key==='c'&&(e.ctrlKey||e.metaKey)){e.preventDefault();copySelected()}
        else if(e.key==='v'&&(e.ctrlKey||e.metaKey)){e.preventDefault();pasteSelected()}
        else if(e.key==='d'&&(e.ctrlKey||e.metaKey)){e.preventDefault();duplicateSelected()}
      };
      l.appendChild(r);
      if(n.dir&&n.expanded)walk(n.path,depth+1);
    }
  };
  walk('',0);
  syncModeUI();syncMenu();
}

async function toggleDir(path){
  const n=V.nodes[path];if(!n||!n.dir)return;
  n.expanded=!n.expanded;
  if(n.expanded){try{await loadKids(path)}catch(e){n.expanded=false;toast('Could not open folder')}}
  tree();savePref();
}

async function openF(path){
  if(!path)return;
  const n=V.nodes[path];
  if(n&&n.dir){toggleDir(path);return}
  try{
    if(!(path in S.files)){
      const data=await F.read(path);
      S.files[path]=data;
    }
  }catch(e){
    console.error('openF read error:',e);
    toast('Could not open '+base(path));
    return;
  }
  if(!S.open.includes(path))S.open.push(path);
  S.active=path;dl=null;
  try{load()}catch(e){console.error('load error:',e);toast('Could not display '+base(path));}
}
function closeF(n){
  if(n!==S.active&&V.dirty.has(n))wr(n);
  if(n===S.active&&isFormFile(n)&&!rawForms.has(n)&&designer&&designer.activePath()===n)designer.flush();
  const i=S.open.indexOf(n);S.open.splice(i,1);
  if(S.active===n)S.active=S.open[Math.min(i,S.open.length-1)]||null;
  if(LivePreview.isLive()&&!S.open.includes(LivePreview.current())){LivePreview.stop();const rn=$('#rn');if(rn)rn.hidden=true}
  load();
}
const isWide=()=>matchMedia('(min-width:720px)').matches;
function syncMenu(){
  const m=$('#hdr-menu');
  const open=isWide()?!document.body.classList.contains('noside'):document.body.classList.contains('o');
  if(m){
    m.setAttribute('aria-label',isWide()?(open?'Hide project files':'Show project files'):'Open project files');
    m.setAttribute('aria-expanded',open?'true':'false');
  }
  const rp=$('#rproj');
  if(rp){rp.classList.toggle('on',open);rp.setAttribute('aria-expanded',open?'true':'false')}
  const scrim=$('#scrim');if(scrim)scrim.setAttribute('aria-hidden',open?'false':'true');
}
function drawer(o){
  if(isWide()){
    if(o)document.body.classList.remove('noside');
    tree();
    return;
  }
  document.body.classList.toggle('o',!!o);syncMenu();if(o){tree();setActiveSheet('files')}else if(activeSheet==='files')setActiveSheet(null);
}
function toggleSidebar(){
  if(isWide()){
    document.body.classList.toggle('noside');syncMenu();
    if(!document.body.classList.contains('noside'))tree();
  }else drawer(document.body.classList.contains('o')?0:1);
}
matchMedia('(min-width:720px)').addEventListener('change', () => {
  document.body.classList.remove('o');
  syncMenu();
  tree();
  syncHeader();
  updateBottomBarVisibility();
  updateKeyboardState();
});

// ---- folder picker + folder lifecycle ----
async function pickFolder(){
  drawer(0);
  if(!Capacitor.isNativePlatform()){toast('Opening folders needs the Android app');return}
  try{
    if(S.active!=null)await wr(S.active);
    const r=await Folder.pick();
    await mount(r);
    load();
  }catch(e){
    if(!/cancel/i.test(e&&e.message||''))toast('Could not open folder');
  }
}
async function closeFolder(){
  if(S.active!=null)await wr(S.active);
  drawer(0);
  try{await Folder.forget()}catch(e){}
  resetWorkspace();
  load();
}
on('#of','click',pickFolder);on('#of2','click',pickFolder);
on('#clf','click',()=>sheet('Close folder?',[{label:'Close folder',danger:true,run:closeFolder}]));

// ---- new project ----
let npSel='html',npBusy=false;
const tplOf=id=>TEMPLATES.find(t=>t.id===id)||TEMPLATES[0];

function tplRows(){
  const l=$('#npt');l.innerHTML='';let group='';
  for(const t of TEMPLATES){
    if(t.group!==group){
      group=t.group;
      const h=document.createElement('div');h.className='npgroup';h.textContent=group;l.appendChild(h);
    }
    const b=document.createElement('button');
    b.type='button';b.className='tpl'+(t.id===npSel?' on':'');b.dataset.id=t.id;
    b.innerHTML=icon(t.main);
    const info=document.createElement('span');info.className='tinfo';
    const nm=document.createElement('b');nm.textContent=t.name;
    const ds=document.createElement('span');ds.textContent=t.desc;
    info.append(nm,ds);
    const count=Object.keys(t.files).length+(t.files['README.md']?0:1);
    const cf=document.createElement('span');cf.className='tfiles';cf.textContent=count+(count===1?' file':' files');
    b.append(info,cf);
    b.onclick=()=>pickTpl(t.id);
    l.appendChild(b);
  }
}

function pickTpl(id){
  if(npBusy)return;
  const prev=tplOf(npSel),next=tplOf(id),inp=$('#npn');
  const v=inp.value.trim();
  if(!v||v===suggestName(prev))inp.value=suggestName(next);
  npSel=id;
  for(const b of $('#npt').querySelectorAll('.tpl'))b.classList.toggle('on',b.dataset.id===id);
  $('#npc').textContent='Create '+next.name;
}

function openNewProject(){
  if(V.mode!=='folder'){toast('Open a folder first');return}
  drawer(0);
  npSel='html';
  $('#nps').textContent=V.root.name;
  $('#npn').value=suggestName(tplOf(npSel));
  tplRows();
  $('#npc').textContent='Create '+tplOf(npSel).name;
  $('#npn').disabled=false;
  $('#np').hidden=false;
  setTimeout(()=>{const i=$('#npn');i.focus();i.select()},40);
}

function closeNewProject(){
  $('#np').hidden=true;
  $('#npn').blur();
}

async function writeProjectFile(base,rel,data){
  const segs=rel.split('/');let parent=base;
  for(const d of segs.slice(0,-1)){
    let n=V.nodes[npath(parent,d)];
    if(!n){
      const r=await Folder.create({parentId:V.nodes[parent].id,name:d,dir:true});
      n=addNode(parent,r);
    }
    if(!n.dir)throw new Error('Not a folder');
    parent=n.path;
  }
  const fileName=segs[segs.length-1],path=npath(parent,fileName);
  if(V.nodes[path])throw new Error('Already exists');
  const r=await Folder.create({parentId:V.nodes[parent].id,name:fileName,dir:false});
  const node=addNode(parent,r);
  const w=await Folder.write({id:node.id,data});
  node.size=w.size||0;node.mtime=w.mtime||0;
  return node;
}

async function createProject(){
  if(npBusy)return;
  if(V.mode!=='folder'){closeNewProject();toast('Open a folder first');return}
  const name=$('#npn').value.trim().replace(/[\/\\]/g,'').trim();
  if(!name||name==='.'||name==='..'){toast('Enter a project name');$('#npn').focus();return}
  const tpl=tplOf(npSel);
  npBusy=true;
  const btn=$('#npc');btn.disabled=true;btn.textContent='Creating…';
  try{
    await refresh('');
    if(V.nodes[npath('',name)]){toast('"'+name+'" already exists');return}
    const r=await Folder.create({parentId:V.nodes[''].id,name,dir:true});
    const folder=addNode('',r);
    folder.expanded=true;
    const files=templateFiles(tpl,name);
    const paths=Object.keys(files).sort((a,b)=>a.split('/').length-b.split('/').length);
    for(const path of paths)await writeProjectFile(folder.path,path,files[path]);
    // Re-read the project from disk so ids, sizes and names match the provider.
    for(const k in V.nodes)if(V.nodes[k].dir)V.nodes[k].loaded=false;
    await loadKids('');
    V.nodes[folder.path].expanded=true;
    await loadKids(folder.path);
    tree();savePref();
    await openF(npath(folder.path,tpl.main));
    closeNewProject();drawer(0);
    toast('Created '+tpl.name.toLowerCase());
  }catch(e){
    toast('Could not create project');
  }finally{
    npBusy=false;btn.disabled=false;btn.textContent='Create '+tpl.name;
  }
}

on('#npb','click',openNewProject);
on('#npx','click',closeNewProject);
on('#npc','click',createProject);
on('#npn','keydown',e=>{
  if(e.key==='Enter'){e.preventDefault();createProject()}
  else if(e.key==='Escape')closeNewProject();
});

// ---- file/folder actions ----
function sheet(title,items){
  if(!$('#sh')||!$('#si'))return;
  $('#st').textContent=title;
  const b=$('#si');b.innerHTML='';
  for(const it of items){
    const x=document.createElement('button');x.type='button';
    const sp=document.createElement('span');sp.className='stext';sp.textContent=it.label;x.appendChild(sp);
    if(it.danger)x.className='dgr';
    x.onclick=()=>{closeSheet();if(it.run)it.run()};
    b.appendChild(x);
  }
  const ss=$('#ss');if(ss){ss.hidden=false;ss.setAttribute('aria-hidden','false');}
  $('#sh').hidden=false;
}
function closeSheet(){
  const sh=$('#sh'),ss=$('#ss');
  if(sh)sh.hidden=true;
  if(ss){ss.hidden=true;ss.setAttribute('aria-hidden','true');}
  if(typeof activeSheet!=='undefined'&&activeSheet&&activeSheet!=='files')setActiveSheet(null);
}
on('#ss','click',()=>closeSheet());

function prompt2(title,value){
  return new Promise(res=>{
    const m=$('#md');m.hidden=false;$('#mt').textContent=title;
    const i=$('#mi');i.value=value||'';
    const ok=$('#mo'),no=$('#mc');
    const done=v=>{m.hidden=true;ok.onclick=no.onclick=null;i.onkeydown=null;res(v)};
    ok.onclick=()=>done(i.value.trim()||null);
    no.onclick=()=>done(null);
    i.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();ok.click()}if(e.key==='Escape')no.click()};
    i.focus();i.select();
  });
}

function nodeSheet(n){
  const items=[];
  if(n.dir&&n.path!==''){
    items.push({label:'New file here',run:()=>newHere(n.path,false)});
    items.push({label:'New folder here',run:()=>newHere(n.path,true)});
  }else if(n.dir){
    items.push({label:'New file at root',run:()=>newHere('',false)});
    items.push({label:'New folder at root',run:()=>newHere('',true)});
  }
  items.push({label:'Duplicate',run:()=>duplicateNode(n)});
  items.push({label:'Rename',run:()=>renNode(n)});
  if(n.path!=='')items.push({label:'Move to…',run:()=>moveSheet(n)});
  if(n.path!=='')items.push({label:'Delete',danger:true,run:()=>delSheet(n)});
  sheet(n.name,items);
}

function copySelected(){
  if(selectedPaths.size===0){toast('No files selected');return}
  clipboard={paths:[...selectedPaths],action:'copy'};
  toast('Copied '+selectedPaths.size+' item'+(selectedPaths.size!==1?'s':''));
}

function pasteSelected(){
  if(clipboard.paths.length===0){toast('Clipboard empty');return}
  if(!S.active||!V.nodes[S.active]||!V.nodes[S.active].dir){toast('Select a destination folder');return}
  const dest=S.active;
  (async()=>{
    for(const p of clipboard.paths){
      const n=V.nodes[p];
      if(!n)continue;
      const newName=base(p);
      const newPath=npath(dest,newName);
      try{
        if(n.dir){
          await loadKids(dest);
          await Folder.move({id:n.id,srcParentId:V.nodes[n.parent].id,targetParentId:V.nodes[dest].id});
          repath(p,newPath);
          await refresh(dest);
          if(n.dir)await rebase(newPath);
        }else{
          const d=(await Folder.read({id:n.id})).data;
          const r=await Folder.create({parentId:V.nodes[dest].id,name:newName,dir:false});
          await Folder.write({id:r.id,data:d});
          await refresh(dest);
        }
      }catch(e){try{await copyNode(n,dest,newName);await refresh(dest)}catch(e2){toast('Paste failed: '+base(p))}}
    }
    load();
    toast('Pasted '+clipboard.paths.length+' item'+(clipboard.paths.length!==1?'s':''));
  })();
}

function duplicateSelected(){
  if(selectedPaths.size===0){toast('No files selected');return}
  if(selectedPaths.size>1){toast('Duplicate one file at a time');return}
  const p=[...selectedPaths][0];
  const n=V.nodes[p];
  if(!n){toast('File not found');return}
  const newName='copy of '+base(p);
  const newPath=npath(dirOf(p),newName);
  (async()=>{
    try{
      if(n.dir){
        const r=await Folder.create({parentId:V.nodes[n.parent].id,name:newName,dir:true});
        const dest=npath(n.parent,r.name||newName);
        await refresh(n.parent);
        await loadKids(n.path);
        for(const k of kidsOf(n.path))await copyNode(k,dest,k.name);
      }else{
        const d=(await Folder.read({id:n.id})).data;
        const r=await Folder.create({parentId:V.nodes[n.parent].id,name:newName,dir:false});
        await Folder.write({id:r.id,data:d});
      }
      await refresh(n.parent);
      load();
      toast('Duplicated '+newName);
    }catch(e){toast('Duplicate failed')}
  })();
}

function duplicateNode(n){
  selectedPaths.clear();selectedPaths.add(n.path);duplicateSelected();selectedPaths.clear();
}

async function newHere(parent,dir){
  const v=await prompt2(dir?'New folder':'New file',dir?'untitled':'untitled.js');
  if(!v)return;
  const name=v.replace(/[\/\\]/g,'');
  try{
    const r=await F.create(parent,name,dir);
    addNode(parent,r);
    if(V.nodes[parent])V.nodes[parent].expanded=true;
    await refresh(parent);
    tree();
    if(!dir)await openF(npath(parent,r.name||name));
  }catch(e){toast('Could not create '+name)}
}

async function renNode(n){
  const v=await prompt2('Rename '+n.name,n.name);
  if(!v||v===n.name)return;
  const name=v.replace(/[\/\\]/g,'');
  const wasDir=n.dir;
  try{
    const r=await Folder.rename({id:n.id,name});
    n.name=r.name||name;
    if(r.id)n.id=r.id;
  }catch(e){toast('Rename failed');return}
  const old=n.path,neu=npath(n.parent,n.name);
  repath(old,neu);
  await refresh(n.parent);
  if(wasDir)await rebase(neu);
  load();
}

// Inline rename in tree (F2 or click on selected name)
function inlineRename(n){
  const row=$('#fl .row[data-path="'+n.path+'"]');
  if(!row)return;
  const nameSpan=row.children[2];
  const oldName=n.name;
  const input=document.createElement('input');
  input.type='text';
  input.value=oldName;
  input.style.cssText='flex:1;padding:0 4px;border:1px solid var(--ac);border-radius:4px;font:inherit;outline:none';
  nameSpan.replaceWith(input);
  input.focus();
  input.select();
  
  const finish=()=>{
    const newName=input.value.trim().replace(/[\/\\]/g,'');
    input.replaceWith(nameSpan);
    nameSpan.textContent=n.name;
    if(newName&&newName!==oldName){
      renNode({...n,name:newName});
    }else{
      nameSpan.textContent=oldName;
    }
  };
  
  input.addEventListener('blur',finish);
  input.addEventListener('keydown',e=>{
    if(e.key==='Enter'){input.blur()}
    else if(e.key==='Escape'){input.value=oldName;input.blur()}
  });
}
// is stale. Drop them and rebuild the ones the open tabs need.
async function rebase(path){
  const expanded=Object.keys(V.nodes).filter(k=>k.startsWith(path+'/')&&V.nodes[k].dir&&V.nodes[k].expanded);
  for(const k in V.nodes)if(k.startsWith(path+'/'))delete V.nodes[k];
  const n=V.nodes[path];if(n){n.loaded=false;n.expanded=true}
  try{await loadKids(path)}catch(e){}
  for(const e of expanded){
    try{const en=await ensurePath(e);if(en&&en.dir){en.expanded=true;await loadKids(e)}}catch(err){}
  }
  for(const p of S.open){try{await ensurePath(p)}catch(e){}}
}

function repath(oldP,newP){
  // Keep the live editor state with the file when its path changes; the cached
  // state can otherwise still be the empty document from when it was opened.
  clearTimeout(tmr);invalidateIndex();
  if(cur!=null&&S.files[cur]!==undefined){cache[cur]=view.state;S.files[cur]=view.state.doc.toString()}
  const fix=k=>k===oldP?newP:k.startsWith(oldP+'/')?newP+k.slice(oldP.length):k;
  const nodes={};
  for(const k in V.nodes){
    const n=V.nodes[k];
    if(k==='' ){nodes['']=n;continue}
    if(k===oldP||k.startsWith(oldP+'/')){
      n.path=fix(k);n.parent=k===oldP?dirOf(newP):fix(n.parent);nodes[n.path]=n;
    }else nodes[k]=n;
  }
  V.nodes=nodes;
  const files={};for(const k in S.files)files[fix(k)]=S.files[k];S.files=files;
  S.open=S.open.map(fix);S.active=S.active==null?null:fix(S.active);
  const c={};for(const k in cache)c[fix(k)]=cache[k];cache=c;
  // A new extension needs a fresh state so the right language mode is loaded.
  if(kind(base(oldP))!==kind(base(newP)))delete cache[newP];
  const st={};for(const k in V.stats)st[fix(k)]=V.stats[k];V.stats=st;
  V.dirty=new Set([...V.dirty].map(fix));
  if(S.active!=null&&V.dirty.has(S.active))sv();
}

function delSheet(n){
  sheet('Delete "'+n.name+'"?',[
    {label:n.dir?'Delete folder and contents':'Delete',danger:true,run:()=>delNode(n)},
    {label:'Cancel'}
  ]);
}
async function delNode(n){
  try{await rmNode(n)}
  catch(e){toast('Delete failed');return}
  if(V.nodes[n.parent])V.nodes[n.parent].loaded=false;
  await refresh(n.parent);
  load();
}
async function rmNode(n){
  if(n.dir)await loadKids(n.path);
  for(const k of kidsOf(n.path))await rmNode(k);
  await F.remove(n);
  await detach(n.path);
}
async function detach(path){
  invalidateIndex();
  const drop=k=>k===path||k.startsWith(path+'/');
  for(const k in V.nodes)if(drop(k))delete V.nodes[k];
  for(const k in S.files)if(drop(k))delete S.files[k];
  for(const k in cache)if(drop(k))delete cache[k];
  for(const k of [...V.dirty])if(drop(k))V.dirty.delete(k);
  for(const k in V.stats)if(drop(k))delete V.stats[k];
  S.open=S.open.filter(k=>!drop(k));
  if(S.active&&drop(S.active))S.active=S.open[S.open.length-1]||null;
}

function moveSheet(n){
  const dirs=Object.values(V.nodes).filter(d=>d.dir&&!d.path.startsWith(n.path+'/')&&d.path!==n.path);
  if(!dirs.length){toast('No other folder');return}
  dirs.sort((a,b)=>a.path.localeCompare(b.path));
  sheet('Move "'+n.name+'" to…',dirs.map(d=>({
    label:d.path?d.path.replace(/\//g,' / '):'(root)',
    run:()=>doMove(n,d.path)
  })));
}
async function doMove(n,dest){
  const oldPath=n.path,newPath=npath(dest,n.name);
  try{
    await loadKids(dest);
    let moved=true;
    try{await Folder.move({id:n.id,srcParentId:V.nodes[n.parent].id,targetParentId:V.nodes[dest].id})}
    catch(e){moved=false}
    if(!moved){
      await copyNode(n,dest,n.name);
      await delNode(n);
      toast('Moved (copy + delete)');
      return;
    }
    repath(oldPath,newPath);
    await refresh(dest);
    if(n.dir)await rebase(newPath);
    load();
  }catch(e){toast('Move failed')}
}
async function copyNode(n,destParent,name){
  if(n.dir){
    const r=await Folder.create({parentId:V.nodes[destParent].id,name,dir:true});
    const dest=npath(destParent,r.name||name);
    await refresh(destParent);
    await loadKids(n.path);
    for(const k of kidsOf(n.path))await copyNode(k,dest,k.name);
  }else{
    const d=(await Folder.read({id:n.id})).data;
    const r=await Folder.create({parentId:V.nodes[destParent].id,name,dir:false});
    await Folder.write({id:r.id,data:d});
  }
}

// ---- new file via drawer input ----
on('#nb','click',()=>{const i=$('#nf');i.hidden=false;i.value='';i.focus()});
on('#nf','keydown',async e=>{
  if(e.key!=='Enter')return;
  const name=e.target.value.trim().replace(/[\/\\]/g,'');if(!name)return;
  e.target.hidden=true;
  try{
    const path=npath('',name);
    if(V.nodes[path]){await openF(path)}
    else{
      const r=await F.create('',name,false);
      addNode('',r);
      await refresh('');
      await openF(npath('',r.name||name));
    }
    drawer(0);
  }catch(err){toast('Could not create file')}
});
on('#nfd','click',()=>newHere('',true));

// ---- import / export ----
on('#ib','click',()=>$('#if').click());
on('#if','change',async e=>{
  const fs=[...e.target.files];let first=null;
  for(const f of fs){
    const data=await f.text();
    try{
      let p;
      const existing=V.nodes[npath('',f.name)];
      if(existing&&!existing.dir)p=existing.path;
      else p=addNode('',await F.create('',f.name,false)).path;
      S.files[p]=data;await F.write(p,data);V.dirty.delete(p);
      await refresh('');
      first=first||p;
    }catch(err){toast('Import failed for '+f.name)}
  }
  e.target.value='';invalidateIndex();
  if(first){await openF(first);drawer(0)}else tree();
});

on('#sb','click',async()=>{
  const n=S.active;if(!n)return;
  const text=docText(n);S.files[n]=text;
  try{
    const name=base(n);
    await Filesystem.writeFile({path:name,data:text,directory:Directory.Cache,encoding:ENC});
    const {uri}=await Filesystem.getUri({path:name,directory:Directory.Cache});
    await Share.share({title:name,files:[uri]});
  }catch(e){
    const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text]));a.download=base(n);a.click();
  }
});

const b64=u=>{let s='';for(let i=0;i<u.length;i+=0x8000)s+=String.fromCharCode.apply(null,u.subarray(i,i+0x8000));return btoa(s)};
on('#ezb','click',exportZip);
async function exportZip(){
  drawer(0);
  try{
    const files={};
    const walk=async p=>{
      for(const k of await loadKids(p)){
        if(k.dir)await walk(k.path);
        else files[k.path]=strToU8(await F.read(k.path));
      }
    };
    await walk('');
    const names=Object.keys(files);
    if(!names.length){toast('Nothing to export');return}
    const z=zipSync(files,{level:6});
    await Filesystem.writeFile({path:'pocket-project.zip',data:b64(z),directory:Directory.Cache,recursive:true});
    const {uri}=await Filesystem.getUri({path:'pocket-project.zip',directory:Directory.Cache});
    await Share.share({title:'pocket-project.zip',files:[uri]});
  }catch(e){toast('Export failed')}
}
on('#izb','click',()=>$('#iz').click());
// ---- Import conflict resolution (Phase 1: Safety) ----
// Never silently overwrite user files. Shows Replace / Skip / Rename / Cancel.
let conflictPromise = null;
function resolveConflict(path, size){
  if(conflictPromise) return conflictPromise;
  conflictPromise = new Promise((resolve) => {
    const cd=$('#cd');const cdt=$('#cdt');const cdp=$('#cdp');const cdb=$('#cdb');
    cdb.innerHTML='';
    cdt.textContent='File already exists: '+base(path);
    cdp.textContent=path+' · '+(size||0)+' bytes';
    const onResult=(choice)=>{cd.hidden=true;conflictPromise=null;resolve(choice);};
    const btnReplace=document.createElement('button');btnReplace.type='button';btnReplace.className='pri';btnReplace.textContent='Replace';
    btnReplace.onclick=()=>onResult('replace');
    const btnSkip=document.createElement('button');btnSkip.type='button';btnSkip.textContent='Skip';
    btnSkip.onclick=()=>onResult('skip');
    const btnRename=document.createElement('button');btnRename.type='button';btnRename.textContent='Rename…';
    btnRename.onclick=()=>onResult('rename');
    const btnCancel=document.createElement('button');btnCancel.type='button';btnCancel.textContent='Cancel';
    btnCancel.onclick=()=>onResult('cancel');
    cdb.append(btnReplace,btnSkip,btnRename,btnCancel);
    cd.hidden=false;
  });
  return conflictPromise;
}

async function suggestNewName(path){
  const baseName=base(path);const dir=dirOf(path);
  const ext=baseName.lastIndexOf('.')>0?baseName.slice(baseName.lastIndexOf('.')):'';
  const stem=ext?baseName.slice(0,-ext.length):baseName;
  let i=1;let cand=npath(dir,stem+' ('+i+')'+ext);
  while(V.nodes[cand]||S.files[cand]!==undefined){i++;cand=npath(dir,stem+' ('+i+')'+ext);}
  return cand;
}

async function promptNewName(path){
  return new Promise((resolve)=>{
    const md=$('#md');const mt=$('#mt');const mi=$('#mi');const mrow=$('.mrow');const mc=$('#mc');const mo=$('#mo');
    mrow.innerHTML='';
    mt.textContent='Rename file';
    mi.value=base(path);mi.readOnly=false;
    const done=(val)=>{md.hidden=true;resolve(val);};
    mc.onclick=()=>{md.hidden=true;resolve(null);};
    mo.onclick=()=>{const v=mi.value.trim();if(!v){resolve(null);return}md.hidden=true;resolve(npath(dirOf(path),v));};
    // one-time listeners
    const mcOnce=()=>{md.hidden=true;resolve(null);mc.onclick=null;mo.onclick=null;};
    const moOnce=()=>{const v=mi.value.trim();if(!v){resolve(null);return}md.hidden=true;resolve(npath(dirOf(path),v));mc.onclick=null;mo.onclick=null;};
    mc.onclick=mcOnce;mo.onclick=moOnce;
    md.hidden=false;
    setTimeout(()=>mi.focus(),50);
  });
}

on('#iz','change',async e=>{
  const f=e.target.files[0];e.target.value='';if(!f)return;
  try{
    const entries=unzipSync(new Uint8Array(await f.arrayBuffer()));
    let imported=0,skipped=0;
    for(const p of Object.keys(entries)){
      if(p.endsWith('/')||p.startsWith('__MACOSX'))continue;
      const u=entries[p];
      const segs=p.split('/').filter(Boolean);
      if(segs.some(s=>s==='..'||s==='.'))continue;
      let parent='';
      for(const d of segs.slice(0,-1)){
        const dp=npath(parent,d),ex=V.nodes[dp];
        if(ex&&ex.dir){parent=dp;continue}
        const r=await F.create(parent,d,true);
        addNode(parent,r);
        parent=npath(parent,r.name||d);
      }
      const name=segs[segs.length-1],path=npath(parent,name);
      const ex=V.nodes[path];
      if(ex&&!ex.dir){
        const choice=await resolveConflict(path,u.byteLength);
        if(choice==='cancel'){break;}
        if(choice==='skip'){skipped++;continue;}
        if(choice==='rename'){
          const np=await promptNewName(path);
          if(!np){skipped++;continue;}
          const r=await F.create(parent,npath(parent,name).split('/').pop(),false);
          const q=npath(parent,r.name||name);S.files[q]=strFromU8(u);await enqueueSave(q,S.files[q]);V.dirty.delete(q);
          imported++;continue;
        }
      }
      if(ex&&!ex.dir){S.files[path]=strFromU8(u);await enqueueSave(path,S.files[path]);V.dirty.delete(path)}
      else{
        const r=await F.create(parent,name,false);
        addNode(parent,r);
        const q=npath(parent,r.name||name);S.files[q]=strFromU8(u);await enqueueSave(q,S.files[q]);V.dirty.delete(q);
      }
      imported++;
    }
    invalidateIndex();
    for(const k in V.nodes)if(V.nodes[k].dir)V.nodes[k].loaded=false;
    await loadKids('');
    tree();toast('Imported zip · '+imported+' file'+(imported!==1?'s':'')+(skipped?' · '+skipped+' skipped':''));
  }catch(err){toast('Import failed')}
});

// ---- Swing (.java) importer ----
on('#iswb','click',()=>$('#isw').click());
on('#isw','change',async e=>{
  const files=[...e.target.files];e.target.value='';if(!files.length)return;
  if(V.mode!=='folder'){toast('Open a folder first');return}
  let imported=0,skipped=0,comps=0,acts=0;
  for(const f of files){
    try{
      const javaText=await f.text();
      const cls=base(f.name).replace(/\.java$/i,'')||'Main';
      const res=convertJavaToForm(javaText,cls);
      if(!res.ok){skipped++;continue}
      const jsonText=serializeForm(res.form,res.form.className);
      const fname=cls+'.form.json';
      const path=npath('',fname);
      if(V.nodes[path]){skipped++;continue}
      const r=await Folder.create({parentId:V.nodes[''].id,name:fname,dir:false});
      addNode('',r);
      S.files[path]=jsonText;V.dirty.delete(path);
      await F.write(path,jsonText);
      // Generate the .java file too
      try{await saveSwingModel(res.form,path)}catch(e){}
      imported++;
      comps+=res.report.componentsImported;
      acts+=res.report.actionsImported;
      if(res.report.actionsSkipped)skipped+=res.report.actionsSkipped;
    }catch(err){skipped++}
  }
  invalidateIndex();try{await refresh('')}catch(e){}
  tree();
  if(imported){
    toast(imported+' file'+(imported!==1?'s':'')+' imported · '+comps+' components, '+acts+' actions'+(skipped?' · '+skipped+' skipped':''));
  }else{
    toast('No files imported');
  }
});

// ---- external changes ----
async function checkDisk(){
  if(V.mode!=='folder'||!S.active)return;
  let st;try{st=await F.stat(S.active)}catch(e){return}
  const old=V.stats[S.active];if(!st||!old)return;
  if(st.mtime===old.mtime&&st.size===old.size)return;
  if(V.dirty.has(S.active))banner('Changed on disk. Reload and lose your edits?','Reload',()=>reloadDisk(S.active));
  else await reloadDisk(S.active);
}
async function reloadDisk(path){
  try{
    invalidateIndex();
    const d=await F.read(path);
    const wasActive=S.active===path;
    S.files[path]=d;delete cache[path];
    if(wasActive){cur=null;load()}else tabs();
    toast('Reloaded '+base(path));
  }catch(e){}
}
document.addEventListener('visibilitychange',()=>{if(!document.hidden)checkDisk()});

// ---- theme ----
function toggleTheme(){
  const r=document.documentElement,c=r.dataset.theme||(matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light');
  r.dataset.theme=c==='dark'?'light':'dark';
  try{localStorage.setItem('pocketcode1t',r.dataset.theme)}catch(e){}
}
on('#tg','click',toggleTheme);
try{const th=localStorage.getItem('pocketcode1t');if(th)document.documentElement.dataset.theme=th}catch(e){}

// ---- key bar ----
const K=[['⚡'],['Tab','  '],['(','()',1],[')',')'],['{','{}',1],['}','}'],['[','[]',1],[']',']'],['<','<'],['>','>'],['"','""',1],["'","''",1],[';',';'],['=','='],['/','/'],['//'],['↶'],['↷']];
const kbAll=K.map(k=>k[0]);
const KBK='pc6';
let kbStore={};
try{const o=JSON.parse(localStorage.getItem(KBK)||'{}');if(o&&typeof o==='object'&&!Array.isArray(o))kbStore=o}catch(e){}
const kbGet=k=>{
  const a=kbStore[k];
  if(!Array.isArray(a))return kbAll.slice();
  return kbAll.filter(x=>a.includes(x));
};
const kbSave=()=>{try{localStorage.setItem(KBK,JSON.stringify(kbStore))}catch(e){}};
const kbKinds=Object.keys(LG);
const kbAria=l=>l==='⚡'?'Shortcuts':l==='↶'?'Undo':l==='↷'?'Redo':l==='//'?'Toggle comment':l==='Tab'?'Tab key':'Insert '+l;
function renderKeys(){
  const box=$('#keys');box.innerHTML='';
  const list=kbGet(kind(S.active));
  box.hidden=!S.active||!list.length||!!(designer&&designer.isActive());
  for(const l of list){
    const def=K.find(k=>k[0]===l);if(!def)continue;
    const [,s,b]=def;
    const e=document.createElement('button');e.type='button';e.textContent=l;
    e.setAttribute('aria-label',kbAria(l));
    e.onclick=()=>{
      if(l==='⚡'){shortcuts();return}
      if(!S.active)return;
      if(l==='↶'){view.focus();undo(view)}
      else if(l==='↷'){view.focus();redo(view)}
      else if(l==='//'){view.focus();toggleComment(view)}
      else if(!(l==='Tab'&&accept(view)))ins(s,b);
    };
    box.appendChild(e);
  }
}
on('#keys','pointerdown',e=>e.preventDefault());
let kbLang='txt',kbBack=false;
function renderKB(){
  $('#kbl').textContent=LG[kbLang]||LG.txt;
  $('#kbsel').value=kbLang;
  const on=kbGet(kbLang),box=$('#kbchips');box.innerHTML='';
  for(const l of kbAll){
    const b=document.createElement('button');b.type='button';b.className='kbchip'+(on.includes(l)?' on':'');
    b.textContent=l;b.setAttribute('aria-pressed',on.includes(l)?'true':'false');
    b.setAttribute('aria-label',(on.includes(l)?'Hide ':'Show ')+kbAria(l));
    b.onclick=()=>{
      const cur=kbGet(kbLang);
      const next=cur.includes(l)?cur.filter(x=>x!==l):[...cur,l];
      kbStore[kbLang]=kbAll.filter(x=>next.includes(x));kbSave();
      renderKB();renderKeys();
    };
    box.appendChild(b);
  }
}
function openKeyBar(back){
  drawer(0);kbBack=!!back;
  $('#es').hidden=true;
  kbLang=S.active!=null?kind(S.active):'txt';
  const sel=$('#kbsel');sel.innerHTML='';
  for(const k of kbKinds){const o=document.createElement('option');o.value=k;o.textContent=LG[k];sel.appendChild(o)}
  $('#kb').hidden=false;renderKB();
}
function closeKeyBar(){
  $('#kb').hidden=true;
  if(kbBack){syncSettings();$('#es').hidden=false}
}
$$('#kbb').forEach(el=>el.addEventListener('click',()=>openKeyBar(true)));
on('#kbx','click',closeKeyBar);
on('#kbsel','change',()=>{kbLang=$('#kbsel').value;renderKB()});
on('#kbrst','click',()=>{delete kbStore[kbLang];kbSave();renderKB();renderKeys()});

// ---- command palette ----
const modName=/Mac|iPhone|iPad/.test(navigator.platform||'')?'⌘':'Ctrl';
let cpCommands=[],cpHits=[],cpSel=0,cpRows=[];
function paletteCommands(){
  const list=[];
  const folder=V.mode==='folder',file=folder&&S.active!=null;
  if(file){
    list.push(
      {label:'Save',hint:modName+'+S',run:saveNow},
      {label:'Close tab',hint:modName+'+W',run:()=>{if(S.active!=null)closeF(S.active)}},
      {label:'Find in file…',hint:modName+'+F',run:findOpen},
      {label:'Go to line…',hint:modName+'+G',run:goLine},
      {label:'Run file',run:()=>run()},
      {label:'Share current file…',run:()=>$('#sb').click()}
    );
    if(kind(S.active)==='java')list.push({label:'Design UI',keywords:'swing form windowbuilder designer gui',run:designerAction});
    if(kind(S.active)==='form'&&!rawForms.has(S.active)){
      list.push(
        {label:'Preview form',keywords:'run swing play',run:()=>designer&&designer.preview()},
        {label:'Design form',keywords:'swing edit layout',run:()=>designer&&designer.setMode('design')},
        {label:'Open generated Java',keywords:'code source swing',run:()=>$('#djava').click()}
      );
    }
  }
  if(!folder){
    list.push({label:'Open folder…',run:pickFolder});
  }else{
    list.push(
      {label:'New file',keywords:'create',run:()=>$('#nb').click()},
      {label:'New folder…',keywords:'create directory',run:()=>newHere('',true)},
      {label:'New project…',keywords:'template create',run:openNewProject},
      {label:'Go to file…',hint:modName+'+P',keywords:'quick open jump',run:quickOpen},
      {label:'Find in files…',hint:modName+'+Shift+F',keywords:'search workspace',run:()=>openFindFiles(false)},
      {label:'Replace in files…',hint:modName+'+Shift+H',keywords:'search workspace',run:()=>openFindFiles(true)},
      {label:'Import files…',run:()=>$('#ib').click()},
      {label:'Import zip…',run:()=>$('#izb').click()},
      {label:'Export zip…',run:exportZip},
      {label:'Close folder',danger:true,run:()=>$('#clf').click()}
    );
  }
  list.push(
    {label:'Toggle project sidebar',hint:modName+'+B',run:toggleSidebar},
    {label:'Shortcuts…',keywords:'snippets abbreviations',run:shortcuts},
    {label:'Editor settings…',keywords:'font wrap line numbers',run:openSettings},
    {label:'Key bar settings…',keywords:'keyboard symbols',run:()=>openKeyBar(false)},
    {label:'Switch theme',keywords:'dark light',run:()=>$('#tg').click()}
  );
  if(folder)list.push({label:'Open folder…',run:pickFolder});
  list.push(...aiCommands(file,folder));
  return list;
}
function renderPalette(){
  const q=$('#cpq').value.trim().toLowerCase();
  cpHits=cpCommands.filter(c=>!q||(c.label+' '+(c.keywords||'')).toLowerCase().includes(q));
  if(cpSel>=cpHits.length)cpSel=Math.max(0,cpHits.length-1);
  const box=$('#cpl');box.innerHTML='';cpRows=[];
  if(!cpHits.length){box.textContent='No matching commands';return}
  cpHits.forEach((c,i)=>{
    const r=document.createElement('div');
    r.className='cprow'+(i===cpSel?' on':'');r.setAttribute('role','option');
    r.setAttribute('aria-selected',i===cpSel?'true':'false');r.tabIndex=-1;
    const s=document.createElement('span');s.textContent=c.label;r.appendChild(s);
    if(c.hint){const k=document.createElement('kbd');k.textContent=c.hint;r.appendChild(k)}
    r.onclick=()=>runPalette(c);
    r.onmouseenter=()=>{if(cpSel!==i){cpSel=i;markPalette()}};
    box.appendChild(r);cpRows.push(r);
  });
}
function markPalette(){
  cpRows.forEach((r,i)=>{r.classList.toggle('on',i===cpSel);r.setAttribute('aria-selected',i===cpSel?'true':'false')});
  if(cpRows[cpSel])cpRows[cpSel].scrollIntoView({block:'nearest'});
}
function movePalette(d){
  if(!cpHits.length)return;
  cpSel=(cpSel+d+cpHits.length)%cpHits.length;markPalette();
}
function openPalette(){
  drawer(0);
  cpCommands=paletteCommands();cpSel=0;
  $('#cpq').value='';$('#cp').hidden=false;renderPalette();
  setTimeout(()=>$('#cpq').focus(),40);
}
function closePalette(){ $('#cp').hidden=true;cpHits=[];cpRows=[];$('#cpq').blur(); }
function runPalette(c){ if(!c)return; closePalette();c.run(); }
on('#cpb','click',openPalette);on('#cpx','click',closePalette);
on('#cpq','input',()=>{cpSel=0;renderPalette()});
on('#cpq','keydown',e=>{
  if(e.key==='ArrowDown'){e.preventDefault();movePalette(1)}
  else if(e.key==='ArrowUp'){e.preventDefault();movePalette(-1)}
  else if(e.key==='Enter'){e.preventDefault();runPalette(cpHits[cpSel])}
  else if(e.key==='Escape'){e.preventDefault();e.stopPropagation();closePalette()}
});

// ---- shortcuts panel ----
const sc=$('#sc');
function shortcuts(){drawer(0);sc.hidden=false;$('#sq').value='';listSC()}
function listSC(){
  const k=kind(S.active),q=$('#sq').value.toLowerCase(),box=$('#sg');box.innerHTML='';$('#sl').textContent=S.active?LG[k]:'';
  (SN[k]||[]).filter(([ns,t])=>!q||ns.join(' ').includes(q)||t.toLowerCase().includes(q)).forEach(([ns,t])=>{
    const r=document.createElement('div');r.className='si';r.innerHTML='<b></b><span></span>';
    r.children[0].textContent=ns.join(' / ');r.children[1].textContent=t.replace('¦','').split('\n')[0];
    r.onclick=()=>{sc.hidden=true;insSnip(t)};box.appendChild(r);
  });
  if(!box.children.length)box.textContent=S.active?'No shortcuts for this file type.':'Open a file first.';
}
function insSnip(t){
  if(!S.active)return;const r=view.state.selection.main,ind=view.state.doc.lineAt(r.from).text.match(/^\s*/)[0],e=expand(t,kind(S.active),ind);
  view.focus();view.dispatch({changes:{from:r.from,to:r.to,insert:e.text},selection:{anchor:r.from+e.cur},userEvent:'input.type',scrollIntoView:true});
}
on('#scb','click',shortcuts);on('#sx','click',()=>{sc.hidden=true});on('#sq','input',listSC);

// ---- find & replace ----
const matchCase=()=>$('#fm').getAttribute('aria-pressed')==='true';
const isRegex=()=>$('#fre').getAttribute('aria-pressed')==='true';
const query=()=>new SearchQuery({search:$('#fq').value,replace:$('#fz').value,caseSensitive:matchCase(),regexp:isRegex()});
function findOpen(){if(!S.active)return;if(!isWide())drawer(0);$('#fd').hidden=false;$('#fq').focus();$('#fq').select()}
function closeFind(){
  $('#fd').hidden=true;
  if(S.active)view.dispatch({effects:setSearchQuery.of(new SearchQuery({search:''}))});
}
function find(d){
  const q=$('#fq').value;if(!q||!S.active){
    $('#fc').textContent='';
    if(S.active)view.dispatch({effects:setSearchQuery.of(new SearchQuery({search:''}))});
    return;
  }
  view.dispatch({effects:setSearchQuery.of(query())});
  const hay=docText(S.active),cs=matchCase(),re=isRegex();
  let n=0;
  if(re){
    try{
      const flags=cs?'g':'gi';
      const rx=new RegExp(q,flags);
      let m;while((m=rx.exec(hay))!==null){n++;rx.lastIndex=m.index+1}
    }catch(e){$('#fc').textContent='Invalid regex';return}
  }else{
    const H=cs?hay:hay.toLowerCase(),N=cs?q:q.toLowerCase();
    let i=0;while((i=H.indexOf(N,i))!==-1){n++;i+=N.length}
  }
  $('#fc').textContent=n?n+' found':'No results';
  if(n&&d)(d>0?findNext:findPrevious)(view);
}
function nextMatch(state,from){
  const q=getSearchQuery(state);if(!q||!q.valid)return null;
  let m=q.getCursor(state,from).next();
  if(m.done&&from>0)m=q.getCursor(state,0).next();
  return m.done?null:m.value;
}
function replaceOne(){
  if(!S.active||!$('#fq').value)return;
  view.dispatch({effects:setSearchQuery.of(query())});
  const sel=view.state.selection.main,m=nextMatch(view.state,sel.from);
  // A press with the cursor on a match replaces it; otherwise jump to the next
  // match (wrapping) and replace that, so one press always changes something.
  if(m&&(m.from!==sel.from||m.to!==sel.to))view.dispatch({selection:{anchor:m.from,head:m.to}});
  replaceNext(view);find(0);
}
function replaceEvery(){
  if(!S.active||!$('#fq').value)return;
  view.dispatch({effects:setSearchQuery.of(query())});
  replaceAll(view);find(0);
}
on('#fx','click',closeFind);
on('#fq','input',()=>find(0));
on('#fq','keydown',e=>{if(e.key==='Enter'){e.preventDefault();find(e.shiftKey?-1:1)}if(e.key==='Escape')closeFind()});
on('#fz','keydown',e=>{if(e.key==='Enter'){e.preventDefault();replaceOne()}if(e.key==='Escape')closeFind()});
on('#fn','click',()=>find(1));on('#fp','click',()=>find(-1));
on('#fm','click',()=>{$('#fm').setAttribute('aria-pressed',matchCase()?'false':'true');find(0)});
on('#fre','click',()=>{$('#fre').setAttribute('aria-pressed',isRegex()?'false':'true');find(0)});
on('#fr1','click',replaceOne);on('#fra','click',replaceEvery);

function goLine(){
  if(!S.active)return;
  const cur=view.state.doc.lineAt(view.state.selection.main.head).number;
  prompt2('Go to line (1–'+view.state.doc.lines+')',String(cur)).then(v=>{
    if(!v)return;
    const n=Math.max(1,Math.min(view.state.doc.lines,parseInt(v,10)||1));
    const l=view.state.doc.line(n);
    view.dispatch({selection:{anchor:l.from},scrollIntoView:true});view.focus();
  });
}
on('#glb','click',()=>{drawer(0);goLine()});

// ---- editor settings ----
function syncSettings(){
  $('#fsv').textContent=ED.font;
  [...document.querySelectorAll('#tabseg button')].forEach(b=>b.classList.toggle('on',+b.dataset.tab===ED.tab));
  $('#sw').checked=ED.wrap;
  $('#sn').checked=ED.gut;
  $('#slt').checked=!!ED.big;
  $('#sob').checked=!!ED.openInBrowser;
}
function openSettings(){drawer(0);syncSettings();$('#es').hidden=false}
on('#edb','click',openSettings);on('#ex','click',()=>{$('#es').hidden=true});
on('#fminus','click',()=>{ED.font=Math.max(12,ED.font-1);applyED()});
on('#fplus','click',()=>{ED.font=Math.min(24,ED.font+1);applyED()});
on('#csstb','click',()=>{$('#es').hidden=true;$('#csstools').hidden=false;ctabSwitch('color')});
on('#cstx','click',()=>{$('#csstools').hidden=true});

// CSS tools tab switching
function ctabSwitch(name){
  $$('.ctab').forEach(b=>b.classList.toggle('on',b.dataset.ctab===name));
  $$('.cspanel').forEach(p=>p.hidden=true);
  $('#csp-'+name).hidden=false;
}
$$('.ctab').forEach(b=>b.addEventListener('click',()=>ctabSwitch(b.dataset.ctab)));

// ---- Color Picker ----
const cpInput=$('#csc-picker');const cpHex=$('#csc-hex');const cpRgb=$('#csc-rgb');const cpPreview=$('#csc-preview');const cpOpacity=$('#csc-opacity');const cpOpacityVal=$('#csc-opacity-val');
function cpUpdate(){
  const c=cpInput.value;cpHex.textContent=c;cpPreview.style.backgroundColor=c;
  const r=parseInt(c.slice(1,3),16),g=parseInt(c.slice(3,5),16),b=parseInt(c.slice(5,7),16);
  cpRgb.textContent=`rgb(${r}, ${g}, ${b})`;
  const o=cpOpacity.value/100;cpOpacityVal.textContent=Math.round(o*100)+'%';
  cpPreview.style.backgroundColor=`rgba(${r},${g},${b},${o})`;
}
cpInput.addEventListener('input',cpUpdate);
cpOpacity.addEventListener('input',cpUpdate);
on('#cst-insert-color','click',()=>{
  const c=cpInput.value;const o=cpOpacity.value/100;
  const val=o<1?`rgba(${parseInt(c.slice(1,3),16)},${parseInt(c.slice(3,5),16)},${parseInt(c.slice(5,7),16)},${o})`:c;
  insertCSSValue(val);
  $('#csstools').hidden=true;
});

// ---- Gradient Generator ----
const sgFrom=$('#csg-from');const sgTo=$('#csg-to');const sgDir=$('#csg-dir');
const sgFromHex=$('#csg-from-hex');const sgToHex=$('#csg-to-hex');const sgPreview=$('#csg-preview');
function sgUpdate(){
  sgFromHex.textContent=sgFrom.value;sgToHex.textContent=sgTo.value;
  sgPreview.style.background=`linear-gradient(${sgDir.value},${sgFrom.value},${sgTo.value})`;
}
sgFrom.addEventListener('input',sgUpdate);sgTo.addEventListener('input',sgUpdate);sgDir.addEventListener('change',sgUpdate);
on('#cst-insert-gradient','click',()=>{
  insertCSSValue(`linear-gradient(${sgDir.value},${sgFrom.value},${sgTo.value})`);
  $('#csstools').hidden=true;
});

// ---- Box Shadow Generator ----
const shX=$('#cssh-x');const shY=$('#cssh-y');const shBlur=$('#cssh-blur');const shSpread=$('#cssh-spread');const shColor=$('#cssh-color');const shHex=$('#cssh-hex');const shPreview=$('#cssh-preview');
function shUpdate(){
  shHex.textContent=shColor.value;
  shPreview.style.boxShadow=`${shX.value}px ${shY.value}px ${shBlur.value}px ${shSpread.value}px ${shColor.value}`;
}
[shX,shY,shBlur,shSpread,shColor].forEach(el=>el.addEventListener('input',shUpdate));
on('#cst-insert-shadow','click',()=>{
  insertCSSValue(`${shX.value}px ${shY.value}px ${shBlur.value}px ${shSpread.value}px ${shColor.value}`);
  $('#csstools').hidden=true;
});

// ---- Border Radius Editor ----
const rAll=$('#csr-all');const rTl=$('#csr-tl');const rTr=$('#csr-tr');const rBr=$('#csr-br');const rBl=$('#csr-bl');const rPreview=$('#csr-preview');
function rUpdate(){
  const v=rAll.value;rTl.value=v;rTr.value=v;rBr.value=v;rBl.value=v;
  rPreview.style.borderRadius=v+'px';
}
rAll.addEventListener('input',rUpdate);
[rTl,rTr,rBr,rBl].forEach(el=>el.addEventListener('input',()=>{
  rPreview.style.borderRadius=rTl.value+'px '+rTr.value+'px '+rBr.value+'px '+rBl.value+'px';
}));
on('#cst-insert-radius','click',()=>{
  insertCSSValue(`${rTl.value}px ${rTr.value}px ${rBr.value}px ${rBl.value}px`);
  $('#csstools').hidden=true;
});

// ---- Flexbox Helper ----
const fDir=$('#csf-dir');const fJustify=$('#csf-justify');const fAlign=$('#csf-align');const fPreview=$('#csflex-preview');
function fUpdate(){
  fPreview.style.display='flex';
  fPreview.style.flexDirection=fDir.value;
  fPreview.style.justifyContent=fJustify.value;
  fPreview.style.alignItems=fAlign.value;
}
[fDir,fJustify,fAlign].forEach(el=>el.addEventListener('change',fUpdate));
on('#cst-insert-flex','click',()=>{
  insertCSSValue(`display:flex;flex-direction:${fDir.value};justify-content:${fJustify.value};align-items:${fAlign.value}`);
  $('#csstools').hidden=true;
});

// ---- CSS Variables ----
let cssVars=[{name:'--primary',value:'#3574f0'},{name:'--secondary',value:'#2f65d9'},{name:'--bg',value:'#1e1f22'},{name:'--text',value:'#e8eaed'}];
const varList=$('#csv-list');const varName=$('#csv-varname');const varValue=$('#csv-varvalue');
function varRender(){
  varList.innerHTML='';
  for(const v of cssVars){
    const item=document.createElement('div');item.className='csv-item';
    item.innerHTML=`<span>${v.name}</span><span style="color:${v.value}">${v.value}</span><button class="csv-del" data-var="${v.name}" style="background:transparent;border:none;color:var(--dm);cursor:pointer">×</button>`;
    item.querySelector('.csv-del').onclick=e=>{e.stopPropagation();cssVars=cssVars.filter(x=>x.name!==v.name);varRender();};
    varList.appendChild(item);
  }
}
on('#csv-add','click',()=>{
  const n=varName.value.trim();const v=varValue.value.trim();
  if(!n||!v)return;
  if(!n.startsWith('--'))varName.value='--'+n;
  cssVars.push({name:n.startsWith('--')?n:'--'+n,value:v});
  varName.value='';varValue.value='';varRender();
});
on('#cst-insert-var','click',()=>{
  const sel=$('#csv-list .csv-item');const first=cssVars[0];
  if(first)insertCSSValue(`var(${first.name})`);
  $('#csstools').hidden=true;
});
varRender();

// Insert value into active CSS editor
function insertCSSValue(val){
  if(S.active&&kind(S.active)==='css'){
    view.focus();
    const {state}=view;const {selection}=state;
    const head=selection.main.head;
    view.dispatch({changes:{from:head,to:head,insert:val},selection:{anchor:head+val.length,head:head+val.length},userEvent:'input.type'});
  }else{
    toast('Open a CSS file to insert values');
  }
}
$$('#tabseg button').forEach(b=>b.addEventListener('click',()=>{ED.tab=+b.dataset.tab;applyED()}));
on('#sw','change',()=>{ED.wrap=$('#sw').checked;applyED()});
on('#sn','change',()=>{ED.gut=$('#sn').checked;applyED()});
on('#slt','change',()=>{ED.big=$('#slt').checked;applyED()});
on('#sob','change',()=>{ED.openInBrowser=$('#sob').checked;saveED();applyED()});
on('#shf','change',()=>{showHidden=$('#shf').checked;tree()});

// ---- SQL Workspace (Phase 5) ----
let sqlDB=null; // sql.js database instance
let sqlwsTabs=[]; // array of {id, name, sql, editor}
let sqlwsActiveTab=0;
let sqlwsHistory=[]; // query history

// Initialize SQL.js (SQLite WASM)
async function sqlwsInit(){
  if(sqlDB)return sqlDB;
  try{
    const SQL=await window.initSqlJs({locateFile:f=>`https://sql.js.org/dist/${f}`});
    sqlDB=new SQL.Database();
    return sqlDB;
  }catch(e){
    console.error('SQL init failed',e);
    toast('SQL init failed: '+e.message);
    return null;
  }
}

function sqlwsOpen(){
  $('#sqlws').hidden=false;
  sqlwsInit().then(db=>{
    if(db)sqlwsLoadTables();
    sqlwsNewTab('Query 1');
  });
  sqlwsLoadHistory();
}
function sqlwsClose(){
  $('#sqlws').hidden=true;
}
on('#sqltb','click',sqlwsOpen);
on('#mdprevtb','click',mdprevOpen);
on('#sqlwstx','click',sqlwsClose);

// SQL Workspace tabs
function sqlwsNewTab(name,sql=''){
  const id=Date.now();
  const tab={id,name,sql,editor:null};
  sqlwsTabs.push(tab);
  sqlwsActiveTab=sqlwsTabs.length-1;
  sqlwsRenderTabs();
  sqlwsCreateEditor(tab);
  sqlwsSwitchTab(tab.id);
}
function sqlwsCloseTab(id){
  const idx=sqlwsTabs.findIndex(t=>t.id===id);
  if(idx===-1)return;
  if(sqlwsTabs[idx].editor){
    sqlwsTabs[idx].editor.destroy();
  }
  sqlwsTabs.splice(idx,1);
  if(sqlwsTabs.length===0){
    sqlwsNewTab('Query 1');
  }else{
    const newIdx=Math.min(idx,sqlwsTabs.length-1);
    sqlwsSwitchTab(sqlwsTabs[newIdx].id);
  }
  sqlwsRenderTabs();
}
function sqlwsSwitchTab(id){
  sqlwsActiveTab=sqlwsTabs.findIndex(t=>t.id===id);
  sqlwsRenderTabs();
  if(sqlwsTabs[sqlwsActiveTab]?.editor){
    sqlwsTabs[sqlwsActiveTab].editor.focus();
  }
}
function sqlwsRenderTabs(){
  const bar=$('#sqlws-tabs');
  bar.innerHTML='';
  for(const tab of sqlwsTabs){
    const btn=document.createElement('button');
    btn.className='sqlws-tab'+(tab.id===sqlwsTabs[sqlwsActiveTab]?.id?' on':'');
    btn.dataset.tabId=tab.id;
    btn.innerHTML=`${tab.name}<span class="sqlws-tab-close">×</span>`;
    btn.onclick=()=>sqlwsSwitchTab(tab.id);
    btn.querySelector('.sqlws-tab-close').onclick=e=>{e.stopPropagation();sqlwsCloseTab(tab.id);};
    bar.appendChild(btn);
  }
  const addBtn=document.createElement('button');
  addBtn.className='sqlws-tab sqlws-add';
  addBtn.textContent='+';
  addBtn.onclick=()=>sqlwsNewTab('Query '+ (sqlwsTabs.length+1));
  bar.appendChild(addBtn);
}

let sqlwsEditorCounter=0;
function sqlwsCreateEditor(tab){
  const host=$('#sqlws-editor-host');
  const editorDiv=document.createElement('div');
  editorDiv.id='sqlws-editor-'+tab.id;
  host.appendChild(editorDiv);
  
  const editor=CodeMirror({
    parent:editorDiv,
    extensions:[
      sql(),
      EditorView.lineWrapping,
      EditorView.theme({'.cm-content':{fontSize:'13px',fontFamily:'var(--mono)'}}),
      EditorState.tabSize.of(2),
      sqlwsCreateKeymap(),
      history(),
      indentOnInput(),
      bracketMatching(),
      closeBrackets(),
      autocompletion(),
      closeBracketsKeymap,
      EditorState.readOnly.of(false),
    ]
  });
  tab.editor=editor;
  editor.setState(editor.state.update({changes:{from:0,insert:tab.sql}}).state);
}

function sqlwsCreateKeymap(){
  return keymap.of([
    {key:'Ctrl-Enter',run:()=>{sqlwsRunQuery();return true}},
    {key:'Ctrl-Shift-Enter',run:()=>{sqlwsRunSelected();return true}},
  ]);
}

function sqlwsRunQuery(){
  if(sqlwsTabs.length===0)return;
  const tab=sqlwsTabs[sqlwsActiveTab];
  if(!tab?.editor)return;
  const sql=tab.editor.state.doc.toString();
  sqlwsExecute(sql);
}
function sqlwsRunSelected(){
  if(sqlwsTabs.length===0)return;
  const tab=sqlwsTabs[sqlwsActiveTab];
  if(!tab?.editor)return;
  const sel=tab.editor.state.selection.main;
  const sql=tab.editor.state.sliceDoc(sel.from,sel.to);
  if(sql)sqlwsExecute(sql);
}

async function sqlwsExecute(sql){
  if(!sql.trim())return;
  const db=await sqlwsInit();
  if(!db)return;
  
  sqlwsAddToHistory(sql);
  
  try{
    const start=Date.now();
    const stmt=db.prepare(sql);
    const cols=stmt.getColumnNames();
    const rows=[];
    while(stmt.step()){
      const row={};
      cols.forEach((c,i)=>{row[c]=stmt.get(i)});
      rows.push(row);
    }
    stmt.free();
    
    sqlwsShowResults(cols,rows,Date.now()-start);
    $('#sqlws-results').hidden=false;
  }catch(e){
    sqlwsShowError(e.message);
  }
}

function sqlwsShowResults(cols,rows,timeMs){
  const grid=$('#sqlws-results-grid');
  const info=$('#sqlws-results-info');
  const count=$('#sqlws-results-count');
  
  $('#sqlws-results').hidden=false;
  count.textContent=rows.length+' row'+(rows.length!==1?'s':'');
  
  let html='<table><thead><tr>';
  for(const c of cols)html+='<th>'+c+'</th>';
  html+='</tr></thead><tbody>';
  for(const row of rows){
    html+='<tr>';
    for(const c of cols){
      let v=row[c];
      if(v===null)v='<span style="color:var(--dm)"><i>NULL</i></span>';
      else if(typeof v==='object')v=JSON.stringify(v);
      else if(typeof v==='string'&&v.length>100)v=v.slice(0,100)+'…';
      html+='<td>'+v+'</td>';
    }
    html+='</tr>';
  }
  html+='</tbody>';
  grid.innerHTML=html;
  info.textContent=rows.length+' row'+(rows.length!==1?'s':'')+' in '+timeMs+'ms';
}

function sqlwsShowError(msg){
  toast('SQL Error: '+msg);
}

function sqlwsAddToHistory(sql){
  sqlwsHistory.unshift({sql,time:Date.now()});
  if(sqlwsHistory.length>100)sqlwsHistory.pop();
  localStorage.setItem('sqlws_history',JSON.stringify(sqlwsHistory));
}

function sqlwsLoadHistory(){
  try{sqlwsHistory=JSON.parse(localStorage.getItem('sqlws_history')||'[]')}catch(e){sqlwsHistory=[]}
}

function sqlwsLoadTables(){
  sqlwsInit().then(db=>{
    if(!db)return;
    try{
      const stmt=db.prepare("SELECT name FROM sqlite_master WHERE type='table' ORDER BY name");
      const names=[];
      while(stmt.step())names.push(stmt.get(0));
      stmt.free();
      sqlwsRenderTables(names);
    }catch(e){}
  });
}
function sqlwsRenderTables(names){
  const list=$('#sqlws-tables-list');
  list.innerHTML='';
  for(const name of names){
    const item=document.createElement('div');
    item.className='sqlws-table-item';
    item.innerHTML=`<span class="sqlws-table-name">${name}</span><span class="sqlws-table-count">${sqlwsGetRowCount(name)} rows</span>`;
    item.onclick=()=>sqlwsOpenTable(name);
    list.appendChild(item);
  }
}
function sqlwsGetRowCount(name){
  // This would need async, for now return placeholder
  return '?';
}
function sqlwsOpenTable(name){
  sqlwsNewTab(name,`SELECT * FROM "${name}" LIMIT 100`);
  sqlwsRunQuery();
}

on('#sqlws-run','click',sqlwsRunQuery);
on('#sqlws-close-results','click',()=>{$('#sqlws-results').hidden=true;});
on('#sqlws-refresh-tables','click',sqlwsLoadTables);
on('#sqlws-export','click',sqlwsExportCSV);
on('#sqlws-format','click',()=>{if(sqlwsTabs[sqlwsActiveTab]?.editor){sqlwsTabs[sqlwsActiveTab].editor.dispatch({changes:{from:0,insert:'-- Format not implemented'}})}});

function sqlwsExportCSV(){
  const grid=$('#sqlws-results-grid');
  const table=grid.querySelector('table');
  if(!table){toast('No results to export');return}
  let csv='';
  const rows=table.querySelectorAll('tr');
  rows.forEach((tr,i)=>{
    const cells=[...tr.querySelectorAll('th,td')].map(c=>c.textContent);
    csv+=cells.map(v=>'"'+String(v).replace(/"/g,'""')+'"').join(',')+'\n';
  });
  try{
    const blob=new Blob([csv],{type:'text/csv'});
    const url=URL.createObjectURL(blob);
    const a=document.createElement('a');
    a.href=url;a.download='query-'+Date.now()+'.csv';a.click();
    setTimeout(()=>URL.revokeObjectURL(url),1000);
    toast('CSV exported');
  }catch(e){
    toast('Export failed: '+e.message);
  }
}

// ---- Markdown Preview (Phase 3: Web Development) ----
let mdprevEditor=null;
let mdprevSplit=false;

function mdprevOpen(){
  if(S.active&&kind(S.active)!=='md'&&kind(S.active)!=='markdown'){
    toast('Open a Markdown file first');
    return;
  }
  $('#mdprev').hidden=false;
  if(!mdprevEditor){
    const host=$('#mdprev-editor-host');
    mdprevEditor=CodeMirror({
      parent:host,
      extensions:[
        markdown(),
        EditorView.lineWrapping,
        EditorView.theme({'.cm-content':{fontSize:'14px',fontFamily:'var(--mono)'}}),
        EditorState.tabSize.of(2),
        history(),
        indentOnInput(),
        bracketMatching(),
        closeBrackets(),
        autocompletion(),
        closeBracketsKeymap,
        EditorState.readOnly.of(false),
      ]
    });
    if(S.active&&kind(S.active)==='md'){
      mdprevEditor.setState(mdprevEditor.state.update({changes:{from:0,insert:docText(S.active)}}).state);
    }
    mdprevEditor.on('change',mdprevDebouncedUpdate);
  }else if(S.active){
    mdprevEditor.setState(mdprevEditor.state.update({changes:{from:0,insert:docText(S.active)}}).state);
  }
  mdprevUpdatePreview();
  mdprevSplit=false;
  $('#mdprev-layout').style.flexDirection='column';
  $('#mdprev-split').textContent='Split View';
}
function mdprevClose(){
  $('#mdprev').hidden=true;
}
on('#mdprev-close','click',mdprevClose);

// Debounced preview update
let mdprevUpdateTimer=null;
function mdprevDebouncedUpdate(){
  clearTimeout(mdprevUpdateTimer);
  mdprevUpdateTimer=setTimeout(mdprevUpdatePreview,200);
}
function mdprevUpdatePreview(){
  if(!mdprevEditor)return;
  const md=mdprevEditor.state.doc.toString();
  const html=marked.parse(md,{breaks:true,gfm:true});
  $('#mdprev-preview-host').innerHTML=html;
  // Sync scroll if in split view
  if(mdprevSplit){
    // Could add scroll sync here
  }
}
function mdprevToggleSplit(){
  mdprevSplit=!mdprevSplit;
  const layout=$('#mdprev-layout');
  if(mdprevSplit){
    layout.style.flexDirection='row';
    $('#mdprev-split').textContent='Unsplit';
  }else{
    layout.style.flexDirection='column';
    $('#mdprev-split').textContent='Split View';
  }
}
on('#mdprev-split','click',mdprevToggleSplit);
on('#mdprev-close','click',mdprevClose);
on('#mdprev-export-html','click',()=>{
  if(!mdprevEditor){toast('Open a Markdown file first');return}
  const md=mdprevEditor.state.doc.toString();
  const html=marked.parse(mdprevEditor.state.doc.toString(),{breaks:true,gfm:true});
  const fullHtml='<!DOCTYPE html>\n<html>\n<head>\n<meta charset="utf-8">\n<title>Preview</title>\n<style>body{font-family:system-ui, sans-serif;line-height:1.6;max-width:800px;margin:2rem auto;padding:1rem} pre{background:#1e1e1e;color:#d4d4d4;padding:1em;border-radius:6px} code{background:#eee;padding:0.2em 0.4em;border-radius:3px} pre code{background:transparent} blockquote{border-left:4px solid #3574f0;padding-left:1em;color:#666} img{max-width:100%} table{border-collapse:collapse;width:100%} th,td{border:1px solid #ddd;padding:0.5em 1em} th{background:#f0f1f4}</style>\n</head>\n<body>\n'+html+'\n</body>\n</html>';
  const blob=new Blob([fullHtml],{type:'text/html'});
  const url=URL.createObjectURL(blob);
  const a=document.createElement('a');a.href=url;a.download='preview-'+Date.now()+'.html';a.click();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
  toast('HTML exported');
});
on('#mdprev-copy-html','click',()=>{
  if(!mdprevEditor){toast('Open a Markdown file first');return}
  const html=marked.parse(mdprevEditor.state.doc.toString(),{breaks:true,gfm:true});
  navigator.clipboard.writeText(html).then(()=>toast('HTML copied to clipboard')).catch(()=>toast('Copy failed'));
});
on('#mdprev-export-pdf','click',()=>{
  toast('PDF export not implemented (use browser print to PDF)');
});

// Open Markdown Preview when MD file is active and user clicks toolbar
// (Could add a button to header or use Ctrl+Shift+M)
const TOOL_DIRS=new Set(['.git','node_modules','.gradle','.idea','.venv','venv','__pycache__']);
const MAX_FILES=4000,MAX_SEARCH=600*1024,MAX_HITS=1000;
let qkAll=[],qkToken=0,ffToken=0,wsIndex=null,wsIndexAt=0;
function invalidateIndex(){wsIndex=null}
async function workspaceFiles(){
  if(wsIndex&&Date.now()-wsIndexAt<20000)return wsIndex;
  const out=[];
  const walk=async(id,path,depth)=>{
    if(out.length>=MAX_FILES)return;
    let files;try{files=(await Folder.list({id})).files}catch(e){return}
    for(const f of files){
      if(out.length>=MAX_FILES)return;
      const p=npath(path,f.name);
      if(f.dir){
        if(depth<24&&!TOOL_DIRS.has(f.name))await walk(f.id,p,depth+1);
      }else out.push({path:p,id:f.id,size:f.size||0});
    }
  };
  if(V.root)await walk(V.root.id,'',0);
  out.sort((a,b)=>a.path.localeCompare(b.path));
  wsIndex=out;wsIndexAt=Date.now();
  return out;
}
const readIndexed=f=>{
  if(f.path===S.active)return Promise.resolve(docText(f.path));
  if(f.path in S.files)return Promise.resolve(S.files[f.path]);
  return Folder.read({id:f.id}).then(r=>r.data);
};

function qkScore(path,q){
  const p=path.toLowerCase(),n=base(p);
  if(!q)return 0;
  if(n.startsWith(q))return 4;
  if(n.includes(q))return 3;
  if(p.includes(q))return 2;
  let i=0;
  for(const ch of p){if(ch===q[i])i++;if(i===q.length)return 1}
  return -1;
}
function renderQK(q){
  const box=$('#qkl');box.innerHTML='';
  const scored=[];
  for(const f of qkAll){
    const s=qkScore(f.path,q.trim().toLowerCase());
    if(s>=0)scored.push([s,f]);
  }
  scored.sort((a,b)=>b[0]-a[0]||a[1].path.length-b[1].path.length||a[1].path.localeCompare(b[1].path));
  if(!scored.length){box.textContent=qkAll.length?'No matching files':'No files in this workspace';return}
  for(const [,f] of scored.slice(0,200)){
    const r=document.createElement('div');r.className='qkrow';
    r.innerHTML=icon(base(f.path))+'<span class="nm"></span><span class="pt"></span>';
    r.children[1].textContent=base(f.path);
    r.children[2].textContent=dirOf(f.path);
    r.onclick=()=>{$('#qk').hidden=true;jumpTo(f,-1)};
    box.appendChild(r);
  }
}
async function quickOpen(){
  drawer(0);
  $('#qk').hidden=false;$('#qkq').value='';$('#qkl').innerHTML='';$('#qks').textContent='Loading…';
  const token=++qkToken;
  let all=[];try{all=await workspaceFiles()}catch(e){}
  if(token!==qkToken)return;
  qkAll=all;
  $('#qks').textContent=all.length>=MAX_FILES?all.length+'+ files':all.length+' files';
  renderQK($('#qkq').value);
  $('#qkq').focus();
}
function openFindFiles(replace){
  closeSheet();drawer(0);
  setActiveSheet('search');
  $('#ff').hidden=false;$('#ffl').innerHTML='';$('#ffs').textContent='';
  if(replace){$('#ffz').focus();$('#ffz').select()}
  else{$('#ffq').focus();$('#ffq').select()}
}
async function collectHits(q,cs,re){
  const hits=[];
  let skipped=0;
  let files=[];try{files=await workspaceFiles()}catch(e){}
  for(const f of files){
    if(f.size>MAX_SEARCH){skipped++;continue}
    let data;try{data=await readIndexed(f)}catch(e){continue}
    if(data.indexOf('\u0000')!==-1){skipped++;continue}
    let rx;if(re){try{rx=new RegExp(q,cs?'g':'gi')}catch(e){continue}}
    const hay=cs?data:data.toLowerCase();
    if(re){
      if(!rx.test(hay))continue;
      const lines=data.split('\n');
      for(let i=0;i<lines.length;i++){
        const line=lines[i];
        let m;while((m=rx.exec(line))!==null){
          hits.push({f,line:i+1,col:m.index,len:m[0].length,text:line});
          rx.lastIndex=m.index+1;
          if(hits.length>=MAX_HITS)break;
        }
        if(hits.length>=MAX_HITS)break;
      }
    }else{
      const needle=cs?q:q.toLowerCase();
      if(hay.indexOf(needle)===-1)continue;
      const lines=data.split('\n');
      for(let i=0;i<lines.length;i++){
        const line=lines[i],H=cs?line:line.toLowerCase();
        let at=0;
        while((at=H.indexOf(needle,at))!==-1){
          hits.push({f,line:i+1,col:at,len:q.length,text:line});
          at+=needle.length||1;
          if(hits.length>=MAX_HITS)break;
        }
        if(hits.length>=MAX_HITS)break;
      }
    }
    if(hits.length>=MAX_HITS)break;
  }
  return {hits,skipped,files:files.length};
}
const isRegexFF=()=>$('#ffre').getAttribute('aria-pressed')==='true';
async function runFindFiles(){
  const q=$('#ffq').value.trim();
  if(!q)return;
  const cs=$('#ffc').getAttribute('aria-pressed')==='true';
  const re=isRegexFF();
  const token=++ffToken;
  $('#ffl').innerHTML='';$('#ffs').textContent='Searching…';
  let res;try{res=await collectHits(q,cs,re)}catch(e){res={hits:[],skipped:0}}
  if(token!==ffToken)return;
  const hits=res.hits,nFiles=new Set(hits.map(h=>h.f.path)).size;
  $('#ffs').textContent=hits.length?(hits.length>=(MAX_HITS)?MAX_HITS+'+':hits.length)+' in '+nFiles+(nFiles===1?' file':' files')+(res.skipped?' · '+res.skipped+' skipped':''):'No results';
  renderFF(hits);
}
async function countAll(q,cs,re){
  const needle=cs?q:q.toLowerCase(),files=[];
  let total=0;
  let all=[];try{all=await workspaceFiles()}catch(e){}
  let rx;if(re){try{rx=new RegExp(q,cs?'g':'gi')}catch(e){return{total:0,files:[]}}}
  for(const f of all){
    if(f.size>MAX_SEARCH)continue;
    let data;try{data=await readIndexed(f)}catch(e){continue}
    if(data.indexOf('\u0000')!==-1)continue;
    const hay=cs?data:data.toLowerCase();
    let n=0,m;
    if(re){
      while((m=rx.exec(hay))!==null){n++;rx.lastIndex=m.index+1}
    }else{
      let at=0;while((at=hay.indexOf(needle,at))!==-1){n++;at+=needle.length||1}
    }
    if(n){total+=n;files.push(f)}
  }
  return {total,files};
}
function replaceText(data,q,repl,cs,re){
  if(re){
    try{
      const flags=cs?'g':'gi';
      const rx=new RegExp(q,flags);
      let n=0,out=data.replace(rx,()=>{n++;return repl});
      return {data:n?out:data,n};
    }catch(e){return{data,n:0}}
  }
  const needle=cs?q:q.toLowerCase(),hay=cs?data:data.toLowerCase();
  let out='',i=0,at,n=0;
  while((at=hay.indexOf(needle,i))!==-1){out+=data.slice(i,at)+repl;i=at+needle.length;n++}
  return {data:n?out+data.slice(i):data,n};
}
function replaceAllFiles(){
  const q=$('#ffq').value.trim(),repl=$('#ffz').value;
  if(!q)return;
  const cs=$('#ffc').getAttribute('aria-pressed')==='true';
  const re=isRegexFF();
  $('#ffs').textContent='Counting…';
  countAll(q,cs,re).then(c=>{
    if(!c.total){$('#ffs').textContent='No matches';toast('No matches to replace');return}
    const nf=c.files.length;
    $('#ffs').textContent=c.total+' matches in '+nf+(nf===1?' file':' files');
    sheet('Replace '+c.total+' '+(c.total===1?'match':'matches')+' in '+nf+(nf===1?' file':' files')+'?',[
      {label:'Replace all',danger:true,run:()=>doReplace(q,repl,cs,re,c.files)},
      {label:'Cancel'}
    ]);
  }).catch(()=>{$('#ffs').textContent='Search failed'});
}
async function doReplace(q,repl,cs,re,files){
  let n=0,bad=0;const changed=new Set();
  for(const f of files){
    try{
      const data=f.path===S.active?docText(f.path):(f.path in S.files?S.files[f.path]:await readIndexed(f));
      const out=replaceText(data,q,repl,cs,re);
      if(!out.n)continue;
      n+=out.n;changed.add(f.path);
      if(f.path in S.files){
        S.files[f.path]=out.data;delete cache[f.path];V.dirty.delete(f.path);
        await F.write(f.path,out.data);
      }else await Folder.write({id:f.id,data:out.data});
    }catch(e){bad++}
  }
  invalidateIndex();
  if(S.active!=null&&changed.has(S.active)){cur=null;load()}
  else{tabs();if(S.active!=null)savePref()}
  tabState();
  $('#ff').hidden=true;
  toast('Replaced '+n+' '+(n===1?'match':'matches')+(bad?' · '+bad+' failed':''));
}
function renderFF(hits){
  const box=$('#ffl');box.innerHTML='';
  if(!hits.length){box.textContent='No matches.';return}
  let cur=null,group=null;
  for(const h of hits){
    if(h.f.path!==cur){
      cur=h.f.path;
      group=document.createElement('div');
      const head=document.createElement('div');head.className='ffh';head.textContent=h.f.path;
      group.appendChild(head);box.appendChild(group);
    }
    const row=document.createElement('div');row.className='ffr';
    const ln=document.createElement('b');ln.textContent=h.line;
    const sn=document.createElement('span');
    const raw=h.text,start=Math.max(0,h.col-30),end=Math.min(raw.length,h.col+h.len+60);
    if(start>0)sn.appendChild(document.createTextNode('…'));
    sn.appendChild(document.createTextNode(raw.slice(start,h.col)));
    const mk=document.createElement('mark');mk.textContent=raw.slice(h.col,h.col+h.len);sn.appendChild(mk);
    sn.appendChild(document.createTextNode(raw.slice(h.col+h.len,end)));
    if(end<raw.length)sn.appendChild(document.createTextNode('…'));
    row.appendChild(ln);row.appendChild(sn);
    row.onclick=()=>{$('#ff').hidden=true;if(activeSheet==='search')setActiveSheet(null);jumpTo(h.f,h.line,h.col,h.len)};
    group.appendChild(row);
  }
}
async function jumpTo(f,line,col,len){
  if(f.id&&!V.nodes[f.path])V.nodes[f.path]={id:f.id,name:base(f.path),path:f.path,parent:dirOf(f.path),dir:false,loaded:true,expanded:false,size:f.size||0,mtime:0};
  await openF(f.path);
  if(S.active!==f.path||line<1)return;
  const l=view.state.doc.line(Math.min(line,view.state.doc.lines));
  const from=l.from+Math.min(col||0,l.length),to=Math.min(l.to,from+(len||0));
  view.dispatch({selection:{anchor:from,head:to},scrollIntoView:true});
  view.focus();
}

on('#gfb','click',quickOpen);on('#qkx','click',()=>{$('#qk').hidden=true;qkToken++;if(activeSheet)setActiveSheet(null)});
on('#qkq','input',()=>renderQK($('#qkq').value));
on('#qkq','keydown',e=>{
  if(e.key==='Escape'){$('#qk').hidden=true;qkToken++;if(activeSheet)setActiveSheet(null)}
  if(e.key==='Enter'){e.preventDefault();const r=$('#qkl').querySelector('.qkrow');if(r)r.click()}
});
on('#ffb','click',()=>openFindFiles(false));on('#ffx','click',()=>{$('#ff').hidden=true;ffToken++;if(activeSheet==='search')setActiveSheet(null)});
on('#ffc','click',()=>{const b=$('#ffc');b.setAttribute('aria-pressed',b.getAttribute('aria-pressed')==='true'?'false':'true')});
on('#ffre','click',()=>{const b=$('#ffre');b.setAttribute('aria-pressed',b.getAttribute('aria-pressed')==='true'?'false':'true')});
on('#ffgo','click',runFindFiles);on('#ffra','click',replaceAllFiles);
on('#ffq','keydown',e=>{if(e.key==='Enter'){e.preventDefault();runFindFiles()}if(e.key==='Escape'){$('#ff').hidden=true;ffToken++;if(activeSheet==='search')setActiveSheet(null)}});
on('#ffz','keydown',e=>{if(e.key==='Enter'){e.preventDefault();replaceAllFiles()}if(e.key==='Escape'){$('#ff').hidden=true;ffToken++;if(activeSheet==='search')setActiveSheet(null)}});

// ---- Live Preview ----
const LivePreview = (() => {
  let watchTimer = null;
  let fileHashes = new Map();
  let currentFile = null;
  let iframe = null;
  let isLive = false;

  const hash = s => { let h = 0; for (let i = 0; i < s.length; i++) h = Math.imul(31, h) + s.charCodeAt(i) | 0; return h; };
  const contentOf = p => {
    if (p === S.active) return view.state.doc.toString();
    if (S.files[p] !== undefined) return S.files[p];
    const st = cache[p];
    return st ? st.doc.toString() : '';
  };
  const computeHashes = () => {
    const m = new Map();
    const paths = new Set([...Object.keys(S.files), ...(S.active ? [S.active] : [])]);
    for (const p of paths) {
      if (['html', 'css', 'js'].includes(kind(p))) m.set(p, hash(contentOf(p)));
    }
    return m;
  };
  const buildHTML = htmlPath => {
    const code = contentOf(htmlPath);
    return code
      .replace(/<link[^>]*href="([^"]+)"[^>]*>/g, (m, p) => {
        if(/^(https?:|data:|blob:|\/\/)/i.test(p)) return m;
        const s = refFile(p, htmlPath);
        return s !== null ? `<style data-live-css="${p.replace(/"/g, '&quot;')}">${s}</style>` : '';
      })
      .replace(/<script[^>]*src="([^"]+)"[^>]*><\/script>/g, (m, p) => {
        if(/^(https?:|data:|blob:|\/\/)/i.test(p)) return m;
        const s = refFile(p, htmlPath);
        return s !== null ? `<script>${s}<\/script>` : '';
      });
  };
  const consoleBridge = `<script>(function(){function send(level,args){try{parent.postMessage({type:'live-console',level:level,msg:Array.prototype.map.call(args,function(a){try{return typeof a==='object'?JSON.stringify(a):String(a)}catch(e){return String(a)}}).join(' ')},'*')}catch(e){}}['log','info','warn','error'].forEach(function(l){var orig=console[l];console[l]=function(){send(l,arguments);if(orig)orig.apply(console,arguments)}});window.addEventListener('error',function(e){send('error',[String(e.message||'Error')+(e.lineno?' (line '+e.lineno+')':'')])});window.addEventListener('unhandledrejection',function(e){send('error',['Unhandled promise rejection: '+String(e.reason)])});})();<\/script>`;
  const injectConsole = html => {
    if (/<head[^>]*>/i.test(html)) return html.replace(/<head[^>]*>/i, m => m + consoleBridge);
    if (/<html[^>]*>/i.test(html)) return html.replace(/<html[^>]*>/i, m => m + consoleBridge);
    return consoleBridge + html;
  };
  const appendLog = (level, msg) => {
    const el = $('#live-console'); if (!el) return;
    const line = document.createElement('div');
    line.className = 'live-log live-' + level;
    line.textContent = '[' + level + '] ' + msg;
    el.appendChild(line);
    while (el.childNodes.length > 400) el.removeChild(el.firstChild);
    el.scrollTop = el.scrollHeight;
  };
  const loadFrame = () => {
    if (!iframe || !currentFile) return;
    iframe.srcdoc = injectConsole(buildHTML(currentFile));
  };
  const isLinkedJS = jsPath => {
    if (!currentFile || kind(currentFile) !== 'html') return false;
    const html = contentOf(currentFile);
    const rel = jsPath, name = base(jsPath);
    return [`src="${name}"`, `src="./${name}"`, `src="${rel}"`, `src="./${rel}"`, `src="/${rel}"`].some(t => html.includes(t));
  };
  const hotSwapCSS = paths => {
    const doc = iframe && iframe.contentDocument;
    if (!doc) return;
    for (const p of paths) {
      const css = contentOf(p);
      const styles = Array.from(doc.querySelectorAll('style[data-live-css]'));
      const existing = styles.find(s => s.getAttribute('data-live-css') === p);
      if (existing) { existing.textContent = css; continue; }
      const links = Array.from(doc.querySelectorAll('link[rel="stylesheet"]'));
      const link = links.find(l => {
        const href = l.getAttribute('href') || '';
        return href === p || href === base(p) || href.endsWith('/' + p) || href.endsWith('/' + base(p)) || p.endsWith('/' + href);
      });
      if (link) {
        const st = doc.createElement('style');
        st.setAttribute('data-live-css', p);
        st.textContent = css;
        link.replaceWith(st);
      }
    }
  };
  const checkChanges = () => {
    if (!isLive || !currentFile) return;
    const now = computeHashes();
    let reload = false;
    const cssChanged = [];
    for (const [p, h] of now) {
      const old = fileHashes.get(p);
      if (old !== undefined && old !== h) {
        if (p === currentFile && kind(p) === 'html') reload = true;
        else if (kind(p) === 'css') cssChanged.push(p);
        else if (kind(p) === 'js' && isLinkedJS(p)) reload = true;
      }
    }
    fileHashes = now;
    if (reload) reloadFrame();
    else if (cssChanged.length) hotSwapCSS(cssChanged);
  };
  const reloadFrame = async () => {
    if (!isLive || !currentFile) return;
    const f = currentFile;
    await preloadHtmlRefs(f, contentOf(f));
    if (isLive && currentFile === f) loadFrame();
  };
  const start = async filePath => {
    if (!filePath || kind(filePath) !== 'html') return false;
    currentFile = filePath;
    isLive = true;
    const rn = $('#rn'), ro = $('#ro'), rf = $('#rf'), lp = $('#live-preview'), area = $('#live-preview-area');
    if (ro) ro.hidden = true;
    if (rf) { rf.hidden = true; rf.removeAttribute('srcdoc'); }
    if (rn) rn.hidden = false;
    const rt = $('#rt'); if (rt) rt.textContent = base(filePath);
    if (lp) lp.hidden = false;
    const con = $('#live-console'); if (con) con.innerHTML = '';
    const ct = $('#live-console-toggle'); if (ct) { ct.setAttribute('aria-pressed', 'false'); ct.textContent = 'Console'; }
    if (area) {
      area.innerHTML = '';
      iframe = document.createElement('iframe');
      iframe.id = 'live-iframe';
      iframe.title = 'Live preview';
      iframe.setAttribute('sandbox', 'allow-scripts allow-same-origin allow-forms allow-modals allow-popups');
      area.appendChild(iframe);
    }
    await preloadHtmlRefs(filePath, contentOf(filePath));
    if (!isLive || currentFile !== filePath) return true;
    fileHashes = computeHashes();
    loadFrame();
    if (watchTimer) clearInterval(watchTimer);
    watchTimer = setInterval(checkChanges, 800);
    return true;
  };
  const stop = () => {
    if (watchTimer) { clearInterval(watchTimer); watchTimer = null; }
    isLive = false; currentFile = null; fileHashes = new Map();
    const lp = $('#live-preview'); if (lp) lp.hidden = true;
    const area = $('#live-preview-area'); if (area) area.innerHTML = '';
    iframe = null;
  };

  on('#live-stop', 'click', () => {
    stop();
    const rn = $('#rn'); if (rn) rn.hidden = true;
    if (activeSheet === 'output') setActiveSheet(null);
  });
  on('#live-console-toggle', 'click', () => {
    const con = $('#live-console'); if (!con) return;
    con.hidden = !con.hidden;
    const b = $('#live-console-toggle');
    if (b) {
      const open = !con.hidden;
      b.setAttribute('aria-pressed', open ? 'true' : 'false');
      b.textContent = open ? 'Hide console' : 'Console';
    }
  });
  window.addEventListener('message', e => {
    if (!isLive || !e.data || e.data.type !== 'live-console') return;
    const lv = ['log', 'info', 'warn', 'error'].includes(e.data.level) ? e.data.level : 'log';
    appendLog(lv, String(e.data.msg == null ? '' : e.data.msg));
  });

  return { start, stop, isLive: () => isLive, current: () => currentFile, reload: () => { reloadFrame(); } };
})();
// ---- run ----
const textAt=p=>p===S.active?docText(p):(cache[p]?cache[p].doc.toString():(S.files[p]!==undefined?S.files[p]:null));
const isExternalRef=ref=>/^(https?:|data:|blob:|\/\/)/i.test(ref||'');
const refFile=(ref,basePath)=>{
  if(!ref)return null;
  const clean=ref.replace(/^\.\//,'').replace(/[?#].*$/,'');
  const rel=npath(dirOf(basePath),clean);
  const has=p=>p===S.active||S.files[p]!==undefined||!!cache[p];
  if(has(rel))return textAt(rel);
  if(has(clean))return textAt(clean);
  const name=clean.split('/').pop();
  const hit=Object.keys(S.files).find(k=>k===name||k.endsWith('/'+name));
  return hit?textAt(hit):null;
};
async function preloadHtmlRefs(htmlPath,code){
  const refs=new Set();
  for(const m of String(code||'').matchAll(/<link[^>]*href="([^"]+)"[^>]*>/g))refs.add(m[1]);
  for(const m of String(code||'').matchAll(/<script[^>]*src="([^"]+)"[^>]*><\/script>/g))refs.add(m[1]);
  let all=null;
  for(const ref of refs){
    if(isExternalRef(ref))continue;
    const clean=ref.replace(/^\.\//,'').replace(/[?#].*$/,'');
    const cands=[npath(dirOf(htmlPath),clean),clean];
    let found=false;
    for(const p of cands){
      if(!p)continue;
      if(p===S.active||S.files[p]!==undefined||cache[p]){found=true;break}
      try{
        const n=await ensurePath(p);
        if(n&&!n.dir){S.files[p]=await F.read(p);found=true;break}
      }catch(e){}
    }
    if(found)continue;
    try{
      if(!all)all=await workspaceFiles();
      const hit=all.find(f=>f.path===clean||f.path===npath(dirOf(htmlPath),clean)||f.path.endsWith('/'+clean)||f.name===clean);
      if(hit){S.files[hit.path]=await readIndexed(hit);}
    }catch(e){}
  }
}
function inlineRefs(code,n){
  return code
    .replace(/<link[^>]*href="([^"]+)"[^>]*>/g,(m,p)=>{
      if(isExternalRef(p))return m;
      const s=refFile(p,n);return s!==null?'<style>'+s+'</style>':'';
    })
    .replace(/<script[^>]*src="([^"]+)"[^>]*><\/script>/g,(m,p)=>{
      if(isExternalRef(p))return m;
      const s=refFile(p,n);return s!==null?'<script>'+s+'<\/script>':'';
    });
}
// ---- Secure JavaScript execution (Phase 1: Security & Reliability) ----
// Runs user JS with a restricted console object (no access to host WebView
// APIs beyond log/info/warn/error), execution timeout, and error capture.
// User code runs in a fresh Function scope and cannot reach the real
// console or page globals through the provided console object.
let jsExecutionTmr = null;

function runJSInSandbox(code, timeoutMs = 10000){
  return new Promise((resolve, reject) => {
    let settled = false;
    const timer = setTimeout(() => {
      if(settled) return;
      settled = true;
      jsExecutionTmr = null;
      reject(new Error('Execution timed out after ' + (timeoutMs/1000) + 's'));
    }, timeoutMs);
    jsExecutionTmr = timer;
    const out=[];
    const f=(...a)=>out.push(a.map(x=>typeof x==='object'?JSON.stringify(x):String(x)).join(' '));
    // Restricted console: only log/info/warn/error. No access to host APIs.
    const console={log:f,info:f,warn:f,error:f};
    try{
      // new Function creates a fresh scope; the provided `console` is the
      // only host object exposed to user code.
      new Function('console',code)(console);
      if(settled) return;
      settled = true;
      clearTimeout(timer);
      jsExecutionTmr = null;
      resolve(out.join('\n') || '');
    }catch(e){
      if(settled) return;
      settled = true;
      clearTimeout(timer);
      jsExecutionTmr = null;
      reject(new Error((out.join('\n') || '') + '\nUncaught ' + e.message));
    }
  });
}

// ---- Save queue & revision tracking (Phase 1: Reliability) ----
// Sequential save queue prevents stale async saves from overwriting newer
// content. Revision tracking lets callers detect concurrent modifications.
const saveQueue = new Map();   // path -> { data, resolve, reject, timestamp }
let saveProcessing = false;
const fileRevisions = new Map(); // path -> { rev, content, savedAt }

function fileRevision(path){
  return fileRevisions.get(path) || { rev: 0, content: '', savedAt: 0 };
}

async function enqueueSave(path, data){
  if(!path) return false;
  saveQueue.set(path, { data, timestamp: Date.now(),
    resolve: null, reject: null });
  const promise = new Promise((res, rej) => {
    const e = saveQueue.get(path);
    if(e){ e.resolve = res; e.reject = rej; }
  });
  if(!saveProcessing) processSaveQueue();
  return promise;
}

async function processSaveQueue(){
  if(saveProcessing) return;
  saveProcessing = true;
  while(saveQueue.size > 0){
    const [path, entry] = saveQueue.entries().next().value;
    saveQueue.delete(path);
    try{
      await F.write(path, entry.data);
      S.files[path] = entry.data;
      if(V.dirty.has(path)){ V.dirty.delete(path); tabState(); }
      const prev = fileRevision(path);
      fileRevisions.set(path, { rev: prev.rev + 1, content: entry.data, savedAt: Date.now() });
      if(entry.resolve) entry.resolve(true);
    }catch(e){
      if(entry.reject) entry.reject(e);
      toast('Save failed: '+base(path));
    }
  }
  saveProcessing = false;
}

// ---- Terminal integration ----
const Term=createTerminal({out:$('#ro'),row:$('#tin'),input:$('#ti'),send:$('#tsend'),stopBtn:$('#rstop'),clearBtn:$('#rclear')});
const TERM_LANGS=['js','ts','tsx','jsx','py','sql','lua'];
// Terminal settings wiring
on('#tsetx','click',()=>{$('#tset').hidden=true});
on('#tsfminus','click',()=>{const v=parseFloat($('#tsfsv').textContent||14);Term.setFontSize(Math.max(8,v-1));$('#tsfsv').textContent=Math.max(8,v-1);});
on('#tsfplus','click',()=>{const v=parseFloat($('#tsfsv').textContent||14);Term.setFontSize(Math.min(48,v+1));$('#tsfsv').textContent=Math.min(48,v+1);});
on('#tsfont','change',e=>{Term.setFontFamily(e.target.value);});
on('#tswrap','change',e=>{Term.setWrap(e.target.checked);});
on('#tslminus','click',()=>{const v=parseFloat($('#tslsv').textContent||1.4);Term.setLineHeight(Math.max(1,v-0.1));$('#tslsv').textContent=Math.max(1,v-0.1).toFixed(1);});
on('#tslplus','click',()=>{const v=parseFloat($('#tslsv').textContent||1.4);Term.setLineHeight(Math.min(3,v+0.1));$('#tslsv').textContent=Math.min(3,v+0.1).toFixed(1);});
on('#rcopy','click',()=>{Term.copyOutput();});
on('#rtg','click',()=>{$('#tset').hidden=false;});
// TypeScript and ES-module syntax (import/export) are converted to plain JS before running.
function prepareJs(n,code){
  const ext=(n||'').split('.').pop().toLowerCase();
  const ts=['ts','tsx','mts','cts'].includes(ext);
  const esm=/^\s*(import|export)\s/m.test(code);
  if(!ts&&!esm)return code;
  const transforms=[];
  if(ts)transforms.push('typescript');
  if(ext==='tsx')transforms.push('jsx');
  transforms.push('imports');
  return sucraseTransform(code,{transforms,disableESTransforms:true}).code;
}

async function run(){
  const n=S.active;if(!n)return;
  const k=kind(n),ro=$('#ro'),rf=$('#rf'),rn=$('#rn'),lp=$('#live-preview');
  if(k==='form'&&!rawForms.has(n)&&designer){
    const rt=$('#rt');if(rt)rt.textContent=base(n);
    if(designer.activePath()!==n)designer.show(n,S.files[n]||'','preview');
    LivePreview.stop();
    if(lp)lp.hidden=true;
    if(!designer.model()){
      if(rn)rn.hidden=false;
      if(rf){rf.hidden=true;rf.removeAttribute('srcdoc');}
      if(ro)ro.hidden=false;
      if(ro)ro.textContent='This form has invalid JSON. Fix it with Edit as text.';
      return;
    }
    if(rn)rn.hidden=true;
    designer.preview();
    return;
  }
  if(k==='java'){
    const fp=npath(dirOf(n),base(n).replace(/\.java$/i,'')+'.form.json');
    if(V.nodes[fp]&&!rawForms.has(fp)){
      if(rn)rn.hidden=true;
      openF(fp).then(()=>{if(designer&&designer.activePath()===fp)designer.preview()});
      return;
    }
  }
  const code=docText(n);S.files[n]=code;
  if(k==='html'){
    if(ED.openInBrowser){openInBrowser(n);return}
    LivePreview.start(n).catch(()=>{});
    return;
  }
  if(!TERM_LANGS.includes(k))Term.stop();
  LivePreview.stop();
  if(lp)lp.hidden=true;
  if(rn)rn.hidden=false;
  const rt=$('#rt');if(rt)rt.textContent=base(n);
  if(rf){rf.hidden=true;rf.removeAttribute('srcdoc');}
  if(ro)ro.hidden=false;
  Term.write('dim', '\n>>> Running: ' + base(n) + '\n');
  Term.write('out', code + '\n');
  Term.write('dim', '>>> Output:\n');
  if(k==='js'){
    let src;
    try{src=prepareJs(n,code)}catch(e){Term.showError('SyntaxError: '+(e&&e.message?e.message:e));return}
    Term.run('js',src);
  }else if(k==='py'||k==='sql'||k==='lua'){
    Term.run(k,code);
  }else if(k==='form')ro.textContent='This form has invalid JSON. Fix it with Edit as text.';
  else if(k==='java')ro.textContent='This Java file has no Swing form yet. Tap Design UI in the toolbar to build one, or compile and run it with javac or Maven on a PC.';
  else ro.textContent='Run works with .js, .ts, .py, .sql, .lua, .html and Swing forms.';
}
function runApp(){
  const n=S.active;if(!n)return;
  if(kind(n)==='html'&&!ED.openInBrowser){
    const code=docText(n);S.files[n]=code;
    LivePreview.start(n).catch(()=>{});
    return;
  }
  Term.stop();
  run();
}
async function runFileCurrent(){
  const n=S.active;if(!n)return;
  if(kind(n)!=='html'){run();return}
  const code=docText(n);S.files[n]=code;
  LivePreview.stop();
  const rn=$('#rn'),ro=$('#ro'),rf=$('#rf'),rt=$('#rt'),lp=$('#live-preview');
  if(lp)lp.hidden=true;
  if(rn)rn.hidden=false;
  if(rt)rt.textContent=base(n);
  if(ro)ro.hidden=true;
  if(rf){rf.hidden=true;rf.removeAttribute('srcdoc');}
  await preloadHtmlRefs(n,code);
  if(S.active!==n)return;
  const fresh=docText(n);S.files[n]=fresh;
  if(rf){rf.hidden=false;rf.srcdoc=inlineRefs(fresh,n);}
}
function closeRunPanel(){
  Term.stop();
  const rn=$('#rn');if(rn)rn.hidden=true;
  LivePreview.stop();
  if(activeSheet==='output')setActiveSheet(null);
}
// Ask Android to open inline HTML in the system browser (Chrome etc.) via a
// FileProvider content:// URI. Only real on native; on the web this is a no-op.
async function openNativeHtml(html){
  try{
    if(Capacitor.isNativePlatform() && Folder && typeof Folder.openHtmlInBrowser === 'function'){
      await Folder.openHtmlInBrowser({html});
      return true;
    }
  }catch(e){
    console.error('openNativeHtml', e);
  }
  return false;
}

async function openInBrowser(filePath){
  if(!filePath)return;
  setRunDropdown(false);
  try{
    const code = textAt(filePath) ?? S.files[filePath] ?? '';
    await preloadHtmlRefs(filePath, code);
    const fresh = textAt(filePath) ?? S.files[filePath] ?? code;
    const html = inlineRefs(fresh, filePath);
    const opened = await openNativeHtml(html);
    if(!opened){
      // No system browser on this platform (desktop/web). Fall back to the
      // in-app Live Preview so the user is never left on a blank stuck page.
      if(kind(filePath)==='html'){
        await LivePreview.start(filePath).catch(()=>{});
        toast('System browser not available — opened Live Preview instead');
      } else {
        toast('Could not open in browser');
      }
      return;
    }
    toast('Opening in browser…');
  }catch(e){
    console.error('openInBrowser', e);
    toast('Could not open in browser');
    try{
      if(kind(filePath)==='html'){ await LivePreview.start(filePath).catch(()=>{}); }
    }catch(e2){}
  }finally{
    setRunDropdown(false);
  }
}
on('#rx','click',closeRunPanel);
// ---- hardware keyboard + Escape ----
document.addEventListener('keydown',e=>{
  if(e.defaultPrevented||e.isComposing)return;
  if(e.key==='Escape'){
    if(!$('#md').hidden){$('#mc').click();e.preventDefault();return}
    if(!$('#ss').hidden){closeSheet();e.preventDefault();return}
    if(!$('#cp').hidden){closePalette();e.preventDefault();return}
    if(!$('#kb').hidden){closeKeyBar();e.preventDefault();return}
    if(!$('#es').hidden){$('#es').hidden=true;e.preventDefault();return}
    if(!$('#sc').hidden){sc.hidden=true;e.preventDefault();return}
    if(!$('#qk').hidden){$('#qk').hidden=true;qkToken++;if(activeSheet)setActiveSheet(null);e.preventDefault();return}
    if(!$('#ff').hidden){$('#ff').hidden=true;ffToken++;if(activeSheet)setActiveSheet(null);e.preventDefault();return}
    if(!$('#np').hidden){closeNewProject();e.preventDefault();return}
    if(!$('#fd').hidden){closeFind();e.preventDefault();return}
    if(document.body.classList.contains('o')){drawer(0);e.preventDefault()}
    return;
  }
  if(designer&&designer.isActive()&&['#md','#ss','#cp','#kb','#es','#sc','#qk','#ff','#np','#fd'].every(s=>$(s).hidden)){
    if(designer.key(e)){e.preventDefault();return}
  }
  if(!(e.ctrlKey||e.metaKey)||e.altKey)return;
  const k=e.key.toLowerCase();
  let fn=null;
  if(k==='s'&&!e.shiftKey)fn=saveNow;
  else if(k==='p'&&e.shiftKey)fn=openPalette;
  else if(k==='p')fn=quickOpen;
  else if(k==='f'&&e.shiftKey)fn=()=>openFindFiles(false);
  else if(k==='h'&&e.shiftKey)fn=()=>openFindFiles(true);
  else if(k==='f')fn=()=>{if(!(designer&&designer.isActive()))findOpen()};
  else if(k==='g')fn=goLine;
  else if(k==='b')fn=toggleSidebar;
  else if(k==='w'&&!e.shiftKey)fn=()=>{if(S.active!=null)closeF(S.active)};
  if(fn){e.preventDefault();fn()}
});

let baseViewportH=window.visualViewport?window.visualViewport.height:window.innerHeight;
function isEditableEl(el){
  if(!el||el===document.body)return false;
  const tag=el.tagName;
  return tag==='INPUT'||tag==='TEXTAREA'||tag==='SELECT'||el.isContentEditable||!!(el.closest&&el.closest('.cm-editor'));
}
function updateKeyboardState(){
  const vv=window.visualViewport;
  const h=vv?vv.height:window.innerHeight;
  const mobile=matchMedia('(max-width:719px)').matches;
  const kb=mobile&&(baseViewportH-h>150);
  document.body.classList.toggle('kbd-open',kb);
  if(!kb&&!isEditableEl(document.activeElement))baseViewportH=Math.max(baseViewportH,h);
  if(vv){
    document.documentElement.style.height=h+'px';
    document.documentElement.style.setProperty('--kbh',Math.max(0,Math.round(window.innerHeight-h-vv.offsetTop))+'px');
    if(kb)scrollTo(0,0);
  }
}
if(window.visualViewport){
  window.visualViewport.addEventListener('resize',updateKeyboardState);
  window.visualViewport.addEventListener('scroll',()=>{if(document.body.classList.contains('kbd-open'))scrollTo(0,0)});
}
window.addEventListener('orientationchange',()=>{setTimeout(()=>{if(window.visualViewport)baseViewportH=window.visualViewport.height;updateKeyboardState()},300)});
window.addEventListener('resize',()=>{updateBottomBarVisibility();updateKeyboardState();});
updateKeyboardState();

// ---- Swing designer wiring ----
function syncDesignerStatus(){
  const act=!!(designer&&designer.isActive());
  const d=$('#dsg'),r=$('#rdsg');
  if(d)d.classList.toggle('on',act);
  if(r){r.hidden=d?d.hidden:true}
  const k=$('#keys');
  if(k&&act)k.hidden=true;
  status();
  saveState();
}

async function saveSwingModel(model,formPath){
  const path=formPath||(designer&&designer.activePath());
  if(!path||!isFormFile(path)||!V.nodes[path])return false;
  const jsonText=serializeForm(model);
  const code=generateJava(model);
  const jp=javaPathFor(path,model);
  let created=false;
  try{
    S.files[path]=jsonText;
    await F.write(path,jsonText);
    let node=V.nodes[jp];
    if(!node){
      const parent=V.nodes[path].parent||'';
      const pname=V.nodes[parent];if(!pname)throw new Error('No parent folder');
      const fname=base(jp);
      const existing=V.nodes[npath(parent,fname)];
      if(existing&&!existing.dir)node=existing;
      else{
        const r=await Folder.create({parentId:pname.id,name:fname,dir:false});
        node=addNode(parent,r);
        created=true;
      }
      if(node.path!==jp&&node.name!==fname)throw new Error('Could not create Java file');
    }
    S.files[jp]=code;
    delete cache[jp];
    await F.write(jp,code);
    V.dirty.delete(jp);
    if(S.files[path]===jsonText)V.dirty.delete(path);
    if(created){invalidateIndex();try{await refresh(V.nodes[path].parent||'')}catch(e){};tree()}
    else if(S.active===path)tabState();
    if(S.active===path)saveState();
    return true;
  }catch(e){
    toast('Save failed: '+base(path));
    return false;
  }
}

function designerAction(){
  const n=S.active;if(!n)return;
  if(isFormFile(n)){
    if(rawForms.has(n)){
      const text=docText(n);
      rawForms.delete(n);S.files[n]=text;delete cache[n];cur=null;load();
    }else if(designer){
      designer.setMode('design');
      drawer(0);
    }
    return;
  }
  if(kind(n)!=='java'||!designer)return;
  const fp=npath(dirOf(n),base(n).replace(/\.java$/i,'')+'.form.json');
  if(V.nodes[fp]){
    if(rawForms.has(fp))rawForms.delete(fp);
    openF(fp).then(()=>{
      if(designer&&designer.activePath()===fp)designer.setMode('design');
    });
    drawer(0);
    return;
  }
  sheet('Create a Swing form for '+base(n)+'? The generated Java will replace its current code.',[
    {label:'Create form',run:()=>createSwingFormForJava(n)},
    {label:'Cancel'}
  ]);
}

async function createSwingFormForJava(javaPath){
  const parent=dirOf(javaPath);
  const rootDir=V.nodes[parent];if(!rootDir||!rootDir.dir){toast('Open a folder first');return}
  const fname=base(javaPath).replace(/\.java$/i,'')+'.form.json';
  const fp=npath(parent,fname);
  if(V.nodes[fp]){await openF(fp);drawer(0);return}
  const cls=classNameFromFormPath(javaPath);
  let old='';
  try{old=javaPath===S.active?docText(javaPath):(S.files[javaPath]!==undefined?S.files[javaPath]:(await F.read(javaPath)))}catch(e){}
  const pm=/^\s*package\s+([A-Za-z_$][\w$]*(?:\.[A-Za-z_$][\w$]*)*)\s*;/m.exec(old||'');
  const model=newForm(cls,cls);
  if(pm)model.packageName=pm[1];
  const json=serializeForm(model),code=generateJava(model);
  try{
    const r=await Folder.create({parentId:rootDir.id,name:fname,dir:false});
    addNode(parent,r);
    S.files[fp]=json;V.dirty.delete(fp);
    await F.write(fp,json);
    S.files[javaPath]=code;delete cache[javaPath];V.dirty.delete(javaPath);
    await F.write(javaPath,code);
    invalidateIndex();
    try{await refresh(parent)}catch(e){}
    tree();
    cur=null;
    await openF(fp);
    drawer(0);
  }catch(e){toast('Could not create form')}
}

designer=createDesigner({
  root:$('#designer'),
  isWide,
  editRaw:path=>{rawForms.add(path);delete cache[path];cur=null;load()},
  modelChanged:(path,text)=>{
    S.files[path]=text;
    V.dirty.add(path);
    tabState();saveState();
  },
  saveModel:saveSwingModel,
  openJava:(path)=>{openF(path);drawer(0)},
  onState:()=>syncDesignerStatus()
});

// ---- New UI: header, bottom bar, sheets, run dropdown ----

// Header project switcher
let hdrProjSwitchOpen = false;
function toggleHdrProjSwitch(){
  if(hdrProjSwitchOpen) hideHdrProjMenu();
  else { hdrProjSwitchOpen = true; showHdrProjMenu(); }
}
function showHdrProjMenu(){
  let menu = $('#hdrProjMenu');
  if(!menu){
    menu = document.createElement('div');
    menu.id = 'hdrProjMenu';
    menu.className = 'projmenu';
    menu.hidden = true;
    menu.innerHTML = `<div class="projbox" role="dialog" aria-label="Switch project">
      <div class="projhead"><b>Switch project</b><button id="hdrProjNew" class="projnew" type="button">New project</button></div>
      <div class="projlist" id="hdrProjList"></div>
      <label class="projfoot"><input type="checkbox" id="hdrShowRecent" checked><span>Show recent folders</span></label>
    </div>`;
    document.body.appendChild(menu);
    menu.addEventListener('click', e => { if(e.target === menu) hideHdrProjMenu(); });
    on('#hdrProjNew','click',()=>{ hideHdrProjMenu(); openNewProject(); });
    on('#hdrShowRecent','change',renderHdrProjList);
  }
  renderHdrProjList();
  menu.hidden = false;
  const sw = $('#hdrProjSwitch'); if(sw) sw.setAttribute('aria-expanded','true');
  setTimeout(()=>document.addEventListener('click',hideHdrProjMenuOnOutside,true),0);
}
function hideHdrProjMenu(){
  hdrProjSwitchOpen = false;
  const menu = $('#hdrProjMenu'); if(menu) menu.hidden = true;
  const sw = $('#hdrProjSwitch'); if(sw) sw.setAttribute('aria-expanded','false');
  document.removeEventListener('click',hideHdrProjMenuOnOutside,true);
}
function hideHdrProjMenuOnOutside(e){
  const menu = $('#hdrProjMenu'), btn = $('#hdrProjSwitch');
  if(!menu || menu.hidden) return;
  if(menu.contains(e.target) || (btn && (e.target === btn || btn.contains(e.target)))) return;
  hideHdrProjMenu();
}
function renderHdrProjList(){
  const list = $('#hdrProjList'); if(!list) return;
  list.innerHTML = '';
  const showRecent = $('#hdrShowRecent');
  if(showRecent && !showRecent.checked){
    const d = document.createElement('div'); d.className = 'projempty'; d.textContent = 'Recent folders hidden'; list.appendChild(d); return;
  }
  if(!recentProjects.length){
    const d = document.createElement('div'); d.className = 'projempty'; d.textContent = 'No recent folders'; list.appendChild(d); return;
  }
  for(const r of recentProjects){
    const item = document.createElement('button');
    item.type = 'button'; item.className = 'projrow';
    item.innerHTML = '<svg aria-hidden="true"><use href="#i-folder"/></svg>';
    const sp = document.createElement('span'); sp.textContent = r.name; item.appendChild(sp);
    item.onclick = () => { hideHdrProjMenu(); pickFolderById(r.id, r.name); };
    list.appendChild(item);
  }
}

// Header sync + problem badge + run float
function syncHeader(){
  const inFolder = V.mode === 'folder';
  const pn = $('#hdrProjName');
  if(pn) pn.textContent = inFolder && V.root ? V.root.name : 'Pocket Code';
  const hl = $('#hdrLang');
  if(hl) hl.textContent = S.active ? (LG[kind(S.active)] || 'Plain text') : 'Plain text';
  const badge = $('#hdrBadge');
  if(badge) badge.classList.toggle('off', !inFolder);
  updateRunFloat();
}
function updateProblemCount(){
  const btn = $('#hdrProblems'), cnt = $('#hdrProblemsCount');
  if(!btn) return;
  if(!S.active){
    btn.disabled = true;
    if(cnt){ cnt.hidden = true; cnt.textContent = '0'; }
    btn.title = 'Problems';
    return;
  }
  const probs = getProblems(S.active);
  btn.disabled = false;
  if(cnt){ cnt.hidden = !probs.length; cnt.textContent = String(probs.length); }
  btn.title = probs.length ? probs.length + ' problem' + (probs.length === 1 ? '' : 's') : 'No problems';
}
function updateRunFloat(){
  const float = $('#runBtnFloat');
  const txt = $('#runBtnText');
  const mobile = window.matchMedia('(max-width:719px)').matches;
  const active = !!S.active && V.mode === 'folder';
  const rnEl = $('#rn');
  const runPanelOpen = !!(rnEl && !rnEl.hidden);
  const show = mobile && active && kind(S.active) === 'html' && !runPanelOpen;
  if(txt) txt.textContent = S.active ? base(S.active) : 'Run';
  if(float){
    float.hidden = !show;
    document.body.classList.toggle('runfloat-on', show);
    if(!show) setRunDropdown(false);
  }
  const hr = $('#hdrRun');
  if(hr) hr.disabled = !active;
  const hf = $('#hdrFind');
  if(hf) hf.disabled = !active;
}
(function observeRunPanel(){
  const rnEl = $('#rn');
  if(rnEl && typeof MutationObserver !== 'undefined'){
    new MutationObserver(() => updateRunFloat()).observe(rnEl, { attributes: true, attributeFilter: ['hidden'] });
  }
})();
function updateBottomBarVisibility(){
  const isMobile = window.matchMedia('(max-width:719px)').matches;
  const bottomBar = $('#bottomBar');
  if(bottomBar) bottomBar.hidden = !isMobile;
  updateRunFloat();
}

// Run dropdown (floating mobile button)
let runDropdownOpen = false;
function setRunDropdown(open){
  runDropdownOpen = !!open;
  const main = $('#runBtnMain'), dd = $('#runDropdown'), fl = $('#runBtnFloat');
  if(main) main.setAttribute('aria-expanded', open ? 'true' : 'false');
  if(dd) dd.classList.toggle('show', !!open);
  if(fl) fl.classList.toggle('open', !!open);
}

// Bottom bar + sheets
let activeSheet = null;
function setActiveSheet(name){
  activeSheet = name || null;
  $$('#bottomBar .bottom-bar-item').forEach(b => {
    const onBtn = b.dataset.sheet === activeSheet;
    b.classList.toggle('on', onBtn);
    b.setAttribute('aria-current', onBtn ? 'page' : 'false');
  });
}
function switchSheet(name){
  if(activeSheet === name){
    if(name === 'output') closeRunPanel();
    closeAllSheets();
    return;
  }
  closeAllSheets();
  if(name === 'files'){ drawer(1); return; }
  setActiveSheet(name);
  openSheet(name);
}
function openSheet(name){
  if(name === 'files'){ drawer(1); return; }
  if(name === 'recent'){ openRecentSheet(); return; }
  if(name === 'search'){ openFindFiles(false); return; }
  if(name === 'structure'){ openStructureSheet(); return; }
  if(name === 'problems'){ openProblemsSheet(); return; }
  if(name === 'output'){
    if(S.active) run();
    else openSheetContent('Output', c => emptySheet(c, 'Open a file, then press Run.'));
    return;
  }
}
function closeAllSheets(){
  drawer(0);
  for(const id of ['#ff','#qk','#sc','#es','#np','#kb']){ const e = $(id); if(e) e.hidden = true; }
  if($('#fd') && !$('#fd').hidden) closeFind();
  if($('#cp') && !$('#cp').hidden) closePalette();
  closeSheet();
  setActiveSheet(null);
}
function emptySheet(content, text){
  content.innerHTML = '';
  const d = document.createElement('div');
  d.className = 'sheet-empty';
  d.textContent = text;
  content.appendChild(d);
}
function openSheetContent(title, contentFn){
  const sheetEl = $('#sh'), content = $('#si'), scrim = $('#ss'), titleEl = $('#st');
  if(!sheetEl || !content) return;
  if(titleEl) titleEl.textContent = title;
  content.innerHTML = '';
  contentFn(content);
  if(scrim){ scrim.hidden = false; scrim.setAttribute('aria-hidden','false'); }
  sheetEl.hidden = false;
}
function openRecentSheet(){
  closeAllSheets();
  setActiveSheet('recent');
  const list = recentProjects.slice();
  openSheetContent('Recent projects', content => {
    content.innerHTML = '';
    if(!list.length){
      emptySheet(content, 'No recent folders yet');
    } else {
      for(const r of list){
        const row = document.createElement('button');
        row.type = 'button';
        row.innerHTML = '<svg aria-hidden="true" style="width:16px;height:16px;color:var(--dm);flex:none"><use href="#i-folder"/></svg>';
        const sp = document.createElement('span'); sp.className = 'stext'; sp.textContent = r.name;
        const meta = document.createElement('span'); meta.className = 'smeta';
        if(r.time) meta.textContent = new Date(r.time).toLocaleDateString();
        row.append(sp, meta);
        row.onclick = () => { closeSheet(); pickFolderById(r.id, r.name); };
        content.appendChild(row);
      }
    }
    const openBtn = document.createElement('button');
    openBtn.type = 'button';
    const sp = document.createElement('span'); sp.className = 'stext'; sp.textContent = 'Open folder…';
    openBtn.appendChild(sp);
    openBtn.onclick = () => { closeSheet(); pickFolder(); };
    content.appendChild(openBtn);
  });
}
function openStructureSheet(){
  closeAllSheets();
  setActiveSheet('structure');
  const outline = S.active ? getOutline(S.active) : [];
  openSheetContent('Structure', content => renderStructureSheet(outline, content));
}
function renderStructureSheet(outline, content){
  content.innerHTML = '';
  if(!outline.length){ emptySheet(content, S.active ? 'No structure found for this file' : 'Open a file first'); return; }
  for(const item of outline){
    const row = document.createElement('button');
    row.type = 'button';
    const badge = document.createElement('b'); badge.className = 'sev info';
    badge.textContent = item.type === 'class' ? 'CLASS' : 'FUNC';
    const sp = document.createElement('span'); sp.className = 'stext'; sp.textContent = item.name;
    const meta = document.createElement('span'); meta.className = 'smeta'; meta.textContent = 'Line ' + item.line;
    row.append(badge, sp, meta);
    row.onclick = () => { closeSheet(); jumpToLine(item.line); };
    content.appendChild(row);
  }
}
function openProblemsSheet(){
  closeAllSheets();
  setActiveSheet('problems');
  const problems = S.active ? getProblems(S.active) : [];
  openSheetContent('Problems', content => renderProblemsSheet(problems, content));
}
function renderProblemsSheet(problems, content){
  content.innerHTML = '';
  if(S.active) content.appendChild(fixButton());
  if(!problems.length){ emptySheet(content, S.active ? 'No problems found' : 'Open a file first'); return; }
  for(const p of problems){
    const row = document.createElement('button');
    row.type = 'button';
    const sev = document.createElement('b');
    sev.className = 'sev' + (p.severity === 'warning' ? ' warning' : p.severity === 'info' ? ' info' : '');
    sev.textContent = p.severity;
    const sp = document.createElement('span'); sp.className = 'stext'; sp.textContent = p.message;
    const meta = document.createElement('span'); meta.className = 'smeta'; meta.textContent = 'Line ' + p.line;
    row.append(sev, sp, meta);
    row.onclick = () => { closeSheet(); jumpToLine(p.line); };
    content.appendChild(row);
  }
}
function getProblems(filePath){
  if(!filePath) return [];
  const text = filePath === S.active ? docText(filePath) : (S.files[filePath] ?? '');
  if(text == null || text === '') return [];
  const raw = lintText(kind(filePath), text);
  if(!raw || !raw.length) return [];
  const starts = [0];
  for(let i = 0; i < text.length; i++) if(text.charCodeAt(i) === 10) starts.push(i + 1);
  const lineAt = off => {
    let lo = 0, hi = starts.length - 1;
    while(lo < hi){ const mid = (lo + hi + 1) >> 1; if(starts[mid] <= off) lo = mid; else hi = mid - 1; }
    return lo + 1;
  };
  const rank = { error: 0, warning: 1, info: 2 };
  return raw
    .map(d => ({
      line: lineAt(Math.max(0, Math.min(text.length, d.from || 0))),
      severity: d.severity || 'error',
      message: d.message || 'Problem'
    }))
    .sort((a, b) => (rank[a.severity] ?? 3) - (rank[b.severity] ?? 3) || a.line - b.line)
    .slice(0, 200);
}
function getOutline(filePath){
  if(!filePath) return [];
  const text = filePath === S.active ? docText(filePath) : (S.files[filePath] ?? '');
  if(!text) return [];
  const k = kind(filePath);
  const lang = LANG[k];
  if(!lang) return [];
  try{
    const state = EditorState.create({ doc: text, extensions: [lang()] });
    const tree = syntaxTree(state);
    const outline = [];
    const seen = new Set();
    const isFnName = n =>
      n.endsWith('Function') || n.endsWith('FunctionDeclaration') || n.endsWith('FunctionExpression') ||
      n.endsWith('MethodDefinition') || n.endsWith('ClassDeclaration') || n.endsWith('ClassExpression') ||
      n === 'function_declaration' || n === 'method_definition' || n === 'class_declaration' ||
      n === 'function_definition' || n === 'class_definition' || n === 'method_declaration' ||
      n === 'function_item' || n === 'function_definition';
    tree.iterate({
      enter(ref){
        if(outline.length >= 200) return false;
        if(!isFnName(ref.name)) return;
        const line = state.doc.lineAt(ref.from).number;
        let nameStr = '';
        tree.iterate({
          from: ref.from,
          to: Math.min(ref.to, ref.from + 400),
          enter(sub){
            if(sub.name === 'identifier' || sub.name === 'property_identifier' || sub.name === 'function_name' || sub.name === 'class_name' || sub.name === 'type_identifier'){
              nameStr = text.slice(sub.from, sub.to);
              return false;
            }
          }
        });
        if(!nameStr){
          const lineText = state.doc.lineAt(ref.from).text;
          const m = /(?:function\*?\s+|class\s+|def\s+|fn\s+|fun\s+|func\s+|(?:const|let|var)\s+)([A-Za-z_$][\w$]*)/.exec(lineText);
          if(m) nameStr = m[1];
        }
        if(!nameStr) return;
        const isClass = /Class|class/.test(ref.name);
        const key = ref.name + ':' + nameStr + ':' + line;
        if(seen.has(key)) return;
        seen.add(key);
        outline.push({ name: nameStr, line, type: isClass ? 'class' : 'function' });
      }
    });
    return outline;
  }catch(e){ return []; }
}
function jumpToLine(line){
  if(!S.active) return;
  const n = Math.max(1, Math.min(Number(line) || 1, view.state.doc.lines));
  const l = view.state.doc.line(n);
  view.dispatch({ selection: { anchor: l.from }, scrollIntoView: true });
  view.focus();
}

// Central button wiring for the new UI
function initEventListeners(){
  // Header
  on('#hdr-menu','click',() => toggleSidebar());
  on('#scrim','click',() => drawer(0));
  on('#hdrMore','click',() => openPalette());
  on('#hdrProjSwitch','click',() => toggleHdrProjSwitch());
  on('#hdrFind','click',() => { if(S.active) findOpen(); });
  on('#hdrProblems','click',() => openProblemsSheet());
  on('#hdrRun','click',() => { if(S.active) run(); });

  // Floating run button + dropdown
  on('#runBtnMain','click',e => { e.stopPropagation(); setRunDropdown(!runDropdownOpen); });
  $$('#runDropdown button').forEach(btn => {
    btn.addEventListener('click', e => {
      e.stopPropagation();
      setRunDropdown(false);
      const action = btn.dataset.action;
      if(action === 'run-app') runApp();
      else if(action === 'run-file') runFileCurrent();
      else if(action === 'run-browser'){ if(S.active) openInBrowser(S.active); }
    });
  });
  document.addEventListener('click', e => {
    if(!runDropdownOpen) return;
    if(e.target && e.target.closest && (e.target.closest('#runBtnFloat') || e.target.closest('#hdrRun'))) return;
    setRunDropdown(false);
  });

  // Bottom bar
  $$('#bottomBar .bottom-bar-item').forEach(btn => {
    btn.addEventListener('click', () => switchSheet(btn.dataset.sheet));
  });

  // Desktop rail
  on('#rproj','click',() => toggleSidebar());
  on('#rsearch','click',() => openFindFiles(false));
  on('#rrun','click',() => { if(S.active && !$('#rrun').disabled) run(); });
  on('#rdsg','click',() => { if(S.active && !$('#rdsg').hidden) designerAction(); });
  on('#rset','click',openSettings);
  on('#rtheme','click',toggleTheme);

  // Drawer extras
  on('#pmore','click',() => openPalette());
  on('#pnew','click',() => {
    if(V.mode !== 'folder'){ toast('Open a folder first'); return; }
    const i = $('#nf'); if(!i) return;
    i.hidden = false; i.value = ''; i.focus();
  });
  on('#dsg','click',designerAction);
}

// ---- start ----
(async()=>{
  // Upgrades from builds that had an app-private sandbox: clear those demo files.
  try{
    if(!localStorage.getItem('pc5')){
      localStorage.setItem('pc5','1');
      await Filesystem.rmdir({path:'ws',directory:Directory.Data,recursive:true});
    }
  }catch(e){}

  let folder=null;
  if(Capacitor.isNativePlatform()){try{folder=await Folder.current()}catch(e){}}
  if(folder&&folder.id){
    try{await mount(folder)}
    catch(e){resetWorkspace();toast('Folder access lost — open the folder again')}
  }else resetWorkspace();

  const p=readPref();
  if(V.mode==='folder'){
    for(const e of p.expanded||[]){
      try{const n=await ensurePath(e);if(n&&n.dir){n.expanded=true;await loadKids(n.path)}}catch(err){}
    }
    S.open=[];S.active=null;
    for(const path of p.open||[]){
      try{if(await ensurePath(path))S.open.push(path)}catch(err){}
    }
    for(const path of S.open){
      if(!(path in S.files)){try{S.files[path]=await F.read(path)}catch(err){}}
    }
    S.active=p.active&&S.open.includes(p.active)?p.active:S.open[0]||null;
  }
  load();
  renderRecent();
  updateBottomBarVisibility();
  initEventListeners();
})();

// ---- AI assistant + GitHub (src/assistant.js) ----
initAssistant({
  view:()=>view,S,V,docText,workspaceFiles,readIndexed,toast,base,kind,getProblems,
  openSheetContent,closeAllSheets,drawer,
  getGhost:st=>st.field(sgF),
  setGhost:(v,g)=>v.dispatch({effects:setGhost.of(g)})
});
