# Current account/native integration — 20 December 2026

The account authority slice deployed at main0c8677160d65a0e8b40e28a77d875e3cfd54570e (Pages50637123750/deployment8705992240); subsequent external installed-launch/catalogue mainb3a33b7 is preserved by a normal merge in this candidate. Root deployed Edge v2 with reviewed four-file source and applied20261220140837_spice_additive_account_authority and20261220141212_spice_ticket_identity_hardening. Do not replay. Stable owner UUIDs and provider-bounded leases are implemented; this is not full account/native privacy acceptance.

**Audit correction:** account/trial UI is already mounted transitively: index → adigun-shell.4e6d9f1fd255.js → hb-controls.dd157a351cbf.js → mountSpiceAccess. Earlier direct-import checks and historical status below incorrectly described it as unmounted. The existing native iframe does not yet have a validated account-owner boundary. Native ownership integration is active work on a separate branch; no new native/public artifact is approved yet.

Current separate native candidate now wires provider/parent owner+nonce verification before importing the App, immutable owner-specific Storage/IndexedDB scopes, real native tab/undo/filehandle checkpoints, worker disposal, logout/stale-response fences, cross-tab/BFCache invalidation and first-explicit-owner guest model transfer. Conflicting account libraries are never overwritten; original guest circuits/model blobs remain privately downloadable by their verified first owner. Hosted native privacy run50645702886 passed typecheck/root tests, real native WASM build, engine smoke and browser storage checks at883bcb7; the earlier missing .mjs MIME on the local dev server is fixed. Twenty-three isolated scope/coordinator/cache tests,26 account/lifecycle tests and8 actual Chromium storage/model-transfer checks pass locally with synthetic identities. These are not real-provider or full compiled-native privacy acceptance.

The dirty native iframe originally blocked account logout with its ordinary beforeunload warning. The current candidate permits that one native realm to unload only after an owner-checked full checkpoint is retained by the parent; ordinary unsaved close/refresh warnings remain. Hosted run50652092095 passed all six compiled-native ownership journeys on9da63f1c: dirty logout, A/B isolation, unsaved undo restoration, another tab, actual history back and first-owner guest claim. BFCache was not hit; provider replies and parent controls were synthetic. Hosted50653061386 passed all ten rebuilt-native ownership/save journeys on30042293, including cancellation, actual browser OPFS FileSystemHandle write/native .bsc reopen under click activation, Unicode download protection and zero-byte late-picker refusal after owner freeze. Provider and OS chooser remain explicit fixtures, not production authentication or actual OS chooser certification. The final source adds assertions before starting a save and before a chooser after permission awaits; its fresh full validation remains pending. Download requests retain unsaved protection and every pending native picker/write stays bound to its original immutable owner. The latest source adds an actual compiled-native A→B→A/two-tab/history-back/guest journey with explicitly synthetic provider replies and parent controls; it records whether BFCache actually hit. Hosted validation is pending. The full latest native rebuild, real two-account acceptance and distinct native/public exact-source review remain pending. A read-only native build/validation workflow prepares a real review artifact without publishing. Existing release guards and historical receipts remain unchanged. Other-laptop installed-launch/catalogue work advanced main to b3a33b7 and must be preserved through a normal reviewed merge; this branch does not authorize replacing it.

The remaining document preserves historical acceptance and evidence. Statements about provider absence, legacy Pages ownership or unmounted accounts in that history are superseded by this current section; owner behaviour requirements remain binding.

---

# Adigun Spice current status

## 20 December 2026 — installed Studio and owner handoff

The cinematic entrance is now published. This release adds Chrome installation at `/#studio` and an offline reconnect screen. Studio access still requires the live product service. The worker stores no response or project data. The local Chromium installation test opened the native menu in a standalone window, closed it, then recovered through Retry from an offline launch. All 38 publication tests passed locally. These checks do not certify customer accounts, cross-account isolation, paid licensing or full acceptance. The separate native account integration in PR #21 is outside this release.

