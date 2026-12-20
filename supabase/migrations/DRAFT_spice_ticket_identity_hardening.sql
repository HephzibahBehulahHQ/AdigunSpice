-- REVIEW DRAFT: additive hardening of the existing UUID-ticket contract only.
-- Baseline 20261213125357 is already applied; never replay it.
begin;
do $$ begin
 if pg_catalog.to_regprocedure('adigunspice_private.account_ticket(text,text,uuid,bigint)') is null
 or pg_catalog.to_regprocedure('adigunspice_private.has_verified_session()') is null then
  raise exception 'Existing Spice baseline required; do not install or replay it here';
 end if;
 if pg_catalog.to_regprocedure('public.adigunspice_account_ticket_owner(text,uuid)') is not null
 or pg_catalog.to_regprocedure('adigunspice_private.account_ticket_owner(text,uuid)') is not null then
  raise exception 'Spice identity hardening already present; review instead of replaying';
 end if;
end $$;
create or replace function adigunspice_private.has_verified_session()
returns boolean
language sql stable security definer
set search_path = ''
as $$
  select
    (select auth.uid()) is not null
    and (select auth.jwt()->>'is_anonymous') is distinct from 'true'
    and exists (
      select 1
      from adigunspice_private.verified_sessions as verified
      join auth.sessions provider on provider.id=verified.session_id and provider.user_id=verified.user_id
      join auth.users account_user on account_user.id=verified.user_id
      where verified.user_id = (select auth.uid())
        and verified.session_id::text = (select auth.jwt()->>'session_id')
        and verified.expires_at > statement_timestamp()
        and (provider.not_after is null or provider.not_after>statement_timestamp())
        and account_user.email_confirmed_at is not null and account_user.is_anonymous is not true
        and case when pg_catalog.jsonb_typeof(auth.jwt()->'exp')='number' and auth.jwt()->>'exp' ~ '^[0-9]{1,12}$'
          then (auth.jwt()->>'exp')::bigint > extract(epoch from statement_timestamp())
          else false end
    );
$$;

create or replace function adigunspice_private.account_ticket(worker_proof text, operation text, ticket_id uuid, deadline_ms bigint)
returns boolean language plpgsql volatile security definer set search_path = ''
as $$
declare now_ms bigint := pg_catalog.floor(extract(epoch from pg_catalog.clock_timestamp()) * 1000)::bigint;
begin
  if adigunspice_private.worker_is_authorized(worker_proof) is not true or ticket_id is null then
    return false;
  end if;
  if operation = 'issue' then
    if adigunspice_private.has_verified_session() is not true then return false; end if;
    if deadline_ms is null or deadline_ms <= now_ms or deadline_ms > now_ms + 28800000 then return false; end if;
    delete from adigunspice_private.account_tickets where id in (
      select expired.id from adigunspice_private.account_tickets expired
      where expired.expires_ms <= now_ms order by expired.expires_ms limit 200
    );
    insert into adigunspice_private.account_tickets(id,verified_session_id,expires_ms)
    select ticket_id,verified.session_id,deadline_ms
    from adigunspice_private.verified_sessions verified
    join auth.sessions provider on provider.id=verified.session_id and provider.user_id=verified.user_id
    join auth.users account_user on account_user.id=verified.user_id
    where verified.user_id = auth.uid()
      and verified.session_id::text = auth.jwt()->>'session_id'
      and auth.jwt()->>'is_anonymous' is distinct from 'true'
      and verified.expires_at >= pg_catalog.to_timestamp(deadline_ms / 1000.0)
      and (provider.not_after is null or provider.not_after >= pg_catalog.to_timestamp(deadline_ms / 1000.0))
      and account_user.email_confirmed_at is not null and account_user.is_anonymous is not true
      and case when pg_catalog.jsonb_typeof(auth.jwt()->'exp')='number' and auth.jwt()->>'exp' ~ '^[0-9]{1,12}$'
        then deadline_ms <= (auth.jwt()->>'exp')::bigint * 1000 else false end
    for key share of verified
    on conflict do nothing;
    return found;
  elsif operation = 'check' then
    return exists(select 1 from adigunspice_private.account_tickets ticket
      join adigunspice_private.verified_sessions verified on verified.session_id=ticket.verified_session_id
      join auth.sessions provider on provider.id=verified.session_id and provider.user_id=verified.user_id
      join auth.users account_user on account_user.id=verified.user_id
      join adigunspice_private.product_accounts account on account.user_id=verified.user_id
      where ticket.id = ticket_id and ticket.expires_ms > now_ms
      and verified.expires_at>pg_catalog.statement_timestamp()
      and (provider.not_after is null or provider.not_after>pg_catalog.statement_timestamp())
      and account_user.email_confirmed_at is not null and account_user.is_anonymous is not true);
  elsif operation = 'revoke' then
    delete from adigunspice_private.account_tickets ticket where ticket.id = ticket_id;
    return true;
  end if;
  return false;
