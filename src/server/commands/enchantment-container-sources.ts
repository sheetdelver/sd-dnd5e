import type {ModuleServerRequest} from '@sheet-delver/sdk/server';
import {record,text} from '../../rules/shared/source';
import {ownedCharacter,characterFingerprint} from './document-changes';

/** A complete caller-owned inventory supplies container membership. A readable
 * compendium row alone cannot prove that all of its contents were hydrated. */
export async function enchantmentContainerSource(req:ModuleServerRequest,uuid:string){
    const identity=/^Actor\.([A-Za-z0-9_-]{1,128})\.Item\.([A-Za-z0-9_-]{1,128})$/.exec(uuid);
    if(!identity)throw Error('Container grants require a caller-owned character source; other sources need Foundry.');
    const actor=await ownedCharacter(req,identity[1]);
    if(!Array.isArray(actor.items))throw Error('The source inventory is incomplete.');
    const items=actor.items.map(record),entries:{uuid:string;source:Record<string,unknown>;parent?:string}[]=[],seen=new Set<string>();
    const visit=(id:string,parent:string|undefined,depth:number)=>{
        if(depth>5||entries.length>=32||seen.has(id))throw Error('Container contents exceed the supported size/depth or contain a cycle.');
        const matches=items.filter(item=>item._id===id);
        if(matches.length!==1||!text(matches[0].type)||record(matches[0].system).identified===false)throw Error('Container contents are missing, ambiguous or unidentified.');
        const source=matches[0];seen.add(id);entries.push({uuid:`Actor.${identity[1]}.Item.${id}`,source,parent});
        const children=items.filter(item=>record(item.system).container===id);
        if(children.length&&source.type!=='container')throw Error('Only containers may own contained items.');
        for(const child of children){const childId=text(child._id);if(!childId)throw Error('A contained item has no exact identity.');visit(childId,id,depth+1);}
    };
    visit(identity[2],undefined,0);
    if(entries[0].source.type!=='container')throw Error('The container source type changed.');
    return {entries,hash:characterFingerprint(entries)};
}
