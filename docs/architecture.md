# D&D 5e module architecture

December12 placement clarification: retain a titled Defenses block as the bottom
row below stats, containing only the icons. Individual defense labels stay hidden
except for hover/accessibility. Empty defenses still omit the block; Training
remains sheet-only. Optional SDK `section` supplies this placement without module
CSS or moving existing active condition badges. This supersedes earlier wording
that removed the Defenses block itself.


## Dashboard summaries

Cards use the shared evaluated model for HP, AC, level and proficiency. Training
and long Defense blocks are omitted; the complete sheet retains all trait and
training cells. Nonempty defenses are compact indicators with no visible label.
Core renders named glyphs and fixed colors; labels remain accessible and on hover.
Cold uses a blue snowflake, poison a purple droplet and fire a red flame. Other
mapped damage types have distinct glyphs; unknown/custom or lengthy qualified
entries use a neutral shield pointing to the sheet. Resistance, immunity and
vulnerability remain distinct in the label, never inferred from color.

Existing condition badges (including numeric exhaustion) come first. Defense
indicators use the remaining eight-entry budget, reserving a shield for overflow.
Unknown defenses are not shown as absent. No calculations or source data change.
Optional icon/color presentation was introduced in Core 0.26.0 with SDK 3.11 /
UI API 3.9 (Core ADR-0083), with neutral named-icon fallback on older hosts.
CI/release builds pin published Core 0.27.1 (previously v0.24.0). Runtime manifest
floors remain unchanged: Core >=0.24.0, module API >=1.8, UI API >=3.7, roll API >=1.0. No new module assets or dependencies.

## Appearance preferences

ADR-0008 keeps appearance in the character sheet's Theme dialog. Theme and
light/dark surface are character-owned `flags._sheet_delver.theme` and
`flags._sheet_delver.appearance`. Existing character themes remain authoritative;
characters without a saved theme use their class default. Unscoped legacy browser
appearance values are ignored because they cannot identify a character.

The chooser previews stat tiles and stays open for comparison. Owners save through
public SDK Actor mutations, which preserve permission checks and reject failures.
A failed save remains visible without changing the selected theme or falling back
to a global browser setting. Late saves cannot update another displayed character.
Other legacy sheet settings retain their existing behavior. System default follows
Core appearance; Light and Dark override only that character's surface. Light preserves each class’s original surface RGB channels at80% alpha for
card surfaces and85% for other surfaces, on a neutral sheet canvas without a page-wide theme gradient.
It does not mix those colors with white; text retains the original theme palette. The appearance
chooser follows Core’s player appearance tokens and light/dark setting, independently
of character theme. System default follows Core’s current light/dark appearance. Explicit Light and
Dark remain character overrides. Light keeps its neutral canvas; Dark retains
each class’s colors with a lighter canvas shade around darker panels. Cleric uses
a silver/slate dark variant of its normally white/silver palette.
The persisted default value remains `theme`; existing characters need no migration. Preview exteriors show that canvas, while their ability cards
show the theme surface. Only the card and accent colors belong to the character.

No generic D&D Settings tab is registered for character appearance. SDK settings
panels remain available for future genuinely general D&D settings; there is no
reason to register an empty panel or change Core's mechanism.

The sheet uses original CSS frames and stat silhouettes, existing licensed fonts
and shared focus/disabled controls. Core's world background and settings surface
are not replaced. Further use/rest flow changes remain ADR-0008 checkpoints.

## Spell controls

`CatalogSpells` filters evaluated spell cells and displays level-specific slot
pool metadata supplied by the shared casting evaluator. Slot counters show consumed slots filled and available slots empty, retaining separate pact pools.
Clicking a box spends or restores one slot through the existing validated edit
descriptor and SDK Actor mutation. Errors stay inline, pending writes disable the
pool, and authoritative actor updates determine the display. Cantrips remain at will.
Spell shortcuts receive their Cast/Use label and availability from the shared
consumption planner. Ordinary Cast stays at the spell's base level or designated
pact pool and disables when depleted; it does not offer higher slots automatically.
Granted spells use their configured costs: free limited uses spend the owning
item/activity counter, while explicit slot costs still spend slots. Neither the
spell name nor a feat/background origin implies a cost. Exhausted Use stays
disabled even if slots remain; deliberate alternate casting stays in the inspector.
`simpleSpellConsumption` is a UI confirmation policy: an exact one-slot decrement
or single non-destructive use can execute immediately after server review. The shared
operation hook retains its in-flight lock and receipt across review/execute,
refreshes the Actor, and preserves interrupted operations for status recovery.
Ordinary casting/use shows a spinner inside the initiating button; the review
dialog is not mounted during simple loading/success, including the interval between a confirmed payment and the Actor refresh. It opens only for actual
review, choices or recovery.
Server authorization, fingerprints and command-journal write authority are
unchanged. Complex costs and multiple activities retain explicit selection/review;
ordinary casting never implicitly rolls or applies target effects. Qualified additional-damage uses (currently 2024 Divine Smite) expose separate Use and Cast shortcuts when both are configured. The rules projection groups damage alternatives that share one payment; it never groups free uses with slots or infers costs from bonus-action timing. Each shortcut spends only its declared resource, retaining the paid context for optional inline damage. Critical hit and the saved Core audience are respected; damage is neither required nor rolled automatically. Unknown multi-activity choices retain their inspector.

The detail inspector observes the existing confirmed paid-use context. When a new
operation supplies inline follow-through, the inspector closes to expose it.
Cancellation, rejected execution and failed refresh do not create that transition.
An inspector opened after an existing paid use stays open. This is presentation
state only: it adds no requests, resource writes, timers or command retries.

## Play presentation

`CatalogFilters` provides the same pressed-button control across Spells, Actions,
Inventory, Features & Traits, Background and Notes. Filtering only selects existing
descriptors; All retains every entry, including unsupported/custom data. Search
intersects the selected category, and filtered entries keep their inspectors and
commands. Filters are local to the mounted tab, with no Actor preference writes.

Shared evaluators provide action-economy, attack, limited-resource and feature-origin
facets. Categories can overlap (for example, an attack may be a bonus action).
Limited Use includes configured costs and bounded use pools, even when exhausted.
Actions list groups use the same order and labels as the filter definitions. Each
row appears once under its first matching category, putting Attack before Action,
Bonus Action, Reaction, Other and Limited Use. Overlapping filters still include
the row; this changes neither its action cost nor its resource behavior.
Explicit feat types take precedence over class/species grant roots, preserving
feats selected through class advancement. Inventory filters and sections share one
category vocabulary/order: Weapons, Equipment, Armor (including shields), Consumables,
Tools, Containers, Loot and Other items. Equipped/attuned state does not change an
item's category; container contents retain their type and parent label. The former
Backpack/Attunement facets are superseded. Other items retains custom/unidentified
entries without revealing hidden equipment properties.

Background separates biography/background documents, personality/alignment/faith,
and physical appearance fields. Notes keeps the existing character-owned shared
Organizations, Allies, Enemies, Backstory and Other flag fields. These are not
private Foundry GM notes; the underlying editor paths and permissions are unchanged.

ADR-0007 refines the existing catalog sheet without changing rule or command
contracts. Desktop statistics remain mounted across tabs. Below 1024px, HP and
compact play statistics remain available while ability cards appear on Overview;
Checks & saves stays in the header. Spell groups share desktop headings and keep
per-field labels on narrower layouts and for assistive technology.

`rules/shared/presentation.ts` selects cells for rows and inspectors. A shortcut
pair comes from one named activity, and additional variants remain in Actions.
Inspector headers prioritize those same action descriptors and evaluated context;
Details retains all original cells. Condition previews show active and unresolved
entries, including levels; excluded/immune entries remain inspectable. No display
selection changes preparation, authorization, resource spending or stored data.

## Player action flow

[The interaction audit](audits/2026-12-05-sheet-interactions.md) defines the remaining
sheet-wide cleanup. Player controls express game intent; journal phases and status
reconciliation are internal. Shared operation recovery now covers the selected individual controls. Cast costs,
attack/damage rolls and effect applications still use separate operations; there
is no shared end-to-end spell-use context. The interaction audit AF-01–08 records
this distinction and the proposed composition work. Timed/scene/concentration
lifecycle deferrals remain unchanged.

Rest opens a read-only server preview with distinct Short/Long Rest titles and
selectable class Hit Dice. Take Rest rebuilds the plan and executes behind one
button if it matches the displayed recovery. Changes to the plan refresh the form
before applying it. Confirmed results are cleared automatically; closing/reopening
does not display the previous rest. Retained receipts are queried automatically,
never replayed. Old confirmed/rejected/abandoned reviews are discarded from the UI;
partial/uncertain results refresh current values and remain explicitly incomplete.
A new rest requires another deliberate click. Exact authorization, fingerprints,
random recovery receipts and expiry ordering remain in the server journal.

The shared reviewed-operation hook now supports read-only preview and returns its
result to the caller. Its clear operation resets both storage and mounted state.
Other dialogs retain their current confirmation policies until audited adoption.

The rest preview supplies class labels, per-die formulas, total/spent/available
counts and contextual recovery controls. UI submits only class IDs/counts and
healing/reset choices. The server bounds and validates selections, derives every
formula from the shared hit-die planner, and includes per-die roll receipts and
class/HP updates in the existing rest journal. Constitution, healing defenses and
HP caps apply per die; multiclass pools remain separate. Batch selections are
bounded to40 dice per operation, with the existing64-step journal limit retained.

Take Short Rest spends the selection and completes resource recovery once. The
optional Roll selected Hit Dice action spends/heals without finishing the rest,
allowing another die after a result without recovering class resources again.
Automatic healing defaults on; turning it off still spends and rolls dice but
leaves HP untouched (unless a separate maximum-HP reset was selected). Closing an
unsubmitted selection spends nothing; completed dice rolls are not undone by Close.

Long Rest writes the same class spent counters used by Short Rest. Recovery follows
the authoritative world rulesVersion: modern restores all; legacy restores up to
half the total, minimum one. No player edition override is exposed. The long-rest
summary presents available dice before/after, rather than internal spent counters.

Reset maximum HP is offered only for a recognized nonzero stored tempmax adjustment
whose prepared/effective values agree. It clears that adjustment and clamps HP if
needed; it never edits/removes arbitrary effects. The option defaults off for Short
Rest and on for an eligible Long Rest. Ongoing effect expiry keeps its existing
shared rules and explicit coverage limits. The initial preview loads without an
implicit reset, then selects the supported Long Rest default.

The former always-visible new-day checkbox is removed. Recover daily uses appears
only for a spent, identified daily/dawn/dusk resource when the world calendar allows
manual recovery. It is unchecked by default: a rest does not prove a daily recharge
time passed, and no calendar time is advanced. Calendar-managed resources remain
owned by their existing mechanism. Existing callers without rest options retain
the previous command contract; no public SDK/API floor changes.


## Roll configuration and manual totals

The D&D sheet retains its configuration dialog for prepared ability, weapon,
scaling and critical choices. Core's generic SDK RollDialog lacks those extension
fields. Both use Core's `sheetdelver_roll_mode` browser preference; D&D reads it
when opening and saves audience changes. Invalid/missing storage falls back to
Public Roll. There is no additional preference store or Foundry connection.

Ordinary catalog checks and damage/healing formulas accept Manual Input as a final
total, including modifiers. The adapter validates the current lifecycle, descriptor
and selected choices before returning a numeric constant with a Manual total label
and `dnd5e.isManual` flag. No dice or additional bonuses are applied. Core's existing
authorized actor-roll route posts it to chat using the selected audience. Non-finite
values, unknown choices, formula injection and unsupported descriptors are rejected.

Automated death-save and activity-response journal commands do not expose this
final-total input: their outcome contracts remain separate, and a total does not
supply the natural die required for death saves. HUD initiative retains its existing
SDK manual-final-total contract. No Core/SDK contract or compatibility floor changes.

## Current rules architecture


Application of Actor effects, configured forms and root item enchantments admits
indefinite display-only effects and `shortRest`/`longRest` expiry through the shared
`effects/duration.ts` boundary. Previews name the rest event. The existing rest
journal removes those roots and their qualified local dependent graphs; no timer
or parallel cleanup service is added. Re-enabling an existing copy resets expiry,
while a new already-expired template is rejected. Numeric durations, other events,
concentration and external dependencies retain their separate restrictions.



Effect update confirmations accept Foundry's changed-field acknowledgements rather
than requiring whole-document replies. Exact identity and each requested value
must be acknowledged; the command then checks a full owner-visible Actor snapshot
against the reviewed source plus those changes. Enchantment activation, dependency
links, activity-effect re-enabling and form re-enabling share this mechanism.
Activity removal recognizes the exact native v14 `ForcedDeletion` marker, followed
by the same full-source absence check. Missing acknowledgements, unrelated edits
and uncertain outcomes still stop the journal without replaying writes.


Effect applicability shares `effects/duration.ts` across Actor bonuses, item
enchantments and local parent dependencies. Numeric durations still need clock or
combat context. With no numeric duration, native display-only temporary flags and
event expiries retain the stored expired bit; genuinely permanent effects ignore
a stale expired bit. Disabled, hidden, malformed and conditional states retain
their separate checks. Reading this state does not run expiry events, remove
dependents or broaden the permanent-application workflows.

Legacy ScaleValue data normalizes before progression lookup: numeric type becomes
number, and truthy dice `n`/`die` values replace `number`/`faces` using native
migration precedence. Inherited levels, formula aliases and class-feature damage
therefore share the same conversion. Zero aliases do not erase current fields;
source documents and unrelated advancement types remain unchanged.

Activity visibility and effect-application/Enchant/Transform/Summon profiles share
`activities/relevant-level.ts`: positive-level spells use their current cast level,
otherwise a configured class takes precedence over character level. Qualified
absence of that class yields native level zero; ambiguous, concealed or malformed
class data remains unavailable. Native legacy activity selectors move from
`enchant/summon/transform.identifier` to `visibility.identifier` on the private
normalized copy. This fixes multiclass Wild Shape profile selection without
implementing creature replacement or scene placement.

Qualified scalar predicates share native empty/default-value and relational
semantics in the filter evaluator. Unknown inputs remain distinct from known
absence; false and zero are not empty. String/string ordering stays lexical,
while other primitive relational inputs use numeric conversion. Qualified class collections support `has` with level subfilters and `empty` in
effects and rolls. Missing/hidden/ambiguous classes or unregistered member fields
remain unavailable, including on an empty collection. Other collection inputs and
locale-dependent case folding remain outside this qualification.

Class-level predicates share an explicit collection snapshot across initial effects,
configured checks and damage rules. A class absent from a qualified owned-item list
reads as native `undefined`, not zero or an unknown formula. Relational comparisons
use native coercion only for already-qualified scalar inputs. Missing collections,
unknown class identities, malformed levels, duplicate class identifiers and concealed
class data remain unavailable; unknown predicate namespaces are not opened up.

Damage-only activities expose critical choices only when their native
`damage.critical.allow` is true; Attack activities retain their existing behavior.
The shared builder applies selected scaling, conditional critical bonuses and one
critical-only bonus across parts. Save and healing activities do not inherit this
permission. Typed damage/utility enchantments feed that same path, and utility roll
names label existing roll descriptors. Native chat-button visibility and automatic
prompt flags are not adopted as new SDK behavior.

Spell inspectors consume shared component/material cells from `rules/spells/details.ts`.
Only spells with the material property expose material description, GP cost,
supply and consumed status. Empty component sets differ from unavailable data;
unknown/custom properties do not invent native components. Ritual and concentration
requirements remain descriptive, separate from execution. Spell level, school and
material enchantment leaves use native typed schema registration before casting,
grouping and inspection; source documents are unchanged. This does not automatically
spend material supply or coins, or create concentration effects.

Dependency visibility is distinct from lifecycle cleanup. An Actor-owned effect
has no native `dependentOrigin` for suppression, so a stored dependency UUID alone
does not remove its bonus. Item effects/activities look up an exact local effect
ID; an absent parent is null, not inactive. Known inactive parents still conceal
riders, and malformed collections or unresolved existing-parent rules stay gated.
Item-level grants retain their separate UUID/visibility qualification. Copy/removal
operations preserve and inspect dependency flags; this does not implement external
or concentration cleanup.

Shared action context follows native scalar eligibility before resolving numeric
formulas: Self/Touch ranges, permanent durations and Self target counts ignore
unused values. Selected scalar inputs use the bounded deterministic compiler;
invalid, random or unresolved expressions remain pending even without an `@`
reference. This inspection path never executes a roll or starts a timer.

Spell/activity context enchantments use the shared item schema registry for
activation, range, duration and target-count/template leaves. Spell inheritance
and explicit activity overrides consume the projected fields; concentration and
duration qualification use the same values before effect application. Native
Number, Boolean, String and Formula operations retain their existing semantics.
Dynamic default template units and expiry changes remain unregistered. Registering
these fields does not create scene templates, select targets or execute timers.

Activity cost inspection reuses the consumption engine's bounded formula binding
and fresh activity context. Deterministic costs show quantities; supported dice
show an unrolled resource change for review, not a missing-rule placeholder.
Unknown references stay unavailable. Inspection neither rolls nor spends, and
resource review remains authoritative for scaling, affordability and writes.

Private source normalization follows native Save activity migration: a nonempty
scalar save ability becomes a one-element array, and an empty string becomes an
empty array. Current arrays and malformed non-string inputs are preserved for
validation. Check and Attack ability fields remain scalar; scalar Check associated-skill
identifiers follow native SetField cleaning. Every sheet/action
consumer receives this same normalized copy; stored documents are unchanged.
Legacy spell preparation/sourceClass fields also normalize once: prepared mode
becomes spell casting, always-prepared becomes state2, and Boolean preparation
becomes numeric. Explicit current method/prepared fields win. Nonempty sourceClass
follows native replacement of sourceItem; class casting and counts therefore use
the same origin as activity execution. Normalization never persists a migration.


Initial/final Actor Set effects and item enchantments share `applyTraitSet606`.
It includes D&D's signed `add` removal wrapper, JSON array casting and ordered
updates; `subtract` remains literal. This replaces separate initial/item handlers
and the older final-trait assumption that add always means bare Set union.

Actor and item effect conditions share `initialPredicateData`. Item-local leaves
remain separately qualified, while Actor leaves use the same registered reader.
This does not move item enchantments later in preparation: their conditions still
see the earlier snapshot, before initial Actor effects. Unknown keys stay unresolved
and false conditions exclude the contribution without invalidating the item.

Native character resources (`primary`, `secondary`, `tertiary`) share one schema
registry for numeric counters, recovery flags and labels. Initial/final effects,
formula aliases, predicates and origin/recipient substitutions use that registry.
Earlier capacities and prepared roll filters keep their pre-final snapshots;
current costs and rests use final fields while journal comparisons retain source.
Nullable integers follow native field operations without an invented numeric cap.
Malformed parents and unregistered pools remain unresolved; unrelated unknown
effects prevent resource recovery from assuming an effective maximum.

Permanent character effects and configured forms accept registered raw status sets
whose native application creates no riders or concentration-end prompt. The shared
`effects/status-application.ts` boundary checks every stored status, including
secondary statuses, and supplies a readable condition preview. Existing copies
retain their status set on re-enable. No conditions are inferred from names;
Incapacitated/Dead are admitted only when the recipient's qualified concentration
count is zero; active or unknown concentration retains a targeted recovery message.
Previews and writes share the recipient snapshot, so newly started concentration
invalidates an earlier review. ConditionData presets, exhaustion/concentration,
Unconscious riders, custom statuses and attached rider metadata remain separate. Existing condition
and immunity preparation consumes the resulting effect after application.

Activity enchantment controls share `effects/item-activity.ts` with the resource
registry. Existing native activities accept minimum/maximum level, attunement,
identification and magic requirements, spell-slot policy and scaling permission/
maximum. Numeric, Boolean and formula helpers retain native field semantics.
Availability and resource review consume the same projection; no UI-specific
calculation or creation of missing activities is involved. Custom schemas and
malformed parents remain unavailable. Timing and scene behavior are separate.

Attack/check/save enchantment inputs share the native activity schema registry:
critical threshold, attack classification, base-damage inclusion, response abilities,
associated skills/tools and roll/DC bonuses. Numeric, Set, String, Boolean and
Formula operations reuse existing helpers. Prepared-only save DC bonus starts
empty before effects; a persisted cache cannot inflate it. Shared attack, damage
and independently prepared recipient responses consume the projection. Chat-button
visibility and automatic save-damage application are separate, unmapped behavior.

Cast configuration enchantments share the activity field registry: native level,
ability, ignored component properties and challenge overrides. Prepared changes
flow through the existing cache creation/refresh comparison. A stale copy cannot
roll until its casting adjustment is refreshed; content, uses and identity stay
intact. Cast level is a nullable NumberField, while the casting consumer separately
requires valid spell levels. Source UUID redirection and native use hooks remain
outside this field mapping.

Creature-profile enchantments use `effects/item-creature.ts`: existing Summon and
Transform rows accept typed counts, CR formulas, level bounds, labels and restriction
sets. Summon bonuses, matching controls and size/type choices feed the same shared
profile inspection. Numeric match overrides start null because their native schema
is not persisted; stale cached attack/save values cannot become authoritative.
Effects cannot create a profile, redirect its UUID or repair malformed parents.
Resulting creature statistics, selection and scene placement remain separate work.

Item resource fields are registered by native schema in `effects/item-resources.ts`:
ActivitiesTemplate item types and existing native activities support numeric spent
counters and maximum-use formulas. The private projection feeds the established
remaining-use display, formula references, cost review and rest recovery. Writes
follow native prepared-counter semantics while journal before-values use stored
source; effects are not algebraically reversed or removed. Malformed pool parents,
missing activities and unsupported item/custom-activity schemas stay unavailable.

Existing native cost and recovery array entries accept formula enchantments through
`effects/item-consumption.ts`: consumption value/scaling and item/activity recovery
formulas. The projection never creates an entry, redirects a target or changes a
recovery period/type. Cost and rest engines retain formula evaluation, dice review,
affordability and journaled source writes. Missing/custom rows and malformed parents
remain unavailable.

Numeric actor, item and damage-part effects share `effects/numeric-operation.ts`.
It implements D&D's wrapper around NumberField operations: bounded add/subtract
preserve values already beyond the bound, and upgrades/downgrades from a qualified
schema-null input become overrides before field cleaning. Individual schemas still
own rounding, limits and nullable overrides. Unknown prepared states do not become
zero; unsupported formulas/bounds remain explicit. Source controls stay unchanged.

Permanent activity effects use `activities/effect-application.ts` and the
`activity/effects` route. Linked Item profiles reuse the existing caller-bound
source resolver: declared readable compendiums and observer-readable world/owned
Items only. The source receipt participates in the preview token and is read again
before dispatch. Native compendiumSource/duplicateSource identity decides whether
to create or re-enable; the granting activity retains its own origin/profile ID.
Source data stays detached and hidden/denied source errors remain generic.
The shared dialog previews an exact resolved profile for a
caller-owned character; origin and recipient formulas use independent contexts.
Casting level is reviewed separately from resource spending. Source-copy identity
matches native re-enabling, which retains earlier substituted changes. New copies
store exact activity/profile origins without fabricating chat or clock context.

The server rebuilds the plan, checks both owners and world/source revisions, and
journals the SDK operation with exact acknowledgement/readback. Both characters
refresh afterward. Source fingerprints retain compendium and duplicate-source
identities. Timed/concentration effects, lifecycle-bearing statuses, rider/dependent
graphs, third-party hooks and other-player requests remain unavailable. Applying an
effect does not infer a hit/save result or consume a resource.

Character level is derived from visible class records before initial Actor effects.
`shared/level.ts` separates that base snapshot, the initial-adjusted level used by
derived preparation, and the final level used by fresh formulas/activity gates.
Earlier proficiency, XP thresholds and embedded scale advancements are not rebuilt.
HP per-level bonuses and tier use the initial-adjusted level; later changes retain
those caches. Current cantrip scaling, form/enchantment profile eligibility and
one-time effect replacement share the final level. `details.tier` is prepared and
available to final effects; persisted level/tier caches are never authoritative.
These projections do not add class levels or apply advancement choices.

Configured permanent forms use `activities/forms.ts`, a shared choice/plan builder
for the native Transform form branch. The activity dialog posts identities to the
module `forms` route; the server rebuilds the plan from fresh owner-authorized
source. Relative activity/profile origins match native form detection. Creation,
re-enabling, switching and allowed No-form removal use the existing command journal
and SDK Actor effects, with source/world revalidation and exact readback between
steps. An uncertain step stops the rest; this is not native atomic `modifyBatch`.
Existing forms retain their previously substituted changes when re-enabled.

Form application targets the current character only. Formula replacement separates
origin activity data from target Actor data, which has no owning-item aliases.
Timed/concentration forms, lifecycle-bearing statuses/riders, dependent graphs, external form sources,
third-party hooks and creature replacement remain explicitly unavailable. Permanent
re-enabling does not invent an authoritative world/combat start timestamp.

Prepared class references include hit-die additional/spent/max/value fields,
denomination and the native legacy `hitDice` alias, plus counted class/subclass
spell preparations. They reuse the existing pool and spell-origin calculations;
item formulas, class-qualified formulas, filters and application substitutions
share the snapshots. Die strings enter only registered expression aliases.
Capacities keep earlier Actor inputs; completed pool aliases never feed their own
preparation. Stored cache values, concealed sources and ambiguous class identities
remain unavailable. Resource edits still operate on canonical source counters.

Schema Boolean effects and registered D&D character flags use separate native
coercion rules. Shared `logic/preparation/boolean-field.ts` handles supported
primitive deltas and exact string `true`, rejecting unresolved references;
character flags retain native `_prepareFlagChange` preprocessing. Actor hover,
item flat attacks and custom damage reuse the schema path. The type-aware item
registry additionally covers equipment/attunement/identification, consumable
replacement/auto-destruction and spell material consumption. Prepared values feed
existing consumers; source controls and reviewed writes remain separate. A
concealed source cannot be revealed by its own projected identification change.

