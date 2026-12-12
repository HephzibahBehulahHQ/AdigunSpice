-- DRAFT ONLY: independent Spice provider; requires migrations 001 and 002.
-- Serialize cancellation with account mutation and UI-session issuance.
create table adigunspice_private.account_challenges (
  key_hash bytea primary key,
  mode text not null check(mode in ('register','sign-in','reset-password')),
  email_address text not null,
  password_proof text not null,
  expires_at timestamptz not null,
  completed_at timestamptz,
  cancelled_at timestamptz,
  session_hash bytea
);
alter table adigunspice_private.account_challenges enable row level security;
revoke all on adigunspice_private.account_challenges from public,anon,authenticated;

create function public.adigunspice_begin_challenge(worker_proof text, challenge_key text, challenge_mode text, email_address text, password_proof text)
returns boolean language plpgsql volatile security definer set search_path=''
as $$
begin
  if adigunspice_private.worker_is_authorized(worker_proof) is not true
    or challenge_key is null or challenge_key !~ '^[a-f0-9]{64}$'
    or challenge_mode is null or challenge_mode not in ('register','sign-in','reset-password')
    or email_address is null or length(email_address) > 254
    or password_proof is null or password_proof !~ '^[a-f0-9]{64}$' then return false; end if;
  insert into adigunspice_private.account_challenges(key_hash,mode,email_address,password_proof,expires_at)
  values(pg_catalog.sha256(pg_catalog.convert_to(challenge_key,'UTF8')),challenge_mode,email_address,password_proof,
    pg_catalog.clock_timestamp()+interval '10 minutes') on conflict do nothing;
  return found;
end;
$$;

create function public.adigunspice_cancel_challenge(worker_proof text, challenge_key text)
returns boolean language plpgsql volatile security definer set search_path=''
as $$
declare challenge adigunspice_private.account_challenges%rowtype;
begin
  if adigunspice_private.worker_is_authorized(worker_proof) is not true
    or challenge_key is null or challenge_key !~ '^[a-f0-9]{64}$' then return false; end if;
  select * into challenge from adigunspice_private.account_challenges
    where key_hash=pg_catalog.sha256(pg_catalog.convert_to(challenge_key,'UTF8')) for update;
  if not found then return true; end if;
  update adigunspice_private.account_challenges set cancelled_at=coalesce(cancelled_at,pg_catalog.clock_timestamp())
    where key_hash=challenge.key_hash;
  -- Covers issuance that committed before cancellation, including a late HTTP reply.
  update adigunspice_private.ui_sessions set revoked_at=coalesce(revoked_at,pg_catalog.clock_timestamp())
    where key_hash=challenge.session_hash;
  return true;
end;
$$;

create function public.adigunspice_finish_challenge(worker_proof text, challenge_key text, session_key text)
returns jsonb language plpgsql volatile security definer set search_path=''
as $$
declare challenge adigunspice_private.account_challenges%rowtype; accepted boolean; active jsonb;
begin
  if adigunspice_private.worker_is_authorized(worker_proof) is not true
    or auth.uid() is null or auth.jwt()->>'is_anonymous'='true'
    or challenge_key is null or challenge_key !~ '^[a-f0-9]{64}$'
    or session_key is null or session_key !~ '^[a-f0-9]{64}$' then return null; end if;
  select * into challenge from adigunspice_private.account_challenges
    where key_hash=pg_catalog.sha256(pg_catalog.convert_to(challenge_key,'UTF8')) for update;
  if not found or challenge.cancelled_at is not null or challenge.completed_at is not null
    or challenge.expires_at <= pg_catalog.clock_timestamp() then return null; end if;
  if challenge.mode='register' then
    accepted:=adigunspice_private.activate_product_account(worker_proof,challenge.email_address,challenge.password_proof);
    active:=pg_catalog.jsonb_build_object('step','registered');
  elsif challenge.mode='reset-password' then
    accepted:=adigunspice_private.reset_product_password(worker_proof,challenge.email_address,challenge.password_proof);
    active:=pg_catalog.jsonb_build_object('step','password-reset');
  else
    accepted:=adigunspice_private.verify_product_session(worker_proof,challenge.email_address,challenge.password_proof);
    if accepted is true then
      active:=adigunspice_private.issue_ui_session(worker_proof,session_key);
      -- Roll back verification if registry issuance cannot complete atomically.
      if active is null then raise exception 'Product session issuance unavailable'; end if;
      update adigunspice_private.account_challenges set session_hash=pg_catalog.sha256(pg_catalog.convert_to(session_key,'UTF8'))
        where key_hash=challenge.key_hash;
    end if;
  end if;
  if accepted is not true then return null; end if;
  update adigunspice_private.account_challenges set completed_at=pg_catalog.clock_timestamp()
    where key_hash=challenge.key_hash;
  return active;
end;
$$;
revoke execute on function public.adigunspice_begin_challenge(text,text,text,text,text),
 public.adigunspice_cancel_challenge(text,text),public.adigunspice_finish_challenge(text,text,text) from public,anon,authenticated;
grant execute on function public.adigunspice_begin_challenge(text,text,text,text,text),
 public.adigunspice_cancel_challenge(text,text) to anon;
grant execute on function public.adigunspice_finish_challenge(text,text,text) to authenticated;
