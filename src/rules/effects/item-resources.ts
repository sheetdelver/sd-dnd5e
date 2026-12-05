import {hasItemActivities,itemActivityPath} from './item-activity';
/** UsesField stores a NumberField spent counter and a deterministic max formula.
 * Activity paths must resolve an existing native-schema activity, never create one. */
export function itemResourceField(item:Record<string,unknown>,key:string):'number'|'formula'|undefined {
    if(!hasItemActivities(item))return;
    const path=key.startsWith('system.activities.')?itemActivityPath(item,key):key.slice(7);
    const match=key.startsWith('system.')&&path?/^uses\.(spent|max)$/.exec(path):null;
    if(!match)return;
    return match[1]==='spent'?'number':'formula';
}
