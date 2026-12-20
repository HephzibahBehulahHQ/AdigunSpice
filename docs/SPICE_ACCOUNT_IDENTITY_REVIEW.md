# Managed account identity hardening candidate

The existing owned service is `adigunspice-accounts` on the owner-selected fqcb Supabase project. Root confirmed Edge version1 active with verify_jwt=false and the applied baseline `20261213125357_adigunspice_product_accounts`. Do not replay either historical baseline copy in this repository. There are six private product tables; no new account database or shared credentials are introduced here.

## Bounded change, not account completion

The Supabase function obtains a stable owner UUID from its existing UUID-ticket registry. New and legacy encrypted tickets retain the same identifier, expiry and cryptographic format. Missing identity service fails unavailable; revoked, expired, unconfirmed or mismatched provider identities cannot become signed-in users. The browser client refuses identity-less member replies. Registration now confirms creation without issuing a member ticket; separate password sign-in requires another email code. No provider access/refresh tokens are returned to clients.

`20261220141212_spice_ticket_identity_hardening.sql` is an independent additive review draft. It replaces only the existing verified-session predicate and UUID-ticket routine, retaining their signatures/permissions, and adds proof-authorized owner and authoritative lease RPCs. It does not create/drop tables, rotate secrets, alter membership/password data, renew tickets or reset guest leases. Root must review and apply it centrally before deploying the matching function. Its one-time guard rejects replay. No provider mutation or real email was performed by the author of this candidate.

Existing server/accounts code and historical draft PR3 are preserved. That draft contains additional atomic challenge/cancellation work using another session contract; do not merge it blindly into the currently deployed UUID-ticket implementation. The fixture addition in product-account-edge.test.mjs shares a region with that old draft and requires integration review. Broader cancellation/session lifecycle acceptance remains pending.

## Current integration limits

The account modules are not mounted by the current public shell. This change does not mount them, add a fake sign-in, enable cloud saving or certify native private-workspace isolation. Native owner transitions, stale callbacks, browser/BFCache/cross-window behaviour, profile operations, explicit named save destinations and real two-account tests remain required before activation. Adopt the organisation's20December account-and-saving standard locally; its reference URL is documentation, never a runtime dependency.

Preserve Spice's product-specific refresh rule: a hosted refresh or reopened tab starts with an empty native document, while explicit native files remain available for manual reopening. Ordinary in-page navigation and pending auth must preserve legitimate unsaved work. Unknown older private data must never be shown/imported as another user's guest draft.

## Validation

Twenty-two existing/new Edge/provider/client tests pass with intercepted provider calls and synthetic credentials. One isolated PostgreSQL/PGlite test applies the historical baseline only to a fresh local fixture, issues a genuine legacy UUID-ticket row, applies the additive SQL, and verifies unchanged ticket fields, confirmed/provider-session ownership and expiry, JWT expiry, wrong-proof denial, private-table read denial, password-reset revocation limited to its owner and replay rejection. This is not a real hosted two-account or multi-connection race certificate.

The new workflow is read-only validation. Existing site/native checks, source approval, publisher concurrency and all canonical acceptance gates remain in force. No release/activation approval is inferred from this note. Locally adapted identity lookup patterns are referenced from the organisation-owned ElectPlan/DrawSheet source; Spice owns its copied implementation and requires no runtime import from either product, hallo or Global.

## Provider deadline revision

JWT `exp` must be a JSON number containing integral seconds; numeric strings, booleans, objects, null and malformed values are rejected. Every joined `auth.users` identity must have a confirmed email and `is_anonymous is not true`. New UUID-ticket issue deadlines cannot exceed verified-session expiry, provider `not_after`, JWT expiry or eight hours. Authenticated proof-gated session authority supplies the actual issuance deadline; anon proof-gated ticket authority caps restored leases against current provider/verified-session limits without rewriting or renewing rows. The Edge charges server-RPC elapsed time against returned leases, including the owner lookup. No provider credential leaves the server.

Legacy tickets did not store their original provider JWT expiry. Their original encrypted/DB expiry and current provider-session hard expiry remain authoritative; the migration cannot reconstruct historical JWT claims and does not invent or silently renew them. New tickets are strictly JWT bounded. Isolated SQL tests cover confirmed anonymous rejection, malformed expiry types, provider/JWT deadline overrun and shortened legacy lease with unchanged row bytes.

Root reviewed only three public JS bytes at source234eaef and approved updating their exact public manifest hashes. Native sourceCommit, other15,667 inventory entries, native binaries and all historical release gates remain unchanged. This source review does not certify UI activation or provider deployment.

## Required staged provider operation (pending central review)

Root independently confirmed the actual deployed Edge v1 four source files match origin/main. That old service requests an eight-hour UUID-ticket deadline even when its JWT expires sooner. Therefore **do not apply stage2 before compatible Edge deployment**.

1. Review/apply `20261220140837_spice_additive_account_authority.sql` first. It only creates three proof-gated RPCs; it never replaces the existing verified-session or issue/check/revoke routines. Isolated PostgreSQL proves unchanged old issue source and successful old eight-hour request with a shorter JWT, while the new authority RPC already returns a JWT-bounded lease.
2. Deploy the reviewed matching Edge which uses authoritative shorter deadlines. Verify registration and fresh sign-in/status/logout behaviour centrally without activating unmounted public UI or certifying native owner isolation.
3. Only then review/apply `20261220141212_spice_ticket_identity_hardening.sql` to enforce stricter issue bounds for all callers. No historical baseline replay.

The separate account asset receipt was independently source-reviewed by root for its exact three unmounted asset entries. It restores exactly three entries and their full manifest digest before invoking the unchanged historical cinematic/native checks. Unknown or altered entries, native source, receipt authority, raw manifest formatting or historical hashes fail. Required publication tests now pass the root-reviewed exact receipt; negative pending/forged receipt fixtures continue to fail closed. No UI/activation approval is inferred.

## Applied stage1 receipt

Root applied `20261220140837_spice_additive_account_authority` with SHA25689bec0890d12a83182946a8e1cc3ce5ef0184f2273e4c26cb908d8eb1f7989d7. The local SQL was renamed byte-for-byte; do not replay it. Root confirmed all six intended function grants and the unchanged original account_ticket fingerprint. Its three authority RPCs are prerequisites for the frozen four-file Edge candidate, whose central review is pending. Stage2 remains a draft and must wait for compatible Edge deployment. Public account modules remain unmounted; profile/native owner isolation and real two-account acceptance remain pending.

## Current deployed state and corrected mount audit

Root deployed Edge v2 and applied20261220141212_spice_ticket_identity_hardening after additive stage1. Both migration files are now named for the applied receipts without byte changes. Never replay them. The canonical public account/trial UI was already mounted transitively through the active hashed header-controls module; earlier unmounted claims were incorrect. Native owner isolation is not yet certified. This separate native source candidate must meet the real lifecycle/storage/privacy gates and receive distinct native/public source approval before any new artifact is published.
