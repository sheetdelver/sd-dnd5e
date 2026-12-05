import type {ClassSource606} from './class-initialization';
import {record} from '../native/6.0.6/source';
export type InitialFilterRead = {key:string;value:number;origin:'class-base-preparation';classSources:ClassSource606[]}
    | {key:string;value:number;origin:'source'|'schema-default'|'nonpersisted-schema-default'}
    | {key:string;kind:'set';value:string[];sourceValue:string[]|null|'[absent]';origin:'schema-initialized-source'|'schema-default'};
export type RuleFilterRead606=InitialFilterRead|{key:string;kind:'collection';value:Record<string,number>[];fields:readonly string[];origin:'source'}|{key:string;kind:'scalar';value:string|boolean|null|undefined;origin:'configured-roll'};
export interface ConstantFilter {status:'ready';origin:'default'|'source';definition:string;matches:boolean;phase?:'initial'|'configured-roll'|'mixed';reads?:RuleFilterRead606[]}
export type ConstantFilterResult=ConstantFilter|{status:'unavailable';reason:string};
/** Native predicates over explicitly qualified scalar/Set snapshots. This is
 * not a roll evaluator or replacement-data model. Validate every branch before applying boolean
 * logic: short-circuiting must never hide an unqualified property comparison. */
export function constantFilter606(raw:unknown):ConstantFilterResult {return filter606(raw);}
export function initialFieldFilter606(raw:unknown,read:(key:string)=>InitialFilterRead|null):ConstantFilterResult {return filter606(raw,read);}
export function ruleFilter606(raw:unknown,read:(key:string)=>RuleFilterRead606|null):ConstantFilterResult {return filter606(raw,read);}
function filter606(raw:unknown,read?:(key:string)=>RuleFilterRead606|null):ConstantFilterResult {
    const definition=raw===undefined?'{}':raw;
    const unavailable:ConstantFilterResult={status:'unavailable',reason:'Filter requires Q02a snapshot/definition qualification'};
    if(typeof definition!=='string'||definition.length>8192)return unavailable;
    let tree:unknown;try{tree=JSON.parse(definition);}catch{return unavailable;}
    let count=0;const reads:RuleFilterRead606[]=[];
    function node(value:unknown,depth:number,reader=read):boolean|null {
        if(++count>256||depth>16)return null;
        const data=record(value);
        if(data&&Object.hasOwn(data,'k')){
            if(!reader||Object.keys(data).some(key=>!['k','v','o'].includes(key))||typeof data.k!=='string')return null;
            const operation=data.o===undefined?'exact':data.o;
            if(typeof operation!=='string'||!Object.hasOwn(data,'v')&&operation!=='empty')return null;
            const input=reader(data.k),literal=Object.hasOwn(data,'v')?data.v:true;if(!input)return null;
            if('kind'in input&&input.kind==='collection'){
                if(input.value.length>128)return null;
                if(operation==='empty'){
                    if(typeof literal!=='boolean')return null;
                    reads.push(input);return (input.value.length===0)===literal;
                }
                if(operation!=='has'||!record(literal)||Array.isArray(literal))return null;
                // A complete, explicitly qualified Object collection. Validate
                // member fields even when empty, and never expose arbitrary data.
                const results=(input.value.length?input.value:[{}]).map(member=>node(literal,depth+1,key=>{
                    if(!input.fields.includes(key))return null;
                    const value=member[key];return value===undefined
                        ?{key,kind:'scalar',value:undefined,origin:'configured-roll'}
                        :{key,value,origin:'source'};
                }));
                if(results.some(result=>result===null))return null;
                reads.push(input);return input.value.length>0&&results.some(Boolean);
            }
            if('kind'in input&&input.kind==='set'){
                const members=new Set(input.value);let matches:boolean;
                if(operation==='has'){
                    if(typeof literal!=='string'||literal.length>256)return null;
                    matches=members.has(literal);
                }else if(['hasany','hasall','subsetof'].includes(operation)){
                    if(!Array.isArray(literal)||literal.length>256||literal.some(value=>typeof value!=='string'||value.length>256))return null;
                    if(operation==='hasany')matches=literal.some(value=>members.has(value));
                    else if(operation==='hasall')matches=literal.every(value=>members.has(value));
                    else {const allowed=new Set(literal);matches=input.value.every(value=>allowed.has(value));}
                }else if(operation==='empty'){
                    if(typeof literal!=='boolean')return null;
                    matches=(members.size===0)===literal;
                }else return null;
                reads.push(input);return matches;
            }
            const primitive=(value:unknown)=>value==null||['string','boolean'].includes(typeof value)||typeof value==='number'&&Number.isFinite(value);
            if(operation==='empty'){
                if(!primitive(input.value)||typeof literal!=='boolean')return null;
                reads.push(input);return (input.value==null||input.value==='')===literal;
            }
            if(['contains','startswith','endswith'].includes(operation)){
                if(!primitive(input.value)||!primitive(literal)||String(literal).length>256)return null;
                const data=String(input.value),value=String(literal),matches=operation==='contains'?data.includes(value):operation==='startswith'?data.startsWith(value):data.endsWith(value);
                reads.push(input);return matches;
            }
            if(operation==='in'){
                if(!primitive(input.value)||!Array.isArray(literal)||literal.length>256||literal.some(value=>!primitive(value)||typeof value==='string'&&value.length>256))return null;
                reads.push(input);return literal.includes(input.value);
            }
            // Native JS relational semantics: two strings compare lexically;
            // other qualified primitives compare numerically (undefined -> NaN).
            // Unknown readers never reach this path, so absence is not guessed.
            if(['gt','gte','lt','lte'].includes(operation)){
                if(!primitive(input.value)||!primitive(literal)||typeof literal==='string'&&literal.length>256)return null;
                const lexical=typeof input.value==='string'&&typeof literal==='string';
                const value=lexical?input.value as string:Number(input.value),other=lexical?literal as string:Number(literal);
                reads.push(input);
                return operation==='gt'?value>other:operation==='gte'?value>=other:operation==='lt'?value<other:value<=other;
            }
            if('kind'in input&&input.kind==='scalar'){if(operation!=='exact'||literal!==null&&!['string','boolean','number'].includes(typeof literal))return null;reads.push(input);return input.value===literal;}
            if(operation!=='exact'||typeof input.value!=='number'
                ||literal!==null&&!['string','boolean','number'].includes(typeof literal)||typeof literal==='number'&&!Number.isFinite(literal))return null;
            reads.push(input);
            return input.value===literal;
        }
        if(!data||Object.keys(data).some(key=>key!=='o'&&key!=='v')||!Object.hasOwn(data,'o')||!Object.hasOwn(data,'v')||typeof data.o!=='string')return null;
        if(data.o==='NOT'){const child=node(data.v,depth+1,reader);return child===null?null:!child;}
        if(!['AND','NAND','OR','NOR','XOR'].includes(data.o)||!Array.isArray(data.v))return null;
        const children=data.v.map(child=>node(child,depth+1,reader));
        if(children.some(child=>child===null))return null;
        switch(data.o){
            case 'AND':return children.every(Boolean);
            case 'NAND':return !children.every(Boolean);
            case 'OR':return children.some(Boolean);
            case 'NOR':return !children.some(Boolean);
            case 'XOR':return children.filter(Boolean).length%2===1;
            default:return null;
        }
    }
    const root=record(tree);
    let matches:boolean|null;
    if(Array.isArray(tree)){
        const values=tree.map(value=>node(value,0));matches=values.some(value=>value===null)?null:values.every(Boolean);
    }else if(root&&Object.keys(root).length===0)matches=true;
    else matches=node(tree,0);
    const configured=reads.some(read=>read.origin==='configured-roll'),initial=reads.some(read=>read.origin!=='configured-roll');
    const phase=configured?initial?'mixed' as const:'configured-roll' as const:'initial' as const;
    return matches===null?unavailable:{status:'ready',origin:raw===undefined?'default':'source',definition,matches,...(reads.length?{phase,reads}:{})};
}
