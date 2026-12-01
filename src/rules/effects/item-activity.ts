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
