import type {RuleCell, RuleSection} from '../model';

/** Format already-evaluated action cells. No raw activity fields or formula evaluation. */
export function summarizeActivities(sections:readonly RuleSection[]|undefined):Pick<RuleCell,'value'|'state'|'note'> {
    if (!sections) return {value:null,state:'pending',note:'Activity results are unavailable.'};
    if (!sections.length) return {value:'No activities',state:'source'};
    const rows:string[]=[],issues:string[]=[];
    for (const section of sections) {
        const cells=section.cells.filter(cell=>cell.summary && cell.id!=='activation' && cell.id!=='targets' && !cell.edit);
        for (const cell of cells) if(cell.state==='pending' || cell.state==='missing') issues.push(cell.note ?? `${section.title}: ${cell.label} needs review.`);
        rows.push(`${section.title}: ${cells.length ? cells.map(cell=>`${cell.label.replace(/ \(base\)/g,'')}: ${cell.value ?? 'Needs review'}`).join(', ') : 'See Actions'}`);
    }
    return {value:rows.join('; '),state:issues.length?'pending':'calculated',
        note:issues.length?[...new Set(issues)].join(' '):'Same results as Actions. Select rolls, modes and resource costs there.'};
}
