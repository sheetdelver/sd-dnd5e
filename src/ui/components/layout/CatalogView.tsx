'use client';
import {FormDialog} from '../shared/FormControl';
import type {FormChoice} from '../../../rules/activities/forms';
import {sheetActionSections,isPlayableActivity} from '../../../rules/shared/presentation';

import WeaponSpellControl from '../shared/WeaponSpellControl';
import {ActivityEffectControl,EffectDialog,PaidActivityContext} from '../shared/ActivityEffectControl';
import {FormControl} from '../shared/FormControl';
import React, { useEffect, useContext, useLayoutEffect, useRef, useState } from 'react';
import {SDKContext} from '@sheet-delver/sdk/react';
import {useSheet} from '../shared/SheetContext';
import UseFollowThrough from '../shared/UseFollowThrough';
import type {UseFollowThrough as UsePlan} from '../../../rules/activities/use-follow-through';
import { resolveImage, processHtmlContent } from '@sheet-delver/sdk';
import type { CharacterRulesModel, RuleCell, RuleGroup, RuleSection, RuleRoll, RuleEdit, RuleFormula, RuleConsumption, RuleResponse } from '../../../rules/model';
import { useSheetSetting } from '../shared/useSheetSetting';
import { ABILITY_KEYS, ABILITY_FULL_NAME } from '../shared/abilityNames';
import ProficiencyIndicator from '../shared/ProficiencyIndicator';
import CatalogEditModal from '../modals/CatalogEditModal';
import RollModal from '../modals/RollModal';
import { formulaRoll } from '../../../rules/activities/formulas';
import { rollFormula, selectedRollCheck, rollAvailable } from '../../../rules/shared/rolls';
import ThemeModal from '../modals/ThemeModal';
import { useAppearancePreference } from '../../settings/appearance';
import DeathSaveControl from '../shared/DeathSaveControl';
import ActivityResponseControl from '../shared/ActivityResponseControl';
import HitDieControl from '../shared/HitDieControl';
import CatalogConsumptionModal from '../modals/CatalogConsumptionModal';
import CatalogDamageModal from '../modals/CatalogDamageModal';
import CatalogRecoveryModal from '../modals/CatalogRecoveryModal';
import type {EnchantmentChoice} from '../../../rules/activities/enchantment';
import CatalogEnchantmentModal from '../modals/CatalogEnchantmentModal';
import type {SpellCacheChoice} from '../../../rules/activities/spell-cache';
import CatalogSpellCacheModal from '../modals/CatalogSpellCacheModal';
import CatalogInventoryModal from '../modals/CatalogInventoryModal';
import CatalogNarrative from './CatalogNarrative';
import CatalogInventory from './CatalogInventory';
import CatalogSpells from './CatalogSpells';
import {ACTION_FILTERS, FEATURE_FILTERS, type SheetFilter} from '../../../rules/shared/section-filters';
import CatalogSectionList from './CatalogSectionList';
import CatalogDetailModal from './CatalogDetailModal';
import {DeveloperOnly,useDiagnosticText} from '../shared/DeveloperDiagnostics';
import BaseModal from '../shared/BaseModal';
import { sheetHealthPresentation, conditionPreview } from '../../../rules/shared/presentation';

/** Formatting only. Rules and availability come from the shared model. */
function Value({ cell, signed = false }: { cell?: RuleCell; signed?: boolean }) {
    if (!cell || cell.state === 'pending') return <span className="dnd-rules-stub">Unavailable</span>;
    if (cell.state === 'missing') return <span className="dnd-rules-muted">Not recorded</span>;
    if (cell.displayValue !== undefined) return <>{cell.displayValue}</>;
    if (typeof cell.value === 'boolean') return <>{cell.value ? 'Yes' : 'No'}</>;
    return <>{(signed || cell.format === 'signed') && typeof cell.value === 'number' && cell.value >= 0 ? '+' : ''}{cell.value}</>;
}

