# AdigunSpice current status

- Objective: fork the real BetterSPICE product into AdigunSpice, preserving its native functionality with the owner's local corporate template.
- Branch: feat/adigunspice-foundation
- Acceptance: WIP; native source and landing imported; branded shell implemented; WASM compilation and real-browser acceptance pending. Not deployed.
- Source: BetterSPICE 1bf4267ec12e5c8234a0b41ec1658ec7c4570fb3; company template d0c3d5dde62bcc37a76235b1ca5e6e14b7388082.
- Tests: source and template inspected. Product integration tests: 2 passed. Native UI TypeScript passed; 34 catalog/file/model tests and 14 report tests passed. Browser acceptance pending.
- Dependencies: Node UI packages installed; Rust 1.98.1 and wasm-bindgen 0.2.129 installed; original Rust engine compiled; WASM optimization and product bundling in progress.
- Known limits: no configured product accounts/trial backend, share/MCP/report deployment, full vendor model files, signing credentials or release installations.
- Next: build native browser application; integrate and verify branded landing/Studio navigation.
- Remote checkpoint: c9e2ba8afd7153ad6e81c65a017f31401ae1b6ab verified as work-branch head; build/test integration is the next checkpoint.
