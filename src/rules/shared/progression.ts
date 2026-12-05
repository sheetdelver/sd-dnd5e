import {fallbackIdentifier} from './identifiers';
import {boundedRollFormula} from './dice-expression';
import type { RuleCell } from '../model';
import { number, pending, record, text } from './source';

export interface ScaleResult { modifiers?:string[]; identifier: string | null; type?: string; cell: RuleCell; numeric?: number; expression?: string; period?: string; fields?:Record<string,number|string> }
export function advancements(item: unknown): Record<string, unknown>[] {
    const raw = record(record(item).system).advancement;
    return (Array.isArray(raw) ? raw : Object.values(record(raw))).map(record);
}

/** Native ScaleValue's property inheritance, without effects or reapplied grants. */
export function resolveScales(item: unknown, level: number | null, primary: boolean | null): ScaleResult[] {
    return advancements(item).filter(entry => entry.type === 'ScaleValue').map((advancement, index) => {
        const config = record(advancement.configuration), identifier = text(config.identifier)??fallbackIdentifier(advancement.name??advancement.title);
        const id = `scale-${String(advancement._id ?? index)}`;
        const label = `${text(advancement.name) ?? text(advancement.title) ?? identifier ?? 'Class scale'} (base progression)`;
        const fail = (note: string): ScaleResult => ({ identifier, cell: pending(id, label, note) });
        const restriction = text(advancement.classRestriction);
        if (restriction && (!['primary', 'secondary'].includes(restriction) || primary === null))
            return fail('Resolve the original class before applying this restricted scale.');
        if ((restriction === 'primary' && primary === false) || (restriction === 'secondary' && primary === true))
            return { identifier, cell: { id, label, state: 'base', value: 'Not applicable to this class' } };
        if (level === null || !Number.isInteger(level) || level < 0) return fail('A valid advancement level is needed.');
        if (!['number', 'numeric', 'string', 'usage', 'dice', 'cr', 'distance'].includes(String(config.type))) return fail('This progression value type is not mapped yet.');
        const steps = Object.entries(record(config.scale));
        if (steps.some(([key]) => !/^\d+$/.test(key))) return fail('Progression contains an invalid level.');
        const merged: Record<string, unknown> = {};
        for (const [, raw] of steps.filter(([key]) => Number(key) <= level).sort(([a], [b]) => Number(a) - Number(b)))
            for (const [key, value] of Object.entries(record(raw))) if (value !== null && value !== undefined) merged[key] = value;
        let value: RuleCell['value'] = null, numeric: number | undefined;
        const fields:Record<string,number|string>={};
        if (config.type === 'string') {value = text(merged.value);if(typeof value==='string')fields.value=value;}
        else if (config.type === 'dice') {
            const faces = number(merged.faces), count = number(merged.number);
            const modifiers=merged.modifiers??[];
            if(!Array.isArray(modifiers)||modifiers.some(value=>typeof value!=='string'))return fail('Scale dice modifiers are malformed.');
            if (faces !== null && Number.isInteger(faces) && faces > 0 && (count === null || Number.isInteger(count) && count >= 0))
                value = `${count ?? ''}d${faces}${modifiers.join('')}`;
            if(typeof value==='string'&&!boundedRollFormula(value))return fail('Scale dice use an unsupported or unbounded expression.');
            if(typeof value==='string'){fields.faces=faces!;if(count!==null)fields.number=count;fields.die=`d${faces}${modifiers.join('')}`;fields.mods=modifiers.join('');fields.denom=`d${faces}`;}
        } else {
            value = number(merged.value);
            if (config.type === 'usage' && value !== null && (!Number.isInteger(value) || value < 0)) return fail('Usage progression needs a nonnegative integer.');
            if(config.type==='cr'&&value!==null&&Number(value)<0)return fail('Challenge rating needs a nonnegative value.');
            if (typeof value === 'number') {numeric = value;fields.value=value;}
        }
        const period = text(merged.period) ?? undefined;
        const expression=typeof value==='string'&&boundedRollFormula(value)?value:undefined;
        const detail=config.type==='distance'?`Distance (${text(record(config.distance).units)??'ft'})`:config.type==='cr'?'Challenge rating':undefined;
        return { identifier, type: String(config.type), ...(config.type==='dice'?{modifiers:[...merged.modifiers as string[]??[]]}:{}), numeric, expression, period, fields, cell: { id, label, state: value === null ? 'missing' : 'base', value, detail,
            note: value === null ? 'No value at this level.' : 'From owned advancement; effect adjustments are not included.' } };
    });
}
export const classScales = (item: unknown, level: number | null, primary: boolean | null): RuleCell[] =>
    resolveScales(item, level, primary).map(result => result.cell);

/** Rebuild native dice aliases together after number/faces effects. Unsafe dice
 * remain unavailable rather than exposing a stale formula as an adjusted roll. */
export function rebuildDiceScale(scale:ScaleResult,changes:{key:string;value:number|null;reason?:string}[]):void{
    let count=typeof scale.fields?.number==='number'?scale.fields.number:null;
    let faces=typeof scale.fields?.faces==='number'?scale.fields.faces:null;
    let reason=changes.find(change=>change.reason)?.reason;
    for(const change of changes){
        if(change.key.endsWith('.number'))count=change.value;
        else if(change.key.endsWith('.faces'))faces=change.value;
    }
    const mods=scale.modifiers?.join('')??(typeof scale.fields?.mods==='string'?scale.fields.mods:'');
    const expression=faces!==null&&faces>0&&Number.isInteger(faces)&&(count===null||Number.isInteger(count)&&count>=0)?`${count??''}d${faces}${mods}`:null;
    if(!expression||!boundedRollFormula(expression))reason??='Adjusted scale dice are unavailable or outside the bounded roll engine.';
    scale.expression=reason?undefined:expression!;
    scale.fields=reason?{}:{...(count===null?{}:{number:count}),faces:faces!,die:`d${faces}${mods}`,mods,denom:`d${faces}`};
    scale.cell={...scale.cell,value:scale.expression??null,state:reason?'pending':'calculated',note:reason??'Owned dice advancement with effect adjustments.'};
}
