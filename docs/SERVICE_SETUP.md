# Independent hosting services

The product build is self-contained and local simulation does not require the original website or the company notebook. The following production services need their own configuration before release:

| Feature | Included implementation | Required product-owned resources |
| --- | --- | --- |
| Short share links | `simulator/web/worker.js`, `schema.sql` | Cloudflare Worker + D1; product domain; independent IP_SALT secret |
| Remote MCP / Claude pairing | `simulator/web/claude.js` | Product Worker, Pairing Durable Object, product OAuth origin/routes |
| Bug reports / feature requests | `simulator/web/report/` | Product Worker + D1; IP_SALT and OWNER_TOKEN; product allowed origin |
| Accounts and 240-second guest leases | No product provider configured | Real product auth backend, atomic lease issuance, server-side authorization and revocation tests |
| Full vendor SPICE library | Separate upstream release package, not Git | Licensed model files and native libngspice installation |
| Branded desktop releases | `simulator/src-tauri/` and release scripts | Product bundle identity, update channels, platform builds and signing setup |

Do not deploy the copied upstream Wrangler configurations verbatim: they contain the original deployment names and identifiers. Create product-owned resources and replace their bindings, routes and origins. Never reuse the upstream developer's accounts, service URLs or signing credentials.

The local product HTTP server currently returns a clear 503 for unconfigured API/MCP/OAuth routes. Do not claim those services are working from source presence alone. The visible application retains its native tools so features can be enabled using their original implementations when the independent backend is ready.

No release merge, deployment, DNS change or account setup has been performed by this branch. Before public release, review the separately captured website media/asset terms and replace upstream reference downloads with validated AdigunSpice artifacts where appropriate.
