import type {CharacterRulesModel,RuleCell} from '../model';

/** The same server-rebuilt cells back ordinary and selected-weapon roll keys. */
export function catalogRollCells(model:CharacterRulesModel|undefined):RuleCell[] {
    return model?.groups.flatMap(group=>group.sections).flatMap(section=>[
        ...section.cells,...(section.weaponSpell?.unavailable?[]:section.weaponSpell?.targets.flatMap(target=>target.unavailable?[]:target.cells)??[]),
    ])??[];
}
