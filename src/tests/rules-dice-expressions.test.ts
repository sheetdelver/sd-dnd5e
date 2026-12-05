import assert from 'node:assert/strict';
import recursiveNative from '../../docs/audits/evidence/2026-12-01-recursive-dice.json';
import {boundedRollFormula,diceExtreme,alterDiceExpression,formulaAnnotationData} from '../rules/shared/dice-expression';
import {boundFormula,criticalDamageFormula,scaledDamageFormula} from '../rules/activities/formulas';
import {resolveScales} from '../rules/shared/progression';
const options={criticalMultiplyNumeric:false,powerfulCritical:false};
for(const value of ['4d6kh3','2d20kl1','4d6dl1','1d8r1=1','2d6min2','2d6max5','floor(1d6 / 2)+max(1,2)','2d6r<3'])assert.equal(boundedRollFormula(value),true,value);
for(const value of ['1.5d6','1000d6','1001d6','999d6r1','1d6rr<7','1d6+process.exit()','1d6+@unresolved','1d6min1000001'])assert.equal(boundedRollFormula(value),false,value);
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

// Core0.19.3 and current0.22.4 share these execution bounds. Preparation-only
// arithmetic supports more functions, but emitted rolls must use SDK grammar.
for(const expression of ['101d6','0d6','round(1d6/2)','1d6%2','('.repeat(17)+'1d6'+')'.repeat(17),'1d6+'+'1+'.repeat(125)+'1'])
 assert.equal(boundedRollFormula(expression),false,`Reject before dispatch: ${expression}`);
assert.equal(boundedRollFormula('100d6'),true);

for(const expression of ['4d6cs>=5','4d6cf=1','4d6cs>3df','4d6sf<3','2d6even','2d6odd','2d6ms>7','2d6ms<7'])
 assert.equal(boundedRollFormula(expression),true,expression);
for(const expression of ['2d6cs','2d6cf','2d6ms','2d6cs>=','2d6cs!=2'])assert.equal(boundedRollFormula(expression),false,expression);
assert.equal(diceExtreme('4d6cs>=5',true),4);
assert.equal(diceExtreme('4d6cs>=5',false),0);
assert.equal(diceExtreme('4d6cs>3df',false),-4);
assert.equal(diceExtreme('4d6cs>3df',true),4);
assert.equal(diceExtreme('4d6sf<3',false),-4);
assert.equal(diceExtreme('4d6sf<3',true),24);
assert.equal(diceExtreme('2d6even',false),0);
assert.equal(diceExtreme('2d6odd',false),2);
assert.equal(diceExtreme('2d6ms>7',true),5);
assert.equal(diceExtreme('2d6ms<7',true),-5);
assert.equal(diceExtreme('2d6min3cs=1',false),2,'Counts inspect rolled faces, not prior count overrides');
assert.equal(diceExtreme('2d6cs=1min3',false),6,'Later min overrides the success count');
assert.equal(criticalDamageFormula('2d6cs>=5',options),'(2d6cs>=5+2d6cs>=5)');
assert.equal(criticalDamageFormula('2d6cs>=5',{...options,powerfulCritical:true}),'(2d6cs>=5+2)');
assert.equal(alterDiceExpression('2d6cs>=5+2',2),'4d6cs>=5+4');
console.log('Native count/parity/deduction/margin modifiers: literal targets, ordering, criticals and scaling PASS');

for(const expression of ['{1d6,1d8}kh1','{1d6,1d8}dl1','{1d6+2,2d4}cs>=7','{min(1d6,3),max(1d4,2)}kh1'])
 assert.equal(boundedRollFormula(expression),true,expression);
for(const expression of ['{{1d6,1d8}kh1,1d10}kl1','{1d6,}','{,1d6}','{}','{1d6,1d8}cs','{1d6,1d8}r1','{(1d6},2)','{'.repeat(17)+'1d6'+'}'.repeat(17)])
 assert.equal(boundedRollFormula(expression),false,expression);
assert.equal(diceExtreme('{1d6,1d8}kh1',true),8);
assert.equal(diceExtreme('{1d6,1d8}kh1',false),1);
assert.equal(diceExtreme('{1d6+2,2d4}cs>=7',true),2);
assert.equal(diceExtreme('{min(1d6,3),max(1d4,2)}kh1',true),4);
assert.equal(diceExtreme('{1d6,1d8}cs<7kh1',true),0,'Keep/drop still compares original child totals');
assert.equal(criticalDamageFormula('{1d6,1d8}kh1+2',options),'({1d6,1d8}kh1+{1d6,1d8}kh1)+2');
assert.equal(criticalDamageFormula('{1d6,1d8}kh1',{...options,powerfulCritical:true}),'({1d6,1d8}kh1+8)');
assert.equal(alterDiceExpression('{1d6,1d8}kh1+2',2),'{1d6,1d8}kh1+4','Native alter leaves child pool rolls unchanged');
console.log('Roll pools: bounded selection/counts, original child totals, criticals and top-level scaling PASS');