type CellActions = { onEnchant?: (value: EnchantmentChoice) => void; onSpellCache?: (value: SpellCacheChoice) => void; onConsume?: (value: RuleConsumption) => void; onFormula?: (roll: RuleFormula) => void; onRoll?: (roll: RuleRoll) => void; onEdit?: (edit: RuleEdit) => void };
function CellValue({ cell, signed, onRoll, onEdit, onFormula }: CellActions & { cell?: RuleCell; signed?: boolean }) {
    const diagnosticText=useDiagnosticText();
    if (onRoll && cell?.roll?.operation==='death-save') return <DeathSaveControl roll={cell.roll}><Value cell={cell} signed={signed}/></DeathSaveControl>;
    if (onRoll && cell?.roll) return <button type="button" className="dnd-catalog-roll" disabled={!rollAvailable(cell)} title={diagnosticText(cell.roll.check.unavailableReason) ?? cell.roll.label} aria-label={`Roll ${cell.roll.label}`} onClick={() => onRoll(cell.roll!)}><Value cell={cell} signed={signed}/></button>;
    if (onFormula && cell?.formulaRoll) return <button type="button" className="dnd-catalog-roll" aria-label={`Roll ${cell.formulaRoll.label}`} onClick={() => onFormula(cell.formulaRoll!)}><Value cell={cell}/></button>;
    if (onEdit && cell?.hitDie) return <>{cell.edit?<button type="button" className="dnd-catalog-roll" aria-label={`Edit ${cell.edit.label}`} onClick={() => onEdit(cell.edit!)}><Value cell={cell} signed={signed}/></button>:<Value cell={cell} signed={signed}/>} <HitDieControl value={cell.hitDie}/></>;
    if (onEdit && cell?.edit) return <button type="button" className="dnd-catalog-roll" aria-label={`Edit ${cell.edit.label}`} onClick={() => onEdit(cell.edit!)}><Value cell={cell} signed={signed}/></button>;
    return <Value cell={cell} signed={signed}/>;
}

function SectionActions({ section, onEnchant, onSpellCache, onConsume, onRoll, onFormula }: CellActions & { section: RuleSection }) {
    const diagnosticText=useDiagnosticText();
    if(!isPlayableActivity(section))return null;
    return <>
                {section.effectApplication && onConsume && <ActivityEffectControl choice={section.effectApplication}/>}
                {section.form && onConsume && <FormControl choice={section.form}/>}
                {section.response && onConsume && <ActivityResponseControl choice={section.response}/>}
                {section.weaponSpell && onRoll && onFormula && <WeaponSpellControl choice={section.weaponSpell} renderCell={cell=><CellValue cell={cell} onRoll={onRoll} onFormula={onFormula}/>}/> }
                {!section.weaponSpell && section.enchantment && onEnchant && <button type="button" className="dnd-catalog-roll" onClick={() => onEnchant(section.enchantment!)}>Item enchantment</button>}
                {section.spellCache && onSpellCache && <button type="button" className="dnd-catalog-roll" disabled={!!section.spellCache.unavailable} title={diagnosticText(section.spellCache.unavailable)} onClick={() => onSpellCache(section.spellCache!)}>{section.spellCache.replacement ? 'Replace spell' : section.spellCache.needsRefresh ? 'Refresh spell' : section.spellCache.cached ? 'View spell' : 'Add to spells'}</button>}
                {section.spellCache?.unavailable && <p className="dnd-rules-muted">{diagnosticText(section.spellCache.unavailable)}</p>}
                {section.consumption && !section.consumption.application && !(section.form&&!section.form.unavailable&&section.form.profiles.some(row=>!row.unavailable)) && !(section.enchantment&&!section.enchantment.unavailable&&section.enchantment.profiles.some(row=>!row.unavailable)) && !section.weaponSpell && !section.spellCache && onConsume && <button type="button" className="dnd-catalog-roll" onClick={() => onConsume(section.consumption!)}>{section.consumption.quick?.label??(section.consumption.requiresSlot?'Cast':'Use')}</button>}
    </>;
}