Local browser checks measured 3.33333 V after editing R2 to 2 kΩ. The AC divider returned 4 V and approximately 1.02 V peak-to-peak over 201 samples. A fresh browser context started empty and opened the downloaded .bsc with the edited resistance. The cleanup removes four unlisted older cinematic artifacts plus 632 unlisted, hash-matched generated JS, CSS and WASM files from historical manifests. The current native source and runtime remain unchanged.

PR #22 deployed the reviewed application. A subsequent public check found that an offline launch could load the old page from Chrome’s HTTP cache. The launch worker now requests the root document with no-store. Reopening offline against a production-style 600-second HTTP cache showed the reconnect screen without mounting the editor. Retry after reconnecting opened the native Studio. Reproduce the local check with `SPICE_TEST_WARM_CACHE=1 node scripts/serve-reviewed-publication.mjs` and `node scripts/installed-studio.cjs`. The optional catalogue notification now targets the canonical name of the same transferred repository because the former name returned HTTP 307.

The current workflow is the verified Pages artifact publisher. The sections below describe prior milestones and their limitations.

## 18 December 2026 — cinematic frontend candidate at the time of review

The owner-approved clean SPs-style entrance is being implemented independently here, with a licensed real electronics-bench film and the original native movie/reference site retained. Native Rust/WASM stays pinned to published build1f2be5f1e8; no native engine, origin/account gate, product endpoint or publisher setting is changed. Canonical served auth modules match current main; private-preview native checks do not certify production accounts. ROOT confirmed Pages workflow mode. The approved Vite/ws dev-security patch clears critical/high npm audit findings; six moderate dev findings and wider acceptance remain open. See docs/CINEMATIC_FRONTEND.md for exact provenance and pending review. No cinematic candidate has been merged/deployed.


Updated 13 December 2026. This is the sole current status. `HANDOFF.md` is the resume entrypoint and `docs/HB_ACCEPTANCE.md` is the acceptance contract.

## Account rollout candidate

The sole GitHub Actions publisher is configured, and the published site was checked for real 404 responses on private source URLs. This candidate implements verified accounts and a server-issued, immutable four-minute guest Studio lease. Product session tickets are revocable. The native engine remains the existing published build. The account pattern was adapted locally from the owner’s DrawSheet commit 9fd6a9e52b122278c68dd613065519c3d14b4fbc. The product owns its own Supabase namespace, secrets and function.

## Verified native release and current publication-boundary checkpoint

The owner resumed Spice within the21-product scope. Native PR13 merged at62028d18a018176a0cb66ddb5b5e9cbe2bd7f48c. Its verified prepared artifact is2a05a44bd37a833efbcf191f926b2c215a0fabfd, built from1f2be5f1e8470e353b1ff1f21ededae9a78ca420. All exact PR source/security checks, sole Pages publisher49061225842 and post-merge CodeQL49061225906 passed.

Actual production Chromium and WebKit each passed20native four-language/viewport combinations and20free-lesson layouts, real Rust/WASM2.5→3.333V calculations, original Library/Inspector access, mounted document return, real SPICE export, full16.5s native film/6English cues/seek/download,44px Studio utilities,15footer targets and language/theme reload persistence, with no page errors. Strict-TLS comparison matched108actual production files/12,455,154bytes to the prepared publication, including logo, native JS/CSS/WASM and media. The original full native recording and its hashes/provenance are in docs/MEDIA_PROVENANCE.md. The complete original reference site remains under Explore with translated availability context. Full specialist/public/manual/media four-language coverage and the final service/platform/licence contract remain OPEN.

The next authorized increment is CI-only website publication-boundary validation. Current Pages ownership is legacy/main/root and its managed uploader archives repository pathdot; known backend/operator source URLs currently return exact-source200. The active validation workflow has only contents:read, no Pages upload/deploy or settings mutation. It stages the complete real15,651-file manifest only on the runner, independently checks every staged path/hash, probes genuine private404 through an unfiltered generic loopback server, and runs the unchanged compiled native browser check. Its dormant deployment proposal remains outside.github/workflows. No native/public assets, CNAME, Pages Source, DNS, provider or account service are changed by this checkpoint. See docs/WEBSITE_PUBLICATION_BOUNDARY.md and the frozen source/configuration snapshot; actual website exclusion is NOT yet established.