Class/subclass spellcasting snapshots are prepared from completed Actor values
before final Actor effects. `shared/class-casting.ts` owns preparation maximum,
levels, combined attack and save DC. Scoped item and unique class/subclass aliases
feed formulas, roll filters and enchantment substitution; the class preparation
summary uses the same snapshot. Unequal melee/ranged spell bonuses do not enter
the native combined attack. Concealed/ambiguous class links, unknown formulas and
self-referential persisted caches cannot supply fallback values. Casting preparation
walks the owned collection in native order: earlier completed casting fields and
spell counts accumulated so far can supply formulas. Within a class, preparation
maximum/levels precede attack formulas. Each class then prepares its hit-die pool
using its completed casting fields and earlier class pools. The final aggregate is
exposed afterward; earlier Actor-derived values stay cached. Current spent counters
reuse those prepared capacities across healing, resource costs and rest. Later/self
capacities and arbitrary object traversal remain unqualified.

Selected-species movement, senses, hover and special text are prepared once before
initial actor effects, using the same exact `system.details.race` resolver as
creature type. No singleton or display-name inference is used. Actor movement
values and explicit zero senses retain native override behavior; effects applied
after inheritance cannot trigger a second fallback. Missing/concealed/ambiguous
links make inherited values unknown while independent recorded values remain
usable. Source controls still use the unmodified source context.

The shared deterministic parser maps explicitly registered standard Math functions,
including integer rounding, roots, logarithms, trigonometry and bounded multi-input
helpers. It never evaluates JavaScript or configured function callbacks. Static
function subexpressions are folded before SDK dice submission, so mixed formulas
such as `1d6 + pow(2,3)` can run as `1d6 + (8)` without extending the host grammar.
Random function arguments stay intact for the existing roll-grammar gate. Unknown
functions, invalid domains, unbounded outputs and scripts remain unavailable.

Item numeric enchantments use `effects/item-numeric.ts`, a type-aware native
schema registry shared with the existing actor numeric cleaner. Quantity, armor,
Dexterity caps, training, physical weight/price, container capacities, weapon
ranges and spell preparation retain their individual rounding, limits and null
semantics. Weapon range fields are numeric; spell range remains a formula.
Changes feed the existing private projection and consumers, preserving stored
source controls. Unregistered fields and unresolved formulas remain explicit.

External permanent enchantment profiles resolve exact Item ActiveEffect UUIDs
through caller-readable world/owned Items or declared, allowed compendiums.
Resolution stays server-only; the shared evaluator consumes a detached map.
The granting activity remains the origin for substitutions and relative riders.
The existing dialog loads and refreshes these previews automatically/on request.
A preview token binds source receipts, character, selected level and world identity;
application rebuilds it and checks the linked sources before each write. Stale
previews return a definite zero-write result so the player can refresh. Concealed,
ambiguous, denied or undeclared sources remain unavailable without revealing names.
Removal uses the stored exact bundle and does not need the template to remain
readable. Timed/concentration profiles and unsupported riders remain separate.

Experience thresholds, percentage and epic-boon counts are prepared once from
class levels and stored XP before initial actor effects. The native default
level0–20 table and30,000-XP boon interval live in `shared/experience.ts`.
Initial/final XP field changes retain those cached values; registered fields
serve formulas, conditions and the existing XP cell. Its editor retains stored
XP. Persisted min/max/percentage/boon caches are discarded. At level20 the native
Infinity maximum remains unavailable to finite formulas; absent leveling settings
leave mode-dependent cap values unknown. Custom CONFIG progression and automatic
level/boon awards remain outside this mapping. The already-declared
`dnd5e.levelingMode` setting now affects preparation, so its changes invalidate
prepared models through Core's existing contract. No compatibility floor changes.

Leveled condition statuses are prepared before actor-effect predicates. Exhaustion
clamps to its native maximum and grants Dead at level6 independently of optional
penalty automation. Preparation is private; no status documents are created.

Permanent spell enchantments offer available casting levels in their existing
dialog. Ordinary levels use prepared slot capacities; linked levels respect the
grant’s configured range. The owner-bound `enchantment` preview action returns
shared profile/target previews without writes. Apply independently validates the
selected level and substitutes from a private scaled item, preserving native
explicit-level versus linked Scaling precedence. Neither preview nor application
changes source flags or spends slots. The UI retires previews on character/session
changes and sends choices, never replacement effect payloads.

Stored effect-bundle removal includes exact Cast-activity spell caches, following
native activity deletion cleanup without relying on a browser hook. Copies are
deleted before their granting activity; duplicate, stale or concealed cache
identities block the review. Unrelated source spells remain untouched.

Spell pools share initial current/override effects and final current/maximum/override
composition. Final overrides do not repeat progression, and later maxima do not
repeat Pact clamping. Display, roll references, spending and rest read the same
prepared pools; write preconditions retain the original source counter. Unsupported
fields and unresolved maxima remain unavailable.

Configured roll predicates distinguish active, absent and unresolved current-character
statuses. Active binary statuses bind to1; exhaustion binds to its actual level,
independent of optional penalties. Known absent statuses remain undefined for
predicates, not invented numeric zeroes. Static active Actor-owned concentration effects supply the native count; item
status providers do not become actor concentration sources. Timed/hidden providers,
conditional sources and changing concentration limits remain unavailable. Runtime
dependent cleanup is separate from this local count. This roll snapshot does not expand the
initial-effect predicate phase.

Carried weight, capacity, thresholds, multiplier and percentage references share
one prepared physical calculation. Final numeric effects change those individual
fields without recomputing earlier percentages or thresholds; sheet rows read the
same values as formulas. Weight uncertainty does not erase known capacity.

Exhaustion recovery checks native `dehydration` and `malnutrition` status IDs,
not the condition-property names used internally by Foundry. Disabled providers
do not block rest recovery.

Attunement preparation resets the non-persisted count and normalizes private item
flags after item enchantments, before initial actor effects. Magical equippable
items with an attunement requirement count once per document; quantities and loot
do not count. Nonmagical items lose their prepared requirement, and items without
a requirement cannot be attuned. Initial formulas read the prepared count; final
count/limit effects are independent. Hidden or unresolved items make the count
unavailable. Controls only offer attunement for eligible items; source stays intact.

Class hit-die pools share one class-context calculation across display, counter
editing, healing, activity costs and rest. Additional-dice formulas resolve class
level/scales and completed pre-final actor inputs; later actor bonuses affect
fresh healing rolls without enlarging the pool. Invalid pools remain unavailable.

Prepared item/activity use counters are shared formula inputs. Item limits are
resolved against the completed actor snapshot before final actor effects, then
activity limits with their original ability modifier; fresh
rolls retain these counters while reading current actor bonuses. Spending, rest
limits and enchantment substitution reuse that context. Unknown capacities remain
unavailable. Rest recovery formulas still use native item context rather than
inventing an activity modifier. Source counters are changed only by reviewed SDK
operations, not preparation.

Activity previews and attack profiles share native item-level/scaling resolution
with enchantment application. Stored increases reach damage, criticals, utility
formulas and default amount selections; cantrips retain character-derived Scaling
while explicit item-level flags keep their native precedence. Invalid or
out-of-bounds defaults remain unavailable instead of silently using base values.
Explicit damage increases remain separate from roll-data references: linked spells
prefer the configured Cast delta for `@scaling`, even when selected damage dice
use a higher cast level. Bonuses, critical extras, damage predicates and resource
formulas share that rule. The clone flag controls `@item.level`; zero usage
increase preserves its existing value or linked fallback.

Check/Save activities expose current-character rolls and an optional owned-character
response action. `activities/activity-level.ts` supplies the same private selected
spell context used by effect application; eligible Cast/Forward methods share
`linkedRollLevels` with damage rolls. Prepared item/actor associations are retained,
and original flags/slots remain unchanged. The response dialog offers valid levels;
server preview, token and replay checks bind the selection. DC and origin activity
bonuses use that selected level while responder checks remain independently prepared. Associated
skills/tools use native default abilities unless the activity overrides them;
training, conditional bonuses, modes and limits reuse the shared check evaluator.
Origin activity bonuses and DCs are prepared separately from the responder's
abilities, training and roll rules. Tool bonuses resolve in responder roll data.
The existing roll dialog handles choices. The `activity/response` route requires
ownership of both characters, rebuilds both contexts, binds its preview to source
fingerprints/world identity and uses the command journal with the shared SDK roll
service. Revalidation occurs before dispatch; uncertain receipts are never replayed.
Definite pre-roll rejections clear the retained UI operation and offer Refresh
preview; they are distinct from a lost roll acknowledgement.
Core owns chat visibility and the responder is the speaker. Receipts omit totals. For non-blind rolls, the command confirmation reports
success/failure against the prepared DC using the native total comparison; no DC
means no outcome. Natural1/20 do not override ordinary check/save totals. Blind
receipts and confirmations omit the outcome too. No requests to other players,
scene targeting, damage application, resource spending or effect creation are implied.

Permanent linked-spell enchantments use the existing exact cache resolver for
origin and target item context. Configured casting level feeds visibility and
profile gates, formula substitutions and prepared uses. Native explicit-level
flag precedence stays distinct from linked/cantrip Scaling. Stale source/settings,
missing magic/attunement and unknown context remain unavailable. Application
still uses the owner-bound journal and does not spend resources or run timers.

Casting summaries use the shared bonus evaluator: deterministic scale expressions
contribute to displayed totals, random bonuses stay in executable rolls, and
unresolved references remain unavailable. A Bless-style attack bonus no longer
makes the spellcasting summary pending.

Native plain term annotations (for example minutes or radiant) are separated
from arithmetic before SDK rolls. Utility units and damage formula labels remain
in the shared descriptors; annotation labels do not apply typed damage or change
critical/scaling arithmetic. Malformed/nested labels and unsupported SDK syntax
remain unavailable.

Fresh execution views retain their earlier formula inputs for cached resource
predicates. Late proficiency/scale effects therefore cannot silently change an
item-use condition while ordinary roll references remain current. The original
source and prepared attack proficiency remain unchanged.

Enchantment application uses the originating activity's casting modifier,
prepared item/activity use counters and ordinary/cantrip scaling. The target
retains its own item context, without an invented activity modifier. Current
actor references can change with final effects while prepared resource capacities
remain fixed; substitutions are stored once. Linked casting uses the exact configured cache; consumption context
is still unavailable here.

Permanent enchantments can grant up to32 same-item activities/effects and source-linked items. The server
stages the parent disabled, confirms copied effects and activities (including
remapped effect and forward references), and enables it last. Native creation
hooks therefore cannot collect a second bundle. Every SDK write uses the existing
owner/world/source checks and journal; an unknown result leaves the partial
bundle disabled for inspection/removal, never automatic replay. Source templates
stay unchanged. Qualified static binary status grants and activity templates retain
their statuses; templates stay inactive and direct grants follow parent/equipment
suppression. Their removal uses the same exact dependency graph. Container bundles,
advancement-bearing/nested grants and timed or lifecycle-bearing status riders
remain outside this bounded workflow. Unconscious requires a separate Prone
document; exhaustion/concentration/custom statuses are not admitted as static grants.

Cast riders resolve exact caller-readable spell sources before any writes. Fresh
cache identities are allocated for the receiving item; caches are created and
confirmed before attaching their Cast activities. Native update hooks find those
copies and only refresh casting adjustments. Explicit native parent cleanup
references cover an interrupted attachment as well as completed grants. Source
revisions are checked between steps. Source spells with transferred effects,
stored dependencies or nested Cast copies remain excluded. The parent stays
disabled through staging and uncertain outcomes are never replayed. Offline native
method verification does not establish live transport or operator acceptance.

Source-linked ordinary items/features share caller-bound preflight and staged
creation with linked spells. Copies preserve their content, quantities, equipped
state and effect/template identities; old container links are cleared. Native
`dependentOn` and enchantment-origin flags point to the receiving enchantment.
Those reverse links provide cleanup without duplicating them in the parent’s
legacy dependent list. Only Cast caches need explicit forward cleanup links.
Summon and Transform definitions are preserved without executing creature creation
or transformation. Their attached effect templates still pass the same lifecycle
checks. Containers, advancement choices, source dependencies/application origins,
nested Cast/Enchant activities and unqualified effect lifecycles are rejected before
writes.
No inventory quantity is removed from the source, and no resources are spent.

Existing items granted by an exact permanent enchantment on another item of the
same character use one shared dependency resolver. Active parents allow actions,
transferred effects and resource recovery. Inactive parents suppress those paths;
item-local enchantments still prepare, matching native behavior. Unknown, nested,
external or time-dependent parents remain unavailable. This also governs supported newly created grants; arbitrary container bundles
and concentration effects remain separate.

Configured roll predicates receive qualified selected-item scalars/Sets and
prepared uses, plus scaling value/increase for the current variant. D20 and
ordered damage allocation share this snapshot. Unknown item internals and target
state remain unavailable; the Scaling object itself is not treated as a number
in comparisons. Selected ammunition contributes its physical properties to damage
conditions without duplicating bonuses on later parts.

Resource maxima share deterministic formula binding with other catalog outputs,
including mapped string scales. Item/activity counters, edit limits, spending and
rest recovery use the same prepared capacity. Fresh amount-limit formulas can
see final scale changes while their item-use references retain earlier capacities.
Random or unresolved maxima remain unavailable; source counters are not rewritten
by preparation.

Consumable attacks use Tavern Brawler proficiency and only ammunition offers
base damage. Other consumables retain explicit activity damage; direct ammunition
attacks do not inherit weapon-only ability damage bonuses. Selecting ammunition
for a weapon remains the existing separate setup choice.

Fixed healing accepts native blank nullable dice fields. Range, target, duration
and activation formulas share cast/cantrip scaling and prepared spell-modifier
bindings. The actor's configured casting ability supplies that cached modifier;
final changes update its own alias without recalculating it from a late ability
change. Deterministic powers fold before SDK execution; random powers remain
unavailable under the existing SDK grammar.

Standard size effects use native ordinal add/subtract/upgrade/downgrade rules.
Initial size feeds carrying capacity; late size is displayed without rebuilding
that capacity. Special senses are combined with species once before effects;
movement/sense text then shares ordered literal string operations. Enchanted
activity notes and descriptions flow into the existing sanitized detail view.
Conditional prose is not interpreted as automatic damage or target effects.

The shared formula binder resolves deterministic parenthetical dice counts and
faces after known references. It emits literal SDK dice, preserving surrounding
random expressions and critical/scaling behavior. Plain zero dice become zero;
random, fractional, negative or oversized operands and zero-count modifiers remain
unavailable. This is formula support, not automatic spell rider creation.

Ability maxima use the native nullable NumberField and prepared default20,
separate from current scores. Initial and final changes feed shared formula
bindings without clamping the score. Species hover is prepared once before
initial Boolean effects; final hover and terrain-exemption Sets feed movement
inspection without repeating species or speed preparation. Terrain exemptions
are descriptive here; scene pathfinding remains outside the module.

Permanent enchantment removal and rest expiry share one stored-dependency
resolver. Exact same-character effects, activities and items are removed before
the parent through the existing journaled SDK driver. The modal reports attached
removals. External, concealed, cyclic, concentration-linked or oversized graphs
remain unavailable; dependent containers must be emptied first. Unknown receipts
stop the operation without replay. This does not resolve the native runtime registry outside the authorized
character snapshot. Same-item creation uses the staged workflow above.

One DamageData field mapper handles weapon/consumable bases, healing and exact
existing activity damage parts. It composes numeric, formula, Boolean and Set
fields, including modifiers and scaling, without replacing arrays or creating
missing indices. Native numeric cleaning and nullable defaults are retained;
unknown fields/operations and unresolved deltas remain explicit. Item Set
upgrade/downgrade use subset relationships and multiply preserves the set.

Inventory transfers include up to32identified items in a container hierarchy.
Nesting follows the native five-level limit. The shared planner validates all contents before dispatch; the journal creates
parent-first copies with acknowledged new IDs, then removes source children
before their containers. Both characters require current ownership at each step.
An uncertain copy prevents source removal; interrupted removal retains confirmed
copies and requires inspection. This is not a cross-actor atomic transaction.
Dependency-bound/advancement items and unowned-recipient trade remain unavailable.

Executable formulas use the existing SDK numeric-die limits, separate from the
broader deterministic preparation evaluator. Unsupported arithmetic, oversized
terms and excessive nesting remain unavailable before dispatch. Fractional native
proficiency counts emit the equivalent ceiling number of dice; half proficiency
retains its floor/ceil division. Ordered success/failure counts, odd/even counts,
deductions, margins, recursive rerolls and explosions join the shared modifier mapping for rolls, criticals,
scales and recovery. Count modifiers require explicit targets, matching Core. Ordinary roll pools
support ordered keep/drop and explicit success/failure counts. Criticals copy
whole pools; scaling changes top-level terms rather than pool children. Nested
pools remain unavailable because the current SDK evaluator rejects them.
Static extrema preserve modifier ordering across newly added results and stop at
the1000-result contract bound. A non-finite/unavailable maximum disables powerful
critical construction rather than omitting its bonus. Scaling validates syntax
without requiring a terminating minimum. Unbounded recursive modifiers matching
every face are rejected before dispatch; actual randomness remains Core-owned.
Core0.19.3 already supports these modifiers, so compatibility requirements stay unchanged.

Class preparation formulas resolve mapped numeric and deterministic string-scale
expressions through the shared binder. Narrative, random or missing inputs remain
unavailable. The obsolete unconditional “casting remains to be mapped” placeholder
is removed; unresolved fields retain their specific explanations.

Damage receipts calculate concentration DC from net HP plus temporary HP loss,
with the native modern cap30 and uncapped legacy behavior. Qualified active
character concentration effects produce a reminder; unavailable applicability or
settings produce conditional guidance, never automatic effect deletion. Disabled
automation and zero concentration limits suppress reminders. The existing save
dialog supports alternate concentration abilities through shared descriptors,
rebuilding bonuses, proficiency and roll modes together. Cleanup remains manual.

Forward → Cast paths reuse the Cast activity’s canonical spell copy. Eligible
alternatives carry their own bounded levels or cantrip resource amounts. Server
review rebuilds exact owned identities, checks every forwarding link and applies
only the selected outer costs. Fixed, scaled, chained and pre-upcast methods share
the same model and journal replay validation; cycles and unresolved maxima remain
unavailable. This does not execute destination hooks or create targets.

Numeric owned progression effects (number, CR, distance and usage) now compose
in either preparation phase. CR/usage retain their nonnegative bounds, usage
retains integer cleaning, and distance units/recovery periods stay separate. Final
changes update fresh formula aliases and displayed progression, while retaining
initial bindings for earlier capacities and prepared statistics. Missing/ambiguous
owners and unresolved deltas remain unavailable; source scale caches are ignored.

Legacy enchantment attack/save aliases route through the same current activity
fields. Damage-part add/override expands into each attack/damage/save activity,
and into healing bonus/custom formulas; later damage-type changes include the
new parts in priority order. The old tuple encoding uses its first row, matching
native6.1.2. Array multiply/upgrade/downgrade retain existing parts. Subtract also
retains them because its newly constructed DamageData delta is a distinct native
model, not a structural match. Healing uses the corresponding formula operation.
Invalid payloads and custom operations remain explicit. All work uses the private item projection, never source migration.

Activity resource formulas derive owning-item remaining uses from source maximum
and spent counters, and slot values from shared casting. Signed fixed or SDK-rolled costs
can restore item/activity uses, hit dice, existing material stacks or mapped
actor/slot counters. Hit dice restore in configured denomination/size order, capped
by each class’s spent count. A matching class/stack must already exist. Uses spent
floors at zero; generic counters follow native subtraction without an invented upper cap.
All costs and recovery are reviewed together through the existing command journal;
an unpaid requirement prevents the whole operation. Signed dice totals use the same
roll-once receipt and journal as positive costs; missing material documents are not created.
Preset item scaling now feeds resource formulas. Native usage scaling replaces that
formula flag only for a nonzero selected increase; the stored flag does not add
consumption scaling steps. Cantrip formula scaling remains character-derived.
Converted consumable scrolls use shared validated base/casting-level metadata.
Their fixed level feeds item formulas, capacities, rolls and effect substitution;
usage costs apply the fixed level increase without an actor slot or adjustable
amount choice. Other item types and malformed level metadata remain unavailable.
The shared dialog uses “Review resources” and shows before/after changes.

Effect predicates use unique owned class levels and a complete pre-collected binary
status snapshot. Hidden, timed or circular status providers prevent absence claims.
Original transferred item effects with no application origin may use their owner's
formulas; created/external-origin copies keep their substitution boundary. Numeric
critical flags reach fresh attacks/damage in both phases. Attack labels show the
critical range; selecting critical damage and mastery target consequences remain
manual. Weapon inspectors show mastery choices only for recorded base-weapon training.

Owned numeric ScaleValue effects start from resolved advancement values, never
persisted `system.scale`. Initial changes update shared bindings and displayed
progression once after projection. AC formula add/override grants retain armor
and shield restrictions and feed the existing shared maximum-formula selection.

Effect normalization applies native field aliases once, including the legacy
initiative flag’s operation/value shim. Nullable sense ranges use Foundry NumberField
arithmetic and comparison semantics before species fallback; source stays unchanged.

[ADR0004](adr/0004-data-driven-character-rules.md) and the
[active audit](audits/2026-11-27-rules-catalog.md) govern the catalog refactor.
The0.5.0 release removes the separate experimental designation. Historical implementation notes below
explain retained code; they are not the current queue or current support claims.

The accepted [presentation plan](adr/0005-character-sheet-presentation.md) follows
the [live visual audit](audits/2026-11-30-sheet-ui.md). Its first checkpoint adds a
full Overview, wider content pages and one structured inspector. Page-specific rows, bounded native text translation and biography/notes now use
shared projections. Local-host desktop/tablet/phone convergence is recorded in the visual audit; final operator acceptance is separate from implementation.

`shared/action-context.ts` supplies inherited spell/activity context and uses the
existing deterministic formula evaluator at the recorded item level. It does not
replace cast-level choices or claim unavailable references are zero. Spell rows
keep preparation, time, range, target, uses and named shortcuts in stable columns.
Inventory weapon shortcuts retain their action identity; every alternate mode
remains accessible in the common inspector. Effect source eligibility remains
separate from item enchantment scope.

`shared/description.ts` translates supported inline previews from evaluated action
cells. Explicit inline configurations never silently select a default action.
Unresolved UUID/Embed/reference content points back to Foundry; no macro execution,
external document fetching or source HTML mutation occurs. `CatalogProse` applies
SDK sanitization and hides unrevealed secret sections from non-owner rendering.

`shared/narrative.ts` maps native biography/characteristic fields and the existing
`flags._sheet_delver.notes.<section>` fields. Each edit uses an explicit Actor leaf
patch through the public SDK and existing owner checks. No localStorage note
fallback or private-note claim. The SDK rich-text editor uses its `onSave` contract;
errors retain the draft and close only after a successful save. Plain characteristics
use text entry. Read-only users receive no edit controls.

Item-granted spells use the same `spellCastingChanges` mapping for creation and
refresh. A changed Cast configuration exposes Refresh spell and suppresses stale
linked rolls/spending until its adjustment is refreshed. The owner-only command
updates the exact existing native casting enchantment through SDK effects.update;
it preserves the spell's ID, source content, resource state and other effects.
It revalidates the actor/world and uses the command journal for uncertain receipts.
Same-source refresh needs no compendium read. A changed source UUID uses the
explicit replacement workflow described below; duplicate caches or a missing
casting enchantment still require resolution in Foundry. Casting-level choices
are described below. Refresh is not source-content synchronization or rider creation.

Adapter roll callbacks and initiative require supported current world context
before consuming catalog descriptors. Retained presentation data cannot authorize
rolls after that context becomes unavailable.

Core-authorized source and declared world settings enter this pure pipeline:

1. `shared/normalize.ts` clones source and applies supported native schema aliases.
2. `effects/plan.ts` identifies visible effects, eligibility and missing context.
3. `effects/items.ts` projects supported permanent item enchantments privately.
4. `effects/project.ts` applies mapped initial actor changes; conditions and shared
   calculations prepare the character. `effects/final.ts` captures qualified cached
   numeric outputs and applies final changes without re-running earlier dependencies.
   The resulting `CharacterRulesModel` is shared by reads and operations.
5. `CatalogView` formats that model in themed desktop and mobile layouts.
   The user-selected composition is not a replica of D&D Beyond. It never interprets raw Actor rules.

The sheet mounts the SDK `PageHeader` without a heading, keeping character identity
in the sheet and dashboard navigation in Core-owned chrome. Its placement covers
the catalog and retained legacy layouts. Compact saving throws and skill rows use
model-provided training/ability metadata. Defense and condition summaries open the
existing themed dialog for full inspection. Content tabs use compact grouped rows; full values, descriptions and limitations
open in the shared detail dialog. Editable counters and quick rolls remain visible. Shared
`BaseModal` supplies title labeling and theme-scoped control styles for edit,
recovery, health and inventory dialogs. These are presentation choices, not a
second calculation path.

Inventory uses a dedicated compact renderer: category/container labels and stack
weights come from the shared evaluator, while currency, capacity and editable
counters reuse existing cells. Search and grouping are presentation only. Item
names open the themed detail modal with descriptions and existing controls;
mobile rows retain labeled values without horizontal scrolling. Unidentified
items retain their restricted projection. Granted-spell controls read “Add to
spells” or “View spell”; the underlying loading/consumption behavior is unchanged.

`shared/presentation.ts` adds grouping and summary-cell metadata after evaluation:
spell levels, class/species/features, activity types and effect status. It does
not recalculate rules or alter operation descriptors. `CatalogSectionList`
consumes those summaries across Actions, Spells, Features & Traits, Background,
Effects and health summaries. Spellcasting pools collapse into compact
rows; zero-capacity slots remain available in inspection. Background documents
appear with character identity on Background. Notes remains an explicit placeholder.

`CatalogView` mounts one content page at a time. Prominent bordered navigation buttons mark the selected page. The same top ability/stat rows and HP panel stay mounted across every tab;
Overview adds saves, skills/tools, senses and training. The shared presentation
helper exposes death-save cells inside HP only at known0currentHP, without
changing their existing roll eligibility. HP uses equal-height Current/Max/Temp columns with Heal/Damage entry points;
Max opens health details. Hit dice open from the rest dialog before recovery review; concentration is available through Checks & saves immediately left of the header rest buttons;
existing rest and SDK dashboard navigation remain accessible. Values and operation
descriptors still come from the shared model. The mobile bar optionally registers
with the existing SDK bottom-navigation contract (introduced in SDK2.3.0 / UI
API2.2.0), reserving clearance for Core tools. No compatibility floor changes.

