// File > Close tabs without asking to save: a bulk close from the tab menu skips the unsaved-changes question.
import { signal } from '@preact/signals';
import { IS_WEB_APP } from '@/web/mode';
import { rememberPref } from '@/state/ui';

/** Off by default. Remembered with the other preferences. */
export const closeWithoutAsking = signal(false);
if (!IS_WEB_APP) rememberPref('closeWithoutAsking', closeWithoutAsking, v => typeof v === 'boolean');
