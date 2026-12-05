import React from 'react';
import {createRoot} from 'react-dom/client';
import {flushSync} from 'react-dom';
import {createMockSdkContext,MockSDKProvider} from '@sheet-delver/sdk/testing';
import {SheetProvider} from '../../src/ui/components/shared/SheetContext';
import {useCharacterOperation} from '../../src/ui/components/shared/useCharacterOperation';
import CharacterOperationFeedback from '../../src/ui/components/shared/CharacterOperationFeedback';
import TemporaryHpModal from '../../src/ui/components/modals/TemporaryHpModal';
import CatalogInventoryModal from '../../src/ui/components/modals/CatalogInventoryModal';
import {healthRecoveryKey} from '../../src/ui/components/shared/TemporaryHpControl';
const root=createRoot(document.getElementById('root')!);
const fixture={
 mode:'normal',phase:'confirmed',calls:[] as any[],refreshes:[] as string[],completions:0,
 actor:{_id:'actorA',flags:{},derived:{lifecycle:{identity:{instanceId:'instance',worldId:'worldA'}}}},
 user:'ownerA',connected:true,owner:true,open:true,inventory:false,temporary:false,
 release:null as null|(()=>void),
 key:()=>healthRecoveryKey(fixture.actor,fixture.user)!.replace('dnd5e-temp-hp-v1','fixture-command'),
 render(){flushSync(()=>root.render(<MockSDKProvider context={{...sdk,isConnected:fixture.connected,currentUser:{...sdk.currentUser!,id:fixture.user}}}>
   <SheetProvider actor={fixture.actor} isOwner={fixture.owner}>
     {fixture.open?(fixture.temporary?<TemporaryHpModal onClose={()=>{fixture.open=false;fixture.render();}}/>:fixture.inventory?<CatalogInventoryModal items={[]} onClose={()=>{fixture.open=false;fixture.render();}}/>:<Probe/>):null}
   </SheetProvider></MockSDKProvider>));},
 reset(){fixture.open=false;fixture.render();localStorage.clear();fixture.calls=[];fixture.refreshes=[];fixture.completions=0;fixture.mode='normal';fixture.phase='confirmed';fixture.user='ownerA';fixture.connected=true;fixture.owner=true;fixture.actor={_id:'actorA',flags:{},derived:{lifecycle:{identity:{instanceId:'instance',worldId:'worldA'}}}};fixture.inventory=false;fixture.temporary=false;fixture.open=true;fixture.render();}
};
const sdk=createMockSdkContext({moduleId:'dnd5e',overrides:{fetchWithAuth:async(url,init)=>{
 if(String(url).includes('/content?'))return new Response(JSON.stringify({catalog:{rows:[{uuid:'Compendium.dmg.items.Item.sword',name:'Sword',type:'weapon',identified:true}],total:1},world:{rows:[],total:0}}));
 const body=JSON.parse(String(init?.body));fixture.calls.push(body);
 if(url==='/api/modules/dnd5e/health/temporary'){
  if(body.action==='review'){if('operationId' in body)throw Error('Review must not supply an ID');return new Response(JSON.stringify({operation:{actorId:body.actorId,operationId:'temporary-review',phase:'reviewed',before:5,after:8}}));}
  if(body.action==='execute'&&fixture.mode==='lost')throw Error('Lost reply');
  return new Response(JSON.stringify({operation:{actorId:body.actorId,operationId:'temporary-review',phase:fixture.phase}}));
 }
 if(body.action!=='status'&&fixture.mode==='hold')await new Promise<void>(resolve=>{fixture.release=resolve;});
 if(fixture.mode==='offline'||body.action!=='status'&&fixture.mode==='lost')throw Error('Network lost');
 if(fixture.mode==='missing')return new Response('not found',{status:404});
 if(fixture.mode==='html'&&body.action!=='status')return new Response('Internal server error',{status:500});
 return new Response(JSON.stringify({operation:{actorId:body.actorId,operationId:body.operationId,phase:fixture.phase,
  message:fixture.phase==='rejected-zero-write'?'Item unavailable.':'Applied.',actorIds:[body.actorId,'recipient']}}));
}}});
sdk.documents.invalidate=()=>{};
sdk.documents.refresh=async(_type,id)=>{fixture.refreshes.push(id);};
function Probe(){const command=useCharacterOperation('/command','fixture-command',()=>fixture.completions++);
 return <section><label>Quantity <input aria-label="Quantity" defaultValue="1" disabled={command.blocked}/></label>
 <button disabled={command.blocked||!command.connected} onClick={()=>void command.run('apply',{amount:1})}>Apply</button>
 <CharacterOperationFeedback command={command}/></section>;
}
Object.assign(window,{commandFixture:fixture});fixture.render();
