# Adigun Spice account backend candidate

Adapted from the owner's AdigunOscilloscope implementation. Source provenance is in ../../docs/HB_REUSE_SOURCES.json. This source is not deployed, and its migration has not been executed.

- `account-core.mjs`: same-origin cookie-based password/email verification and database-backed four-minute guest leases. Cookie/RPC/schema names are independently scoped to Adigun Spice.
- `edge-transport.mjs`: optional bounded bearer-envelope transport for a separately hosted function. Its exact HTTPS product Origin is required configuration; no deployment domain is assumed. Bearer tickets accessible to JavaScript are not HttpOnly browser cookies.
- `provider-adapter.mjs`: server-only bindings to an explicitly configured independent Spice provider and only the Adigun Spice guest/rate RPC names. Product proof/signing secrets must be independently configured, never copied from another product.
- `migrations/`: product-scoped schema/functions prepared for review. Do not run automatically or replace existing product objects.

Nine focused tests exercise real local cryptography against explicit in-process provider/store fixtures. No real email, account, provider request or SQL statement is executed by those tests. The backend still needs product-scoped configuration, actual provider/schema acceptance, native client integration, guest installation-ID persistence, protected-operation checks and session/revocation verification before activation. Its signed UI session is not a substitute for provider validation and product RLS on private data.

The current development server continues to report unconfigured account APIs honestly. This candidate does not enable a dummy sign-in button or a browser-only trial timer.

Owner clarification: all other products are references only. Their service addresses/configuration are not defaults for Spice. No other product connection is enabled or required.
