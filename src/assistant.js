// AI assistant, "Fix with AI", inline AI suggestions and GitHub push for Kodeku.
// Everything is opt-in: nothing is sent anywhere until the user adds an API key / token in
// "AI & GitHub settings". Keys are kept in this device's localStorage only.
import {EditorView} from '@codemirror/view';

const KEY='pc_ai', PRE={openai:{url:'https://api.openai.com/v1',model:'gpt-4o-mini'},anthropic:{url:'https://api.anthropic.com',model:'claude-sonnet-5-5'}};
const cfg={provider:'openai',...PRE.openai,key:'',lang:'Indonesian',suggest:true,ghToken:'',ghUser:'',ghRepo:'',ghBranch:'main'};
try{Object.assign(cfg,JSON.parse(localStorage.getItem(KEY)||'{}'))}catch(e){}
const saveCfg=()=>{try{localStorage.setItem(KEY,JSON.stringify(cfg))}catch(e){}};
let c=null;               // context handed over by app.js
let chat=[];              // chat history for the assistant sheet
const el=(t,k,x)=>{const e=document.createElement(t);if(k)e.className=k;if(x!=null)e.textContent=x;return e};

// ---------- helpers ----------
export const stripFence=s=>String(s||'').replace(/^\s*```[\w+-]*\n?/,'').replace(/\n?```\s*$/,'');
export function firstCode(s){const m=/```[\w+-]*\n([\s\S]*?)```/.exec(s);return m?m[1].replace(/\n$/,''):null}
export function diffMid(a,b){
  const A=a.split('\n'),B=b.split('\n');let s=0;
  while(s<A.length&&s<B.length&&A[s]===B[s])s++;
  let ea=A.length,eb=B.length;
  while(ea>s&&eb>s&&A[ea-1]===B[eb-1]){ea--;eb--}
  return {start:s+1,rem:A.slice(s,ea),add:B.slice(s,eb)};
}
const enc=new TextEncoder();
export async function blobSha(text){
  const body=enc.encode(text),head=enc.encode('blob '+body.length+'\0'),all=new Uint8Array(head.length+body.length);
  all.set(head);all.set(body,head.length);
  return [...new Uint8Array(await crypto.subtle.digest('SHA-1',all))].map(x=>x.toString(16).padStart(2,'0')).join('');
}
const b64=s=>{let o='';for(const x of enc.encode(s))o+=String.fromCharCode(x);return btoa(o)};

// ---------- AI call (OpenAI-compatible or Anthropic) ----------
export async function callAI(system,msgs,max=2000){
  if(!cfg.key)throw new Error('Add your API key in AI & GitHub settings');
  const base=cfg.url.replace(/\/$/,'');let r;
  if(cfg.provider==='anthropic'){
    r=await fetch(base+'/v1/messages',{method:'POST',headers:{'content-type':'application/json','x-api-key':cfg.key,'anthropic-version':'2023-06-01','anthropic-dangerous-direct-browser-access':'true'},body:JSON.stringify({model:cfg.model,max_tokens:max,system,messages:msgs})});
  }else{
    r=await fetch(base+'/chat/completions',{method:'POST',headers:{'content-type':'application/json',authorization:'Bearer '+cfg.key},body:JSON.stringify({model:cfg.model,max_tokens:max,temperature:.2,messages:[{role:'system',content:system},...msgs]})});
  }
  let j=null;try{j=await r.json()}catch(e){}
  if(!r.ok)throw new Error((j&&(j.error&&j.error.message||j.message))||'AI request failed ('+r.status+')');
  const t=cfg.provider==='anthropic'?(j.content||[]).filter(x=>x.type==='text').map(x=>x.text).join(''):j.choices&&j.choices[0]&&j.choices[0].message.content;
  return t||'';
}

