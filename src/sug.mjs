// Built-in suggestion rules: finish half-typed syntax. "¦" = cursor after accepting, \t = one indent, \n = newline + current indent.
import {expand,LK} from './snip.mjs';
const CL='js java cs cpp php kt',B='{\n\t¦\n}',VOID=new Set('br img input meta link hr area base col embed source track wbr'.split(' '));
const sp=p=>/\s$/.test(p)?'':' ',op=p=>(p.match(/\(/g)||[]).length-(p.match(/\)/g)||[]).length,cb=p=>')'.repeat(Math.max(op(p),0));
const fin=p=>!/[:,(\[{=<>+\-*\/&|!%.]$|\b(and|or|not|in|is)$/.test(p);
const ctl=p=>{const o=op(p);return o>0?cb(p)+' '+B:o===0&&/\)$/.test(p)?sp(p)+B:null};
const dcl=p=>{const o=op(p);return o>0?cb(p)+' '+B:/\)(\s*:\s*[\w<>?,.\[\]]+)?$/.test(p)?sp(p)+B:null};
const bl=p=>fin(p)?sp(p)+B:null;
const pb=p=>{const o=op(p);return o>0?cb(p)+':\n\t¦':fin(p)?':\n\t¦':null};
const MOD=String.raw`(?:(?:public|private|protected|internal|static|final|abstract|virtual|override|async|inline|open|suspend|pub)\s+)*`;
const NOT=String.raw`(?!(?:return|new|else|throw|await|delete|using|case|yield|echo|print)\b)`;
const R=[
['js java cs cpp php',/^for\s*\((?:(?:let|var|const|int|long|size_t|auto)\s+)?\$?(\w+)\s*=\s*\d+;?$/,(m,p,k)=>{const v=(k==='php'?'$':'')+m[1];return (p.endsWith(';')?' ':'; ')+v+' < n; '+v+'++) '+B}],
['js java cs cpp php',/^for\s*\($/,(m,p,k)=>(k==='php'?'$i = 0; $i < $n; $i++':(k==='js'?'let':'int')+' i = 0; i < n; i++')+') '+B],
['cs',/^foreach\s*\($/,'var item in items) '+B],
['php',/^foreach\s*\($/,'$items as $item) '+B],
['kt',/^for\s*\($/,'i in 0 until n) '+B],
['kt',/^when\s*\(/,(m,p)=>cb(p)+' {\n\t¦ ->\n\telse ->\n}'],
[CL,/^(?:\}\s*)?(?:else\s+)?(?:if|while|switch|for|foreach|catch)\s*\(/,(m,p)=>ctl(p)],
[CL,/^(?:\}\s*)?else$/,(m,p)=>sp(p)+B],
[CL,/^try$/,(m,p,k)=>sp(p)+'{\n\t¦\n} catch ('+{js:'err',java:'Exception e',cs:'Exception ex',cpp:'const std::exception& e',php:'Exception $e',kt:'e: Exception'}[k]+') {\n\t\n}'],
[CL,/^(?:(?:export|default|public|private|protected|internal|abstract|final|sealed|open|static|partial|data)\s+)*(?:class|interface|enum|object|struct|namespace)\s+\w+(?:\s*(?:extends|implements|:)\s*[\w<>,.\s]+)?$/,(m,p,k)=>k==='kt'&&/^data/.test(p)?null:sp(p)+(k==='cpp'?'{\n\t¦\n};':B)],
['java',/^(?:public\s+)?static\s+void\s+main\($/,'String[] args) '+B],
['java',/^(?:public\s+)?static\s+void\s+main$/,'(String[] args) '+B],
['cs',/^(?:public\s+)?static\s+void\s+Main\($/,'string[] args) '+B],
['cpp',/^int\s+main\($/,') {\n\t¦\n\treturn 0;\n}'],
['js',/^(?:export\s+)?(?:default\s+)?(?:async\s+)?function\b/,(m,p)=>/function\s*\*?\s*\w+$/.test(p)?'(¦) {\n\t\n}':dcl(p)],
['js',/=>$/,(m,p,k,i,post)=>sp(p)+B+post],
['js',/^(?:const|let)\s+(\w+)\s*=\s*await\s+fetch\(/,(m,p)=>{const t=';\nconst data = await '+m[1]+'.json();¦';return op(p)>0?cb(p)+t:/\)$/.test(p)?t:null}],
['js',/\.addEventListener\($/,'"click", () => {\n\t¦\n});'],
['js',/^console\.$/,'log(¦);'],['js',/^console\.log\($/,'¦);'],
['java',/^System\.$/,'out.println(¦);'],['java',/^System\.out\.println\($/,'"¦");'],
['cs',/^Console\.$/,'WriteLine(¦);'],['cs',/^Console\.WriteLine\($/,'"¦");'],
['cpp',/^(?:std::)?cout\s*<<$/,' "¦" << std::endl;'],['cpp',/^printf\($/,'"¦\\n");'],
['php',/^echo$/,' "¦";'],['kt',/^println\($/,'"¦")'],
['kt php',new RegExp('^'+MOD+String.raw`(?:fun|function)\s+\w+$`),'(¦) '+B],
['kt php',new RegExp('^'+MOD+String.raw`(?:fun|function)\s+\w*\s*\(`),(m,p)=>dcl(p)],
['java cs cpp',new RegExp('^'+MOD+NOT+String.raw`[\w<>\[\]:*&?,.]+\s+\w+\s*\(`),(m,p)=>dcl(p)],
['py',/^(?:async\s+)?def\s+\w+$/,'(¦):\n\t'],
['py',/^(?:async\s+)?def\s+\w+\s*\(/,(m,p)=>{const o=op(p);return o>0?cb(p)+':\n\t¦':/\)(\s*->\s*[\w\[\], .|]+)?$/.test(p)?':\n\t¦':null}],
['py',/^class\s+\w+/,(m,p)=>pb(p)],
['py',/^(?:if|elif|while)\s+\S/,(m,p)=>pb(p)],
['py',/^else$/,':\n\t¦'],
['py',/^for\s+\w+$/,' in range(¦):\n\t'],
['py',/^for\s+[\w,\s]+\s+in$/,' ¦:\n\t'],
['py',/^for\s+[\w,\s]+\s+in\s+\S/,(m,p)=>pb(p)],
['py',/^try$/,':\n\t¦\nexcept Exception as e:\n\tpass'],
['py',/^except$/,' Exception as e:\n\t¦'],
['py',/^except\s+\w+(?:\s+as\s+\w+)?$/,':\n\t¦'],
['py',/^with\s+\S/,(m,p)=>/\bas\s+\w+$/.test(p)?':\n\t¦':op(p)>0?cb(p)+' as f:\n\t¦':/\)$/.test(p)?' as f:\n\t¦':null],
['rs',/^(?:pub\s+)?(?:async\s+)?fn\s+\w+$/,'(¦) '+B],
['rs',/^(?:pub\s+)?(?:async\s+)?fn\s+\w+\s*[(<]/,(m,p)=>{const o=op(p);return o>0?cb(p)+' '+B:/\)(\s*->\s*[\w<>&:\[\]' ,()]+)?$/.test(p)?sp(p)+B:null}],
['rs',/^match\s+\S/,(m,p)=>fin(p)?sp(p)+'{\n\t¦ => ,\n}':null],
['rs',/^(?:if|while)\s+\S/,(m,p)=>bl(p)],
['rs',/^for\s+\w+$/,' in ¦ {\n\t\n}'],['rs',/^for\s+\w+\s+in$/,' ¦ {\n\t\n}'],['rs',/^for\s+\w+\s+in\s+\S/,(m,p)=>bl(p)],
['rs',/^(?:pub\s+)?(?:struct|enum|trait)\s+\w+(?:<.*>)?$/,(m,p)=>sp(p)+B],
['rs',/^impl\b.*\S$/,(m,p)=>bl(p)],['rs',/^(?:loop|else)$/,(m,p)=>sp(p)+B],
['rs',/^let\s+(?:mut\s+)?\w+\s*=\s*(?:Vec|String|HashMap)$/,'::new();'],['rs',/^println!\($/,'"¦");'],
['go',/^func\s+\w+$/,'(¦) '+B],
['go',/^func\b/,(m,p)=>{const o=op(p);return o>0?cb(p)+' '+B:/\)(\s+[\w*\[\].]+)?$/.test(p)?sp(p)+B:null}],
['go',/^if err != nil$/,' {\n\treturn ¦err\n}'],
['go',/^for\s+(\w+)\s*:=\s*0;?$/,(m,p)=>(p.endsWith(';')?' ':'; ')+m[1]+' < n; '+m[1]+'++ '+B],
['go',/^(?:if|for|switch)\s+\S/,(m,p)=>bl(p)],['go',/^for$/,' ¦ {\n\t\n}'],['go',/^(?:\}\s*)?else$/,(m,p)=>sp(p)+B],
['go',/^type\s+\w+\s+(?:struct|interface)$/,(m,p)=>sp(p)+B],['go',/^fmt\.$/,'Println(¦)'],['go',/^fmt\.Println\($/,'"¦")'],
['sql',/^select$/i,' * FROM ¦table;'],
['sql',/^select\s+.+\bfrom\s+\w+$/i,'\nWHERE ¦condition;'],
['sql',/^select\s+(?!.*\bfrom\b).*[\w*)]$/i,'\nFROM ¦table;'],
['sql',/^from\s+\w+$/i,'\nWHERE ¦condition;'],
['sql',/^insert\s+into\s+\w+$/i,' (¦columns)\nVALUES (values);'],
['sql',/^create\s+table\s+\w+$/i,' (\n\tid INT PRIMARY KEY,\n\t¦\n);'],
['sql',/^update\s+\w+$/i,'\nSET ¦column = value\nWHERE condition;'],
['sql',/^delete\s+from\s+\w+$/i,'\nWHERE ¦condition;'],
['yaml',/^(?:ports|volumes|steps|dependencies|args|command)\s*:$/,'\n\t- ¦'],
['yaml',/^(?:services|jobs|env|environment|with|on)\s*:$/,'\n\t¦'],
['html xml',/^<([A-Za-z][\w:-]*)(?:\s[^<>]*)?>$/,(m,p,k)=>/\/>$/.test(p)||(k==='html'&&VOID.has(m[1].toLowerCase()))?null:'¦</'+m[1]+'>'],
['html',/^(?:div|span|h[1-6]|section|article|header|footer|nav|main|li|label|button|pre|code)$/,m=>'<'+m[0]+'>¦</'+m[0]+'>',true],
['html',/^([a-z][a-z0-9]*)?((?:[.#][\w-]+)+)$/,m=>{const id=(m[2].match(/#([\w-]+)/)||[])[1],cl=[...m[2].matchAll(/\.([\w-]+)/g)].map(x=>x[1]),t=m[1]||'div';return '<'+t+(id?' id="'+id+'"':'')+(cl.length?' class="'+cl.join(' ')+'"':'')+'>¦</'+t+'>'},true],
['css',/^[^{};]+\{$/,'\n\t¦\n}'],
['css',/^[\w-]+:\s*[^;{}]+$/,(m,p,k,ind)=>ind&&fin(p)?';':null]
];
R.forEach(r=>{r[0]=r[0].split(' ')});
export function sug(st,k){
  const sel=st.selection.main;if(!sel.empty)return null;
  const l=st.doc.lineAt(sel.head),pre=l.text.slice(0,sel.head-l.from),post=l.text.slice(sel.head-l.from),p=pre.trim();
  if(p.length<2)return null;
  if(l.number<st.doc.lines&&/^\s*\{/.test(st.doc.line(l.number+1).text))return null;
  const ind=pre.match(/^\s*/)[0],hd=sel.head;
  const tpl=!post&&pre.endsWith(p)&&LK[k]&&LK[k][k==='sql'?p.toLowerCase():p];
  if(tpl)return {from:hd-p.length,at:hd,to:l.to,...expand(tpl,k,ind)};
  if(!/^[)\]}"'`]*$/.test(post))return null;
  for(const [ks,re,fn,rep] of R){
    if(!ks.includes(k))continue;const m=p.match(re);if(!m)continue;
    const s=typeof fn==='string'?fn:fn(m,p,k,ind,post);if(!s)continue;
    return {from:rep?hd-p.length:hd,at:hd,to:l.to,...expand(s,k,ind)};
  }
  return null;
}
