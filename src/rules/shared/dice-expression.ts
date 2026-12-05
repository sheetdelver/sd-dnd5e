import {deterministicFormula606 as arithmetic} from '../../logic/preparation/deterministic-formula';

// Bounded native Die syntax. The SDK executes randomness and enforces its result
// budget; this module only binds/scales formulas and computes static extremes.
const DICE = /(?:\d*)d\d+(?:(?:cs|cf|df|sf)(?:(?:<=|>=|=|<|>)?\d+)?|ms(?:<=|>=|=|<|>)?\d+|even|odd|(?:k[hl]?|d[hl]?)\d*|(?:rr?|xo?)(?:\d+)?(?:(?:<=|>=|=|<|>)\d+)?|(?:min|max)\d+)*/gi;
const MODIFIER = /^(?:(?:cs|cf|df|sf)(?:(?:<=|>=|=|<|>)?\d+)?|ms(?:<=|>=|=|<|>)?\d+|even|odd|(?:k[hl]?|d[hl]?)\d*|(?:rr?|xo?)(?:\d+)?(?:(?:<=|>=|=|<|>)\d+)?|(?:min|max)\d+)/i;
const POOL_MODIFIERS=/^(?:(?:k[hl]?|d[hl]?)\d*|(?:cs|cf)(?:<=|>=|=|<|>)?\d+)*/i;
const compare=(face:number,operator:string,target:number)=>operator==='<'?face<target:operator==='<='?face<=target:operator==='>'?face>target:operator==='>='?face>=target:face===target;

/** Native term flavor is descriptive, not arithmetic. Keep bounded plain labels
 * separately for presentation; the SDK receives only its supported dice grammar.
 * Spaces prevent invalid adjacent terms from merging when a label is removed. */