// ---------- GitHub ----------
const BIN=/\.(png|jpe?g|gif|webp|ico|bmp|pdf|zip|jar|apk|aab|so|dex|class|exe|dll|mp3|mp4|wav|ogg|mov|ttf|otf|woff2?|wasm|bin|keystore|jks)$/i;
const SECRET=/(^|\/)(\.env(\..*)?|key\.properties|local\.properties|[^/]*\.(pem|p12|jks|keystore))$/i;
async function gh(path,method='GET',body){
  const r=await fetch('https://api.github.com'+path,{method,headers:{authorization:'Bearer '+cfg.ghToken,accept:'application/vnd.github+json','x-github-api-version':'2022-11-28','content-type':'application/json'},body:body?JSON.stringify(body):undefined});
  let j=null;try{j=await r.json()}catch(e){}
  if(!r.ok){
    const e=new Error(r.status===401?'GitHub token is invalid or expired':(j&&j.message)||'GitHub error '+r.status);e.status=r.status;throw e;
  }
  return j;
}
const refPath=b=>b.split('/').map(encodeURIComponent).join('/');
export async function pushGitHub(message,say){
  const repo=cfg.ghRepo,br=cfg.ghBranch||'main';
  say('Scanning project…');
  const list=await c.workspaceFiles(),files=[],skipped=[];
  for(const f of list){
    if(f.path==='.git'||f.path.startsWith('.git/'))continue;
    if(BIN.test(f.path)||SECRET.test(f.path)||f.size>1048576){skipped.push(f.path);continue}
    let text;try{text=await c.readIndexed(f)}catch(e){skipped.push(f.path);continue}
    files.push({path:f.path,text,sha:await blobSha(text)});
  }
  if(!files.length)throw new Error('No text files to push');
  say('Contacting GitHub…');
  let head=null;
  const getHead=async b=>(await gh(`/repos/${repo}/git/ref/heads/${refPath(b)}`)).object.sha;
  try{head=await getHead(br)}
  catch(e){
    if(e.status===409){ // empty repository: create the first commit through the contents API
      const f=files[0];
      await gh(`/repos/${repo}/contents/${f.path.split('/').map(encodeURIComponent).join('/')}`,'PUT',{message,content:b64(f.text),branch:br});
      head=await getHead(br);
    }else if(e.status===404){
      let info;try{info=await gh(`/repos/${repo}`)}catch(e2){throw new Error(e2.status===404?'Repo not found, or the token has no access to it':e2.message)}
      const dsha=await getHead(info.default_branch);
      await gh(`/repos/${repo}/git/refs`,'POST',{ref:'refs/heads/'+br,sha:dsha});
      head=dsha;
    }else throw e;
  }
  const commit=await gh(`/repos/${repo}/git/commits/${head}`);
  const tree=await gh(`/repos/${repo}/git/trees/${commit.tree.sha}?recursive=1`);
  const remote=new Map((tree.tree||[]).filter(x=>x.type==='blob').map(x=>[x.path,x.sha]));
  const changed=files.filter(f=>remote.get(f.path)!==f.sha);
  if(!changed.length)return {count:0,skipped,url:null};
  const items=[];let n=0;
  for(const f of changed){
    say(`Uploading ${++n}/${changed.length}…`);
    const b=await gh(`/repos/${repo}/git/blobs`,'POST',{content:f.text,encoding:'utf-8'});
    items.push({path:f.path,mode:'100644',type:'blob',sha:b.sha});
  }
  say('Creating commit…');
  const nt=await gh(`/repos/${repo}/git/trees`,'POST',{base_tree:commit.tree.sha,tree:items});
  const nc=await gh(`/repos/${repo}/git/commits`,'POST',{message,tree:nt.sha,parents:[head]});
  await gh(`/repos/${repo}/git/refs/heads/${refPath(br)}`,'PATCH',{sha:nc.sha});
  return {count:changed.length,skipped,url:nc.html_url||`https://github.com/${repo}/commit/${nc.sha}`};
}

