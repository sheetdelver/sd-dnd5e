# Character rules catalog

`evaluateCharacter` accepts an immutable authorized Actor source and declared
world settings, returning `CharacterRulesModel`. The adapter publishes it as
`derived.catalogCharacter`; `CatalogView` formats that model in the established
D&D Beyond-style desktop/mobile sheet. Selecting a stable model cell for a tile
is layout, not another rule implementation.


Application of Actor effects, configured forms and root item enchantments admits
indefinite display-only effects and `shortRest`/`longRest` expiry through the shared
`effects/duration.ts` boundary. Previews name the rest event. The existing rest
journal removes those roots and their qualified local dependent graphs; no timer
or parallel cleanup service is added. Re-enabling an existing copy resets expiry,
while a new already-expired template is rejected. Numeric durations, other events,
concentration and external dependencies retain their separate restrictions.

Class predicates distinguish known absence from unavailable source with
`logic/preparation/class-filter-data.ts`, shared by effect and roll-time readers.

The shared filter evaluator supports empty/default and mixed-primitive comparisons
only after its reader qualifies the input. Unknown target data is never empty.

Critical-capable Damage activities use the same formula builder as attacks, with
native opt-in and single-part bonus allocation. Utility rolls retain configured names.

Spell component/material requirements are shared inspector data in `spells/details.ts`.
Native typed spell enchantment fields feed that projection and casting consumers;
material costs are descriptions, not inferred inventory/coin spending.

Permanent activity-effect application uses the same prepared contexts and
one-time substitutions as forms and enchantments. `activities/effect-application.ts`
builds recipient-specific choices and plans; `effects/permanent.ts` shares the
bounded profile eligibility rules. Re-enabling a matching copy retains its changes.
Server ownership, freshness, journaling and SDK writes stay outside the rules layer.
Creation-only riders use a private original-source probe through the shared
preparation pipeline. Known-false conditions and antimagic suppress rider hooks;
unknown applicability stays unavailable. Existing projected bonuses are never
prepared twice. Prospective rider batches use completed immunity; external
lifecycle handling remains separate. Re-enabling an existing copy does not recreate removed conditions.
Effect conditions keep their native first-evaluation phase. Shared preparation
retains initial results across final changes; inert profiles first check their
conditions against completed values before running creation-only hooks.
Linked profiles enter through an explicit resolved-source map; the server owns
read authorization and source receipts. Compendium and world copy identities
remain distinct, while substitutions use the granting activity and recipient.

Actor leaves in item-effect predicates reuse the initial Actor reader. Item leaves
keep their own source qualification and both retain their preparation snapshots;
there is no parallel list of Actor fields to keep synchronized.

Named Actor resources use `shared/actor-resources.ts` for the three native pools,
including recovery flags and labels. Prepared filter/capacity snapshots stay
separate from fresh formulas, cost/rest values and application substitutions.
Source data remains the journal baseline; malformed/unknown resource schemas
never become invented counters.

Numeric field consumers share the D&D operation wrapper before schema cleaning;
bounded add/subtract and schema-null upgrade/downgrade are not bare Foundry field
semantics. The initial/final phase evaluators retain their unknown-input gates.

Item and activity UsesField contributions use a type-aware registry. Prepared
counters/maxima feed shared resource displays, spending and recovery; journal
before-values still come from authorized stored source. No UI-side resource rules.
Existing native cost/scaling and recovery formula rows also accept enchantments;
array entries and target/period identities are never fabricated or redirected.

Cast configuration fields share the activity registry and existing cache conversion.
Enchanted abilities, ignored components and challenges trigger the ordinary stale
copy/refresh flow. Numeric field semantics stay separate from casting-level validity;
source spell identity is never redirected by these effects.

Consumption reuses the shared fresh activity modifier and prepared use-counter
aliases for each spell/grant separately. Scaling limits use the same helper for
ordinary and linked/Forward choices; grant identity is preserved for cantrips.
Recovery keeps native item formula context.

Effect application shares fresh activity modifiers through
`activities/context.ts`, including non-spell check/save/attack origins. Prepared
capacities and saved replacement values retain their original timing. Actor
replacement references use qualified execution namespaces; no raw source traversal
or duplicated leaf list is used to access registered class/check/skill values.