end;
$$;
create function adigunspice_private.account_ticket_owner(worker_proof text,ticket_id uuid)
returns uuid language plpgsql stable security definer set search_path = ''
as $$
declare subject uuid;
begin
 if adigunspice_private.worker_is_authorized(worker_proof) is not true then return null; end if;
 if adigunspice_private.account_ticket(worker_proof,'check',ticket_id,null) is not true then return null; end if;
 select verified.user_id into subject
 from adigunspice_private.account_tickets ticket
 join adigunspice_private.verified_sessions verified on verified.session_id=ticket.verified_session_id
 join auth.users account_user on account_user.id=verified.user_id and account_user.email_confirmed_at is not null and account_user.is_anonymous is not true
 join auth.sessions provider on provider.id=verified.session_id and provider.user_id=verified.user_id
 join adigunspice_private.product_accounts account on account.user_id=verified.user_id
 where ticket.id=ticket_id and verified.expires_at>pg_catalog.statement_timestamp()
 and (provider.not_after is null or provider.not_after>pg_catalog.statement_timestamp());
 return subject;
end;
$$;
create function public.adigunspice_account_ticket_owner(worker_proof text,ticket_id uuid)
returns uuid language sql stable security invoker set search_path = ''
as $$ select adigunspice_private.account_ticket_owner(worker_proof,ticket_id); $$;
revoke all on function adigunspice_private.account_ticket_owner(text,uuid),public.adigunspice_account_ticket_owner(text,uuid) from public,anon,authenticated;
grant execute on function adigunspice_private.account_ticket_owner(text,uuid),public.adigunspice_account_ticket_owner(text,uuid) to anon;
-- Server-only lease facts. These never renew or rewrite an existing ticket.
create function adigunspice_private.account_session_authority(worker_proof text)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare lease jsonb;
begin
 if adigunspice_private.worker_is_authorized(worker_proof) is not true
 or adigunspice_private.has_verified_session() is not true then return null; end if;
 select pg_catalog.jsonb_build_object('serverNow',floor(extract(epoch from statement_timestamp())*1000)::bigint,
 'expiresAt',floor(extract(epoch from least(verified.expires_at,provider.not_after,
 pg_catalog.to_timestamp((auth.jwt()->>'exp')::bigint),statement_timestamp()+interval '8 hours'))*1000)::bigint)
 into lease from adigunspice_private.verified_sessions verified
 join auth.sessions provider on provider.id=verified.session_id and provider.user_id=verified.user_id
 join auth.users account_user on account_user.id=verified.user_id
 where verified.user_id=auth.uid() and verified.session_id::text=auth.jwt()->>'session_id'
 and account_user.email_confirmed_at is not null and account_user.is_anonymous is not true;
 return lease;
end; $$;
create function public.adigunspice_account_session_authority(worker_proof text)
returns jsonb language sql stable security invoker set search_path='' as $$select adigunspice_private.account_session_authority(worker_proof);$$;
revoke all on function adigunspice_private.account_session_authority(text),public.adigunspice_account_session_authority(text) from public,anon,authenticated;
grant execute on function adigunspice_private.account_session_authority(text),public.adigunspice_account_session_authority(text) to authenticated;
create function adigunspice_private.account_ticket_authority(worker_proof text,ticket_id uuid)
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare lease jsonb;
begin
 if adigunspice_private.worker_is_authorized(worker_proof) is not true
 or adigunspice_private.account_ticket(worker_proof,'check',ticket_id,null) is not true then return null; end if;
 select pg_catalog.jsonb_build_object('userId',verified.user_id,
 'serverNow',floor(extract(epoch from statement_timestamp())*1000)::bigint,
 'expiresAt',least(ticket.expires_ms,floor(extract(epoch from least(verified.expires_at,provider.not_after))*1000)::bigint))
 into lease from adigunspice_private.account_tickets ticket
 join adigunspice_private.verified_sessions verified on verified.session_id=ticket.verified_session_id
 join auth.sessions provider on provider.id=verified.session_id and provider.user_id=verified.user_id
 join auth.users account_user on account_user.id=verified.user_id
 where ticket.id=ticket_id and account_user.email_confirmed_at is not null and account_user.is_anonymous is not true;
 return lease;
end; $$;
create function public.adigunspice_account_ticket_authority(worker_proof text,ticket_id uuid)
returns jsonb language sql stable security invoker set search_path='' as $$select adigunspice_private.account_ticket_authority(worker_proof,ticket_id);$$;
revoke all on function adigunspice_private.account_ticket_authority(text,uuid),public.adigunspice_account_ticket_authority(text,uuid) from public,anon,authenticated;
grant execute on function adigunspice_private.account_ticket_authority(text,uuid),public.adigunspice_account_ticket_authority(text,uuid) to anon;
commit;
