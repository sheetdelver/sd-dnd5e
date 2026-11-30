import assert from 'node:assert/strict';
import {evaluateCharacter} from '../rules/evaluate';
import {findRoll, rollFormula} from '../rules/shared/rolls';

// Native6.1.2 _buildSkillToolConfig/#rollD20Test and BasicRoll.constructParts:
// adding a proficient term replaces @prof in roll data, but not @attributes.prof.
const source: any = {type:'character',system:{abilities:{wis:{value:14,proficient:1}},skills:{prc:{ability:'wis',value:2}},
    tools:{thief:{ability:'wis',value:1}},rolls:{ability:{check:{bonus:'@prof'},save:{bonus:'@prof'}}}},
    items:[{_id:'c',type:'class',system:{identifier:'rogue',levels:5}}]};
const options={rulesVersion:'modern' as const,proficiencyMode:'bonus' as const};
const roll=(actor:unknown,key:string)=>rollFormula(findRoll(evaluateCharacter(actor,options),key)!);
const before=structuredClone(source);
assert.equal(roll(source,'skill:prc'),'1d20+14','WIS2 + expertise6 + @prof6');
assert.equal(roll(source,'tool:thief'),'1d20+8','WIS2 + training3 + @prof3');
assert.equal(roll(source,'ability:wis'),'1d20+5','Untrained check retains base proficiency in @prof');
const half=structuredClone(source);half.system.skills.prc.value=.5;
assert.equal(roll(half,'skill:prc'),'1d20+4','WIS2 + half proficiency1 + @prof1');
const explicit=structuredClone(source);explicit.system.rolls.ability.check.bonus='@attributes.prof';
assert.equal(roll(explicit,'skill:prc'),'1d20+11','Explicit actor proficiency remains base3');
const late=structuredClone(source);late.effects=[{system:{changes:[{key:'system.attributes.prof',type:'add',value:1,phase:'final'}]}}];
assert.equal(roll(late,'skill:prc'),'1d20+18','Fresh skill training uses current base4');
assert.equal(roll(late,'save:wis'),'1d20+8','Saving throw keeps prepared proficiency3 in both the term and @prof');
late.system.rolls.ability.save.bonus='@attributes.prof';
assert.equal(roll(late,'save:wis'),'1d20+9','Explicit actor reference sees final4 alongside cached save proficiency3');
const mod=structuredClone(source);mod.system.rolls.ability.check.bonus='@mod';
assert.equal(roll(mod,'skill:prc'),'1d20+10','Selected modifier is available to bonus expressions');
const rules=structuredClone(source);rules.system.rolls.ability.check.bonus='';
rules.effects=[{system:{changes:[{key:'check',type:'dnd5e.bonus',value:'@prof',phase:'initial'}]}}];
assert.equal(roll(rules,'skill:prc'),'1d20+14','Applied-rule bonus expression uses the same proficiency term');
const dice=evaluateCharacter(source,{...options,proficiencyMode:'dice'});
const diceFormula=rollFormula(findRoll(dice,'skill:prc')!)!;
assert.equal(diceFormula.replace(/[()]/g,''),'1d20+2+2d6+2d6','Expertise term is also retained as dice in the extra bonus');
assert.equal(evaluateCharacter(source,options).groups[0].sections.find(s=>s.ruleId==='character/skills')!.cells.find(c=>c.id==='prc')!.value,11,'Prepared display retains the base proficiency reference');
assert.deepEqual(source,before);

// Native Proficiency.hasProficiency requires a positive base. The prepared
// flat value can be negative, but the fresh roll omits that proficiency term.
for(const phase of ['initial','final']) {
    const zero=structuredClone(source);zero.effects=[{system:{changes:[{key:'system.attributes.prof',type:'override',value:-1,phase}]}}];
    assert.equal(roll(zero,'skill:prc'),'1d20+1','WIS2, no negative trained term, actor @prof -1');
    zero.effects[0].system.changes[0].value=0;
    assert.equal(roll(zero,'skill:prc'),'1d20+2');
    zero.effects[0].system.changes[0].value=1.5;
    assert.equal(roll(zero,'ability:wis'),'1d20+3','Actor Proficiency.toString floors its flat term');
    zero.system.rolls.ability.check.bonus='';zero.effects[0].system.changes[0].value=-1;
    assert.equal(rollFormula(findRoll(evaluateCharacter(zero,{...options,proficiencyMode:'dice'}),'skill:prc')!), '1d20+2','No invalid negative proficiency die when the native roll omits the term');
}
const selectedModifier=structuredClone(source);selectedModifier.system.rolls.ability.check.bonus='';
selectedModifier.effects=[{system:{changes:[{key:'check',type:'dnd5e.bonus',value:'@mod',phase:'initial'}]}}];
assert.equal(roll(selectedModifier,'skill:prc'),'1d20+10','Selected rule bonus is not re-evaluated with an incomplete context in the adapter roll builder');

for (const phase of ['initial', 'final']) {
    const malformedParent=structuredClone(source);malformedParent.system.rolls.ability.check='bad';
    malformedParent.effects=[{system:{changes:[{key:'system.rolls.ability.check.bonus',type:'add',value:'3',phase}]}}];
    assert.equal(roll(malformedParent,'skill:prc'),null,'A leaf formula effect must not repair a malformed schema parent');
    assert.ok(evaluateCharacter(malformedParent,options).calculation!.issues.some(issue=>issue.includes('parent data is malformed')));
    assert.equal(malformedParent.system.rolls.ability.check,'bad','Source remains unchanged');
}
console.log('Roll proficiency references: training, expertise, half training, final effects, dice and immutable source PASS');
