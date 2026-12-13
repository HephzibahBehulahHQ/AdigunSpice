# Website publication boundary: CI validation before an exclusive publisher transition

This checkpoint installs a guarded owned publication workflow, but does not change Pages Source or activate account services. While Source remains legacy it cannot upload or deploy; the managed branch publisher remains the sole publisher. Native compiled files and CNAME remain unchanged. The only intended public artifact change is an approved benefit-only metadata description, identically updated in both copies and bound into the manifest. There are no provider, user, email, Auth, DNS, visibility or billing changes.

## Current ownership and preserved source

The Pages API read reports `build_type: legacy`, source `main` at `/`, and CNAME `adigunspice.hephzibahbehulah.com`. The GitHub-managed build150913043970/run49061225842 uploads repository `path: .` with `actions/upload-pages-artifact@v3`. Its uploader is not owned by a repository workflow. Existing website GETs for backend/operator source return exact-source200; the staged-CI boundary must not be described as a deployed fix.

`PAGES_SOURCE_SNAPSHOT_BEFORE_METADATA.json` preserves the original configuration/native artifact snapshot and rollback hashes. `PAGES_SOURCE_SNAPSHOT.json` binds the reviewed metadata refinement; its test reconstructs the original manifest hash after restoring that single entry, proving every other public/native entry unchanged. Native source remains1f2be5f1e8470e353b1ff1f21ededae9a78ca420. The inventory remains15,651 files/12,153 HTML pages, now248,242,920 bytes. No native engine, model, source UI or compiled asset is rebuilt here.

## CI-only proof

`.github/workflows/publication-boundary.yml` has only contents:read. It has no Pages permissions, artifact upload, deployment, setting mutation or provider operation. It runs the10 staging tests plus generic-server and independent-inventory regression tests. It adds labelled private canaries only to its runner checkout, stages the complete real manifest there, and checks every staged path/hash against the exact expected inventory. The actual248MB site is not copied locally.

The stage includes only reviewed manifest entries plus explicit reviewed release.json, canonical CNAME and empty.nojekyll. Private root prefixes remain forbidden even if accidentally listed. Source-like extensions are not broadly banned: native README, circuit/code examples, the22MB PDF manual, public JavaScript and eventual compiled frontend account UI remain eligible. Private backend/RPC/operator source is excluded.

`generic-staged-server.mjs` serves any regular staged file without consulting a manifest or excluding private-named paths. Its test deliberately places an unlisted server/canary.mjs file in its fixture root and verifies actual200. Therefore the CI private404 checks cannot pass through a second allowlist that masks staged leaks. Missing files produce real404, with no SPA fallback. The separate whole-directory inventory verifier rejects every unlisted file and checks every byte hash, independently of the stager's path selection. The existing real native WASM/four-language layout check runs against this staged generic server.

These tests establish staged artifact behavior only. Actual deployed private404, native/browser behavior and exclusive publisher ownership remain transition acceptance gates.

## Guarded owned publisher and exclusive transition

The reviewed proposal is moved to `.github/workflows/pages-publication.yml`, named `Verified AdigunSpice Pages publication`. Its stage/deploy timeouts are15/10minutes and its Actions are pinned to reviewed immutable SHAs. It uploads only the verified staging directory, and only when actual Pages build_type is workflow, the canonical CNAME is unchanged and the exact reviewed current main SHA still matches. Legacy mode emits publish=false, so no Pages artifact is uploaded and deploy is skipped. Ownership/source/domain are rechecked immediately before deployment. Automatic Pages enablement is disabled. This is not a concurrent second publisher: it remains nonpublishing until root performs the exclusive Source transition.

Root will inspect the actual Pages REST write capability. Unsupported connector routing is not a proven403 or a denied permission. This PR neither attempts the setting change nor assumes it is unavailable. The owner has authorized routine configuration, but the concrete exclusive replacement still requires fresh-head checks and review first.

After this activation PR passes exact-head checks and independent/root review:

1. Preserve both snapshots and the last known native/public artifact. Review the installed workflow's permissions, source-head/ownership guard, uploaded directory and notifier's successful-deploy gate. The Source setting remains untouched during this review.
2. Finish any legacy build/deployment. With confirmed capability and the reviewed replacement ready, change only Pages Source from Deploy from a branch/main/root to GitHub Actions. Keep CNAME, DNS, visibility and unrelated settings intact. Do not run two publishers. If an actual API403 blocks the change, investigate the reviewed manual Action pages:write capability first; only if that is also denied should the concrete owner UI step be requested as the final blocker.
3. After root confirms the exclusive Source change, dispatch the one owned publisher against the exact reviewed current main SHA. Verify its full staged manifest/archive, all intended resources and real native behavior. Verify genuine404 on bare website URLs for known server/migration/operator paths and canaries; stale200 or fallback HTML is not exclusion proof.
4. Verify actual notification delivery as well: page_build is eligible only in legacy mode; the named owned workflow requires same-repository/default-main success and a successful deploy job in workflow mode. Validation-only/skipped-deploy success must not dispatch. Then, only after actual boundary acceptance, may a separate backend/source-account PR proceed. No account installation, provider state or frontend activation is authorized by this publication checkpoint.

## Recovery

Until a transition is reviewed, leave the current managed publisher and native site unchanged. If the initial transition fails before any backend/source-account changes, stop the owned publisher, confirm it is not deploying, and restore the captured legacy main/root source only under the reviewed recovery decision. Preserve the exact native/public bytes and canonical domain. Do not blindly restore whole-repository legacy publication after backend/private operator source has been introduced: that would reopen source publication. Root must review artifact-only recovery and actual private404 in that later state.

Website artifact exclusion is separate from repository confidentiality. No repository visibility change is proposed.
