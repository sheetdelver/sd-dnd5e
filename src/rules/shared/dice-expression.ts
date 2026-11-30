import {deterministicFormula606 as arithmetic} from '../../logic/preparation/deterministic-formula';

// Bounded native Die modifiers: keep/drop, one-pass rerolls, bounds and counters.
// Recursive explosions, pools, scripts and random dice counts stay explicit gaps.
const DICE = /(?:\d*)d\d+(?:(?:cs|cf|df|sf)(?:(?:<=|>=|=|<|>)?\d+)?|ms(?:<=|>=|=|<|>)?\d+|even|odd|(?:k[hl]?|d[hl]?)\d*|r(?:\d+)?(?:(?:<=|>=|=|<|>)\d+)?|(?:min|max)\d+)*/gi;
const MODIFIER = /^(?:(?:cs|cf|df|sf)(?:(?:<=|>=|=|<|>)?\d+)?|ms(?:<=|>=|=|<|>)?\d+|even|odd|(?:k[hl]?|d[hl]?)\d*|r(?:\d+)?(?:(?:<=|>=|=|<|>)\d+)?|(?:min|max)\d+)/i;
export function diceLiteral(source:string):{count:number;sides:number;modifiers:string[]}|null {
    const head=/^(\d*)d(\d+)/i.exec(source);if(!head||/rr/i.test(source))return null;
    const count=Number(head[1]||1),sides=Number(head[2]);
    if(!Number.isSafeInteger(count)||count<1||count>100||!Number.isSafeInteger(sides)||sides<1||sides>1e6)return null;
    const modifiers:string[]=[];let rest=source.slice(head[0].length);
    while(rest){const match=MODIFIER.exec(rest);if(!match||modifiers.length>=16||/^(cs|cf)$/i.test(match[0]))return null;
        if([...match[0].matchAll(/\d+/g)].some(value=>Number(value[0])>1e6))return null;
        modifiers.push(match[0].toLowerCase());rest=rest.slice(match[0].length);
    }
    return {count,sides,modifiers};
}
/** Syntax validation only: actual randomness remains the SDK's responsibility. */
export function boundedRollFormula(source:string):boolean {
    // Existing SDK execution limits (Core0.19.3 onward), not the broader
    // deterministic preparation grammar. Keep this module-side, without private
    // host imports. Unavailable formulas must not be offered as runnable rolls.
    if(!source||source.length>256||/[%]|\bround\s*\(/i.test(source))return false;
    let depth=0;
    for(const char of source){if(char==='('&&++depth>16)return false;if(char===')'&&--depth<0)return false;}
    if(depth!==0)return false;
    let count=0,valid=true;
    const numeric=source.replace(DICE,(term,offset:number)=>{
        const die=diceLiteral(term);if(!die||offset>0&&/[\w.]/.test(source[offset-1])){valid=false;return term;}
        count+=die.count*(1+die.modifiers.filter(modifier=>modifier.startsWith('r')).length);return '1';
    });
    const tokens=numeric.match(/\d+(?:\.\d+)?|[a-zA-Z]+|[^\s]/g)??[];
    return valid&&count<=1000&&tokens.length<=120&&arithmetic(numeric,{})!==null;
}
export type DiceAtom={kind:'number'|'dice'|'group'|'operator';source:string};
/** Bounded ordinary Roll terms. Parenthetical rolls remain whole terms: native
 * criticals copy a group, and Roll.alter does not recursively rewrite that group. */
export function diceAtoms(input:string):DiceAtom[]|null {
    if(!input||input.length>4096)return null;
    let source=input.replace(/\s+/g,'');
    for(let i=0;i<32;i++){const next=source.replace(/\(\s*([+-]?(?:\d+(?:\.\d+)?))\s*\)/g,'$1');if(next===source)break;source=next;}
    const result:DiceAtom[]=[];
    let cursor=0;
    while(cursor<source.length&&result.length<256){
        const tail=source.slice(cursor),die=tail.match(new RegExp('^'+DICE.source,'i'))?.[0],literal=die??/^\d+(?:\.\d+)?/.exec(tail)?.[0];
        if(literal){result.push({kind:/d/i.test(literal)?'dice':'number',source:literal});cursor+=literal.length;continue;}
        if('+-*/%'.includes(source[cursor])){result.push({kind:'operator',source:source[cursor++]});continue;}
        const fn=/^(?:floor|ceil|round|abs|min|max)\(/.exec(tail)?.[0];
        if(source[cursor]!=='('&&!fn)return null;
        const start=cursor;cursor+=fn?.length??1;let depth=1;
        while(cursor<source.length&&depth){if(source[cursor]==='(')depth++;if(source[cursor]===')')depth--;if(depth>32)return null;cursor++;}
        if(depth)return null;
        const group=source.slice(start,cursor),inner=group.slice(1,-1);
        // Single-value wrappers are semantically identical to their literal.
        const single=!fn&&(/^[+-]?\d+(?:\.\d+)?$/.test(inner)||diceLiteral(inner)!==null);
        result.push({kind:single?(/d/i.test(inner)?'dice':'number'):'group',source:single?inner:group});
    }
    return cursor===source.length?result:null;
}
/** Native minimize/maximize substitution, not a mathematical interval bound.
 * Modifiers inspect the rolled face; count overrides do not replace that face. */
export function diceExtreme(source:string,maximize:boolean):number|null {
    if(!boundedRollFormula(source))return null;
    const compare=(face:number,operator:string,target:number)=>operator==='<'?face<target:operator==='<='?face<=target:operator==='>'?face>target:operator==='>='?face>=target:face===target;
    const expression=source.replace(DICE,term=>{
        const die=diceLiteral(term)!;let active=die.count,value=maximize?die.sides:1;
        const rolled=value;
        let success:boolean|undefined,failure:boolean|undefined,marginSuccess:number|undefined,marginFailure:number|undefined;
        for(const modifier of die.modifiers){
            const keep=/^k[hl]?(\d*)$/.exec(modifier),drop=/^d[hl]?(\d*)$/.exec(modifier),bound=/^(min|max)(\d+)$/.exec(modifier);
            if(keep)active=Math.min(active,Number(keep[1]||1));
            if(drop)active=Math.max(0,active-Number(drop[1]||1));
            if(bound&&(bound[1]==='min'?rolled<Number(bound[2]):rolled>Number(bound[2])))value=Number(bound[2]);
            const count=/^(cs|cf)(<=|>=|=|<|>)?(\d+)$/.exec(modifier);
            if(count){
                const match=compare(rolled,count[2]||'=',Number(count[3]));
                if(count[1]==='cs'){success=match;if(match)failure=undefined;}
                else {failure=match;if(match)success=undefined;}
                value=match?1:0;
            }
            if(modifier==='even'||modifier==='odd'){success=(rolled%2===0)===(modifier==='even');value=success?1:0;}
            const deduct=/^(df|sf)(?:(<=|>=|=|<|>)?(\d+))?$/.exec(modifier);
            if(deduct){
                const failed=deduct[3]!==undefined?compare(rolled,deduct[2]||'=',Number(deduct[3]))
                    :success===false||success===undefined&&failure===undefined&&rolled===1;
                if(failed){failure=true;success=undefined;}
                if(failure)value=deduct[1]==='df'?-1:-rolled;
            }
            const margin=/^ms(<=|>=|=|<|>)?(\d+)$/.exec(modifier);
            if(margin){if(margin[1]?.startsWith('<'))marginFailure=Number(margin[2]);else marginSuccess=Number(margin[2]);}
        }
        const total=active*value;
        return String(marginSuccess?total-marginSuccess:marginFailure?marginFailure-total:total);
    });
    return arithmetic(expression,{});
}
export function alterDiceExpression(source:string,multiplier:number):string|null {
    if(!Number.isSafeInteger(multiplier)||multiplier<1||multiplier>1000||diceExtreme(source,false)===null)return null;
    const atoms=diceAtoms(source);if(!atoms)return null;
    return atoms.map(atom=>atom.kind==='number'?String(Number(atom.source)*multiplier):atom.kind==='dice'
        ?atom.source.replace(/^(\d*)d/i,(_,count)=>`${Number(count||1)*multiplier}d`):atom.source).join('');
}
