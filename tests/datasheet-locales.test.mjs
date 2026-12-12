import {test} from 'node:test';
import assert from 'node:assert/strict';
import {register} from 'node:module';
register('../simulator/ui/tests/ts-hooks.mjs',import.meta.url);
const {setLocale,locales,t}=await import('../simulator/ui/src/i18n/index.ts');
const {mismatchOfModel,figureText,mismatchSentence}=await import('../simulator/ui/src/panels/library/datasheetMismatch.ts');
test('datasheet localization preserves vendor records, conditions, units and numerical values',()=>{
 const record=mismatchOfModel({id:'a3a28a0011afbf65',mpn:'BAT54'}),before=JSON.stringify(record);
 assert.ok(record);const original=record.figures[0];
 for(const language of locales){
  setLocale(language);const line=figureText(original),sentence=mismatchSentence(record);
  assert.ok(line.startsWith(t(original.name)));assert.ok(line.includes('0.414 V'));assert.ok(line.includes(original.condition));assert.ok(line.includes('0.24 V'));
  assert.ok(sentence.includes(record.datasheet.vendor));assert.ok(sentence.includes(record.datasheet.document));assert.ok(sentence.includes(record.datasheet.rev));
  assert.equal(JSON.stringify(record),before);
  const user={...original,name:'$& {name} <b>literal</b>',condition:'$& {condition} <img>',unit:'u$&'};
  assert.ok(figureText(user).startsWith(user.name+' '));assert.ok(figureText(user).includes(user.condition));assert.ok(figureText(user).includes(user.unit));
 }
 setLocale('en');
});