Summon matching shares activity ability selection with resource contexts. Its
read-only descriptors expose proficiency, prepared save DC and melee/ranged spell
attack formulas, preserving late inputs, dice and unavailable target references.
This does not retrieve, prepare or apply changes to an external creature.

Initial/final Actor Set effects and item enchantments share `applyTraitSet606`.
It includes D&D's signed `add` removal wrapper, JSON array casting and ordered
updates; `subtract` remains literal. This replaces separate initial/item handlers
and the older final-trait assumption that add always means bare Set union.

Summon/Transform profile fields use `effects/item-creature.ts`. Existing array rows
are resolved explicitly and use shared numeric, formula, Set, String and Boolean
operations. Profile inspection consumes the results; transient summon match numbers
are initialized before effects. This does not prepare or place a target creature.

Activity availability and resource-scaling enchantments use the same native
activity schema resolver as UsesField. Shared visibility, slot requirements and
cost reviews consume the projected inputs without changing source settings.
Attack/check/save inputs share that schema registry for criticals, base damage,
response abilities/associations and roll/DC bonuses. Prepared-only save DC bonus
starts empty; response recipients retain independent character preparation.

Static status application shares one qualification/summary helper across character
effects and configured forms. Every stored secondary status is checked for native
rider/concentration behavior; source condition names never fabricate extra grants.
Existing copies retain their previous status set and immunity handling stays in
shared condition preparation.

Recursive rerolls and explosions use the existing SDK roll grammar. Static
minimum/maximum compilation retains per-result modifier order with a1000-result
bound; unavailable maxima cannot produce a misleading powerful critical. Formula
scaling never samples dice or requires a terminating deterministic minimum.

Linked spell formula scaling is resolved centrally in `activities/scaling.ts`.
The configured Cast delta takes precedence for formula references; explicit
selected damage/cost increases remain separate. Damage bonuses, critical extras,
roll predicates and resource reviews consume the same qualified context.

## Organization

- `classes/<identifier>` and `species/<identifier>` share schema maps and supply
  specific progression/contributions. A named entry is not a parity claim.
- `items/`, `subclasses/`, `backgrounds/`, `feats/`, `spells/`, `activities/` and
  `resources/` organize their source mappings and unfinished rules.
- `shared/` implements normalization, context, calculations and action descriptors.
- `effects/` plans eligibility and projects mapped changes without source writes.

Each field selects a source path, shared operation or pending explanation.
Initial effect predicates share the qualified scalar/Set snapshot evaluator;
unknown target/origin/time inputs stay explicit. Scalar targets share schema defaults
and constraints, including nullable overrides. Damage defenses, senses and movement
changes feed the same models used by health actions and the sheet.
Replacing a stub with a mapping updates the generic renderer. Use typed functions
for formulas and dependencies; never dynamic scripts or a component per rule.
Names identify documents for presentation, not mechanical grants. Exact owned
advancement roots and class-owner links supply scales/resources/spell context.
Subclass/background tables reuse grant, choice and resource operations; their
recorded choices never reapply grants.

## Calculation pipeline

1. Normalize a private clone using supported native6.1.2 aliases for AC, bonuses,
   initiative and movement. Older persisted documents remain valid inputs.
2. Plan visible modern/legacy effects. Disabled/template/suppressed effects are
   excluded; hidden source remains omitted. Missing time/predicate context stays
   explicit rather than being inferred from persisted prepared-looking fields.
3. Project supported permanent item enchantments separately from actor transfer
   changes. Project declared initial numeric/formula/set/Boolean/mode targets.
4. Rebuild shared context and compose edition-aware conditions, stats, casting,
   activity profiles and source controls. Preserve mode counts across scopes.

Shared calculations cover HP/hit dice, abilities/checks, equipped AC, movement,
traits/senses, ordinary/Pact pools, spell preparation and default activity profiles.
The shared physical tree supplies both carried totals and inventory container
counts, capacity and converted contents weight; presentation does not recalculate
nested items. Container limits are informational. Shared inventory choices and a server plan
move owned items between containers with cycle/visibility checks.
Damage assembly reuses the pure native-source builder; basic cantrip die-count
scaling is supported. Unknown formulas affect their own results. Timed item
contributions keep affected rolls/AC pending; unrelated sections remain available.

