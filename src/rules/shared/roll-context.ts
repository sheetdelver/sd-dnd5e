import type { RulesContext } from './context';
import { proficiencyRollTerm } from './d20';
import { executionProficiency } from './phase-values';

/** Native6.1.2 constructParts/mergeConfigs: bonuses share the selected roll's
 * modifier and proficiency term. Explicit actor paths and predicate inputs do not
 * change. Call with an execution context, never mutate its prepared bindings. */
export function rollFormulaContext(context:RulesContext, input:{modifier?:number; proficiencyBase:number|null; coefficient:number; roundUp?:boolean}):RulesContext {
    const result={...context, bindings:{...context.bindings}, expressions:{...context.expressions}};
    if(input.modifier!==undefined)result.bindings.mod=input.modifier;
    const trained=input.coefficient>0;
    const base=trained?input.proficiencyBase:executionProficiency(context);
    if(base===null){delete result.bindings.prof;delete result.expressions.prof;}
    else if(context.options.proficiencyMode==='dice') {
        result.expressions.prof=proficiencyRollTerm(base,trained?input.coefficient:1,input.roundUp===true);
    } else {
        delete result.expressions.prof;
        result.bindings.prof=trained?(input.roundUp?Math.ceil:Math.floor)(base*input.coefficient):Math.floor(base);
    }
    return result;
}
