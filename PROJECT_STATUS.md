# AdigunSpice current status

- Objective: fork the real BetterSPICE product into AdigunSpice, preserving its native functionality with the owner's local corporate template.
- Branch: feat/adigunspice-foundation
- Acceptance: WIP; native source and landing imported; branded shell implemented; WASM compilation and real-browser acceptance pending. Not deployed.
- Source: BetterSPICE 1bf4267ec12e5c8234a0b41ec1658ec7c4570fb3; company template d0c3d5dde62bcc37a76235b1ca5e6e14b7388082.
- Tests: source and template inspected. Product integration tests: 3 passed. Native UI TypeScript check passed. Native browser and model-catalog tests in progress.
- Dependencies: Node UI packages installed; Rust 1.98.1 installed in workspace; wasm-bindgen/engine compilation running.
- Known limits: no configured product accounts/trial backend, share/MCP/report deployment, full vendor model files, signing credentials or release installations.
- Next: build native browser application; integrate and verify branded landing/Studio navigation.
- Remote checkpoint: b0a7cfb129d132b713f54e4fe546b95d1b72a085 verified as work-branch head. Later integration changes are pending the next checkpoint.