// ---------- UI pieces ----------
const css=document.createElement('style');
css.textContent=`.ai{display:flex;flex-direction:column;gap:8px;padding:4px}
.ailog{max-height:42vh;overflow:auto;display:flex;flex-direction:column;gap:8px}
.aim{padding:8px 10px;border-radius:10px;background:var(--pn2);font-size:13px;line-height:1.45;word-break:break-word}
.aim.u{background:var(--sel);align-self:flex-end;max-width:88%;white-space:pre-wrap}
.aitx{white-space:pre-wrap}
.aicode{margin-top:6px;border:1px solid var(--ln);border-radius:8px;overflow:hidden;background:var(--edbg)}
.aicode pre{margin:0;padding:8px;overflow:auto;max-height:200px;font:12px/1.45 var(--mono)}
#si .aicode .aib{display:flex;gap:4px;padding:4px;border-top:1px solid var(--ln)}
#si .aicode .aib button{width:auto;flex:1;min-height:36px;padding:6px 8px;font-size:12px;background:var(--pn);border:1px solid var(--ln);border-radius:6px;justify-content:center}
.airow{display:flex;gap:6px;align-items:flex-end}
.ai textarea,.ai input,.ai select{width:100%;background:var(--edbg);color:var(--fg);border:1px solid var(--ln);border-radius:8px;padding:9px;font:13px var(--ui);min-height:44px}
.ai textarea{resize:none}
#si .ai button.pri{background:var(--ac);color:#fff;justify-content:center;width:auto;border-radius:8px;padding:0 16px;flex:none}
#si .ai button.sec{justify-content:center;border:1px solid var(--ln);border-radius:8px}
#si .ai button:disabled{opacity:.5}
.aif{display:flex;flex-direction:column;gap:3px;font-size:12px;color:var(--dm)}
.aif.ck{flex-direction:row;align-items:center;gap:8px}.aif.ck input{width:auto;min-height:0}
.aih{font-size:12px;color:var(--dm);line-height:1.45}.ai a{color:var(--ac)}
#si .ai a.lnk{display:flex;align-items:center;justify-content:center;min-height:44px;border:1px solid var(--ln);border-radius:8px;text-decoration:none}
.aid{font:12px/1.4 var(--mono);white-space:pre-wrap;padding:6px 8px;border-radius:6px;max-height:34vh;overflow:auto;background:var(--edbg)}
.aid .r{background:color-mix(in srgb,var(--danger) 20%,transparent)}.aid .a{background:color-mix(in srgb,var(--ok) 22%,transparent)}
.ghost{white-space:pre}`;
document.head.appendChild(css);

const inp=(v,type,ph)=>{const i=el('input');i.type=type||'text';i.value=v||'';if(ph)i.placeholder=ph;i.autocomplete='off';i.autocapitalize='off';i.spellcheck=false;return i};
const field=(l,i)=>{const w=el('label','aif');w.append(el('span','',l),i);return w};
const btn=(t,k,fn)=>{const b=el('button',k,t);b.type='button';b.onclick=fn;return b};

function openSettings(){
  c.closeAllSheets();
  c.openSheetContent('AI & GitHub settings',box=>{
    const w=el('div','ai');
    const prov=el('select');
    [['openai','OpenAI-compatible (OpenAI, OpenRouter, Groq, …)'],['anthropic','Anthropic (Claude)']].forEach(([v,t])=>{const o=el('option','',t);o.value=v;prov.append(o)});
    prov.value=cfg.provider;
    const url=inp(cfg.url),model=inp(cfg.model),key=inp(cfg.key,'password','API key'),lang=inp(cfg.lang);
    prov.onchange=()=>{const o=prov.value==='openai'?'anthropic':'openai';
      if(url.value===PRE[o].url)url.value=PRE[prov.value].url;
      if(model.value===PRE[o].model)model.value=PRE[prov.value].model};
    const sg=inp('','checkbox');sg.checked=!!cfg.suggest;
    const sgl=el('label','aif ck');sgl.append(sg,el('span','','Inline AI suggestions while typing (press Tab to accept)'));
    const tok=inp(cfg.ghToken,'password','ghp_… or github_pat_…'),repo=inp(cfg.ghRepo,'text','owner/repo'),br=inp(cfg.ghBranch||'main');
    const save=()=>{Object.assign(cfg,{provider:prov.value,url:url.value.trim()||PRE[prov.value].url,model:model.value.trim()||PRE[prov.value].model,key:key.value.trim(),lang:lang.value.trim()||'English',suggest:sg.checked,ghToken:tok.value.trim(),ghRepo:repo.value.trim(),ghBranch:br.value.trim()||'main'});saveCfg()};
    w.append(
      el('div','aih','AI: your code is sent to the provider you choose below, and only when you ask (or when inline suggestions are on). Keys stay on this device.'),
      field('Provider',prov),field('API address',url),field('Model',model),field('API key',key),field('AI replies in',lang),sgl,
      el('div','aih','GitHub: create a token at github.com/settings/tokens with Contents: read and write (fine-grained) or the repo scope (classic). Add Administration: write only if you want the app to create repos.'),
      field('GitHub token',tok),field('Repository',repo),field('Branch',br),
      btn('Save','pri',()=>{save();c.toast('Settings saved')}),
      btn('Test AI connection','sec',async()=>{save();try{await callAI('Reply with: ok',[{role:'user',content:'ping'}],20);c.toast('AI connected')}catch(e){c.toast(e.message)}}),
      btn('Create new private repo from this name','sec',async()=>{
        save();const name=cfg.ghRepo.split('/').pop();
        if(!cfg.ghToken||!name){c.toast('Add a token and a repo name first');return}
        try{const r=await gh('/user/repos','POST',{name,private:true,description:'Created from Kodeku'});cfg.ghRepo=r.full_name;repo.value=r.full_name;saveCfg();c.toast('Created '+r.full_name)}catch(e){c.toast(e.message)}
      }));
    box.append(w);
  });
}

