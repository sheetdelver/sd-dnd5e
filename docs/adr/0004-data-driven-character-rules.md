# ADR-0004: Data-driven character rules and a presentation-only sheet

**Status:** Accepted — shared calculations and ordinary roll/resource controls implemented; full mapping and acceptance pending
**Date:** 2026-11-27

## Decision

Maintain D&D conversions and calculations in one module-owned rules catalog and
shared evaluator. Both sheets, cards, previews and actions consume its character
model. UI components format results and submit player choices; they do not
interpret raw Actor/Item rules independently. Preserve the established D&D
Beyond-style desktop/mobile layout and class themes. The November28 user
clarification rejects replacing that presentation with a generic catalog grid;
shared rule outputs feed the familiar sheet positions and content tabs.

On November28 the user reaffirmed class/species mapping as the immediate priority
and deferred rest reconstruction. Complete reusable rule contributions before
reconnecting action controls; retain the existing visual design throughout.
The subsequent remaining-coverage request selects shared recovery mapping and
reviewed rest application after the calculation checkpoints. The former rest
implementation stays disconnected; unmapped recovery remains an explicit exception.

On November30 the user selected a usability pass before further coverage work.
The user clarified that this applies across the sheet, not just inventory.
Shared compact groups and detail dialogs cover actions, spells, features,
background and effects as well. Model metadata supplies grouping and summaries;
owned-item dialogs reuse the evaluated activities. Biography and shared character
notes now use explicit source descriptors and SDK leaf updates.
Shared metadata and calculated weights feed the presentation. This does
not close unresolved rules or native enchantment acceptance.

The subsequent November30 [visual audit](../audits/2026-11-30-sheet-ui.md) and
[ADR-0005](0005-character-sheet-presentation.md) evaluate the layout and
inspection workflows against live Foundry and published Beyond references.
That UI implementation is complete with recorded local visual checks and preserves
this shared-calculation boundary; operator review and remaining rules are separate.

The user selected this approach after native-client evaluation and review of
DDB Importer. Browser independence is a requirement. A native browser, Beyond
account, companion, proxy or imported prepared snapshot is not a runtime dependency.
Foundry documents remain the source of truth through Core's public SDK stores.

This supersedes ADR0003's unresolved manual-first versus native-execution choice.
Its usable-sheet outcomes, proportional verification and preservation of useful
work remain. The old field-by-field qualification queue is not resumed. Native
runtime research remains parked. No Core change or release is selected here.

## What “tables” mean

The catalog contains source mappings, lookup/progression tables, predicates and
references to shared formula/operation implementations. It is not a giant table
of precomputed character permutations, nor arbitrary JavaScript loaded from data.
Generic mechanics are implemented once; class, subclass, species/race, background,
feat, item and spell definitions supply their inputs and exceptions.

Some native rules are executable preparation, activity and recovery methods,
not document fields. Inventory both data and code. Having the system installed
makes these inspectable; it does not establish that every calculation is already
available in its stored data. Complete mapping is a deliverable, not a claim
made by this decision. Arbitrary third-party scripts need explicit treatment;
they cannot be inferred from a feature's name or prose.

## Pipeline and ownership

```text
Core-authorized Actor, owned Items, effects, settings and referenced content
  -> normalize source identities and schema
  -> select applicable rules and resolve dependencies
  -> evaluate shared formulas, progressions and ordered effects
  -> one character model, item/activity models and action choices
  -> tabbed sheet / single sheet / cards / dialogs
```

Keep this deterministic calculation path environment-neutral and free of I/O.
Use the existing adapter/SDK preparation entry rather than add a parallel store.
The server uses the same rules against current authorized inputs when executing
an action, then applies writes/rolls/chat through public SDK contracts. A UI
preview is not authority to mutate resources. Random outcomes are execution
inputs, not values generated during character preparation.

