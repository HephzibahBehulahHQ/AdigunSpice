# Adigun Spice account backend candidate

Adapted from the owner's AdigunOscilloscope implementation. Source provenance is in ../../docs/HB_REUSE_SOURCES.json. This source is not deployed, and its migration has not been executed.

- `account-core.mjs`: same-origin cookie-based password/email verification and database-backed four-minute guest leases. Cookie/RPC/schema names are independently scoped to Adigun Spice.
- `edge-transport.mjs`: optional bounded bearer-envelope transport for a separately hosted function. Its exact HTTPS product Origin is required configuration; no deployment domain is assumed. Bearer tickets accessible to JavaScript are not HttpOnly browser cookies.
- `provider-adapter.mjs`: server-only bindings to an explicitly configured independent Spice provider and only the Adigun Spice guest/rate RPC names. Product proof/signing secrets must be independently configured, never copied from another product.
- `migrations/`: product-scoped schema/functions prepared for review. Do not run automatically or replace existing product objects.

Focused tests exercise real local cryptography against explicit in-process provider/store fixtures. No real email, account, provider request or SQL statement is executed by those tests. The backend still needs product-scoped configuration, actual provider/schema acceptance, native client integration, guest installation-ID persistence, protected-operation checks and session/revocation verification before activation. Its signed UI session is not a substitute for provider validation and product RLS on private data.

The current development server continues to report unconfigured account APIs honestly. This candidate does not enable a dummy sign-in button or a browser-only trial timer.

Owner clarification: all other products are references only. Their service addresses/configuration are not defaults for Spice. No other product connection is enabled or required.

## Native client candidate

`simulator/ui/src/accounts/lifecycle.ts` adapts the reviewed PowerLab controller's route/request lifecycle locally. It adds server-response validation, conservative latency accounting, a non-extending deadline for repeated lease replies, immediate signout revocation, stale-response suppression and completion fences for asynchronous native operations. Landing checks cannot start a trial; only Studio entry requests a lease. The controller does not own or replace circuit documents or undo history. Its completion fence still needs to be connected to native operations and tested with the actual document.

`installation.ts` commits one opaque UUID using an IndexedDB read/write transaction, serializing first use across tabs. It waits for the transaction to commit before returning an ID. Storage failure or corrupt existing data fails closed; no memory-only or fresh-ID fallback exists. This identifier is not an account, access token or grant. Browser storage deletion and deliberate client tampering require server-side abuse controls; an opaque client identifier alone cannot prevent them.

`npm run test:accounts:browser` checks real Chromium persistence with eight simultaneous same-origin tabs, reload, unavailable storage and corrupted data using an isolated test origin/profile. Lifecycle unit tests exercise delayed responses, request latency, expiry, navigation, signout, unavailable transport and late completion. These are local fixtures, not a configured provider or a wall-clock acceptance test of the deployed trial.

Neither module is mounted in the released UI. Before activation, wire the native edit/run/export/async-completion boundaries, recheck status on visibility/resume, verify document retention through real authentication transitions, and validate the independent backend. The draft now issues an opaque lookup cookie tied to a product-owned database session and verified owner. Status rereads the registry and logout revokes it before acknowledging success. Migration 002 cascades invalidation from removed provider verifications. This still does not establish private-project authorization. Pending HTTP responses can also carry cookies independently of the client's response fence. Implement and verify server revocation plus owner-scoped provider/RLS enforcement before treating a native UI grant as an authorized account.

## Draft session registry validation

Local encrypted-ticket/provider fixture tests cover owner/deadline mismatches, replay after signout, expiry, missing/outage registries, and public response allowlisting. Migrations 001–002 and the SQL role checks previously ran in local PGlite PostgreSQL with pgcrypto, using only minimal synthetic auth tables/functions. Docker PostgreSQL could not start because its image storage filled; `node scripts/account-database-check.mjs` provides the isolated Docker runner for a provisioned executor. No SQL ran on a real provider. Migration 003 adds a private ten-minute challenge registry. Completion locks that record and performs registration, reset or verification plus UI issuance in the same transaction. Cancellation takes the same lock and revokes an already-issued UI session, so either order denies a late reply. Real provider/JWT/RLS tests, concurrent connections, protected native operations and independent configuration are still required.

When Docker storage is unavailable, the same SQL fixtures can run with PostgreSQL WASM (PGlite 0.6.3 and pgcrypto), installed outside the product. Set `ADIGUN_TEST_PGLITE_ROOT` to that package directory and run `node scripts/account-database-pglite-check.mjs`. It applies all three migrations and the SQL role/expiry/replay/challenge assertions to a fresh in-memory database, then closes it. This validates local PostgreSQL behavior against synthetic auth contracts, not actual hosted authorization.

Local challenge tests use delayed explicit provider fixtures plus PostgreSQL WASM transactions. They cover cancellation before/after issuance, single-use completion, password-reset/registration cancellation, successful account operations, and rollback when UI issuance collides. These tests do not establish real provider behavior or multi-connection lock timing. Keep expired/cancelled challenge records until the relevant sessions expire; production retention/cleanup remains to be configured and reviewed. No migration or backend is deployed.
