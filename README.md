# Adigun Spice

Live site: https://adigunspice.hephzibahbehulah.com/ — this is a partial implementation. Accounts, server trial, BOT and hosted share/MCP/report services are not configured. Full acceptance remains tracked in PROJECT_STATUS.md and docs/HB_ACCEPTANCE.md.

The existing GitHub Pages configuration serves `main` at `/`. After building and testing a reviewed source commit, `npm run release:pages` copies its generated files into that layout without overwriting tracked source files. `pages-manifest.json` records the generated file hashes and `release.json` identifies the built source. `.nojekyll` preserves native filenames; `CNAME` retains the existing product domain. Publication requires an explicit reviewed commit and merge/push. The static host cannot run account or other server APIs.

HB Elektroniker's independent, branded derivative of [BetterSPICE](https://github.com/arwidcool/BetterSPICE). The real native editor and Rust/WebAssembly simulator are preserved in `simulator/`. The public landing preserves the upstream page's content and interactions, with locally copied Hephzibah Behulah corporate navigation and identity. Enter the mounted native editor at `/#studio`.

## Build and run

Requirements: Node 22+, npm, Rust toolchain from `simulator/rust-toolchain.toml`, `wasm32-unknown-unknown`, and native build tools. The upstream WASM script installs its matching `wasm-bindgen-cli` when needed.

```sh
npm --prefix simulator/ui ci
npm run build
npm start
```

Open http://localhost:3000. Landing/Studio navigation keeps the same iframe mounted so returning does not discard the open circuit. Run `npm test` for product integration checks, `npm run typecheck` for native UI types, and see `simulator/tools/test/README.md` for the upstream engine/browser verification suites.

## Source and services

See [source provenance](docs/UPSTREAM.md), [LICENSE](LICENSE), [third-party notices](simulator/THIRD-PARTY-NOTICES.md), and [current status](PROJECT_STATUS.md). This is a derivative under AGPLv3 with Commons Clause; it is not permission to sell a paid replica. Original authorship and notices are retained.

Local circuit editing, built-in simulation, examples, calculators, browser file open/save and model import use the native application. The hosted web build filters the model catalog by the original license ledger. The full vendor library remains a separate upstream download, with its own terms. Upstream verification figures/screenshots/downloads on the landing are reference material, not claims about a verified AdigunSpice release.

Share-link storage, remote MCP/OAuth, report collection, accounts, trials and cloud persistence are not deployed or configured. The local server returns explicit unavailable errors for those APIs. No upstream telemetry/signup is installed, and report submissions are redirected away from the original developer's service. No deployment or production account is created by this import. Company standards are copied locally; no dependency on the foundations repository is required.

## Public site and educational calculators

The build assembles all 12,148 captured public sitemap routes locally. Static source integrity is checked against the capture hashes; `npm run check:site` audits local resource/page targets. Manuals/search, calculator articles, catalog details and source worked examples use local resources. `npm run test:public` exercises actual browser workflows.

The educational `/calc/?c=divider` surface renders the same native calculator components and definitions as Studio. Schematic placement/simulation controls are unavailable there, matching the original educational surface; Open Studio provides those native workspace actions.

After a successful native build, `npm run build:site` reassembles only public pages/assets while retaining the recorded native build identity. Source capture tools are explicit authoring tools and are never runtime or build prerequisites.
