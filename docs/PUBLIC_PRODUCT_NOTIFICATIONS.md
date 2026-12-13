# Public catalogue notifications

This workflow-only increment adds the current branch-based Pages notifier. It changes no native engine, common UI, resource, CNAME, metadata, publisher, Pages setting, provider or account state.

Current Pages ownership is legacy/main/root. `notify-public-product.yml` therefore uses the company `notify-public-pages-build.yml` template's `page_build` trigger, successful `built` status and same-repository checks, plus published-release and manual triggers. It contains no placeholder deployment-workflow name and does not publish the product. Source: current corporate `platform/PUBLIC_PRODUCT_AUTOMATION.md` and its Pages notifier template, read from the current corporate main; copied locally without a runtime import.

`HB_PUBLIC_CATALOG_TOKEN` is an Actions-only secret reference. A product GITHUB_TOKEN cannot dispatch to another repository. The default current receiver is `HephzibahBehulah/Hephzibahbehulah.github.io`; the template permits only that receiver and the explicitly approved future transfer destination through `HB_PUBLIC_CATALOG_REPOSITORY`. No notes repository is permitted. No token value is read, copied, printed, placed in metadata or sent to browser code by this increment.

If the secret is unavailable, the job emits a warning and states that no notification was sent. Corporate discovery runs approximately hourly, plus GitHub scheduling delay; this is not instant delivery or a guaranteed refresh deadline. A green skipped-secret run is not delivery proof.

After an actual successful production Pages build, verify both the sender's dispatch result and the corresponding current corporate receiver run. A published source workflow alone does not prove delivery. Missing-secret configuration and actual delivery remain separate facts; do not change billing, hosting, visibility or accounts to compensate.

## Exclusive owned-publisher transition

Publication hardening is reviewed separately. The current notifier stays on page_build while the actual uploader is GitHub-managed legacy Pages. The proposed owned publication workflow remains dormant until its exclusive Pages Source transition is reviewed and confirmed; do not subscribe this notifier to a projected or placeholder workflow now.

When that transition is real, update the notifier in the coordinated transition checkpoint to the company's workflow_run template, matching the actual active production workflow name and default branch. Require successful production publication from this same repository, rather than PR checks, failed builds or validation-only/skipped-deploy runs. Preserve published-release/manual support, bounded receiver selection and missing-secret warnings. Verify actual notification delivery after the first successful owned publication. Neither the notification workflow nor that trigger change creates a second product publisher.