States distinguish stored `source`, pre-effect `base`, mapped `calculated`,
unimplemented `pending` and absent `missing`. Preserve zero/false. Calculated is
not a claim that every native phase has been mapped. Calculation details list
unresolved contributions. Raw effects remain inspectable separately.

## Actions

Check/formula descriptors accompany displayed values. The adapter resolves their
keys from its current model before SDK roll execution; caller formulas are not
trusted. Shared compilers enforce supported modes, bounds and formula grammar.
Initiative uses declared fixed-score/tie-breaker settings. Source edit descriptors
keep current counters distinct from calculated totals and convert remaining uses
to native spent values. SDK document operations retain authorization/lifecycle.

Rolling is separate from consuming a resource. `activities/consumption.ts` plans
configured fixed/random costs together, including ammunition/thrown quantities and
native top-level term scaling. Preset formula flags remain distinct from selected
consumption scaling steps. Converted consumable scrolls share fixed level bindings
and resource spending without actor slots or adjustable scaling. Signed fixed or SDK-rolled costs also restore spent class
hit dice and increase exact existing material stacks, with no document creation.
`shared/recovery.ts` plans short/long rest
recovery, including bounded dice formulas, gritty multi-day recovery and configured
depletion deletion. Rest expiry also reviews stored actor-owned effect, item and activity dependencies; concentration/runtime and cross-actor dependencies remain excluded. Dice are evaluated once through SDK rolls during execution. Both feed reviewed server operations through existing SDK documents and
the command journal. Presentation submits choices, never authoritative patches.
Shared weapon setup choices compose mode and ammunition attack/damage variants.
`shared/hit-die.ts` plans one-click class die healing through the same journal.
`shared/death-save.ts` maps kept-d20 outcomes; `shared/damage.ts` maps typed
damage/healing and maximum-HP adjustments against shared prepared defenses.
These use owner-bound server operations with retained receipts. Long-rest healing
from zero also clears death counters.
Initial numeric effects seed Actor proficiency from class levels, apply eligible
Actor/item contributions once, and pass the result into shared preparation.
Initial proficiency references retain their phase-entry value; later final
proficiency stays separate from cached Proficiency objects.
`effects/roll-rules.ts` registers supported initial/final actor/transfer roll rules;
permanent enchantments retain separate item-local registrations for the selected
item’s attack/damage/healing builders, without leaking into Actor checks;
shared check/attack builders resolve predicates for each roll type and combine
bonuses, mode counts and bounds. Passive scores retain earlier prepared
contributions; fresh rolls include final registrations. Item enchantments support
qualified source predicates and native single-pass initial/final changes. Unknown
category inputs remain local. `effects/final.ts` composes qualified cached numeric
outputs and ability/proficiency inputs using an immutable prepared snapshot.
`shared/phase-values.ts` separates fresh formula bindings from prepared caches;
roll builders retain or recalculate proficiency according to their native path.
`effects/final-formulas.ts` composes final roll and damage-adjustment expressions;
a private execution actor carries those formulas and current training. Cached
ability/save proficiency stays prepared; skill/tool effectValue stays at its initial
value while current globals determine fresh proficiency. Reliable Talent reads
current training separately. Skill/tool ability choices are precomputed by the
same shared builder, including combined skill/tool training and travel pace; the modal selects a profile and the server resolves it again
from its current model. No formula or proficiency calculation lives in the UI. Final roll modes retain initial contribution counts;
nullable d20 limits and current modes feed fresh descriptors without changing
passives or fixed initiative. `effects/final-traits.ts` composes literal defense/training/language collections
and custom text after preparation; damage and inspection share the results without
repeating condition suppression. A retained-expression registry supports base/final HP, movement-bonus,
encumbrance and spell-DC formulas for new references without recomputing their
cached outputs. Prepared AC bonus/min, movement speeds and sense ranges now compose in the same final pass. AC calculation sets change without rebuilding AC. Derived item predicates still need prepared source context. Ordinary dice-valued D20 bonuses are shared by the
roll builders; static totals exclude nondeterministic expressions like native
`simplifyBonus`. Damage/healing registrations
use `activities/damage-rules.ts`: ordinary dice formulas and conditions are
allocated once to the first matching part per cast/weapon/critical variant.
Feature summaries reuse evaluated Actions cells instead of recalculating formulas.
Unknown costs prevent partial spending. Automatic targeting, use hooks, advanced
attack choices, later effect phases, advanced predicate inputs and timed context remain
unfinished. Activity sections provide compact summary hints so roll controls remain visible
without showing every diagnostic row. UI may format/select and open existing shared modals; it must
not interpret Actor fields to fill these gaps. Common older check callback names resolve the catalog too. Noncatalog layout/card helpers remain isolated historical fallback code, not a second authority for catalog actions.