Keep current HP, uses, slots and choices separate from derived maxima and bonuses.
Derived values are not written back as new source values. Conditions and effects
need explicit target, eligibility, order, stacking, suppression and duration
semantics. An owned advancement/effect and a catalog rule describing the same
grant must not apply that grant twice.

## Catalog organization

Use shared domains for abilities, proficiency, checks, defenses, health,
movement, traits, inventory, spellcasting, activities, resources and recovery.
Group content contributions by class/subclass, species/race, background/feat,
equipment, spells and other features. These groups compose; they do not each
implement a competing HP, AC or spell engine. Multiclass calculations belong to
shared composition rules using class contributions.

Each rule records:

| Field | Purpose |
| --- | --- |
| Stable identity and applicability | Document/type/identifier, edition, schema and required state; no name-only mechanic matching. |
| Inputs and outputs | Source paths, defaults with evidence, dependencies and affected character/item/activity fields. |
| Operation | Lookup, formula, predicate, effect operation or explicit choice; reference shared implementations. |
| Ordering and combination | Phase, priority, stacking/override policy, target and grant deduplication identity. |
| Missing context | Which result needs a choice, source repair or manual resolution; preserve unrelated results. |
| Evidence | Native version/file/symbol, supplemental source where used and a representative expected result. |
| Coverage | Mapped, implemented, verified, or explicitly manual/unsupported with rationale. |

Distinguish native system version, 2014/2024 content rules and each item's edition.
Keep minimum-only native admission from ADR0002; a tested baseline is not an
upper version lock. An unknown mechanic must not silently become a zero bonus.
Show descriptive content regardless where authorized, and limit any unavailable
operation to its actual dependencies with an actionable explanation.

## Sources and reuse

The installed D&D system and authorized documents are the primary mapping source.
Record a pinned version and file/symbol references before implementing each domain.
The latest local investigation used Foundry14.371 / D&D6.1.2; older6.0.6 fixtures
are historical evidence, not proof of6.1.2 behavior.

