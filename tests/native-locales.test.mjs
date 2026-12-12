import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {locale,locales,setLocale,t,foldSearch,message,commandLabel} from '../simulator/ui/src/i18n/index.ts';
test('native locale selection accepts only the four approved identifiers and translates displayed commands',()=>{
 assert.deepEqual(locales,['en','de','yo','pcm']);
 for(const [language,label] of [['en','File'],['de','Datei'],['yo','Fáìlì'],['pcm','File']]){assert.equal(setLocale(language),true);assert.equal(t('File'),label);}
 for(const invalid of ['fr','__proto__',null,{},'DE']){assert.equal(setLocale(invalid),false);assert.equal(locale.peek(),'pcm');}
 setLocale('en');
});
test('translation leaves engineering data and unknown text literal, including markup and project names',()=>{
 const literal=['R1','V(OUT)','1e-6','My personal project','<img src=x onerror=alert(1)>'];
 for(const language of locales){setLocale(language);for(const value of literal)assert.equal(t(value),value);}
 setLocale('en');
});
test('every added native vocabulary row contains all four nonempty string values',()=>{
 const rows=JSON.parse(readFileSync(new URL('../simulator/ui/src/i18n/native-messages.json',import.meta.url)));
 for(const [source,row] of Object.entries(rows)){assert.equal(row.en,source);assert.deepEqual(Object.keys(row),locales);for(const language of locales){assert.ok(typeof row[language]==='string'&&row[language].trim());assert.deepEqual(row[language].match(/\{[a-zA-Z]+\}/g)??[],source.match(/\{[a-zA-Z]+\}/g)??[],'Translated messages retain their required placeholders');}}
});

test('native search compares unaccented German/Yoruba input without changing displayed source strings',()=>{
 for(const [input,expected] of [['Fi pamọ́','fi pamo'],['Öffnen…','offnen…'],['Schließen','schliessen'],['Fáìlì','faili']])assert.equal(foldSearch(input),expected);
 setLocale('yo');assert.equal(t('Save'),'Fi pamọ́');setLocale('en');
});

test('translated placeholders preserve literal user filenames and replacement metacharacters',()=>{
 const name='$&-$`-$\'-{name}-<img src=x>.bsc';
 for(const language of locales){setLocale(language);assert.ok(commandLabel('Recent: '+name).endsWith(name));assert.ok(message('Nothing matches “{query}”.',{query:name}).includes(name));}
 setLocale('en');
});

test('thread caption localization preserves exact counts without interpreting filenames as settings',()=>{
 for(const language of locales){setLocale(language);for(const count of ['1','2','16','128']){assert.ok(commandLabel('Threads: Auto ('+count+')').endsWith('('+count+')'));assert.ok(commandLabel(count+' (every core)').startsWith(count));}
 assert.ok(commandLabel('Recent: Threads: Auto (2).bsc').endsWith('Threads: Auto (2).bsc'));}
 setLocale('en');
});

test('theme captions translate display names and descriptions without modifying canonical IDs',()=>{
 setLocale('de');
 assert.equal(commandLabel('Theme: Dark (near-black, the default)'),'Darstellung: Dunkel (fast schwarz, Standard)');
 assert.equal(commandLabel('Theme: Dark ($& {name})'),'Darstellung: Dunkel ($& {name})');
 assert.equal(t('view.theme.dark'),'view.theme.dark');
 setLocale('en');assert.equal(commandLabel('Theme: Dark (near-black, the default)'),'Theme: Dark (near-black, the default)');
});
