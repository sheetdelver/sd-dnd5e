import {record} from '../shared/source';

// Native6.1.2 ActivitiesTemplate consumers; Container/Loot/Class have no UsesField.
const itemTypes=new Set(['weapon','equipment','consumable','tool','feat','spell','facility']);
const activityTypes=new Set(['attack','cast','check','damage','enchant','forward','heal','order','save','summon','teleport','transform','utility']);
/** UsesField stores a NumberField spent counter and a deterministic max formula.
 * Activity paths must resolve an existing native-schema activity, never create one. */
export function itemResourceField(item:Record<string,unknown>,key:string):'number'|'formula'|undefined {
    if(!itemTypes.has(String(item.type)))return;
    const match=/^system\.(?:activities\.([A-Za-z0-9_-]+)\.)?uses\.(spent|max)$/.exec(key);
    if(!match)return;
    if(match[1]&&!activityTypes.has(String(record(record(record(item.system).activities)[match[1]]).type)))return;
    return match[2]==='spent'?'number':'formula';
}
