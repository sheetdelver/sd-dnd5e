import assert from 'node:assert/strict';
import {boundedRollFormula,diceExtreme,alterDiceExpression} from '../rules/shared/dice-expression';
import {criticalDamageFormula,scaledDamageFormula} from '../rules/activities/formulas';
import {resolveScales} from '../rules/shared/progression';
const options={criticalMultiplyNumeric:false,powerfulCritical:false};
for(const value of ['4d6kh3','2d20kl1','4d6dl1','1d8r1=1','2d6min2','2d6max5','floor(1d6 / 2)+max(1,2)','2d6r<3'])assert.equal(boundedRollFormula(value),true,value);
for(const value of ['1.5d6','1000d6','1001d6','999d6r1','1d6rr<7','1d6x','1d6+process.exit()','1d6+@unresolved','1d6min1000001'])assert.equal(boundedRollFormula(value),false,value);
assert.equal(diceExtreme('4d6kh3',true),18);assert.equal(diceExtreme('4d6dl1',false),3);
assert.equal(diceExtreme('2d6min2',false),4);assert.equal(diceExtreme('2d6max5',true),10);
assert.equal(criticalDamageFormula('2d6kh1+3',options),'(2d6kh1+2d6kh1)+3','Native duplicates modified terms rather than changing the keep/drop distribution');
assert.equal(criticalDamageFormula('2d6kh1+3',{...options,powerfulCritical:true}),'(2d6kh1+6)+3');
assert.equal(criticalDamageFormula('floor(1d6/2)+2',options),'(floor(1d6/2)+floor(1d6/2))+2');
assert.equal(alterDiceExpression('2d6kh1+3',2),'4d6kh1+6','Consumption scaling alters top-level die counts, unlike modified criticals');
const scale=resolveScales({system:{advancement:[{type:'ScaleValue',configuration:{identifier:'die',type:'dice',scale:{1:{number:2,faces:6,modifiers:['kh1']}}}}]}},1,true);
assert.equal(scale[0].expression,'2d6kh1');
console.log('Dice expressions: bounded native modifiers/math, modified critical distributions, maximize, scaled costs and class scales PASS');

assert.equal(scaledDamageFormula({formula:'1d8',custom:{enabled:false},scaling:{mode:'whole',number:0,formula:'1d6kh1+2'}} as any,2),'1d8 + (2d6kh1+4)','Scaling must not alter the keep/drop modifier');