`CatalogDetailModal` is shared by those lists, inventory and defense/condition
inspection. Applicable Description, Actions, Effects and Details sections separate
prose from mechanics while retaining every cell and existing operation. Effects
are linked by exact authorized owning-item IDs, not names. Base eligibility and
item-enchantment status are not relabeled as active character effects. Hidden
items do not gain effect or activity content. BaseModal restores focus without
scrolling to the invoking control when nested or top-level dialogs close. Owned spells, features and inventory items carry references to their
already-evaluated activity sections, so dialogs expose the same rolls and resource
actions as Actions. Lists show up to two related quick rolls, with further actions
in the dialog. Hidden item projections do not acquire related actions. Prepared
spell labels are formatted without changing the stored numeric edit values.

Action sections mark summary cells in the model. The generic renderer keeps rolls,
DCs and counters visible while collapsing diagnostic details; it does not select
raw rule fields to decide which values to show. Feature summaries reuse those
evaluated action cells, including partial/unresolved results and temporary HP.
Effect inspection reuses the applied numeric contributions rather than treating
Set, scalar or registered-rule changes as failed numeric previews.

The adapter publishes `derived.catalogCharacter`. Dashboard card summaries and
combat HP/hit-die counters consume that model too; missing values never fall back
to a conflicting older projection. Older cards/layouts remain a noncatalog fallback. Class/species/item catalogs
organize source mappings and progressions; shared functions handle arithmetic,
formulas and dependencies. Exact owned grants and advancement roots supply scale,
resource and spell context. A shared class-owner map links subclasses and their
features to the owning class for both progression and casting. Subclass/background
sections show linked grants, recorded choices and resource summaries; missing or
ambiguous class links remain explicit. Stored grants are not granted again. No native browser,
Beyond service, parallel world store or direct Foundry transport is required.

Combined checks select prepared ability/tool/skill and travel profiles from the same model used by server execution. Partner training does not add partner bonus scopes. Final AC input formulas and speed fields start from prepared values; changing them does not repeat earlier calculations.

Rest expiry is planned from exact rest events and stored, actor-owned dependencies.
The same reviewed operation can remove effects, dependent activities and granted
items through public SDK document APIs. External/runtime-only dependents, including
concentration, remain excluded. Children are removed before root effects, and
unexpected writes stop the journal for inspection rather than guessing success.
Qualified owning-item predicates use the existing item reader; origin substitutions
already stored by native effect application require no additional source lookup.
Other source actors/targets require an authorized prepared dependency contract;
the module does not add a world cache or private host imports.

### Calculations and effects

Shared domains map abilities, proficiency, HP/hit dice, saves, skills, tools,
passives, initiative, equipped AC, movement/senses, traits, casting and activity
profiles. Casting combines ordinary/Pact pools and edition-sensitive progression;
spell preparation and ownership remain separate from slot counters. Weapon/spell
profiles include default ability, training, magic and ordinary damage additions;
cantrip scaling, explicit cast-level/critical formula choices and ordinary custom scaling
terms are supported. Dice-valued owned class scales supply bounded roll expressions. Additive critical
damage honors numeric/maximized-dice world settings, melee bonus dice and activity
critical bonuses. Ordinary grouped/arithmetic critical terms preserve native precedence and duplicate
nondeterministic groups; unsupported dice modifiers remain explicit.

Catalog checks now support proficiency dice (including half-proficiency rounding),
Halfling Lucky, Reliable Talent with advantage/disadvantage, and eligible Elven
Accuracy attacks through existing SDK dice notation. Display/passive totals stay
flat; roll formulas carry the dice. Bounded fractional proficiency counts preserve
the native term; general fractional custom-damage dice remain unqualified.
Check/save bonus formulas resolve `@mod` from the selected modifier and `@prof`
from the selected proficiency term, including expertise, half proficiency and dice.
`@attributes.prof` retains actor context; predicates are evaluated before the roll
formula substitutions. Prepared display totals retain their earlier references.
Fresh rolls omit the proficiency term when its base is nonpositive, matching
native `Proficiency.hasProficiency`; training predicates and prepared flat totals
remain separate. Untrained `@prof` uses the actor's rounded flat term. Registered
check bonuses are evaluated once with the selected modifier/proficiency context.
Formula effects and final proficiency snapshots preserve malformed parent objects
as unavailable inputs instead of replacing them with empty defaults.
Character normalization excludes the vehicle-only quality field from initiative.
Concentration and death-save bonuses share that roll-data mapping: concentration
uses the selected ability and prepared save proficiency, while Diamond Soul death
saves use current proficiency. Invalid concentration ability IDs fall back to
Constitution as in native6.1.2. Cleanup remains separate from rolling.
Native6.1.2 Proficiency, BasicRoll.constructParts, D20Roll and D20Die are the reference. No SDK/floor change.
Ordinary dice-valued scope and registered-rule bonuses now reach checks, attacks,
saves, concentration/death and initiative rolls. Static/passive totals follow
native `simplifyBonus`: a nondeterministic expression contributes zero to that
preview while its full expression remains in the roll. Unknown references remain
unavailable; static zero is never used to hide missing data.

Weapon mode descriptors derive from native properties and flags. The same choices
feed attack and damage rolls, including offhand ability handling, thrown scopes,
versatile damage and critical variants. Dialogs select precomputed model variants;
server preparation remains the authority. Mode selection does not spend ammunition; the resource action does.


Normalization follows native6.1.2 migration aliases for old AC, movement and bonus
shapes without changing stored documents. Effect projection supports declared
initial numeric/formula/set/Boolean/mode targets. HP caps and adjustments, AC overrides/cover,
movement multipliers, sense ranges, resource limits and damage defenses feed the
same shared calculations. Nullable scalars accept explicit overrides; unresolved
arithmetic remains pending. Set operations accept native JSON arrays and removals;
custom trait text stays descriptive. Non-persisted AC/movement fields are initialized
before effects, never accepted as cached source totals. Actor proficiency starts
from class levels; eligible initial effects modify that prepared bonus before
checks, item profiles, DCs and resource limits are calculated. Both `@prof` and
`@attributes.prof` references in that initial pass read its class-derived entry
value. Stored proficiency is never accepted as the base. Global check/save/skill/tool
training follows the same initialization; supported initial effects can grant
training and set scoped D20 limits before the shared roll builders run. Mode counts survive cross-scope
combination. Permanent item enchantments are separate from actor transfer effects.
Mapped conditions include edition-sensitive exhaustion, cover and movement/check
contributions. Initiative rolls combine check scopes and honor declared fixed-score
and ability-score tie-breaker settings; bounded HUD rolls remain unavailable.

Initial effect/change predicates reuse the shared qualified scalar/Set evaluator.
Stored abilities, class-derived level/proficiency and recorded trait membership
read the pre-initial snapshot; earlier changes in that phase do not feed back into
later predicates. Every branch must be understood, including branches that would
otherwise short-circuit. Unknown target/origin/time/derived predicates remain
visible in calculation details, alongside unmapped targets and phases.
Timed enchantments prevent affected item rolls/AC from claiming a complete result;
unrelated sections remain available. `ModuleWorldSnapshot` currently supplies
identity/settings, not authoritative world time or combat duration context. Do not
replace that missing context with wall time or persisted prepared-looking flags.
Initial/final actor/transfer AppliedRules registrations now feed shared ability/skill/tool
checks, passives, initiative, saves (including concentration/death) and attacks.
The existing predicate/formula evaluator composes numeric bonuses, advantage
counts/suppression and die bounds using each configured roll's type and training.
Effect predicates re-evaluate against current roll data; static registration is
not a cached match. Flat attacks skip additive bonuses; fixed initiative keeps
its native passive-mode behavior. Unknown inputs leave affected categories pending.
Damage/healing bonus registrations also accept ordinary dice formulas. Shared
activity evaluation consumes each bonus at its first matching part, respects the
stored valid damage type, and recomputes allocation/bindings for cast-level, weapon
and critical variants. Conditions can inspect damage type, physical properties
and configured attack/critical fields. Healing and temporary HP stay distinct.
Unresolved allocation prevents partial bonus omission. Initial registration and
current-roll effect conditions both apply. Native6.1.2 BaseActivityData, AttackData,
HealData and AppliedRules are the source references.
Permanent item enchantments register supported roll rules separately.
Attack and damage/healing builders collect actor rules followed by the selected
item rules; category grouping is preserved and unrelated items/checks never inherit
these registrations. Disabled, template and duration-dependent enchantments retain
their existing admission boundaries. Qualified source-item scalar/Set predicates
are supported; per-change roll predicates resolve when rolling. Initial/final item
changes share one priority pass. Actor registrations preserve earlier cached/passive
totals and later fresh-roll contributions. Final ability scores, modifiers and Actor
proficiency use the same numeric snapshot. `shared/phase-values.ts` exposes current
formula bindings separately: ability/save and item attack proficiency stay cached;
skill/tool proficiency and Diamond Soul death saves read current proficiency.
Initiative retains its prepared modifier/proficiency but uses the current score for
its tiebreaker. Current modifiers feed fresh rolls and hit-die healing, while
prepared HP, AC, passives, activity DCs and resource maxima remain unchanged.
Recovery and consumption formulas read current inputs without rebuilding capacities.
Unresolved final references remove the binding instead of falling back to an old
number. `effects/final-formulas.ts` composes supported final check/save, skill/tool,
initiative, attack/damage, death/concentration and damage-adjustment expressions.
The private `executionActor` contains these expressions and final training fields;
`executionContext` selects them only for fresh actions. Source and prepared actor
fields remain separate. Invalid formula composition produces an unavailable marker
which consumers reject; it never disappears into a zero bonus.

Final individual save training does not replace the cached save Proficiency object.
Skill/tool dialogs select from six shared ability profiles. Each profile recomputes
current proficiency, ability scopes, registered predicates, bonuses, modes and
limits; the recorded ability, displayed total and passive remain unchanged. The
existing modal renders these choices and server roll preparation resolves them
from the current catalog. Missing profiles stay unavailable, and chat labels name
the selected ability. Combined skill/tool profiles use the higher training and
native dual-proficiency advantage; travel pace contributes to perception profiles.

Skill/tool rolls retain initial `effectValue` while recalculating against current
global training. Their current `value` governs Reliable Talent independently. The
model identifies changed current/prepared training and uses fresh proficiency for
configured roll predicates. Final advantage/disadvantage fields retain their initial
contribution counts and suppression in a separate execution projection. Final
nullable d20 limits apply to fresh checks, attacks, initiative and health saves;
passive scores and fixed initiative stay prepared. Unresolved modes/limits disable
the affected roll instead of dropping the contribution. Formula predicates read the final-pass entry snapshot;
the resulting expression reads current bindings when rolled. Cached-only formula
targets and other later Actor field preparation,
derived-item/target/origin predicates, transformations and advanced activity
choices remain incomplete. These calculations are not full native parity.

Final trait collections and custom text use the same phase boundary. Defense
normalization and petrification grants are captured before late Set/String changes;
late changes do not repeat condition suppression or immunity normalization.
Language/training inspection and reviewed damage application consume those final
values. Literal Set operations reuse the shared field adapter; unsupported
references/predicates remain explicit. A bounded retained-expression registry covers HP bonuses, movement bonus,
encumbrance bonuses/multipliers and spell DC bonus. Final expressions are kept
separate from prepared input data, so cached HP, speed, capacity and DC do not
recalculate. New action references resolve current expressions and numeric inputs
with bounded dependency traversal; cycles/missing references remove the binding.
AC bonus/min and prepared movement-speed fields remain outside this registry,
as do non-trait final collections.

### Actions and source edits

The model publishes check/formula descriptors. The server adapter resolves
`catalog-check` and `catalog-formula` against the current model; client formulas
are never execution authority. Existing SDK callbacks own dice, chat, permissions
and visibility. Check modes and ordinary arithmetic/dice expressions reuse shared
bounded compilers. Initiative HUD uses the same catalog descriptor.

HP/temp HP, inspiration, XP/currency, slots, item/activity uses, quantity, equipped
and preparation controls submit deliberate single-field Actor/embedded Item edits
through SDK documents. Remaining uses convert to native spent counters. Source
edit inputs remain separate from calculated totals. Sanitized descriptions and
source artwork use SDK helpers. No additional host contract or dependency is added.

Health saves share the same descriptors: concentration composes its selected
ability save and local bonus; death saves include global save bonuses and Diamond
Soul, with native zero-HP/counter eligibility. Death saves use the shared native outcome mapper and an owner-bound roll/apply
command. It reads the kept d20 term rather than flattened dice, updates counters,
resets them on stabilization and restores1HP on a successful critical save. Blind
results retain SDK visibility. Missing dice acknowledgements or intervening source
edits leave an explicit incomplete outcome without rerolling. Native hooks and
combat-dependent downed conditions are not applied. Inventory also
exposes attunement state, properties and price from the shared item maps.
`shared/physical.ts` calculates nested carried weight, weightless containers,
configured currency weight and size/Powerful Build capacity. It uses native unit
conversions and declared settings, rejecting invalid container graphs. Native
non-persisted encumbrance fields are rebuilt; thresholds do not create statuses.
The same physical-tree evaluation supplies inventory container cells: nested item
quantities, contents weight, configured capacity and load percentage. Native count
limits take precedence over weight limits, with weight converted into capacity
units. Weightless contents still count against container capacity. Legacy capacity
shapes and container quantity normalize in a private clone. Unknown/hidden contents
remain unavailable. Capacity is informational; moving items, applying encumbrance
conditions and enforcing limits are not part of this mapping.

Shared rest recovery uses `shared/recovery.ts` and the existing server command
journal. POST `recovery` accepts review (actorId, type, newDay), execute or status
(actorId, operationId). Server-owned plans use current owner access, world settings
and source fingerprints; each Actor/Item update is acknowledged and read back.
Duplicate or uncertain operations are never automatically replayed. These writes
are not atomic with independent Foundry edits; partial outcomes require inspection.
The dialog retains only its caller/world/actor-scoped operation reference.

Short rests recover Pact slots and configured short-rest uses. Long rests recover
HP/temp HP, edition-specific hit dice, slots, exhaustion and configured uses.
Daily recovery follows calendar settings and an explicit new-day choice.
Bounded dice-based item/activity recovery formulas appear in the review. The
server resolves references using the shared formula compiler, rolls each once via
SDK, clamps spent uses and retains totals in the journal before document changes.
Status does not reroll; zero-change rolls confirm without empty item writes.
Gritty long rests apply native repeated daily recovery, capped by the minimum
recovery roll and pool maximum. Native auto-destroy/lose-all combinations show
item removal in the review; conditional rolled depletion is labeled before
confirmation. The journal confirms exact deletion and never retries uncertain
writes. Unresolved formulas, rest-expiring effects and native rest hooks/time
advancement are excluded. No legacy rest implementation is
re-enabled.

Class hit-die controls use `shared/hit-die.ts` and POST `health/hit-die`.
One click journals a native-edition die plus Constitution roll, spends that exact
class die and applies capped healing with native healing adjustments. Recovery
from zero HP clears death counters. Temp HP is untouched. The server validates
current ownership, world revision and source before each step; repeated or lost
acknowledgements never automatically reroll or spend again. Chat uses SDK rolls.
Partial writes require inspection; custom hooks and automatic conditions are not
executed. This action does not add a rest or resource review dialog.

Death saves, class hit dice and damage/healing share `useCharacterOperation`:
caller/world/actor-scoped retained operation references, status recovery and no
replay. POST `health/death-save` accepts roll with actorId/operationId/options
(advantage, situationalBonus, rollMode), or status with actorId/operationId.
Server-owned current rules determine formulas and counter changes.

`shared/damage.ts` maps native6.1.2 ordinary damage, healing and temporary HP.
POST `health/apply` accepts apply with actorId/operationId/rows/multiplier, or
status with actorId/operationId. Each component has a type, nonnegative integer
amount and declared physical/falling properties. Current shared preparation
supplies immunity, resistance, vulnerability, deterministic adjustment budgets,
petrification, thresholds and HP caps. The same normalized defenses feed sheet
inspection and hit-die recovery. Temporary HP absorbs damage and never stacks.
Healing from zero clears death counters, including long-rest recovery.

The owner enters already-rolled amounts and applies them in one dialog action.
The server recomputes all changes; caller patches are never accepted. Immune or
full-HP outcomes receive a confirmed journal receipt without a redundant write.
Custom defense text and unresolved effects/formulas require manual interpretation.
Maximum-HP damage, target-origin flags, concentration cleanup, massive damage,
death failures from damage, downed conditions and native hooks remain manual.
This is owner-directed health application, not automatic targeting from chat.

`activities/consumption.ts` prepares combined deterministic resource costs from
current source and shared casting pools. POST `consumption` accepts review
(actorId, itemId, activityId, slot), execute or status (actorId, operationId).
The server recomputes costs; callers cannot supply patches or formulas. Activity
and item uses, exact linked materials, hit dice, supported Actor resource counters
and ordinary/Pact slots are reviewed together. Any unresolved or unaffordable cost
prevents the entire plan. Duplicate targets accumulate; auto-destroy consumables
reduce stack quantity or explicitly remove the final item. A void SDK deletion
requires owner-visible readback confirming its absence.

Rest and spending share the document-change driver and scoped review lifecycle.
Reopening an unexecuted review checks status before enabling confirmation again.
Neither operation promises cross-client atomicity. Upcast costs support additive
numeric amount/slot-level scaling and deterministic additive scaling formulas,
following native per-term arithmetic. Bounded dice costs and signed restoration
use the shared roll receipt and journal. Existing linked Cast/Forward methods
retain their source-owned costs and explicit selected increases. Unqualified
formulas and combat-only pools require manual handling.
Spending does not perform native use hooks, action economy, targeting or effects.

Rolling does not spend resources or apply target effects. Weapon setup choices share
exact matching owned ammunition, magic attack/damage bonuses and added/replacement
damage. Additional ammunition damage remains a separate roll with its own critical
formula. Quantity spending uses the existing consumption review, including thrown
weapons, returning properties and ammunition auto-destruction. Physical damage-type
properties are not applied to a target. Older card/action preparation remains retained
where not migrated. See the active audit for verification and operator acceptance.

## Historical repair and maintenance direction

The October23 [independent QA review](audits/2026-10-23-usability-and-delivery-review.md)
and ADR-0001 amendment supersede the historical next-matrix queue. The current
source retains partial preparation. The October23 repair admits verified native
migration bookkeeping and empty outgoing dependency lists without stripping source
flags. Real dependencies, temporary states and unknown mechanics remain gated.
A shared diagnostic attributes unavailable fields to their source; ADR0008 now
places that technical detail behind an explicit developer display switch. Compact indicators and shrinkable grids keep both layouts readable. Complete player
operations, with proportional regression checks, are the progress measure.

Installed authorized documents/settings are the content authority. Versioned
adapters cover only executable semantics unavailable as source data; avoid copied
content tables and unnecessary global rejection. A representative native character
corpus plus changed-domain comparisons qualifies updates offline/CI. The previous exact6.0.6 gate is superseded by ADR-0002’s minimum-only admission. The mounted unqualified-version canary preserves identity
and descriptive owned source with one compatibility notice;effective actions stay
restricted. A complete version-independent inspection surface remains open.

The review verifies Core0.21.0/SDK3.7 compatibility checks and inventories newly
available public presentation/package APIs versus still-missing general content,
world-clock and concurrency capabilities. D&D minimums remain unchanged. Native
runtime research remains parked; no Core capability is fabricated by this plan.

`info.json` is the compatibility authority. The module requires Core 0.24.0, module API 1.8
and UI API 3.7; the roll API remains 1.0. By explicit owner direction for0.5.0,
`experimental` is false and the module participates in normal registry discovery.
The earlier experimental-release restriction is superseded; coverage limits remain.

The adapter enters Core's deterministic preparation pipeline without writing
derived values back to Foundry. Bounded modern numeric, health, AC/init, equipment and movement/senses domains
now share source/default/qualified-effect preparation. Remaining activity,
spellcasting, trait and legacy surfaces still include raw reads/fallbacks; a
complete native rule interpretation is not implemented.
Core owns authorization, world/session lifecycle, roll execution and shared
chat/media/dice presentation. Use public SDK contracts, not private host APIs.

The historical implementation architecture was defined by
[ADR-0001: complete character lifecycle](adr/0001-complete-character-lifecycle.md)
and the [current audit](audits/2026-10-23-usability-and-delivery-review.md). The planning
reference is the current Foundry-installable D&D system **6.0.6**, requiring
Foundry **14.367+**, with 2024 rules primary. This is a future implementation
target, not a new compatibility claim for module 0.4.1. See the
[native source map](reference/native-6.0.6.md) for exact release provenance and
[verification matrix](plans/0001-verification.md) for completion evidence.

## Native data and maintenance

The [bounded upgrade decision](plans/native-upgrades.md) separates authorized native
content, source defaults and executable preparation. Exact6.0.6 qualification stays
in place. Representative workflow smoke, selected affected suites and deep
interpreter comparisons are distinct entry points; CI tooling runs once.

## Current executable boundaries

Latest bounded M2 behavior includes C73/C74 empty-feat final Actor custom text and
C71/C72 transferred Item Actor-target initial
custom text, with original owned Item/effect IDs and source/default receipts. Existing
Item eligibility/defaults gate those effects. Both layouts, cards and roll intents
consume the same detached preparation. General Item final preparation and Item/condition text
composition remain unqualified; historical blanket initial-Item-text restrictions below
are superseded only by this profile.

- The UI manifest registers the sheet, initiative modal and stylesheet. It has
  no builder/tool/dashboard action. The server entry exposes read-only D&D content
  metadata, caller-owned command status and the reviewed temporary-HP edit route.
  C33 journal/queue infrastructure now serves this bounded M3 operation; other
  domain writes remain unimplemented.
- Bounded source-derived numeric ability/save/skill formulas are available;
  unqualified rules and unknown contexts disable these controls with reasons.
  Weapon/spell controls currently request `item` rolls that the adapter does not
  resolve. They are not complete native activity execution.
- Modern manual temporary-HP replacement uses review/execute/readback/recovery.
  Effect-dependent temporary HP,damage/healing and rest commands remain gated. Selected legacy
  retains partial HP/temp-HP compatibility; complete HD/slot/resource/Item recovery
  remains unimplemented.
- Conditions and appearance include placeholder presentation. Proficiencies now
  expose bounded source facts; modern spell preparation/properties and physical Item weight
  schemas are incompletely read. The active audit records reproducible examples.
- Normal configured d20 bounds use the shared compiler and explicit mode
  readiness. Bounded adv/dis stays gated. The formula-only HUD hook is gated for
  bounds because it cannot express Normal-only overrides; sheet Normal is available.
- Versioned native world settings are declared and decoded from immutable public
  host snapshots. No maintenance migration is needed for these pure projections.

The proposed architecture separates versioned pure rules/preparation, caller
projections, server action/receipt orchestration and UI intent. Dynamic optional
content needs the external host capability documented as E01; other host limits
have bounded qualification tasks. No Core or sibling changes are authorized by
that plan. Native-runtime research remains parked.

The self-hosted fonts and their provenance/licenses are documented in
[assets/fonts/README.md](../assets/fonts/README.md).

## Initiative

Core resolves a saved GM override first, then the module formula, then its
generic fallback. The HUD adapter reuses the module's roll frame and returns
only a roll choice or final manual total. The resolved formula and audience
are read-only; default execution preserves the expression, while permitted
Advantage/Disadvantage choices are explicit overrides.

Sheet bonus/configuration fields do not recalculate the HUD formula. Centering,
scrolling and narrow-screen button layout belong to the shared module frame.
This integration does not provide native Foundry browser-hook/effect parity.

## Preparation limits

Experimental status includes known differences between module-prepared and native
values. The existing prepared-actor tests preserve bounded behavior; they do not
prove complete native rule parity. ADR-0001 implementation is in progress; its complete-lifecycle acceptance remains open. Native preparation-runtime research remains
separate from shipping functionality. No connected native frontend or backend
browser is required for normal module operation.

## Distribution and verification

`info.json` declares the module version and API compatibility. CI/release
workflows use the released Core `v0.19.3` toolchain. Release assets
include the package archive, checksum, catalog manifest and release history.
A module release tag identifies the matching manifest version.

