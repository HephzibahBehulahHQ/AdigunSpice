/** Narrow, same-origin corporate header bridge. No document/model mutation surface. */
import { setLocale } from '@/i18n';
import { effect } from '@preact/signals';
import { IS_WEB_APP } from '@/web/mode';
import { pickTheme, themeId, THEMES } from '@/state/ui';
import { runCommand } from './commands';
export function installHostPreferences() {
  if (!IS_WEB_APP || parent === window) return () => {};
  const send = () => parent.postMessage({type:'adigunspice:studio-theme', value:themeId.peek()}, location.origin);
  const receive = (event: MessageEvent) => {
    if (event.origin !== location.origin || event.source !== parent || event.data?.type !== 'adigunspice:host-control') return;
    if (event.data.action === 'theme') {
      const choice = THEMES.find(theme => theme.id === event.data.value);
      if (choice) { pickTheme(choice.id); send(); }
    } else if (event.data.action === 'locale') setLocale(event.data.value);
    else if (event.data.action === 'palette') runCommand('palette');
    else if (event.data.action === 'library') runCommand('tools.search');
  };
  window.addEventListener('message', receive);
  parent.postMessage({type:'adigunspice:studio-ready'}, location.origin);
  const stop = effect(() => { themeId.value; send(); });
  return () => {stop();window.removeEventListener('message', receive);};
}