export function CatalogGroup({ group, onRoll, onEdit, onFormula, onConsume, onEnchant, onSpellCache, foundryUrl, descriptionOpen = false }: CellActions & { group: RuleGroup; foundryUrl?: string; descriptionOpen?: boolean }) {
    const diagnosticText=useDiagnosticText();
    const rows = (cells: RuleCell[], compact = false) => <dl>{cells.map(cell => <div key={cell.id} className={`dnd-rules-cell dnd-rules-${cell.state}`} title={compact ? diagnosticText(cell.note) : undefined}>
        <dt>{cell.label}{cell.detail && <span className="dnd-check-detail">{cell.detail}</span>}</dt><dd><CellValue cell={cell} onRoll={onRoll} onEdit={onEdit} onFormula={onFormula}/></dd>
        {cell.note && (!compact || cell.state === 'pending') && <small>{diagnosticText(cell.note)}</small>}
    </div>)}</dl>;
    return <div className="dnd-rules-grid">
        {!group.sections.length && <p className="dnd-rules-empty">No {group.title.toLowerCase()} recorded.</p>}
        {group.sections.map(section => {
            const compact = section.presentation === 'compact';
            const primary = compact ? section.cells.filter(cell => cell.summary) : section.cells.filter((cell, index) => index < 2 || cell.edit || cell.roll || cell.formulaRoll);
            const secondary = section.cells.filter(cell => !primary.includes(cell));
            return <section key={section.id} className="dnd-rules-card block-card" data-rule={section.ruleId}>
                <h2 className="block-heading">{section.img && <img className="dnd-catalog-icon" src={resolveImage(section.img, foundryUrl)} alt=""/>}{section.title}</h2>
                {section.description && <details open={descriptionOpen} className="dnd-catalog-description"><summary>Description</summary><div dangerouslySetInnerHTML={{ __html: processHtmlContent(section.description, foundryUrl ?? '') }}/></details>}
                {rows(primary, true)}
                <SectionActions section={section} onEnchant={onEnchant} onSpellCache={onSpellCache} onConsume={onConsume}/>
                <details className="dnd-rules-reference"><summary>Details</summary>
                    {rows(secondary)}<DeveloperOnly><code>{section.ruleId}</code></DeveloperOnly>
                </details>
            </section>;
        })}
    </div>;
}

/** Compact sheet rows consume the same section cells used by detailed inspection. */
function CheckRows({ section, title, onRoll, onEdit }: CellActions & { section?: RuleSection; title: string }) {
    const diagnosticText=useDiagnosticText();
    const saves = section?.ruleId === 'character/saves';
    const checks = saves || section?.ruleId === 'character/skills' || section?.ruleId === 'character/tools';
    return <section className={`block-card dnd-check-block${saves ? ' dnd-save-block' : ''}`}>
        <h2 className="block-heading">{title}</h2>
        {!section ? <span className="dnd-rules-stub">Unavailable</span> : !section.cells.length ? <p className="dnd-rules-muted">None recorded</p>
            : <dl>{section.cells.map(cell => <div key={cell.id} className="dnd-check-row" title={[cell.detail, diagnosticText(cell.note)].filter(Boolean).join(' · ')}>
                <dt>{checks && <ProficiencyIndicator value={cell.checkContext?.training} label={`${cell.label} training`} unavailableDescription={diagnosticText(cell.note) ?? 'Training is unavailable.'}/>}
                    {checks && !saves && <abbr title={ABILITY_FULL_NAME[cell.checkContext?.ability ?? '']}>{cell.checkContext?.ability?.toUpperCase()}</abbr>}
                    <span>{saves ? cell.id.toUpperCase() : cell.label}</span>
                    {!checks && cell.detail && <small>{cell.detail}</small>}</dt>
                <dd><CellValue cell={cell} onRoll={onRoll} onEdit={onEdit}/></dd>
            </div>)}</dl>}
    </section>;
}

const TABS = [
    ['overview', 'Overview'], ['actions', 'Actions'], ['spells', 'Spells'], ['inventory', 'Inventory'],
    ['features', 'Features & Traits'], ['background', 'Background'], ['notes', 'Notes'], ['effects', 'Effects'],
] as const;
const MOBILE_TABS = TABS;

