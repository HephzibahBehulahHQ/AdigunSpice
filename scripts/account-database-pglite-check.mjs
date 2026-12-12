// Optional local PostgreSQL WASM runner; no product runtime dependency.
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
const installed=process.env.ADIGUN_TEST_PGLITE_ROOT;
if(!installed)throw Error('Set ADIGUN_TEST_PGLITE_ROOT to a separately installed @electric-sql/pglite package directory');
const {PGlite}=await import(pathToFileURL(resolve(installed,'dist/index.js')).href);
const {pgcrypto}=await import(pathToFileURL(resolve(installed,'dist/contrib/pgcrypto.js')).href);
import {readFileSync} from 'node:fs';
const db=new PGlite({extensions:{pgcrypto},onNotice:notice=>{if(notice.message.includes('PASS:'))console.log(notice.message);}});
const root=resolve(import.meta.dirname,'..')+'/';
try {
 for(const name of ['tests/fixtures/account-provider-bootstrap.sql','server/accounts/migrations/202612120001_adigunspice_product_accounts.sql','server/accounts/migrations/202612120002_adigunspice_ui_sessions.sql','server/accounts/migrations/202612120003_adigunspice_challenges.sql'])await db.exec(readFileSync(root+name,'utf8'));
 await db.exec('create table public.test_results(name text,value jsonb);grant all on public.test_results to anon,authenticated;');
 let sql=readFileSync(root+'tests/fixtures/account-session-checks.sql','utf8');
 sql=sql.replace(/select (public\.adigunspice_\w+\([^\n]+\)) as (\w+) \\gset/g,(_,expr,name)=>`insert into public.test_results values('${name}',to_jsonb(${expr}));`);
 sql=sql.replace(/:'(issued|active|revoked)'/g,(_,name)=>`(select value#>>'{}' from public.test_results where name='${name}')`);
 await db.exec(sql);
 await db.exec(readFileSync(root+'tests/fixtures/account-challenge-checks.sql','utf8'));
 console.log('PostgreSQL WASM schema/role checks passed');
} finally {await db.close();}
