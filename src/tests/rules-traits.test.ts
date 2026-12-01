import assert from 'node:assert/strict';
import { buildRulesContext } from '../rules/shared/context';
import { sensesSection, traitSections } from '../rules/shared/traits';
const actor = { system: { details:{race:'species'}, attributes: { senses: { ranges: { darkvision: null, blindsight: 0 }, special: 'Keen hearing' } }, traits: {
    armorProf: { value: ['lgt', 'med'], custom: 'Ceremonial armor' }, weaponProf: { value: ['sim'] },
    languages: { value: ['common', 'ignan'], custom: 'Local dialect', communication: { telepathy: { value: 30, units: 'ft' } } },
    dr: { value: ['fire', 'slashing'], bypasses: ['mgc'], custom: 'While sheltered' }, di: { value: ['poison'] }, ci: { value: ['charmed'] },
} }, items: [{ _id:'species', type: 'race', system: { senses: { ranges: { darkvision: 120, blindsight: 10 }, units: 'ft', special: 'Ancestral sense' } } }] };
const before = JSON.stringify(actor), context = buildRulesContext(actor), senses = sensesSection(context), traits = traitSections(context);
const cell = (section: typeof senses, id: string) => section.cells.find(c => c.id === id)!;
assert.equal(cell(senses, 'darkvision').value, '120 ft');
assert.equal(cell(senses, 'blindsight').value, '0 ft', 'Explicit zero suppresses species fallback');
assert.equal(cell(senses, 'special').value, 'Keen hearing; Ancestral sense');
assert.equal(cell(traits[0], 'armor').value, 'Light; Medium; Ceremonial armor');
assert.equal(cell(traits[0], 'languages').value, 'Common; Ignan; Local dialect');
assert.equal(cell(traits[0], 'communication-telepathy').value, '30 ft');
assert.equal(cell(traits[1], 'dr').value, 'Fire; Slashing (physical damage bypassed by Magical); While sheltered');
assert.equal(cell(traits[1], 'ci').value, 'Charmed');
const duplicate = buildRulesContext({ ...actor, items: [...actor.items, ...actor.items] });
assert.equal(cell(sensesSection(duplicate), 'darkvision').state, 'pending');
assert.equal(cell(sensesSection(duplicate), 'blindsight').value, 0, 'Explicit range remains known despite species ambiguity, with unknown units');
assert.equal(JSON.stringify(actor), before);
console.log('D&D traits/senses: recorded grants, labels, bypasses, species inheritance and explicit zero PASS');

// Native6.1.2 communication MappingField: nullable nonnegative NumberField,
// plain unit StringField. Both phases share formula snapshots and sheet output.
const {prepareCharacterContext}=await import('../rules/evaluate');
const {executionBindings}=await import('../rules/shared/phase-values');
const communications:any={type:'character',system:{abilities:{str:{value:10}},attributes:{hp:{value:10,max:10}},
    traits:{languages:{communication:{telepathy:{value:30,units:'ft'},empathy:{value:null}}}}},
    items:[{_id:'class',type:'class',system:{identifier:'fighter',levels:1}}],effects:[{system:{changes:[
        {key:'system.traits.languages.communication.telepathy.value',value:'2.5',type:'add',phase:'initial'},
        {key:'system.traits.languages.communication.empathy.value',value:'5.5',type:'add',phase:'initial'},
        {key:'system.attributes.hp.temp',value:'@traits.languages.communication.telepathy.value',type:'override',phase:'initial'},
        {key:'system.traits.languages.communication.telepathy.value',value:'2',type:'multiply',phase:'final'},
        {key:'system.traits.languages.communication.telepathy.units',value:'m',type:'override',phase:'final'},
    ]}}]};
const originalCommunications=structuredClone(communications);
const communicationOptions={distanceUnit:'m' as const};
const mapped=prepareCharacterContext(communications,communicationOptions);
assert.deepEqual(mapped.actorIssues,[]);
const communicationCells=traitSections(mapped.context)[0].cells;
assert.equal(communicationCells.find(c=>c.id==='communication-telepathy')?.value,'65 m');
assert.equal(communicationCells.find(c=>c.id==='communication-empathy')?.value,'5.5 m');
assert.equal(executionBindings(mapped.context)['traits.languages.communication.telepathy.value'],65);
assert.equal((mapped.context.actor.system as any).attributes.hp.temp,30,'Initial formula reads phase entry range');
assert.deepEqual(communications,originalCommunications);
const newCommunication=structuredClone(communications);newCommunication.effects=[{system:{changes:[
    {key:'system.traits.languages.communication.mindspeech.value',value:'12.5',type:'override',phase:'final'},
]}}];
assert.equal(traitSections(prepareCharacterContext(newCommunication,communicationOptions).context)[0].cells.find(c=>c.id==='communication-mindspeech')?.value,'12.5 m');
const invalidCommunication=structuredClone(communications);invalidCommunication.system.traits.languages.communication.telepathy={value:'unknown',units:'ft'};
assert.ok(prepareCharacterContext(invalidCommunication,communicationOptions).actorIssues.length);
assert.equal(traitSections(prepareCharacterContext(invalidCommunication,communicationOptions).context)[0].cells.find(c=>c.id==='communication-telepathy')?.value,null);
const malformedCommunication=structuredClone(communications);malformedCommunication.system.traits.languages.communication=[];
assert.ok(prepareCharacterContext(malformedCommunication,communicationOptions).actorIssues.length,'An effect cannot repair a malformed mapping parent');

const clearedCommunication=structuredClone(communications);clearedCommunication.effects=[{system:{changes:[
    {key:'system.traits.languages.communication.telepathy.value',value:null,type:'override',phase:'final'},
]}}];
const cleared=prepareCharacterContext(clearedCommunication,communicationOptions);
assert.deepEqual(cleared.actorIssues,[]);
assert.equal(executionBindings(cleared.context)['traits.languages.communication.telepathy.value'],undefined);
assert.equal(traitSections(cleared.context)[0].cells.find(c=>c.id==='communication-telepathy')?.value,null);
const unitCommunication=structuredClone(communications);unitCommunication.effects=[{system:{changes:[
    {key:'system.traits.languages.communication.empathy.units',value:'i',type:'add',phase:'initial'},
    {key:'system.traits.languages.communication.empathy.value',value:'2.5',type:'add',phase:'initial'},
    {key:'system.traits.languages.communication.telepathy.value',value:'50',type:'subtract',phase:'final'},
]}}];
const units=prepareCharacterContext(unitCommunication,communicationOptions);
assert.deepEqual(units.actorIssues,[]);
assert.equal(traitSections(units.context)[0].cells.find(c=>c.id==='communication-empathy')?.value,'2.5 mi');
assert.equal(traitSections(units.context)[0].cells.find(c=>c.id==='communication-telepathy')?.value,'0 ft');
console.log('Communication ranges: phases, units, nullability, snapshots and source safety PASS');
