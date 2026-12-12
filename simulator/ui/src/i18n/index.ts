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
/** Substitute values literally: replacement tokens such as $& remain user data. */
export function message(source: string, values: Record<string,string>): string {
  return t(source).replace(/\{([a-zA-Z]+)\}/g,(token,key:string)=>Object.hasOwn(values,key)?values[key]:token);
}
export function commandLabel(source: string): string {
  if(source.startsWith('Recent: '))return message('Recent: {name}',{name:source.slice(8)});
  const theme=source.match(/^Theme: (Dark|Graphite|Slate|Gray|Light) \((.*)\)$/);
  if(theme)return message('Theme: {name} ({note})',{name:t(theme[1]),note:t(theme[2])});
  for(const [pattern,key] of [
    [/^Threads: Auto \((\d+)\)$/, 'Threads: Auto ({count})'],
    [/^Threads: (\d+)$/, 'Threads: {count}'],
    [/^Auto \((\d+)\)$/, 'Auto ({count})'],
    [/^(\d+) \(every core\)$/, '{count} (every core)'],
  ] as const){const match=source.match(pattern);if(match)return message(key,{count:match[1]});}
  return t(source);
}
// Comparison only: retain accents and spelling in the displayed/stored text.
export function foldSearch(source: string): string {return source.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replace(/ß/g, 'ss');}
// DOM state only; no subscription to or mutation of the native project model.
effect(()=>{const selected=locale.value;if(typeof document!=='undefined')document.documentElement.lang=selected;});
