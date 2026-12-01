import assert from 'node:assert/strict';
import { buildRulesContext } from '../rules/shared/context';
import { castingSections } from '../rules/shared/casting';
import { evaluateCharacter } from '../rules/evaluate';

const cls = (identifier: string, levels: number, progression: string, ability = 'int') => ({ _id: identifier, name: identifier, type: 'class', system: {
    identifier, levels, spellcasting: { progression, ability, preparation: { formula: '@item.levels + @abilities.int.mod' } },
} });
const actor = { system: { abilities: { int: { value: 18 }, cha: { value: 16 } },
    spells: { spell1: { value: 2 }, spell2: { value: 1 }, pact: { value: 8 } },
    rolls: { attack: { bonus: '1', msak: { bonus: '2' }, rsak: { bonus: '3' } } }, bonuses: { spell: { dc: '1' } },
}, items: [cls('wizard', 3, 'full'), cls('warlock', 5, 'pact', 'cha')] };
const before = JSON.stringify(actor);
const sections = (source: unknown, rulesVersion: 'modern' | 'legacy' = 'modern') => castingSections(buildRulesContext(source, { rulesVersion }));
const slot = (rows: ReturnType<typeof sections>, id: string) => rows[0].cells.find(c => c.id === id)!;
const value = (row: ReturnType<typeof sections>[number], id: string) => row.cells.find(c => c.id === id)?.value;
const mapped = sections(actor);
assert.equal(slot(mapped, 'spell1').value, '2 / 4');
assert.equal(slot(mapped, 'spell2').value, '1 / 2');
assert.equal(slot(mapped, 'pact').value, '2 / 2', 'Pact pool stays separate and clamps current slots');
assert.equal(slot(mapped, 'pact').label, 'Pact slots · level 3');
assert.equal(value(mapped[1], 'saveDC'), 16, 'INT4 + total-level proficiency3 + base8 + DCbonus1');
assert.equal(value(mapped[1], 'meleeAttack'), 10);
assert.equal(value(mapped[1], 'rangedAttack'), 11);
assert.equal(value(mapped[1], 'preparation'), 7);
assert.equal(value(mapped[2], 'saveDC'), 15);
const mixed = { ...actor, items: [cls('wizard', 1, 'full'), cls('paladin', 3, 'half', 'cha')] };
assert.equal(slot(sections(mixed), 'spell2').value, '1 / 2', 'Modern half progression rounds up per class');
assert.equal(slot(sections(mixed, 'legacy'), 'spell2').value, '1 / 0', 'Legacy half progression rounds down in multiclass; native multi-level stored current is not clamped');
assert.equal(slot(sections({ ...actor, items: [cls('paladin', 3, 'half')] }, 'legacy'), 'spell1').value, '2 / 3', 'Legacy single-class exception rounds up once contribution is nonzero');
assert.equal(slot(sections({ ...actor, items: [cls('paladin', 1, 'half')] }, 'legacy'), 'spell1').value, '2 / 0');
assert.equal(slot(sections({ ...actor, items: [cls('artificer', 1, 'artificer')] }, 'legacy'), 'spell1').value, '2 / 2');
const subclass = { ...actor, items: [cls('fighter', 5, 'none'), { type: 'subclass', name: 'Arcane training', system: {
    classIdentifier: 'fighter', spellcasting: { progression: 'third', ability: 'int', preparation: { formula: '@classes.fighter.levels' } },
} }] };
assert.equal(slot(sections(subclass), 'spell1').value, '2 / 3', 'Casting subclass overrides noncaster parent; third5 rounds up when alone');
assert.equal(value(sections(subclass)[1], 'preparation'), 5);
assert.equal(value(sections(subclass)[1], 'castingSource'), 'Arcane training');
const overridden = { ...mixed, system: { ...actor.system, spells: { spell2: { override: 6, value: 4 } } } };
assert.equal(slot(castingSections(buildRulesContext(overridden)), 'spell2').value, '4 / 6', 'Explicit pool override survives unknown edition');
assert.equal(slot(castingSections(buildRulesContext(mixed)), 'spell1').state, 'pending');
const unknown = { ...actor, items: [cls('newCaster', 4, 'custom')] };
assert.equal(slot(sections(unknown), 'spell1').state, 'pending');
assert.equal(slot(sections({ ...actor, items: [cls('wizard', 20, 'full')] }), 'spell9').value, '0 / 1');
const unresolved = structuredClone(actor); unresolved.items[0].system.spellcasting.preparation.formula = '@unknown';
assert.equal(sections(unresolved)[1].cells.find(c => c.id === 'preparation')?.state, 'pending');
assert.equal(slot(sections(unresolved), 'spell1').value, '2 / 4', 'Unresolved preparation formula does not block slots');
assert.equal(evaluateCharacter(actor, { rulesVersion: 'modern' }).groups[0].sections.filter(s => s.ruleId === 'character/casting-class').length, 2);
assert.equal(JSON.stringify(actor), before);
console.log('D&D casting tables: independent pools, multiclass editions, subclass replacement, limits and immutable inputs PASS');

