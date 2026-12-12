// The first-run note about the update check (privacy, docs/PRIVACY.md): what the app asks, and the switch to turn it off,
// and the one other thing that can leave the PC: a bug report the user sends from Help > Report a problem.
// Shown on the Welcome card of the desktop window only; the same switch is Help > Check for updates automatically.
import { isDesktop } from '@/agent/desktop';
import { isBrowserMode } from '@/shell/browserMode';
import { autoCheck, setAutoCheck } from './Updates';

export function UpdateNote() {
  if (!isDesktop() || isBrowserMode()) return null;
  return (
    <div class="tut-privacy" data-testid="update-note">
      <label><input type="checkbox" checked={autoCheck.value} onChange={e => setAutoCheck((e.currentTarget as HTMLInputElement).checked)} /> Check for updates automatically</label>
      <span class="muted">Adigun Spice updates use the Adigun Spice GitHub repository and product hosting. Automatic checks start disabled until signed Adigun Spice releases are configured. Bug-report hosting is not configured; no report is sent to the upstream developer.</span>
    </div>
  );
}