Accounts/server trial/cloud/BOT and hosted services stay unconfigured. The owner selected existing fqcb infrastructure with a separately owned Spice namespace; this is not an instruction to inherit another product's runtime, credentials or account schema. Fresh Spice-only presence/history/source/install review and an exclusive reviewed publisher transition are required before any backend/source-account PR or activation. No new paid project or AI service is assumed.

## Earlier pause and current owner scope

An earlier owner pause moved work to AdigunPanel Master in its separate repository. The later explicit owner resumption now authorizes the scoped Spice work above. Full Spice acceptance remains incomplete; neither product may connect to the other's runtime, users, credentials, database, builds or deployment.

The owner's latest Spice priority is **complete language coverage**, ahead of account integration. A dropdown or a translated menu alone does not establish four complete languages. Preserve all owner corrections below.

## Historical published baseline before PR13

- Site: https://adigunspice.hephzibahbehulah.com/ ; Studio: /#studio.
- Language-only PR #11: https://github.com/HephzibahBehulahHQ/AdigunSpice/pull/11 . Merge: `c8e6a3c64d84fd3faacc47bf08b34f847f5c07c9`.
- Published source: `ef908d3f8231efefde24d1a03e4ca754469c7f37` (public version `ef908d3f82`). Native engine/UI rebuilt in preparation run `49037631082`; 31 release tests and site checks passed. Pages run `49038388703` succeeded for that exact merge.
- All four LIVE Chromium suites passed: full header/menu/locale/search/placement/Undo/Redo; My parts; datasheet mismatch; native numerical/responsive. Zero captured page errors or failed resources. WASM divider: 2.5 V; changing the actual second resistor to 2 kΩ gives 3.3333333333333335 V.
- Source provenance: BetterSPICE `1bf4267ec12e5c8234a0b41ec1658ec7c4570fb3`; original HB adoption reference `d0c3d5dde62bcc37a76235b1ca5e6e14b7388082`. Preserve original licenses, Commons Clause/AGPL conditions and third-party/model notices. Do not imply the existing source license permits a paid replica.
- The imported public inventory has 12,148 routes and 827 resources. An earlier complete local-link audit checked 399,664 links with zero missing targets. These historical import checks do not replace final functional/media/rights acceptance.

## Owner corrections that must remain

- Adigun Spice identity, cyan circuit wordmark and own GitHub destinations within `HephzibahBehulahHQ/AdigunSpice`. Public navigation, calculators, tutorials, features and manuals remain on the owned site, including trailing-slash routes. Preserve required attribution in licenses/About.
- Landing omits the author biography, FAQ/schema, Multisim closing strip and both top announcement bars.
- Landing has language/theme; Studio has account/language/theme/search. Exactly English, German, Yorùbá and Nigerian Pidgin. Existing icons open compact vertical language/theme lists in their own trigger shells. Keep mouse-leave closure with gap grace, toggle/switch, outside/Escape/selection closure, keyboard and touch behavior. No canvas reflow.
- Original brief startup handoff uses the Adigun Spice logo. No BetterSPICE startup flash or extra delay.
- Hosted refresh or browser-tab reopen starts empty. Purge stale recovery copies, show the first-edit save warning and browser unsaved-work prompt. Cancelled refresh preserves edits. Explicit saves/preferences remain. Ordinary landing/Studio navigation preserves the mounted draft. Desktop recovery remains unchanged.
- Keep real native geometry, models, equations, editable documents, terminal connections, menus and workflows. No replacement/mock simulator.

## Remaining language work — next priority

