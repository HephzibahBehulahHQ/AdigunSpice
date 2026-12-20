# AdigunSpice

[Open Studio](https://adigunspice.hephzibahbehulah.com/#studio) · [Product site](https://adigunspice.hephzibahbehulah.com/) · [Tutorials](https://adigunspice.hephzibahbehulah.com/tutorials/) · [Release status](PROJECT_STATUS.md)

AdigunSpice is HB Elektroniker’s browser-based schematic editor and SPICE simulator. Draw a circuit, inspect node voltages, run analyses and compare waveforms. The application uses the native Rust/WebAssembly engine in [simulator](simulator/).

## First circuit

1. Download the [5 V divider](https://adigunspice.hephzibahbehulah.com/assets/lessons/divider-1k.bsc) and open it from **File → Open** in Studio.
2. Run an operating-point analysis. Two equal 1 kΩ resistors put the output at 2.5 V.
3. Edit R2 to 2 kΩ and repeat the analysis. The output should rise to about 3.33 V. Compare it with the [second circuit](https://adigunspice.hephzibahbehulah.com/assets/lessons/divider-2k.bsc).
4. For a changing signal, open the [capacitive divider](https://adigunspice.hephzibahbehulah.com/native/examples/basics/capacitive-divider-with-leakage-dc-vs-ac-split.bsc). Run the simulation and compare the TOP and MID traces. The 1 kHz signal at MID should be about a quarter of the input amplitude.

## Keep your work

Use **File → Save As** to keep an editable `.bsc` file. Chrome can ask where to save it. Browsers without direct file access download a copy. Check that the file exists and reopen it before removing a previous copy.

The landing and Studio controls preserve the mounted drawing within the same page. Refreshing or closing the app starts a new empty workspace. Save before leaving. A local file belongs to the computer’s file system and can be read by anyone with access to that folder. On shared equipment, use a separate operating-system profile and protected storage. Keep your own backup. Do not rely on cloud recovery.

## Install on desktop Chrome

Open the product site online. Choose the install icon in the address bar or **Save and share → Install page as app**. Choose **Open as window** if offered. The installed app starts in Studio. If an old shortcut opens the wrong page, save first and reinstall from the product site.

**Internet access is required** for Studio access checks. An offline launch offers **Try again** after reconnecting. The launch worker does not cache account responses, sessions, projects or the editor. The guest trial is four minutes and uses this product’s own service. Account availability and remaining acceptance checks are recorded in [PROJECT_STATUS.md](PROJECT_STATUS.md).

## Build and verification

Use Node.js 22+, npm, the Rust toolchain in [simulator/rust-toolchain.toml](simulator/rust-toolchain.toml), the wasm32-unknown-unknown target and native build tools.

```sh
npm --prefix simulator/ui ci
npm run build
npm start
```

Open http://localhost:3000. Use `npm test` and `npm run typecheck` for integration and native UI checks. See [engine tests](simulator/tools/test/README.md) for additional verification. The local development server does not provide production account services.

The [Pages workflow](.github/workflows/pages-publication.yml) publishes only hash-verified public files from the reviewed checkout. Run `node scripts/serve-reviewed-publication.mjs` to serve that inventory locally. In a separate terminal with Playwright and desktop Chromium on Linux, run `node scripts/installed-studio.cjs` to check installation and reconnect behavior. Use `node scripts/circuit-handoff.cjs` to exercise menus, the WebAssembly solver, scope traces and the browser download fallback. Keep the installation, account, cinematic and native release records together when reviewing a new build.

## License and scope

This free distribution is an independent derivative of [BetterSPICE](https://github.com/arwidcool/BetterSPICE). The [license](LICENSE) includes the Commons Clause. Paid redistribution or commercial hosting requires separate license review. Preserve [source attribution](docs/UPSTREAM.md), the native About notice, [third-party notices](simulator/THIRD-PARTY-NOTICES.md) and vendor-model terms. The hosted catalog is filtered by the model license ledger. Simulation results require independent engineering review before hardware use.

The source, assets and build scripts are maintained in this repository. No other HB product is needed to run it. Do not assume hosted sharing, remote MCP, AI assistance or reporting services are available. See the [acceptance contract](docs/HB_ACCEPTANCE.md) for the full verification scope.
