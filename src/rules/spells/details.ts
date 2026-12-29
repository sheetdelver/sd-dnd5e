import type {RuleCell} from '../model';
import {record,text} from '../shared/source';

/** Native6.1.2 SpellData properties/materials. These describe requirements;
 * inspecting a spell does not spend inventory, coins or material supply. */
const components:Record<string,string>={vocal:'Verbal',somatic:'Somatic',material:'Material'};
export const spellSchools:Record<string,string>={abj:'Abjuration',con:'Conjuration',div:'Divination',enc:'Enchantment',evo:'Evocation',ill:'Illusion',nec:'Necromancy',trs:'Transmutation'};
export function spellDetailCells(item:Record<string,unknown>):RuleCell[]{
    const data=record(item.system),properties=data.properties;
    if(!Array.isArray(properties)||!properties.every(v=>typeof v==='string'))return [{id:'components',label:'Components',value:null,state:'pending',note:'Spell component properties are unavailable.'}];
    const selected=new Set(properties);
    const cells:RuleCell[]=[
        {id:'components',label:'Components',value:Object.entries(components).filter(([key])=>selected.has(key)).map(([,label])=>label).join(', ')||'None',state:'source'},
        {id:'ritual',label:'Ritual',value:selected.has('ritual'),state:'source'},
        {id:'concentrationRequired',label:'Concentration required',value:selected.has('concentration'),state:'source'}
    ];
    if(!selected.has('material'))return cells;
    const materials=record(data.materials),description=text(materials.value);
    cells.push({id:'materials',label:'Materials',value:description,state:description===null?'missing':'source'});
    for(const [key,id,label] of [['cost','materialCost','Material cost (GP)'],['supply','materialSupply','Material supply']]){
        const value=materials[key],valid=typeof value==='number'&&Number.isFinite(value)&&value>=0;
        cells.push({id,label,value:valid?value:null,state:valid?'source':'pending',note:valid?undefined:'A non-negative material value is needed.'});
    }
    const consumed=materials.consumed;
    cells.push({id:'materialConsumed',label:'Materials consumed',value:typeof consumed==='boolean'?consumed:null,state:typeof consumed==='boolean'?'source':'pending'});
    return cells;
}
