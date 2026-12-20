-- REVIEW DRAFT STAGE 1: additive lease RPCs only; retains deployed Edge v1 issue logic.
-- Root confirmed all four deployed Edge v1 files match origin/main. Never replay baseline.
begin;
do $$ begin
 if pg_catalog.to_regprocedure('adigunspice_private.account_ticket(text,text,uuid,bigint)') is null then raise exception 'Existing Spice baseline required'; end if;
 if pg_catalog.to_regprocedure('public.adigunspice_account_ticket_owner(text,uuid)') is not null or pg_catalog.to_regprocedure('public.adigunspice_account_session_authority(text)') is not null or pg_catalog.to_regprocedure('public.adigunspice_account_ticket_authority(text,uuid)') is not null then raise exception 'Spice authority already present; review instead of replaying'; end if;
end $$;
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
 if auth.uid() is null or auth.jwt()->>'is_anonymous'='true' or (case when pg_catalog.jsonb_typeof(auth.jwt()->'exp')='number' and auth.jwt()->>'exp' ~ '^[0-9]{1,12}$' then (auth.jwt()->>'exp')::bigint <= extract(epoch from statement_timestamp()) else true end) then return null; end if;
 select pg_catalog.jsonb_build_object('serverNow',floor(extract(epoch from statement_timestamp())*1000)::bigint,
 'expiresAt',floor(extract(epoch from least(verified.expires_at,provider.not_after,
 pg_catalog.to_timestamp((auth.jwt()->>'exp')::bigint),statement_timestamp()+interval '8 hours'))*1000)::bigint)
 into lease from adigunspice_private.verified_sessions verified
 join auth.sessions provider on provider.id=verified.session_id and provider.user_id=verified.user_id
 join auth.users account_user on account_user.id=verified.user_id
 join adigunspice_private.product_accounts account on account.user_id=verified.user_id
 where verified.user_id=auth.uid() and verified.session_id::text=auth.jwt()->>'session_id'
 and verified.expires_at>statement_timestamp() and (provider.not_after is null or provider.not_after>statement_timestamp())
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
 join adigunspice_private.product_accounts account on account.user_id=verified.user_id
 where ticket.id=ticket_id and verified.expires_at>statement_timestamp() and (provider.not_after is null or provider.not_after>statement_timestamp()) and account_user.email_confirmed_at is not null and account_user.is_anonymous is not true;
 return lease;
end; $$;
create function public.adigunspice_account_ticket_authority(worker_proof text,ticket_id uuid)
returns jsonb language sql stable security invoker set search_path='' as $$select adigunspice_private.account_ticket_authority(worker_proof,ticket_id);$$;
revoke all on function adigunspice_private.account_ticket_authority(text,uuid),public.adigunspice_account_ticket_authority(text,uuid) from public,anon,authenticated;
grant execute on function adigunspice_private.account_ticket_authority(text,uuid),public.adigunspice_account_ticket_authority(text,uuid) to anon;
commit;