[DDB Importer](https://github.com/MrPrimate/ddb-importer) is supplemental evidence
for content matching and conversion. Its
[item importer](https://github.com/MrPrimate/ddb-importer/blob/main/src/lib/DDBItemImporter.ts)
uses matching metadata and edition distinctions. Its
[HP](https://github.com/MrPrimate/ddb-importer/blob/main/src/parser/character/hp.ts)
and [AC](https://github.com/MrPrimate/ddb-importer/blob/main/src/parser/character/ac.ts)
converters include calculations but also emit fields/formulas/effects for Foundry
to prepare. The separate [proxy](https://github.com/MrPrimate/ddb-proxy) fetches
Beyond data; it is not a generic Foundry rules engine. These moving source links
document investigation, not a pinned implementation dependency or parity proof.

Reuse correct existing module functions behind the common model. Inventory and
consolidate duplicated UI/adapter rules as their domains move; do not delete
existing code/tests wholesale. Do not duplicate installed content catalogs or
copy third-party implementation before checking applicable reuse terms.

## Delivery and maintenance

The [rules mapping and delivery plan](../audits/2026-11-27-rules-catalog.md) is the
single active work list. First inventory the whole system surface and existing
module mappings, including explicitly unresolved entries. Then deliver coherent
sheet, turn and session outcomes through the shared pipeline. Comprehensive
mapping does not mean blocking a working sheet until every optional extension
has an implementation.

Use representative real characters and targeted independent expectations for
formulas and interactions. Compare with retained native evidence or isolated
development captures when necessary; no native runtime is required in production.
Run affected regressions during development and existing full CI at a coherent
candidate. Do not create a new test milestone for every catalog row.

For native upgrades, review changed schemas, preparation methods and relevant
content against the catalog; update affected rules and their evidence together.
The user's actual sheet and ordinary play are acceptance criteria. This decision
does not claim the sheet is usable or that all rules have been mapped yet.

## Implementation checkpoint — November28

The catalog now feeds shared stats, class/species progression, casting, equipment,
activity profiles and ordinary roll/resource controls in the Beyond-style sheet.
Private normalization and mapped actor/item effects support older persisted
characters without source writes. The active audit records native reference
comparisons, regression evidence and missing mechanics.

Rolling is separate from spending resources. Reviewed rest recovery and combined
deterministic activity costs now use the shared rules and existing command journal.
Class hit-die healing is a single action through the same journal and SDK.
Unmapped costs prevent spending; effect application and native use hooks remain
manual. This is ongoing implementation, not completion or table-ready acceptance.

On November28 the user explicitly deferred SDK changes, including authoritative
world-time/combat duration inputs. Rounds/turns and seconds/minutes remain visible
context gaps; do not substitute wall-clock estimates. Continue module-owned work.
The user also requested a later comparison against main to restore prior sheet
styling after primary rule coverage is complete; this visual pass is deferred.

## Health checkpoint — November29

Shared death-save outcomes and owner-entered typed damage/healing now use current
catalog preparation and the existing command journal. The presentation collects
choices; shared rules calculate defense adjustments, HP/temp changes and death
counter recovery. Repeated or uncertain operations do not replay. No public host
contract or compatibility floor changed. Automatic targeting, concentration cleanup,
combat-dependent conditions and special damage mechanics remain separate gaps.
The active audit distinguishes offline/renderer checks from native acceptance.

Container capacity now also comes from the shared physical tree, alongside carried
weight. Generic inventory cards receive contents/count/capacity cells directly.
Nested quantities, unit conversion and legacy normalization stay in shared rules;
container movement and automatic encumbrance conditions remain separate.

Rest reviews now include bounded dice-based item/activity recovery. Shared formula
binding and native UsesField clamping determine results; the existing journal
records each SDK roll before updates, so retries/status cannot reroll. Multi-day
recovery, item destruction and rest expiry remain explicit exceptions.

## Later November29 consolidation

Subsequent checkpoints add owned-container movement, bounded random activity costs,
gritty multi-day recovery and configured consumable deletion. These supersede the
corresponding open items in the earlier health checkpoint above; automatic
encumbrance and complete rest-effect expiry remain unresolved.

The common model now serves dashboard cards and combat resources as well as the
sheet. Initial proficiency contributions modify class-derived preparation once.
Final numeric effects preserve prepared HP/AC/check/passive/DC/resource caches;
current ability/proficiency inputs feed the appropriate fresh rolls and formulas.
Registered roll bonuses and permanent item enchantments retain their own phases
and scopes. No presentation component owns these calculations.

Offline regressions, typing, packaging and saved native comparisons are recorded
in the active audit. The user confirmed dashboard/combat summaries visually.
Late roll/damage-adjustment formulas and individual/global training now share the
execution projection. Cached proficiency and initial skill/tool effectValue stay
distinct from current training, including Reliable Talent eligibility. Final roll
modes and d20 limits now use current descriptors while preserving initial mode
counts and prepared passive/fixed scores. Skill/tool ability choices now share
one builder and the existing generic modal, with current server validation and
ability-specific chat labels.
This is still partial mapping: other final fields, cached-only formulas, advanced predicates,
transformations, activity choices and the previously deferred SDK-context gaps
remain. The ADR stays Accepted pending broader mapping and play acceptance.

## Visual recovery checkpoint — November29

Following user confirmation of alternate-ability checks, the next pass restores
compact save/skill columns, combat summaries and themed dialogs from the earlier
sheet design. SDK navigation and shared model/operation boundaries remain intact.
Expanded details retain less prominent fields and limitations. Isolated responsive
renderer checks cover presentation and callbacks, not native rules acceptance.
The outstanding mechanical boundaries above remain open.

## Late traits checkpoint — November29

Mapped defense, condition-immunity, language and equipment-training collections
now support final-phase literal changes, including custom text and physical damage
bypasses. Earlier condition preparation and damage-set normalization stay cached.
Shared inspection and damage application consume the result; unsupported references
remain explicit. Non-trait collections and cached-only formula consumers remain
open. The visual pass was seen by the user; this is not blanket rules acceptance.

## Retained formula checkpoint — November29

A shared registry now distinguishes retained HP/movement/capacity/spell-DC input
expressions from their already-prepared outputs. Late changes are available to
fresh action references without recalculating earlier totals. Known dependencies
resolve with current numeric inputs; unknown/cyclic references stay unavailable.
This closes that bounded formula family, not all final fields or native parity.
AC bonus/min, prepared movement-speed fields and other remaining mechanics stay open.

## Module-mechanics pass — November29

The selected ordinary module-owned pass is complete within the evaluator's recorded
boundaries: combined skill/tool and pace profiles, final prepared AC/movement/sense
fields and AC sets, local rest-expiry dependency graphs, owning-item predicates,
resolved origin substitutions and common callback routing. The active audit's current
disposition supersedes its earlier open lists. Original-actor merges, cross-document
predicates, authoritative time/combat and runtime concentration dependents require
additional authorized preparation context; they remain outside this pass. No SDK
extension or native browser dependency was introduced. ADR status remains Accepted:
GUI recovery and operator acceptance are still needed, and whole-system parity is
not established by offline regressions.

## Coverage iteration — November29

The upper-90% request selected another module-only mapping/operation pass. Shared
scales/dice, forwarding, final flags, item fields and inventory workflows now have
additional implementations and regressions. The fresh audit retains the 65-row
baseline and records improvements without claiming the target has been reached.
Time/combat/original-actor contracts and creation/advancement remain separate scope
decisions; expanding Core or removing deferred rows is not an implicit consequence
of a percentage target. The user subsequently confirmed module-only scope. Foundry clock/combat/scene
automation is a separate integration backlog, not a deduction from module-only
completion. Rule calculations and relevant sheet workflows remain in scope;
character creation/advancement remains a separately deferred workflow. Preserve
the historical broader rubric and publish an explicitly scoped assessment rather
than silently changing its denominator. This ADR remains Accepted pending
remaining module workflows and native/operator acceptance.


The subsequent cached-spell checkpoint adds source-identity resolution, configured
casting levels and aggregated linked charges through the same catalog/journal.
Permanent spell-detail JSON overrides are item projections. The next checkpoint
adds missing-cache creation from exact caller-readable sources and permanent
owned-item/spell enchantment application/removal. Shared descriptors supply both
UI and server choices; no rule calculation returns to presentation components.
Native6.1.2 installed pack inventories identify class profiles and their remaining
riders, duration and workflow dependencies. Optional linked upcasting, cache
refresh and native use hooks remain separate. No Core contract is introduced;
ADR0004 remains Accepted pending remaining mappings and operator acceptance.

## December3 — resume after Core0.24

The user selected resumption of module rules work. The first checkpoint uses the
existing public effect-create keepId contract for Unconscious's independent Prone
rider in activity applications and configured forms. Shared source rules feed
previews and journal execution; existing IDs and uncertain writes are preserved.
See the rules audit's December3 checkpoint for evidence and remaining boundaries.
No new SDK contract, version bump, timer service or native-browser dependency.

December3 follow-up: explicit ordinary binary riders now share one eleven-entry
preset table across activity effects and configured forms. Canonical identities,
independence, deduplication and journal boundaries are retained. Numeric/secondary
status/custom presets remain separate; the current rules audit records evidence.

Exhaustion follow-up initializes a missing rider at native level1 and preserves
existing canonical levels. Shared native ID generation also corrects the prior
17-character lookup defect affecting formula and long-rest recovery. This is
source interpretation/application coverage; broader concentration/clock/target
lifecycles and UI refinement remain separate.

Standard Incapacitated/Paralyzed/Petrified/Stunned rider presets now preserve their
native secondary statuses through the same table. New creation requires verified
zero concentration; capacity changes during application stay gated. This extends
existing activity/form workflows without adding a cleanup decision or UI flow.

## Bastion scope — December3

**DND-BASTION-01 / H4 — Deferred by the user.** Bastion facility management is
outside the current character-sheet coverage pass and is not a prerequisite for
coverage closeout or later UI refinement. Its value to SheetDelver is undecided;
this is not a promise to implement it in a future release. Reconsider only if the
user selects it. Start any later assessment with Foundry D&D's existing
OrderActivity/facility implementation and identify the useful SheetDelver workflow
before planning implementation.

The installed6.1.2 source confirms build, craft/harvest, enlarge, trade and progress
management. The older H4 description of token/companion control was incorrect.
Preserve that audit correction: the exclusion now follows an explicit product
scope decision, not a claimed VTT-only limitation. No functionality is removed or
new completion credit earned by this deferral.

### Cascading standard condition presets (December 3)

The shared permanent-effect/form rider planner now includes explicit Unconscious
and Dead presets. Unconscious retains secondary Incapacitated in its own document
and creates an independent Prone condition. Direct requested conditions precede
new preset descendants; canonical IDs deduplicate both. An already-present preset,
including a disabled one, is preserved and does not rerun its creation hook.
All newly incapacitating/dead presets require qualified zero concentration; runtime
dependency cleanup remains separate. Removing the granting form retains these
independent conditions. No HP, death counters, combatant state or timed lifecycle
is inferred or changed by the module. Native literal configuration and creation
hook flow were inspected in installed D&D6.1.2; isolated journal tests are not live
native acceptance. See the [preset evidence](../audits/evidence/2026-12-03-cascading-condition-presets.json).

New preset creation also qualifies condition immunity before its active-only
hooks. A stored immune Unconscious condition is created but does not create Prone
or prompt concentration cleanup; an immune Prone child is still created and remains
suppressed. Changing/malformed immunity requires prospective preparation and stays
unavailable. This distinction follows native ConditionData.isSuppressed and
ActiveEffect5e._onCreateOperation; it does not suppress unrelated raw base statuses.
Focused command tests cover immunity, independent child creation and zero-write
rejection of unresolved immunity. No live/native hook acceptance is claimed.

### Inactive enchantment activity templates (December 3)

Enchantment grants now preserve explicitly non-transferred base-effect templates
with use-time durations and status riders. The native6.1.2
EnchantmentData.collectRiders activity branch copies these definitions; it does
not apply them to the actor. The existing disabled-root journal stages each effect,
remaps activity references, and enables only after confirmed attachment. Templates
remain excluded from actor preparation, and later activity use retains its timing,
concentration and rider guards. Direct transferred grants, hidden sources and
existing dependency graphs retain their restrictions. Ending the enchantment
removes the copied template and activity together. This also applies to ordinary
granted-item copies through their existing shared qualification. No new execution
engine, Core contract, UI layout or inferred elapsed-time support is introduced.
Regression reproduced the old whole-grant rejection; copy, source preservation,
non-application, use-time rejection, removal and transfer-ambiguity checks pass.
Native copy logic was inspected; live/native client hooks remain unverified.

Recovery inspection now recognizes native `loseAll` schedules, including
Overchannel's long-rest reset, consistently with the existing shared rest plan.
Unknown types remain unresolved; inspection performs no write or recovery.


## Creature scene workflow — December4

The user selected retaining Foundry's behavior for Summon and creature-changing
Transform. Scene-token creation/replacement and synthetic/original-actor delivery
remain deferred with the corresponding Core scene workflow. Do not substitute
persistent companion copies or interpret this as permission to implement a new
companion service. Ordinary configured forms remain supported.

Keep source inspection, eligibility and available formula descriptions distinct
from execution. The scene execution boundary is not implemented coverage; broader
NPC preparation remains unverified. Reconsider this work only with an explicitly
selected host scene contract and an agreed lifecycle for summoned/transformed
actors. This decision does not defer unrelated character rules, item grants or
owner-operated effects.
