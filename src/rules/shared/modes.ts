import type {EffectModeState} from '../../logic/preparation/mode-effects';
import type { RulesContext } from './context';
import { pathValue } from './source';
import { sourceD20Mode } from '../../logic/preparation/d20-configuration';

/** Preserve contribution counts across scopes; reducing each scope first loses cancellation. */
export function resolveModes(context: RulesContext, paths: string[], extra: number[] = [], purpose: 'roll' | 'passive' = 'roll', ruleMode?: EffectModeState): -1 | 0 | 1 | null {
    const scopes = paths.map(path => ({ path, value: pathValue(context.actor, `system.${path}`), effectMode: context.modeStates?.[`system.${path}.mode`] }));
    const result = sourceD20Mode([...(ruleMode ? [{path:'applied-rules',value:{},effectMode:ruleMode}] : []), ...scopes, ...extra.map((mode, i) => ({ path: `condition-${i}`, value: { mode }, effectMode: undefined }))], false, purpose);
    return result.reason ? null : result.mode ?? null;
}
