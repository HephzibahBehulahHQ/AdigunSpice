// Owner policy: hosted Studio starts empty after refresh/tab close. Only explicit saves survive.
import type { BscDoc } from '../engine/types';
export function emptyWorkspaceDoc(): BscDoc {
  return { bsc: 1, name: 'untitled', sim: { dt: 1e-6, speed: 1e-3, vRange: 10, start: 'rest' }, parts: [], wires: [], labels: [], probes: [] };
}
/** Remove circuit recovery data only; never preferences, accounts or saved file handles. */
export function clearStaleWebWorkspace(storage: Storage = localStorage) {
  try {
    const keys: string[] = [];
    for (let i = 0; i < storage.length; i++) {
      const key = storage.key(i);
      if (key && (key === 'bspice.session.v1' || key === 'bspice.autosave.v1' ||
        key.startsWith('bspice.autosave.v1.') || key === 'bspice.autosave.failed' || key === 'bspice.autosave.kept')) keys.push(key);
    }
    for (const key of keys) storage.removeItem(key);
  } catch { /* No persistent storage is needed for an empty, memory-only workspace. */ }
}
