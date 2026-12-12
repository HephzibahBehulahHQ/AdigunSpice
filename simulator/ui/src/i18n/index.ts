/** Display-only translation. Circuit identifiers, file data, units and command paths stay canonical. */
import { signal, effect } from '@preact/signals';
import common from './shared-messages.json' with {type:'json'};
import native from './native-messages.json' with {type:'json'};
export const locales = ['en','de','yo','pcm'] as const;
export type Locale = typeof locales[number];
export const isLocale = (value: unknown): value is Locale => typeof value === 'string' && (locales as readonly string[]).includes(value);
function savedLocale(): Locale {
  try {const value = localStorage.getItem('adigunspice.locale');if(isLocale(value))return value;} catch { /* preferences are optional */ }
  return 'en';
}
export const locale = signal<Locale>(savedLocale());
export function setLocale(value: unknown): boolean {
  if(!isLocale(value))return false;
  locale.value=value;
  try {localStorage.setItem('adigunspice.locale',value);} catch { /* current selection still works */ }
  return true;
}
const messages: Record<string, Record<Locale,string>> = {...common,...native};
export function t(source: string): string {return messages[source]?.[locale.value] ?? source;}
// Comparison only: retain accents and spelling in the displayed/stored text.
export function foldSearch(source: string): string {return source.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replace(/ß/g, 'ss');}
// DOM state only; no subscription to or mutation of the native project model.
effect(()=>{const selected=locale.value;if(typeof document!=='undefined')document.documentElement.lang=selected;});
