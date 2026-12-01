import functions from '../../docs/audits/evidence/2026-12-01-deterministic-functions.json';
import assert from 'node:assert/strict';
import fixture from '../../tests/fixtures/native-6.0.6/deterministic-formulas.json';
import {deterministicFormula606,qualifiedFormulaBonus606} from '../logic/preparation/deterministic-formula';
for(const row of fixture.cases)assert.equal(deterministicFormula606(row.formula,fixture.bindings),row.expected,row.id);
for(const input of [true,{},[],NaN,Infinity,'@unknown','@prof-1','@constructor','1d20','2**3','2^3','random()','max()','round(1,2)','floor()','Math.floor(2)','(() => 1)()','1;2','1e3+2','1/0','0/0','1 +','(2+3','2,3',')','foo(1)','max(1,)','2 3','('.repeat(34)+'1'+')'.repeat(34),'1+'.repeat(140)+'1'])assert.equal(deterministicFormula606(input,fixture.bindings),null,String(input));
assert.equal(deterministicFormula606('@prof + 2',Object.create({prof:99})),null);
assert.equal(deterministicFormula606('1/3'),1/3);assert.equal(qualifiedFormulaBonus606(1/3),false);assert.equal(qualifiedFormulaBonus606(1.75),true);
assert.equal(deterministicFormula606('1e-3'),null);assert.equal(deterministicFormula606('   '),0);
process.stdout.write('R:26 independently frozen deterministic formulas,grammar/function/reference/input limits PASS\n');

// Installed14.371 FunctionTerm oracle: numeric deterministic inputs, default
// Math registry only. No arbitrary scripts/configured functions enter evaluation.
for(const row of functions.rows)assert.equal(deterministicFormula606(row.formula),row.value,row.formula);
for(const value of ['sqrt(-1)','log(0)','atanh(1)','hypot()','sign()','trunc(1,2)','min(1/0,2)','min(sqrt(-1),2)','random()','constructor(1)','Math.sqrt(4)'])
 assert.equal(deterministicFormula606(value),null,value);
assert.equal(deterministicFormula606('max(1,trunc(@prof/2))',{prof:5}),2);
console.log('Native deterministic FunctionTerm math, numeric-name tokens, domain/arity bounds and script exclusion PASS');