function context(){
  const v=c.view(),p=c.S.active,sel=v.state.selection.main;let s='';
  const names=Object.keys(c.V.nodes).filter(k=>k&&!c.V.nodes[k].dir).slice(0,150);
  if(names.length)s+='\nProject files (loaded part of the tree):\n'+names.join('\n');
  if(p){const t=c.docText(p);s+=`\n\nActive file: ${p}\n\`\`\`\n${t.length>14000?t.slice(0,14000)+'\n…(truncated)':t}\n\`\`\``}
  if(p&&!sel.empty)s+=`\n\nSelected text:\n\`\`\`\n${v.state.sliceDoc(sel.from,sel.to).slice(0,6000)}\n\`\`\``;
  return s;
}
function applyFile(t){
  if(!c.S.active){c.toast('Open a file first');return}
  const v=c.view();v.dispatch({changes:{from:0,to:v.state.doc.length,insert:t},userEvent:'ai.apply'});c.toast('Applied. Use undo to revert');
}
function insertCode(t){
  if(!c.S.active){c.toast('Open a file first');return}
  const v=c.view(),s=v.state.selection.main;v.dispatch({changes:{from:s.from,to:s.to,insert:t},selection:{anchor:s.from+t.length},userEvent:'ai.apply'});c.toast('Inserted');
}
function codeBlock(code){
  const w=el('div','aicode'),pre=el('pre');pre.textContent=code;
  const row=el('div','aib');
  row.append(btn('Replace file','',()=>applyFile(code)),btn('Insert','',()=>insertCode(code)),btn('Copy','',async()=>{try{await navigator.clipboard.writeText(code);c.toast('Copied')}catch(e){c.toast('Copy failed')}}));
  w.append(pre,row);return w;
}
function renderMsg(m,log){
  const d=el('div','aim '+(m.role==='user'?'u':'a'));
  if(m.role==='user')d.textContent=m.content;
  else{
    const re=/```[\w+-]*\n([\s\S]*?)```/g;let last=0,x;
    while((x=re.exec(m.content))){
      const pre=m.content.slice(last,x.index).trim();if(pre)d.append(el('div','aitx',pre));
      d.append(codeBlock(x[1].replace(/\n$/,'')));last=re.lastIndex;
    }
    const rest=m.content.slice(last).trim();if(rest)d.append(el('div','aitx',rest));
  }
  log.append(d);log.scrollTop=log.scrollHeight;
}
export function openChat(pre,auto){
  if(!cfg.key){openSettings();c.toast('Add your API key first');return}
  c.closeAllSheets();
  c.openSheetContent('AI Assistant',box=>{
    const w=el('div','ai'),log=el('div','ailog'),row=el('div','airow'),ta=el('textarea');
    ta.rows=2;ta.placeholder='Ask about your code, or request a change';ta.value=pre||'';
    const send=async()=>{
      const q=ta.value.trim();if(!q||send.busy)return;send.busy=true;ta.value='';
      const um={role:'user',content:q};chat.push(um);renderMsg(um,log);
      const wait=el('div','aim a','Thinking…');log.append(wait);log.scrollTop=log.scrollHeight;
      try{
        const sys=`You are a coding assistant inside a mobile code editor. Reply in ${cfg.lang}. Be concise. When you change code, give the COMPLETE updated file (or the complete snippet to insert) in one fenced code block so the user can apply it with one tap.`+context();
        const out=await callAI(sys,chat.slice(-10),3000);
        wait.remove();const am={role:'assistant',content:out};chat.push(am);renderMsg(am,log);
      }catch(e){wait.textContent='Failed: '+e.message;chat.pop()}
      send.busy=false;
    };
    const sb=btn('Send','pri',send);
    row.append(ta,sb);
    w.append(log,row,btn('Clear chat','sec',()=>{chat=[];log.replaceChildren()}));
    box.append(w);chat.forEach(m=>renderMsg(m,log));
    if(auto&&pre)send();else setTimeout(()=>ta.focus(),50);
  });
}
function askSel(prompt){openChat(prompt,true)}