export function formulaAnnotationData(input:string):{formula:string;labels:string[]}|null{
    if(input.length>4096)return null;
    const labels:string[]=[];let valid=true;
    const formula=input.replace(/\[([^\[\]]*)\]/g,(match,label:string,offset:number)=>{
        if(!/^[\p{L}\p{N}][\p{L}\p{N} _.,'’/-]{0,79}$/u.test(label)||!/[\w)}]$/.test(input.slice(0,offset).trimEnd())||labels.length>=32){valid=false;return match;}
        labels.push(label);return ' ';
    });
    return !valid||/[\[\]]/.test(formula)?null:{formula:formula.trim(),labels:[...new Set(labels)]};
}

/** Flatten deterministic parenthetical counts/faces after reference binding.
 * Native DiceTerm accepts Roll operands; the SDK needs literal positive dice.
 * Never evaluate random operands here or change surrounding roll groups. */
export function resolveDiceOperands(input:string):string|null {
    if(input.length>4096)return null;
    let source=input;
    for(let pass=0;pass<128;pass++){
        let changed=false;
        for(let i=0;i<source.length;i++){
            if(source[i].toLowerCase()!=='d')continue;
            let before=i-1,after=i+1;
            while(/\s/.test(source[before]??'')&&before>=0)before--;
            while(/\s/.test(source[after]??'')&&after<source.length)after++;
            if(source[before]===')'){
                let start=before,depth=1;
                while(start>0&&depth){start--;if(source[start]===')')depth++;else if(source[start]==='(')depth--;}
                if(depth)return null;
                const fn=/[a-zA-Z]+$/.exec(source.slice(0,start));
                if(fn)start-=fn[0].length;
                const value=arithmetic(source.slice(start,before+1),{});
                if(value===null||!Number.isSafeInteger(value)||value<0||value>100)return null;
                source=source.slice(0,start)+value+'d'+source.slice(after);changed=true;break;
            }
            if(source[after]==='('&&(before<0||/[0-9+*/,{(-]/.test(source[before]))){
                let end=after+1,depth=1;
                while(end<source.length&&depth){if(source[end]==='(')depth++;else if(source[end]===')')depth--;end++;}
                if(depth)return null;
                const value=arithmetic(source.slice(after,end),{});
                if(value===null||!Number.isSafeInteger(value)||value<1||value>1e6)return null;
                source=source.slice(0,i+1)+value+source.slice(end);changed=true;break;
            }
        }
        if(!changed){
            // With no modifiers, zero dice contribute zero. Do not erase count,
            // margin or other modifier semantics on an empty pool.
            return source.replace(/(^|[^\w.])0d\d+(?![\w.])/gi,(_,prefix)=>prefix+'0');
        }
    }
    return null;
}

/** Reduce innermost pools after dice have been replaced with known numbers.
 * Pool selection uses the original child total, even after a count modifier. */
function foldPools(source:string):string|null {
    let result=source;
    for(let iteration=0;result.includes('{')&&iteration<64;iteration++){
        const match=/\{([^{}]*)\}/.exec(result);if(!match)return null;
        const parts:string[]=[];let depth=0,start=0;
        for(let i=0;i<match[1].length;i++){
            const char=match[1][i];if(char==='(')depth++;else if(char===')')depth--;
            else if(char===','&&depth===0){parts.push(match[1].slice(start,i));start=i+1;}
        }
        parts.push(match[1].slice(start));
        if(parts.some(part=>!part.trim())||parts.length>64)return null;
        const values=parts.map(part=>arithmetic(part,{}));if(values.some(value=>value===null))return null;
        const rows=values.map((value,index)=>({value:value!,count:value!,active:true,index}));
        const offset=match.index+match[0].length,modifiers=POOL_MODIFIERS.exec(result.slice(offset))![0];
        const list=modifiers.match(/(?:k[hl]?|d[hl]?)\d*|(?:cs|cf)(?:<=|>=|=|<|>)?\d+/gi)??[];
        if(list.length>16||list.some(modifier=>[...modifier.matchAll(/\d+/g)].some(value=>Number(value[0])>1e6)))return null;
        for(const modifier of list){
            const count=/^(cs|cf)(<=|>=|=|<|>)?(\d+)$/i.exec(modifier);
            if(count){for(const row of rows)row.count=compare(row.value,count[2]||'=',Number(count[3]))?1:0;continue;}
            const selection=/^([kd])([hl])?(\d*)$/i.exec(modifier)!;
            const keep=selection[1].toLowerCase()==='k',highest=(selection[2]?.toLowerCase()??(keep?'h':'l'))==='h';
            const active=rows.filter(row=>row.active),quantity=Number(selection[3]||1);
            active.sort((a,b)=>(keep===highest?a.value-b.value:b.value-a.value)||a.index-b.index);
            for(const row of active.slice(0,Math.min(active.length,keep?Math.max(0,active.length-quantity):quantity)))row.active=false;
        }
        const total=rows.reduce((sum,row)=>sum+(row.active?row.count:0),0);
        if(!Number.isFinite(total)||Math.abs(total)>1e9)return null;
        result=result.slice(0,match.index)+`(${total})`+result.slice(offset+modifiers.length);
    }
    return /[{}]/.test(result)?null:result;
}
export function diceLiteral(source:string):{count:number;sides:number;modifiers:string[]}|null {
    const head=/^(\d*)d(\d+)/i.exec(source);if(!head)return null;
    const count=Number(head[1]||1),sides=Number(head[2]);
    if(!Number.isSafeInteger(count)||count<1||count>100||!Number.isSafeInteger(sides)||sides<1||sides>1e6)return null;
    const modifiers:string[]=[];let rest=source.slice(head[0].length);
    while(rest){const match=MODIFIER.exec(rest);if(!match||modifiers.length>=16||/^(cs|cf)$/i.test(match[0]))return null;
        if([...match[0].matchAll(/\d+/g)].some(value=>Number(value[0])>1e6))return null;
        modifiers.push(match[0].toLowerCase());rest=rest.slice(match[0].length);
    }
    // Reject unbounded recursive modifiers matching every die face. Probabilistic
    // recursive rolls remain bounded by the SDK's physical-result limit.
    for(const modifier of modifiers){
        const repeat=repeatModifier(modifier,sides);
        if(repeat?.recursive&&repeat.limit===Infinity&&compare(1,repeat.comparison,repeat.target)&&compare(sides,repeat.comparison,repeat.target))return null;
    }
    return {count,sides,modifiers};
}
/** Syntax validation only: actual randomness remains the SDK's responsibility. */
export function boundedRollFormula(source:string):boolean {
    // Existing SDK execution limits (Core0.19.3 onward), not the broader
    // deterministic preparation grammar. Keep this module-side, without private
    // host imports. Unavailable formulas must not be offered as runnable rolls.
    if(!source||source.length>256||/[%]|\b(?:round|pow)\s*\(/i.test(source))return false;
    const stack:string[]=[];
    for(const char of source){
        if(char==='('||char==='{'){if(char==='{'&&stack.includes('{'))return false;stack.push(char);if(stack.length>16)return false;}
        else if(char===')'||char==='}')if(stack.pop()!==(char===')'?'(':'{'))return false;
    }
    if(stack.length)return false;
    let count=0,valid=true;
    const numeric=source.replace(DICE,(term,offset:number)=>{
        const die=diceLiteral(term);if(!die||offset>0&&/[\w.]/.test(source[offset-1])){valid=false;return term;}
        count+=die.count;return '1';
    });
    const tokens=numeric.match(/\d+(?:\.\d+)?|[a-zA-Z]+|[^\s]/g)??[];
    const folded=foldPools(numeric);
    return valid&&count<=1000&&tokens.length<=120&&folded!==null&&arithmetic(folded,{})!==null;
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
        if(source[cursor]==='{'){
            const start=cursor++;let depth=1;
            while(cursor<source.length&&depth){if(source[cursor]==='{')depth++;if(source[cursor]==='}')depth--;cursor++;}
            if(depth)return null;
            cursor+=POOL_MODIFIERS.exec(source.slice(cursor))![0].length;
            result.push({kind:'group',source:source.slice(start,cursor)});continue;
        }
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
function repeatModifier(modifier:string,sides:number){
    const match=/^(rr?|xo?)(\d+)?(?:(<=|>=|=|<|>)(\d+))?$/.exec(modifier);if(!match)return;
    const [,kind,amount,comparison,target]=match;
    return {reroll:kind.startsWith('r'),recursive:kind==='rr'||kind==='x',
        limit:amount&&comparison?Number(amount):Infinity,comparison:comparison??'=',
        target:target?Number(target):amount?Number(amount):kind.startsWith('r')?1:sides};
}
/** Native minimize/maximize substitution, not a mathematical interval bound.
 * Keep individual deterministic results because newly rerolled/exploded dice
 * have not received preceding count modifiers. Never sample randomness here. */
export function diceExtreme(source:string,maximize:boolean):number|null {
    if(!boundedRollFormula(source))return null;
    let used=0,valid=true;
    const expression=source.replace(DICE,term=>{
        const die=diceLiteral(term)!,face=maximize?die.sides:1;
        type Row={result:number;active:boolean;count?:number;success?:boolean;failure?:boolean};
        const rows:Row[]=[];
        const append=()=>{if(++used>1000){valid=false;return false;}rows.push({result:face,active:true});return true;};
        for(let i=0;i<die.count;i++)if(!append())return '0';
        let marginSuccess:number|undefined,marginFailure:number|undefined;
        for(const modifier of die.modifiers){
            const repeat=repeatModifier(modifier,die.sides);
            if(repeat){
                const initial=rows.length;let remaining=repeat.limit;
                for(let i=0;i<rows.length&&remaining>0;i++){
                    if(!repeat.recursive&&i>=initial)break;
                    const row=rows[i];if(!row.active||!compare(row.result,repeat.comparison,repeat.target))continue;
                    if(repeat.reroll)row.active=false;
                    if(!append())return '0';remaining--;
                }
                continue;
            }
            const keep=/^k[hl]?(\d*)$/.exec(modifier),drop=/^d[hl]?(\d*)$/.exec(modifier);
            if(keep||drop){
                // Every physical result has the same deterministic face. Native
                // keep/drop removes the earliest tied active results first.
                const active=rows.filter(row=>row.active),quantity=Number((keep??drop)![1]||1);
                for(const row of active.slice(0,keep?Math.max(0,active.length-quantity):quantity))row.active=false;
                continue;
            }
            const bound=/^(min|max)(\d+)$/.exec(modifier),count=/^(cs|cf)(<=|>=|=|<|>)?(\d+)$/.exec(modifier);
            const deduct=/^(df|sf)(?:(<=|>=|=|<|>)?(\d+))?$/.exec(modifier);
            for(const row of rows){
                if(bound&&(bound[1]==='min'?row.result<Number(bound[2]):row.result>Number(bound[2])))row.count=Number(bound[2]);
                if(count){
                    const match=compare(row.result,count[2]||'=',Number(count[3]));
                    if(count[1]==='cs'){row.success=match;if(match)delete row.failure;}
                    else {row.failure=match;if(match)delete row.success;}
                    row.count=match?1:0;
                }
                if(modifier==='even'||modifier==='odd'){row.success=(row.result%2===0)===(modifier==='even');row.count=row.success?1:0;}
                if(deduct){
                    const failed=deduct[3]!==undefined?compare(row.result,deduct[2]||'=',Number(deduct[3]))
                        :row.success===false||row.success===undefined&&row.failure===undefined&&row.result===1;
                    if(failed){row.failure=true;delete row.success;}
                    if(row.failure)row.count=deduct[1]==='df'?-1:-row.result;
                }
            }
            const margin=/^ms(<=|>=|=|<|>)?(\d+)$/.exec(modifier);
            if(margin){if(margin[1]?.startsWith('<'))marginFailure=Number(margin[2]);else marginSuccess=Number(margin[2]);}
        }
        const total=rows.reduce((sum,row)=>sum+(row.active?row.count??row.result:0),0);
        return String(marginSuccess?total-marginSuccess:marginFailure?marginFailure-total:total);
    });
    if(!valid)return null;
    const folded=foldPools(expression);
    return folded===null?null:arithmetic(folded,{});
}
export function alterDiceExpression(source:string,multiplier:number):string|null {
    if(!Number.isSafeInteger(multiplier)||multiplier<1||multiplier>1000||!boundedRollFormula(source))return null;
    const atoms=diceAtoms(source);if(!atoms)return null;
    return atoms.map(atom=>atom.kind==='number'?String(Number(atom.source)*multiplier):atom.kind==='dice'
        ?atom.source.replace(/^(\d*)d/i,(_,count)=>`${Number(count||1)*multiplier}d`):atom.source).join('');
}