/** Restores the established sheet composition; never reads Actor source or computes rules. */
export default function CatalogView({ model, foundryUrl, onRoll, onEdit, isOwner = false, registerBottomNavigation }: { registerBottomNavigation?: (element: HTMLElement) => () => void; model: CharacterRulesModel; foundryUrl?: string; isOwner?: boolean; onEdit?: (edit: RuleEdit, value: string | number | boolean) => Promise<void>; onRoll?: (type: string, key: string, options?: Record<string, unknown>) => Promise<void> }) {
    const diagnosticText=useDiagnosticText();
    const sdk=useContext(SDKContext),{actor}=useSheet();
    const useScope=JSON.stringify([actor?.derived?.lifecycle?.identity,actor?._id,sdk?.currentUser?.id]);
    const [used,setUsed]=useState<{operationId:string;plan:UsePlan;scope:string}>();
    useEffect(()=>{setUsed(undefined);setEffectUse(undefined);setFormUse(undefined);setEnchantment(undefined);},[useScope,sdk?.isConnected,isOwner]);
    const [inspectedId, setInspectedId] = useState<string>();
    const [checksOpen, setChecksOpen] = useState(false);
    const bottomNavigation = useRef<HTMLElement>(null);
    useLayoutEffect(() => {
        if (bottomNavigation.current && typeof registerBottomNavigation === 'function') return registerBottomNavigation(bottomNavigation.current);
    }, [registerBottomNavigation]);
    const [inventoryOpen,setInventoryOpen]=useState(false);
    const [effectUse,setEffectUse]=useState<RuleResponse>();
    const [formUse,setFormUse]=useState<FormChoice>();
    const [consumption, setConsumption] = useState<RuleConsumption>();
    const [quickCast, setQuickCast] = useState(false);
    const [castMessage, setCastMessage] = useState('');
    const chooseApplication=(value:RuleConsumption)=>{
        const sections=model.groups.flatMap(group=>group.sections.flatMap(section=>[section,...(section.related??[])]));
        const section=sections.find(row=>row.itemId===value.itemId&&row.activityId===value.activityId);
        if(section?.form&&!section.form.unavailable&&section.form.profiles.some(row=>!row.unavailable)){setFormUse(section.form);return true;}
        if(section?.enchantment&&!section.enchantment.unavailable&&section.enchantment.profiles.some(row=>!row.unavailable)){setEnchantment(section.enchantment);return true;}
        if(value.application){setEffectUse(value.application);return true;}
        return false;
    };
    const chooseConsumption = isOwner ? (value: RuleConsumption) => { if(chooseApplication(value))return; setQuickCast(false); setConsumption(value); } : undefined;
    const castSpell = isOwner ? (value: RuleConsumption) => { if(chooseApplication(value))return; setCastMessage(''); setQuickCast(true); setConsumption(value); } : undefined;
    const [enchantment, setEnchantment] = useState<EnchantmentChoice>();
    const chooseEnchantment = isOwner ? setEnchantment : undefined;
    const [spellCache, setSpellCache] = useState<SpellCacheChoice>();
    const chooseSpellCache = isOwner ? (choice: SpellCacheChoice) => {if (choice.cached && !choice.needsRefresh) setSelected('spells'); else setSpellCache(choice);} : undefined;
    const [damageType,setDamageType]=useState<'healing' | 'untyped'>();
    const [restType, setRestType] = useState<'short' | 'long'>();
    const [activeFormula, setActiveFormula] = useState<RuleFormula>();
    const chooseFormula = isOwner && onRoll ? setActiveFormula : undefined;
    const [activeEdit, setActiveEdit] = useState<RuleEdit>();
    const chooseEdit = isOwner && onEdit ? setActiveEdit : undefined;
    const [activeRoll, setActiveRoll] = useState<RuleRoll>();
    const chooseRoll = isOwner && onRoll ? setActiveRoll : undefined;
    const [selected, setSelected] = useState<string>('overview');
    const [menuOpen, setMenuOpen] = useState(false);
    const [themeOpen, setThemeOpen] = useState(false);
    const [theme] = useSheetSetting<string>('theme', 'paladin');
    const appearance = useAppearancePreference();
    const group = (id: string): RuleGroup => model.groups.find(entry => entry.id === id) ?? { id, title: id, sections: [] };
    const overview = group('overview');
    const calculated = (model.calculation?.appliedEffects ?? 0) > 0 || (model.calculation?.appliedConditions ?? 0) > 0;
    const basis = calculated ? 'calculated' : 'base';
    const section = (id: string) => overview.sections.find(entry => entry.ruleId === `character/${id}`);
    const cell = (sectionId: string, id: string) => section(sectionId)?.cells.find(entry => entry.id === id);
    const select = (id: string) => { setSelected(id); setMenuOpen(false); };
    const actions: CellActions = {onEnchant:chooseEnchantment, onSpellCache:chooseSpellCache, onConsume:chooseConsumption, onFormula:chooseFormula, onEdit:chooseEdit, onRoll:chooseRoll};
    const renderCell = (value: RuleCell) => <CellValue cell={value} {...actions}/>;
    const renderActions = (value: RuleSection) => <SectionActions section={value} {...actions}/>;
    const healthDisplay = sheetHealthPresentation(model.groups);
    const inspected = section(inspectedId ?? '');
    const renderList = (entry: RuleGroup, searchable = true, grouped = true, filters?: readonly SheetFilter[]) => <CatalogSectionList filters={filters} key={entry.id} group={entry} foundryUrl={foundryUrl} searchable={searchable} grouped={grouped}
        renderCell={renderCell} renderActions={renderActions}/>;
    const renderSections = (id: string, title: string, sections: (RuleSection | undefined)[], searchable = false, grouped = false) =>
        renderList({id,title,sections:sections.filter((entry): entry is RuleSection => !!entry)},searchable,grouped);
    const block = (title: string, source: RuleCell | undefined, signed = false) => <section className="block-card dnd-sheet-stat" data-stat={title.toLowerCase().replaceAll(' ', '-')} title={source?.note}>
        <strong><CellValue cell={source} signed={signed} onRoll={chooseRoll} onEdit={chooseEdit}/></strong><h2 className="block-heading">{title}</h2>
    </section>;
    const abilities = <section aria-label="Ability scores" className="dnd-sheet-abilities">
        {ABILITY_KEYS.map(key => <div className="block-card dnd-sheet-ability" key={key}>
            <h2>{ABILITY_FULL_NAME[key]}</h2>
            <strong aria-label={`${ABILITY_FULL_NAME[key]} ${basis} modifier`}><button type="button" className="dnd-catalog-roll" disabled={!chooseRoll || !rollAvailable(cell('abilities', `${key}-mod`))} aria-label={`Roll ${ABILITY_FULL_NAME[key]} Check`} title={diagnosticText(cell('abilities', `${key}-mod`)?.roll?.check.unavailableReason)} onClick={() => chooseRoll?.(cell('abilities', `${key}-mod`)!.roll!)}><Value cell={cell('abilities', `${key}-mod`)} signed/></button></strong>
            <span aria-label={`${ABILITY_FULL_NAME[key]} ${basis} score`}><Value cell={cell('abilities', key)}/></span>
        </div>)}
    </section>;
    const summary = <div className="dnd-sheet-summary">
        {block('Proficiency', cell('checks', 'baseProficiency'), true)}
        {block('Speed', cell('defenses', 'baseSpeed'))}
        {block('Inspiration', cell('identity', 'inspiration'))}
        <section className="block-card dnd-sheet-hp dnd-hp-panel" aria-label="Hit points">
            <div className="dnd-hp-main">
                <div className="dnd-hp-adjust"><button type="button" disabled={!isOwner} onClick={() => setDamageType('healing')}>Heal</button><button type="button" disabled={!isOwner} onClick={() => setDamageType('untyped')}>Damage</button></div>
                <div className="dnd-hp-values"><dl>
                    <div><dt>Current</dt><dd><CellValue cell={cell('health', 'hp')} onEdit={chooseEdit}/></dd></div>
                    <div><dt>Max</dt><dd><button type="button" className="dnd-hp-max" aria-label="View hit point details" onClick={() => setInspectedId('health')}><Value cell={cell('health', 'max')}/></button></dd></div>
                    <div><dt>Temp</dt><dd><CellValue cell={cell('health', 'temp')} onEdit={chooseEdit}/></dd></div>
                </dl><h2 className="block-heading">Hit points</h2></div>
            </div>
            {healthDisplay.deathSaves && <div className="dnd-hp-death" aria-label="Death saves"><strong>Death saves</strong><dl>{healthDisplay.deathSaves.cells.map(value => <div key={value.id}><dt>{value.label}</dt><dd>{renderCell(value)}</dd></div>)}</dl></div>}
        </section>
    </div>;
    const inspectBlock = (id: string, title: string) => {
        const source = section(id), shown = id === 'conditions' ? conditionPreview(source) : source?.cells.filter(cell => cell.state !== 'missing') ?? [];
        return <button type="button" className="block-card dnd-sheet-inspect" onClick={() => setInspectedId(id)} disabled={!source} aria-label={`View ${title.toLowerCase()}`}>
            <h2 className="block-heading">{title}</h2>
            <span className="dnd-sheet-inspect-preview">{shown.length ? shown.slice(0, 2).map(cell => <span key={cell.id}>{cell.label}: <Value cell={cell}/>{id === 'conditions' && cell.detail && ` · ${cell.detail}`}</span>) : id === 'conditions' ? 'No active conditions recorded' : 'None recorded'}</span>
            <span>{id === 'conditions' ? 'View all conditions' : shown.length > 2 ? `View all ${shown.length}` : 'View details'} <span aria-hidden="true">›</span></span>
        </button>;
    };
    const defenses = <div className="dnd-sheet-defense-row">
        {block('Initiative', cell('defenses', 'baseInitiative'), true)}
        {block('Armor class', cell('defenses', 'baseAC'))}
        {inspectBlock('traits', 'Defenses')}
        {inspectBlock('conditions', 'Conditions')}
    </div>;
    const side = <>
        <CheckRows onRoll={chooseRoll} section={section('saves')} title="Saving throws"/>
        <CheckRows section={section('passive')} title="Passive senses"/>
        <CheckRows section={section('senses')} title="Senses"/>
        <CheckRows section={section('training')} title="Proficiencies"/>
    </>;
    const skills = <>
        <CheckRows onRoll={chooseRoll} section={section('skills')} title="Skills"/>
        <CheckRows onRoll={chooseRoll} section={section('tools')} title="Tools"/>
    </>;
    const content = (tab: string) => {
        switch (tab) {
            case 'overview': return <div className="dnd-overview-page">
                <div className="dnd-overview-columns"><aside className="dnd-sheet-stack">{side}</aside><section className="dnd-sheet-stack">{skills}</section></div>
            </div>;
            case 'actions': return <>
                <p className="dnd-sheet-footnote">Use an activity to apply its costs and supported effects. Individual roll buttons roll only.</p>{renderList({...group('activities'),title:'Actions',sections:sheetActionSections(group('activities').sections)},true,true,ACTION_FILTERS)}</>;
            case 'spells': return <>{renderSections('spellcasting', 'Spellcasting', overview.sections.filter(entry => entry.ruleId === 'character/casting-class'))}{castMessage && <p className="dnd-sheet-footnote" role="status">{castMessage}</p>}<CatalogSpells group={group('spells')} slots={section('casting-slots')?.cells ?? []} foundryUrl={foundryUrl} renderCell={renderCell} renderActions={renderActions} onCast={castSpell} casting={quickCast ? consumption : undefined} onSlotEdit={isOwner ? onEdit : undefined}/></>;
            case 'inventory': return <CatalogInventory items={group('inventory').sections} currency={section('currency')} carrying={section('carrying')} foundryUrl={foundryUrl}
                onManage={isOwner ? () => setInventoryOpen(true) : undefined}
                renderCell={entry => <CellValue cell={entry} onEdit={chooseEdit} onRoll={chooseRoll} onFormula={chooseFormula}/>}
                renderActions={renderActions}/>;
            case 'features': return renderList({id:'features',title:'Features & Traits',sections:[...group('classes').sections, ...group('species').sections, ...group('features').sections.filter(entry => !entry.ruleId.startsWith('backgrounds/'))]},true,true,FEATURE_FILTERS);
            case 'background': return <CatalogNarrative key="background" kind="background" background={renderSections('background', 'Background', group('features').sections.filter(entry => entry.ruleId.startsWith('backgrounds/')))} entries={(model.narrative ?? []).filter(entry => entry.group !== 'notes')} foundryUrl={foundryUrl} onEdit={isOwner ? onEdit : undefined}/>;
            case 'notes': return <><p className="dnd-sheet-footnote">These notes are saved with the character and shared with readers of its details.</p><CatalogNarrative key="notes" kind="notes" entries={(model.narrative ?? []).filter(entry => entry.group === 'notes')} foundryUrl={foundryUrl} onEdit={isOwner ? onEdit : undefined}/></>;
            default: return <>{renderSections('conditions', 'Conditions', [section('conditions')])}{renderList(group('effects'))}<details className="dnd-sheet-mapping"><summary>Character details</summary>{renderList({...overview,title:'Character reference'},true,false)}</details></>;

        }
    };
    return <PaidActivityContext.Provider value={used?.scope===useScope?{operationId:used.operationId,application:used.plan.application}:undefined}><div className="dnd-rules-sheet dnd-character-sheet" data-theme={theme} data-appearance={appearance.appearance} data-section={selected}>
        <header className="dnd-sheet-header"><div className="dnd-sheet-header-inner">
            {model.img && <img src={resolveImage(model.img, foundryUrl)} alt="" />}
            <div className="dnd-sheet-identity"><div><h1>{model.name}</h1><button type="button" onClick={() => setThemeOpen(true)}>Theme</button></div>
                <p>{[...group('species').sections, ...group('classes').sections].map(entry => entry.title).join(' · ')}
                    {' · '}<span title={cell('identity', 'level')?.label}>Level <Value cell={cell('identity', 'level')}/></span></p>
            </div>
            <div className="dnd-sheet-rest dnd-sheet-header-actions"><button type="button" onClick={() => setChecksOpen(true)}>Checks & saves</button><button type="button" disabled={!isOwner} onClick={() => setRestType('short')}>Short rest</button><button type="button" disabled={!isOwner} onClick={() => setRestType('long')}>Long rest</button></div>
        </div></header>
        <div className="dnd-play-shell">
            <div className="dnd-sheet-top" aria-label="Character statistics">
                <div className="dnd-overview-tiles">{abilities}{summary}</div>
                {defenses}
            </div>
            <nav className="dnd-sheet-tabs dnd-play-tabs" aria-label="Character sections">{TABS.map(([id, title]) => <button type="button" key={id} aria-pressed={selected === id} onClick={() => select(id)}>{title}</button>)}</nav>
            {used&&used.scope===useScope&&isOwner&&sdk?.isConnected&&<UseFollowThrough key={used.operationId} {...used} onClose={()=>setUsed(undefined)}/>}
            <main className="dnd-play-content" aria-label={TABS.find(([id]) => id === selected)?.[1]}>{content(selected)}</main>
            <DeveloperOnly>{!!model.calculation?.issues.length && <details className="dnd-sheet-mapping"><summary>Calculation details · {model.calculation.issues.length} pending rule(s)</summary>
                <ul>{model.calculation.issues.map(issue => <li key={issue}>{issue}</li>)}</ul></details>}</DeveloperOnly>
        </div>
        <nav ref={bottomNavigation} className="dnd-sheet-bottom-nav dnd-play-bottom-nav" aria-label="Mobile character sections">
            <button type="button" aria-pressed={selected === 'overview'} onClick={() => select('overview')}>Overview</button>
            <button type="button" onClick={() => setMenuOpen(true)} aria-expanded={menuOpen} aria-haspopup="dialog">{MOBILE_TABS.find(([id]) => id === selected)?.[1]} ▴</button>
            <button type="button" aria-pressed={selected === 'actions'} onClick={() => select('actions')}>Actions</button>
        </nav>
        {menuOpen && <BaseModal open title="Character sections" onClose={() => setMenuOpen(false)}>
            <nav className="dnd-section-menu" aria-label="Choose character section">{MOBILE_TABS.map(([id, title]) => <button type="button" key={id} aria-pressed={selected === id} onClick={() => select(id)}>{title}</button>)}</nav>
        </BaseModal>}
        {checksOpen && <BaseModal open title="Checks & saves" onClose={() => setChecksOpen(false)} maxWidth={760}>
            <div className="dnd-quick-checks"><div className="dnd-sheet-stack"><CheckRows onRoll={chooseRoll} section={section('abilities') && {...section('abilities')!, cells: section('abilities')!.cells.filter(cell => cell.roll)}} title="Ability checks"/><CheckRows section={healthDisplay.concentration} title="Concentration" onRoll={chooseRoll}/>{side}</div><div className="dnd-sheet-stack">{skills}</div></div>
        </BaseModal>}
        {inspected && <CatalogDetailModal key={inspected.id} section={inspected} foundryUrl={foundryUrl} onClose={() => setInspectedId(undefined)} renderCell={renderCell} renderActions={renderActions}/>}
        {activeFormula && onRoll && <RollModal manualAvailable rollType="catalog-formula" rollKey={activeFormula.key} label={activeFormula.label} subtitle="Roll only · resources remain unchanged" configFields={[...(activeFormula.choices ? [{ ...activeFormula.choices, options: activeFormula.choices.options.map(({value,label,formula}) => ({value,label,disabled:!formula})) }] : []), ...(activeFormula.contexts?.fields ?? []), ...(Object.hasOwn(activeFormula, 'critical') ? [{ key: 'damageMode', label: 'Damage', initialValue: 'normal', options: [{ value: 'normal', label: 'Normal' }, { value: 'critical', label: activeFormula.critical ? 'Critical hit' : 'Critical (not mapped)', disabled: !activeFormula.critical }] }] : [])]} resolveCheck={() => ({ fixed: true })} resolveFormula={options => formulaRoll(activeFormula, options)} onConfirm={options => onRoll('catalog-formula', activeFormula.key, options)} onClose={() => setActiveFormula(undefined)}/>}
        {activeEdit && onEdit && <CatalogEditModal edit={activeEdit} onSave={onEdit} onClose={() => setActiveEdit(undefined)}/>}
        {activeRoll && onRoll && <RollModal manualAvailable rollType="catalog-check" rollKey={activeRoll.key} label={activeRoll.label} subtitle={model.name} preparedDefaultMode={activeRoll.check.sourceMode} resolveFormula={options => rollFormula(activeRoll, options)} configFields={[...(activeRoll.choices ? [{...activeRoll.choices,options:activeRoll.choices.options.map(({value,label})=>({value,label}))}] : []),...(activeRoll.contexts?.fields??[])]} resolveCheck={options => selectedRollCheck(activeRoll,options)} onConfirm={options => onRoll('catalog-check', activeRoll.key, options)} onClose={() => setActiveRoll(undefined)}/>}
        {enchantment && <CatalogEnchantmentModal choice={enchantment} onClose={() => setEnchantment(undefined)}/>}
        {spellCache && <CatalogSpellCacheModal choice={spellCache} onClose={() => setSpellCache(undefined)} onReady={() => {setSpellCache(undefined); setSelected('spells');}}/>}
        {formUse&&<FormDialog choice={formUse} onClose={()=>setFormUse(undefined)}/>}
        {effectUse&&<EffectDialog choice={effectUse} onClose={()=>setEffectUse(undefined)}/>}
        {consumption && <CatalogConsumptionModal value={consumption} quickCast={quickCast} onUsed={(operationId,plan)=>setUsed({operationId,plan,scope:useScope})} onClose={message => {setConsumption(undefined); if (message) setCastMessage(message);}}/>}
        {inventoryOpen&&<CatalogInventoryModal items={model.inventory??[]} onClose={()=>setInventoryOpen(false)}/>}
        {damageType && <CatalogDamageModal initialType={damageType} onClose={() => setDamageType(undefined)}/>}
        {restType && <CatalogRecoveryModal initialType={restType} onClose={() => setRestType(undefined)}/>}
        {themeOpen && <ThemeModal current={theme} onClose={() => setThemeOpen(false)}/>}
    </div></PaidActivityContext.Provider>;
}
