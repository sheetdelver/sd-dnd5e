import type {RuleCell} from '../model';
import type {RulesContext} from '../shared/context';
import {itemName,number,record,text} from '../shared/source';
import {itemTraining} from '../shared/item-proficiency';
import {evaluateCasting} from '../shared/casting';
import {evaluateActivities} from './evaluate';
import {activityUnavailable,isActivityTemplate} from './availability';
import {planConsumption} from './consumption';

export interface WeaponSpellChoice {
    label:string;
    targets:{id:string;label:string;cells:RuleCell[];unavailable?:string}[];
    unavailable?:string;
}
const COPPER:Record<string,number>={cp:1,sp:10,ep:50,gp:100,pp:1000};
const list=(v:unknown):unknown[]=>Array.isArray(v)?v:[];
const empty=(v:unknown)=>v==null||Array.isArray(v)&&v.length===0;
const compact=(v:unknown)=>JSON.stringify(v)?.replace(/\s/g,'');

// Foundry materializes this schema even when no visibility rule is configured.
// Admit only those inert defaults, never a restriction or an unknown field.
function defaultVisibility(value:unknown):boolean {
    if(value===undefined)return true;
    if(value===null||typeof value!=='object'||Array.isArray(value))return false;
    const visibility=record(value);
    if(Object.keys(visibility).some(key=>!['level','requireAttunement','requireIdentification','requireMagic'].includes(key)))return false;
    if(['requireAttunement','requireIdentification','requireMagic'].some(key=>visibility[key]!==undefined&&visibility[key]!==false))return false;
    const level=visibility.level;
    if(level===undefined)return true;
    if(level===null||typeof level!=='object'||Array.isArray(level))return false;
    return Object.entries(level).every(([key,bound])=>['min','max'].includes(key)&&(bound==null||bound===''));
}
function unconditionalChange(value:unknown):boolean {
    if(value===undefined||value==='')return true;
    try { const condition=typeof value==='string'?JSON.parse(value):value;return !!condition&&typeof condition==='object'&&!Array.isArray(condition)&&Object.keys(condition).length===0; }
    catch {return false;}
}

/** Bundled actors can retain the compendium item's origin instead of an owned
 * activity UUID. Require both effect provenance links and unchanged mechanics;
 * a same-name effect or an origin item alone is not sufficient. */
function bundledSourceEffect(effect:Record<string,unknown>,spell:Record<string,unknown>,activity:Record<string,unknown>):boolean {
    const system=record(effect.system),origin=text(record(system.origin).item),provenance=text(record(effect._stats).compendiumSource);
    if(!origin?.startsWith('Compendium.')||!provenance?.startsWith(`${origin}.ActiveEffect.`)||effect.transfer!==true
        ||!empty(effect.statuses)||system.isConcealed||Object.keys(system).some(key=>!['origin','changes','rider','isConcealed'].includes(key))
        ||Object.keys(record(system.rider)).length)return false;
    const profiles=list(activity.effects).map(record),matches=list(spell.effects).map(record).filter(profile=>
        record(profile._stats).compendiumSource===provenance&&profiles.some(ref=>ref._id===profile._id));
    if(matches.length!==1)return false;
    const profile=matches[0],duration=record(effect.duration),expectedDuration=record(profile.duration);
    if(['value','units','expiry'].some(key=>duration[key]!==expectedDuration[key]))return false;
    const changes=(value:unknown)=>list(value).map(record).map(c=>[c.key,c.type,c.value,c.phase??'initial',c.priority??null]);
    return list(system.changes).map(record).every(c=>unconditionalChange(c.conditions)&&!text(c.replacement))
        &&compact(changes(system.changes))===compact(changes(record(profile.system).changes));
}

/** Versioned semantic admission: the 2024 source identifier, not its display
 * name. The native activity graph must still match the supported definition.
 * This intentionally does not generalize instantaneous buffs from their type. */