Repository workflow lives in [AGENTS.md](../AGENTS.md); current test commands and
coverage boundaries are in [TESTING.md](TESTING.md). The November30 test audit
retires obsolete intermediate-projection matrices; dated ADR0001 sections below
retain historical evidence, not an active test queue.
The shared contracts are described in Core's
[module authoring guide](https://github.com/sheetdelver/sheetdelver/blob/v0.19.3/docs/MODULE_AUTHORING.md)
and [release process](https://github.com/sheetdelver/sheetdelver/blob/v0.19.3/docs/RELEASING.md).

## ADR-0001 verification foundation

Module-owned `npm test` enumerates tooling and module suites. `npm run typecheck`
explicitly includes every source/UI/server/test/migration hook file, independent
of Core's root exclusions. Both accept `-- --core /path/to/core`. No host files
are generated. `npm run check:package` uses retained temporary data/output and
read-only toolchain aliases; it starts no service.

`npm run test:native-source -- --native /path/to/dnd5e` reads pinned Git objects,
not HEAD. The versioned fixture index distinguishes source, manually independent
expectations and absent native captures. Static inventories do not establish
formula support, grant closure, runtime behavior or native/operator acceptance.

## Rule context and content foundation

`src/logic/rules-context.ts` accepts the host's immutable world snapshot. Exact
system6.0.6 / Foundry14 build367+ is the selected schema boundary; legacy worlds
are labeled `legacy-limited`. This is context readiness, not completed rules
automation or later-build native acceptance. Missing/invalid settings remain
unavailable; the module never applies a local default to an unreadable setting.
CalendarConfig has no declared default because its Foundry field initialization
has not been independently qualified. Consumers must require their own inputs.

`src/logic/native/6.0.6/source.ts` decodes detached Actor/Item identity and
advancement/activity collections. It preserves source fields, editions,
origin/root links and owned IDs. Arrays and keyed advancements are accepted;
collisions, mismatched IDs and unknown types are diagnosed. No decoded value is
written back. The adapter publishes context/capability readiness separately from
its old numeric projection, which remains explicitly unqualified pending M2.

M2's bounded replacements are `src/logic/preparation/skills.ts`, `abilities.ts` and `tools.ts`:
modern PC numeric skill checks/passives, ability checks/saves and independent tool checks derive from
class levels, source ability scores, proficiency multipliers, constant bonuses
and initialized global proficiency targets. `character-profile.ts` shares prerequisites,
class-level proficiency, constant parsing and numeric representation checks.
Source `total/passive/mod/check.value/save.value` are never reused as an oracle.
Adapter execution and both layouts consume the same result/formula. Cards also
consume `characterFacts` with explicit value/status/reason/provenance; missing
facts never select old source/default numbers. C06 corrects DD-R03 across card
projection and both headers/proficiency controls. Known class facts survive
unresolved equipped armor; unknown context/class data/effects remain unavailable. This subset supports
normal rolls and numeric situational bonuses within the released host literal
limit (absolute1e9). C08 restores normal/source/manual advantage and disadvantage
for homogeneous plain d20 selection using existing public Core primitives. Source
modes determine defaults; native-consistent explicit buttons override them.
Focused/hovered buttons preview the actual selected formula. Forty equal-valued
index differences are nonblocking diagnostics, with actual host records unchanged.
This supersedes C07's blanket execution restriction; wider E05 remains open.
Opposed sources cancel to a normal roll;
C11 permits selected source abilities for skill/tool checks; unqualified bonus
expressions and alternate generic ability/save requests remain rejected. It is not
the complete native skill/ability/save/tool interpreter. Active effects,
conditions, equipped equipment/encumbrance, active native Actor flags,
proficiency dice, unsupported abilities and missing inputs yield explicit unavailable
checks. Valid source modes share numeric execution; malformed modes remain unavailable. UI disables them
and passives render an unavailable state instead of a guessed10 within that
tested branch. The [independent review](audits/evidence/2026-10-19-c01-c03-review.md)
identified two exceptions corrected by C04: all four native die-range scopes now
block unqualified execution without altering known totals/passives (DD-R01), and
unknown/unsupported context produces unavailable values and rejects direct rolls
(DD-R02). Legacy fallback requires an explicitly supported `legacy-limited`
profile, never missing prepared checks. Configured bounds, malformed bounds and
combined ranges remain unavailable until Q00 qualifies equivalent execution.
Ability/check/save range scopes apply the same execution gate. Check/save totals
remain distinct from base ability modifiers; a check bonus does not change the
displayed score. Only six standard ability scores0–30 and the explicit numeric
profile are qualified. C06 corrects DD-R04: `roll-initialization.ts` creates
separate detached global check/save/skill/tool configs with verified initial0
for nonpersisted proficiency, preserving persisted bonus/mode/range fields.
Source fields remain unchanged. Effects must be qualified through future phases;
stale source proficiency is never an effect substitute. Eight intermediate-model
arithmetic expectations remain separate from eight source/default expectations.
Other numeric domains (including HP/AC) and the legacy
compatibility projection remain unqualified.

`getSystemDataForUser` and GET `content` / `content/detail` under
`/api/modules/dnd5e/` use only the supplied caller runtime. Catalog supports
`page`, `pageSize` (1–100) and optional `packId`; detail takes a typed canonical
Item `uuid`. The static declared reader cannot page its underlying read; result
paging is module-local and transient. No additional world/content cache exists.
Caller access, native source exclusions and current world identity/revision are
checked around reads. World/owned detail requires observer access. Optional
undeclared packs expose E01 availability only; full reads fail before dispatch.
Owned Items can still be inspected when their original catalog is gone.

Responses allowlist metadata; they omit raw source, flags, ownership and
descriptions. Unidentified names/provenance are concealed. Description rendering
remains an explicit Q03 unavailable state. This endpoint is not a complete
builder catalog/choice validator. Required ItemGrant closure uses exact UUIDs
on caller-authorized supplied sources, with missing/cyclic/limit failures;
optional pools and description/provenance backlinks are not required grants.

Core0.18 lacks world context and caller-safe projection. These contracts are
released in module-api1.5 (Core0.19.0); Core0.19.3 is the selected tested baseline.
The manifest floor and CI/release pins align with that actual dependency.

Skill/check/save intents bind to Actor identity, host world/epoch/context/source
revisions and the current prepared projection. Both layouts use the same
`usePreparedRollIntent` controller. Modern previews and confirmation use the
same `numericD20Roll` compiler as direct adapter execution; unsupported bonus
expressions disable submit rather than showing an executable formula.
ModalHost hides stale roll controls immediately and retires the slot; mounted
callbacks also carry a transition token and an unmount fence so recovery cannot
revive prior intent. This is consumer intent state, not a world cache or a write
receipt protocol. Core still validates the current prepared revision at execution.

`npm run test:mounted -- --browser-tools /path/to/test-tools [--chromium /path/to/executable]`
runs the current Sheet workflow (the same entry as `test:workflow`) with fresh contexts and all
requests intercepted. No fixture service is started. Playwright stays outside
module/runtime dependencies; missing tools fail instead of skipping. Explicit
typing includes `tests/browser`. These mounted module tests use a test SDK
presentation seam and do not establish installed Core I/U or native N/O parity.

C07's `test:public-rolls` launches Core's normal entry point with an isolated data
root, synthetic loopback transport/users, and test-only dependency entropy. A
fixture module calls actual request-bound `runtime.rolls.roll` after public player
login; no private Core import, live Foundry, new module runtime evaluator or
production configuration is used. All901 totals/serialized faces and numeric
distributions match. Forty tied adv/dis pairs retain index1 where exact native
BasicDie retains index0. RV03 confirms all901 selected values/counts, ordered
faces and discard consistency match; no unequal pair differs. Its recommended
plain-profile equivalence records tied-index differences without disabling
otherwise qualified rolls. This does not change Core's generic keep/drop
contract or claim support for die-identity-sensitive rules. At C07 the strict
qualification command exited2. C08 corrects that overbroad criterion and
execution guard (DD-R05), as recorded below. Wider E05 remains open.
Silent numeric execution is qualified only within the bounded fixture; full
Actor-route, chat/audience/critical annotations, installed UI and native/operator
acceptance remain open.

### C08 — DD-R05 correction (2026-10-20)

Review-only checkpoint `89f4645` preserves RV03. C08 accepts its bounded numeric
equivalence recommendation and restores source/manual normal/adv/dis requests.
Twelve unchanged qualified requests first failed and now pass. Native default
button selection and all nine explicit overrides compare against exact
D20RollConfigurationDialog methods at87e94db. Source-mode cancellation, range/
context gates and retained callback protections remain covered.

Qualification requires ordered faces, exact entropy consumption, one correct
retained value, consistent active/discarded states, unchanged totals and complete
distributions. Unequal pairs require exact identity. Equal-index diagnostics are
nonblocking only for plain homogeneous d20 without distinguishable metadata.
Negative oracle tests reject corrupt counts, values, flags, metadata, groups,
modifiers and totals. No host record is rewritten. C07's first-tie dependency and
blanket unavailability are superseded for this profile; historical evidence and
native first-tie observation remain. Wider E05, effects/flags/ranges/groups/
rerolls and die-specific behavior remain unqualified; no new Core dependency.

### Independent tool projection (C09)

`tools.ts` prepares one `derived.tools` mapping and a collection availability
reason. The adapter, shared roll compiler/intent controller and Tool checks
block consume it. Desktop places it below Skills; mobile includes it in Skills.
Presentation only formats the prepared identity, ability, multiplier, total and
reason. There is no second tool cache, transport, rules calculation or evaluator.

The exact Actor mapping key must be one of release-6.0.6's36 tool or4 vehicle
identities. Labels are display-only; Item names, configured content UUIDs and
owned Items never create proficiency or substitute identities. Existing entries
initialize missing ability to INT and value to0 from verified schema declarations;
missing entries create no checks. Required numeric ability scores remain explicit.
The tool schema's INT default is distinct from CONFIG.tools' suggested abilities.

The qualified total is ability modifier + floor(class proficiency × source
multiplier) + numeric tool-local, ability-check, global-check and global-tool
bonuses. Persisted modes from those four scopes combine through the existing
shared interpretation. Initialized global proficiency targets remain0;
nonpersisted tool `bonuses`, prepared `total/mod/prof/effectValue` and stale global
proficiency fields are ignored. No source field is modified. Active effects and
flags remain unavailable until their preparation phases are qualified.

Independent checks use the same plain-d20 numeric execution qualified at C08.
Native selected skill/tool combinations also take maximum proficiency and may
add advantage. At C09 the compiler rejected combination/alternate ability
requests; C11 below supersedes that restriction for qualified skill/tool choices.
Pace,
Item activities, expressions, ranges and shared profile exclusions remain gated.
Range blockers preserve independently known totals; they add no passive bonus.
No tool passive score is invented. The visible boundary and stale-intent fencing
apply to both layouts. C09 evidence is R/S plus isolated mounted/public-host
fixtures, not installed UI or native/operator qualification.

C10 corrects DD-R06: shared numeric roll previews track focus and hover separately.
A focused action takes precedence over hover on another action; blur restores
hover, and neither restores the configured source default. Execution and host
serialization are unchanged. Maintained mounted tests cover pointer exit with
focus retained, keyboard submit, focus transfer, blur and default restoration.

### Configurable source checks (C11)

`prepareSkillToolModel606` creates `derived.checkConfiguration` once per prepared
Actor revision. It holds detached source operands, verified tool defaults,
qualified class proficiency, ability scores/check scopes and exact skill/tool
identities. Nonpersisted targets/counts and prepared-looking totals are excluded.
`configureSkillToolCheck` is the single calculation for independent/default
Skills/Tools, selected modal previews and direct adapter requests. The existing
plain-d20 compiler handles the resulting total/mode and numeric situational
bonus. There is no UI formula, additional evaluator, transport or world cache.

A selected combination takes max proficiency and adds automatic advantage if
both source multipliers are positive, even when a half-proficiency flat bonus
rounds to0. It never stacks bonuses from both resources: only primary local roll,
primary global skill/tool, selected ability check and global check contribute.
Secondary proficiency availability is independent of its unused bonus/mode/range
or ability. Primary and selected-ability ranges still block execution. Global
proficiency remains verified initialized0 until effects are implemented.

Shared modal selectors pass exact IDs and optional ability. Empty selection
means cleared/default; null, malformed, missing or unsupported choices reject
with a reason. Unknown rule options require qualification; existing legacy
behavior gains no combinations or alternate abilities. The modal updates heading,
preview and configured default mode together; all buttons explicitly override
that mode. Changing/clearing the secondary recomputes dependent proficiency and
mode while preserving a valid ability choice. Clearing ability restores the
primary source default. No choice changes the static independent passive score.

Every choice configures a fresh request with its final ability, equivalent to
native #rollSkillTool(config) followed by _buildSkillToolConfig. Native internal
formData changes are a different phase: they rebuild parts/ranges with the new
ability but retain initial process mode. C11 compares and documents both; it
makes no claim of native UI identity. The source/context/model participates in
intent signatures, so secondary source loss retires the whole modal and retained
callbacks; recovery requires a new review. R/S/mounted/public-host evidence does
not close installed UI or native/operator gates.

### Effect eligibility and phase boundary (C12)

`planEffects606` emits detached initial/final changes, stable priority order and
per-effect eligibility decisions in `derived.effectPreparation`. Modern source
uses `system.changes`; initialized missing phase/type/priority use initial/add/
native operation priority. Source remains unchanged. Only proven disabled,
no-change or Item-suppressed effects can currently leave numeric checks ready.
Actual active field changes, filters, statuses, time-dependent expiry, legacy
migration and owned Item preparation stay explicitly unavailable. Nontransfer
Item effects are not harmless: they can change class data before Actor preparation.
This is a static eligibility foundation, not completed effect support.

### Detached initial numeric effects (C13)

`prepareNumericEffects606` interprets the eligible initial numeric field subset
once per adapter preparation. It clones persisted operands, initializes global
proficiency targets to verified0, applies ordered qualified operations and emits
applied-field provenance separately from source. Character facts, abilities and
checkConfiguration consume this same result. No effect output is reclassified
as persisted source. The prepared skill/tool model retains raw post-initial local
multipliers separately from global proficiency targets; independent projections
and configured fresh requests use native scope rules and floor once.

Combined automatic advantage tests both independently prepared proficiencies,
including global targets, while the selected request computes proficiency using
only applicable selected scopes. Effects join roll-intent signatures, retiring
callbacks on relevant provenance changes even if a total stays equal. Source
bonus/mode/range semantics and explicit manual overrides remain shared.

This supersedes the blanket C12 active-field restriction only for initial
NumberField ability score/save proficiency, known local skill/tool multipliers
and global check/save/skill/tool proficiency targets. Finite numeric literal
changes support add/subtract/multiply/override/upgrade/downgrade and bounded
native cleaning. Invalid global choices, unsupported initial source values,
Unqualified FormulaFields,other final fields,filters/status/time/dependencies/Item
phases and custom operations remain explicit unavailable. C48 qualifies only final
Actor-owned roll-mode fields after earlier passive/score preparation. Final source operands must never
be treated as initial inputs to recompute already-derived fields.

### Constant FormulaField adaptation (C14)

Qualified initial add/subtract/override effects on constant roll/passive bonus
operands now share the detached NumericEffects path. Applied provenance keeps
the native FormulaField construction; effective numeric operands feed checks,
saves, tools, skills, passives and fresh configured requests. This is operation
reduction on known scalar inputs, not an arbitrary expression parser. Nonempty
unknown expressions, references, multiply/upgrade/downgrade/custom FormulaField
operations and other final phases remain unavailable. Numeric NumberFields retain
their separately qualified C13 operations. Global bonus effects use detached
initialized globals without laundering malformed source scopes into defaults.

Pinned FormulaField construction is controlled source evidence only. The public
host separately qualifies expected constant expressions and actual module rolls.
Raw nested unary `1d20+(-(3))` is a maintained negative candidate; binary-zero
`1d20+(0-(3))` and the numeric reduction pass. No extra host contract is needed
for this constant operation subset. Source and host serialization remain intact.

### Trusted effect-mode counts and phase ordering (C15)

`NumericEffects.modes` and `SkillToolModel.modeStates` carry qualified initialized
source modes plus actual module-produced counts, ordered overrides and suppression.
They never accept raw source modeCounts as overrides. `applyEffectMode` implements
the qualified initial field operations; `sourceD20Mode` merges those states with
source counts and automatic combined advantage. The result is not obtained by
adding numeric-1/0/1 values or collapsing each field before merging.

Static skill passives use the native passive scope order and resolveMode override
semantics. Fresh skill/tool execution uses the native dispatch scope order and
its advantage/disadvantage booleans, where suppression can mask an override.
Prepared passiveMode and execution sourceMode can therefore differ; both are
independently qualified. UI formats these shared results and keeps manual mode
buttons explicit. Count/provenance changes participate in intent retirement.
Ability/save and tool scopes use the same trusted count semantics.

Twenty-five controlled native comparisons and mounted/public-host requests cover
source poison, negative counts, automatic advantage, cross-scope suppression and
override precedence, including different passive/roll outcomes. Four explicit
unqualified cases remain gated. Literal deltas-1/0/1 only; C48 separately qualifies final Actor-owned mode fields. Other effect
filters/time/Item dependencies/custom hooks and wider values remain separate work.
No native DataModel/Document or operator parity is inferred from these methods.

### Character health facts and command boundary (C16)

`prepareHealth606` reads immutable source, initialized defaults and the shared
initial numeric effect operands. HP override and class-advancement calculations
are identified separately. It preserves base max, effective max, clamped current,
temp, damage and percentage without persistence. HD keeps exact class IDs/UUIDs,
persisted identifiers, source die/spent/additional and independently derived pools.
Raw Actor/class HD totals, HP effectiveMax/damage/pct and CON mod/details.level
are not source overrides. `numericAbilityValue` is shared with checks and saves.

HP and HD availability are independent. HP override need not evaluate unused
advancement/CON/bonus rules. Calculated HP requires complete current-level owned
HitPoints choices, canonical unique persisted class identifiers and known CON.
World character identity, standard d6/d8/d10/d12 HD, integer constant additional
HD and scalar HP bonuses define this bounded profile. Malformed/incomplete/future
choices, duplicate/missing identifiers, broader formulas, Item/effect/status/time
phases and token Actor UUIDs stay explicitly unavailable until qualified.

Cards use `hpProjection`; shared `HpReadout`/`HitDiceReadout` format prepared facts
in both layouts. Unknown context never selects old HP defaults. Selected legacy
retains its separate unqualified projection. Modern health/rest controls are
gated pending M3/M4; generic writes and native healing/rest rules are not qualified
by these displays. Source/default native comparisons are controlled method/phase
fixtures, not native Documents/DataModel/engine or installed/operator acceptance.

### Armor and initiative projections (C17)

`prepareArmorClass606`/`prepareInitiative606` separate source, initialized defaults,
static facts and executable configuration. Modern cards/headers/blocks never use
raw ac.value/init.total or synthetic10/0. AC registry identity/order is pinned;
constant source formulas and overrides are bounded, equipped Item phases remain
open. Legacy source migration aliases are explicit unqualified inputs, while
verified current nonpersisted fields are ignored without modifying source.

Initiative uses the shared d20/mode compiler, separate static score and optional
trailing tiebreaker. Fixed initiative uses the native BasicRoll branch (no entropy),
with inapplicable manual controls disabled and direct overrides rejected. Ordinary
range execution stays gated; valid ranges are irrelevant only to the no-die fixed
branch. Unavailable modern initiative throws through the public hook, preventing
Core's empty-hook default1d20. Canonical UUID/source/context/effect changes retire
roll intents. Combat metadata points at prepared stats and effective HP max using
existing public contracts; explicit GM configuration remains authoritative.

Controlled source captures, public rolls and mounted SDK-seam UI are separate
layers. No installed combat HUD, native DataModel/engine, migration or operator
acceptance follows from these fixtures. Legacy behavior stays separately labeled.

### Equipped armor phase (C18)

`NumericEffects.equipment` holds one detached `prepareEquipment606` result, with
canonical owned IDs, initialized base/magical armor inputs, verified equipment
registry types, source-order armor/shield selection and diagnostics. It is not an
Item cache or persisted preparation. No native getters or source names are trusted
as mechanics. Existing checks can proceed with this bounded equipment profile;
unknown Item/effect/migration/formula dependencies retain explicit reasons.

`SkillToolModel.modeStates` remains the initial passive phase;
`NumericEffects.executionModes` adds the exact post-passive armor Stealth count and
initiative condition counts before qualified final mode changes. SkillToolModel
formats this shared snapshot as `executionModeStates`. This prevents
retroactively changing native passives while keeping fresh roll configuration,
combined/alternate requests, previews and direct execution in agreement. The
prepared equipment identity participates in intent retirement. AC registry
eligibility, shield contribution, caps and warnings use the same equipment result.
Both headers/blocks format one fact; no UI arithmetic or additional world cache.
Source identity, metadata, extension fields and original Item values remain intact.

### Movement/senses source and phase boundary (C19)

`prepareMovement606` creates detached movement and sensory facts. Literal
FormulaField initialization stays distinct from numeric preparation so source0
becomes string"0" and is not accidentally treated as missing during inheritance.
Species resolve by exact owned source ID; unresolved required references never
select the first or same-name Item. Actor and species unit provenance stay separate
and the native inheritance phase performs no implicit numeric unit conversion.
Movement multiplier ignores nonpersisted source poison; max/slowed precede derived
jump. Armor reduction consumes the same selected armor identity plus verified
source strength and initialized ability values. Scalar notes trim in preparation,
preserving original source. Movement/senses and jump availability are independent.

Modern speed/senses no longer expose synthetic30ft or raw flat aliases. One shared
readout drives both layouts and mobile sensory details. Explicit selected legacy
retains a labeled unqualified compatibility projection. Legacy alias migration,
conditions, Item/movement effects, wider formulas/units and canvas/travel automation
remain unavailable or separate ADR scope; these read facts do not authorize writes.

### Range execution qualification boundary (C20)

The test-only range tables/oracle are independent of module preparation. Native
range contributions preserve raw faces and ordered count modifiers, including
crossed bounds. A separate public-host harness preserves actual serialization
and checks entropy, counts/flags, totals, distributions and exact selection.
Normal bounded d20 is qualified; bounded advantage/disadvantage remains gated
under its strict criterion. The plain equal-value index equivalence is unchanged.
C20 adds no runtime compiler behavior; C21 must share normal-range compilation
across preparation, preview and dispatch before removing those normal gates.

### Normal-range compiler and explicit mode readiness (C21)

`prepareD20Configuration` shares source-range validation/aggregation and compilation
across skills/tools/abilities/saves/initiative. Only a qualified Normal mode emits
configured min/max modifiers. `unavailableReason` blocks an entire request;
`defaultUnavailableReason` identifies a known but unqualified default mode, allowing
an explicitly selected Normal alternative without context/data fallback.
`preparedRollReviewable` and default execution readiness are distinct; shortcuts
require the latter. Dialog mode buttons use requested-mode resolution, not the
availability of the currently previewed mode. Held callbacks still validate the
current identity/source/context token before dispatch.

The formula-only public initiative HUD hook cannot restrict overrides, so configured
range formulas are explicitly unavailable there. Character-sheet checks consume
the same prepared normal formula. No synthetic leading term, host rewrite, private
runtime import or compatibility bump disguises this limitation. Fixed no-die
initiative remains separately qualified. Earlier checkpoint descriptions of all
range execution being unavailable are historical; C21 supersedes normal profiles
only. Wider formulas/flags/groups/ranges/phase and installed/native/operator gates
remain open.

### Item eligibility initialization

The shared detached effect plan initializes equipped/attuned defaults only for
release6.0.6's five EquippableItemTemplate schemas, before evaluating transferred
Actor-effect suppression. Origin metadata distinguishes source, missing defaults
and null cleaning and participates in roll intent identity. Other Item schemas
cannot acquire those fields from extra raw source properties. Consumable type and
attunement strings use qualified native trimming; rod/trinket/wand require equip,
ordinary consumables do not. Required attunement still suppresses when unattuned.
Malformed/unknown/legacy-coercion cases and active dependencies remain gated.
This is source/default eligibility plus existing qualified initial changes, not
Item model initialization, creation hooks, Item-target effects or final phases.

### Species source identity

`resolveSpecies606` cleans the stored local reference and resolves only that owned
Item identity. Movement/senses and `prepareSpeciesIdentity606` share the resolver;
no card/header performs its own Item selection. The identity fact is source-only,
so a valid label/UUID can remain visible when unrelated class or movement rules
are unavailable. Canonical identity and edition are preserved without conversion.
Native fallback strings have `source-text` status and no Item UUID; they never
trigger same-name/first-Item substitution. Missing selection, unavailable context
and malformed references have separate statuses/reasons. Both headers expose the
same fact and diagnostics; cards and `getRaceData` share it. Selected legacy first-
Item presentation remains explicitly unqualified. Item effects/grants/prepared
traits do not follow from a source identity label.

### Defense traits

`prepareDefenseTraits606` initializes detached source String/Set defaults and
performs condition-free native ALL/immunity/resistance normalization. Damage and
condition registry identities/English labels are pinned source facts; unknown IDs
are unavailable, never inferred from names. Damage bypasses annotate physical types
only; SimpleTraitField condition immunities cannot acquire a bypass property from
raw poison. Custom text and constant FormulaField damage adjustments preserve
native order/cleaning. Broader expressions remain unavailable per category.

The same prepared category displays feed cards, desktop `Defenses` and the live
mobile `DefensesModal`. Modal content reads current context/source without stored
fact snapshots or write callbacks; accessible heading association uses the shared
frame. A known trait remains independently readable when class/armor preparation
fails. Qualified initial trait-set/constant-adjustment effects use the shared pipeline.
Unqualified active conditions/effect phases gate affected facts; this does
not implement damage application, condition rules or legacy expansion. Preparation
never persists values or creates a second document cache.

### Initial trait effect operands

The detached initial-effect pipeline uses the same StringSet initialization helper
as defense preparation. Literal Set deltas parse JSON before casting; comparisons
use untrimmed operands, with post-operation cleaning and native order preserved.
Registered value/bypass fields alone are accepted; CI cannot gain a bypass field.
Native multiply is a qualified no-op, while upgrade/downgrade require superset/
subset membership and can reorder equal sets. Raw arrays, references and unknown
IDs remain unavailable. This is a bounded typed-field adaptation, not a native
DataModel, condition/filter implementation or another dice evaluator.

Applied provenance records source/default origins, before/delta/after arrays and
actual constant FormulaField construction. Reduced numeric operands are not
persisted field strings or claimed native prepared model data. The existing shared
compiler and current-source intent fences consume these results. Native/operator
acceptance, actual damage commands and unqualified final/Item phases remain open.

### Roll proficiency formatting

Skills and saving throws share `ProficiencyIndicator`, a formatter of already-
prepared effective coefficients. It preserves0 versus unknown, handles the native
1.5 coefficient explicitly and labels2 as double proficiency without inferring a
particular grant. Saving throws map their known boolean to a display coefficient;
null remains unavailable. Static coefficient and execution availability stay
separate, including bounded source advantage. This is not the actor proficiency
bonus or stored armor/weapon/tool training; those distinct values never derive
from the marker. Preparation/preview/shortcut/direct execution are unchanged.


### Source training and language presentation (C27)

`prepareTraining606` consumes the same detached initialized/effect operands and
local skill/tool model as check preparation. It never infers armor, weapon, tool,
language or mastery grants from a name, class, effective roll coefficient or old
prepared-looking fields. Local tool coefficients remain separate from the global
proficiency floor used in execution. Invalid class/ability/roll preparation does
not erase independently qualified local training. Unknown contexts never select
legacy; the selected legacy training projection remains explicitly unqualified.

The prepared training DTO supplies cards and the desktop/mobile Proficiencies
block. Registered groups and canonical English language labels/order come from
pinned configuration/localization methods. ALL languages, selectable Primordial
groups, custom semicolon entries (including duplicates), and positive communication
ranges with known units/defaults preserve native presentation. Missing range
context leaves independently known spoken languages visible with a partial reason.
No ambient user locale/session is read during deterministic preparation.

Individual armor/weapon/mastery source keys retain literal identity and known
canonical reference UUID metadata, with labels explicitly unresolved. These static
native identity references are not pack discovery, a premium allowlist or an
access grant; preparation never reads a private base Item index or fetches content.
E01 caller-authorized enrichment remains external. Additional mastery properties
are conditional stored options, not additional mastered weapons or active Item
execution. Source/mastery fields are persisted; nonpersisted source poison is
ignored. Effects outside the qualified initial local tool subset still gate facts;
source trait-set effects await their own bounded qualification.


### Initial training Set effects (C28)

The same ordered initial-effect pipeline now accepts persisted armorProf.value,
weaponProf.value, languages.value and weaponProf.mastery.value/bonus targets.
`trainingSetField606` provides one pinned identity vocabulary for target validation
and language selection; it is immutable rule metadata, never a world/content cache.
Registered armor/weapon group or base identity keys and language ALL/selectable
keys are distinct from mastery weapon/property identities. Native StringField
accepts wider IDs, but effects outside this independently qualified vocabulary
remain unavailable rather than inventing grants. Specific Item labels still stay
unresolved as established by C27; a known UUID is not content permission.

Source/default/null-cleaned origins, untrimmed delta comparisons, JSON parsing,
priority/order, typed-field results and later presentation stay separate. Existing
Set add/subtract/override/superset/subset and multiply no-op semantics are reused;
no new evaluator or UI-only application exists. Source/raw nonpersisted poison is
unchanged. Cards, both panels, previews and execution share the detached results,
and source changes retire intents even when numeric totals are equal. Filtered,
final, unknown/coerced/reference/custom-string targets and condition/Item phases
remain explicitly unavailable. This supersedes C27's pending initial training Set
restriction only within the declared identity/operation profile.


### Snapshot-invariant effect/change filters (C29)

`constantFilter606` qualifies only root empty JSON definitions and correctly shaped
boolean-only AND/NAND/OR/NOR/XOR/NOT trees. Every branch is validated before boolean
logic; a true OR cannot hide an unqualified property comparison. Unknown operators,
malformed/coerced definitions, data-dependent paths and bounded-size/depth/node
excess remain unavailable. This pure boolean guard is not a roll evaluator or a
replacement-data snapshot. No ambient locale, property lookup, clock or cache exists.

The shared effect plan records original definition/default provenance and result.
A false effect suppresses its changes/status contribution; a false change skips only
that change. Existing type/duration/flag/Item eligibility and malformed-status gates
are preserved. Unknown targets or final phases behind a proven false guard are not
applied. Source definition changes retire held intents even when outcomes/totals
agree and a fixture retains the same source revision. Source is never rewritten.

Pinned native methods show effect conditions cache their first evaluation, while
change conditions use current phase replacementData. C29 is safe across those
lifetimes only because its trees read zero snapshot properties. It does not use raw
source/current derived data as a substitute for native initial/final getRollData.
Data-dependent filters, active conditions/flags, Item/final preparation and wider
formula semantics remain unqualified; Q02a/M2 stay open.


### Effect envelope validation precedes suppression (C30)

Before evaluating an effect guard, the shared plan validates/normalizes each nonempty
change key, supported phase/type and finite priority. False guards can prove valid
unknown targets inactive; they cannot make an unqualified change envelope authoritative.
The same normalized fields feed later condition checks and ordering, preserving
proven empty-key no-ops, source order and typed unavailable reasons. This restores
four malformed/unqualified boundaries missed by C29's whole-effect shortcut. It
adds no source coercion, evaluator, cache, persistence or new roll support.


### Qualified initial scalar filter projection (C31)

The shared filter grammar accepts a second bounded profile: exact and numeric
comparison leaves over explicit integral0–30 ability scores, initialized save
coefficients0/1 and nonpersisted global roll proficiency0 under explicit parent
containers. `initialFilterData606` supplies only these scalar fields and origins;
it is not full getRollData, current derived data, a content/world cache or an
arbitrary property walker. Missing optional roll parents remain unavailable rather
than borrowing C13's arithmetic floor0 as proof of path existence. No formulas,
locale-sensitive comparisons, Item context or final snapshots are evaluated.

Actor-owned effect predicates require a verified first initial evaluation with
no active statuses/riders; per-change leaves require the initial phase. All
conditions are checked before applying any initial change, matching the native
collection/apply boundary. Constant trees retain their phase-invariant path. Every
branch must qualify even when native boolean short-circuit could skip a branch.
Definitions/read values/schema origins enter plan provenance and intent retirement.
Final-only/no-initial effects, derived mods/classes, flags, missing/malformed fields
and source Item replacement remain unavailable. C29's two known initial-field
examples are now qualified; its constant-only helper still rejects dependent leaves.
Unknown-field OR branches remain unavailable.

`initializedSaveProficiency606` provides one proven missing-field default0 on an
existing ability record. It is shared by the filter projection and detached numeric
initialization, so saves/indicators/execution do not contradict the filter. Explicit
persisted0/1 remain authoritative; null/coerced/out-of-profile values are gated.
Defaults are recorded in effectPreparation.initialized and never written to source.
Raw mod/global proficiency poison remains nonauthoritative; qualified effects can
subsequently alter actual operands. This supersedes only the bounded C29 dependent
filter restriction, not wider Q02a/M2 or legacy qualification.


### Command qualification boundary (C32)

Public caller-bound document operations enforce ownership and return actual create/
patch records; embedded/nested parents route through the same SDK. Delete resolves
void. Sequential commit is not atomic and its rejection does not carry earlier
receipts. Journal individual steps rather than assuming a transaction or request-ID
preservation. Public DataStore admission must verify its persisted value by readback;
namespace failure can otherwise resolve without storage. Exact acknowledged IDs
must survive later bookkeeping failure. Executing/unknown outcomes fence that
operation across restart; names, source UUIDs and untrusted tags cannot prove identity.

Core primary reads are source-store reads, not guaranteed fresh native confirmation.
Empty acknowledgements can hide applied writes, and a public absolute patch can
race with an independent native edit while acknowledgement/readback both match the
stale desired value. Actor queues serialize module commands only. Derived-resource
commands need E02's verified native precondition or an explicit conflict-policy
decision. C32 is synthetic public-host qualification; production journal/routes and
native ID/concurrency/operator acceptance remain open.


### Server operation journal foundation (C33)

`src/server/commands/journal.ts` uses public request-runtime DataStore/documents and
server-only crypto for strict JSON digests and review-session identity. Keys bind
module/instance/world/caller/Actor/operation; records contain intent, relevant
fingerprints, ordered step descriptions, context identity, receipts and outcomes,
never a second Actor/world cache. Request-bound domain handlers must construct
plans and revalidate current rules/sources/choices themselves. No generic write
endpoint accepts client patches, formulas, costs or ownership.

The shared coordinator queues Actors across callers; unrelated Actors proceed.
Ownership precedes journal inspection and every write. Domain/owner reads finish
before the synchronous context fence. Persistence must be read back before each
dispatch; steps are individually acknowledged/confirmed and failures stop further
writes. Duplicate IDs return current state; changed intent conflicts. Parsed exact
IDs survive later detail/bookkeeping failures in the returned/local fenced record.
Executing records fence after restart; missing receipts cannot be invented. Prior-
process reviewed records retire, preventing reuse after failed zero-write retirement.
Draft resume and exact-ID reconciliation are future domain work, with fresh review.

`GET /api/modules/dnd5e/commands/status?actorId=…&operationId=…` is inspection only,
requires current owner access and returns only the current caller's operation.
Corrupt records fail closed; source/owner/context changes retire or fence intent.
No automatic replay, speculative rollback or global maintenance mode. Plans are
bounded64KiB/64steps, receipts256 ASCII identities of256 characters plus4KiB details;
aggregate records have8MiB/131072-node/depth24 limits. Future domain handlers must
qualify their acknowledgement shape and bounds before writes. Module-process
serialization is not native/cross-process atomicity; C32/E02's external-edit gap and
native ID/freshness/confirmation gates remain open.


### Reviewed manual temporary-HP edit (October23, C110)

`POST /api/modules/dnd5e/health/temporary` accepts only review (exact Actor ID,
nonnegative whole-number amount), execute or status (Actor + server-issued operation
ID). It accepts no client patch,formula,before-value,authority or execution plan.
The shared health preparation exposes eligibility only for a qualified2024 world
character with ready HP and no initial/final effect on temporary HP,even a same-value
one. Source/default0 is distinct from the prepared effective field. Other health
operations retain their boundaries. This is manual replacement/clearing,not native
`applyTempHP` grant-max behavior or activity execution.

Review binds the server's current source fingerprint and before/after intent to the
existing caller/world/Actor journal. Execution rechecks owner,context,source and
eligibility before its single public SDK patch. Exact Actor identity/temporary-HP
acknowledgement and current owner-gated Core source readback confirm that field.
No unrelated source field is patched. Missing acknowledgements,changed readback,
context or storage failures fence the outcome. A matching stored field on later
inspection never promotes an uncertain operation to confirmed. Public Core source
readback is not an independent native fetch or proof against external-edit races;
E02 remains open. Native hooks/operator parity remain unaccepted.

Both layouts use the same shared modal,public `fetchWithAuth` and host document
invalidate/refresh. The modal persists only a recovery operation ID,scoped by
instance/world/caller/Actor. No optimistic Actor mutation or second cache is added.
Source/access/connection changes retire review actions. After a lost response or
reopen,the user checks status;the old write is never replayed. Prior-operation
inspection queues with execution and retires an unexecuted capability,preventing
a delayed execute after inspection. No source write is dispatched by inspection.
Inspection remains reachable if preparation becomes unqualified,without enabling
a fresh effective edit. Inspection must be
finished explicitly before a fresh edit/review. A prior process's review is retired;
interrupted execution remains fenced by the existing journal. No CAS or
multi-document atomicity is implied. See the [workflow evidence](audits/evidence/2026-10-23-temporary-hp.md).

### Qualified initial collection reads (C34)

The existing initial-field filter grammar now accepts primitive Set membership,
any/all/subset and empty checks for thirteen closed trait paths. Explicit parent
containers are required. `initializeTraitSet606` supplies the same proven StringField
trim/Set deduplication used by detached trait preparation; missing/null values are
verified empty defaults. Typed read provenance stores raw source and initialized
members separately. Unknown literal members are exact source comparisons,not content
lookup,training grants or prepared labels/effectValue overrides.

The grammar shares scalar/boolean logic and validates every branch. Initial inputs
are collected before any ordered initial effect application,including earlier Set
adds/subtracts,and before later ALL/immunity normalization. Schema members never
borrow current derived traits. Source/definition edits enter intent identity even
when initialized members and totals stay equal. Source Item/final/status/flag data,
nested object predicates,iterable coercion,Set equality,unknown paths,missing/malformed
parents and oversized/malformed members remain gated. No second interpreter/cache
or browser dependency. Native primitive/model-shell and unrelated-domain stubs are
explicit in the controlled evidence; full preparation parity is still open.


### Shared base class initialization (C35)

`initializeClassFacts606` owns explicit PC class level/proficiency arithmetic and
class-source provenance. Character facts and initial predicate reads consume the
same result; neither reconstructs values from raw details.level/attributes.prof,
labels or prepared-looking fields. It has no effects/context/transport dependency,
avoiding a cycle through effect planning. Existing context/effect/flag/equipment gates
and caller projections remain separate. Explicit levels0–20 and total<=20 qualify;
missing/coerced class values remain unavailable rather than assuming schema default1.

Native nonpersisted details.level initializes0 before Character base summation;
base attributes.prof is assigned by Proficiency.calculateMod (level0 produces1).
Initial details.level/attributes.prof predicates capture those facts before changes.
Class identity/source inputs enter intent provenance even when totals do not change.
No class-specific namespace,Proficiency object,grant lookup,alternate edition or
class-mutating effect qualification is implied. Missing actor.items is outside the
public FoundryActor contract and tested only at the pure initializer boundary.


### Condition-phase boundary established by C36

Active condition behavior remains gated. Controlled native captures establish that
ConditionData source/default initialization,Actor status aggregation and current
Document.active are distinct phases. Initial collection precedes sorted CI writes;
final immunity can remove a status,but later removal of initial immunity does not
add an omitted status retroactively. An eventual shared condition model must retain
that snapshot and then apply qualified immunity filtering,not recompute solely from
final active documents or trust prepared-looking source statuses/levels.

Poisoned adds native ability-check disadvantage counts before skill/tool/passive
preparation; source/manual/combined mode semantics must retain overrides and
suppression. Type/name does not grant an absent status. Three primitive,93 phase/
mode and372 default-build captures provide groundwork only. Manual/alternate/
initiative/source-boundary qualification and runtime/UI integration remain open;
no dice evaluator,world cache or Native preparation runtime is introduced.


### Shared bounded condition preparation (C37)

C37 supersedes C36's runtime restriction only for Actor-owned nonleveled poisoned
documents: explicit type/status identity,verified primitive defaults,constant guard,
no timing/flags/riders/own changes. Effect admission still validates all change
envelopes before suppression. Nonpersisted source level/isSuppressed/hasLevels and
raw prepared-looking condition maps never supply prepared facts; source is unchanged.

`conditions.ts` captures statuses before initial CI writes,then filters final CI.
Removing initial immunity cannot add an omitted status retroactively. After initial
effects,poisoned adds native disadvantage counts to existing ability checks before
skill/tool passives; overrides/suppression survive. The shared configuration/compiler
continues to own selected checks,alternate abilities,manual choices and execution.
Saves are unchanged. Initiative score uses its own source mode; initiative roll mode
also includes ability-check mode. Explicit Normal bounds retain their separate gate.

`derived.conditions` carries effective status,availability,source/default and phase
provenance. Desktop Conditions and the live mobile Conditions modal format it without
recomputing rules. Known condition facts can remain visible when an unrelated malformed
mode prevents rolls. Context,flags,legacy exhaustion and unknown status sources gate
the projection. Source/context changes retire held roll intents and require a fresh
action after recovery. No condition writes,second cache,dice evaluator or native
preparation runtime. Other conditions/levels,dependent filters,Item/final phases and
broader formulas remain dependency-ordered M2 work; C37 is not complete condition support.


### Exhaustion integration boundary (C38)

Exhaustion remains unavailable pending runtime integration. Pinned comparisons
separate nonpersisted condition-map initialization,ConditionData derived level/status
updates,initial guard/status collection,final CI and lazy roll reductions. The map
is initially empty even when raw source contains99; a false initial guard may leave
a previously prepared map entry without effective status/reduction. Last active
duplicate writes its level in source order. Do not collapse these phases to a sum,
maximum,final Document.active or a guessed status from type/name. Modern reduction
is -2 per effective exhaustion level for D20 tests/passives and5ft per level for
speeds,converted before numeric bonus/multiplier; levels cap6 and add dead. Movement
intermediates/effects/source fields remain separately qualified. The eventual shared
path must feed ability/save/skill/tool/initiative/movement and both condition readouts
without writing source or treating raw prepared-looking maps as authoritative.


### Shared modern exhaustion profile (C39)

C39 supersedes C38's runtime restriction only for constant-guard,untimed Actor-owned
exhaustion with empty own changes/riders. `conditions.ts` initializes the detached
nonpersisted map,assigns levels in source order before initial guard evaluation,
collects statuses separately and filters final CI. Missing/null level→1; positive
safe integer→min(6,level). Source coercions/legacy exhaustion stay gated. Level6 adds
configured dead; no status is guessed from type/name. Guard/CI/duplicate phase facts
match C38. The last assigned level and effective status determine one roll/speed
reduction. Raw map99 and virtual source values cannot override it.

Ability/save,skill/tool model (including alternate/selected checks),passives,initiative
and movement consume the same prepared reduction. Initiative score/roll/fixed remain
distinct; fixed0 is valid. Exhaustion and armor reductions add before conversion,
numeric movement bonus and zero-speed handling; nonpersisted raw multiplier remains
ignored. The conditioned mode path from C37 remains separate from numeric reduction.
Source CI provenance joins condition/default/ID provenance for stale-intent retirement.
Desktop/mobile readouts format effective statuses and levels; no editing/writes.
Other condition types,dependent guards,flags/time,Item/final effects and expressions
remain explicitly unqualified. No extra evaluator/cache/runtime/Core dependency.


### Condition family phase boundary (C40)

Additional types remain unavailable pending runtime integration. Controlled profiles
separate effective statuses,Dexterity-save modes,initiative local mode/score,global
execution modes and no-movement/crawl. Dodging depends on absence of incapacity and
no-movement statuses. Native initiative-specific conditions mutate the local field
before score calculation; an ability/global check mode is a separate roll operand.
A resolved numeric mode0 can retain opposing counts; combining another source must
use those counts,not reconstruct from0. Overrides and suppression retain C15's distinct
passive/dispatch semantics. CI can remove a primary status after collection while
secondary statuses remain even when final Document.active is false.

The fixture's source type/status sets are explicit. It does not construct presets,
infer missing statuses,qualify riders/petrification/other combat rules or extend flag/
time/Item/final/formula behavior. A future shared path must supply the same mode and
movement facts to every consumer/compiler,with no UI formulas or new dice evaluator.


### Shared condition mode/movement profile (C41)

C41 supersedes C40's runtime restriction for the eight qualified family IDs only.
`conditions.ts` emits effective statuses,phase-specific mode descriptors and movement
facts. It preserves primary-type CI suppression before collection and per-status
filtering afterward. Explicit status sets may compose within the qualified family;
missing statuses are never inferred. Unknown types/statuses,riders/changes/flags/time
and dependent guards remain unavailable. Poisoned/exhaustion retain their own bounded
source envelopes and prepared level semantics.

NumericEffects applies ability-phase modes before passives. prepareInitiative606
applies initiative-phase descriptors to a copied local state after initial effects,
then shares that state with score and execution scopes. Local resolved mode and
combined execution mode are distinct; counts/overrides/suppression are never rebuilt
from a normalized0. Multiple initiative-disadvantage statuses produce one native
query contribution. Movement consumes shared noMovement/crawl before reductions and
bonus; native jump overwrite follows max/slowed. No UI recalculation or source mutation.

The versioned condition identity helper separates supported source types from labels.
Dodging/dead are exact stored IDs recognized by pinned condition queries/configuration,
not assertions of a preset/content identity. Their presentation/immunity Set operations
share this map; other unknown values stay gated. Desktop/mobile readouts and existing
roll controls consume prepared facts. Static known facts may remain when a distinct
malformed initiative operand prevents only initiative. No new cache,evaluator,transport
or Core contract. This does not qualify full condition/combat/Item/final behavior.


### Petrification phase boundary (C42)

Petrification remains gated pending integration. Pinned phase captures distinguish
initial collected statuses,Actor.statuses after current-CI removal,and rule-effective
statuses after later immunity grants. Traits.prepareResistImmune applies its initial
status deletions before petrification adds ALL resistance,clears resistance bypasses,
adds poison damage immunity and poisoned/diseased condition immunity. Damage trait
normalization follows; DI.ALL clears DR even after the petrification grant.

Poisoned can therefore remain in the collected Actor status set while its rule effect
is suppressed by newly granted immunity. Recomputing from final active documents or
filtering once before all trait phases loses native behavior. The eventual shared
condition/trait path must retain separate snapshots and feed defenses,modes,passives
and movement without source mutation. These captures use explicit status documents
and initialized defense Sets; no preset/rider/source-bootstrap/combat acceptance.


### Shared petrification trait phase (C43)

C43 supersedes C42's runtime restriction for the bounded Petrified source envelope.
Condition preparation stores actorStatuses after existing CI removal separately from
rule-effective statuses after later grants. condition-traits.ts validates qualified
initialized trait operands and applies only petrification's grant phase to a detached
system: DR.ALL,cleared DR bypasses,DI.poison and CI.poisoned/diseased. Existing defense
preparation remains the single owner of DR/DI/DV normalization and its projections.
Unknown/malformed required operands produce unavailability,never guessed Sets.

C46 corrects the initial C43 composition: check/passive/initiative/movement rules
consume preparationStatuses,which captures current-CI queries before late trait grants.
The Actor snapshot and final effective status readout remain separate. Late poison
immunity suppresses final Poisoned queries without erasing already prepared check
disadvantage/passive adjustment. Final Document.active cannot reconstruct these phases. Context/source changes retire held intents; source and its canonical
IDs/ownership/metadata remain unchanged. No new command/cache/evaluator/transport.
Petrified source statuses are explicit Petrified/incapacitated only; other condition
family envelopes,riders/own changes/dependent guards/flags/time/Item/final/formula
boundaries remain. Full native source boot/combat/operator acceptance remains open.

### Explicit Stunned/Unconscious source boundary (C44)

Pinned phase qualification separates explicit statuses from condition preset metadata.
Unconscious's noMovement query works without incapacity; Stunned alone has no movement
restriction. Both affect initiative through explicit incapacity/surprise only. Dodging's
save advantage is disabled by noMovement or incapacity. An explicit Prone status and
the preset's separate Prone rider are different source inputs; preparation must not
construct either from a display name/type. C44 is qualification only; runtime admission
stays unavailable until shared integration. No automatic downed/combat/preset support.

### Explicit incapacity-condition preparation (C45)

C45 supersedes C44's runtime gate for bounded Stunned/Unconscious source documents.
The shared condition preparer admits only explicit own/qualified family statuses and
keeps constant-guard,empty own-change/rider,untimed Actor ownership boundaries. NoMove
includes Unconscious;Stunned alone does not stop movement. Initiative disadvantage
still requires explicit incapacity/surprise. The same prepared results feed status/
movement/passive/save/init/skill/tool controls and direct execution. No preset or Prone
rider is constructed. Actor/context changes retire intent rather than replay a roll.

DD-R07 was discovered after C45 and corrected in C46: the C42/C43 composition of late
petrification grants before ability modes is inaccurate. Native Character preparation
calculates ability modes/passives first. Final rule-effective statuses cannot replace
that earlier snapshot. Historical C42/C43 arithmetic claims for mixed Poisoned profiles are superseded by
C46;defense/status grant observations remain useful.


### Character preparation composition correction (C46 / DD-R07)

The oracle now executes actual CharacterData.prepareDerivedData with trace-only phase
collaborators to assert order,then composes the independently tested numeric methods
in that order: abilities/skills/tools before Traits.prepareResistImmune. Initiative/
movement arithmetic is tested separately;the bounded late grants do not alter their
queried identities. This remains controlled source evidence,not native model boot.

Conditions now expose preparationStatuses (current-CI query snapshot before late trait
grants),actorStatuses (after current-CI deletion) and statuses (final rule-effective
readout after late immunity grants). Mode descriptors,movement rules and reductions
consume the preparation snapshot. Defense grants/normalization and final readouts keep
their later-phase semantics. A mixed Petrified+Poisoned source prepares disadvantage
and passive10,while its final readout omits Poisoned. Manual/automatic mode overrides
and count suppression/cancellation keep native behavior. Source is never rewritten.

### Final mode qualification boundary (C47)

Final roll-mode fields require a separate execution state. Native Character preparation
has already stored passives and initiative scores before final changes run. Reusing a
mutated final scope to rebuild passive/score values would move the effect to the wrong
phase. The frozen1188-case qualification covers constant Actor fields and raw mode/count
combination separately from source initialization and document phase order. Runtime final
effects remain gated pending integration;other fields/filters/Item preparation are not
qualified by these mode cases.


### Shared final mode execution snapshot (C48)

C48 supersedes C47's runtime restriction for qualified Actor-owned constant-guard
final roll-mode fields. `NumericEffects.modes` preserves initial effects/ability
condition counts used for passives and pre-final initiative scores. `executionModes`
clones those states,adds post-passive armor Stealth and initiative condition counts,
then applies final mode operations in the shared plan's priority/source order. Raw
source and the earlier initialized operand snapshot remain unchanged. Final provenance
records effect identity,key,phase,before/value; nonpersisted raw counts stay ignored.

Skill/tool configuration,ability/save execution and initiative previews/direct adapter
rolls consume that one execution map. Fixed initiative scores retain their earlier
local-mode snapshot. Source/default,manual override,combined proficiency advantage,
suppression/subtraction and Normal-only ranges retain existing compiler semantics.
A malformed initiative source remains local to initiative; unrelated qualified facts
are not hidden. Unknown final fields/values/filters or Item-transferred final modes
remain explicitly unavailable. Effect-plan Item identity distinguishes those final
origins; Item-target and Item-final preparation remain separate qualification work.

No browser formula calculation,second cache/evaluator or write route is added. Both
layouts consume the same projected totals/passives and modal compiler; changed source,
ownership/context or unavailable final intent retires held callbacks and requires a
fresh review. Earlier DD-R01–07 and plain-d20 equivalence boundaries remain.

### Final proficiency snapshots (C49 qualification)

Final global proficiency effects cannot be applied to the earlier operand snapshot.
Native skill/tool preparation stores prof/effectValue/total/passive before final effects;
the fresh builder recalculates proficiency from effectValue and current global targets.
Automatic combined advantage retains earlier prof.hasProficiency. Ability checks/saves
retain their earlier proficiency objects. C49 qualifies these distinctions with frozen
independent inputs and actual bounded methods; runtime final proficiency remains gated
pending integration. Raw persisted:false fields still initialize0 and never become
source overrides. Other final numeric/bonus/Item fields remain separate work.

### Shared prepared and current proficiency (C50)

C50 supersedes C49's runtime final-proficiency gate for qualified Actor-owned constant
check/save/skill/tool global proficiency fields. Initial globals remain detached verified
schema defaults plus initial effects. executionGlobals clones them after preparation
and applies qualified final NumberField operations in plan order. The shared skill/tool
model exposes earlier proficiencies and current executionProficiencies. Its compiler
uses earlier independent proficiency for automatic combined advantage and current
selected targets for the fresh roll multiplier. No raw nonpersisted field is trusted.

The independent projection uses that compiler for both snapshots: total/prof describe
the current roll,preparedTotal/preparedProf retain earlier preparation. Passives consume
the earlier total/mode. Both layouts render the current values and the same prepared
bonus note when they differ. Ability checks/saves retain earlier proficiency objects,
including a final global save change that does not recompute an existing save. Changed
source/plan/context retires callbacks; recovery requires fresh intent. Existing mode,
Normal-only range and unsupported Item/filter/formula boundaries remain unchanged.

### Final constant bonus qualification (C51)

The fresh native skill/tool,ability/save and initiative builders read their current
local/global bonus scopes after final effects. Earlier derived totals,passives and
fixed initiative score retain preparation-time values. A selected secondary resource
supplies proficiency/automatic advantage without adding its bonus scopes. Final passive
bonus fields do not recompute an earlier stored passive. C51 qualifies actual constant
FormulaField string construction and builder operands against independent expectations;
validation/evaluation and runtime admission remain separate. C52 must share current
bonus operands across projection and execution without rewriting earlier snapshots.

### Shared final constant bonuses (C52)

C52 supersedes C51's runtime restriction for qualified Actor-owned constant-guard
final roll/passive bonus add/subtract/override operations. executionBonuses stores
only qualified operation results keyed by canonical field path. Earlier initialized
fields remain untouched; applied provenance retains native FormulaField construction.
The shared numericScopeBonus accessor combines the current map with initialized scopes;
it never evaluates arbitrary source expressions. Other operations,unknown fields,
null/malformed operands,Item origins and dependent rules remain gated.

Skill/tool configuration selects current versus prepared bonus operands through its
existing compiler. Shared projections keep preparedTotal/preparedProf beside current
total/prof; passives use earlier totals/modes/bonus. Ability/save checks expose earlier
preparedTotal and current total,retaining earlier proficiency. Initiative preserves
its original fact/score and adds a current roll fact only when needed for nonfixed
controls; fixed scores retain their earlier value. Both layouts render prepared-bonus
notes and current controls from these projections. A compact note explicitly wraps
inside the mobile chip. No browser rules calculation,second source cache or evaluator
is added. Source/plan/context changes retire current dialogs and callbacks.

### Final persisted numeric qualification (C53)

Native prepared skill/tool.value and ability.proficient can differ from raw source
before final effects. NumberField operations must start from those prepared values.
Changing them does not rebuild earlier prof objects/effectValue. Final ability scores
also leave earlier mod/derived totals untouched; current score and initiative tie are
separate read operands. C53 qualifies1300 cases plus three cross-phase compositions
through actual methods and independent expectations. No runtime admission follows yet.
C54 must share earlier effective-coefficient calculation when initializing final fields,
project current scores with earlier modifiers,and use current score only for fresh ties.

### Shared final numeric snapshot (C54)

C54 supersedes C53's runtime final-number gate for qualified constant Actor-owned
ability value/proficient and skill/tool.value fields. Shared proficiency helpers supply
native prepared-before coefficients and existing roll/proficiency projection. finalNumbers
holds current results separately from initialized operands. Provenance records whether
an operand came from the earlier prepared state or a preceding final write. Source
nonpersisted poison is ignored; malformed initial data/flags/containers remain gated.

Ability projections expose current score,preparedScore and earlier mod; score notes
explain divergence. Current finite final scores can exceed30 (schema has no maximum)
without broadening the initial-source0–30 profile or recomputing mod. Fresh initiative
tie reads the current selected ability score/100; fixed score and prepared modifiers
remain earlier. Skill/tool prof/effectValue and ability/save prof objects remain earlier;
a final value/proficient field cannot act as a fresh proficiency override. Both layouts,
previews,shortcuts and direct requests consume these same projections/compiler.

The public qualification keeps exact totals,including IEEE addition order for retained
face + earlier modifier + current score/100. Actual pinned parser/AST methods compare
already-evaluated numeric leaves;no formula parser/dice evaluator enters runtime. Neither
host serialization nor equal-die diagnostic criteria are changed. Other final fields,
flags/Item/time/dependent rules/expressions remain separate qualification work.

C55 qualifies modern persisted Jack/Alert flags separately from other flags: Jack half
proficiency requires a selected skill; Alert supplies initiative proficiency, not a
global-check target. Earlier combined advantage and fixed-score phases stay separate.
864 independent profiles,10falsy defaults and2proficiency-dice boundaries compare
actual pinned methods on initialized shells. Runtime admission remains C56 work.
[Qualification record](audits/evidence/2026-10-22-c55-source-flags-foundation.json)
retains exact sources, commands and limits; no native/runtime acceptance follows.

### Qualified modern source flags (C56)

`sourceRuleFlags606` recognizes only persisted Actor Jack of All Trades and Alert
booleans plus their verified falsy defaults. NumericEffects owns the detached result;
shared gates consult it instead of independently rejecting every nonempty flag object.
Unknown/malformed flags and Item/effect flag operations remain unavailable. No source
fields are rewritten, class-name grants inferred or general flag/legacy rules admitted.

The shared coefficient helper applies modern Jack only with a selected skill. Earlier
prepared positive coefficients control automatic advantage; current globals configure
a fresh roll. It also initializes final skill/tool value operands from the earlier
prepared state. Alert supplies initiative proficiency rather than a check-scope bonus.
It requires qualified numeric proficiency; Alert in a proficiency-dice world stays
unavailable. Ordinary initiative without that term retains independent readiness.
Cards, headers, indicators, passives and roll surfaces consume the existing projections.
[Evidence](audits/evidence/2026-10-22-c56-source-flags.json) keeps native method, mounted
and real public-host observations separate; full preparation/installed parity is open.

C57 qualifies192 final defense Set cases: native normalization precedes final field
operations and must not be replayed afterward. Current Sets can differ from earlier
normalized data. Petrified sheet AllDamage override is separately captured with a
declared predicate stub; no condition-query/phase admission follows. Runtime remains
gated until C58 shared snapshots and consumer tests. [Record](audits/evidence/2026-10-22-c57-final-defense-sets-foundation.json)
keeps actual method/field comparisons separate from source boot/UI/native acceptance.

### Final defense Set snapshot (C58)

`normalizeDamageSets606` owns earlier ALL/overlap normalization for both initial
projections and the final-effect input snapshot. Qualified final Actor Set changes
start there and update `NumericEffects.finalDefenseSets`; each applied record retains
its before/value/delta/phase and prepared-or-final operand provenance. Earlier detached
system fields remain unchanged. Defense projections consume the final map and skip
normalization replay. Final data may legitimately contain an overlap or ALL plus a
specific value. No UI consumer calculates a defense rule or stores another copy.

The bounded profile requires known initialized defense Sets, qualified primitive
literal deltas and no condition preparation. Unknown/reference/malformed inputs,
Item origins, final training/custom String/formula fields and condition compositions
remain unavailable. In particular,48 petrified field-model cases do not authorize full
final CI/status/query behavior. Earlier condition/check preparation stays separate.
Cards, desktop/mobile defense readouts and physical bypass descriptions share these
facts; existing intent signatures include the changed effect receipts.
[Evidence](audits/evidence/2026-10-22-c58-final-defense-sets.json) distinguishes actual
method/field construction, regression, mounted/public-host and native/operator limits.

C59 qualifies90 final training Set field/label/getter configurations. Final language
values differ from earlier cached labels; native sheet uses the cache while current
armor/weapon/mastery fields and conditional options remain dynamic. Raw prepared-looking
labels are not source authority. Runtime final training remains gated until C60
shared snapshots/projections and tests. [Record](audits/evidence/2026-10-22-c59-final-training-sets-foundation.json) retains phase,constructor,
content-index and explicit weapon-shell limits;no Item action/native acceptance.

### Final training and language field/cache projections (C60)

NumericEffects.finalTrainingSets holds qualified final armor/weapon/language/mastery
values separately from initialized/initial-effect system operands. One existing Set
interpreter applies primitive literal operations; receipts retain before/value/delta,
phase, initialization origin and earlier-or-final operand provenance. No source write,
content cache, name inference or Item action is added.

Native languages.labels is an earlier preparation cache. LanguageCategory.preparedSpoken
retains that result; spoken/display formats current qualified field values for callers.
One environment-neutral formatter supplies both snapshots. A separate native formatting
shell qualifies the current-value presentation without replaying actual native Actor
preparation. An earlier-label note explains differing values in both layouts. sourceKeys
is the existing current-local-key projection, not raw persistence data; preparedKeys
is the earlier initialized/initial-effect operand. Commands must read original source
and current authorized intent instead of persisting these projections.

```mermaid
flowchart LR
  S[Persisted Actor source] --> I[Initialized and initial-effect operands]
  I --> P[Earlier language labels]
  I --> F[Final training Sets]
  F --> C[Current caller labels]
  P --> N[Earlier-label note]
  C --> U[Shared sheets and cards]
  N --> U
```

Mastery source choices remain separate from local weapon training. Current conditional
mastery getter evidence does not authorize Item attacks/activities. Unknown IDs remain
unresolved keys or unavailable operations; E01 content access is not bypassed.
[Evidence](audits/evidence/2026-10-22-c60-final-training-sets.json) records the actual
field/cache/getter, formatting-shell and mounted/public-host limits separately.

C61 qualifies168 literal final-CI cases on actual Actor query/cache/build methods.
Current immunity differs from earlier collected statuses,condition maps,modes/passives
and cached reductions. Final CI never replays status collection;fresh ordinary rolls
retain cached reduction operands. Actual primitive field constructors are shared with
the native trait oracle;direct evidence files remain independent. Runtime gate remains
until C62 source/projection/recovery tests. [Record](audits/evidence/2026-10-22-c61-final-ci-conditions-foundation.json) keeps specific poison/
exhaustion scope and phase/dispatcher/native acceptance limitations explicit.

### Current CI and earlier condition data (C62)

The shared final defense map may update CI for the qualified single poisoned/modern
exhaustion profile. currentConditionImmunities606 filters preserved actorStatuses with
currentImmunities; it never reruns status collection, condition map preparation, mode
writes, passive calculations or cached penalties. Source immunitySource, levels,
preparationStatuses, Actor statuses and earlier roll/speed reductions stay distinct.
Applying the final mask once after all operations prevents cumulative filtering from
losing an existing status. Earlier omitted statuses are never invented on CI removal.

Conditional admission requires one matching eligible source, no initial CI changes,
CI-only final defense operations and qualified poisoned/exhaustion identities. Other
conditions/combinations/defense fields remain unavailable. A shared conditions view
explains masked conditions with earlier prepared adjustments in both layouts. The
normal numeric compiler, cards, passives, previews, shortcuts and direct requests use
the same earlier/current snapshots. General fresh condition queries, movement/Item/
automatic-result workflows are not newly qualified by these numeric comparisons.
[Record](audits/evidence/2026-10-22-c62-final-ci-conditions.json) retains explicit source,
method, UI/public/package and native/operator evidence limits.

C63 compares actual Actor petrification query/status with48current final defense
field snapshots and2304actual membership predicates. Native damage membership uses
current fields/bypasses;native sheet AllDamage override remains a separate presentation
contract. Earlier grants must not overwrite final values or be promoted into current
membership. Runtime remains gated pendingC64 projection/tests. [Record](audits/evidence/2026-10-22-c63-final-petrified-foundation.json)
keeps initialized constructor/Color/presentation-copy and damage-action limitations
separate from full native/operator acceptance.


### Petrification and final defense snapshots (C64)

C64 extends C58/C62 only for one matching Actor-owned condition with the explicit
serialized status `petrified`, without initial defense-field changes. Mixed/inferred
statuses, initial-defense composition, Item origins and final immunity identities
outside poisoned/diseased/stunned stay gated. This supersedes C58's blanket petrified
final-Set restriction for the qualified profile; it does not qualify general queries.

`NumericEffects.preparedDefenseSets` retains the earlier normalized fields; the final
map is a detached copy updated by the existing primitive Set interpreter. DefenseFacts
publishes the earlier fields with phase provenance separately from current categories.
The existing condition projection retains the earlier petrification grant receipt.
A separate native-presentation observation records the native sheet's All Damage
resistance override; it never supplies current field values or damage membership.
Cards and both layouts consume current categories. A shared note explains later
changes, and an ALL entry explicitly describes physical-damage bypasses when present.
No new damage evaluator, source mutation, world cache or transport is introduced.

[Evidence](audits/evidence/2026-10-22-c64-final-petrified.json) separates regression,
pinned initialized methods, mounted consumers, isolated public-host and packaging.
Other conditions/compositions, damage amounts/application, Items and native/operator
acceptance remain open, as do the full ADR milestones and external dependencies.


C65 qualifies210 literal final custom String cases independently of module rules.
Native plain StringField concatenation/first-substring removal/override/no-op modes
differ from FormulaField semantics. Current custom fields and earlier language labels
are separate; a distinct formatting shell proves current labels, not Actor phase replay.
Runtime stays gated pending C66. [Evidence](audits/evidence/2026-10-22-c65-final-custom-foundation.json) records exact source hashes and
restricted source/default/empty-Set/sheet collaborators; no native/operator acceptance.


### Literal final custom traits (C66)

`trait-strings.ts` initializes the verified missing blank String default separately
from source text, then applies qualified final literal StringField operations.
`NumericEffects.finalTraitStrings` retains current custom values without mutating
earlier `system` operands or source. Receipts keep before/value/phase/initialization
and prepared-or-final operand provenance. Final string operations preserve native
priority/order, raw-delta concatenation, first-substring subtraction and cleaning.
This is plain custom text; it supplies no proficiency, identity or numeric formula.

Shared defense/training projections consume those values. Language `preparedSpoken`
formats earlier Sets/custom text while `spoken` formats current values with the same
formatter; the existing earlier-label note explains a difference. Cards, both layouts,
previews, shortcuts and direct execution retain one prepared intent path. No UI formula,
additional data cache, evaluator or transport is added.

The profile is condition-free Actor-owned final custom text for dr/di/dv/ci, armor,
weapon and language traits. Initial String effects, null/coercions, reference expansion,
condition compositions and Item origins stay gated. Seven canonical-prefix comparisons
extend C65's empty-Set cases without inferring names or grants. [C66 evidence](audits/evidence/2026-10-22-c66-final-custom.json)
keeps source/method, regression, mounted/public-host and packaging limits separate.


C67 qualifies238 initial custom String/cache chains plus217 retained final cases.
Initial text enters the language cache; final text changes current fields without
replaying that cache. Native primitive/method execution and independently compared
dispatcher phase order remain distinct evidence. Runtime admission awaits C68.
[Record](audits/evidence/2026-10-22-c67-initial-custom-foundation.json) preserves phase/source/default and initialized-shell limitations.


### Initial custom String preparation (C68)

Qualified Actor-owned initial custom Strings use the same initializer/interpreter as
final custom text. Initial results update detached preparation operands before language
labels; final results remain in `finalTraitStrings`. Original source/default origin is
captured once and retained through both phases. Receipts expose each before/current
value in native phase/priority order. Source documents and prepared-looking label poison
remain untouched. Existing defense/training/card/UI projections consume these facts.

This supersedes C66's initial-String gate for condition-free Actor literal text. Item
origins, conditions, null/coercions and reference expansion remain unavailable. C28's
original `custom-string-not-set` input is now explicitly supported as String text;
its historical Set-only evidence remains intact. [C68 evidence](audits/evidence/2026-10-22-c68-initial-custom.json)
keeps initialized native methods, regressions, mounted consumers and real public-host
execution distinct. No source boot/native/operator acceptance is claimed.


C69 qualifies442 single poisoned/exhaustion String/cache/source-mode cases through
actual Actor queries/builders and native String/trait/sheet methods.2652 check builds
and442 initiative configurations preserve reductions/passives and primary-scope modes.
A separate read-only presentation copy preserves current text and earlier labels.
Runtime awaits C70; initialized scheduling is not full native source/dispatcher/dice
acceptance. [Evidence](audits/evidence/2026-10-22-c69-condition-custom-foundation.json) keeps these limits explicit.


### Single-condition custom text admission (C70)

`customStringConditionReason606` shares initial/final admission using raw Actor source,
qualified condition envelopes and the planned changes. One matching explicit poisoned
source (absent/null level) or exhaustion source with explicit level1–6 is supported.
Initial immunity must be empty and no initial/final CI-value change may participate.
Mixed, immune, inactive, inferred-status, other-condition, raw Actor-status and Item
compositions remain unavailable. Raw level defaults/clamping beyond this String profile
retain their existing independent condition behavior; they are not silently admitted.

Both String phases use the existing interpreter and projections. Current text, earlier
language labels, condition maps/statuses, cached reductions and earlier passives remain
distinct. Text containing a condition name grants no immunity. Ordinary/selected rolls,
previews, shortcuts and direct requests use the shared numeric compiler. Fresh initiative
mode includes ability-check/init/global-check scopes; fixed initiative score retains its
earlier snapshot. The C69 table gains an explicit native-checked fresh-mode assertion.
[Evidence](audits/evidence/2026-10-22-c70-condition-custom.json) separates frozen inputs,
actual native-method construction, module regressions, UI/public-host and package checks.


C71 qualifies686 transferred Item Actor-target initial custom-field cases through
actual native/base Actor collection, suppression, phase/priority dispatch and native
primitive String/language/sheet methods. Source/default initialization and schema-field
routing are explicit test collaborators; no Item final phase or full native model boot
is claimed. Runtime stays gated pending C72. [Record](audits/evidence/2026-10-22-c71-item-initial-custom-foundation.json) preserves independent
expectations, identities and exact hashes; full ADR/native/operator gates stay open.


### Transferred Item initial custom text (C72)

The effects planner supplies source/default eligibility and native priority/order.
The existing initial String branch admits identified eligible Item effects only without
condition composition. Receipts add the owned Item ID alongside effect ID; the shared
intent signature includes those receipts and planner eligibility/provenance. Suppression
or changed attunement/equipped/default state retires an open intent even when its numeric
check remains5. A recovered source requires fresh intent. No new world cache or UI rules
calculation is introduced. Defense/training projections and initial language labels use
the same prepared operands; source text, UUIDs, ownership and Item data remain unchanged.

[C72 evidence](audits/evidence/2026-10-22-c72-item-initial-custom.json) preserves fail-before/pass-after,
current consumers, combined skill/tool/manual/alternate-ability controls, stale callbacks
and exact public-host/package identities. Item final preparation, active condition
composition, dependent filters/riders and broader expressions remain outside this slice.


C73 qualifies434 empty-feat final custom-field/cache cases through actual native
Item final preparation, feat/Activities/UsesField methods and Actor phase dispatch.
Empty collections/uses initialization and Item roll-data/spellcasting collaborators
remain explicit; no expression/activity/recovery execution or full DataModel boot.
[Record](audits/evidence/2026-10-22-c73-feat-final-foundation.json) preserves frozen results and limits. Runtime admission awaitsC74.


### Empty-feat final Actor custom fields (C74)

`feat-final-profile.ts` validates one current owned feat identity and the qualified
empty activities/uses recipe. It gates additional persisted system fields and configured
uses/activities;prepared-looking proficiency/getter/uses fields remain nonauthoritative.
Only literal custom String targets pass that gate;other transferred final fields remain
unavailable. Existing final String snapshots/receipts now retain owned Item ID alongside
effect ID,initial source/default and prepared/final operand phase. No general Item model,
resource calculation/cache,activity execution or writes are introduced. Both layouts,
cards,previews,shortcuts and direct requests continue to share one preparation/compiler.

[C74 evidence](audits/evidence/2026-10-22-c74-feat-final-custom.json) separates434 frozen before/after cases,
initialized native Item/feat/Activities/Uses methods,870 mounted readouts plus16 selected
controls,311776 public-host requests and packaged output. Additional source recipe keys
and nonempty uses/activities need further qualification;this is not general feat support.


### Owned Item read preparation

`derived.ownedItems` is the shared revision-owned Item projection,prepared once by
`item-facts.ts`;UI rows format it without recomputing proficiency/attacks/resources.
Counters distinguish source maximum,initialized spent,prepared remaining and recovery
metadata. Item and activity identities/counters remain independent. Containers use
native migrated quantity1;unit weight is distinct from unqualified contents weight.
Numeric weapon/feat attack facts use `item-combat.ts`;execution remains M4-gated.
`spell-metadata.ts` exposes canonical persisted properties and native level1 default,
not effective preparation/casting capability. Modern guessed spell attack/DC fields
are unavailable pending M5. Explicit legacy projection remains separate. Live detail
modals resolve current exact owned IDs and use SDK rich text processing. C75 adds no
world cache,transport,dice evaluator or writes;configured Item/effect phases and broader
expressions remain explicit boundaries. See [C75 evidence](audits/evidence/2026-10-22-c75-item-read-surfaces.json).


`source-initialization.ts` applies the qualified standard MappingField/default hooks
before initial effects and filters. Both use the same detached initialized values;
`effectPreparation.sourceInitialization` exposes defaults and ignored registry keys.
Six standard abilities default10/0 and18 skills use keyed defaults only for missing
entries;an existing partial skill instead uses dex. This is not source persistence,
a migration write or a second source cache. Unknown tools/abilities are not inferred.
See [C76 evidence](audits/evidence/2026-10-22-c76-source-initialization.json) for phase distinctions and superseded missing-key gates.


### Deterministic FormulaFields

`deterministic-formula.ts` implements bounded pure arithmetic for rule preparation,
without a dice grammar/evaluator,entropy,eval or runtime dependencies. Explicit
bindings come from qualified class base/ability preparation;unknown references stay
unavailable. `formula-fields.ts` folds only declared FormulaField paths in detached
operands and records original expressions/results. NumberFields and effect deltas
retain typed semantics. Prepared and fresh execution bindings preserve final-score/
earlier-modifier order;earlier passive/Item facts do not replay after final effects.
New expression-derived d20 bonuses are bounded dyadic multiples1/1024;broader fractions
remain gated. Item uses retain raw capacity identity while using this same arithmetic.
See [C77 profile/evidence](audits/evidence/2026-10-22-c77-deterministic-formulas.json) for exact vocabulary and remaining boundaries.


`class-initialization.ts` shares proven missing-level1 initialization and source/default
origins. `class-scales.ts` derives only numeric ScaleValue entries from exact owned
class/subclass/advancement identities,using linked class level and native restriction/
inheritance order. It supplies the `classes.<identifier>.levels` and
`scale.<itemIdentifier>.<scaleIdentifier>` formula bindings once per revision.
Raw/prepared-looking scale maps and names never supply replacements. Subclass parent,
identifier collisions,grant roots and unqualified types yield diagnostics/no binding.
[Source and phase evidence](audits/evidence/2026-10-22-c78-class-scales.json). No grant execution or source writes are introduced.


Fresh d20 reference context is distinct from preparation. Native constructParts
rebinds root prof only when a check supplies a proficiency part. Shared configuration
retains original roll expressions and phase bindings,and resolves them after current
selection/proficiency validation. Prepared passives continue using earlier Actor-base
prof. Generic checks/saves/initiative use this same resolver;UI performs no rule math.
Missing current formula metadata cannot fall back to cached totals. [C79 correction](audits/evidence/2026-10-22-c79-formula-roll-context.json) supersedes C77's blanket fresh prof binding.


Proficiency-dice preparation keeps Actor base proficiency distinct from random roll
terms. `proficiency-term.ts` compiles only pinned native terms;the shared d20 compiler
sends them to public Core roll primitives. Static totals omit random terms;passives
retain flat proficiency. Consumers format subtotal + term. Dice-mode fresh FormulaField
references cannot fall back to prepared numeric values. Normal with qualified bounds
is supported;adv/dis with proficiency terms,1.5 dice counts and broader dice expressions
remain unavailable. Other workflows must explicitly qualify Dice mode before opting in.
[C80 evidence](audits/evidence/2026-10-22-c80-proficiency-dice.json).


`physical.ts` consumes the shared owned-Item source facts once per preparation to
resolve embedded container identities,contents/counts,total weights and currency.
The same result is attached to owned Item facts and the Actor physical projection;
UI never totals inventory. Nonpersisted encumbrance initializes independently of raw
source overrides. Thresholds use earlier qualified Strength and native size factors;
Powerful Build changes the carrying size only. Container capacity and visible totals
are distinct from conservative contents visibility. Cycles,broken references and
unqualified effect phases return reasons,without repairing source or resolving names.
Automatic status writes/movement penalties are separate from this read model.
[C81 source/phase evidence](audits/evidence/2026-10-22-c81-physical.json).


`combat-modifiers.ts` prepares numeric Actor ability attack/DC dependencies and
explicit Actor spell defaults once from the initialized shared operands. Damage
bonus scopes preserve original expressions and state first-part-only application;
activity-specific references are not guessed from an Actor default. Cards/Spells/
Actions format these same facts. Raw prepared attack.value,ability.dc and attributes.
spell fields do not supply values. These read facts are distinct from per-Item
casting capability and fresh action construction,which remain gated. The deprecated
root spell execution slots remain unavailable for modern profiles. [C82 evidence](audits/evidence/2026-10-22-c82-combat-modifiers.json).


`base-statuses.ts` admits qualified Actor-owned base encumbrance sources separately
from typed ConditionData. The common effect plan records identities and invariant
guards;the condition model merges sources in Actor order and preserves early mode/
movement versus later immunity snapshots. Physical disadvantage flows through the
existing shared compiler,including selected abilities,proficiency cancellation and
manual modes. Movement uses stored status flags with native units/order. Preparation
never synthesizes/synchronizes status documents from the physical weight model.
[C83 evidence](audits/evidence/2026-10-22-c83-encumbrance.json) supersedes the earlier blanket non-none setting gate.


`item-proficiency.ts` prepares exact per-type coefficients once, before Actor final
fields. Owned Items share this cached proficiency and explicit numeric bindings with
parent/activity counters and details. Parent counters bind Actor-base prof;fresh
attack construction binds Item prof even0,using current Actor references alongside
earlier Item resources/modifiers. Source prof/hasProficiency/proficiencyMultiplier
are never overrides. Source selectors are identities,not names. Dice terms remain
symbolic;only `.flat` is deterministic. [C84 phase evidence](audits/evidence/2026-10-22-c84-item-final.json).


`applied-rules.ts` consumes phase-ordered serialized effect-plan entries,without a
second rule/world cache. It shares d20-before-category collection,admitted lazy
change guards,numeric bonuses,ordered advantage/suppression and qualified die bounds
across prepared reads and fresh configurations. Rule conditions/bounds read their
pre-construction snapshot;bonus expressions use constructor proficiency substitution.
Static passives exclude later registrations and die bounds. Raw appliedRules and
Proficiency-looking objects are never overrides;unqualified filter properties return
reasons. [C85 evidence](audits/evidence/2026-10-22-c85-applied-rules.json).


The shared Boolean read-rule profile includes Diamond Soul,Tool Expertise,Observant
and modern Remarkable Athlete. Initial fields,derived saves,earlier tool coefficients,
passives and current modes retain native phase/order. Initial snapshot predicates
admit only qualified flags that leave those source/default operands unchanged.
Source flags and flag-writing effects remain distinct;unknown/transformation flags
still fence unsupported interpretation. [C86 source/phase evidence](audits/evidence/2026-10-22-c86-read-flags.json).


Known native flags have per-workflow execution readiness. Reroll flags preserve
independently known preparation while affected d20 requests return a reason. Normal
Reliable Talent contributes a range scope only during current construction,using the
primary's current value;earlier prof objects still control combined advantage.
`checkConfiguration.currentValues` is module-produced phase data,never a raw source
override. Equipment flags feed shared weapon modes/movement;details format those
same facts. Missing current metadata retires support rather than replaying cached
eligibility. [C87 evidence](audits/evidence/2026-10-22-c87-remaining-flags.json).

Effect flag preparation now exposes source/prepared/current snapshots on the shared
model. Cached native stats/Item proficiency use initial flags;fresh checks use
current Jack/Tool Expertise/Halfling/Reliable Talent flags. Primitive Boolean deltas
follow native normalization and six Foundry operations;unqualified flag types and
operations fail explicitly. Current metadata is required for check execution.

Effect eligibility distinguishes Actor transfers,stored nontransfer templates,
exact rider references and applied Item enchantments. Identity metadata never
resolves content or substitutes documents. The shared admission helper also serves
Item/physical/equipment consumers. Permanent durations reprepare expired=false;
valid start fields do not imply expiry. Timed/flag-forced profiles remain gated.
[C88 evidence](audits/evidence/2026-10-22-c88-effect-flags.json) describes phase and
source/default limits separately from native/operator acceptance.

Qualified check FormulaField effects compose expressions before deterministic
folding. The model keeps earlier source/prepared expression and final expression
separate. Fresh compilation rebinds references after current ability/proficiency
selection;static passives use the earlier Actor context. Native compound negative
add retains its unparenthesized text. Multiply groups both operands within the
qualified arithmetic grammar;max/min can nest equivalently. This is formula text
composition,not NumberField delta evaluation or dice evaluation. Unsupported final
references cannot fall back to the earlier numeric bonus. Existing public compiler,
bounds,mode and stale-intent gates apply unchanged. [C89 evidence](audits/evidence/2026-10-22-c89-formula-effects.json).

Actor proficiency has class-base,prepared and current phase metadata. The adapter,
cards,headers and proficiency block format the same facts;cached ability/save/Item
proficiency and passives use the earlier base. Fresh skill/tool selection computes
against current base. Generic rolls use cached proficiency terms,with current
root prof retained when no term is supplied. `attributes.prof` remains a separate
numeric roll-data reference. Raw prof/level poison is ignored. Native derived-field
unguided number deltas are not evaluated as NumberField formulas.

When current reference readiness is lost,the earlier folded bonus/passive remains
known;fresh compilation retains its original expression and rejects unavailable
current operands. Positive integer base qualification and die execution readiness
are separate;unknown die sides remain visible symbolic terms. Known miscellaneous
equipment types are excluded from armor selection,as native does. This permits
ordinary transferred SRD gear effects without changing armor,ownership or source.
[C90 evidence](audits/evidence/2026-10-22-c90-base-proficiency.json).

Equippable preparation is one revision-owned result shared by effect planning and
owned Item projections. Initial source/default eligibility is distinct from final
attunement cleanup and eligibility. Registered equippable types all permit mgc;
without it the final hook clears attunement,then clears attuned when unattunable.
The Actor count starts at verified nonpersisted0 and sums current attuned Items,
including unequipped Items. Persisted source max/default3 stays separate;malformed
max/context/unknown Item outcomes produce unavailable capacity. Count/max effects
remain unqualified and cannot be ignored.

Final transferred effects are tested against the final state,with qualified
no-activity/no-counter recipes for Actor proficiency. Other final target/lifecycle
profiles remain fenced. This corrects an initial-suppression shortcut that silently
omitted a real final effect. Inventory badges/current detail controls/capacity/cards
format shared results;source data is not repaired or persisted. [C91 evidence](audits/evidence/2026-10-22-c91-equippable-final.json)
records the exact recipe,range/condition and source/default boundaries.


Scalar FormulaFields share the same deterministic composition/folding path as
checks. Source/default initialization precedes initial effects;AC bonus/minimum,
entire encumbrance fields and movement multiplier ignore nonpersisted raw poison.
Native species movement/senses inheritance runs once in embedded preparation,
before effects. Original walk/from-species metadata remains available for slowed;
late preparation cannot re-inherit over an effect. Carrying threshold bonuses are
added after native multiplier/size rounding. AC,HP,movement,carrying and combat
read surfaces format the shared results. Unknown expressions keep their domain
unavailable;this does not invent a value or erase independently qualified facts.
Final scalar operands and broader Item hooks remain separately qualified phases.
[C92 evidence](audits/evidence/2026-10-22-c92-scalar-fields.json).


Scalar final effects take operands from one detached earlier-phase snapshot using
existing preparation functions. Typed current HP/senses fields and movement speeds
are projected without recomputing earlier effective HP,max/slowed or armor value.
AC cover is nonpersisted0 before effects;initial cover contributes to earlier DEX
saves and armor,and current cover contributes to fresh DEX saves. Current fields
have effect receipts and a shared numeric projection. Initial movement multiplier
applies before stored encumbrance reductions;final multiplier never replays movement.
Prepared numeric AC/movement FormulaFields qualify add/subtract/override;other
operations retain an explicit diagnostic boundary. Reference-bearing final text
resolves using the existing current bindings after final changes;unknown values
cannot fall back. [C93 evidence](audits/evidence/2026-10-22-c93-scalar-phases.json).


Transferred final check fields share the Actor handlers after the qualified
no-activity/no-counter equippable final hook. Earlier source/default and final
eligibility still differ;nonmagic attunement cleanup can activate a final effect.
The explicit field family covers scores,skill/tool current values and check/skill/
tool proficiency,bonus and mode fields. It introduces no extra calculation or
Item-data cache. Current value fields,earlier effectValue/proficiency and fresh
configuration remain separate. Combined advantage uses earlier positive-prof flags;
selected secondary checks contribute their qualified proficiency,not their bonuses
or modes. Actor/context/source changes retire current dialogs even when totals stay
equal. Unknown Item hooks/fields/identities and conditions still gate the workflow.
[C94 evidence](audits/evidence/2026-10-22-c94-transferred-final.json).


Scalar schema defaults are initialized separately from source and prepared operands.
Absent HP/AC parents and nullable leaves use pinned defaults;malformed containers
stay unavailable. Receipts preserve null and source/default provenance. A final
nullable effect uses the earlier prepared operand,including HPmax and ACflat.
Native non-improving upgrade/downgrade can leave null unchanged. Prepared numeric
zero uses falsey FormulaField semantics;after a text override,the string "0" uses
ordinary expression composition. Earlier HP/armor caches remain unchanged. Positive
numeric prepared multiply/max/min and wider phases retain their explicit gates.
[C95 evidence](audits/evidence/2026-10-23-c95-nullable-scalars.json).


Owned Item counters and equippable final admission share the environment-neutral
Uses preparation function. Qualified independent capacities/spent/fixed recovery
metadata permit the no-activity final recipe;they do not replay Actor changes or
execute recovery. Unknown capacities/scale recovery and malformed containers retain
specific unavailable reasons. The prepared counter is not an extra cache and raw
value/label/recharge fields never override it. Activity final and broader reference
phases remain unqualified. [C96 evidence](audits/evidence/2026-10-23-c96-equippable-uses.json).


One shared rules function prepares qualified utility Activity common fields for
owned-Item reads and final admission. Native defaults and Item
schema ownership decide activation and range inheritance;unknown legacy-looking
parent fields do not override Activity fields. Inferred range text/number and final
scalar values remain distinct. Parent-before-child counters use the shared Uses
path. The existing Item modal formats these facts in both layouts;action rows use
the same default activation. Common readiness is independent of Activity execution
and full subtype/usability readiness. Unsupported references/templates/subtypes
retain explicit diagnostics. No new source writes or Item/world cache is added.

Roll intent compares the current caller-visible Actor source as well as world,
profile and prepared configuration. Metadata-only changes retire Numeric dialogs
and held callbacks even when the prepared roll stays equal. The signature remains
ephemeral UI intent,not a revision/permission authority. Native/operator acceptance
and broader M8 performance/accessibility qualification remain open.
[C97 evidence](audits/evidence/2026-10-23-c97-activity-common.json).


Utility template facts share the common Activity path. One pinned dimension map
and deterministic expression fold prepare count/size/width/height;UI only formats
those facts. Source0 becomes initialized string"0" before falsey fallbacks,so it
never becomes1/5. Template units and missing/null/blank weapon-range units use the
captured length setting passed through effect/equippable preparation. Explicit
units remain independent of that setting;missing required defaults are unavailable.
Nonpersisted dimensions/labels never override source or computed results. These
are read facts,not canvas placement/collision/application or Activity execution.
[C98 evidence](audits/evidence/2026-10-23-c98-activity-targets.json).


Consumption references share one environment-neutral helper across Activity reads
and final admission. Raw targets,prepared IDs,missing/unqualified references and
schema readiness stay distinct. Source indexes use only caller-visible owned Items
and explicit identifiers;native source precedence/order is preserved. Missing known
references warn without blocking independent checks;unknown canonical identity does
not select another Item. UI formats the shared result in both layouts. No secondary
index cache or consumption write is added.
[C99 evidence](audits/evidence/2026-10-23-c99-consumption-references.json).


Owned spell preparation resolves source ability and class/subclass/grant identities
once with caller-owned Items. Generic Activity ability and default attack ability
are separate native semantics. Item and Spell details format this shared context
and numeric attack result;neither enables casting. Unknown identities,malformed
abilities,unqualified Item effects and contexts keep explicit reasons. Source
availableAbilities/classIdentifier and old attack totals never override the model.
[C100 evidence](audits/evidence/2026-10-23-c100-spell-context.json).


Filter predicates consume only explicit initialized or configured-roll read
whitelists. Scalar substring/prefix/suffix conversion and strict Array membership
share the same path as numeric/Set predicates. Native case-insensitive comparisons
remain unavailable pending locale qualification;object collection traversal and
unknown snapshot paths remain unavailable. Reads retain initial/configured/mixed
provenance. Boolean short-circuiting cannot conceal an unqualified branch.
[C101 decisions/evidence](audits/evidence/2026-10-23-c101-filter-dispositions.json).


Spell intrinsic fields and qualified child common fields use one schema/default/
expression fold. Child override flags apply before preparation;overrideSet/labels
from source never override that intent. Parent and child counters stay phase-ordered.
Save DCs use the shared casting context and earlier prepared combat facts;flat0
remains0. Nonpersisted DC bonus/value never supply source overrides. Actor default
DC and Activity DC have distinct labels. Modern Spell summaries,action rows and
Item/Spell details format the same facts;source and execution readiness stay separate.
[C102 evidence](audits/evidence/2026-10-23-c102-spell-fields.json).


DamageData source/default formulas have a shared initialized-source read model.
Source part identity and computed includeBase placement stay separate. Symbolic
references,manual/modifier/scaling metadata survive;no evaluator or effective roll
is introduced. Action/Item/Spell surfaces label these Base formulas. Empty data
never supplies a die,legacy shapes diagnose migration and unqualified ammo base
combinations remain unavailable. Schema-owned inputs ignore prepared-looking
formula/base poison. [C103 evidence](audits/evidence/2026-10-23-c103-damage-source.json).


Weapon range has a shared initialized-source→derived fact before Activity
inheritance and natural/improvised mode selection. Source,default,missing and
not-applicable fields remain distinct;missing scalar metadata does not poison
independent qualified Actor final facts. Both layouts format these shared results.
[C104 evidence](audits/evidence/2026-10-23-c104-weapon-range.json).


Finite timed effects retain an explicit E04 gate:source expired can differ from
native prepared applicability when worldTime changes. Neither local wall time nor
raw native-looking duration metadata supplies the missing public host input.
Source/context changes retire open roll intents;recovery requires a fresh intent.
[C105 contract/evidence](audits/evidence/2026-10-23-c105-effect-time.json).


Transferred final scalar fields share the existing scalar handlers after the
qualified Item final recipe. Exact owned Item identity stays in effect receipts.
Initial/prepared/current operands and earlier HP/AC/movement caches remain
distinct;utilities prepare before these final changes. No consumer recalculates
the results or bypasses unresolved Item/time/condition gates.
[C106 evidence](audits/evidence/2026-10-23-c106-transferred-scalars.json).


Transferred final training/defense Sets,custom text and Boolean flags share the
existing typed handlers after qualified Item final preparation. Current flags
drive fresh check configuration;earlier language/passive preparation remains
visible separately. Exact owned Item identity stays in receipts. Unqualified
condition/time/subtype/local-effect combinations cannot use this admission.
[C107 evidence](audits/evidence/2026-10-23-c107-transferred-fields.json).

## Native version admission

Current native minimum: **6.0.6**, with no upper admission bound. See
[ADR-0002](adr/0002-native-version-compatibility.md). Settings/defaults and rules-context admission use >=6.0.6. Foundry 14 build 367+, schema validation, rule-profile checks and context revision checks remain required. The separate experimental label is removed for0.5.0; creation/advancement remains outside the active catalog pass.
Dated native verification does not claim parity with every future release.

Owned inventory moves use shared containment choices and a server-recomputed plan
through the existing command journal. Destination identities are restricted to
readable owned containers, excluding cycles; capacity remains advisory as in native
Foundry. Native automatic encumbrance creation requires preserving its fixed effect
ID (`keepId`), which the current public SDK creation options do not expose.

Activity costs support bounded ordinary dice and top-level arithmetic scaling via
the shared formula interpreter. The review names each random cost. Execution rolls
once through the SDK, records the results, recomputes the complete combined bill
and checks affordability before any resource write. An unaffordable bill spends
nothing; an uncertain roll/write is never replayed by the same operation. Native
slot-level selection remains deterministic. Targeting, combat-only pools and
arbitrary native use hooks remain outside this source-only operation.

Permanent item enchantments use native Item5e's single priority-sorted pass over
initial/final changes. Whole-effect and per-change predicates can read qualified
source item scalars/Sets (category, properties, identity, equipment state); roll
conditions retain configured attack/damage context. Predicates read the entry
snapshot and do not observe preceding changes. Derived uses, runtime origins and
arbitrary flags still need mapped context. Actor later-phase preparation remains
a separate calculation stage; item support does not imply Actor parity.

The health command also applies maximum-HP reduction/restoration through native
`tempmax` source adjustments. It shares defense processing, keeps maximum changes
separate from temporary HP absorption, and uses native current-HP bounds. Maximum
restoration also contributes healing as in Actor5e.calculateDamage. The updated
source is prepared again for display; it is not persisted as an effective maximum.
Native applyDamage does not itself automate massive damage or damage-triggered
death failures. Those remain explicit player/GM decisions, rather than a missing
Core capability. Automatic downed status creation needs combat/settings context;
concentration cleanup additionally needs authoritative dependent-effect identity.

Actor roll registrations keep distinct prepared and execution snapshots. Initial
registrations contribute to earlier cached checks and passive scores; final
registrations join fresh check/save/attack/damage construction after initial
field effects. Final eligibility is evaluated against that later snapshot. The
UI displays the model's cached values and uses its separate roll descriptor; no
component recalculates a bonus. This maps registered rules, not arbitrary final
Actor field changes or unqualified origin/target inputs.

### Final numeric snapshot

The catalog final pass seeds qualified fields from shared health, AC, checks,
passives and initiative calculations. Its immutable entry snapshot supplies final
effect predicates and formula references. Final results overlay cached outputs;
they do not feed back through earlier derivation. In particular, HP max/tempmax,
effectiveMax, current HP and damage remain distinct, as do check totals, passive
scores, fresh roll parts and fixed initiative scores. Unknown final fields or
references stay unresolved. The generic sheet renders the shared model unchanged.
The older development helpers are retained code, not a production-data migration.

## November29 coverage expansion

`shared/progression.ts` maps native number, string, usage, dice, CR and distance
scales with per-property inheritance. Distance formula values retain configured
units; numeric/die subfields feed the same formula bindings. Explicit identifiers
win; ASCII name fallbacks follow native formatting, while unqualified Unicode
transliteration remains unavailable. Duplicate identifiers never select a winner.
`shared/dice-expression.ts` validates bounded dice/math syntax without rolling.
Keep/drop, nonrecursive rerolls and min/max preserve native modifier order.
Critical modified dice duplicate terms; cost/damage scaling alters top-level terms
without rewriting modifiers or nested groups. Randomness remains SDK-owned.

`activities/forward.ts` resolves bounded same-item forward chains, retaining the
outer consumption cause and leaf activation/rolls. It rejects cycles, missing
identities and linked Cast targets. This is not automatic application of leaf effects.
`effects/final-flags.ts` separates current Boolean flags from earlier prepared
consumers. Permanent item fields remain centrally mapped in `effects/items.ts`;
unknown fields, unresolved origin data and timed effects remain explicit gaps.

The inventory modal submits intent-only requests to `/inventory/items` and
`/inventory/transfer`; `/inventory/recipients` lists caller-owned characters.
Imports use the server-only `callerItemSource` with native source policy and caller
permissions. No raw Item payload is accepted from the browser. Creation is plain
loot; rules-bearing equipment comes from an exact native template. Edits are
name/quantity only. Removing a container reparents direct children rather than
removing them. Transfers require both actors' ownership and empty containers;
the acknowledged new copy is confirmed before decrementing/deleting its source.
Cross-actor operations are not atomic. Partial/uncertain outcomes retain operation
references and never automatically replay. Both actor stores refresh after receipt.
Existing document contracts, session scoping and world revision checks remain in use;
no host contract, version floor or production connection was added.


### Existing linked spell caches

`activities/linked-spell.ts` resolves a cached spell through its exact
`flags.dnd5e.cachedFor` and matching `_stats.compendiumSource` (or legacy sourceId).
A source name or ambiguous identifier is not sufficient. The shared activity
model uses the granting Cast level and item enchantment overrides. The existing
consumption planner groups the cached activity's costs and source activity's costs
against the same resource balances; the ordinary casting slot is suppressed.
Linked depletion includes the cached spell in the command journal's targets, even
when depletion depends on a rolled cost. Receipt fingerprints retain source UUIDs
but ignore incidental timestamps. `activities/spell-cache.ts` also describes and
builds a missing cache. The caller-bound server resolves the exact readable source,
revalidates its identity and the actor, creates the native cached spell/enchantment
shape through the SDK, and confirms the copy through the command journal. Loading
spends no resources; the generic sheet action opens Spells after confirmation.
Existing exact caches are reused; same-source casting adjustments can be refreshed
without replacing content. Source replacement and optional upcasting remain unfinished; native scene, clock and hook execution stay separate.

### Permanent enchantment application

`activities/enchantment.ts` owns profile-level gates and native target restrictions
for physical items, spells and features. The shared descriptor feeds one sheet
modal; the server rebuilds that choice from owned documents before applying or
removing an exact enchantment. Source profiles remain templates. Applied effects
have their own identity, native activity/profile origin, enabled/transfer state
and application-time changes. Already applied profiles cannot be duplicated; removal stays
available when the added magic would otherwise disqualify a new application.
Resource spending remains the separate reviewed action, matching the distinction
between native use and later enchantment application.

`effects/application.ts` maps native6.1.2 `forApplication`: origin/target formula
references are substituted once before persistence, without rolling dice. Mapped
actor ability/proficiency/class/scale references use the shared current context;
explicit actor paths remain distinct from proficiency dice. Qualified numeric item
leaves (quantity, class levels, weight, price and base armor) use the respective
origin or target item. The dialog shows target-specific resolved changes; the
server independently rebuilds them and accepts IDs, never a client effect payload.
Stored substitutions do not drift after later level or item changes. Unmapped
activity internals, linked casting and consumption references remain explicit exceptions.

This workflow supports permanent owned profiles only. External profile UUIDs,
external/nested rider documents, timed/concentration effects and unresolved origin/target
substitution explain why application is unavailable. It uses existing nested
SDK effect operations and owner/world/journal protections, with no new contract.
Alternate attack ability sets are seeded by enchantments before ordinary ability
choices; derived sets in stored data are ignored. Additional item formula, damage,
preparation and training mappings cover field families used by native class
profiles. Mapping their fields is not proof that every attached rider or optional
feature workflow is complete.


### Activity availability

`activities/availability.ts` shares the native rider-template, copied dependency,
attunement/magic and character/class/spell-level gates. Presentation keeps an
explanation but offers no executable roll for an unavailable activity. Resource
review checks the same gate before building any changes; forwarded chains cannot
bypass the target's availability. An existing copied rider requires an exact,
enabled, permanent local granting effect with a resolved matching condition.
Bounded permanent same-item activity/effect bundles use the staged creation workflow;
external item grants and linked-spell copies remain unfinished.

### Activity schema failure isolation

Shared activity availability rejects explicitly malformed activation, duration,
range, target, visibility and consumption objects before rolls or resource planning.
Malformed cost collections/rows and slot flags cannot disappear into empty defaults.
Missing fields retain supported native defaults. Forwarded activities reuse the
same gate. Other character checks remain independent of that item's failed data.

### Linked spell casting choices

The linked-spell resolver supplies the configured casting level and optional
allowed level list from the granting Cast activity. Damage profiles and resource
review consume the same list. The review endpoint accepts an optional `castLevel`
choice, validates it against current source, and retains it in the journal through
random-cost resolution. It does not select or spend ordinary character spell slots.
Limits use mapped deterministic actor/item references; unresolved limits block the
affected linked action. Changed-source cache replacement uses the
explicit repair flow below.

Cantrip formula references use total character level through `formulaScaling`,
shared by damage, utility, displayed costs and spending. Native automatic cantrip
scaling does not increase a fixed resource cost: formula data and selected cost
increase are distinct. Unknown character levels leave scaling references
unresolved, while fixed costs can still be reviewed. Cantrips remain level0 and
do not spend a casting slot. Cantrip activities can opt into resource amount
choices; an item-granted cantrip takes its limits/default from the Cast activity.
Those choices affect explicit cost scaling, not automatic character-level damage.
Linked cost formulas retain the granting item's own scaling/configured Cast level,
while explicit amount/level cost steps use the selected usage configuration.
NPC cantrip levels are not covered by this character workflow.

### Activity strength

Ordinary non-spell scaling comes from the shared activity-scaling descriptor.
Formula choices and resource reviews use native one-based amounts and zero-based
increase steps. The server validates the amount against the current formula limit
and saves it through random-cost resolution. Generic item-use/max/spent references
support variable healing pools without class-specific presentation code. The
bounded engine exposes up to101 amounts and labels larger uses manual; unknown
limits and unsupported activity types remain explicit exceptions. Weapon setup
and activity amount can now be selected together through bounded formula contexts.
The shared model supplies normal/critical formulas for each combination; UI passes
only choice keys, and server roll resolution validates them again. Combinations
above512 remain manual. Target healing/effects still require separate actions.

### Changed-source linked spells

A unique owned cache with a different source UUID receives a replacement descriptor.
Only the explicit replacement action can act on it; normal load/refresh cannot
silently discard it. The server resolves the new source under caller permissions,
creates and confirms that copy, then removes the old cache through a second
journal step. Expected actor state includes only the confirmed creation/removal;
concurrent source/world/actor changes stop further writes. Dependencies recorded
on or pointing into the old spell prevent replacement. Partial/uncertain outcomes
retain operation identity and direct the user to inspect both copies in Foundry.
This does not implement native runtime-dependent target cleanup.

### Stored local rider dependencies

`effects/dependency.ts` resolves copied effect/activity parents by exact ID on the
same owned item. Visible permanent enchantments with known conditions can grant
existing copied effects through the regular single-pass projection. Inactive
parents conceal their child effects. External, timed, chained or unresolved
parents are not treated as active. This evaluator creates no documents; native
rider-bundle application/removal uses the server journal; runtime registries remain separate.
Enchantment removal checks stored reverse links from effects, activities and
items before deleting a parent; missing serialized outgoing links do not imply
that a bundle has no children. Bounded stored same-character copies are removed
child-first through the journal; unknown external children require Foundry.
This guard does not replace the native runtime registry or its lifecycle hooks.

### Activity cost context

Consumption formulas use the shared activity modifier and prepared activity use
maximum/current/spent aliases. Cached spells and their granting Cast/Forward
activities keep separate contexts before costs are combined. Unknown inputs reject
the entire bill. Scaling limits use the same shared inputs for ordinary, Cast and
Forward activities. Linked cantrip limits retain the granting activity's own type;
they do not borrow the cached spell's modifier. Limits and spending use the same
qualified bounds, without resolving a cached spell recursively.
Native rest recovery intentionally uses item roll data for item
and activity recovery formulas; this is separate from activity consumption.

### Applied activity modifiers

Effect origin replacement obtains `@mod` from the originating activity's shared
ability rules, including checks, saves, attacks and summon configuration. It uses
fresh final modifiers; prepared item/activity capacities remain cached. Explicit
no-ability attacks supply zero, while unresolved abilities reject replacement.
Actor formula references reuse the catalog's qualified execution bindings and
expressions within native Actor namespaces. This includes registered class,
check/save/DC, skill and currency fields without a separate per-leaf application
list. Raw source caches, private/internal aliases and unknown fields are never read.
Actor/item target data never inherits the origin activity modifier. Saved effects
retain their substituted values when re-enabled; source templates stay unchanged.

### Creature activity profiles

Summon and transform details share a read-only profile evaluator. Owned source
profiles are filtered by their configured class, character or spell level;
counts, CR limits and summon bonuses use the shared formula bindings. Creature
restrictions and transformation forms remain visible without resolving an external
Actor. Summon matching derives proficiency, prepared ability save DC and separate
melee/ranged spell-attack formulas from the summoner. Explicit numeric enchantment
overrides take precedence. Matching does not include generic/ability attack bonuses;
it uses the scope selected by the target item's first attack. Dice remain formulas.
Summon ability selection is shared with capacity/cost contexts: explicit match,
spell ability, native item ability (tool/weapon), then actor casting fallback.
Unknown creature references stay unresolved. This
shows the current activity configuration, not a selected upcast or a projected
creature. Selection, placement, transformation merging and application remain
separate unfinished workflows.

### Dice progression effects

Owned dice advancements accept numeric effects on count and faces in both phases.
The shared evaluator rebuilds the root, die and denomination aliases together.
Final aliases feed activity rolls, costs and recovery formulas while earlier
prepared values keep their original bindings. Unknown or unsupported dice remain
unavailable. Literal StringField values, dice modifier sets and usage recovery periods also
compose in both phases. Narrative values remain displayable without becoming
executable formulas; unsupported syntax is not evaluated. Final recovery periods
feed rest execution without rebuilding earlier resource capacities.

### Final armor formulas

AC calculation and final effects share the same prepared formula list, including
selected native formulas and initial grants. Late add/override changes are kept
in the execution projection and effect details. They do not rerun AC selection
or change its cached value. Malformed final entries remain explicit exceptions.

### Alternate linked casting levels

Same-item Forward chains resolve to the canonical Cast cache, retaining the outer
method's costs and enforcing every intermediate availability gate. Each method
has its own validated level range. An explicit Forward method starts at the
spell's base level even if the canonical Cast specifies a higher level. Roll
choices include the qualified level ranges; resource review validates the chosen
method independently. Only its costs are applied, and journal rebuilds retain
the selected method/level. Cantrip alternatives expose bounded resource amounts while keeping character-level
cantrip formula scaling separate. Destination activities retain their own supported
workflow boundaries.

Rest recovery treats native exhaustion as the canonical actor-owned Condition
ActiveEffect. Shared plans update its level or remove its last level with the
stored dependency closure. The actor exhaustion proxy is never patched. The
journal verifies effect acknowledgements and the refreshed owner-visible source;
uncertain writes are not replayed. Review UI displays these shared effect changes.

Fresh formula consumers always receive the shared completed numeric reference
snapshot, regardless of whether a final effect exists. Earlier calculations keep
their original inputs; execution merges prepared references before final numeric
changes, deleting unresolved bindings instead of falling back to source values.

Completed numeric preparation runs for every character, with final effects applied
afterward. There is no separate formula-only reference projection. Current HP,
temporary HP and death counters support initial effects; final death counters
share the private health state used by displays and operations. Nullable current
HP follows native zero coercion, and initial HP clamps before final changes.

`shared/ability-combat.ts` supplies cached ability attack bonuses/values and DCs
for casting previews and the numeric reference snapshot. It evaluates initial
attack registrations in the native ability-only context; actor spell fields cache
those results before final changes. Fresh numeric references support registered
late ability attacks/DCs and actor spell attack/DC changes without rebuilding
class summaries or adding static dice bonuses.

Canonical exhaustion resolution is shared by rest plans and actor numeric
preparation. Its field value is distinct from active status levels and penalties:
disabling the condition does not erase its native actor reference, and late proxy
changes do not activate a condition. Initial proxy values are replaced by the
canonical effect during derived preparation.

Communication ranges use one safe MappingField registry for initial/final numeric
composition and formula bindings. Unit fields use native literal StringField
operations with the declared distance-unit default. Shared trait inspection reads
the final pair; malformed parents/values remain unavailable rather than becoming
zero. Nullable overrides remove numeric formula bindings; fractions are retained.

Aggregate hit-die numeric references are published after class capacity inputs
are captured, using the same class pools as sheet/rest/spending. The total,
remaining root alias, percentage and per-size counts ignore persisted caches.
They are read-only formula inputs, not effect targets; earlier/cyclic references
and ambiguous class identities remain unavailable.

Registered enchantment text fields share native literal operations and bounded
scalar interpolation. Owning-item references use phase-entry data, including the
original name. Rich-text link tokens and ordinary unbraced text survive; unresolved
explicit placeholders stay unavailable. No arbitrary flag or runtime-object read
is added. This changes shared preparation, not the accepted sheet layout.

RollConfigField ability selectors share initial/final string composition for
skills, tools, concentration and initiative. Existing roll descriptors read final
choices; cached skill/passive totals remain fixed. Initiative retains the prepared
modifier/proficiency, using the current ability for rule scopes and tie-breaking.
An unresolved selector does not silently choose a fallback roll. No UI rules or
host contract is introduced.

Prepared check/save/skill/tool/initiative proficiency references share one
snapshot registry for flat values, multipliers and term/dice expressions. These
capture their original base while fresh skill/tool rolls may use later actor
proficiency. Half-value rounding and the existing bounded dice representation
are reused; saved cache objects are ignored. Earlier/self-dependent reads and
arbitrary writes to native proficiency objects remain outside this mapping.

Prepared initiative modifiers and concentration-save totals join the shared final
reference registry. Late initiative modifier effects feed fresh rolls without
rebuilding cached initiative scores. Fresh concentration rolls use current save
inputs, independently of the cached concentration-save field. Earlier preparation
references remain separate; random bonuses are not flattened into cache values.

Item proficiency now has one pre-final snapshot for weapons, armor/equipment,
tools, consumables, spells and features. Shared formula views expose its flat,
multiplier, term/dice and root aliases to resources, activities and recovery;
attack training uses the same captured object. Final actor training/proficiency
does not rebuild it. Unknown item inputs and foreign item identities stay
unavailable. Dice-mode item aliases are not flattened by deterministic actor
roll-data options; resource capacities must still resolve deterministically.

Completed item proficiency also exposes a fixed scalar set to configured roll
filters and enchantment origin/target substitution. Flat/multiplier values,
training status, rounding and term/dice strings come from the shared snapshot;
unregistered internals and initial-phase reads remain unavailable. Substitution
retains literal dice and separate source/target values without changing sources.

The five standard currencies share initial/final numeric effects and formula
references. Initial effects retain fractional values until native preparation
floors each denomination; final amounts may remain fractional. Prepared currency
weight/encumbrance stays cached after final effects. Sheet balances use the final
projection while edit descriptors retain original stored values. Malformed parent
data remains unavailable. Custom denominations/fractional-digit configuration
are outside this standard-currency mapping.

Character creature type is prepared from the exact species document referenced by
`details.race`, before actor effects. An absent native link defaults to Humanoid;
nonempty missing, duplicate or concealed links remain unresolved. Persisted actor
type caches and name matches are not evidence. Registered value/subtype/custom
strings support initial/final composition, phase-specific conditions and shared
identity inspection. Final changes affect fresh roll predicates without rebuilding
earlier prepared checks. External targets and transformation merges stay separate.

## Current system contract adoption

[ADR-0006](adr/0006-system-contract-adoption.md) supersedes older compatibility/identity guidance:
Core >=0.24.0, module API >=1.8.0, UI API >=3.7.0, roll API >=1.0.0.
Core 0.24.0 is published; module adoption remains unreleased and its version is unchanged.
Native matching comes from info.json foundry.systems, not a directory or alias guess.
Core owns provider availability, optional selections, exclusions and refresh.
Existing caller reads and context invalidation consume that scope; no new cache,
transport, settings owner or browser runtime is introduced.


### Catalog permission work and recovery

Catalog pages snapshot caller-readable Item packs per synchronous phase and renew
the snapshot after each asynchronous read. They never enumerate the full native
pack inventory per Item or retain access decisions across requests. Final pack
revocation removes rows, counts and diagnostics before responding. Native source
policy, declared packs and observer-level world Item checks remain authoritative.
Shared native dialogs hide during SDK disconnection while retaining drafts for
same-world recovery; owning-sheet retirement still discards them.

Dashboard condition artwork uses the explicit native path map beside condition
identities. The same qualified rule model selects statuses; Core owns optional
image validation/resolution and named-icon fallback. No native client is required.

Qualified condition levels accompany status IDs in the shared character model.
The dashboard formats exhaustion with its level, independently of whether native
automatic penalties are enabled; it never re-reads raw effects or invents a missing
level. Disabled/removed or unqualified conditions remain omitted.

### Independent status riders

Rider creation belongs to new effect creation. Re-enabling an existing activity
effect or form does not rerun those hooks or recreate independently removed
conditions. Preview summaries and journal steps share that distinction.

Qualified Unconscious base profiles share a rider plan across
activity effect application and configured forms. The command journal creates
Prone with its native canonical16-character ID using SDK keepId, after confirming
the parent write. Existing canonical Prone effects are preserved even if disabled;
Prone survives parent/form removal. Each write has an exact receipt and refreshed
source check; partial or uncertain operations are never automatically replayed.
Explicit `system.rider.statuses` lists use the ordinary binary preset table
below; implicit and explicit requests are deduplicated. Other explicit/custom
riders and timed/concentration lifecycle work remain outside this bounded path.
Raw parent status sets are not expanded into guessed condition presets.

`effects/application-state.ts` retains a private authorized source snapshot in
each prepared request context. Creation previews and plans can prepare a candidate
effect through the same pipeline used for character reads. They never feed an
already projected actor back into preparation. Native first evaluation selects
the predicate snapshot: initial for status-bearing/initial-change effects, final
for final-only changes, and completed preparation for profiles with no changes or
statuses. Initial effect-level predicate results remain cached across final
changes. Registered final numeric/trait outputs qualify completed predicates;
unregistered references stay unavailable. Parent activation also preserves
antimagic suppression.
False predicates still allow the parent document to be created, without active-only
riders; unknown applicability stays unavailable. The temporary identity never
reaches a write or a published actor/model. This is a pure request-local projection,
not a second world cache, transport or native-client runtime. Prospective rider batches also qualify completed condition immunity. Changes
to concentration capacity and external hooks remain separately gated; qualifying parent activation does not assert full prospective preparation.

### Independent condition rider presets

`effects/condition-presets.ts` owns the bounded native condition table;
`status-riders.ts` selects and deduplicates its canonical payloads. Both activity
application and configured forms consume that plan and show the actual condition
name in the existing preview. Independent conditions survive parent removal.
Existing canonical effects, including disabled ones, are preserved. Every create
uses keepId with source/ownership/readback validation; uncertainty stops the next
write. Alongside eleven ordinary binary presets, Exhaustion starts at native
prepared level1 from its null source level. Existing Exhaustion is never raised or
re-enabled by a rider. Its canonical ID is derived with native staticID semantics
(`dnd5eexhaustion0`) and shared by formula lookup and long-rest recovery. Presets
with additional riders remain gated. Incapacitated, Paralyzed, Petrified and
Stunned preserve native secondary statuses and require a verified zero recipient
concentration count before new creation. Existing canonical entries remain
untouched. Effects changing concentration capacity during an incapacitating
application are rejected before writes. Arbitrary level changes are not inferred
from a rider ID.
Reference descriptions depend on edition/content and are not synthesized.
See the current rules audit for installed6.1.2 configuration evidence and limits.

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
native acceptance. See the [preset evidence](audits/evidence/2026-12-03-cascading-condition-presets.json).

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
World/compendium containers, advancement choices, recursive spell sources and
nested enchantment execution remain unavailable. Owned-character container trees
use the complete-membership path below. The total copy graph is bounded to32 entries. Native hook
verification and its browser-precreation distinction are recorded in the
module rules audit; no Core/SDK or UI contract changed.

Whole-item copying also retains non-transferred enchantment definitions and their
native rider bookkeeping. These are future-use content, not applied dependencies.
No referenced future item is fetched or created by that copy. Applied enchantments
and existing dependency/origin graphs remain rejected; using a copied activity
still goes through the ordinary action rules and source authorization.


Caller-owned character containers can be granted with their complete contents.
The shared source resolver authorizes every exact item; the complete source-tree
fingerprint additionally detects membership changes. The existing staged journal
binds each contained copy to its receipted parent ID, including ordinary casting
items and their separately bound caches. Depth is limited to5 and the whole grant
to32 copied documents/activities/effects. Larger, cyclic or unidentified trees
are rejected before writes rather than silently copied incompletely.

Removal and rest expiry inspect contents through the existing dependency closure.
Only contents linked to that same granting root may be removed with a container;
player-added/unrelated items block removal until moved out. Children/caches are
removed before parents. Lost receipts never trigger another copy. World and
compendium containers still need a public completeness guarantee; a readable root
row alone is insufficient. No global inventory cache or native browser is required.


Concentration capacity changes have a narrow empty-source exception. If the full
Actor source contains no actor-owned concentration provider, its count is zero
regardless of capacity and no concentration-ending hook is needed. The guard
inspects all source effects, including disabled/concealed entries; a zero current
count alone cannot qualify. Existing, malformed or phase-dependent providers
retain the native lifecycle boundary. This supersedes blanket rejection of every
capacity-changing incapacitating application, without enabling dependent cleanup.


### One-action sheet interactions (ADR0008)

`useCharacterOperation` owns retained caller/world/actor operation references,
in-flight coordination across reopened controls, bounded status-only retries,
terminal receipt retirement and affected-Actor refresh. Consumers keep genuine
choices mounted and use `CharacterOperationFeedback` for progress or failed-read
retry. They do not ask players to inspect journals or clear receipts. Confirmed
callbacks are scoped to the current connection/owner identity. Partial/uncertain
outcomes stay fenced server-side and are never reported as success or replayed;
only the UI reference is retired. A new deliberate click creates new intent.

The same helper can wrap module-private reviewed commands. `consumption.preview`
uses the existing owner-gated planner without creating a journal or rolling; its
route accepts exactly the same player choices as review. A fresh review is compared
to displayed costs before execution. The helper persists the server-issued ID
before execution, retires declined reviews via status and never reuses them as new
intent. Temporary HP uses this path too; it no longer owns a separate UI recovery
machine. Rest retains its specialized selection/preview orchestration. No Core
or public SDK contract changed.


### Developer detail versus player feedback

`DeveloperDiagnosticsProvider` reads only the local sheet query parameter
`dnd5eDiagnostics=1`. `DeveloperOnly` gates calculation issue counts/rule IDs and
legacy preparation diagnostics. Contextual notes use `playerMessage` to translate
implementation limits while leaving gameplay instructions intact. Unknown values
stay unknown and their actions stay disabled; all character reference fields remain
reachable. This is not an authorization boundary: it adds no endpoint or source
access and never changes world/actor settings. Developers can remove the parameter
to review the normal player experience in either build mode.


### Inventory search and HP entry (ADR0008)

The module-private GET `content` route accepts optional `search` (literal name,
maximum200 characters) and `worldOnly=true`, alongside `packId`, `inventoryOnly`
and one-based `page`/`pageSize` (maximum100). `worldOnly` and `packId` are mutually
exclusive. Caller-readable source summaries are filtered and name/UUID sorted
before paging. The SDK world reader is unpaged and observer-gated; private source
fields are never returned. Pack access/world revisions are revalidated after reads.
Search uses no persistent index and does not expand the manifest's hydrated scope.
The UI debounces queries and discards stale responses/selections.

HP entry starts with a single healing or untyped damage amount; additional options
retain all previously covered typed/multiple/property/multiplier/max-HP inputs.
The same server planner applies defenses and validates the operation. Shared command
completion only closes its initiating form after a successful character refresh;
otherwise its completed-but-not-refreshed explanation remains visible.


### Activity roles and target presentation (ADR0008 December7)

`isActivityTemplate` reads exact local membership in `flags.dnd5e.riders.activity`,
effect `system.rider.activities` and activity-effect reference `riders.activity`.
It is shared by execution availability and the evaluated section's
`activityPresentation` (`role`, `source`, resolved `type`). Names are never a
classification rule. Copied activities have their receiving-item identity and
retain normal dependency validation. The complete activities group and per-item
related sections remain available; `sheetActionSections` selects the play list.
Template definitions render without controls under inspector Details and cannot
become list roll shortcuts. Non-attack spell activities stay in Spells inspectors.

Enchantment target entries expose optional `type` and `eligible` plus the choice's
`targetType`, derived from the existing authoritative restriction checks. The UI
filters ineligible targets except already-applied effects, whose removal remains
reachable. This is presentation, not authorization; apply/remove rebuild their plan.
`preferredProfileId` selects the first usable profile, otherwise the first profile,
allowing the existing unavailable reason to render in enchantment/effect/form
pickers. No transport, SDK or compatibility-floor changes are required.


Normal weapon-use alternatives are constructed in `rules/activities/weapon-use.ts`
after ordinary activity evaluation. Only applied temporary item enchantments
identified by the shared effect plan select the alternate projection. A source
copy is reprepared through the same character pipeline with those effects disabled
for that one weapon. Inherent attacks receive `normal:` roll/formula keys; granted
or template attacks are excluded. Original rows and effect records remain intact.
The alternate carries no source-edit/resource/effect commands. Existing catalog
lookup, actor authorization and fresh prepared model ownership remain authoritative.
No effect expiration, source mutation or new cache is implied.


Activity presentation roles also distinguish inactive and unresolved dependencies.
`activityDependencyState` reuses exact local/owning-item dependency resolution;
missing or external parents are unresolved for display. `isPlayableActivity`
centralizes filtering for Actions, inspector controls and list shortcuts. Inert
Details preserve definitions and explicit reasons. These roles are presentation
metadata; native roll eligibility/command validation remain separate authorities.
Normal weapon alternatives check the current prepared dependency state before
creating normal/affected choices; source presence alone is insufficient.


### Confirmed-use roll continuation

`rules/activities/use-follow-through.ts` connects an exact activity's ordinary
roll/formula descriptors to confirmed, resolved resource changes.
Multiple charges and combined slot/use costs qualify independently of the simple
Cast/Use shortcut policy. Every payment step must confirm before rolling. The
consumption preview retains the selected level, scaling and weapon mode. The
sheet presents these rolls inline; completing or dismissing them does not spend
again or refund a completed use. This is a bounded continuation of existing costs,
not a complete spell executor. Target responses and effect applications are not composed in this roll handler.

The module's POST `consumption` route accepts `roll-follow-through` with exact
`actorId`, parent `operationId`, catalog `key` and `options`. The server verifies
ownership, the confirmed parent, caller/world epoch/settings, and membership in
the parent's recorded choices. It rebuilds current descriptors through the shared
rules and freezes the original paid options. It rejects stale or unavailable rolls
and rechecks source/context immediately before dispatch. A deterministic child
journal receipt permits each offered roll once, including uncertain results;
retries do not repeat the roll or cost. Core retains chat visibility and dice
presentation; response bodies contain no roll totals. Manual totals remain on the
ordinary sheet controls, not this journaled continuation.

The inline context is transient and clears on dismissal, actor/user change,
disconnection or world identity change. It is not another world cache. Source
activation conditions are explanatory text, never executable rules or proof of a
hit. Critical damage is a player choice. Cast-with-weapon, post-hit associations,
recurring/retargeted uses, timed expiration and concentration remain distinct gaps.

Effect inspection uses current prepared dependency qualification separately from
stored source flags. Player fields distinguish Stored definition, Not applied,
Inactive, Unresolved, Active (qualified item enchantments), and Eligible (character
effect eligibility only). None describes cast history. Raw change keys, disabled
flags and technical eligibility are opt-in developer diagnostics.


### Bounded weapon-spell projection (AF-02)

`rules/activities/weapon-spell.ts` maps the 2024 `true-strike` identifier only when
its native enchantment/two-rider graph matches the supported definition. Display
names are irrelevant to admission. The pinned 6.0.6 source is recorded in the
fixture provenance; this does not establish current native runtime parity.

The shared catalog offers proficient, valued owned weapons with supported base
weapon attacks. It privately projects the origin spell's casting ability, the
selected base damage type and level-scaled radiant part, then runs ordinary
character preparation and attack/damage evaluation. Permanent bonuses, conditions,
critical handling and supported handed/thrown choices remain in those shared
compilers. Offhand bonus-attack choices are excluded. An unresolved required
damage part makes the whole choice unavailable. No spell slot, item, effect or
actor is written. A previous application with this exact actor/item/activity
origin is suppressed only in the private new-use calculation; unrelated unknown
or timed enchantments retain their gates. This is not expiration handling.

`catalogRollCells` exposes these descriptors to the existing authorized ordinary
roll lookup. Roll keys include spell, activity, weapon, weapon activity and damage
type. Fresh server evaluation rejects deleted/ineligible weapons and unsupported
options; clients do not submit formulas. The picker uses the shared sheet roller,
including its audience/manual-total behavior, and clears on actor/world identity
changes. Players decide whether the attack hit and whether damage is critical.

Ammunition spending, additional costs, altered/unknown profiles, missing weapon
value/proficiency, flat or non-base weapon attacks remain unavailable. A maximum
of 32 weapons/variants bounds evaluation. This path is not generic enchantment
application, paid-use composition, target damage application, an on-hit receipt,
recurring effects, or a timer/concentration/scene workflow.


Persisted native defaults are semantic defaults: an empty visibility level range
and false requireAttunement/requireIdentification/requireMagic fields do not add
restrictions. Actual/unknown/malformed rider gates remain distinct. Empty effect
change conditions (`{}`) are unconditional; configured conditions are not ignored.
Bundled actor effects may identify a compendium item rather than an owned casting
activity. Their private replacement requires matching applied/profile effect
provenance, the exact origin-item prefix, unchanged mechanical changes and duration,
and no additional statuses or unknown system behavior. Names alone never match.


### Additional damage alternatives (AF-03)

`activities/additional-damage.ts` recognizes the supported canonical 2024 Divine
Smite mechanical profile. It resolves native forwarding through the existing
helper and groups exactly two compatible 2d8/3d8 radiant damage activities with
matching payment declarations. Extra costs, unknown formulas, altered effects or
edition differences do not silently become alternatives. Display names and prose
conditions are not parsed. Ordinary independent activity controls remain intact.

The confirmed-use continuation offers Additional damage or Fiend/Undead damage.
The paid casting level is frozen and the shared damage compiler handles critical
dice. Forwarded free casts remain in their own payment group and consume their
configured use, never a fallback slot. Players resolve the qualifying hit and
creature type at the table; the module does not infer a hit or reroll the attack.

Each alternative carries a server-generated `choiceGroup`. All rolls in that
group use one child journal identity. Concurrent choices, uncertain replies and
retries cannot execute both alternatives or repeat the cost. Fresh evaluation
must still expose the same roll/group. The UI disables all alternatives after an
attempt, marks only the chosen roll as rolled, and leaves dismissal/reconnect
behavior unchanged. These are module-internal descriptors, not SDK changes.
This does not add automated attack association, scene targets, recurrent damage,
timed/concentration processing or a generic required-effect executor.


### Repeat bonus damage (AF-05)

The supported 2024 Hex/Hunter's Mark initial utility cast can retain the explicitly
cost-free bonus-damage activity in its transient use panel. The mapping requires
the canonical identifier/edition, the single matching unscaled damage part, and
an empty current cost plan. It does not infer relationships from names. Moving a
mark is not an initial cast and does not create this continuation. No source or
recipient effect is changed by rolling.

A repeatable roll requires a fresh `invocationId` (128-bit random hexadecimal or
UUIDv4) at the existing module `roll-follow-through` route. Its child journal key
includes that identity. Retries of the same event cannot roll twice; a later
explicit roll has another identity. Non-repeatable rolls reject this parameter,
so it cannot bypass single-use damage alternatives. Fresh ownership, paid context,
current free-cost qualification, descriptor and world checks apply before each
new event. The browser uses getRandomValues so local HTTP does not depend on the
secure-context-only randomUUID method. It re-enables the control only after a
confirmed roll; an uncertain reply stays blocked without automatic retry.

This panel is a shortcut for table-resolved uses, not an authoritative active-spell
or target record. The player determines qualifying hits and whether the spell is
still active. Dismissal or identity/disconnection clears it. Concentration, expiry,
retargeting, target death, automatic damage application and scene/NPC permissions
remain unchanged. Other families retain existing ordinary controls.


### Fixed alternate casting continuation

A fixed linked Forward method can retain its existing cached spell's attack and
damage controls after payment. The exact cause must remain eligible and its fixed
level must match the recorded payment; cached challenge overrides remain shared
with ordinary rolls. The paid level overrides the canonical Cast default in the
roll options. No cache is recreated and no slot or charge is spent twice. A lost
method never falls back to standard casting. Variable linked methods remain
excluded until their pre-spend capacity can be retained without allowing new
choices after payment.


### Resolved random-cost continuation

Dice-based costs gain continuation only in their confirmed resolve-cost receipt.
The resolver builds the same roll descriptors before writes, then the parent must
confirm every spending step. Both status/UI and follow-up authorization read that
receipted final plan, never reroll costs or use the unresolved preview. Unaffordable
results contain no continuation. Uncertain cost rolls or partial writes cannot
authorize follow-up dice. Deleted source items still require separate handling.


### Depleted and consumed use sources

Variable casting and destructive costs retain server-built roll descriptors from
the reviewed/resolved use. A final read-only journal step binds them to the exact
confirmed post-payment character fingerprint. Follow-up authorization checks that
fingerprint, current ownership and the original world/caller context, then compiles
only the retained descriptor with paid choices fixed. It never restores a consumed
item, rereads a missing source as a different item, or recomputes an exhausted
scaling range. External character changes reject this retained continuation.
Ordinary non-retained uses still rebuild current descriptors. Grouped/one-use
receipts and repeat identity rules remain unchanged.

### Connected actor-effect uses

The activity-effects command may compose the shared consumption driver with
owned-character effect/rider steps under one journal lock. It preflights before
payment and recalculates creation-only riders against the confirmed recipient.
Paid-use continuations bind the parent cast to one child per recipient/profile;
client IDs cannot create another application of that same paid choice. Cost dice
and partial outcomes retain their original receipts. Existing timed/concentration/
scene boundaries remain; this is not transaction rollback or target automation.


### Form and enchantment cost composition

`application-cost.ts` composes the shared consumption driver with an existing
application driver under one journal and actor lock. Form/enchantment previews
return semantic choices, declared costs and a source/world-bound token. The client
sends only selected resource IDs/amounts; the server reconstructs the payment and
application. Neither endpoint accepts a client patch, effect payload or formula.

Costs finish before application, with exact acknowledgement/readback. The
application driver initializes from the confirmed post-payment character; form
riders re-evaluate recipient applicability with reserved canonical identities.
Qualified form upcasts keep their paid level in the private application projection.
Enchantment bundles retain disabled staging, authorized grant sources, exact
copy receipts and final activation. An enchantment cannot consume its own target.
A rolled unaffordable cost skips application; partial/unknown outcomes never
replay and are not transaction rollback. Form and enchantment removal remain cost-free. A composed form removal still
validates its source/world token and current ownership, but does not require or
spend activation resources; an exhausted pool cannot block leaving a form.
Legacy explicit application-only command signatures remain compatible; the current
sheet supplies the composed use choices. Numeric lifecycle restrictions are unchanged.
