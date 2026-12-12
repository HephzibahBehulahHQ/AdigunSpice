// Candidate UI strings only; this report is a work inventory, not a completion certificate.
import {createRequire} from 'node:module';
import {readFileSync,readdirSync,mkdirSync,writeFileSync} from 'node:fs';
import {resolve,relative} from 'node:path';
const root=resolve(import.meta.dirname,'..');
const {parse}=createRequire(new URL('../simulator/ui/package.json',import.meta.url))('@babel/parser');
const source=resolve(root,'simulator/ui/src');
const messages={...JSON.parse(readFileSync(resolve(source,'i18n/shared-messages.json'))),...JSON.parse(readFileSync(resolve(source,'i18n/native-messages.json')))};
const found=new Map();let files=0;
function scan(directory){for(const entry of readdirSync(directory,{withFileTypes:true})){
 const path=resolve(directory,entry.name);if(entry.isDirectory()){if(!['engine','test','tests','__tests__'].includes(entry.name))scan(path);continue;}
 if(!/\.(?:ts|tsx)$/.test(entry.name)||/\.(?:test|spec)\./.test(entry.name))continue;
 files++;const ast=parse(readFileSync(path,'utf8'),{sourceType:'module',plugins:['typescript',...(path.endsWith('.tsx')?['jsx']:[])]});
 function add(text,node,kind){text=text.replace(/\s+/g,' ').trim();if(!/[A-Za-z]/.test(text))return;
  if(!found.has(text))found.set(text,{text,sites:[],catalogued:!!messages[text]});
  found.get(text).sites.push({file:relative(root,path),line:node.loc.start.line,kind});
 }
 function visit(node){
  if(!node||typeof node!=='object')return;
  if(node.type==='JSXText')add(node.value,node,'jsx-text');
  if(node.type==='JSXAttribute'&&['title','placeholder','aria-label','alt'].includes(node.name.name)&&node.value?.type==='StringLiteral')add(node.value.value,node,'attribute');
  if(node.type==='ObjectProperty'&&['label','disabledHint','description'].includes(node.key.name??node.key.value)&&node.value.type==='StringLiteral')add(node.value.value,node,'label-candidate');
  if(node.type==='CallExpression'&&node.callee.type==='Identifier'&&node.callee.name==='t'&&node.arguments[0]?.type==='StringLiteral')add(node.arguments[0].value,node,'translation-call');
  for(const [key,value] of Object.entries(node))if(!['loc','comments','tokens'].includes(key)){
   if(Array.isArray(value))value.forEach(visit);else if(value?.type)visit(value);
  }
 }visit(ast);
}}
scan(source);
const entries=[...found.values()].sort((a,b)=>a.text.localeCompare(b.text));
const report={schema:1,complete:false,files,candidateStrings:entries.length,cataloguedCandidates:entries.filter(row=>row.catalogued).length,
 note:'Candidates include engineering labels and JSX fragments requiring review. Catalog presence does not prove a rendered surface is wired to translation. Manuals, media captions and runtime/provider strings require separate coverage.',entries};
mkdirSync(resolve(root,'.work'),{recursive:true});writeFileSync(resolve(root,'.work/native-locale-inventory.json'),JSON.stringify(report,null,2));
console.log(JSON.stringify({...report,entries:undefined},null,2));
