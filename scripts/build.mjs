import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, rmSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
const root = resolve(import.meta.dirname, '..');
const wasm = resolve(root, 'simulator/ui/src/engine/wasm/pkg/bs_wasm_bg.wasm');
// A real production build must never silently use the fallback or stale engine.
const build = spawnSync('npm', ['run', 'build:web'], { cwd: resolve(root, 'simulator/ui'), stdio: 'inherit' });
if (build.status !== 0) process.exit(build.status ?? 1);
if (!existsSync(wasm)) throw new Error('Native WebAssembly engine missing; fix simulator/scripts/build-wasm.sh first.');
const version = JSON.parse(readFileSync(resolve(root, 'simulator/ui/dist-web/version.json'), 'utf8'));
rmSync(resolve(root, 'dist'), { recursive: true, force: true });
mkdirSync(resolve(root, 'dist'), { recursive: true });
cpSync(resolve(root, 'public'), resolve(root, 'dist'), { recursive: true });
cpSync(resolve(root, 'simulator/ui/dist-web'), resolve(root, 'dist/native'), { recursive: true });
cpSync(resolve(root, 'simulator/ui/dist-web/version.json'), resolve(root, 'dist/version.json'));
console.log(`AdigunSpice built with native engine; upstream engine version ${version.version}.`);
