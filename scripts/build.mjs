import { spawnSync, execFileSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, rmSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { createHash } from 'node:crypto';
const root = resolve(import.meta.dirname, '..');
const wasm = resolve(root, 'simulator/ui/src/engine/wasm/pkg/bs_wasm_bg.wasm');
// A real production build must never silently use the fallback or stale engine.
const build = spawnSync('npm', ['run', 'build:web'], { cwd: resolve(root, 'simulator/ui'), stdio: 'inherit' });
if (build.status !== 0) process.exit(build.status ?? 1);
if (!existsSync(wasm)) throw new Error('Native WebAssembly engine missing; fix simulator/scripts/build-wasm.sh first.');
const version = { version: JSON.parse(readFileSync(resolve(root, 'simulator/ui/package.json'), 'utf8')).version, commit: execFileSync('git', ['rev-parse', '--short=10', 'HEAD'], { cwd: root, encoding: 'utf8' }).trim(), date: new Date().toISOString(), notes: '' };
rmSync(resolve(root, 'dist'), { recursive: true, force: true });
mkdirSync(resolve(root, 'dist'), { recursive: true });
cpSync(resolve(root, 'public'), resolve(root, 'dist'), { recursive: true });
const htmlPath = resolve(root, 'dist/index.html');
const html = readFileSync(htmlPath, 'utf8').replace(/((?:src|href)=")(assets\/(?:adigun-shell\.(?:css|js)|company-chrome\.css|hephzibah-behulah-official\.jpg))(")/g, (_match, before, asset, after) => {
  const hash = createHash('sha256').update(readFileSync(resolve(root, 'dist', asset))).digest('hex').slice(0, 12);
  return `${before}${asset}?v=${hash}${after}`;
});
writeFileSync(htmlPath, html);
cpSync(resolve(root, 'simulator/ui/dist-web'), resolve(root, 'dist/native'), { recursive: true });
writeFileSync(resolve(root, 'dist/version.json'), JSON.stringify(version));
writeFileSync(resolve(root, 'dist/native/version.json'), JSON.stringify(version));
console.log(`AdigunSpice built with native engine; upstream engine version ${version.version}.`);