See [architecture](../../docs/architecture.md), the
[active audit](../../docs/audits/2026-11-27-rules-catalog.md) and
[native source inventory](../../docs/reference/rules-catalog-6.1.2.json).

Run affected composed `src/tests/rules-*.test.ts` suites with `node --import tsx`.
Use existing full regression and explicit module typing at coherent checkpoints.
Fixture counts are not native or operator acceptance.

Catalog checks now support proficiency dice (including half-proficiency rounding),
Halfling Lucky, Reliable Talent with advantage/disadvantage, and eligible Elven
Accuracy attacks through existing SDK dice notation. Display/passive totals stay
flat; roll formulas carry the dice, including native bounded fractional proficiency
counts. General fractional custom-damage dice remain unqualified.
Native6.1.2 Proficiency, D20Roll and D20Die are the reference. No SDK/floor change.

Dashboard cards format catalog cells through `logic/catalog-presentation.ts`.
`CharacterRulesModel.combatStats` supplies the existing host HP/hit-die contract
using the same health/pool calculation. Neither consumer uses older preparation
values when a catalog model exists. Older layouts retain an explicit fallback.

The November29 extension maps all six ScaleValue types and bounded dice modifiers,
local forward chains, final Boolean feature flags and additional permanent item
fields. Inventory add/edit/remove/transfer planners share source validation and
public SDK command orchestration; their controls do not calculate rules.
The current coverage audit retains unimplemented workflows and context dependencies.


Existing Cast spell caches use `activities/linked-spell.ts` for exact ownership,
source UUID and configured level. Their costs are combined in the shared
consumption planner, including linked depletion; cached spells do not implicitly
spend ordinary caster slots. Spell-detail JSON enchantments stay private to the
item projection. `spell-cache.ts` builds missing caches from a server-resolved,
caller-readable source; same-source refresh updates casting adjustments while
preserving content and resources. Source replacement and optional linked upcasting
use the same authorized resolver and command journal. `enchantment.ts` supplies profile/target choices and permanent application
payloads. `effects/application.ts` substitutes qualified origin/target references
once and feeds target-specific previews, including activity casting modifiers,
prepared uses and ordinary/cantrip scaling, including exact linked spell caches.
Configured cast levels feed profile and visibility gates. Unknown runtime references remain
unavailable. UI selects IDs only; command handlers revalidate and apply through the
SDK journal. Bounded same-item rider activities/effects are copied with remapped
identities before enabling their enchantment. Cast riders use caller-readable
sources and precreated exact caches through `server/commands/enchantment-rider-documents.ts`;
source effects that may transfer, nested copies and stored dependencies stay excluded.
Readable ordinary item/feature grants share this preflight and staged driver.
Summon/Transform definitions survive copying; copying never executes them. Their
attached effects retain the same permanent, local-template qualification.
Containers, advancements, existing application origins, timed or nested grants
remain explicit gaps.
The item-effect projector also handles seeded attack ability sets and the mapped
healing/damage/custom-weapon/preparation/range fields used by native class profiles.

`activities/availability.ts` owns availability for rolls, spending, linked sources
and enchantment application. Source rider templates are not usable actions;
existing attached copies follow their parent effect and declared visibility gates.
Forwarded activities check the same rules. Unknown duration dependencies stay
explicit rather than being inferred from stale prepared flags.

Current activity scaling uses `activities/scaling.ts`: cantrip formula context
uses total character level independently of fixed resource costs; one-based amount choices,
zero-based increases, deterministic limits and shared formula/resource selection.
`activities/linked-spell.ts` supplies item-granted cast-level choices. Stored local
rider eligibility lives in `effects/dependency.ts`; unknown runtime dependencies
remain explicit. Server journals apply choices against current authorized source.

Plain native formula annotations are retained as descriptor metadata while their
arithmetic is sent through the supported SDK dice grammar. Labels do not apply
typed damage or change critical/scaling semantics.

