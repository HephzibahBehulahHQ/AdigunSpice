-- REVIEW DRAFT STAGE 2: ONLY AFTER compatible Edge deployment; replaces old issue logic.
-- Baseline 20261213125357 is already applied; never replay it.
begin;
do $$ begin
 if pg_catalog.to_regprocedure('adigunspice_private.account_ticket(text,text,uuid,bigint)') is null
 or pg_catalog.to_regprocedure('adigunspice_private.has_verified_session()') is null then
  raise exception 'Existing Spice baseline required; do not install or replay it here';
 end if;
 if pg_catalog.to_regprocedure('public.adigunspice_account_session_authority(text)') is null or pg_catalog.to_regprocedure('public.adigunspice_account_ticket_authority(text,uuid)') is null then raise exception 'Apply additive authority stage first; deploy compatible Edge before hardening'; end if;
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
commit;
