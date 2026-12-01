import {fixedSpellLevel} from '../shared/fixed-spell-level';
import {resolveForward} from './forward';
import type {RuleConsumption} from '../model';
import {spellCastingRefresh} from './spell-cache';
import {activityUnavailable} from './availability';
import {INVENTORY_TYPES} from '../shared/inventory';
import type {RulesContext} from '../shared/context';
import {number, record, text} from '../shared/source';
import {resourceScaling,activityScalingMaximum,formulaScaling} from './scaling';

export interface LinkedSpell {
    linked: boolean;
    item?: Record<string, unknown>;
    activity?: Record<string, unknown>;
    activityId?: string;
    level?: number;
    levels?: number[];
    reason?: string;
}

/** Native Item5e/SpellData roll data: an explicit scaling flag controls the
 * substituted item level, while linked and cantrip scaling retain their own
 * native precedence. The cache must resolve before any value is advertised. */
export function itemRollLevel(context:RulesContext,item:Record<string,unknown>,linked=linkedSpell(context,item)):{level:number|null;increase:number|null;reason?:string}{
    if(linked.reason)return {level:null,increase:null,reason:linked.reason};
    const fixed=fixedSpellLevel(item);
    if(fixed?.reason)return {level:null,increase:null,reason:fixed.reason};
    const base=number(record(item.system).level),raw=record(record(item.flags).dnd5e).scaling;
    const flag=raw==null?null:number(raw);
    if(raw!=null&&(flag===null||!Number.isSafeInteger(flag)||flag<0||flag>1000))return {level:null,increase:null,reason:'The item scaling flag is invalid.'};
    if(item.type==='spell'&&(base===null||!Number.isInteger(base)||base<0||base>9))return {level:null,increase:null,reason:'The spell level is invalid.'};
    const linkedIncrease=base!==null&&linked.level!==undefined&&linked.level>base?linked.level-base:null;
    const increase=formulaScaling(context,item,linkedIncrease??flag??0);
    return {level:fixed?.level??(base===null?null:base+(item.type==='spell'?(flag??(base>0?increase??0:0)):0)),increase};
}

/** Native ForwardActivity cause replaces the spell and Cast resource paths.
 * Same-item chains retain the outer cause. Leveled spells use the selected
 * forwarding method’s bounded levels. No second cached spell is created. */
export function linkedResourceCauses(context:RulesContext,spell:Record<string,unknown>,activity:Record<string,unknown>,linked=linkedSpell(context,spell)):NonNullable<RuleConsumption['causes']> {
    if(!linked.item||!linked.activityId||linked.reason||record(activity.consumption).spellSlot===false)return [];
    return Object.entries(record(record(linked.item.system).activities)).flatMap<NonNullable<RuleConsumption['causes']>[number]>(([id,raw])=>{
        const candidate=record(raw);
        if(candidate.type!=='forward'||resolveForward(linked.item!,candidate).targetId!==linked.activityId
            ||activityUnavailable(context,linked.item!,id))return [];
        const scaling=record(record(candidate.consumption).scaling),base=number(record(spell.system).level)!;
        if(scaling.allowed===true){
            if(base===0){
                const amount=resourceScaling(context,spell,activity,{item:linked.item!,activity:candidate,level:0});
                if(!amount?.values.length||amount.unavailable)return [];
                return [{value:id,label:text(candidate.name)??'Alternate casting',fixed:false,defaultCastLevel:'0',
                    scaling:{values:amount.values,initialValue:amount.initialValue,note:amount.note}}];
            }
            const maximum=activityScalingMaximum(context,linked.item!,scaling.max,undefined,candidate);
            if(maximum===null||maximum<1)return [];
            const levels=Array.from({length:Math.min(10-base,Math.floor(maximum))},(_,index)=>base+index);
            return [{value:id,label:text(candidate.name)??'Alternate casting',fixed:false,
                defaultCastLevel:String(base),castLevels:levels.map(level=>({value:String(level),label:`Level ${level}`}))}];
        }
        return [{value:id,label:text(candidate.name)??'Alternate casting',fixed:true,defaultCastLevel:String(base)}];
    });
}

/** Roll/application choices combine the canonical Cast and eligible Forward
 * methods. Resource review still validates one selected method's own limits. */
