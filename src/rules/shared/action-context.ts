import { deterministicFormula606 } from '../../logic/preparation/deterministic-formula';
import type { RulesContext } from './context';
import type { RuleCell } from '../model';
import { record, text } from './source';

const WORDS: Record<string,string> = {action:'Action',bonus:'Bonus action',reaction:'Reaction',inst:'Instantaneous',spec:'Special',perm:'Permanent',disp:'Until dispelled',dstr:'Until destroyed',self:'Self',touch:'Touch',any:'Any',ft:'ft',mi:'mi',m:'m',km:'km',creatureOrObject:'creature or object',spell:'Spellcasting',pact:'Pact magic',innate:'Innate',atwill:'At will',ritual:'Ritual'};
export const contextLabel = (value: string) => WORDS[value] ?? value;
const join = (values: unknown[]) => values.filter(value => typeof value === 'string' && value.trim() || typeof value === 'number' && Number.isFinite(value)).map(value => contextLabel(String(value))).join(' ');

/** Play context with native Spell field inheritance and the shared deterministic
 * formula evaluator. Missing references remain pending; cast-level choices stay
 * in the action dialog. */
export function actionContextCells(item: Record<string,unknown>, activity?: Record<string,unknown>, context?: RulesContext): RuleCell[] {
    const data = record(item.system);
    const field = (key: string) => !activity || item.type === 'spell' && record(activity[key]).override !== true ? record(data[key]) : record(activity[key]);
    const activation = field('activation'), duration = field('duration'), target = field('target');
    let range = field('range');
    if (activity && item.type === 'weapon' && record(activity.range).override !== true) range = record(data.range);
    const affects = record(target.affects), template = record(target.template);
    const bindings = {...context?.bindings, ...(typeof data.level === 'number' ? {'item.level':data.level} : {})};
    const resolve = (value: unknown) => typeof value === 'string' && value.trim() ? deterministicFormula606(value,bindings) ?? value : value;
    const count=resolve(affects.count), size=resolve(template.size);
    const targetName=affects.type === 'willing' ? 'willing creature' : affects.type;
    const targetText=join([count,targetName && typeof count === 'number' && count !== 1 && targetName === 'creature' ? 'creatures' : targetName,
        template.type ? size : undefined,template.type ? template.units : undefined,template.type]);
    const values: [string,string,string][] = [
        ['time','Time',join([['minute','hour','day'].includes(String(activation.type)) ? activation.value : undefined,activation.type])],
        ['range','Range',join([resolve(range.value),range.long ? `/ ${range.long}` : undefined,range.units])],
        ['target','Target',targetText],
        ['duration','Duration',join([resolve(duration.value),duration.units])],
    ];
    return values.filter(([, , value]) => !!value).map(([id,label,value]) => ({id,label,value: value.includes('@') ? null : value,state: value.includes('@') ? 'pending' : 'source',note:[value.includes('@') ? `Unresolved configured context: ${value}.` : 'Configured context at the item’s recorded level. Activity overrides are respected.',id === 'time' ? text(activation.condition) : undefined].filter(Boolean).join(' ')}));
}