function profileGraph(item:Record<string,unknown>,activity:Record<string,unknown>):string|undefined {
    const data=record(item.system),refs=list(activity.effects).map(record),all=record(data.activities);
    if(data.level!==0||record(data.duration).units!=='inst'||list(data.properties).includes('concentration')
        ||activity.type!=='enchant'||record(activity.restrictions).type!=='weapon'||record(activity.restrictions).allowMagical!==true
        ||!empty(record(activity.restrictions).categories)||!empty(record(activity.restrictions).properties)
        ||record(activity.enchant).self===true||refs.length!==2)return 'This spell’s weapon-use definition differs from the supported 2024 profile.';
    const kinds=new Set<string>();
    for(const ref of refs){
        const effects=list(item.effects).map(record).filter(e=>e._id===ref._id),riders=record(ref.riders);
        const ids=list(riders.activity),rider=record(all[String(ids[0])]),attack=record(rider.attack),kind=String(record(attack.type).value);
        if(effects.length!==1||ref.uuid||ids.length!==1||!empty(riders.effect)||!empty(riders.item)
            ||rider.type!=='attack'||attack.ability!=='spellcasting'||record(attack.type).classification!=='weapon'
            ||!['melee','ranged'].includes(kind)||kinds.has(kind)||!empty(rider.effects)||!empty(record(rider.damage).parts)
            ||record(rider.damage).includeBase!==true||text(attack.bonus)||attack.flat===true
            ||!empty(record(rider.consumption).targets)||record(record(rider.consumption).scaling).allowed===true
            ||!defaultVisibility(rider.visibility)||Object.keys(record(rider.flags)).length
            ||text(record(record(rider.damage).critical).bonus)||number(record(attack.critical).threshold)!==null
            ||number(record(ref.level).min)!==null||number(record(ref.level).max)!==null)
            return 'This spell has additional or unresolved attack riders.';
        kinds.add(kind);
        const effect=effects[0],system=record(effect.system),changes=list(system.changes).map(record);
        const expected:Record<string,unknown>={
            'system.damage.base.types':['add','radiant'],
            name:['override','{} (True Strike)'],
            ...(kind==='melee'?{'system.damage.parts':['add',[['(floor((@details.level + 1) / 6))d6','radiant']]],'activities[attack].attack.ability':['override','spellcasting']}
                :{'system.damage.base.bonus':['add','(floor((@details.level + 1) / 6))d6[radiant]']}),
        };
        if(effect.type!=='enchantment'||effect.transfer!==false||system.isConcealed||!empty(effect.statuses)
            ||Object.keys(system).some(key=>!['changes','rider','isConcealed','origin'].includes(key))||Object.keys(record(system.origin)).length
            ||record(effect.duration).value!==1||record(effect.duration).units!=='turns'||record(effect.duration).expiry!=='turnStart'
            ||Object.keys(record(system.rider)).length||changes.length!==Object.keys(expected).length
            ||new Set(changes.map(c=>c.key)).size!==changes.length
            ||changes.some(c=>!Object.hasOwn(expected,String(c.key))||compact([c.type,c.value])!==compact(expected[String(c.key)])||c.phase&&c.phase!=='initial'||!unconditionalChange(c.conditions)||text(c.replacement)))
            return 'This spell’s enchantment changes need a separate weapon-use mapping.';
    }
}

/** A single cast's calculation, never a persisted enchantment or timer bypass.
 * Reuses the character preparation/roll pipeline, retaining unrelated effects.
 * Resource-bearing weapon attacks are not silently converted into free attacks. */
