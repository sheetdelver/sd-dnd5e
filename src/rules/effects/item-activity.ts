import {record} from '../shared/source';

/** Native6.1.2 ActivitiesTemplate consumers and BaseActivityData descendants.
 * Resolve an existing schema, never manufacture an activity from an effect path. */
const itemTypes=new Set(['weapon','equipment','consumable','tool','feat','spell','facility']);
const activityTypes=new Set(['attack','cast','check','damage','enchant','forward','heal','order','save','summon','teleport','transform','utility']);
export const hasItemActivities=(item:Record<string,unknown>)=>itemTypes.has(String(item.type));
export function itemActivityPath(item:Record<string,unknown>,key:string):string|undefined {
    if(!hasItemActivities(item))return;
    const match=/^system\.activities\.([A-Za-z0-9_-]+)\.(.+)$/.exec(key);
    if(!match||['constructor','prototype','__proto__'].includes(match[1]))return;
    const activities=record(record(item.system).activities);
    if(!Object.hasOwn(activities,match[1])||!activityTypes.has(String(record(activities[match[1]]).type)))return;
    return match[2];
}

/** Shared activity controls. Timing, scene templates and custom schemas are not
 * implied by registering resource scaling and availability inputs. */
export function itemActivityControl(item:Record<string,unknown>,key:string):'number'|'formula'|'boolean'|undefined {
    const path=itemActivityPath(item,key);
    if(!path)return;
    if(/^visibility\.level\.(min|max)$/.test(path))return 'number';
    if(path==='consumption.scaling.max')return 'formula';
    if(['consumption.scaling.allowed','consumption.spellSlot','visibility.requireAttunement',
        'visibility.requireIdentification','visibility.requireMagic'].includes(path))return 'boolean';
}

export interface ItemSchemaField {kind:'formula'|'string'|'set'|'boolean'|'number';initial:string|number|null|boolean|string[];numeric?:{min:number;integer:boolean}}
/** Native attack/check/save schema inputs consumed by shared roll preparation.
 * Chat visibility, scene targets and response automation are separate contracts. */
const rollFields:Record<string,Record<string,ItemSchemaField>>={
    damage:{
        'damage.critical.allow':{kind:'boolean',initial:false},
        'damage.critical.bonus':{kind:'formula',initial:''}
    },
    utility:{'roll.formula':{kind:'formula',initial:''},'roll.name':{kind:'string',initial:''}},
    cast:{
        'spell.level':{kind:'number',initial:null,numeric:{min:-Infinity,integer:false}},
        'spell.ability':{kind:'string',initial:''},
        'spell.properties':{kind:'set',initial:['vocal','somatic','material']},
        'spell.challenge.attack':{kind:'formula',initial:''},'spell.challenge.save':{kind:'formula',initial:''},
        'spell.challenge.override':{kind:'boolean',initial:false}
    },
    attack:{
        'attack.ability':{kind:'string',initial:''},'attack.abilities':{kind:'set',initial:[]},
        'attack.bonus':{kind:'formula',initial:''},'attack.critical.threshold':{kind:'number',initial:null},
        'attack.flat':{kind:'boolean',initial:false},'attack.type.value':{kind:'string',initial:''},
        'attack.type.classification':{kind:'string',initial:''},'damage.includeBase':{kind:'boolean',initial:true},
        'damage.critical.bonus':{kind:'formula',initial:''}
    },
    check:{
        'check.ability':{kind:'string',initial:''},'check.associated':{kind:'set',initial:[]},
        'check.bonus':{kind:'formula',initial:''},'check.dc.calculation':{kind:'string',initial:''},
        'check.dc.formula':{kind:'formula',initial:''}
    },
    save:{
        'save.ability':{kind:'set',initial:[]},'save.bonus':{kind:'formula',initial:''},
        'save.dc.calculation':{kind:'string',initial:'initial'},'save.dc.formula':{kind:'formula',initial:''},
        'save.dc.bonus':{kind:'formula',initial:''}
    }
};
/** Native Activation/Duration/Range/Target leaves shared by spells and activities.
 * These change prepared context, not timers, templates or target selection. */
const contextFields:Record<string,ItemSchemaField>={
    'activation.type':{kind:'string',initial:'action'},
    'activation.value':{kind:'number',initial:null,numeric:{min:0,integer:true}},
    'activation.condition':{kind:'string',initial:''},
    'duration.value':{kind:'formula',initial:''},'duration.units':{kind:'string',initial:'inst'},
    'duration.special':{kind:'string',initial:''},
    'range.value':{kind:'formula',initial:''},'range.units':{kind:'string',initial:'self'},
    'range.special':{kind:'string',initial:''},
    'target.affects.count':{kind:'formula',initial:''},'target.affects.type':{kind:'string',initial:''},
    'target.affects.special':{kind:'string',initial:''},'target.affects.choice':{kind:'boolean',initial:false},
    'target.template.count':{kind:'formula',initial:''},'target.template.type':{kind:'string',initial:''},
    'target.template.size':{kind:'formula',initial:''},'target.template.width':{kind:'formula',initial:''},
    'target.template.height':{kind:'formula',initial:''},'target.template.contiguous':{kind:'boolean',initial:false},
    'target.template.stationary':{kind:'boolean',initial:false}
};
/** SpellData leaves use their native kinds, separate from physical item schemas. */
const spellFields:Record<string,ItemSchemaField>={
    level:{kind:'number',initial:1,numeric:{min:0,integer:true}},
    school:{kind:'string',initial:''},
    'materials.value':{kind:'string',initial:''},
    'materials.cost':{kind:'number',initial:0,numeric:{min:0,integer:false}},
    'materials.supply':{kind:'number',initial:0,numeric:{min:0,integer:false}},
    'materials.consumed':{kind:'boolean',initial:false}
};
export function itemSchemaField(item:Record<string,unknown>,key:string):ItemSchemaField|undefined {
    const path=itemActivityPath(item,key);
    if(!path)return item.type==='spell'&&key.startsWith('system.')?(contextFields[key.slice(7)]??spellFields[key.slice(7)]):undefined;
    if(contextFields[path])return contextFields[path];
    if(['activation.override','duration.override','duration.concentration','range.override','target.override','target.prompt'].includes(path))
        return {kind:'boolean',initial:path==='target.prompt'};
    const id=key.split('.')[2],activity=record(record(record(item.system).activities)[id]);
    return rollFields[String(activity.type)]?.[path];
}
