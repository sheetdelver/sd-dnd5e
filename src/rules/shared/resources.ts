import {itemFormulaContext} from './item-proficiency';
import {boundFormula} from '../activities/formulas';
import type { RuleCell } from '../model';
import type { RulesContext } from './context';
import { number, record, text } from './source';
import { deterministicFormula606 as formula } from '../../logic/preparation/deterministic-formula';

/** Shared deterministic maximum, including catalog string scales. Dice and
 * missing references cannot become a guessed resource capacity. */
export function resourceMaximum(source:unknown,bindings:Record<string,number>,expressions:Record<string,string>={}):number|null {
    const raw=record(source).max??'';
    const bound=typeof raw==='string'?boundFormula(raw,bindings,expressions):typeof raw==='number'?String(raw):null;
    return bound===null?null:formula(bound,{});
}

/** Native item roll-data counters, derived from the owning item's source rather
 * than stale prepared uses.value/max fields. Slots come from shared casting. */
export function resourceFormulaBindings(item:Record<string,unknown>,base:Record<string,number>,slots:{key:string;maximum:number|null;current:number|null}[]=[],expressions:Record<string,string>={}):Record<string,number>{
    const bindings={...base},data=record(item.system),uses=record(data.uses);
    for(const key of ['level','levels','quantity'])if(!Object.hasOwn(bindings,`item.${key}`)){
        const value=number(data[key]);if(value!==null)bindings[`item.${key}`]=value;
    }
    for(const key of ['max','spent','value'])delete bindings[`item.uses.${key}`];
    const spent=number(uses.spent??0);
    if(spent!==null&&Number.isSafeInteger(spent)&&spent>=0)bindings['item.uses.spent']=spent;
    const maximum=resourceMaximum(uses,bindings,expressions);
    if(maximum!==null&&Number.isSafeInteger(maximum)&&maximum>=0){
        bindings['item.uses.max']=maximum;
        if(Object.hasOwn(bindings,'item.uses.spent'))bindings['item.uses.value']=Math.max(0,maximum-spent!);
    }
    for(const pool of slots){
        if(pool.maximum!==null)bindings[`spells.${pool.key}.max`]=pool.maximum;
        if(pool.current!==null)bindings[`spells.${pool.key}.value`]=pool.current;
    }
    return bindings;
}

/** Item capacities use completed actor preparation before final actor effects.
 * Explicit item/scaling choices may be supplied by a cloned activity context. */
export function preparedResourceBindings(context:RulesContext,item:Record<string,unknown>,local:Record<string,number>={},slots:{key:string;maximum:number|null;current:number|null}[]=[]):Record<string,number>{
    const inputs=itemFormulaContext(context,item).preparedFormulaInputs!;
    return resourceFormulaBindings(item,{...inputs.bindings,...local},slots,inputs.expressions);
}

/** Native item uses precede activity uses, before final actor effects. Return
 * only item/activity leaves so fresh actor roll inputs cannot be overwritten.
 * The activity's original ability supplies its prepared capacity modifier. */
export function preparedActivityResourceBindings(context:RulesContext,item:Record<string,unknown>,activity:Record<string,unknown>,local:Record<string,number>,ability?:string|null):Record<string,number>{
    const inputs=itemFormulaContext(context,item).preparedFormulaInputs!;
    const itemContext=Object.fromEntries(Object.entries(local).filter(([key])=>['item.level','item.levels','scaling','scaling.value','scaling.increase'].includes(key)));
    const prepared=resourceFormulaBindings(item,{...inputs.bindings,...itemContext},[],inputs.expressions);
    // Activity.getRollData supplies zero when it has no ability. Unknown named
    // abilities stay unresolved instead of borrowing a previous activity's mod.
    delete prepared.mod;
    if(!ability)prepared.mod=0;
    else if(inputs.bindings[`abilities.${ability}.mod`]!==undefined)prepared.mod=inputs.bindings[`abilities.${ability}.mod`];
    const spent=number(record(activity.uses).spent??0);
    if(spent!==null&&Number.isSafeInteger(spent)&&spent>=0)prepared['activity.uses.spent']=spent;
    const maximum=resourceMaximum(activity.uses,prepared,inputs.expressions);
    if(maximum!==null&&Number.isSafeInteger(maximum)&&maximum>=0){
        prepared['activity.uses.max']=maximum;
        if(Object.hasOwn(prepared,'activity.uses.spent'))prepared['activity.uses.value']=Math.max(0,maximum-spent!);
    }
    return Object.fromEntries(Object.entries(prepared).filter(([key])=>key.startsWith('item.')||key.startsWith('activity.uses.')));
}

type Summary = Pick<RuleCell, 'state' | 'value' | 'note'>;
export function resourceSummary(source: unknown, bindings: Record<string, number>, expressions:Record<string,string>={}): Summary {
    const uses = record(source);
    if (uses.max === undefined || uses.max === null || uses.max === '') return { state: 'source', value: 'No configured limit' };
    const max = resourceMaximum(uses, bindings, expressions), spent = uses.spent === undefined ? 0 : number(uses.spent);
    if (max === null || spent === null || max < 0 || spent < 0 || !Number.isInteger(max) || !Number.isInteger(spent))
        return { state: 'pending', value: null, note: 'Resource maximum or spent counter needs a valid formula/source.' };
    return { state: 'base', value: `${Math.max(0, Math.min(max, max - spent))} / ${max}`, note: 'Remaining / base maximum; effects excluded.' };
}

const PERIODS: Record<string, string> = { sr: 'Short rest', lr: 'Long rest', day: 'Day', dawn: 'Dawn', dusk: 'Dusk', recharge: 'Recharge roll', turn: 'Turn', round: 'Round' };
export function recoverySummary(source: unknown, bindings: Record<string, number>, periods: Record<string, string>): Summary {
    const recovery = record(source).recovery;
    if (recovery === undefined || Array.isArray(recovery) && !recovery.length) return { state: 'source', value: 'No recovery configured' };
    const pending: Summary = { state: 'pending', value: null, note: 'Recovery period or formula needs interpretation.' };
    if (!Array.isArray(recovery)) return pending;
    const rows: string[] = [];
    for (const source of recovery) {
        const row = record(source), period = text(row.period) ?? 'lr';
        const resolved = period.startsWith('@scale.') ? periods[period.slice(1)] : period;
        if (!resolved) return pending;
        if (resolved === 'recharge') { rows.push(`Recharge roll: ${text(row.formula) ?? '6'}`); continue; }
        const type = text(row.type) ?? 'recoverAll', label = PERIODS[resolved] ?? resolved;
        if (type === 'recoverAll') rows.push(`${label}: all uses`);
        else if (type === 'loseAll') rows.push(`${label}: lose all uses`);
        else if (type === 'formula') {
            const value = formula(row.formula, bindings);
            rows.push(`${label}: ${value ?? text(row.formula) ?? 'unresolved formula'} use(s)`);
        } else return pending;
    }
    return { state: 'source', value: rows.join('; '), note: 'Configured recovery schedule; no recovery is executed here.' };
}
