import {classHitDiceScalars} from './hit-dice-values';
import type {RulesContext} from './context';
import {number,pathValue,record,text} from './source';
import {boundConstant} from '../activities/formulas';
import {rollBonus} from './bonus';
import {CASTING_PROGRESSIONS} from '../classes/casting-progression';

export const CLASS_CASTING_NUMBERS=['preparation.max','preparation.value','levels','attack','save'] as const;
export type ClassCasting=Record<typeof CLASS_CASTING_NUMBERS[number],number|null>;

/** Native SpellcastingField.prepareData, called by Item.prepareFinalAttributes
 * before final Actor effects. Read completed Actor fields, never persisted item
 * caches or a different item's aliases. Cross-item preparation cycles are not
 * inferred from item-list order. */
export function prepareClassCasting(context:RulesContext):Map<Record<string,unknown>,ClassCasting>{
    const result=new Map<Record<string,unknown>,ClassCasting>();
    for(const item of context.owned){
        if(!['class','subclass'].includes(String(item.type))||record(item.system).identified===false)continue;
        const data=record(item.system),casting=record(data.spellcasting),ability=text(casting.ability);
        const owner=item.type==='class'?item:context.classOwners.get(item);
        const rawLevel=owner&&number(record(owner.system).levels);
        const levels=typeof rawLevel==='number'&&Number.isInteger(rawLevel)&&rawLevel>=0?rawLevel:null;
        const early=context.preparedFormulaInputs??context;
        const bindings={...early.bindings},expressions={...early.expressions};
        for(const values of [bindings,expressions])for(const key of Object.keys(values))if(key==='item'||key.startsWith('item.'))delete values[key];
        if(item.type==='class'&&levels!==null)bindings['item.levels']=levels;
        const inputs={bindings,expressions};
        const maximum=boundConstant(record(casting.preparation).formula??'',bindings,inputs.expressions);
        const modifier=ability?bindings[`abilities.${ability}.mod`]??null:0;
        const attackBonus=ability?bindings[`abilities.${ability}.attack.bonus`]??null:0;
        const msak=rollBonus(pathValue(context.actor,'system.rolls.attack.msak.bonus'),inputs).flat;
        const rsak=rollBonus(pathValue(context.actor,'system.rolls.attack.rsak.bonus'),inputs).flat;
        const prof=context.proficiency;
        result.set(item,{
            'preparation.max':maximum,'preparation.value':0,levels,
            attack:prof===null||modifier===null||attackBonus===null||msak===null||rsak===null?null:
                prof+modifier+attackBonus+(msak===rsak?msak:0)+(context.conditions?.rollReduction??0),
            save:ability?bindings[`abilities.${ability}.dc`]??null:prof===null?null:8+prof,
        });
    }
    return result;
}

/** Completed item leaves for scoped formulas, predicates and substitutions. */
export function classCastingScalars(context:RulesContext,item:Record<string,unknown>):Record<string,number|string>{
    const snapshot=context.preparedClassCasting?.get(item),values:Record<string,number|string>={};
    if(!snapshot)return values;
    for(const key of CLASS_CASTING_NUMBERS)if(snapshot[key]!==null)values[`spellcasting.${key}`]=snapshot[key];
    const progression=text(record(record(item.system).spellcasting).progression);
    if(progression&&Object.hasOwn(CASTING_PROGRESSIONS,progression))values['spellcasting.type']=CASTING_PROGRESSIONS[progression].pool;
    return values;
}

/** Native CreatureTemplate.getRollData class/subclass paths. Identity must be
 * unique; concealed or duplicate sources cannot provide a numeric shortcut. */
export function classPreparedAliases(context:RulesContext):Record<string,number|string>{
    const values:Record<string,number|string>=Object.create(null);
    const visible=context.owned.filter(item=>record(item.system).identified!==false);
    for(const item of visible.filter(item=>item.type==='class')){
        const identifier=text(record(item.system).identifier);
        if(!identifier||!/^[\w-]+$/.test(identifier)||['__proto__','prototype','constructor'].includes(identifier)
            ||context.owned.filter(other=>record(other.system).identifier===identifier).length!==1)continue;
        const add=(source:Record<string,unknown>,prefix:string)=>{
            for(const [key,value]of Object.entries({...classCastingScalars(context,source),...classHitDiceScalars(context,source)}))values[prefix+key]=value;
        };
        add(item,`classes.${identifier}.`);
        const subclasses=context.owned.filter(child=>child.type==='subclass'&&record(child.system).classIdentifier===identifier);
        if(subclasses.length===1&&record(subclasses[0].system).identified!==false)add(subclasses[0],`classes.${identifier}.subclass.`);
    }
    return values;
}
