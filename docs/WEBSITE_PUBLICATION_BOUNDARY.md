# Website publication boundary: CI validation before an exclusive publisher transition

This source-only checkpoint does not activate a publisher or account service. The current native release, its compiled files, CNAME and Pages configuration remain unchanged. There are no provider, user, email, Auth, DNS, visibility or billing changes.

## Current ownership and preserved source

The Pages API read reports `build_type: legacy`, source `main` at `/`, and CNAME `adigunspice.hephzibahbehulah.com`. The GitHub-managed build150913043970/run49061225842 uploads repository `path: .` with `actions/upload-pages-artifact@v3`. Its uploader is not owned by a repository workflow. Existing website GETs for backend/operator source return exact-source200; the staged-CI boundary must not be described as a deployed fix.

`PAGES_SOURCE_SNAPSHOT.json` freezes that configuration, native release main62028d18a018176a0cb66ddb5b5e9cbe2bd7f48c, native build source1f2be5f1e8470e353b1ff1f21ededae9a78ca420, the public manifest hash and release/CNAME/nojekyll hashes. The public inventory remains15,651 files/12,153 HTML pages/248,242,955 bytes. No native engine, model, source UI or compiled asset is rebuilt here.

## CI-only proof

`.github/workflows/publication-boundary.yml` has only contents:read. It has no Pages permissions, artifact upload, deployment, setting mutation or provider operation. It runs the10 staging tests plus generic-server and independent-inventory regression tests. It adds labelled private canaries only to its runner checkout, stages the complete real manifest there, and checks every staged path/hash against the exact expected inventory. The actual248MB site is not copied locally.

The stage includes only reviewed manifest entries plus explicit reviewed release.json, canonical CNAME and empty.nojekyll. Private root prefixes remain forbidden even if accidentally listed. Source-like extensions are not broadly banned: native README, circuit/code examples, the22MB PDF manual, public JavaScript and eventual compiled frontend account UI remain eligible. Private backend/RPC/operator source is excluded.

`generic-staged-server.mjs` serves any regular staged file without consulting a manifest or excluding private-named paths. Its test deliberately places an unlisted server/canary.mjs file in its fixture root and verifies actual200. Therefore the CI private404 checks cannot pass through a second allowlist that masks staged leaks. Missing files produce real404, with no SPA fallback. The separate whole-directory inventory verifier rejects every unlisted file and checks every byte hash, independently of the stager's path selection. The existing real native WASM/four-language layout check runs against this staged generic server.

These tests establish staged artifact behavior only. Actual deployed private404, native/browser behavior and exclusive publisher ownership remain transition acceptance gates.

## Dormant deployment proposal and exclusive transition

`PAGES_PUBLICATION_WORKFLOW.yml.proposed` is deliberately outside.github/workflows and cannot run. It is a reviewable eventual replacement, not a second active publisher. It uploads only the verified staging directory and permits upload/deploy only when actual Pages build_type is workflow, the canonical CNAME is unchanged and the exact reviewed current main SHA still matches. Automatic Pages enablement is disabled.

Root will inspect the actual Pages REST write capability. Unsupported connector routing is not a proven403 or a denied permission. This PR neither attempts the setting change nor assumes it is unavailable. The owner has authorized routine configuration, but the concrete exclusive replacement still requires fresh-head checks and review first.

After this CI-only PR passes exact-head checks and review:

1. Preserve the snapshot and last known native/public artifact. Review the dormant workflow's permissions, source-head/ownership guard and upload path before moving it into the active workflow directory.
2. Finish any legacy build/deployment. With confirmed capability and the reviewed replacement ready, change only Pages Source from Deploy from a branch/main/root to GitHub Actions. Keep CNAME, DNS, visibility and unrelated settings intact. Do not run two publishers. If an actual API403 blocks the change, request the exact owner UI action only after the tested workflow/source proposal is ready.
3. Dispatch the one owned publisher against the exact reviewed current main SHA. Verify its full staged manifest/archive, all intended resources and real native behavior. Verify genuine404 on bare website URLs for known server/migration/operator paths and canaries; stale200 or fallback HTML is not exclusion proof.
4. Only after actual boundary acceptance may a separate backend/source-account PR proceed. No account installation, provider state or frontend activation is authorized by this publication checkpoint.

## Recovery

Until a transition is reviewed, leave the current managed publisher and native site unchanged. If the initial transition fails before any backend/source-account changes, stop the owned publisher, confirm it is not deploying, and restore the captured legacy main/root source only under the reviewed recovery decision. Preserve the exact native/public bytes and canonical domain. Do not blindly restore whole-repository legacy publication after backend/private operator source has been introduced: that would reopen source publication. Root must review artifact-only recovery and actual private404 in that later state.

Website artifact exclusion is separate from repository confidentiality. No repository visibility change is proposed.