- Native vocabulary: 352 native rows plus common messages. All nine registered native menu families, My parts controls and datasheet mismatch notes/marks/tooltips are wired. Comparison/search normalization never changes stored/displayed user names or model IDs.
- Latest source inventory: 3,529 candidates, 272 catalogued candidates. Counts include technical labels and fragments; catalog presence does not prove a rendered surface is translated.
- Remaining: property/Inspector/form/dialog/wizard/calculator text, remaining library/key-figure/parser/error paths, example categories/titles, public body content, manuals and media captions, technical terminology review, responsive/accessibility/platform checks.
- Immediately before pause, a read-only palette audit found runtime taxonomy with 22 families and 172 groups. No new palette translation source changes were made. A local exploratory inventory included SVG pin labels, so filter out `.psym`/`[aria-hidden]` and engineering identifiers before treating it as translatable text. Do not depend on local `.work` reports to resume.

## Unfinished independent services — keep disabled

Draft PR #3 remains open: https://github.com/HephzibahBehulahHQ/AdigunSpice/pull/3 . Work branch: `feat/adigunspice-foundation`; fresh read-only draft checkpoint: `edbff43735a2d877cfb2e74ad4c2649866bc03c1` (historical handoff was fc030e21ef5cfc7a67b6e1059c9f08880f21b03e).

- Account modules are unmounted. Local lifecycle validates replies, starts a guest request only at Studio entry, charges latency, prevents lease extension and fences stale responses/completions. IndexedDB installation identity passed eight-tab/reload/failure tests.
- Backend draft migrations 001–003 implement product membership, guest leases, UI-session lookup/revocation and challenge cancellation/completion under one row lock. Account mutation and session issuance are atomic; cancellation revokes credentials from delayed HTTP replies. Local cryptographic/provider fixtures and PostgreSQL WASM/pgcrypto role/expiry/replay/cancellation/rollback checks passed. Latest combined product suite: 49 passing tests at the datasheet checkpoint.
- No independent provider, secrets, hosted schema, actual email/JWT/RLS/private-project authorization or deployed service is configured. Real multi-connection races, native edit/run/export/async boundaries, real elapsed 240-second expiry and document/auth-transition acceptance remain pending. A client fence is not server authorization. Static Pages cannot host these APIs.
- BOT has only locally copied geometry/session foundations; no configured product-aware copilot. Share/MCP/report services, desktop/CLI builds/signing, full model-file rights/availability and final service/security/platform evidence remain open.
- Earlier UI production-only npm audit was clean; 24 wider GitHub dependency advisories were reported (5 high/18 moderate/1 low), with details inaccessible to that session. Reassess on a provisioned executor; do not claim security completion.

## Recovery and evidence

Clone the intended repository and inspect main plus `feat/adigunspice-foundation`; do not merge the whole draft to obtain a language change. Current language UI source is already on main. Historical detailed checkpoints remain in Git history, including `fc030e21ef5cfc7a67b6e1059c9f08880f21b03e:PROJECT_STATUS.md`.

Use a new scoped branch/PR for further work. Read AGENTS.md and the acceptance contract. `npm --prefix simulator/ui ci`, `npm run build`, `npm test` and appropriate real browser/numerical checks are the baseline. The native prebuild supplies Rust/WASM prerequisites; use the pinned wasm-bindgen version. The shell-only artifact reuse helper rejects simulator changes and must not be used to publish changed native UI without rebuilding it.

Local ports/profiles/toolchains and expired CLI credentials from an earlier executor are not project dependencies. On this executor, 3002/3003 have served separate release/feature artifacts; never infer a running server contains the latest source. Browser HTTPS tests used only a temporary process-scoped pin for the environment proxy CA, not persistent trust changes. Use a fresh trusted setup on another executor.

The existing main/root Pages publishing path and CNAME must be preserved. Temporary artifact-preparation workflows were removed after use. Validate the final candidate and actual live URL for each authorized release. Full acceptance remains open.

The broader actual WebKit four-language20-native-viewport preview found a ResizeObserver delivery warning. The product-owned menu height observer now schedules geometry writes outside observer delivery and skips unchanged values; all original engine/model sources remain untouched. The rebuilt CI gate now checks all4languages×5native viewports. This follow-up requires a fresh exact prepared artifact/PR/security/browser/live verification; earlier responsive evidence does not close this warning gate.