Activity responses reuse `shared/rolls.ts` and `activities/responses.ts` for ability, skill, tool and save rolls. `activities/response-plan.ts` independently prepares an origin and selected owned responder: DC/activity bonuses stay with the origin; checks and tool-bonus references use the responder. Native tool defaults live in `items/tools/abilities.ts`. The server owns both-document authorization, preview freshness and journaled SDK rolls; non-blind confirmations use the shared total-versus-DC comparison. Requests to other players and damage/effect application remain separate.

`activities/context.ts` and `shared/resources.ts` share prepared item/activity counters and native activity ability selection across limits, rolls, spending, recovery and permanent enchantment substitution. Capacities resolve against completed pre-final actor values, including HP and AC. Fresh actor inputs must not rederive cached capacities.

`shared/conditions.ts` supplies qualified current-character status values to configured roll predicates and formulas. Absence is distinct from unknown applicability; exhaustion levels stay separate from automation settings.

`shared/casting.ts` supplies one slot-pool view for display, formula references, spending and recovery. Initial override/current changes precede progression; final maxima/current changes preserve that prepared ordering. Source counters remain separate write preconditions.

`shared/rest-expiry.ts` includes exact local Cast spell caches in effect-bundle closure. Cache identity requires the activity link and matching source UUID; ambiguous/concealed copies cannot be silently deleted.

`activities/activity-level.ts` validates ordinary/linked/Forward casting-level choices and produces a private context shared by response rolls and effect application. Preview and server execution retain prepared associations without repeating actor effects. The selected level is part of response token/replay identity; original flags and resources stay unchanged.

Leveled-condition status grants precede initial actor predicates; optional automation settings change penalties, not the condition’s prepared level or granted statuses.

Rest plans recover the canonical exhaustion condition through reviewed effect
updates/removal; stale actor proxy values do not drive recovery.

Prepared actor formula references are shared even without final effects; late
changes override references without recalculating earlier totals.

The completed numeric snapshot is unconditional and supplies health operations
as well as formulas. Initial HP/temp/death and final death-counter effects compose
through the shared field registries.

Ability attack/DC preparation is shared with casting previews and actor spell
references; only initial registrations contribute to cached combat totals.

Canonical exhaustion identity/level resolution is shared by rest and actor field
references, independently of active status penalties.

`shared/health.ts` owns class hit-die capacities for summaries, session controls,
healing, consumption and recovery. Additional formulas bind class item levels and
pre-final actor/scale inputs once; spent-counter edits retain source preconditions.

Concentration roll references count qualified static Actor-owned effects. Disabled
sources are excluded; transferred statuses do not count as Actor effects. Timed,
hidden or conditionally prepared providers and changing limits stay unresolved.
This read-only count does not implement concentration cleanup.

`shared/physical.ts` publishes numeric encumbrance fields to the pre-final snapshot.
Its rows consume final values independently; late capacity/weight changes do not
recalculate earlier percentages or thresholds. Deterministic scale formulas reuse
the shared binder. Concentration preserves native explicit-null versus omitted
limit defaults.

Permanent same-item enchantment riders may carry qualified static binary statuses.
The native no-extra-document set is explicit in `activities/enchantment-riders.ts`;
activity templates stay inactive and direct grants follow the existing parent
dependency and equipment rules. Lifecycle-bearing/custom statuses remain excluded.

`shared/attunement.ts` prepares equippable flags and counts before actor effects.
Initial/final numeric targets and formula references share that preparation;
`canAttune` gates the existing item control. No aggregate counter is persisted.

`effects/dependency.ts` also qualifies item-level parent references within this
character. Actions, base transfers and rest use the same active/inactive/unknown
result; item-local enchantments are not suppressed merely by item visibility.

Communication range/unit pairs share initial/final effects and phase-entry formula
snapshots through `shared/communication.ts`; rendering consumes the final pair.

`shared/hit-dice-values.ts` publishes completed pool aggregates for late formulas;
class capacities retain the earlier snapshot to prevent circular recalculation.

`effects/item-strings.ts` shares item text operations and qualified phase-entry
scalar interpolation across names, descriptions and labels.

Shared roll-ability selectors feed fresh descriptors through the execution
projection; earlier skill totals and initiative modifier/proficiency stay cached.

