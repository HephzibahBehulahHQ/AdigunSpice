-- DRAFT ONLY: apply after 202612120001 in an independent Spice provider.
-- Never place provider access/refresh tokens in browser cookies or this registry.
create table adigunspice_private.ui_sessions (
  key_hash bytea primary key,
  provider_session_id uuid not null references adigunspice_private.verified_sessions(session_id) on delete cascade,
  user_id uuid not null references adigunspice_private.product_accounts(user_id) on delete cascade,
  expires_at timestamptz not null,
  revoked_at timestamptz
);
alter table adigunspice_private.ui_sessions enable row level security;
revoke all on adigunspice_private.ui_sessions from public, anon, authenticated;

create function adigunspice_private.read_ui_session(worker_proof text, session_key text)
returns jsonb language plpgsql volatile security definer set search_path = ''
as $$
declare result jsonb;
begin
  if adigunspice_private.worker_is_authorized(worker_proof) is not true
    or session_key is null or session_key !~ '^[a-f0-9]{64}$' then return null; end if;
  select pg_catalog.jsonb_build_object('ownerId',ui.user_id,
    'expiresAt',pg_catalog.floor(extract(epoch from ui.expires_at)*1000)::bigint,
    'serverNow',pg_catalog.floor(extract(epoch from pg_catalog.clock_timestamp())*1000)::bigint)
  into result
  from adigunspice_private.ui_sessions ui
  join adigunspice_private.verified_sessions verified
    on verified.session_id = ui.provider_session_id and verified.user_id = ui.user_id
  join auth.sessions provider on provider.id = verified.session_id and provider.user_id = ui.user_id
  where ui.key_hash = pg_catalog.sha256(pg_catalog.convert_to(session_key,'UTF8'))
    and ui.revoked_at is null and ui.expires_at > pg_catalog.clock_timestamp()
    and verified.expires_at > pg_catalog.clock_timestamp();
  return result;
end;
$$;

create function adigunspice_private.issue_ui_session(worker_proof text, session_key text)
returns jsonb language plpgsql volatile security definer set search_path = ''
as $$
begin
  if adigunspice_private.worker_is_authorized(worker_proof) is not true
    or auth.uid() is null or session_key is null or session_key !~ '^[a-f0-9]{64}$'
    or auth.jwt()->>'is_anonymous' = 'true' then return null; end if;
  -- Match the account/password-reset lock order before checking current membership.
  perform 1 from adigunspice_private.product_accounts where user_id = auth.uid() for update;
  if not found then return null; end if;
  insert into adigunspice_private.ui_sessions(key_hash,provider_session_id,user_id,expires_at)
  select pg_catalog.sha256(pg_catalog.convert_to(session_key,'UTF8')),verified.session_id,verified.user_id,
    least(verified.expires_at,pg_catalog.clock_timestamp()+interval '8 hours')
  from adigunspice_private.verified_sessions verified
  join auth.sessions provider on provider.id = verified.session_id and provider.user_id = verified.user_id
  where verified.user_id = auth.uid() and verified.session_id::text = auth.jwt()->>'session_id'
    and verified.expires_at > pg_catalog.clock_timestamp()
  on conflict do nothing;
  if not found then return null; end if;
  return adigunspice_private.read_ui_session(worker_proof,session_key);
end;
$$;

create function adigunspice_private.revoke_ui_session(worker_proof text, session_key text)
returns boolean language plpgsql volatile security definer set search_path = ''
as $$
begin
  if adigunspice_private.worker_is_authorized(worker_proof) is not true
    or session_key is null or session_key !~ '^[a-f0-9]{64}$' then return false; end if;
  update adigunspice_private.ui_sessions set revoked_at = coalesce(revoked_at,pg_catalog.clock_timestamp())
    where key_hash = pg_catalog.sha256(pg_catalog.convert_to(session_key,'UTF8'));
  -- Idempotent success also covers sessions already removed by account reset/deletion.
  return true;
end;
$$;

create function public.adigunspice_issue_ui_session(worker_proof text, session_key text)
returns jsonb language sql volatile security invoker set search_path = ''
as $$ select adigunspice_private.issue_ui_session(worker_proof,session_key); $$;
create function public.adigunspice_read_ui_session(worker_proof text, session_key text)
returns jsonb language sql volatile security invoker set search_path = ''
as $$ select adigunspice_private.read_ui_session(worker_proof,session_key); $$;
create function public.adigunspice_revoke_ui_session(worker_proof text, session_key text)
returns boolean language sql volatile security invoker set search_path = ''
as $$ select adigunspice_private.revoke_ui_session(worker_proof,session_key); $$;

revoke execute on function adigunspice_private.issue_ui_session(text,text),
  adigunspice_private.read_ui_session(text,text), adigunspice_private.revoke_ui_session(text,text),
  public.adigunspice_issue_ui_session(text,text), public.adigunspice_read_ui_session(text,text),
  public.adigunspice_revoke_ui_session(text,text) from public, anon, authenticated;
grant execute on function adigunspice_private.issue_ui_session(text,text),
  public.adigunspice_issue_ui_session(text,text) to authenticated;
-- Anonymous RPC transport is permitted only with the independent worker secret proof.
grant execute on function adigunspice_private.read_ui_session(text,text),
  adigunspice_private.revoke_ui_session(text,text), public.adigunspice_read_ui_session(text,text),
  public.adigunspice_revoke_ui_session(text,text) to anon;