// Class preparation can stringify a mapped StringScale just like native
// SpellcastingField.prepareData. Narrative/dice/unknown values stay unresolved.
{
 const scaled:any=structuredClone(actor);
 scaled.items[0].system.spellcasting.preparation.formula='@scale.wizard.prepared + @abilities.int.mod';
 scaled.items[0].system.advancement=[{type:'ScaleValue',configuration:{identifier:'prepared',type:'string',scale:{1:{value:'2 + 1'}}}}];
 assert.equal(value(sections(scaled)[1],'preparation'),7);
 scaled.items[0].system.advancement[0].configuration.scale[1].value='a number chosen by the GM';
 assert.equal(value(sections(scaled)[1],'preparation'),null);
 scaled.items[0].system.advancement[0].configuration.scale[1].value='1d6';
 assert.equal(value(sections(scaled)[1],'preparation'),null,'Random preparation limits are not invented');
 scaled.items[0].system.spellcasting.preparation.formula='@item.missing';
 assert.equal(value(sections(scaled)[1],'preparation'),null);
 assert.ok(!sections(actor).some(section=>section.id==='casting-effective'),'Remove obsolete unconditional mapping stub; real unresolved fields remain visible');
}
console.log('Preparation formulas: mapped scale expressions and explicit unresolved inputs PASS');

// Native simplifyBonus omits dice from static previews; the executable attack
// keeps them. Bless must not turn the whole spellcasting summary unavailable.
{
 const blessed:any=structuredClone(actor);
 blessed.system.rolls.attack.bonus='1d4';
 blessed.system.rolls.attack.msak.bonus='2 + @scale.wizard.extra';
 blessed.items[0].system.advancement=[{type:'ScaleValue',configuration:{identifier:'extra',type:'string',scale:{1:{value:'1 + 1'}}}}];
 blessed.items.push({_id:'ray',name:'Ray',type:'spell',system:{level:0,sourceItem:'class:wizard',activities:{attack:{type:'attack',attack:{type:{value:'ranged',classification:'spell'}}}}}});
 const rows=sections(blessed);
 assert.equal(value(rows[1],'meleeAttack'),11,'INT4 + proficiency3 + deterministic type bonus4; dice omitted from static total');
 assert.equal(value(rows[1],'rangedAttack'),10);
 const projected=evaluateCharacter(blessed,{rulesVersion:'modern',proficiencyMode:'bonus'});
 const roll=projected.groups.flatMap(g=>g.sections).flatMap(s=>s.cells).find(c=>c.roll?.key==='attack:ray:attack')!.roll!;
 assert.match(roll.check.formula!,/1d4/,'Actual spell attack retains the random bonus');
 blessed.system.rolls.attack.bonus='@unmapped';
 assert.equal(value(sections(blessed)[1],'rangedAttack'),null,'Unknown bonuses must not silently become zero');
}
console.log('Casting previews: deterministic scale bonuses, random roll bonuses and explicit unknown inputs PASS');