export function addWeaponSpellChoices(source:RulesContext,current:RulesContext,activities:ReturnType<typeof evaluateActivities>,prepare:(actor:Record<string,unknown>)=>RulesContext):void {
    const casting=evaluateCasting(current);
    for(const item of current.owned){
        const data=record(item.system);
        if(item.type!=='spell'||data.identifier!=='true-strike'||record(data.source).rules!=='2024'||data.identified===false)continue;
        for(const section of activities.byItem.get(item)??[]){
            const activityId=section.activityId??'',activity=record(record(data.activities)[activityId]);
            if(activity.type!=='enchant')continue;
            const choice:WeaponSpellChoice={label:itemName(item),targets:[]};section.weaponSpell=choice;
            const ability=casting.activityAbilities.get(item),level=current.level;
            const cost=planConsumption(current,source,String(item._id),activityId,'',[]);
            choice.unavailable=activityUnavailable(current,item,activityId)??profileGraph(item,activity)
                ??(current.conditions?.statuses.has('antimagic')?'This spell is unavailable while magic is suppressed.':undefined)
                ??(current.itemIssues?.[String(item._id)]?.length?'This spell has unresolved effects.':undefined)
                ??(!ability||level===null||!Number.isInteger(level)||level<1||level>20?'The spellcasting ability or character level is unavailable.':undefined)
                ??(cost.issues.length||cost.changes.length||cost.rolls.length||cost.deletions?.length?'This casting method has costs that are not yet connected to weapon use.':undefined);
            if(choice.unavailable)continue;
            section.title=`${itemName(item)} · Weapon attack`;
            if(section.activityPresentation)section.activityPresentation={...section.activityPresentation,type:'attack'};
            section.filterTags=[...new Set(['attack',...(section.filterTags??[])])];
            const weapons=current.owned.filter(w=>w.type==='weapon'&&record(w.system).identified!==false);
            if(weapons.length>32){choice.unavailable='There are too many weapons for this spell picker.';continue;}
            for(const weapon of weapons){
                const id=String(weapon._id),wd=record(weapon.system),price=record(wd.price),value=number(price.value),currency=COPPER[String(price.denomination)];
                const training=itemTraining(current,weapon);
                const problem=training===null||training<1?'This spell requires proficiency with the weapon.'
                    :value===null||!currency?'The weapon’s value must be recorded to verify its material requirement.'
                    :value*currency<1?'This spell requires a weapon worth at least 1 CP.'
                    :number(wd.quantity)!==null&&number(wd.quantity)!<=0?'No weapon remains in this stack.'
                    :list(wd.properties).includes('amm')?'Ammunition spending is not yet connected to this spell’s attack.':undefined;
                if(problem){choice.targets.push({id,label:itemName(weapon),cells:[],unavailable:problem});continue;}
                const original=source.owned.find(w=>w._id===weapon._id)!;
                const attacks=Object.entries(record(record(original.system).activities)).filter(([key,a])=>record(a).type==='attack'&&!isActivityTemplate(original,key)&&!record(record(record(a).flags).dnd5e).dependentOn);
                for(const [key,raw] of attacks){
                    if(choice.unavailable)break;
                    if(record(record(raw).attack).flat===true||record(record(raw).damage).includeBase!==true||!['melee','ranged'].includes(String(record(record(record(raw).attack).type).value))||record(record(record(raw).attack).type).classification!=='weapon'){choice.targets.push({id:`${id}:${key}`,label:itemName(weapon),cells:[],unavailable:'This weapon needs a supported weapon attack with base damage and a calculated attack total.'});continue;}
                    const types=list(record(record(wd.damage).base).types).filter((v):v is string=>typeof v==='string'&&!!v);
                    for(const damageType of [...new Set([...types,'radiant'])]){
                        if(!types.length)continue;
                        if(choice.targets.length>=32){choice.unavailable='There are too many weapon variants for this spell picker.';break;}
                        const copy=structuredClone(source.actor),target=(copy.items as Record<string,unknown>[]).find(w=>w._id===id)!,system=record(target.system);
                        const origin=`Actor.${source.actor._id}.Item.${item._id}.Activity.${activityId}`;
                        // Only replace this exact casting source in the private projection.
                        // Unrelated timed/unknown enchantments retain their ordinary gates.
                        target.effects=list(target.effects).map(raw=>{const e=record(raw);return e.type==='enchantment'&&(record(record(e.system).origin).activity===origin||bundledSourceEffect(e,item,activity))?{...e,disabled:true}:e;});
                        const projected=record(record(system.activities)[key]);
                        projected.attack={...record(projected.attack),ability,abilities:[]};
                        const extra=[5,11,17].filter(n=>level!>=n).length;
                        const damage=record(projected.damage);
                        projected.damage={...damage,parts:[...list(damage.parts),...(extra?[{number:extra,denomination:6,types:['radiant'],bonus:'',scaling:{mode:''}}]:[])]};
                        const base=record(system.damage);
                        system.damage={...base,base:{...record(base.base),types:[damageType]},...(base.versatile?{versatile:{...record(base.versatile),types:[damageType]}}:{})};
                        const prepared=prepare(copy),pw=prepared.owned.find(w=>w._id===id)!;
                        const weaponCost=planConsumption(prepared,source,id,key,'',[]);
                        if(weaponCost.issues.length||weaponCost.changes.length||weaponCost.rolls.length||weaponCost.deletions?.length){choice.targets.push({id:`${id}:${key}:${damageType}`,label:`${itemName(weapon)} · ${damageType}`,cells:[],unavailable:'This weapon attack has unresolved calculations or additional resource requirements.'});continue;}
                        const row=evaluateActivities(prepared,evaluateCasting(prepared)).byItem.get(pw)?.find(s=>s.activityId===key);
                        const prefix=`weapon-spell:${item._id}:${activityId}:${id}:${key}:${damageType}:`;
                        const cells=(row?.cells??[]).filter(c=>c.roll||c.formulaRoll).map(c=>({...c,
                            ...(c.roll?{roll:{...c.roll,key:prefix+c.roll.key,label:`${itemName(item)} · ${itemName(weapon)} · Attack`}}:{}),
                            ...(c.formulaRoll?{formulaRoll:{...c.formulaRoll,key:prefix+c.formulaRoll.key,label:`${itemName(item)} · ${itemName(weapon)} · ${c.detail??'Damage'}`}}:{})}));
                        const damageCells=cells.filter(c=>c.formulaRoll);
                        for(const [index,cell] of damageCells.entries()){
                            const type=extra&&index===damageCells.length-1?'radiant':damageType;
                            cell.label=extra&&index===damageCells.length-1?'Extra radiant damage':'Weapon damage';
                            cell.formulaRoll!.label=`${itemName(item)} · ${itemName(weapon)} · ${cell.label} (${type})`;
                        }
                        // This action is not a two-weapon bonus attack. Keep supported
                        // handed/thrown setup, but do not advertise offhand suppression.
                        for(const cell of cells){
                            const descriptor=cell.roll??cell.formulaRoll;
                            for(const field of [...(descriptor?.choices?[descriptor.choices]:[]),...(descriptor?.contexts?.fields??[])])if(field.key==='attackMode'){
                                field.options=field.options.filter(o=>!o.value.includes('offhand'));
                                if(!field.options.some(o=>o.value===field.initialValue))field.initialValue=field.options[0]?.value??'';
                            }
                        }
                        const attack=cells.find(c=>c.roll)?.roll,pd=record(pw.system),pa=record(record(pd.activities)[key]);
                        const unavailable=prepared.itemIssues?.[id]?.length||!attack||attack.check.ability!==ability||!damageCells.length
                            ||row?.cells.some(c=>c.id.startsWith('damage-')&&!c.formulaRoll)
                            ||compact(record(record(pd.damage).base).types)!==compact([damageType])
                            ||extra&&compact(list(record(pa.damage).parts).at(-1))!==compact(list(record(projected.damage).parts).at(-1))
                            ?'This weapon’s spell attack has unresolved calculations.':undefined;
                        choice.targets.push({id:prefix,label:`${itemName(weapon)} · ${text(record(raw).name)??'Attack'} · ${damageType}`,cells:unavailable?[]:cells,...(unavailable?{unavailable}:{})});
                    }
                }
            }
            if(!choice.targets.length)choice.unavailable='No supported owned weapon attack is available.';
        }
    }
}