`shared/proficiency-values.ts` maps captured proficiency objects into numeric and
dice-expression references without replacing fresh roll proficiency rules.

Prepared initiative modifiers and concentration-save references preserve native
cache ordering; fresh concentration saves still use current ability/save inputs.

`shared/item-proficiency.ts` captures native item-family training once and scopes
its formula aliases to the owning item. Attack training and shared resource/action
formulas consume that snapshot; final actor changes do not rebuild it.

Configured roll filters and enchantment substitution use the same completed item
proficiency scalars; no persisted object traversal or initial-phase inference.

`shared/currency.ts` shares standard-denomination inputs, post-initial rounding
and malformed-parent checks across effects, formula bindings and carrying weight.
Final balances do not recompute earlier weight; controls still edit source values.

`shared/creature-type.ts` resolves the exact linked species before actor effects.
Its registered strings feed phase-specific conditions and identity inspection;
missing/concealed links never resolve through a name or stale actor cache.

`shared/experience.ts` maps native base XP progression before initial effects.
Both effect phases and formula/predicate readers share the registered XP fields;
changes do not repeat cached progression. `levelingMode` comes from the existing
validated setting. Infinity/custom CONFIG progression and automatic awards are
not inferred. Source XP controls stay separate from calculated display values.

External enchantment profiles enter `activities/enchantment.ts` as a detached,
exact-UUID source map resolved by server commands. The evaluator performs no I/O
and does not insert remote templates into an owned Item. Application references
and relative riders use the granting activity; remote source identity and preview
freshness remain server responsibilities.

`effects/item-numeric.ts` selects native NumberField constraints by item type.
All supported numeric enchantments share the actor numeric cleaner for integer
rounding, limits and increments; nullable comparisons preserve null where native
upgrade/downgrade makes no change. Weapon ranges and spell range formulas remain
different field types. Source quantities and item documents are never overwritten.

The shared deterministic parser includes an explicit standard Math function map.
`foldDeterministicFunctions` reduces static subtrees before SDK dice compilation;
it does not execute callbacks, sample random terms or broaden the host grammar.
Function arity, input size, nesting, finite domains and numeric bounds remain
qualified. Configured function overrides and arbitrary scripts remain unsupported.

`shared/species-attributes.ts` resolves the exact selected species and prepares
movement/senses before initial Actor effects. The prepared marker prevents
re-inheritance after a zero or false effect. Creature type shares the resolver;
missing references are not repaired by singleton or name. Standalone rule readers
use the same preparation, and source controls retain original stored values.

Class/subclass casting uses `shared/class-casting.ts` for completed pre-final
snapshots. Numeric `item.spellcasting.*`, `classes.<id>.spellcasting.*` and unique
`classes.<id>.subclass.spellcasting.*` aliases are registered explicitly. Filters
and application substitutions use the same completed item leaves. No persisted
preparation/attack/DC caches or cross-item preparation cycles are trusted. Earlier
class casting values and spell counts are exposed in collection order; the current
class maximum and levels become available before its attack formula. Class pools
follow casting in the same pass; earlier pools can feed later classes. Shared
health/rest/consumption readers retain the prepared maximum and read fresh spent
counters. Later/self capacities remain unknown.

Schema Boolean changes share `logic/preparation/boolean-field.ts`; registered
character flags retain D&D's distinct preprocessing. Item Boolean targets are
selected by actual item type in `effects/item-boolean.ts`. Unsupported objects,
unknown references and malformed parents remain explicit; no source writes occur.

Prepared class resources reuse `classHitDice` and the shared spell-origin counts.
`shared/hit-dice-values.ts` exposes numeric class pool leaves and die-denomination
aliases only after preparation; `class-casting.ts` exposes preparation counts on
the class and its unique subclass. Earlier capacity formulas cannot read completed
or cyclic class aliases. No source cache values are promoted into preparation.

Configured forms reuse the shared effect projection after a reviewed Actor-effect
application. `activities/forms.ts` owns level eligibility, exact local templates,
current profile detection, one-time formula substitution and switching/removal
plans. The UI supplies IDs only; `server/commands/forms.ts` revalidates fresh source
and journals SDK operations. Permanent self forms are supported; timed, dependent,
status-bearing and creature-replacement forms remain outside this path.