async function fixFile(){
  const p=c.S.active;
  if(!p){c.toast('Open a file first');return}
  if(!cfg.key){openSettings();c.toast('Add your API key first');return}
  const text=c.docText(p);
  if(!text.trim()){c.toast('File is empty');return}
  if(text.length>40000){c.toast('File is too large for AI fix (max 40,000 characters)');return}
  c.closeAllSheets();
  c.openSheetContent('AI fix · '+c.base(p),box=>{box.append(el('div','sheet-empty','AI is checking this file…'))});
  const probs=c.getProblems(p).slice(0,30).map(x=>`${x.severity} at line ${x.line}: ${x.message}`).join('\n')||'(the linter found nothing; still look for bugs and syntax errors)';
  let out;
  try{out=await callAI(`You repair code. Fix bugs and syntax errors in the given file, keep its behavior and style, change as little as possible. Reply with the COMPLETE corrected file in ONE fenced code block, then at most 5 short bullet notes about what you changed, written in ${cfg.lang}.`,[{role:'user',content:`File: ${p}\nProblems found:\n${probs}\n\nCode:\n${text}`}],8000)}
  catch(e){c.toast(e.message);c.closeAllSheets();return}
  const fixed=firstCode(out);
  c.closeAllSheets();
  if(fixed==null||fixed===text){c.toast(fixed===text?'AI found nothing to change':'AI did not return code');return}
  const d=diffMid(text,fixed);
  c.openSheetContent('AI fix · '+c.base(p),box=>{
    const w=el('div','ai'),pre=el('div','aid'),show=(arr,cls,sign)=>{for(const l of arr.slice(0,40)){const r=el('div',cls,sign+' '+l);pre.append(r)}if(arr.length>40)pre.append(el('div','',`… ${arr.length-40} more lines`))};
    pre.append(el('div','',`Changes from line ${d.start}:`));show(d.rem,'r','-');show(d.add,'a','+');
    const notes=out.replace(/```[\w+-]*\n[\s\S]*?```/,'').trim();
    w.append(pre);if(notes)w.append(el('div','aitx',notes));
    w.append(btn('Apply fix','pri',()=>{applyFile(fixed);c.closeAllSheets()}),btn('Discard','sec',()=>c.closeAllSheets()));
    box.append(w);
  });
}
export function fixButton(){return btn('Fix this file with AI','sec',fixFile)}

