# Adigun Spice account backend candidate

Adapted from the owner's AdigunOscilloscope implementation. Source provenance is in ../../docs/HB_REUSE_SOURCES.json. This source is not deployed, and its migration has not been executed.

- `account-core.mjs`: same-origin cookie-based password/email verification and database-backed four-minute guest leases. Cookie/RPC/schema names are independently scoped to Adigun Spice.
- `edge-transport.mjs`: optional bounded bearer-envelope transport for a separately hosted function. Its exact HTTPS product Origin is required configuration; no deployment domain is assumed. Bearer tickets accessible to JavaScript are not HttpOnly browser cookies.
- `provider-adapter.mjs`: server-only bindings to an explicitly configured independent Spice provider and only the Adigun Spice guest/rate RPC names. Product proof/signing secrets must be independently configured, never copied from another product.
- `migrations/`: product-scoped schema/functions prepared for review. Do not run automatically or replace existing product objects.

Nine focused tests exercise real local cryptography against explicit in-process provider/store fixtures. No real email, account, provider request or SQL statement is executed by those tests. The backend still needs product-scoped configuration, actual provider/schema acceptance, native client integration, guest installation-ID persistence, protected-operation checks and session/revocation verification before activation. Its signed UI session is not a substitute for provider validation and product RLS on private data.

The current development server continues to report unconfigured account APIs honestly. This candidate does not enable a dummy sign-in button or a browser-only trial timer.

Owner clarification: all other products are references only. Their service addresses/configuration are not defaults for Spice. No other product connection is enabled or required.

## Native client candidate

`simulator/ui/src/accounts/lifecycle.ts` adapts the reviewed PowerLab controller's route/request lifecycle locally. It adds server-response validation, conservative latency accounting, a non-extending deadline for repeated lease replies, immediate signout revocation, stale-response suppression and completion fences for asynchronous native operations. Landing checks cannot start a trial; only Studio entry requests a lease. The controller does not own or replace circuit documents or undo history. Its completion fence still needs to be connected to native operations and tested with the actual document.

`installation.ts` commits one opaque UUID using an IndexedDB read/write transaction, serializing first use across tabs. It waits for the transaction to commit before returning an ID. Storage failure or corrupt existing data fails closed; no memory-only or fresh-ID fallback exists. This identifier is not an account, access token or grant. Browser storage deletion and deliberate client tampering require server-side abuse controls; an opaque client identifier alone cannot prevent them.

`npm run test:accounts:browser` checks real Chromium persistence with eight simultaneous same-origin tabs, reload, unavailable storage and corrupted data using an isolated test origin/profile. Lifecycle unit tests exercise delayed responses, request latency, expiry, navigation, signout, unavailable transport and late completion. These are local fixtures, not a configured provider or a wall-clock acceptance test of the deployed trial.

Neither module is mounted in the released UI. Before activation, wire the native edit/run/export/async-completion boundaries, recheck status on visibility/resume, verify document retention through real authentication transitions, and validate the independent backend. The existing cookie core clears its session cookie on signout but has no server revocation registry or owner identity in its UI session; that is insufficient for private project authorization or revoking replayed sessions. Pending HTTP responses can also carry cookies independently of the client's response fence. Implement and verify server revocation plus owner-scoped provider/RLS enforcement before treating a native UI grant as an authorized account.