Character level has base, derived-preparation and execution snapshots. Level effects
use the native numeric schema; `executionLevel` supplies fresh activity/cantrip
consumers. Earlier XP/proficiency/scale caches and later HP/tier caches retain their
native timing. Tier has a final numeric binding only; neither field is a stored
level-up or advancement operation.

Legacy damage enchantments share native array and FormulaField semantics: arithmetic
operations do not multiply/remove damage parts by structural equality, while healing
formulas compose the requested operation. Unknown custom operations stay explicit.

Save activity normalization also accepts native legacy scalar ability fields.
Conversion happens once on the private source copy, before modifiers, target labels
and response descriptors are built; invalid identifiers are not repaired by name.

Cost inspection shares `scaledConsumptionFormula` and `activityFormulaBindings`
with reviewed spending. Supported rolled costs show the unrolled expression;
unknown references remain pending, and inspection does not sample or apply costs.

Legacy spell preparation/sourceClass fields and scalar Check associated skills
normalize at the same boundary. Current method/prepared fields take precedence;
class-origin/count calculations and spending receive the canonical private copy.

Raw Incapacitated/Dead profiles can apply through permanent effects/forms when the
recipient's qualified concentration count is zero. Active/unknown concentration
remains unavailable; shared preview freshness prevents applying a stale exemption.
This does not implement concentration cleanup or Unconscious's Prone rider.

Spell/activity context fields share the item schema registry: activation, range,
duration, target counts and template metadata. Context inspection and permanent-
effect qualification read this projection, retaining spell inheritance and explicit
activity overrides. Scene placement, target selection and timers remain separate.

Action context follows native scalar range/duration/target selection. Only selected
numeric inputs are evaluated; unused counts cannot poison Self/Permanent labels.
Invalid or random context formulas stay pending, with their source noted.

Dependency preparation follows native lookup scope: Actor effects have no local
suppression parent; item effects/activities use an exact local ID and distinguish
absent from inactive. Lifecycle graph validation remains separate and unchanged.

Activity visibility and Enchant/Transform/Summon profiles share
`activities/relevant-level.ts`: positive-level spells use their current cast level,
otherwise a configured class takes precedence over character level. Qualified
absence of that class yields native level zero; ambiguous, concealed or malformed
class data remains unavailable. Native legacy activity selectors move from
`enchant/summon/transform.identifier` to `visibility.identifier` on the private
normalized copy. This fixes multiclass Wild Shape profile selection without
implementing creature replacement or scene placement.

Legacy ScaleValue data normalizes before progression lookup: numeric type becomes
number, and truthy dice `n`/`die` values replace `number`/`faces` using native
migration precedence. Inherited levels, formula aliases and class-feature damage
therefore share the same conversion. Zero aliases do not erase current fields;
source documents and unrelated advancement types remain unchanged.

Effect applicability shares `effects/duration.ts` across Actor bonuses, item
enchantments and local parent dependencies. Numeric durations still need clock or
combat context. With no numeric duration, native display-only temporary flags and
event expiries retain the stored expired bit; genuinely permanent effects ignore
a stale expired bit. Disabled, hidden, malformed and conditional states retain
their separate checks. Reading this state does not run expiry events, remove
dependents or broaden the permanent-application workflows.

## Core contract availability after ADR-0006

Core0.24 provides effect-create keepId and a revisioned stored world clock.
Historical E04/ID gap notes describe the prior host. Permanent unconditional Unconscious profiles now use the shared status-rider
planner and journaled keepId creation across activities/forms. Numeric durations
remain gated pending consistent preparation/cache clock integration; native
rider acceptance remains separate from isolated verification. Concentration graph
completeness remains a separate unresolved boundary. Dashboard condition badges
reuse qualified model status IDs and do not interpret zero HP as death.

### Independent status riders

Permanent unconditional Unconscious base profiles share a rider plan across
activity effect application and configured forms. The command journal creates
Prone with its native canonical16-character ID using SDK keepId, after confirming
the parent write. Existing canonical Prone effects are preserved even if disabled;
Prone survives parent/form removal. Each write has an exact receipt and refreshed
source check; partial or uncertain operations are never automatically replayed.
Explicit `system.rider.statuses` lists use the shared independent preset table;
implicit and explicit requests are deduplicated. Other explicit/custom riders and
timed/concentration lifecycle work remain outside this bounded path. Raw parent
status sets are not expanded into guessed condition presets.