const calculated=(level:number)=>boundFormula('(floor((@details.level+1)/6))d6',{'details.level':level});
assert.equal(calculated(1),'0');
assert.equal(calculated(5),'1d6');
assert.equal(calculated(17),'3d6');
assert.equal(criticalDamageFormula(calculated(17)!,options),'6d6');
assert.equal(boundFormula('(@count)d(@faces)+2',{count:2,faces:8}),'2d8+2');
assert.equal(boundFormula('d(@faces)',{faces:8}),'d8');
assert.equal(boundFormula('(floor(@count/2))d6kh1',{count:5}),'2d6kh1');
assert.equal(boundFormula('(1d4)d6',{}),null,'Random counts are not rolled during binding');
assert.equal(boundFormula('(@count)d6',{count:1.5}),null,'Fractional count scaling is not silently rounded');
assert.equal(boundFormula('(@count)d6',{count:-1}),null);
assert.equal(boundFormula('(@count)d6',{count:101}),null);
assert.equal(boundFormula('1d(@faces)',{faces:0}),null);
assert.equal(boundFormula('(@count)d6cs>=5',{count:0}),null,'Zero-count modifier behavior needs separate qualification');
assert.equal(boundFormula('floor(1d6/2)+(@count)d8',{count:2}),'floor(1d6/2)+2d8','Random surrounding expressions remain rolls');
assert.equal(boundFormula('15*pow(2,@increase)',{increase:3}),'120');
assert.equal(boundFormula('pow(2,1000)',{}),'pow(2,1000)','Out-of-bound deterministic results are not folded');
assert.equal(boundedRollFormula('pow(1d6,2)'),false,'Preparation pow does not expand SDK roll grammar');

// Native term annotations are descriptive. Only arithmetic reaches the SDK;
// preserve labels separately and never merge adjacent operands while stripping.
assert.deepEqual(formulaAnnotationData('10 * 1d4[minutes]'),{formula:'10 * 1d4',labels:['minutes']});
assert.equal(boundFormula('10 * 1d4[minutes]',{}),'10 * 1d4');
assert.equal(boundFormula('2d4[days]',{}),'2d4');
assert.equal(boundFormula('@bonus[radiant] + 1d6[radiant]',{bonus:2}),'(2)  + 1d6');
assert.deepEqual(formulaAnnotationData('1d6[radiant]+2[radiant]')?.labels,['radiant']);
assert.equal(criticalDamageFormula('1d8[slashing]+3',options,0,'15[necrotic]'),'2d8+3+(15)');
assert.equal(scaledDamageFormula({formula:'1d8',custom:{enabled:false},scaling:{mode:'whole',number:0,formula:'1d6[radiant]+2'}} as any,2),'1d8 + (2d6+4)');
for(const source of ['[radiant]1d6','1d6[]','1d6[radiant','1d6[[radiant]]','1d6[<script>]','1d6[process.exit()]'])
 assert.equal(formulaAnnotationData(source),null,source);
assert.equal(boundedRollFormula('1d4[minutes]'),false,'The SDK boundary still rejects raw annotation syntax');
assert.equal(boundedRollFormula(boundFormula('1[radiant]2',{})!),false,'An annotation cannot silently concatenate numbers');
console.log('Native formula annotations: separate labels, unchanged arithmetic, critical/scaling and SDK boundaries PASS');

for(const [input,expected,min,max] of [
 ['1d6 + pow(2,3)','1d6 + (8)',9,14],
 ['1d6 + max(1,trunc(5/2))','1d6 + (2)',3,8],
 ['sqrt(4)d6','2d6',2,12],
 ['1d6 + log10(100)','1d6 + (2)',3,8],
] as const){
 const value=boundFormula(input,{});assert.equal(value,expected);assert.equal(boundedRollFormula(value!),true);
 assert.equal(diceExtreme(value!,false),min);assert.equal(diceExtreme(value!,true),max);
}
assert.equal(boundFormula('1d6 + pow(2,@prof)',{prof:3}),'1d6 + (8)');
assert.equal(boundFormula('pow(1d6,2)',{}),'pow(1d6,2)','Random function arguments are never sampled or folded');
for(const formula of ['1d6 + sqrt(-1)','1d6 + random()','1d6 + Math.sqrt(4)','1d6 + constructor(4)'])
 assert.equal(boundedRollFormula(boundFormula(formula,{})??''),false,formula);
console.log('Static function folding feeds SDK dice grammar; random functions, unknown domains and scripts stay excluded PASS');

for(const expression of ['1d6rr1','2d6rr2=1','1d6x','2d6xo','2d6x3=6','2d6cs>=4xo','2d6x2=6kh1'])assert.equal(boundedRollFormula(expression),true,expression);
for(const expression of ['1d1rr','1d6rr<7','1d6x>=1','1d6xofoo','1d6rr='])assert.equal(boundedRollFormula(expression),false,expression);
assert.equal(diceExtreme('2d6xo',true),24);assert.equal(diceExtreme('2d6xo',false),2);
assert.equal(diceExtreme('2d6x3=6',true),30);assert.equal(diceExtreme('2d6rr2=1',false),2);
assert.equal(diceExtreme('2d6cs>=4xo',true),14,'New explosion results do not inherit earlier count modifiers');
assert.equal(diceExtreme('2d6x2=6cs>=4',true),4);
assert.equal(diceExtreme('2d6x2=6kh1',true),6);
assert.equal(diceExtreme('1d6x',true),null,'Unbounded exploding maximum never becomes a fabricated finite value');
assert.equal(diceExtreme('1d6rr1',false),null,'A deterministic recursive reroll can exceed the result bound');
assert.equal(criticalDamageFormula('1d6x',options),'(1d6x+1d6x)');
assert.equal(criticalDamageFormula('1d6x',{...options,powerfulCritical:true}),null,'Unavailable maximum does not silently omit a powerful critical bonus');
assert.equal(criticalDamageFormula('1d6xo',{...options,powerfulCritical:true}),'(1d6xo+12)');
assert.equal(alterDiceExpression('1d6rr1+2',2),'2d6rr1+4','Scaling does not require a terminating deterministic minimum');
console.log('Recursive reroll/explosion admission, bounded static extrema, modifier ordering, criticals and scaling PASS');

for(const row of recursiveNative.rows){assert.equal(boundedRollFormula(row.expression),true);assert.equal(diceExtreme(row.expression,row.maximize),row.native,`${row.expression} maximize=${row.maximize}`);}