function openPush(){
  if(!cfg.ghToken||!/^[\w.-]+\/[\w.-]+$/.test(cfg.ghRepo)){c.toast(cfg.ghToken?'Choose a repository first':'Connect GitHub first');openGitHub();return}
  if(c.V.mode!=='folder'){c.toast('Open a folder first');return}
  c.closeAllSheets();
  c.openSheetContent('Push to GitHub',box=>{
    const w=el('div','ai'),msg=inp('Update from Kodeku'),st=el('div','aih');
    msg.value='Update from Kodeku';
    const go=btn('Push changes','pri',async()=>{
      go.disabled=true;st.replaceChildren();
      try{
        const r=await pushGitHub(msg.value.trim()||'Update from Kodeku',t=>{st.textContent=t});
        st.textContent=r.count?`Pushed ${r.count} file${r.count>1?'s':''}. `:'Everything is already up to date. ';
        if(r.url){const a=el('a','','View commit');a.href=r.url;a.target='_blank';a.rel='noopener';st.append(a)}
        if(r.skipped.length)st.append(el('div','',`Skipped ${r.skipped.length} binary, large or secret file(s).`));
      }catch(e){st.textContent='Failed: '+e.message}
      go.disabled=false;
    });
    w.append(el('div','aih',`Repo ${cfg.ghRepo}, branch ${cfg.ghBranch||'main'}. Only changed text files are committed. Nothing is ever deleted on GitHub. Files like .env, keystores and key.properties are never pushed.`),field('Commit message',msg),go,st,btn('Settings','sec',openSettings));
    box.append(w);
  });
}

// ---------- GitHub hub: connect account, pick repo, push ----------
export const ghConnected=()=>!!cfg.ghToken;
async function ghVerify(tok){
  const r=await fetch('https://api.github.com/user',{headers:{authorization:'Bearer '+tok,accept:'application/vnd.github+json'}});
  if(!r.ok)throw new Error(r.status===401?'GitHub rejected that token. Check that you copied all of it':'GitHub error '+r.status);
  return (await r.json()).login;
}
export function openGitHub(){
  c.closeAllSheets();
  c.openSheetContent('GitHub',box=>{cfg.ghToken?ghHome(box):ghConnect(box)});
}
function ghConnect(box){
  box.replaceChildren();
  const w=el('div','ai'),tok=inp('','password','Paste your token here');
  const get=el('a','lnk','1. Open GitHub and create a token');
  get.href='https://github.com/settings/tokens/new?scopes=repo&description=Kodeku';get.target='_blank';get.rel='noopener';
  const go=btn('2. Connect','pri',async()=>{
    const t=tok.value.trim();if(!t){c.toast('Paste the token first');return}
    go.disabled=true;
    try{cfg.ghUser=await ghVerify(t);cfg.ghToken=t;saveCfg();c.toast('Connected as @'+cfg.ghUser);ghHome(box)}
    catch(e){c.toast(e.message);go.disabled=false}
  });
  w.append(el('div','aih','GitHub is not connected yet. Connect your account so Kodeku can push your project to a repository.'),
    get,el('div','aih','On the GitHub page: log in, scroll down, tap Generate token, copy it, then come back here and paste it.'),
    field('Token',tok),go);
  box.append(w);
}
function ghHome(box){
  box.replaceChildren();
  const w=el('div','ai');
  w.append(el('div','aih','Connected as @'+(cfg.ghUser||'GitHub user')),
    el('div','aih',/^[\w.-]+\/[\w.-]+$/.test(cfg.ghRepo)?`Repository: ${cfg.ghRepo} (branch ${cfg.ghBranch||'main'})`:'No repository chosen yet.'),
    btn('Push this project','pri',openPush),
    btn('Choose a repository','sec',()=>ghRepos(box)),
    btn('Create a new private repository','sec',()=>ghCreate(box)),
    btn('Disconnect GitHub','sec',()=>{cfg.ghToken='';cfg.ghUser='';saveCfg();c.toast('GitHub disconnected');ghConnect(box)}));
  box.append(w);
}
async function ghRepos(box){
  box.replaceChildren();const w=el('div','ai'),st=el('div','aih','Loading your repositories…');w.append(st);box.append(w);
  try{
    const list=await gh('/user/repos?per_page=100&sort=pushed&affiliation=owner,collaborator');
    st.textContent=list.length?'Tap a repository':'No repositories found. Create a new one.';
    for(const r of list)w.append(btn(r.full_name+(r.private?'  (private)':''),'sec',()=>{cfg.ghRepo=r.full_name;cfg.ghBranch=r.default_branch||'main';saveCfg();c.toast('Using '+r.full_name);ghHome(box)}));
  }catch(e){st.textContent='Failed: '+e.message}
  w.append(btn('Back','sec',()=>ghHome(box)));
}
function ghCreate(box){
  box.replaceChildren();const w=el('div','ai'),name=inp('','text','my-project');
  w.append(field('Repository name',name),btn('Create private repository','pri',async()=>{
    const n=name.value.trim();if(!/^[\w.-]+$/.test(n)){c.toast('Use letters, numbers, dot, dash or underscore');return}
    try{const r=await gh('/user/repos','POST',{name:n,private:true,description:'Created from Kodeku'});cfg.ghRepo=r.full_name;cfg.ghBranch=r.default_branch||'main';saveCfg();c.toast('Created '+r.full_name);ghHome(box)}catch(e){c.toast(e.message)}
  }),btn('Back','sec',()=>ghHome(box)));
  box.append(w);
}