export function linkedRollLevels(context:RulesContext,spell:Record<string,unknown>,activity:Record<string,unknown>,linked=linkedSpell(context,spell),defaultLevel=itemRollLevel(context,spell,linked).level??0):number[]|undefined {
    const alternatives=linkedResourceCauses(context,spell,activity,linked).flatMap(cause=>cause.castLevels?.map(option=>Number(option.value))??(cause.defaultCastLevel?[Number(cause.defaultCastLevel)]:[]));
    return alternatives.length?[...new Set([...(linked.levels??[defaultLevel]),...alternatives])].sort((a,b)=>a-b):linked.levels;
}

/** Native6.1.2 SpellData.linkedActivity / CastActivity.cachedSpell.
 * Resolve an existing owned cache by identity, never by the spell's name or a
 * second source lookup. This does not create a cache or perform native use hooks.
 */
export function linkedSpell(context: RulesContext, spell: Record<string, unknown>): LinkedSpell {
    const flag = record(record(spell.flags).dnd5e).cachedFor;
    if (flag == null || flag === '') return {linked: false};
    const missing = (reason: string): LinkedSpell => ({linked: true, reason});
    const match = typeof flag === 'string' ? /^\.Item\.([A-Za-z0-9_-]+)\.Activity\.([A-Za-z0-9_-]+)$/.exec(flag) : null;
    if (spell.type !== 'spell' || !match) return missing('The linked spell needs an exact owned Cast activity reference.');
    const items = context.owned.filter(item => item._id === match[1]);
    if (items.length !== 1 || record(items[0].system).identified === false) return missing('The linked spell’s source item is missing, ambiguous or concealed.');
    const item = items[0], data = record(item.system), activity = record(record(data.activities)[match[2]]);
    if (item.type === 'spell' || activity.type !== 'cast') return missing('The linked source is not a Cast activity.');
    const unavailable = activityUnavailable(context, item, match[2]);
    if (unavailable) return missing(unavailable);
    const sourceUuid = text(record(activity.spell).uuid);
    const cachedUuid = text(record(spell._stats).compendiumSource) ?? text(record(record(spell.flags).dnd5e).sourceId);
    const caches = context.owned.filter(other => record(record(other.flags).dnd5e).cachedFor === flag && other.type === 'spell');
    if (!sourceUuid || sourceUuid !== cachedUuid || caches.length !== 1) return missing('The spell copy no longer uniquely matches its granting item. Open the item’s Actions to replace it or resolve duplicate copies in Foundry.');
    try {
        if (spellCastingRefresh(activity, spell).needed) return missing('Item casting settings changed. Refresh spell from the granting item’s Actions.');
    } catch (cause) { return missing((cause as Error).message); }
    if (context.itemIssues?.[String(item._id)]?.length) return missing('The linked source item has unresolved effects.');
    if (data.attunement === 'required' && data.attuned !== true || context.conditions?.statuses.has('antimagic')) return missing('The linked source’s magic is unavailable: check attunement and antimagic.');
    if (INVENTORY_TYPES.has(String(item.type)) && (!Array.isArray(data.properties) || !data.properties.includes('mgc'))) return missing('The linked source is not marked as a magical item.');
    const base = number(record(spell.system).level), requested = number(record(activity.spell).level);
    if (base === null || !Number.isInteger(base) || base < 0 || base > 9 || requested !== null && (!Number.isInteger(requested) || requested < 0 || requested > 9)) return missing('The linked spell’s casting level is invalid.');
    const level = Math.max(base, requested ?? base);
    const result: LinkedSpell = {linked: true, item, activity, activityId: match[2], level};
    const scaling = record(record(activity.consumption).scaling);
    // Native6.1.2 ActivityUsageDialog._prepareScalingContext: max is the
    // number of selectable levels starting at the configured casting level.
    // These choices use the granting item's resources, not actor slot pools.
    if (base > 0 && scaling.allowed === true) {
        const count = activityScalingMaximum(context, item, scaling.max, level,activity);
        if (count === null || count < 1) return missing('The granting item’s maximum casting level is unresolved. Check its Cast activity scaling limit.');
        result.levels = Array.from({length: Math.min(10 - level, Math.floor(count))}, (_, index) => level + index);
    }
    return result;
}
