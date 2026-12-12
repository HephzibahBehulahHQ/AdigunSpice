-- Runs after account-session-checks.sql in a fresh synthetic auth database.
select set_config('request.jwt.claims',jsonb_build_object('sub','ccfb3da3-c917-44ed-b284-e7882f7b0b9a',
 'session_id','10000000-0000-4000-8000-000000000001','email','one@example.test',
 'amr',jsonb_build_array(jsonb_build_object('method','otp','timestamp',extract(epoch from statement_timestamp()))))::text,false);
update adigunspice_private.product_accounts set password_hash=extensions.crypt(repeat('a',64),extensions.gen_salt('bf',4)) where login_email='one@example.test';
set role anon;
select pg_temp.check(public.adigunspice_begin_challenge(repeat('b',72),repeat('1',64),'sign-in','one@example.test',repeat('a',64)),'worker creates challenge');
select pg_temp.check(not public.adigunspice_begin_challenge(repeat('b',72),repeat('1',64),'sign-in','one@example.test',repeat('a',64)),'same challenge cannot reset its lifetime');
select pg_temp.check(public.adigunspice_cancel_challenge(repeat('b',72),repeat('1',64)),'cancel pending challenge');
reset role;
set role authenticated;
select pg_temp.check(public.adigunspice_finish_challenge(repeat('b',72),repeat('1',64),repeat('2',64)) is null,'cancel before finish denies issuance');
reset role;
select pg_temp.check(not exists(select 1 from adigunspice_private.verified_sessions),'cancel does not verify provider session');
select public.adigunspice_begin_challenge(repeat('b',72),repeat('3',64),'sign-in','one@example.test',repeat('a',64));
set role authenticated;
select pg_temp.check(public.adigunspice_finish_challenge(repeat('b',72),repeat('3',64),repeat('4',64))->>'ownerId'='ccfb3da3-c917-44ed-b284-e7882f7b0b9a','atomic verification issues owner-bound session');
select pg_temp.check(public.adigunspice_finish_challenge(repeat('b',72),repeat('3',64),repeat('5',64)) is null,'completed challenge cannot replay');
reset role;
set role anon;
select pg_temp.check(public.adigunspice_cancel_challenge(repeat('b',72),repeat('3',64)),'cancel after finish succeeds');
select pg_temp.check(public.adigunspice_read_ui_session(repeat('b',72),repeat('4',64)) is null,'cancel invalidates a late reply credential');
select pg_temp.check(not public.adigunspice_cancel_challenge(repeat('x',72),repeat('3',64)),'wrong worker cannot cancel');
do $$ begin
 begin perform * from adigunspice_private.account_challenges; raise exception 'FAIL: direct challenge read';
 exception when insufficient_privilege then raise notice 'PASS: challenge table is private'; end;
 begin perform public.adigunspice_finish_challenge(repeat('b',72),repeat('3',64),repeat('6',64)); raise exception 'FAIL: anonymous completion';
 exception when insufficient_privilege then raise notice 'PASS: anonymous completion denied'; end;
