import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {PGlite} from '@electric-sql/pglite';
import {pgcrypto} from '@electric-sql/pglite/contrib/pgcrypto';

test('additive PostgreSQL hardening preserves legacy UUID tickets and enforces live provider identity',async()=>{
 const db=new PGlite({extensions:{pgcrypto}}),a='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',b='bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',sidA='aaaaaaaa-1111-4111-8111-aaaaaaaaaaaa',sidB='bbbbbbbb-1111-4111-8111-bbbbbbbbbbbb',legacy='cccccccc-cccc-4ccc-8ccc-cccccccccccc',other='dddddddd-dddd-4ddd-8ddd-dddddddddddd',proof='f'.repeat(72),password='a'.repeat(64);
 const query=async(sql,params=[]) => (await db.query(sql,params)).rows;
 const claims=async(id,email,sid,extra={})=>{await db.exec('reset role');await query("select set_config('request.jwt.claims',$1,false)",[JSON.stringify({sub:id,email,role:'authenticated',session_id:sid,exp:Math.floor(Date.now()/1000)+3600,is_anonymous:false,amr:[{method:'otp',timestamp:Math.floor(Date.now()/1000)}],...extra})]);await db.exec('set role authenticated')};
 const rpc=async(name,email='a@example.invalid',pass=password)=>(await query(`select public.adigunspice_${name}($1,$2,$3) as ok`,[proof,email,pass]))[0].ok;
 const issue=async id=>(await query("select public.adigunspice_account_ticket($1,'issue',$2,$3) as ok",[proof,id,Date.now()+300000]))[0].ok;
 const owner=async(id,key=proof)=>{await db.exec('reset role;set role anon');try{return (await query('select public.adigunspice_account_ticket_owner($1,$2) as id',[key,id]))[0].id}finally{await db.exec('reset role;set role authenticated')}};
 const verified=async()=>(await query('select public.adigunspice_has_verified_product_session() as ok'))[0].ok;
 try{
 await db.exec(`create role anon;create role authenticated;create schema auth;create schema extensions;create extension pgcrypto with schema extensions;create table auth.users(id uuid primary key,email_confirmed_at timestamptz,is_anonymous boolean not null default false);create table auth.sessions(id uuid primary key,user_id uuid not null references auth.users(id),not_after timestamptz);insert into auth.users(id,email_confirmed_at) values('${a}',now()),('${b}',now());insert into auth.sessions(id,user_id) values('${sidA}','${a}'),('${sidB}','${b}');create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claims',true)::jsonb->>'sub','')::uuid$$;create function auth.jwt() returns jsonb language sql stable as $$select current_setting('request.jwt.claims',true)::jsonb$$;grant usage on schema auth to anon,authenticated;`);
 // Baseline runs only inside this fresh isolated fixture, never against a provider.
 await db.exec(readFileSync(new URL('../../../supabase/migrations/DRAFT_adigunspice_product_accounts.sql',import.meta.url),'utf8'));
 await query('insert into adigunspice_private.account_worker_key(proof_hash) values(sha256(convert_to($1,\'UTF8\')))',[proof]);
 await claims(a,'a@example.invalid',sidA);assert.equal(await rpc('activate_product_account'),true);assert.equal(await rpc('verify_product_session'),true);assert.equal(await issue(legacy),true);
 await db.exec('reset role');const before=await query('select * from adigunspice_private.account_tickets where id=$1',[legacy]);
 const additive=readFileSync(new URL('../../../supabase/migrations/DRAFT_spice_ticket_identity_hardening.sql',import.meta.url),'utf8');await db.exec(additive);
 assert.deepEqual(await query('select * from adigunspice_private.account_tickets where id=$1',[legacy]),before,'existing ticket UUID/session/deadline unchanged');
 assert.equal(await owner(legacy),a);assert.equal(await owner(legacy,'x'.repeat(72)),null,'wrong worker proof denied');
 await claims(a,'a@example.invalid',sidA);assert.equal(await verified(),true);
 await db.exec('reset role');await query("update auth.sessions set not_after=now()-interval '1 second' where id=$1",[sidA]);await claims(a,'a@example.invalid',sidA);assert.equal(await verified(),false);assert.equal(await owner(legacy),null);assert.equal(await issue('10000000-0000-4000-8000-000000000001'),false);
 await db.exec('reset role');await query('update auth.sessions set not_after=null,user_id=$1 where id=$2',[b,sidA]);await claims(a,'a@example.invalid',sidA);assert.equal(await verified(),false);assert.equal(await owner(legacy),null);
 await db.exec('reset role');await query('update auth.sessions set user_id=$1 where id=$2',[a,sidA]);await query('update auth.users set email_confirmed_at=null where id=$1',[a]);await claims(a,'a@example.invalid',sidA);assert.equal(await verified(),false);assert.equal(await owner(legacy),null);
 await db.exec('reset role');await query('update auth.users set email_confirmed_at=now() where id=$1',[a]);
 let counter=2;for(const exp of [Math.floor(Date.now()/1000)-1,null,'malformed',String(Math.floor(Date.now()/1000)+3600),{},true]){await claims(a,'a@example.invalid',sidA,{exp});assert.equal(await verified(),false);assert.equal(await issue('10000000-0000-4000-8000-'+String(counter++).padStart(12,'0')),false)}
 await db.exec('reset role');await query('update auth.users set is_anonymous=true where id=$1',[a]);await claims(a,'a@example.invalid',sidA);assert.equal(await verified(),false,'confirmed anonymous account rejected');assert.equal(await owner(legacy),null);assert.equal(await issue('10000000-0000-4000-8000-000000000010'),false);
 await db.exec('reset role');await query('update auth.users set is_anonymous=false where id=$1',[a]);await query("update auth.sessions set not_after=now()+interval '60 seconds' where id=$1",[sidA]);await claims(a,'a@example.invalid',sidA);assert.equal(await verified(),true);assert.equal(await issue('10000000-0000-4000-8000-000000000011'),false,'ticket cannot exceed provider hard expiry');
 await db.exec('reset role');await query('update auth.sessions set not_after=null where id=$1',[sidA]);await claims(a,'a@example.invalid',sidA,{exp:Math.floor(Date.now()/1000)+60});assert.equal(await verified(),true);assert.equal(await issue('10000000-0000-4000-8000-000000000012'),false,'ticket cannot exceed JWT expiry');
 await claims(a,'a@example.invalid',sidA,{exp:Math.floor(Date.now()/1000)+60});let lease=(await query('select public.adigunspice_account_session_authority($1) as lease',[proof]))[0].lease;assert.ok(lease.expiresAt-lease.serverNow<=60000,'new lease capped by numeric JWT expiry');
 await db.exec('reset role');await query("update auth.sessions set not_after=now()+interval '30 seconds' where id=$1",[sidA]);await db.exec('set role anon');lease=(await query('select public.adigunspice_account_ticket_authority($1,$2) as lease',[proof,legacy]))[0].lease;assert.equal(lease.userId,a);assert.ok(lease.expiresAt-lease.serverNow<=30000,'existing ticket lease capped by shortened provider TTL');await db.exec('reset role');assert.deepEqual(await query('select * from adigunspice_private.account_tickets where id=$1',[legacy]),before,'authority lookup never renews or rewrites legacy ticket');await query('update auth.sessions set not_after=null where id=$1',[sidA]);
 await claims(b,'b@example.invalid',sidB);assert.equal(await rpc('activate_product_account','b@example.invalid'),true);assert.equal(await rpc('verify_product_session','b@example.invalid'),true);assert.equal(await issue(other),true);assert.equal(await owner(other),b);
 await claims(a,'a@example.invalid',sidA);assert.equal(await rpc('reset_product_password','a@example.invalid','c'.repeat(64)),true);assert.equal(await owner(legacy),null,'A reset revokes its legacy ticket');assert.equal(await owner(other),b,'A reset does not revoke B');
 for(const role of ['anon','authenticated']){await db.exec('reset role;set role '+role);for(const table of ['product_accounts','verified_sessions','account_worker_key','guest_trials','account_rate_buckets','account_tickets']){try{await query('select * from adigunspice_private.'+table);assert.fail('private table read must be denied')}catch(error){assert.equal(error.code,'42501')}}}
 await db.exec('reset role');await assert.rejects(db.exec(additive),/already present/);await db.exec('rollback');
 }finally{await db.close()}
});
