import type { RulesContext } from './context';
import type { RuleCell } from '../model';
import { record, text } from './source';
import {executionBindings,executionExpressions} from './phase-values';
import {formulaScaling,scalingBindings} from '../activities/scaling';
import {boundConstant} from '../activities/formulas';

const WORDS: Record<string,string> = {action:'Action',bonus:'Bonus action',reaction:'Reaction',inst:'Instantaneous',spec:'Special',perm:'Permanent',disp:'Until dispelled',dstr:'Until destroyed',self:'Self',touch:'Touch',any:'Any',ft:'ft',mi:'mi',m:'m',km:'km',creatureOrObject:'creature or object',spell:'Spellcasting',pact:'Pact magic',innate:'Innate',atwill:'At will',ritual:'Ritual'};
export const contextLabel = (value: string) => WORDS[value] ?? value;
const join = (values: unknown[]) => values.filter(value => typeof value === 'string' && value.trim() || typeof value === 'number' && Number.isFinite(value)).map(value => contextLabel(String(value))).join(' ');
// Native6.1.2 RangeField/DurationField preparation ignores numeric input for
// non-scalar units. scalarTimePeriods excludes second/week (option:false).
const distanceUnits = new Set(['ft','mi','m','km']);
const durationUnits = new Set(['turn','round','minute','hour','day','month','year']);
const activationUnits = new Set(['minute','hour','day','legendary','mythic','crew']);

/** Play context with native Spell field inheritance and the shared deterministic
 * formula evaluator. Missing references remain pending; cast-level choices stay
 * in the action dialog. */
export function actionContextCells(item: Record<string,unknown>, activity?: Record<string,unknown>, context?: RulesContext, configuredBindings:Record<string,number>={}): RuleCell[] {
    const data = record(item.system);
    const field = (key: string) => !activity || item.type === 'spell' && record(activity[key]).override !== true ? record(data[key]) : record(activity[key]);
    const activation = field('activation'), duration = field('duration'), target = field('target');
    let range = field('range');
    if (activity && item.type === 'weapon' && record(activity.range).override !== true) range = record(data.range);
    const affects = record(target.affects), template = record(target.template);
    const increase=context?formulaScaling(context,item,0):item.type==='spell'&&data.level===0?null:0;
    const bindings = {...(context?executionBindings(context):{}), ...(typeof data.level === 'number' ? {'item.level':data.level} : {}),...(increase===null?{}:scalingBindings(increase)),...configuredBindings};
    type Resolve = (value:unknown)=>number|null;
    const row = (id:string,label:string,render:(resolve:Resolve)=>string):RuleCell[] => {
        const unresolved:string[]=[];
        const resolve:Resolve = value => {
            if(value==null||value==='')return null;
            const result=boundConstant(value,bindings,context?executionExpressions(context):{});
            if(result===null)unresolved.push(typeof value==='string'?value:'Malformed numeric value');
            return result;
        };
        const value=render(resolve);
        if(!value&&!unresolved.length)return [];
        return [{id,label,value:unresolved.length?null:value,state:unresolved.length?'pending':'source',note:[
            unresolved.length?`Unresolved configured context: ${unresolved.join('; ')}.`:undefined,
            id==='time'?text(activation.condition):undefined
        ].filter(Boolean).join(' ')}];
    };
    return [
        ...row('time','Time',resolve=>join([activationUnits.has(String(activation.type))?resolve(activation.value):undefined,activation.type])),
        ...row('range','Range',resolve=>join([distanceUnits.has(String(range.units))?resolve(range.value):undefined,
            distanceUnits.has(String(range.units))&&range.long?`/ ${resolve(range.long)}`:undefined,range.units])),
        ...row('target','Target',resolve=>{
            const count=affects.type&&affects.type!=='self'?resolve(affects.count):null;
            const targetName=affects.type==='willing'?'willing creature':affects.type;
            return join([count,targetName&&count!==null&&count!==1&&targetName==='creature'?'creatures':targetName,
                template.type?resolve(template.size):undefined,template.type?template.units:undefined,template.type]);
        }),
        ...row('duration','Duration',resolve=>join([durationUnits.has(String(duration.units))?resolve(duration.value):undefined,duration.units]))
    ];
}
