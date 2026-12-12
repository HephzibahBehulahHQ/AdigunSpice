// Where a vendor model differs from the SAME vendor's datasheet (tools/model-index/datasheet-mismatch.json, mirrored to
// datasheet-mismatch.json here by tools/model-index/datasheet_mismatch.py). Shown as a calm marker in the library and the
// inspector; informational only: nothing here is read by a run, a diagnostic or the status bar.
// Lookup is O(1): two maps built once from the (few) records, so 170,000 catalog rows cost nothing extra.
import { t, message } from '@/i18n';
import data from './datasheet-mismatch.json' with { type: 'json' };
import { resolveModelIdNow } from './aliases';

export interface Figure { name: string; condition: string; unit: string; model: number; sheetMin?: number; sheetTyp?: number; sheetMax?: number; basis: 'max' | 'typ'; ratio: number; note?: string }
export interface Mismatch {
  mpn: string; file: string; ids: string[]; modelVendor: string; modelVendorBasis: string;
  datasheet: { vendor: string; document: string; rev: string; part: string; url: string };
  figures: Figure[];
}

const records = (data as { records: Mismatch[] }).records;
const lc = (s: string | undefined) => (s ?? '').toLowerCase();
const base = (f: string | undefined) => lc((f ?? '').split(/[\/]/).pop());
const byId = new Map<string, Mismatch>();
const byFile = new Map<string, Mismatch>();
for (const r of records) {
  for (const i of r.ids) byId.set(i, r);
  byFile.set(`${lc(r.mpn)}|${base(r.file)}`, r);
}

/** The record for a catalog model (library row), or undefined. Id first (also an old id), else name + file. */
export function mismatchOfModel(m: { id?: string; mpn: string; file?: string }): Mismatch | undefined {
  if (m.id) { const r = byId.get(m.id) ?? byId.get(resolveModelIdNow(m.id)); if (r) return r; }
  return byFile.get(`${lc(m.mpn)}|${base(m.file)}`);
}

/** The record for a placed part (its modelId, else the model name + library file it stores). */
export function mismatchOfPart(p: { p?: Record<string, unknown> }): Mismatch | undefined {
  const q = p.p;
  if (!q) return undefined;
  const id = typeof q.modelId === 'string' ? q.modelId : '';
  const name = typeof q.model === 'string' ? q.model : '';
  if (!id && !name) return undefined;
  // an edited copy is no longer the vendor's model: the note would describe text that is not running
  if (typeof q.modelText === 'string' && q.modelText.trim()) return undefined;
  return mismatchOfModel({ id: id || undefined, mpn: name || id, file: typeof q.lib === 'string' ? q.lib : undefined });
}

const num = (v: number) => (Math.abs(v) >= 100 ? String(Math.round(v)) : String(+v.toPrecision(3)));
/** "0.552 V at IF = 1 mA, Tj = 25 C, sheet max 0.32 V" */
export function figureText(f: Figure): string {
  const lim = message(f.basis === 'max' ? 'max {value} {unit}' : 'typical {value} {unit}',
    {value: num(f.basis === 'max' ? f.sheetMax! : f.sheetTyp!), unit: f.unit});
  return message('{name} {value} {unit} at {condition}, sheet {limit}',
    {name: t(f.name), value: num(f.model), unit: f.unit, condition: f.condition, limit: lim});
}
/** Short sentence for a tooltip: the first figure, and how many more. */
export function mismatchSentence(r: Mismatch): string {
  const more = r.figures.length - 1;
  return message("Differs from the {vendor} datasheet: {figure}{more}. The model is the vendor's. The sheet is {document}, {revision}.",
    {vendor: r.datasheet.vendor, figure: figureText(r.figures[0]),
      more: more > 0 ? message(more === 1 ? ' (and {count} more point)' : ' (and {count} more points)', {count: String(more)}) : '',
      document: r.datasheet.document, revision: r.datasheet.rev});
}
export const MARK_TEXT = '≠ datasheet';
