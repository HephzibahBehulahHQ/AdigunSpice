// "My parts" library family: parts and symbols the user (Part Wizard, Symbol editor) or an AI agent saved, plus the
// repo parts in parts/library. Click places the part; "Edit symbol" opens the symbol editor; user items can be removed.
import { t, message } from '@/i18n';
import { signal } from '@preact/signals';
import { useMemo } from 'preact/hooks';
import { userParts, userLibReady, userLibLocation, placeUserPart, removeUserItem, userPartSvg, type UserPart } from '@/editor/userlib';
import { activeTool, showToast, logActivity } from '@/state/ui';

/** Id of the item whose Remove button was pressed once (second press removes). */
const armed = signal<string | null>(null);

/** Opens the symbol editor: a new standalone symbol (saved to My parts), or the symbol of a library item. */
export async function openSymbolEditorFor(it?: UserPart) {
  const { openSymbolEditor } = await import('@/symbol-editor/index');
  if (!it) { openSymbolEditor({ kind: 'bssym' }); return; }
  if (it.kind === 'symbol') openSymbolEditor({ kind: 'bssym', symbol: it.data });
  else openSymbolEditor({ kind: 'bspart', bspart: it.data });
}

export function placeLibraryItem(it: UserPart) {
  if (it.error) { showToast(it.error); return; }
  activeTool.value = 'place';
  if (!placeUserPart(it.id)) { activeTool.value = 'select'; showToast(message('{name} cannot be placed. See Diagnostics', {name: it.name})); }
}

function ItemRow({ it }: { it: UserPart }) {
  const svg = useMemo(() => userPartSvg(it.id, { width: 40, height: 28 }), [it]);
  const isArmed = armed.value === it.id;
  const sub = it.error ? it.error : [it.kind === 'symbol' ? t('Symbol') : (it.type ?? 'part') + (it.variant ? ' · ' + it.variant : ''), it.description].filter(Boolean).join(' · ');
  return (
    <div class={'urow' + (it.source === 'library' ? ' lib' : '') + (it.error ? ' bad' : '')}>
      <button class="mrow vres" title={it.error ? it.error : message('Place {name} ({file})', {name: it.name, file: it.file})} onClick={() => placeLibraryItem(it)}>
        {svg ? <span class="usym" aria-hidden="true" dangerouslySetInnerHTML={{ __html: svg }} /> : <span class="exi">IC</span>}
        <b>{it.name}</b><span class="d">{sub}</span>
      </button>
      <span class="uact">
        {it.kind === 'part' && <button class="btn2 sm" disabled={!it.data} title={it.source === 'user' ? message('Edit {name} in the Part Wizard (Save replaces {file})', {name: it.name, file: it.file}) : message('Open a copy of {name} in the Part Wizard (saves to My parts)', {name: it.name})}
          onClick={() => { void import('@/panels/wizard/open').then(m => m.editPartInWizard(it)); }}>{t('Edit part')}</button>}
        <button class="btn2 sm" disabled={!!it.error && !it.data} title={message('Edit the symbol of {name}', {name: it.name})} onClick={() => { openSymbolEditorFor(it); }}>{t('Edit symbol')}</button>
        {it.source === 'user' && <button class={'btn2 sm' + (isArmed ? ' danger' : '')} title={isArmed ? message('Press again to remove {file}', {file: it.file}) : message('Remove {file} from My parts', {file: it.file})}
          onClick={() => {
            if (!isArmed) { armed.value = it.id; setTimeout(() => { if (armed.peek() === it.id) armed.value = null; }, 4000); return; }
            armed.value = null;
            removeUserItem(it.id).then(ok => { if (ok) { logActivity('user', `Removed ${it.file} from My parts`); showToast(message('Removed {name}', {name: it.name})); } })
              .catch(e => showToast(message('Could not remove {file}: {error}', {file: it.file, error: String(e instanceof Error ? e.message : e)})));
          }}>{t(isArmed ? 'Confirm' : 'Remove')}</button>}
      </span>
    </div>
  );
}

export function MyPartsBody() {
  const items = userParts.value;
  const mine = items.filter(i => i.source === 'user');
  const lib = items.filter(i => i.source === 'library');
  return (
    <div class="sub myparts">
      <div class="uhead">
        <button class="btn2 sm" onClick={() => { openSymbolEditorFor(); }}>{t('New symbol…')}</button>
        <button class="btn2 sm" title={t('Part Wizard: a new part (an unfinished new-part draft opens where you left it)')} onClick={() => { void import('@/panels/wizard/open').then(m => m.openNewPart()); }}>{t('New part…')}</button>
      </div>
      <div class="subc">
        <h5><span>{t('My parts')}</span><em class="lvl">{mine.length}</em></h5>
        {!userLibReady.value && <div class="note">{t('Reading the parts folder…')}</div>}
        {userLibReady.value && !mine.length && <div class="note">{t('Nothing saved yet. Parts from the Part Wizard (Save to My parts), the Symbol editor and AI agents appear here.')}</div>}
        {mine.map(it => <ItemRow key={it.id} it={it} />)}
        {userLibLocation.value && <div class="note">{message('Stored in {path}', {path: userLibLocation.value})}</div>}
      </div>
      {lib.length > 0 && <div class="subc">
        <h5><span>{t('Part library')}</span><em class="lvl">{lib.length}</em></h5>
        {lib.map(it => <ItemRow key={it.id} it={it} />)}
      </div>}
    </div>
  );
}

export const myPartsCount = () => userParts.value.length;