// ---------- inline AI suggestions (shown as the editor's ghost text) ----------
let tm=0,sugId=0,fails=0;
async function suggestRun(v){
  const st=v.state,sel=st.selection.main,p=c.S.active;
  if(!p||!sel.empty||c.getGhost(st)||SECRET.test(p)||c.kind(p)==='form'||fails>=3)return;
  const doc=st.doc,head=sel.head,len=doc.length;if(len<8)return;
  const me=++sugId;
  const before=doc.sliceString(Math.max(0,head-3000),head),after=doc.sliceString(head,Math.min(len,head+500));
  try{
    const out=await callAI('You are an autocomplete engine inside a code editor. Reply with ONLY the text to insert at <CURSOR> (at most 6 lines). Do not repeat code before the cursor. No markdown, no explanation. If nothing useful follows, reply with nothing.',[{role:'user',content:`File: ${p}\n${before}<CURSOR>${after}`}],160);
    fails=0;
    if(me!==sugId)return;
    const nv=c.view();
    if(nv.state.selection.main.head!==head||nv.state.doc.length!==len||c.getGhost(nv.state))return;
    const s=stripFence(out).split('\n').slice(0,6).join('\n').replace(/\s+$/,'');
    if(!s.trim())return;
    c.setGhost(nv,{from:head,at:head,to:head,text:s,cur:s.length});
  }catch(e){fails++}
}
export const aiSugExt=EditorView.updateListener.of(u=>{
  if(!u.docChanged)return;
  sugId++;clearTimeout(tm);
  if(!c||!cfg.key||!cfg.suggest)return;
  if(!u.transactions.some(t=>t.isUserEvent('input')&&!t.isUserEvent('input.accept')))return;
  tm=setTimeout(()=>suggestRun(u.view),1100);
});

// ---------- wiring ----------
export function aiCommands(file,folder){
  const l=[{label:'GitHub…',keywords:'connect login account repo git',run:openGitHub},{label:'AI Assistant…',keywords:'chat ask claude gpt help',run:()=>openChat()}];
  if(file)l.push(
    {label:'Fix file with AI',keywords:'auto fix repair bug error syntax',run:fixFile},
    {label:'Explain selection with AI',keywords:'what does this do',run:()=>askSel('Explain this code step by step.')},
    {label:'Improve selection with AI',keywords:'refactor clean optimize',run:()=>askSel('Improve and refactor this code. Return the complete replacement.')});
  if(folder)l.push({label:'Push to GitHub…',keywords:'commit deploy git upload sync',run:openPush});
  l.push({label:'AI & GitHub settings…',keywords:'api key token repo',run:openSettings});
  return l;
}
export function initAssistant(x){
  c=x;
  const on=(id,fn)=>{const e=document.getElementById(id);if(e)e.addEventListener('click',fn)};
  on('hdrAI',()=>openChat());
  on('ghb',()=>{c.drawer(0);openGitHub()});
  on('aib',()=>{c.drawer(0);openSettings()});
}
