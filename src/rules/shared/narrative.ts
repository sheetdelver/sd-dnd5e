import type { RuleNarrative } from '../model';
import { pathValue, record } from './source';

const BACKGROUND = [
    ['biography', 'Biography', 'biography.value'],
    ['trait', 'Personality traits', 'trait'], ['ideal', 'Ideals', 'ideal'],
    ['bond', 'Bonds', 'bond'], ['flaw', 'Flaws', 'flaw'],
] as const;
const NOTES = [['orgs','Organizations'],['allies','Allies'],['enemies','Enemies'],['backstory','Backstory'],['other','Other notes']] as const;
const CHARACTERISTICS = ['alignment','eyes','height','faith','hair','weight','gender','skin','age'] as const;

/** Only caller-authorized source. Notes are shared Actor flags, never browser-
 * global preferences or private GM notes. Writes patch one explicit leaf. */
export function characterNarrative(actor: unknown): RuleNarrative[] {
    const flags = record(record(actor).flags), nested = record(record(flags._sheet_delver).notes), flat = record(flags['_sheet_delver.notes']);
    const entry = (id:string,title:string,path:string,group:RuleNarrative['group'],raw:unknown,richText=true):RuleNarrative => ({id,title,path,group,value:typeof raw==='string'?raw:'',richText});
    return [
        ...BACKGROUND.map(([id,title,key]) => entry(id,title,`system.details.${key}`,'background',pathValue(actor,`system.details.${key}`))),
        ...CHARACTERISTICS.map(id => entry(id,id[0].toUpperCase()+id.slice(1),`system.details.${id}`,'characteristics',pathValue(actor,`system.details.${id}`),false)),
        ...NOTES.map(([id,title]) => entry(id,title,`flags._sheet_delver.notes.${id}`,'notes',nested[id] ?? flat[id] ?? flags[`_sheet_delver.notes.${id}`])),
    ];
}
