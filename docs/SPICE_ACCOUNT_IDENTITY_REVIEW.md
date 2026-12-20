# Managed account identity hardening candidate

The existing owned service is `adigunspice-accounts` on the owner-selected fqcb Supabase project. Root confirmed Edge version1 active with verify_jwt=false and the applied baseline `20261213125357_adigunspice_product_accounts`. Do not replay either historical baseline copy in this repository. There are six private product tables; no new account database or shared credentials are introduced here.

## Bounded change, not account completion

The Supabase function obtains a stable owner UUID from its existing UUID-ticket registry. New and legacy encrypted tickets retain the same identifier, expiry and cryptographic format. Missing identity service fails unavailable; revoked, expired, unconfirmed or mismatched provider identities cannot become signed-in users. The browser client refuses identity-less member replies. Registration now confirms creation without issuing a member ticket; separate password sign-in requires another email code. No provider access/refresh tokens are returned to clients.

`DRAFT_spice_ticket_identity_hardening.sql` is an independent additive review draft. It replaces only the existing verified-session predicate and UUID-ticket routine, retaining their signatures/permissions, and adds proof-authorized owner and authoritative lease RPCs. It does not create/drop tables, rotate secrets, alter membership/password data, renew tickets or reset guest leases. Root must review and apply it centrally before deploying the matching function. Its one-time guard rejects replay. No provider mutation or real email was performed by the author of this candidate.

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
