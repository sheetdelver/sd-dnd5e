import assert from 'node:assert/strict';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import InitiativeModal from '../ui/components/modals/InitiativeModal';
import manifest from '../../module/ui';

assert.equal(manifest.info.compatibility?.coreVersion, '>=0.24.0');
assert.equal(manifest.info.compatibility?.apiContracts?.['ui-extension-api'], '>=3.7.0 <4.0.0');
assert.equal(manifest.dashboardActions, undefined, 'D&D 5e has no dashboard tools to migrate');
assert.equal(typeof manifest.rollModal, 'function', 'HUD uses the module-owned native roll frame');
const initiative = { isOpen: true, type: 'initiative' as const, title: 'Roll Initiative',
    combatantName: 'Hero', formula: '2d20kh1+2', source: 'module' as const, audience: 'public' as const,
    rollAvailable: true, manualAvailable: true, advantageAvailable: true, onClose() {}, onConfirm() {} };
const html = renderToStaticMarkup(createElement(InitiativeModal, initiative));
assert.match(html, /dnd5e-modal/);
assert.match(html, /2d20kh1\+2/);
assert.match(html, /aria-label="Roll initiative"/);
assert.match(html, /Public Roll/);
assert.match(html, /Input Manually/);
assert.doesNotMatch(html, /<select|Situational Bonus/);
const manual = renderToStaticMarkup(createElement(InitiativeModal, { ...initiative, rollAvailable: false }));
assert.match(manual, /Final initiative total/);
assert.match(manual, /step="any"/);
assert.doesNotMatch(manual, / min=| max=/);
console.log('Public UI manifest and shared initiative modal PASS');


import {evaluateCharacter} from '../rules/evaluate';
import {sheetActionSections,preferredProfileId,listActionCells} from '../rules/shared/presentation';
const activityActor={_id:'presentation',type:'character',system:{abilities:{int:{value:16}}},items:[
    {_id:'spell',type:'spell',name:'Unfamiliar spell',flags:{dnd5e:{riders:{activity:['template']}}},system:{level:0,activities:{
        template:{type:'attack',name:'Attached strike'},attack:{type:'attack',name:'Ordinary attack'},
        utility:{type:'utility',name:'Utility'},save:{type:'save',name:'Target save'},summon:{type:'summon',name:'Creature'}}}},
    {_id:'feat',type:'feat',name:'Unfamiliar feature',system:{activities:{use:{type:'utility',name:'Use feature'}}}},
    {_id:'weapon',type:'weapon',name:'Receiving weapon',system:{activities:{copy:{type:'attack',name:'Granted attack'}}}},
]};
const activityModel=evaluateCharacter(activityActor),allActivities=activityModel.groups.find(group=>group.id==='activities')!.sections;
const playActions=sheetActionSections(allActivities);
assert.deepEqual(playActions.map(row=>row.activityId),['attack','use','copy']);
const spellSection=activityModel.groups.find(group=>group.id==='spells')!.sections.find(section=>section.itemId==='spell')!;
assert.equal(spellSection.related!.length,5,'Every original spell activity remains inspectable');
assert.equal(listActionCells(spellSection).some(entry=>entry.action.activityPresentation?.role==='template'),false);
assert.equal(preferredProfileId([{id:'blocked',unavailable:'Timed'},{id:'ready'}]),'ready');
assert.equal(preferredProfileId([{id:'blocked',unavailable:'Timed'}]),'blocked','Reason remains visible when no profile can run');
assert.equal(preferredProfileId([]),'');
console.log('Shared action presentation: templates, spell shortcuts, granted attacks and unavailable profiles PASS');
