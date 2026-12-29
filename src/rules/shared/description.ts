import type { RuleGroup, RuleSection } from '../model';

const escape = (value: string) => value.replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]!));
const display = (value: string) => escape(value);

/** Bounded textual enrichment. Existing action descriptors supply roll previews;
 * this never evaluates markup, executes a macro or fetches a linked document.
 * SDK sanitization is still mandatory at the rendering boundary. */
export function readableDescription(html: string, section: RuleSection): {html:string; references:boolean} {
    let references=false;
    const actions=section.ruleId.startsWith('activities/')?[section]:section.related ?? [];
    const inline = (raw:string,command:string,config:string,label?:string) => {
        if(label)return display(label);
        const kind=command.toLowerCase().replace(/^\//,'');
        const requested=/\bactivity=([^\s]+)/.exec(config)?.[1]?.replace(/^"|"$/g,'');
        const candidates=requested?actions.filter(action=>action.activityId===requested):actions;
        // Explicit formulas/options are not silently replaced with the default roll.
        const plain=config.trim().replace(/\b(?:extended|format=extended|activity=(?:"[^"]*"|\S+))\b/g,'').trim();
        const ids=kind==='attack'?['attack']:kind==='save'?['dc','targets']:['damage','heal','healing'].includes(kind)?['damage-']:[];
        if(!plain&&ids.length){
            const values=candidates.flatMap(action=>action.cells.filter(cell=>ids.some(id=>id.endsWith('-')?cell.id.startsWith(id):cell.id===id)).map(cell=>`${candidates.length>1?`${action.title}: `:''}${cell.state==='pending'||cell.state==='missing'?'Needs review':`${cell.format==='signed'&&typeof cell.value==='number'&&cell.value>=0?'+':''}${cell.displayValue??cell.value??'—'}`}`));
            if(values.length)return display(`${kind === 'attack' ? 'Attack' : kind === 'save' ? 'Save DC / ability' : kind === 'damage' ? 'Damage' : 'Healing'} ${values.join('; ')}`);
        }
        if(kind==='language')return display(config.trim());
        references=true;
        return display(`${kind[0]?.toUpperCase() ?? ''}${kind.slice(1)}${config.trim()?`: ${config.trim()}`:''} (see ${ids.length?'Actions':'Foundry'})`);
    };
    // Touch text nodes only; attributes/URLs stay intact for the SDK sanitizer.
    const result=html.split(/(<(?:"[^"]*"|'[^']*'|[^'">])*?>)/g).map(part=>part.startsWith('<')?part:part
        .replace(/\[\[(\/?[a-z]+)([^\]]*)\]\](?:\{([^}]+)\})?/gi,inline)
        .replace(/\[\[([^\]]+)\]\](?:\{([^}]+)\})?/g,(_raw,formula,label)=>display(label??`Roll ${formula}`))
        .replace(/(?:@|&(?:amp;)?)(UUID|Embed|Reference|Compendium)\[([^\]]+)\](?:\{([^}]+)\})?/gi,(_raw,kind,reference,label)=>{
            references=true;
            const name=label??(kind.toLowerCase()==='reference'?reference.split(/\s/)[0]:'Linked content');
            return display(`${name} (in Foundry)`);
        })).join('');
    return {html:result,references};
}

export function attachReadableDescriptions(groups: RuleGroup[]): void {
    for(const group of groups)for(const section of group.sections){
        if(!section.description)continue;
        const result=readableDescription(section.description,section);
        section.description=result.html;
        if(result.references)section.descriptionNotice='Some inline references need Foundry. Available rolls and item actions are in Actions; no description link executes automatically.';
    }
}
