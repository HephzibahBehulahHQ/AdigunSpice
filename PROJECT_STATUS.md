# AdigunSpice current status

- Objective: fork the real BetterSPICE product into AdigunSpice, preserving its native functionality with the owner's local corporate template.
- Branch: feat/adigunspice-foundation
- Acceptance: WIP; source imported, company shell/build integration in progress. Not deployed.
- Source: BetterSPICE 1bf4267ec12e5c8234a0b41ec1658ec7c4570fb3; company template d0c3d5dde62bcc37a76235b1ca5e6e14b7388082.
- Tests: source and template inspected. Build and browser verification pending.
- Dependencies: Rust/WASM toolchain and UI packages being installed in workspace-owned folders.
- Known limits: no configured product accounts/trial backend, share/MCP/report deployment, full vendor model files, signing credentials or release installations.
- Next: build native browser application; integrate and verify branded landing/Studio navigation.
- Remote checkpoint receipt: verify work-branch head against local HEAD after each push; PR will record the handoff receipt.
