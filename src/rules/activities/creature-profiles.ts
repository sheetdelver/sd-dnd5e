import {executionLevel} from '../shared/level';
import {executionExpressions} from '../shared/phase-values';
import type {RuleCell} from '../model';
import type {RulesContext} from '../shared/context';
import {number,record,text} from '../shared/source';
import {boundFormula,simpleRollFormula} from './formulas';
import {deterministicFormula606 as formula} from '../../logic/preparation/deterministic-formula';

const BONUSES:Record<string,string>={ac:'Armor Class bonus',hd:'Hit dice bonus',hp:'Hit point bonus',attackDamage:'Attack damage bonus',saveDamage:'Save damage bonus',healing:'Healing bonus'};
const SIZE:Record<string,string>={tiny:'Tiny',sm:'Small',med:'Medium',lg:'Large',huge:'Huge',grg:'Gargantuan'};
const label=(value:string)=>SIZE[value]??value.replace(/(^|[-_ ])\w/g,part=>part.toUpperCase()).replace(/[-_]/g,' ');

/** Native6.1.2 Summon/Transform availableProfiles and configured formulas.
 * This reads only authorized owning-item data. It neither resolves an external
 * creature nor treats its missing prepared statistics as zero. */
export function creatureProfileCells(context:RulesContext,item:Record<string,unknown>,activity:Record<string,unknown>,bindings:Record<string,number>):RuleCell[]{
    const summon=activity.type==='summon',transform=activity.type==='transform';
    if(!summon&&!transform)return [];
    const settings=record(activity[summon?'summon':'transform']),mode=text(settings.mode)??(summon?'':'cr');
    const cells:RuleCell[]=[];
    const add=(id:string,title:string,value:RuleCell['value'],note?:string,unresolved=false)=>cells.push({id:`creature-${id}`,label:title,value,state:value===null||unresolved?'pending':'source',note});
    add('mode',summon?'Summoning':'Transformation',mode==='cr'?'Choose by challenge rating':mode==='form'?'Configured forms':mode===''?'Specific creature':null);
    const identifier=text(record(activity.visibility).identifier),spellLevel=number(record(item.system).level);
    const level=item.type==='spell'&&spellLevel!==null&&spellLevel>0?bindings['item.level']??spellLevel
        :identifier?context.bindings[`classes.${identifier}.levels`]:executionLevel(context);
    const profiles=mode==='form'?activity.effects:activity.profiles;
    if(!Array.isArray(profiles)){add('profiles','Available profiles',null,'The activity profiles are unavailable.');return cells;}
    const expression=(raw:unknown,defaultValue:string|null=null)=>{
        const source=raw==null||raw===''?defaultValue:typeof raw==='number'?String(raw):text(raw);
        return source===null?null:boundFormula(source,bindings,executionExpressions(context));
    };
    const names=(raw:unknown):string|null=>raw===undefined?'':Array.isArray(raw)&&raw.every(v=>typeof v==='string')?raw.map(label).join(', '):null;
    let shown=0,unknown=false;
    for(const [index,raw]of profiles.entries()){
        const profile=record(raw),bounds=record(profile.level),min=number(bounds.min),max=number(bounds.max);
        if(['min','max'].some(key=>bounds[key]!=null&&bounds[key]!==''&&number(bounds[key])===null)){unknown=true;add(`profile-${index}`,'Profile eligibility',null,'Profile level bounds are malformed.');continue;}
        if((min!==null||max!==null)&&level==null){unknown=true;add(`profile-${index}`,'Profile eligibility',null,'The relevant class, character or spell level is unavailable.');continue;}
        if(level!=null&&(min!==null&&level<min||max!==null&&level>max))continue;
        shown++;
        const parts:string[]=[],title=text(profile.name)??`Profile ${index+1}`;
        if(mode==='form'){
            const effects=Array.isArray(item.effects)?item.effects.map(record):[];
            const effect=effects.find(e=>e._id===profile._id);
            add(`profile-${index}`,title,effect&&!record(effect.system).isConcealed?text(effect.name)??'Unnamed form':null,'Change form reviews permanent forms on this character. Timed forms and creature replacement remain in Foundry.');
            continue;
        }
        if(summon){
            const count=expression(profile.count,'1');
            parts.push(count!==null&&simpleRollFormula(count)?`Count: ${count}`:'Count unresolved');
        }
        if(mode==='cr'){
            const cr=expression(profile.cr,transform?null:'0'),maximum=cr===null?null:formula(cr,{});
            parts.push(maximum===null?transform&&profile.cr===''?'No CR limit':'CR limit unresolved':`Maximum CR: ${maximum}`);
        }
        const restrictions=[['types','Types'],...(transform?[['sizes','Sizes'],['movement','Excluded movement']]:[])];
        for(const [key,title]of restrictions){const value=names(profile[key]);if(value===null)parts.push(`${title} unresolved`);else if(value)parts.push(`${title}: ${value}`);}
        add(`profile-${index}`,title,parts.join(' · ')||'Specific creature',text(profile.uuid)?`Configured creature: ${profile.uuid}. Creature statistics and application require Foundry.`:'Creature selection and application require Foundry.',parts.some(part=>part.includes('unresolved')));
    }
    if(!shown&&!unknown)add('none','Available profiles','None at this level');
    if(summon){
        for(const [key,title]of Object.entries(BONUSES)){
            const raw=record(activity.bonuses)[key];if(raw==null||raw==='')continue;
            const value=expression(raw);
            add(`bonus-${key}`,title,value!==null&&simpleRollFormula(value)?value:null,value===null?'This bonus needs unavailable creature or formula context.':'Configured bonus; not an applied creature statistic.');
        }
        if(activity.tempHP!=null&&activity.tempHP!==''){
            const value=expression(activity.tempHP);
            add('temporary-hp','Temporary HP',value!==null&&simpleRollFormula(value)?value:null,'Configured amount; not applied to a creature.');
        }
        for(const [key,title]of [['creatureSizes','Creature size choices'],['creatureTypes','Creature type choices']]){
            const value=names(activity[key]);if(value!=='' )add(key,title,value);
        }
        const match=record(activity.match),matched=['attacks','saves','proficiency'].filter(key=>match[key]===true);
        if(matched.length)add('match','Match summoner',matched.map(label).join(', '),'Target creature context is required to calculate the resulting statistics.');
        for(const [key,title]of [['attack','Matched attack modifier'],['save','Matched save DC']]){
            if(record(activity.match)[key==='attack'?'attacks':'saves']!==true)continue;
            const raw=record(activity.flat)[key];if(raw==null)continue;
            add(`match-${key}`,title,number(raw),'Configured override for the summoned creature; not applied to a creature.');
        }
    }
    return cells;
}