end; $$;
reset role;
-- Expired challenges cannot mutate accounts.
select public.adigunspice_begin_challenge(repeat('b',72),repeat('7',64),'reset-password','one@example.test',repeat('d',64));
update adigunspice_private.account_challenges set expires_at=clock_timestamp()-interval '1 second' where key_hash=sha256(convert_to(repeat('7',64),'UTF8'));
select pg_temp.check(public.adigunspice_finish_challenge(repeat('b',72),repeat('7',64),repeat('8',64)) is null,'expired reset challenge denied');
select pg_temp.check(adigunspice_private.check_product_password(repeat('b',72),'one@example.test',repeat('a',64)),'expired challenge preserves password');
-- Cancellation also fences password mutation, not just session issuance.
select public.adigunspice_begin_challenge(repeat('b',72),repeat('9',64),'reset-password','one@example.test',repeat('d',64));
select public.adigunspice_cancel_challenge(repeat('b',72),repeat('9',64));
select pg_temp.check(public.adigunspice_finish_challenge(repeat('b',72),repeat('9',64),repeat('a',64)) is null,'cancelled password reset denied');
select pg_temp.check(adigunspice_private.check_product_password(repeat('b',72),'one@example.test',repeat('a',64)),'cancelled reset preserves password');
-- A collision must roll back the provider verification inserted in the same transaction.
insert into auth.sessions values('10000000-0000-4000-8000-000000000002','ccfb3da3-c917-44ed-b284-e7882f7b0b9a');
select set_config('request.jwt.claims',(auth.jwt()||jsonb_build_object('session_id','10000000-0000-4000-8000-000000000002'))::text,false);
select public.adigunspice_begin_challenge(repeat('b',72),repeat('a',64),'sign-in','one@example.test',repeat('a',64));
do $$ begin
 begin
  perform public.adigunspice_finish_challenge(repeat('b',72),repeat('a',64),repeat('4',64));
  raise exception 'FAIL: expected issuance collision';
 exception when raise_exception then
  if sqlerrm <> 'Product session issuance unavailable' then raise; end if;
 end;
end; $$;
select pg_temp.check(not exists(select 1 from adigunspice_private.verified_sessions where session_id='10000000-0000-4000-8000-000000000002'),'failed issuance rolls back provider verification');
select pg_temp.check(not exists(select 1 from adigunspice_private.account_challenges where key_hash=sha256(convert_to(repeat('a',64),'UTF8')) and completed_at is not null),'failed issuance does not complete challenge');
select pg_temp.check(public.adigunspice_finish_challenge(repeat('b',72),repeat('a',64),repeat('b',64))->>'ownerId'='ccfb3da3-c917-44ed-b284-e7882f7b0b9a','retry after atomic rollback can complete with unused key');
select public.adigunspice_begin_challenge(repeat('b',72),repeat('c',64),'reset-password','one@example.test',repeat('d',64));
select pg_temp.check(public.adigunspice_finish_challenge(repeat('b',72),repeat('c',64),repeat('d',64))->>'step'='password-reset','uncancelled verified reset completes');
select pg_temp.check(adigunspice_private.check_product_password(repeat('b',72),'one@example.test',repeat('d',64)),'reset applies new product password');
select pg_temp.check(public.adigunspice_read_ui_session(repeat('b',72),repeat('b',64)) is null,'reset invalidates previous UI session');
insert into auth.users values('30000000-0000-4000-8000-000000000003');
insert into auth.sessions values('10000000-0000-4000-8000-000000000003','30000000-0000-4000-8000-000000000003');
select set_config('request.jwt.claims',(auth.jwt()||jsonb_build_object('sub','30000000-0000-4000-8000-000000000003','session_id','10000000-0000-4000-8000-000000000003','email','three@example.test'))::text,false);
select public.adigunspice_begin_challenge(repeat('b',72),repeat('e',64),'register','three@example.test',repeat('a',64));
select public.adigunspice_cancel_challenge(repeat('b',72),repeat('e',64));
select pg_temp.check(public.adigunspice_finish_challenge(repeat('b',72),repeat('e',64),repeat('f',64)) is null,'cancelled registration denied');
select pg_temp.check(not exists(select 1 from adigunspice_private.product_accounts where login_email='three@example.test'),'cancelled registration creates no account');
select public.adigunspice_begin_challenge(repeat('b',72),repeat('f',64),'register','three@example.test',repeat('a',64));
select pg_temp.check(public.adigunspice_finish_challenge(repeat('b',72),repeat('f',64),repeat('e',64))->>'step'='registered','uncancelled verified registration completes');
select pg_temp.check(exists(select 1 from adigunspice_private.product_accounts where user_id='30000000-0000-4000-8000-000000000003' and login_email='three@example.test'),'registration binds verified owner');
