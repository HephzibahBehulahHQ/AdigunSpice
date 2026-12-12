# Replication scope

The owner requested the original product with local HB corporate identity. This branch preserves the original implementation instead of recreating an approximation.

| Surface | Implementation | Acceptance |
| --- | --- | --- |
| Landing | Captured original page, original scripts/styles/images and four native Studio films; corporate header/footer substituted | Browser/resource/layout checks pending |
| Native Studio | Original Preact application embedded intact at `/#studio` | Native WASM build and numerical workflow checks pending |
| Simulation | Original Rust engine, WASM adapter, JS fallback, native runner and ngspice adapter | Browser checks pending; full upstream numerical suite not rerun |
| Library | Original source catalog and web licensing filter | 34 selected catalog/file/model tests passed; raw model package excluded |
| Native reports | Original report generation and submission code; product-local submission destination | 14 selected report tests passed; report hosting not configured |
| Shared links and MCP | Original Worker and pairing source retained | Independent service deployment not configured |
| Desktop | Original Tauri and platform build sources retained | Not built or signed on Windows/macOS/Linux |
| Corporate accounts/trials | Local template records required behavior without enabling an imitation service | Product auth backend not configured |

The deployed upstream studio reports revision 82de3e7bc; that commit was not available through the supplied public repository. This branch imports the available source revision documented in UPSTREAM.md, not a claimed reconstruction of that unavailable commit. The website contains many secondary content pages; those not captured keep explicit upstream links. This branch is not a copy of the owner's production database or every URL in the upstream sitemap.

The engine and native editor behavior are preserved. Corporate chrome, product name and route are intentional adaptations requested by the owner. Do not describe the candidate as zero-difference or fully deployed until corresponding acceptance and service configuration are complete.
