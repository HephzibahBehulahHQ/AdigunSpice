// Isolated PostgreSQL fixture. No ports, provider connection, or production schema changes.
import {spawnSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {randomUUID} from 'node:crypto';
const container='adigunspice-account-test-'+randomUUID();
const image=process.env.ADIGUN_TEST_POSTGRES_IMAGE||'postgres:17-alpine';
function docker(args,input){
 const result=spawnSync('docker',args,{input,encoding:'utf8',maxBuffer:4*1024*1024});
 if(result.status!==0)throw Error(result.stderr||result.stdout||String(result.error));
 return result.stdout+result.stderr;
}
try {
 docker(['run','--rm','--detach','--network','none','--name',container,'--env','POSTGRES_PASSWORD=isolated-test-only',image]);
 let ready=false;
 for(let attempt=0;attempt<60;attempt++){
  if(spawnSync('docker',['exec',container,'pg_isready','-U','postgres'],{stdio:'ignore'}).status===0){ready=true;break;}
  await new Promise(resolve=>setTimeout(resolve,500));
 }
 if(!ready)throw Error('Isolated PostgreSQL did not start');
 const bootstrap=readFileSync(new URL('../tests/fixtures/account-provider-bootstrap.sql',import.meta.url),'utf8');
 const migrations=['202612120001_adigunspice_product_accounts.sql','202612120002_adigunspice_ui_sessions.sql','202612120003_adigunspice_challenges.sql']
  .map(name=>readFileSync(new URL('../server/accounts/migrations/'+name,import.meta.url),'utf8')).join('\n');
 const checks=readFileSync(new URL('../tests/fixtures/account-session-checks.sql',import.meta.url),'utf8');
 const output=docker(['exec','-i',container,'psql','-U','postgres','--no-psqlrc','--set','ON_ERROR_STOP=1'],bootstrap+'\n'+migrations+'\n'+checks+'\n'+readFileSync(new URL('../tests/fixtures/account-challenge-checks.sql',import.meta.url),'utf8'));
 console.log(output.split('\n').filter(line=>line.includes('PASS:')).join('\n'));
}finally{
 spawnSync('docker',['rm','--force',container],{stdio:'ignore'});
}
