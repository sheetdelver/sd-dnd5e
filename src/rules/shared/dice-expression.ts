import {deterministicFormula606 as arithmetic} from '../../logic/preparation/deterministic-formula';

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
        const tail=source.slice(cursor),literal=/^(?:\d*d\d+|\d+(?:\.\d+)?)/i.exec(tail)?.[0];
        if(literal){result.push({kind:/d/i.test(literal)?'dice':'number',source:literal});cursor+=literal.length;continue;}
        if('+-*/'.includes(source[cursor])){result.push({kind:'operator',source:source[cursor++]});continue;}
        if(source[cursor]!=='(')return null;
        const start=cursor++;let depth=1;
        while(cursor<source.length&&depth){if(source[cursor]==='(')depth++;if(source[cursor]===')')depth--;if(depth>32)return null;cursor++;}
        if(depth)return null;
        const group=source.slice(start,cursor),inner=group.slice(1,-1);
        // Single-value wrappers are semantically identical to their literal.
        const single=/^(?:\d*d\d+|[+-]?\d+(?:\.\d+)?)$/i.test(inner);
        result.push({kind:single?(/d/i.test(inner)?'dice':'number'):'group',source:single?inner:group});
    }
    return cursor===source.length?result:null;
}
export function diceExtreme(source:string,maximize:boolean):number|null {
    let valid=true,dice=0;
    const expression=source.replace(/(\d*)d(\d+)/gi,(_,n,s)=>{
        const count=Number(n||1),sides=Number(s);dice+=count;
        if(!Number.isInteger(count)||count<1||sides<1||sides>1e6)valid=false;
        return String(count*(maximize?sides:1));
    });
    return valid&&dice<=1000?arithmetic(expression,{}):null;
}
export function alterDiceExpression(source:string,multiplier:number):string|null {
    if(!Number.isSafeInteger(multiplier)||multiplier<1||multiplier>1000||diceExtreme(source,false)===null)return null;
    const atoms=diceAtoms(source);if(!atoms)return null;
    return atoms.map(atom=>atom.kind==='number'?String(Number(atom.source)*multiplier):atom.kind==='dice'
        ?atom.source.replace(/^(\d*)d/i,(_,count)=>`${Number(count||1)*multiplier}d`):atom.source).join('');
}
