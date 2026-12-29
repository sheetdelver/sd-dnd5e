import type {RuleCell} from '../../model';
import {number, record, text} from '../../shared/source';
import {convertWeight606} from '../../../logic/preparation/physical';

export interface ContainerContents {contents: number; count: number; units: string}
const units = new Set(['lb', 'kg', 'tn', 'Mg']);
const rounded = (value: number) => Math.round(value * 100) / 100;

/** Native6.1.2 ContainerData.computeCapacity: count takes priority over weight.
 * Contents are supplied by the shared physical tree, including nested items.
 */
export function containerCells(source: unknown, contents: ContainerContents | null, defaultUnits: string | null): RuleCell[] {
    if (!contents) return [{id:'container-capacity', label:'Container capacity', state:'pending', value:null,
        note:'Contents, weight settings or item effects need interpretation.'}];
    const data = record(record(source).system), capacity = record(data.capacity), weight = record(capacity.weight);
    const count = number(capacity.count ?? 0), limit = number(weight.value ?? 0), unit = text(weight.units) ?? defaultUnits;
    const cells: RuleCell[] = [
        {id:'contents-count', label:'Items inside', state:'calculated', value:contents.count, note:'Includes quantities in nested containers.'},
        {id:'contents-weight', label:'Contents weight', state:'calculated', value:`${rounded(contents.contents)} ${contents.units}`,
            note:'Includes enabled currency weight; excludes this container’s own weight.'},
    ];
    if (count === null || !Number.isSafeInteger(count) || count < 0 || limit === null || limit < 0 || !unit || !units.has(unit)) {
        cells.push({id:'container-capacity', label:'Container capacity', state:'pending', value:null, note:'The configured capacity needs interpretation.'});
        return cells;
    }
    const maximum = count || limit, amount = count ? contents.count : limit ? convertWeight606(contents.contents, contents.units, unit) : 0;
    const label = count ? 'items' : unit;
    cells.push({id:'container-capacity', label:'Container capacity', state:'calculated',
        value:maximum ? `${rounded(amount)} / ${rounded(maximum)} ${label}` : 'No configured limit',
        note:'Native count limits take precedence over weight limits. Volume does not determine native capacity.'});
    if (maximum) cells.push({id:'container-load', label:'Capacity used', state:'calculated',
        value:`${rounded(Math.min(100, amount / maximum * 100))}%`,
        note:amount > maximum ? `Over capacity by ${rounded(amount - maximum)} ${label}.` : 'Capacity is informational; it does not move or discard items.'});
    return cells;
}
