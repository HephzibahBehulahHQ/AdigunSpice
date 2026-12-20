// Reconstruct the frozen pre-install manifest before checking the existing
// account, cinematic and native approvals. Staging still checks every new byte.
import assert from 'node:assert/strict';
import {manifestDigest} from './cinematic-review-inventory.mjs';
export const installedDigest = '5ba809117aa3ef3d860142dcd306da7cbf2ee17d9d405655e01b939552e47d62';
const prior = '4bdec7ec8f531a13a06ab75f5f18a427fa03d88464bf871d2e45e56633901407';
const priorIndex = {"path": "index.html", "bytes": 151032, "sha256": "4752fd0eb3507070682b44e401f71ed450b911d46b5264a6322c0f43043fbbab"};
const additions = ["assets/icons/spice-192.png", "assets/icons/spice-512.png", "assets/spice.webmanifest", "spice-worker.js"];

export function restorePreinstall(manifest) {
  assert.equal(manifestDigest(manifest), installedDigest);
  const files = manifest.files.slice(0, -additions.length);
  assert.deepEqual(manifest.files.slice(files.length).map(e => e.path), additions);
  const restored = {...manifest, files:files.map(entry => entry.path === 'index.html' ? priorIndex : entry)};
  assert.equal(manifestDigest(restored), prior);
  return restored;
}
