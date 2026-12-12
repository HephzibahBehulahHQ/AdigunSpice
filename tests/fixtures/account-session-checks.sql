create function pg_temp.check(condition boolean, message text) returns void language plpgsql as $$
begin if condition is distinct from true then raise exception 'FAIL: %',message; end if;
raise notice 'PASS: %',message; end; $$;
insert into adigunspice_private.account_worker_key(proof_hash) values(sha256(convert_to(repeat('b',72),'UTF8')));
insert into auth.users values('ccfb3da3-c917-44ed-b284-e7882f7b0b9a'),('f8eceeb2-a491-4a14-87da-f044825ed315');
insert into auth.sessions values('10000000-0000-4000-8000-000000000001','ccfb3da3-c917-44ed-b284-e7882f7b0b9a');
insert into adigunspice_private.product_accounts(user_id,login_email,password_hash) values
 ('ccfb3da3-c917-44ed-b284-e7882f7b0b9a','one@example.test','fixture'),
 ('f8eceeb2-a491-4a14-87da-f044825ed315','two@example.test','fixture');
insert into adigunspice_private.verified_sessions(session_id,user_id,expires_at) values
 ('10000000-0000-4000-8000-000000000001','ccfb3da3-c917-44ed-b284-e7882f7b0b9a',clock_timestamp()+interval '12 hours');
set request.jwt.claims='{"sub":"ccfb3da3-c917-44ed-b284-e7882f7b0b9a","session_id":"10000000-0000-4000-8000-000000000001","is_anonymous":false}';
set role authenticated;
select public.adigunspice_issue_ui_session(repeat('b',72),repeat('c',64)) as issued \gset
reset role;
select pg_temp.check(:'issued'::jsonb->>'ownerId'='ccfb3da3-c917-44ed-b284-e7882f7b0b9a','issued owner is the verified provider owner');
select pg_temp.check((:'issued'::jsonb->>'expiresAt')::bigint-(:'issued'::jsonb->>'serverNow')::bigint between 28799000 and 28800000,'database limits session to eight hours');
select pg_temp.check(public.adigunspice_issue_ui_session(repeat('b',72),repeat('c',64)) is null,'same key cannot extend or reissue');
set request.jwt.claims='{"sub":"f8eceeb2-a491-4a14-87da-f044825ed315","session_id":"10000000-0000-4000-8000-000000000001"}';
select pg_temp.check(public.adigunspice_issue_ui_session(repeat('b',72),repeat('d',64)) is null,'another owner cannot borrow a provider session');
set request.jwt.claims='{}';
select pg_temp.check(public.adigunspice_issue_ui_session(repeat('b',72),repeat('d',64)) is null,'missing identity cannot issue a session');
set role anon;
select public.adigunspice_read_ui_session(repeat('b',72),repeat('c',64)) as active \gset
reset role;
select pg_temp.check(:'active'::jsonb->>'ownerId'='ccfb3da3-c917-44ed-b284-e7882f7b0b9a','worker proof can read current session owner');
select pg_temp.check(public.adigunspice_read_ui_session(repeat('x',72),repeat('c',64)) is null,'wrong worker proof cannot read session');
select pg_temp.check(public.adigunspice_revoke_ui_session(repeat('x',72),repeat('c',64)) is false,'wrong worker proof cannot revoke session');
select pg_temp.check(public.adigunspice_read_ui_session(repeat('b',72),'malformed') is null,'malformed credential fails closed');
set role anon;
select public.adigunspice_revoke_ui_session(repeat('b',72),repeat('c',64)) as revoked \gset
reset role;
select pg_temp.check(:'revoked'::boolean,'worker can revoke its product session');
select pg_temp.check(public.adigunspice_read_ui_session(repeat('b',72),repeat('c',64)) is null,'revoked session replay is denied');
select pg_temp.check(public.adigunspice_revoke_ui_session(repeat('b',72),repeat('c',64)),'revocation is idempotent');
-- Confirm grants, not just superuser behavior.
set role anon;
do $$ begin
  begin perform * from adigunspice_private.ui_sessions; raise exception 'FAIL: anonymous direct table access';
  exception when insufficient_privilege then raise notice 'PASS: anonymous direct table access denied'; end;
  begin perform public.adigunspice_issue_ui_session(repeat('b',72),repeat('e',64)); raise exception 'FAIL: anonymous issuance';
  exception when insufficient_privilege then raise notice 'PASS: anonymous issuance denied'; end;
end; $$;
reset role;
set role authenticated;
do $$ begin
  begin perform * from adigunspice_private.ui_sessions; raise exception 'FAIL: authenticated direct table access';
  exception when insufficient_privilege then raise notice 'PASS: authenticated direct table access denied'; end;
end; $$;
reset role;
set request.jwt.claims='{"sub":"ccfb3da3-c917-44ed-b284-e7882f7b0b9a","session_id":"10000000-0000-4000-8000-000000000001"}';
select public.adigunspice_issue_ui_session(repeat('b',72),repeat('e',64));
update adigunspice_private.ui_sessions set expires_at=clock_timestamp()-interval '1 second' where key_hash=sha256(convert_to(repeat('e',64),'UTF8'));
select pg_temp.check(public.adigunspice_read_ui_session(repeat('b',72),repeat('e',64)) is null,'expired registry record denied');
select public.adigunspice_issue_ui_session(repeat('b',72),repeat('f',64));
delete from adigunspice_private.verified_sessions;
select pg_temp.check(public.adigunspice_read_ui_session(repeat('b',72),repeat('f',64)) is null,'password-reset session removal invalidates UI session');
select pg_temp.check(not exists(select 1 from adigunspice_private.ui_sessions),'deleted provider verification cascades through UI registry');