Ordinary binary condition riders share `effects/condition-presets.ts` and the
existing rider planner in forms/activity applications. Eleven binary presets and native initial-level Exhaustion
feed independent canonical conditions and shared calculations. Existing Exhaustion
is never incremented by a rider; its canonical identity is shared with recovery and
formula reads. Native Incapacitated/Paralyzed/Petrified/Stunned presets preserve
secondary statuses and require known-zero concentration. Capacity-changing
applications, extra rider cascades, custom and conditional presets remain gated.

Concentration count qualification parses native serialized constant filters with
the existing shared filter reader. Empty/default and constant-true filters retain
an active provider; constant-false filters contribute none. Nonconstant predicates,
timed/hidden providers and changing concentration limits remain unqualified. This
corrects an unknown-count result for normal stored defaults without running any
concentration cleanup or changing lazy preparation order.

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
native acceptance. See the [preset evidence](../../docs/audits/evidence/2026-12-03-cascading-condition-presets.json).

New preset creation also qualifies condition immunity before its active-only
hooks. A stored immune Unconscious condition is created but does not create Prone
or prompt concentration cleanup; an immune Prone child is still created and remains
suppressed. Changing immunity now uses the private original-source probe with the incoming
parent and native rider batches. The condition getter reads completed initial/final
immunity; unknown or malformed immunity stays unavailable. This distinction follows native ConditionData.isSuppressed and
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

### Granted items with linked casting

Ordinary enchantment-granted items can contain Cast activities. The existing
caller-bound resolver qualifies their spell sources before staging. The journal
creates the item without activities, creates each spell cache against its
receipted ID, restores activities after confirmation, then enables the root.
Shared cache construction preserves casting overrides and exact source identity.
Reverse root references exist from cache creation, so partial staging can be
removed without relying on a missing activity or a browser hook. Shared cleanup
removes caches before granting items. Uncertain operations never repeat writes.
Containers, advancement choices, recursive spell sources and nested enchantments
remain unavailable. The total copy graph is bounded to32 entries. Native hook
verification and its browser-precreation distinction are recorded in the
module rules audit; no Core/SDK or UI contract changed.

Whole-item copying also retains non-transferred enchantment definitions and their
native rider bookkeeping. These are future-use content, not applied dependencies.
No referenced future item is fetched or created by that copy. Applied enchantments
and existing dependency/origin graphs remain rejected; using a copied activity
still goes through the ordinary action rules and source authorization.


Qualified `classes` Object-collection predicates share the scalar filter evaluator:
`has` accepts level subfilters and `empty` checks known collection emptiness. Every
member branch is qualified, including an empty collection's schema. Hidden or
ambiguous class data and other member fields remain unavailable. No arbitrary
source traversal is introduced; native6.1.2 evidence is in the current rules audit.


Container enchantment grants use a complete caller-owned character inventory,
with source-tree freshness and exact receipted parent remapping. The existing
removal/rest graph deletes only same-root granted contents, child first; unrelated
player-added contents block container removal. Other source kinds, advancement
choices and recursive grants retain explicit boundaries. See the December4 SDK
container evidence in the active audit.


`hasNoConcentrationSources` qualifies only complete absence of actor-owned
providers, not absence from the active effect plan. Capacity changes can then
retain a zero count. Existing/hidden/malformed providers and a zero capacity hiding
an active provider still require Foundry lifecycle handling.


### Normal weapon-use choices

A weapon with an applied temporary enchantment has separate Normal and With effects
activity rows. Normal rolls reprepare an isolated source copy without temporary
enchantments on that weapon, preserving permanent magic, actor effects and other
items. Only inherent attack activities qualify; copied riders/templates do not.
Distinct `normal:` attack/formula keys use the existing catalog roll lookup.
This deliberate alternative does not claim an enchantment expired or change its
persisted state. Affected rolls and resource/effect commands retain their normal
validation. Numeric duration execution remains deferred.


The play list only includes confirmed-active effect-dependent variants. Inactive
(disabled, unapplied, confirmed-expired) and unresolved (including missing parent
or unknown timing) variants remain inert in inspector Details. Normal alternatives
are not manufactured for confirmed-inactive temporary enchantments. No effect is
removed or marked expired by this presentation decision.
