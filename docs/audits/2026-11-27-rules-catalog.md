# D&D rules catalog and playable-sheet plan

**Date:** 2026-11-27  
**Status:** Shared calculations and ordinary controls implemented; advanced rules and table acceptance pending.
**Decision:** [ADR-0004](../adr/0004-data-driven-character-rules.md)

## December4 — current coverage disposition

The [fresh boundary review](evidence/2026-12-04-coverage-review.json) records
the current disposition of this continuation; dated findings below remain history. Native preparation-phase,
condition-rider, Set, predicate and bounded item-grant corrections are committed.
Two public SDK grant workflows passed in the local sandbox, with complete cleanup
and retained originals. The existing613-item class/species probe reported no
exceptions or projection issues; it is not execution coverage of613 features.

The supported module-only paths are ready for operator review before UI refinement.
Final validation at `bc6d004` passed84 module/nine tooling suites,542-file typing
and isolated contract/package checks. No presentation changes were made.

This does **not** close ADR0004's full mapping/acceptance requirement or establish
an upper-90% score. The historical82.2% rubric is not a new measurement. No partial
category is promoted merely because it gained a subfeature or passed more tests.

| Remaining boundary | Current disposition |
| --- | --- |
| Active concentration, external dependencies and numeric time/combat lifecycle | Needs separately selected authoritative lifecycle/context work. Local rest graphs and empty-provider cases are supported. |
| Summon, creature-changing Transform, scene/synthetic/original actors | Explicit user deferral; preserve Foundry behavior. Ordinary configured forms remain supported. |
| World/compendium container trees, recursive grants and advancement prompts | No inferred completeness or automatic creation choices. Owned-character container trees are covered. |
| Other-player requests, bilateral trading and automatic unowned targets | Needs an owner-mediated authorization/interaction workflow. Caller-owned operations remain supported. |
| Arbitrary/custom runtime fields, scripts, locale-sensitive comparisons and unsupported SDK dice grammar | Explicit unsupported inputs, not completed mappings. Default-source failures remain actionable module defects. |
| Bastions and creation/level-up/rebuild | Previously deferred; no implementation credit. |

Do not call this whole-system parity or retire open coverage merely to begin a UI
pass. No Core or sibling changes, host-config changes, release/version changes,
branch cleanup or remote writes were made by these checkpoints.

## December4 — concentration with no source providers

A capacity change no longer blocks an incapacitating application when the complete
recipient source contains no actor-owned concentration provider. The shared count
is then provably zero regardless of capacity. Disabled/concealed/conditional or
malformed source providers prevent this shortcut. In particular, a zero limit can
hide a real provider: increasing that limit still rejects before writes.

[Installed getter and prompt observations](evidence/2026-12-04-empty-concentration.json)
verify the empty-versus-latent distinction. The command regression failed before
this correction; activity effects, configured forms and condition suites pass.
This corrects the earlier blanket capacity restriction. Existing concentration,
phase-dependent providers and external dependent cleanup remain unresolved; no
new timer, concentration-ending workflow or automatic lifecycle is implied.

## December4 — owned container grants

Enchantment grants now copy complete caller-owned character container trees,
including casting items and their caches. Each parent ID comes from its confirmed
SDK receipt. Whole-tree membership and individual source checks run before every
write, catching newly added contents as well as edits/removals. Cycles, hidden
content, more than32 bundle entries or depth beyond5 reject before writes.

The shared removal/rest graph deletes only the granting root's own contents, in
child-first order. Unrelated items placed inside by a player block cleanup until
moved out. Existing source items and original spell caches remain unchanged.
World/compendium container rows still lack a qualified completeness guarantee;
advancement choices and recursive grants are not inferred.

[Live local SDK evidence](evidence/2026-12-04-sdk-container-grants.json) confirms
native parent remapping, apply, idempotent replay, removal of all three granted
documents, retained originals and zero extra items. The disposable character was
deleted and the account logged out. Command/recovery regressions additionally
cover permission, membership changes, cycles, bounds, uncertain receipts and
unrelated-content protection. No Core, configuration, version or UI change.

## December4 — class collection predicates and SDK acceptance

Qualified class collections now support level-member `has` filters and explicit
`empty` checks through the same evaluator used by effects and configured rolls.
Unknown member fields remain unavailable even when no classes exist; incomplete,
hidden or ambiguous class lists never become a false result. The shared bounds
limit collection size, nodes and depth. The regression failed before implementation;
[six installed-native method observations](evidence/2026-12-04-class-collection-predicates.json)
confirm the selected semantics. No class-specific UI calculation was added.

The [live SDK grant check](evidence/2026-12-04-sdk-casting-item-grants.json)
confirmed apply, idempotent retry and complete removal of an ordinary casting-item
grant. All original items remained, and native readback found no extra items.
The initiating Foundry browser was logged out during SDK writes. The disposable
actor was deleted and the test account logged out. This supersedes the earlier
lack of live SDK acceptance for that path, not its broader coverage boundaries.

The user explicitly deferred scene execution for Summon and creature-changing
Transform, retaining Foundry behavior. ADR0004 records that decision; ordinary
configured forms remain supported and no companion-copy substitute is planned.

## December4 — inert enchantment definitions

Whole-item grants preserve non-transferred enchantment profiles, future-use rider
references and native `flags.dnd5e.riders` bookkeeping. Copying an item is not using
its Enchant activity. The same qualifier still rejects an applied enchantment,
existing dependency/origin graph or automatic unqualified Cast source. Direct
activity grants retain their stricter execution boundary.

The rejected-before regression now confirms exact definition/source preservation,
no nested source lookup or creation, and normal bundle removal. Native6.1.2
`ActivitiesTemplate.onCreateActivities` creates Cast caches only;
`EnchantmentData.isApplied` requires transfer, and `Item5e.updateRiderFlags`
records template references rather than existing dependency documents. These are
source-inspected boundaries, not another live command acceptance claim. The
relevant file hashes are in the preceding casting-grant evidence. Coverage here
is copying inert content; nested enchantment execution remains separate.

## December4 — casting item grants

Enchantment-granted ordinary items may now contain Cast activities. All spell
sources are caller-authorized and qualified before writes. The existing journal
stages the item without activities, binds its caches to the receipted item ID,
attaches the activities after exact cache confirmation, then enables the root.
The same resolver and spell-copy rules serve direct and item-owned Cast grants.
The complete bundle remains bounded to32 copied documents/activities/effects.

Caches now carry a reverse cleanup reference from creation, including direct
Cast grants. An interrupted operation remains removable before forward links or
activities exist. The shared rest/removal graph deletes caches before their item;
uncertain writes never replay. Source revision/permission changes stop execution.
Containers, advancement choices, recursive spell copies and nested enchantments
remain separate; no inferred source lookup or new host contract was introduced.

The new regression failed before implementation. Enchantment, spell-cache and
recovery suites and541-file typing pass. [Native hook observations](evidence/2026-12-04-casting-item-grants.json)
confirm one cache before/after activation and complete removal, with disposable
actor cleanup and logout. Browser precreation forcibly enables enchantments, so
that check explicitly establishes the disabled state used by SDK direct writes;
it is not a live module-command claim. This narrows H1/H2/G7 without a parity claim.

## December4 — shared Set operations

Initial and final Actor effects and item enchantments now use the same Set
adapter. Native D&D wraps SetField `add`: a signed member such as `-common`
removes Common, while `subtract` treats its input literally. JSON arrays preserve
ordered add/removal operations. The previous final-trait regression incorrectly
expected bare Set union and is corrected using [live native observations](evidence/2026-12-04-native-set-operations.json).

The regression failed before the change. The affected suites, all84 module/nine
tooling suites and541-file typing pass. The disposable native actor was removed
and account logged out. This closes an operation inconsistency across existing
fields; it does not establish full native parity or change UI/SDK contracts.

## December4 — prospective condition immunity

Activity-effect and configured-form previews now resolve application substitutions
before checking creation hooks. The private source probe prepares the incoming
parent and each native rider batch together. Initial/final immunity changes can
suppress a newly created condition's hooks without preventing its creation; removal
of immunity permits its independent descendants. Unknown immunity stays unavailable.
Existing canonical conditions remain untouched and no external graph is inferred.

[Four live native observations](evidence/2026-12-04-prospective-immunity.json)
verify Unconscious immunity added/removed in both phases and the resulting Prone
cascade. Disposable actors were removed and the account logged out. The same
regression failed on5541c08, then passed with the shared change. Both affected
activity/form suites and541-file typing pass. This narrows A8/E6/H7; it is not full
native parity or live SDK command acceptance. No UI/SDK/version change.

## December4 — native phase correction

Live Foundry14.371/D&D6.1.2 verification exposed an error in the first creation
probe: an effect without direct statuses or changes first checks its condition
after final preparation, rather than during the initial phase. A recipient with
stored Strength10 and an initial +2 bonus therefore activates an inert parent
requiring12, not10. Isolated `evaluateCondition` tests established caching but
could not establish when its native caller first invoked it.

The probe now selects the native initial, final or completed snapshot. The same
investigation found that the shared final pass reevaluated initially cached
effect conditions. It now carries those results forward, while final-only
effects still use final phase-entry data. A mixed-phase regression failed before
this correction and proves both initial-true and initial-false outcomes remain
cached. Change-level predicates retain their own phase behavior.

The [live rows and correction record](evidence/2026-12-04-creation-applicability.json)
cover inert predicates, initial/final changes, an existing final bonus, antimagic,
re-enable and a native short-rest profile. All three disposable native characters were
removed and the authorized account logged out; existing characters were untouched.
No UI layout, SDK, world configuration or production changes. This corrects the
checkpoint below rather than claiming whole-system/native lifecycle parity.

## December4 — source-based creation applicability

Activity effects and configured forms now qualify new-parent activation through
a request-local copy of the recipient's original authorized source and the shared
preparation pipeline. Supported phase-qualified predicates and antimagic suppression
control creation-only riders. Known-false conditions create the parent without
riders; unqualified inputs stop before writes. Existing bonuses are never applied
twice, and changing the caller's source after preparation cannot alter the private
snapshot. No callback or temporary effect identity enters stored actor data.

[Installed method observations](evidence/2026-12-04-creation-applicability.json)
verify first-evaluation predicate caching and antimagic suppression, with explicit
data/helper seams. Live verification subsequently corrected the assumed phase,
as recorded above. These do not establish complete native preparation parity.
The corrected native-shaped conditional regression fails against the committed
planner and passes after implementation. Activity/form command checks cover true,
false and unknown conditions, suppression, original-source integrity and no bonus
duplication. Prospective rider immunity, capacity changes, unknown target/origin
data and external lifecycle hooks remain open. No Core/SDK/UI layout changes.

## December4 — creation-only condition riders

Re-enabling an existing activity effect or configured form now updates only that
effect. It neither advertises nor recreates independent conditions that a player
has removed. The prior command regression incorrectly expected a missing Prone
condition to be recreated; the installed native creation/update hook distinction
supersedes that expectation. New applications still create qualified riders and
removing their parent still leaves independent conditions in place.

[Native hook execution](evidence/2026-12-04-effect-creation-hooks.json) confirms
one rider call for an active creation, none for a suppressed creation and none
for re-enable. This uses supplied active states and inert superclass callbacks,
not a live Foundry document lifecycle. The corrected regression failed before
the fix; both affected command suites pass. Existing applicability/concentration
guards remain conservative; this does not complete conditional preparation.

## December4 — consistent activity-effect profile levels

Character-effect application now reuses `activityRelevantLevel`, as visibility,
forms, enchantments and creature inspection already do. Its duplicated lookup
incorrectly treated a qualified absent class as unresolved instead of native
level zero, leaving every profile unavailable rather than filtering by its bounds.
A failing-before regression now verifies level-zero eligibility, exclusion above
zero, hidden-class rejection and unchanged source. Existing upcast/recipient
checks remain covered. Native precedence evidence remains the
[installed class-level oracle](evidence/2026-12-01-activity-class-level.json).
The two affected suites pass; no new source lookup, UI or host contract.

## December4 — qualified scalar predicate comparisons

The shared filter evaluator now accepts native `empty` checks (including omitted
true defaults) on qualified scalar values and uses native relational semantics
for string, number, Boolean, null and qualified absence. Empty differs from
false/zero; two strings compare lexically, while mixed types compare numerically.
Unqualified target or collection input remains unavailable, and every Boolean
branch is still validated before deciding the result. No raw-source traversal,
locale assumption or UI-specific rule was introduced.

[Twelve native comparison observations](evidence/2026-12-04-scalar-predicates.json)
come from executing the installed6.1.2 comparison functions with Foundry14.371's
primitive emptiness helper. Focused regressions failed before implementation and
pass after, including a known-absent class predicate and an unknown-target guard.
This narrows predicate coverage without asserting full collection/locale support
or increasing the historical family-level score.

## December4 — rest-limited effect application

Shared profile admission now accepts indefinite display flags and the two native
rest expiry events for Actor applications, configured forms and root item
enchantments. Previews identify the expiry; the existing rest journal removes
roots and stored local dependents. Renewing a matching form keeps its identity
and clears expired state. New already-expired profiles remain unavailable, as do
numeric timers, other events, concentration and external/runtime dependencies.
Direct rider templates retain their separate restrictions.

[Installed source evidence](evidence/2026-12-04-rest-effect-application.json)
records the native durationless events, application-copy behavior and rest root
selection. A regression reproduced the prior rejection before implementation.
Four affected suites cover application through the command journal, correct
short/long-rest selection, renewal, dependent removal and rejected durations.
These are source-backed offline checks; no native writes or new category-level
completion percentage is claimed. No UI layout, Core/SDK or version changes.

### December3 — ordinary binary condition riders

The shared preset table now supports explicit Blinded, Charmed, Deafened,
Frightened, Grappled, Invisible, Poisoned, Prone, Restrained, Surprised and Dodging
riders for permanent activity effects and configured forms. Canonical IDs,
artwork and status sets follow installed6.1.2 configuration; each independent
condition uses the existing journal and survives removal of its parent. Existing
canonical IDs remain untouched, including disabled entries. Duplicate requests
produce one write; uncertainty stops subsequent riders without replay.

[Native configuration evidence](evidence/2026-12-03-binary-condition-presets.json)
qualifies this complete bounded table. At that checkpoint, numeric Exhaustion
(now covered by the follow-up below), presets carrying
secondary Incapacitated, explicit Unconscious cascades, Dead, custom conditions
and conditional riders remain unavailable. Raw parent Unconscious retains the
previous independent Prone behavior. Edition-specific reference descriptions are
not synthesized; native factory defaults/hooks and live writes remain unverified.
The prior blanket rejection was reproduced before the fix. Focused workflow
checks cover prepared Poisoned/Grappled consequences, forms, IDs, duplicate and
existing-condition preservation, and interrupted multi-rider writes.
No UI layout, Core contract, configuration or version changes. Category-level
coverage scores remain unchanged; this narrows E6/H7/A8/B8 gaps rather than
claiming complete condition lifecycle coverage.


### December3 — constant concentration applicability

Native6.1.2 Actor.concentration counts active Actor-owned concentrating effects
when the capacity is nonzero. The shared reader incorrectly treated any stored
condition string, including the native empty filter "{}", as unresolved. A focused
regression reproduced null instead of2 before the fix. The existing constant
filter parser now admits qualified true/false expressions and preserves unknown
state for nonconstant/hidden/timed/limit-changing providers. Conditions and both
application suites pass. This narrows G8/A8 qualification; it does not perform
concentration cleanup or increase family-level coverage credit.

### December3 — Exhaustion rider and canonical identity

The same planner now admits native Exhaustion initialization: a null source level
prepares as level1, with edition-aware existing condition rules. An existing
canonical effect, including disabled or higher-level Exhaustion, is preserved;
rider collection does not increment it. Activity/form previews show level1.
The installed collectRiders/staticID [method evidence](evidence/2026-12-03-status-riders.json)
now includes new/existing Exhaustion; native ConditionData.defineSchema and
prepareDerivedData were inspected for null→1 behavior. Full native factory/write
acceptance is still separate.

This exposed an existing defect: exhaustionCondition used the17-character string
`dnd5eexhaustion00`; native staticID("dnd5eexhaustion") yields the16-character
`dnd5eexhaustion0`. Earlier condition/rest fixtures repeated that wrong identity.
With the real ID, the old formula reader returned0 instead of2. Creation, canonical
lookup and recovery now share native ID generation, and corrected fixtures verify
level recovery/removal, interrupted writes and dependency guards. No migration of
stored effects, name matching or rewriting of noncanonical IDs is performed.
The former unsupported-Exhaustion rejection fixture now uses Concentrating, which
still needs its separate lifecycle. No Core change, UI layout or metadata bump.
Validation: all84 module/9 tooling suites,540-file explicit typing and176 local
documentation links pass; diff whitespace is clean. Isolated contract checking
and packaging pass (archive sha2568976db3e5520a9397bf552d430d323015c7f598e5ebd63c72bd13d31ed75b6ec).
These are regression/contract checks, not native write acceptance.

### December3 — qualified secondary condition presets

The same table now includes Incapacitated, Paralyzed, Petrified and Stunned.
[Installed native configuration](evidence/2026-12-03-secondary-condition-presets.json)
qualifies exact IDs and secondary statuses; raw parent status sets remain separate
and are never expanded by name inference. New presets require known-zero recipient
concentration. Existing canonical effects, including disabled ones, are preserved
without re-running creation. A profile that also changes concentration capacity is
rejected before writes, including the existing raw incapacitation/death path.
Initial-level Exhaustion retains its separately qualified numeric handling.

Focused tests cover the full bounded table against native configuration, shared
Paralyzed consequences, configured Stunned forms, nonzero/unknown concentration,
existing canonical effects and capacity-change zero-write rejection. Unconscious
preset cascades, Dead presets, custom/conditional riders, active-concentration
cleanup and timed/dependent graphs remain separate. No new UI, Core or SDK path.
All three affected suites,540-file typing,177 local guide/audit links and diff
whitespace pass. The preceding Exhaustion checkpoint owns the full-suite/package
result; this bounded follow-up does not claim new live/native acceptance.

## Current coverage reconciliation — December3

The [condition/recovery reassessment](evidence/2026-12-03-coverage-delta.json)
records the four new checkpoints and their exact remaining boundaries. The
[December1 capability ledger](evidence/2026-11-30-resumed-coverage.json) remains
historical:39 implemented,19 partial,1 missing across59 active families (82.2%
midpoint;54 routine families85.2%). These figures are a planning rubric, not
measured native parity, confidence or completion. No category credit is promoted
for the new subfeatures or passing test totals.

**Scope correction:** H4 was incorrectly described as token/companion control.
Installed6.1.2 OrderActivity manages Bastion facilities: build, craft/harvest,
enlarge, trade and progress/cost configuration. Bastion management is unimplemented
and explicitly deferred by the user as DND-BASTION-01; see the
[ADR scope decision](../adr/0004-data-driven-character-rules.md#bastion-scope--december3).
It does not block current character-sheet coverage or later UI refinement. Its
future value is undecided; Foundry's implementation is a reference if reconsidered.
The active59-family scope remains unchanged, with no implementation credit earned.
Do not reuse the incorrect VTT-only justification or revive this work by inference.

Remaining active work includes advanced predicate/formula and effect fields,
complete rider application, external dependency removal, target save/application
workflows, concentration and module-owned summon/transform calculations/workflows.
Original-actor delivery, authoritative clock/combat/scene context and previously
deferred creation/advancement remain separate. New condition support does not
close those gaps or establish table acceptance. UI refinement remains later.


## December3 — independent Unconscious status riders

Permanent, unconditional base profiles containing Unconscious now use a shared
status-rider plan in both activity effect application and configured forms. The
module creates the canonical Prone condition through SDK `keepId`, after the
parent write is acknowledged and its refreshed source verified. Existing canonical
Prone IDs, including disabled conditions, remain untouched. Prone is independent:
removing the parent/form does not remove it, and re-enabling a parent can recreate
a missing Prone condition. Raw status sets are preserved without adding implicit
Incapacitated; explicit secondary statuses still require the concentration gate.

[Installed6.1.2 method evidence](evidence/2026-12-03-status-riders.json) records
actual collectRiders/staticID execution against isolated collection/factory seams.
It proves selection/ID behavior, not full native factory defaults or live writes.
A regression first showed only the parent being created; both workflows now use
the existing journal with distinct write receipts, source/context/ownership checks
between steps, exact ID acknowledgement, and no replay after uncertainty. Lost
parent/rider acknowledgements, concurrent edits and wrong returned IDs are covered.

Conditional status riders, explicit arbitrary rider presets, timed profiles,
concentration cleanup and scene/synthetic dependencies remain separate. Core0.24
stored clock is available to request runtimes but absent from ActorPreparationContext;
numeric-expiry integration must also establish prepared-cache invalidation before
actions and sheet values can share it. No wall clock or secondary timer is added.
The59-family coverage denominator is unchanged; no blanket parity claim.

Validation: all84 maintained source suites and9 tooling suites (62checks) pass;
explicit539-file typing and the full module contract/archive checks pass. The
final empty-filter/existing-form admission refinements pass the affected suites.
174 local documentation links and whitespace checked. No live Foundry writes,
service changes, new UI layout, Core changes or version bump. Public architecture,
rules guide, agent guidance, ADR0004 and changelog updated; README/CONTRIBUTING,
RELEASING and Core API/UI/manifest/authoring guides remain unaffected.

### December3 — explicit Prone declarations

The same shared planner now accepts explicit `system.rider.statuses` Prone
declarations. Native collectRiders evidence covers explicit-only and duplicate
implicit/explicit requests. Both activities and forms create at most one canonical
condition; unmapped rider types remain unavailable. Shared character preparation
recognizes the created condition. A former blanket rejection fixture now rejects
unmapped Exhaustion instead, preserving its lifecycle boundary. Both affected
workflow suites and539-file explicit typing pass; no duplicate executor, UI flow
or host changes. The immediately preceding checkpoint passed the full suite and
package checks; this follow-up reruns only affected verification.

## December1 — indefinite effect applicability

The module previously treated a D&D `isTemporary` display flag as a timer and
ignored the expired bit of event-only effects. [Installed duration/getter evidence](evidence/2026-12-01-effect-duration.json)
shows that indefinite display/event effects retain their stored expired state,
while genuinely permanent effects clear stale expiry. Two clock values produce
the same outcomes for those branches. Numeric durations remain unqualified.

One shared rule now feeds Actor effects, item enchantments and exact local parent
dependencies. The baselineb268d75 regression loses a valid display-flagged bonus;
the corrected model includes it and suppresses explicitly expired event effects.
Four focused suites pass, including source preservation, disabled effects,
enchantment changes and rider suppression. This reads authoritative source state;
it does not perform rest/time expiry, concentration cleanup or change which
profiles can be created through the permanent-effect workflows. Full84 module+9
tooling suites (62checks),538-file typing and750 Markdown links pass.

## December1 — legacy dice progressions

The native ScaleValue configuration/dice migrations still accept `numeric` and
`n`/`die` aliases. Shared source normalization now follows those conversions before
class progression is inherited. [Installed-method evidence](evidence/2026-12-01-scale-migration.json)
records truthy alias precedence, zero aliases and partial level inheritance.
The baselinee15a946 regression cannot resolve a legacy Rogue scale; the corrected
class table and activity both resolve3d6 without modifying the source.

Three affected normalization/scale/catalog suites pass. This is compatibility
coverage for native-supported older sources: the seven copied current content
packs contained no legacy dice aliases. It does not establish additional class
feature acceptance or change the capability denominator.536-file typing and749
Markdown links pass. The immediately preceding
checkpoint passed all83 module and9 tooling suites; no layout or SDK change.

## December1 — shared activity level selection

Installed legacy Wild Shape still stores `transform.identifier: druid`. The module
previously missed the native migration and could select profiles using multiclass
total level. All three legacy activity selectors now normalize once; visibility,
forms, enchantment choices and creature previews share the same relevant-level
resolver. [Installed-method evidence](evidence/2026-12-01-activity-class-level.json)
records migration precedence and spell/class/character selection, including known
absent classes resolving to zero specifically for this getter.

Baseline70cd382 fails a Druid2/Fighter10 profile regression. The corrected model
retains the low-level profile, excludes the higher-level one and leaves source
unchanged. Focused normalization, form, enchantment and activity suites pass;
malformed/duplicate/concealed class data remains unavailable. An old test expecting
an absent class to be unknown was corrected against the native getter. This closes
profile calculation paths, not creature execution or broader capability acceptance.
Full83 module+9 tooling suites (62checks),536-file typing and748 Markdown links pass.

## December1 — absent-class predicate qualification

An [offline306-profile diagnostic](evidence/2026-12-01-active-profile-diagnostic.json)
found that the four Nature's Ward variants made unrelated characters unresolved
when their Druid condition should be false. Shared class snapshots now distinguish
known absence from ambiguous/malformed/concealed classes in effect preparation,
check rolls and ordered damage rules. They do not fabricate zero levels.

[Installed Filter comparisons](evidence/2026-12-01-class-filter-absence.json)
confirm absent/below/met cases for exact and relational comparisons. Baseline45a3848
failed the shared-model regression; focused effect, damage and class-casting suites
pass with source integrity and invalid-class checks. The diagnostic's remaining
flags are two missing class-scale fixtures, an unapplied origin-dependent template
and deferred token lighting. Neither its306 candidates nor zero thrown exceptions
establish feature acceptance or change the capability denominator. Full83 module+9
tooling suites (62checks),535-file typing,747 Markdown links and whitespace checks
pass after this correction.

## December1 — damage-only critical rolls

Native Damage activities may explicitly permit criticals; the prior module limited
critical choices to Attack activities. Both now use the shared scaling and critical
formula builder, including critical predicates and one-time bonus allocation.
Damage critical flags/bonuses and utility formula/name enchantments are registered;
configured utility names reach roll descriptors. Saving throws do not acquire
critical permission from a stray damage field.

[Installed native configuration evidence](evidence/2026-12-01-damage-critical.json)
executes Damage critical configuration and Utility labeling with bounded stubs.
Baselineceb9762 rejected a configured critical roll. Focused activities, controls
and damage-rule suites cover base/upcast choices, multiple parts, source integrity,
permission removal and enchantments. Actual dice outcomes reuse existing arithmetic
verification; chat permissions and prompt behavior remain host-owned. Full83
module+9 tooling suites (62checks),534-file typing,745 Markdown links and whitespace
checks pass at this combined spell/action checkpoint.

## December1 — spell requirements and enchantment metadata

Spell details now show components, ritual/concentration requirements and conditional
material description, cost, supply and consumption. Spell level, school and material
leaves participate in shared typed enchantment projection; the existing inspector
and level grouping consume those values without UI calculations or source writes.
Missing or malformed data stays explicit, and stale materials are omitted when the
material component is absent. Material metadata does not imply automatic spending.

[Installed spell preparation and schema evidence](evidence/2026-12-01-spell-details.json)
executes native `SpellData` methods with documented offline stubs. The native item
template confirms conditional material fields and GP cost units. Baseline17107fd
failed the missing-component regression. Inspector, casting and activity-control
suites cover native property cases, effect propagation, source integrity and schema
constraints.534-file typing,744 relative Markdown links and whitespace checks
pass; this does not establish live enchantment acceptance.

## December1 — dependency calculation versus lifecycle

Corrected two preparation mismatches: Actor effects were hidden by dependency
flags that native calculation ignores, and absent item-local parents were treated
as inactive. Actor effects now retain their ordinary eligibility; item effects and
activities use native exact-ID lookup semantics. Existing inactive, timed or
unqualified parents retain their checks. Item-level grants and lifecycle graph
creation/removal still use their independent stricter qualification.

[Installed dependency getters](evidence/2026-12-01-actor-effect-dependencies.json)
confirm Actor/external, local active/inactive and absent/external local references.
Baseline19e2842 lost a permanent STR+2 bonus; related activity roll/resource
regressions failed too. Focused tests cover source preservation, own disabled and
concealed state, duration, malformed collections and unchanged cleanup ordering.
The full83 module and9 tooling suites (62checks),533-file typecheck,743 local
Markdown links and whitespace checks pass. This does not resolve external
dependency cleanup or concentration lifecycle.

## December1 — scalar action-context preparation

Context rows now discard unused numeric inputs for non-scalar range, duration and
Self targets. Selected numeric fields use the shared bounded deterministic compiler;
invalid expressions without references no longer appear as ordinary resolved text.
The existing spell/weapon inheritance and preparation snapshots remain unchanged.

[Installed preparation evidence](evidence/2026-12-01-context-preparation.json)
executes native field methods and config assignments with a formula-call recorder;
it does not substitute a mock roll for native arithmetic. Baseline92b56b8 failed
Self with a stale unresolved range. Inspector/context-control tests verify all
native scalar units, valid formulas, invalid/random inputs and preserved source.
No scene, timer or target application is implied. Full83 module+9 tooling
suites/62checks,533-file typing and742 relative Markdown links pass.

## December1 — shared spell/activity context fields

Registered native Activation/Duration/Range/Target field families with the existing
item effect pipeline. Formula, numeric, Boolean and string operations now feed
shared context rows and effect qualification without mutating source documents.
Spell inheritance remains authoritative unless an activity overrides it. Unsupported
schemas, malformed parents, dynamic default template units and expiry stay explicit.

[Installed schema capture](evidence/2026-12-01-context-field-schemas.json) records
constructor types/options independently. Baseline93f5974 rejected the context
changes. Three affected suites cover projected range/target counts, numeric cleanup,
spell inheritance, concentration gating, source integrity and retained rejection.
533-file typing passes; no scene/timer behavior or live acceptance is claimed.

The rider investigation also found a specific host boundary: native14.371
ServerDatabaseBackend creation replaces supplied IDs unless the operation has
`keepId`. D&D condition riders use canonical static IDs; the current SDK effects
creation contract forwards data without a keepId option. No generic replacement
ID or private host transport was introduced. Concentration and other independent
module work remain open; this is not a blanket SDK blocker.

## December1 — recipient-aware status admission

Permanent raw Incapacitated/Dead profiles now use the recipient's qualified
concentration count. At zero, native application creates no rider and prompts no
cleanup, so effects/forms can proceed. Active or unknown concentration remains
blocked with guidance. A new concentration effect invalidates the reviewed token;
source documents and unrelated recipient state retain the existing protections.

[Installed lifecycle evidence](evidence/2026-12-01-conditional-status-application.json)
checks zero/one concentration for both statuses and confirms that Unconscious still
creates Prone independently. Baseline1593607 rejected the zero-count case. Focused
public-command/form/condition tests cover creation, readable previews, secondary
statuses, changed recipients, unknown context and retained rider restrictions.
This does not implement concentration-end or general condition-rider workflows.
The integration checkpoint passes83 module suites,9 tooling suites/62checks and
533-file typing;740 relative Markdown links resolve. No live acceptance is claimed.

## December1 — spell source and check association normalization

Native preparation/sourceClass migrations now run at the shared source boundary.
This closes the mismatch where spending recognized an old preparation mode but
casting counts/origins did not. Explicit current method/prepared fields retain
precedence; always-prepared spells use state2. Scalar Check skill associations,
including the installed Maze entry, follow native SetField cleaning.

[Installed migration/field evidence](evidence/2026-12-01-spell-source-migration.json)
records seven spell cases and the scalar association conversion. The snapshot
contains268 spells with legacy preparation fields; this is inventory, not268
accepted feature workflows. Baselinec9f1a70 failed normalization. Focused casting,
class, consumption, response and normalization tests verify class INT/DC15,
preparation counts, check rolls, current-field precedence and unchanged source.
533-file typing and739 relative links also pass.

## December1 — supported cost inspection

The content sweep exposed another misleading pending state: eight item records
have bounded rolled costs that execution already supports, but inspection used a
deterministic-only parser. Cost cells now share the execution formula qualifier
and activity context. They show the unrolled resource change and direct the player
to review it. Unknown references remain pending; inspection never rolls or writes.

The94f8f3f baseline failed the `-3d4` display regression. The corrected model and
resource plan agree on the formula, preserve source and keep unresolved references
unavailable. Existing native signed-resource/scaling evidence remains applicable;
this is integration coverage, not an additional native rule or rubric increase.
Full83 module suites plus9 tooling suites/62checks,533-file typing and738 relative
Markdown links pass at this checkpoint; no live acceptance is claimed.

## December1 — creature definitions in item grants

Ordinary granted items can retain Summon/Transform activity definitions. Copying
these definitions does not use them; their attached effects still pass the existing
permanent/local-template checks. Native creation only creates additional activity
documents for Cast. Containers, advancements, existing dependencies and nested
Cast/Enchant grants retain their preflight restrictions.

[Installed copy and creation-hook evidence](evidence/2026-12-01-creature-activity-item-grants.json)
confirms preserved definitions and no additional documents on creation. The
3f2dea4 baseline rejected the grant; public-command tests now cover staged creation,
source integrity, exact cleanup and retained nested-grant rejection. Enchantment/
form suites and533-file typing pass. This does not implement Summon execution.

## December1 — legacy save activity normalization

The offline sweep of613 feature records and976 equipment/spell records exposed
243 Save activities with scalar ability fields. Native6.1.2 still migrates these
fields to arrays. Shared source normalization now does the same before preparation,
restoring target labels, origin modifiers and response controls without source writes.
Check abilities retain their scalar shape; invalid identifiers remain unavailable.

[Installed migration evidence](evidence/2026-12-01-save-ability-migration.json)
records independent outputs and hashed pack snapshots. Baseline57a946a failed the
scalar regression; normalization, activity and response suites now pass, including
DC10/DEX+2 response preparation and source integrity. The sweep's zero evaluator
errors did not imply complete mechanics, and this fix does not raise rubric credit.

## December1 — shared activity scaling limits

Scaling limits now use the same activity bindings as resource costs. Ordinary
amounts, Cast levels and Forward alternatives retain their own prepared use aliases
and fresh modifier; linked cantrip limits preserve the granting activity's identity.
Unresolved limits never broaden the available choices, and server spending enforces
the same bounds. The common helper replaces duplicate binding assembly.

[Installed usage-dialog evidence](evidence/2026-12-01-activity-scaling-limits.json)
confirms ordinary maximum11 and linked levels2–4. Baseline6e6f0de had no ordinary
choice for this input. Consumption/linked suites and533-file typing pass; full83
module suites plus9 tooling suites/62checks also pass at this checkpoint. This
verification is offline, with no claim of live activity-use acceptance.

## December1 — activity consumption contexts

Resource costs now receive their own activity modifier and prepared use-counter
aliases. Linked spell and grant costs retain distinct contexts before aggregation;
unknown abilities reject the complete bill. Native ActivitiesTemplate.recoverUses was
also checked: it deliberately supplies item roll data to recovery, so rest behavior
was retained rather than changed to activity context.

[Installed consumption methods](evidence/2026-12-01-activity-cost-context.json) give
six modifier/capacity cases. Baselinef689160 rejected them as unresolved. Consumption,
activity and linked-spell suites plus533-file typing pass, including source integrity,
unknown-input rejection and independent linked counters. No live spending occurred.

## December1 — qualified application namespaces

Origin/recipient replacement now reuses the catalog's registered Actor numeric and
formula values, including class capacities, ability DCs/saves, skills and currency.
It no longer duplicates a narrower leaf list. Namespace admission never traverses
raw source data; internal aliases, forged caches, unknown fields and unavailable
final values remain rejected. Recipient data stays separate from the origin item.

[Native replacement evidence](evidence/2026-12-01-qualified-application-references.json)
uses explicit prepared inputs; existing independent preparation fixtures remain the
statistic oracles. Baseline33fa850 rejected the supported references. Application,
enchantment and class suites plus533-file typing pass. The preceding origin-modifier
checkpoint also passed the full83 module/9 tooling suites. No live acceptance claim.

## December1 — activity-bound effect origin modifiers

Non-spell effect origins previously substituted zero for `@mod`. Shared activity
ability rules now provide the fresh modifier, including check/save DC overrides,
attack selection and summon configuration. Explicit no-ability spell attacks also
keep zero in prepared capacity formulas. Unqualified abilities remain unavailable.

[Installed activity and effect methods](evidence/2026-12-01-origin-activity-modifier.json)
provide six independent cases. The529896c baseline returned0 where native returned5.
Effect application, enchantment, form and resource suites plus533-file typing pass;
source templates, distinct recipient data and existing saved substitutions are
preserved. Summon substitution is verified as a calculation, not creature execution.

## December1 — summoner matching calculations

Summon inspection now computes matching proficiency, save DC and separate melee/
ranged attack formulas. Native ability precedence is shared by inspection and
resource preparation; obsolete feature ability fields no longer override it.
Generic attack bonuses are excluded, dice remain formulas, fresh modifier/proficiency
inputs do not rebuild a prepared save DC, and target-dependent inputs stay unknown.

[Installed summon matching methods](evidence/2026-12-01-summon-matching.json) provide
independent outputs and ability precedence. The ac2ab23 baseline lacked the matched
attack descriptor. Activity, consumption and final-input suites plus533-file typing
pass. This is calculation coverage only: NPC retrieval/preparation, application and
scene placement remain open; H5's execution score is unchanged. No live mutations.

## December1 — ordered class hit-die pools

The shared class pass now prepares hit dice immediately after that class's casting
fields. A later class can use an earlier completed pool; source/persisted maxima
and future/self capacities cannot supply missing values. The final Actor aggregate
follows the class pass without rebuilding earlier HP/check caches. Healing,
consumption and rest reuse prepared capacity with the current spent counter.

[Installed class iteration evidence](evidence/2026-12-01-ordered-class-pools.json)
includes a casting maximum feeding one pool and that pool feeding another. Native
capacities7/11 and aggregate18 replace the7ca140a unavailable result. Source remains
unchanged; reversed order remains unavailable, and fresh spending retains the
prepared maximum. Class, health, hit-die and recovery regressions pass. Full83
module suites plus9 tooling suites/62checks and533-file typing pass. No live
world or operator acceptance is claimed.

## December1 — ordered class casting preparation

Class/subclass formulas now receive completed earlier casting fields and spell
counts at their native collection-order stage. Within a class, maximum/levels
become available before attack bonus formulas. The same completed snapshots feed
sheet summaries, filters and application substitution. Later/self capacities
never read persisted caches; class hit-die dependencies remain separate.

[Installed final-phase/class/spell methods](evidence/2026-12-01-class-order.json)
cover an earlier class maximum plus count, spell-before/class-before count timing,
and the current class maximum feeding its attack. The293e8f4 baseline lacked the
cross-class result10; the intermediate implementation also lacked the native
within-class attack17. Both regressions pass with unchanged source. Casting,
final-input, predicate and cached-formula suites plus533-file typing pass; the
preceding shared-level checkpoint supplies the full83-suite baseline. No UI or
native full-world acceptance is claimed.

## December1 — shared casting-level workflows

Check/save response previews now accept a qualified casting level and recompute
the origin's DC/bonus before rolling the independent recipient. Effect application
and damage share canonical/eligible Forward choices. The private item copy retains
prepared associations; no actor effects are applied again and no slots are spent.
Server preview tokens and replay identities include the selected level.

The339160b baseline returned DC11 for a selected level3 expression that native
preparation evaluates to13. [Installed method evidence](evidence/2026-12-01-response-level.json)
records both levels. Focused response, linked spell, enchantment and effect suites
pass, including hidden alternatives and mismatched-level/replay rejection. The
real dialog was checked at390/1440px with intercepted mock SDK requests: changing
to level3 refreshes the preview, passes the selection to the roll and preserves
the responsive modal. Full83 module suites plus9 tooling suites/62checks and
533-file typing pass. No live/native-use acceptance or new sheet layout is claimed.

## December1 — linked scaling contexts

Selected damage strength and linked roll-data scaling now remain separate.
At base level1/configured level2/selected level4, damage is five dice while
`@scaling` remains2; ordinary unconfigured upcasts still use4. Critical extras,
damage predicates and own-resource formulas share this distinction. Granting-item
cost formulas retain their independent context.

The [installed native method comparison](evidence/2026-12-01-linked-scaling.json)
covers configured, baseline and zero-usage cases. The5cf94d8 regression incorrectly
used4 for the linked bonus. Linked-spell, consumption and damage-rule suites pass;
source remains unchanged. Native full-use hooks and target application are not
claimed. Architecture's older resource paragraph was reconciled with the existing
signed/dice and linked-Cast implementations. Full83 module suites plus9 tooling
suites/62checks and533-file typing pass.

## December1 — shared item-effect Actor predicates

Item effects now reuse the registered Actor predicate reader instead of maintaining
an older parallel field list. The item phase remains earlier than initial Actor
effects. A composed resource regression proves the condition sees stored value2
and recovery flagfalse, while later preparation produces value5 and a changed flag;
false conditions exclude, unknown resources remain unresolved and source is intact.
Thee5a83cb baseline rejected this already-qualified resource condition. Shared
predicate, item-field and resource tests pass; no new native field semantics or
UI are introduced by this consolidation. Full83 module suites plus9 tooling
suites/62checks and533-file typing pass.

## December1 — enchanted Cast configuration

The native level, ability, ignored components and challenge fields now accept
item enchantments. Existing cache comparison detects changed prepared settings;
stale copies cannot roll, and refresh restores the current shared attack result
without replacing content or resources. Source UUID changes remain unregistered.

[Installed Cast schema/conversion](evidence/2026-12-01-cast-fields.json) matches the
generated changes. The6001155 baseline rejected all six fields. Focused cache,
linked-spell and activity-control suites plus533-file typing pass. The preceding
creature-profile checkpoint provides the full83-suite baseline. No UI layout,
Core contract, live acceptance or overall category completion is claimed.

## December1 — creature-profile enchantments

Existing Summon/Transform profiles now accept native typed count/CR formulas,
level gates, names and restriction sets. Summon bonuses, matching controls and
size/type choices feed the shared details model. Flat attack/save overrides use
nullable NumberField semantics and discard stale persisted caches before effects.
No new row, redirected creature UUID or repaired malformed parent is permitted.

[Installed schema and eligibility getters](evidence/2026-12-01-creature-fields.json)
support the mapping. The282f9f2 regression rejected the profile fields. Composed
activity tests verify changed eligibility/counts/bonuses, native integer rounding,
malformed paths, immutable sources and transient match overrides. Linked spell
creation/refresh and form consumers remain covered. This completes another input
family within G7/H5/H7; it does not complete creature preparation or placement.
Full83 module suites plus9 tooling suites/62checks and533-file typing pass.

## December1 — named character resource family

The three native character resource pools now accept initial/final numeric,
Boolean and label effects. Formula references, phase-entry predicates, prepared
roll filters, one-time origin/recipient substitution, spending and rest recovery
share those mapped values. Earlier item capacities remain cached; source counters
remain the write comparison baseline. No arbitrary custom pool is inferred.

[Installed resource schema and rest methods](evidence/2026-12-01-actor-resources.json)
provide the independent oracle. The9bedb8e regression rejected nine mapped changes.
The family regression covers cached/fresh values, conditions, recipient isolation,
rest selection, nullable/signed integers, malformed parents and immutable source.
The full checkpoint passes83 module suites and9 tooling suites/62checks, with
532-file typing. These are offline checks, not live/native operator acceptance.

## December1 — legacy damage field operations

Removed the blanket restriction on legacy damage subtraction, multiplication,
upgrade and downgrade. Native array fields retain their parts for these fresh
DamageData deltas; healing instead composes the requested FormulaField operation.
No structural deletion or multiplied damage parts are invented.

[Six installed-method cases](evidence/2026-12-01-legacy-operations.json) exercise
the legacy dispatcher, field operations and equality behavior with explicit model
collaborators. The8832847 regression blocked subtraction. The existing item-field
suite now verifies all operations, healing results and immutable source. This is a
bounded follow-up to the full fixed-scroll checkpoint, not native live acceptance.

## December1 — converted fixed-level scrolls

A shared metadata reader now supplies the native consumable scroll casting level
across formula contexts and capacities. Existing attack/damage/utility descriptors,
effect substitution and resource review consume it. Fixed scrolls have no amount
or upcast selector and spend their own configured resources, not actor spell slots.
Malformed base/casting levels remain explicit; creation/import is unchanged.

[Four installed-method cases](evidence/2026-12-01-fixed-scroll.json) cover ordinary,
upcast, cantrip and absent-formula-flag usage. The2cb0257 regression had no utility
roll because `@item.level` was unavailable. Independent tests now cover fixed
attack/damage, capacity, costs, depletion, rejected choices and source preservation.
Full82 module suites plus9 tooling suites/62checks and530-file typing pass. No UI
layout, host changes, native browser acceptance or release changes are claimed.

## December1 — preset resource formula scaling

Consumption now accepts qualified stored scaling flags instead of blanket blocking
the item. [Five installed-method comparisons](evidence/2026-12-01-preset-scaling.json)
distinguish retained formula flags from nonzero usage replacements and independent
cost-scaling steps. Spell slots and cantrip character-level scaling keep their own
contexts; invalid flags prevent writes. The previous1617359 regression rejected
all these valid flags. Shared consumption and linked-casting tests pass, with no
new UI, transport or native acceptance. Fixed scroll-level flags remain separate.

## December1 — rolled resource restoration

Removed the blanket rejection of negative resource-roll receipts. Fixed and rolled
costs now share native signed counter semantics for uses, hit dice and existing
material stacks. Exact target selection, finite integer limits, aggregate
affordability and journal replay protections remain unchanged.

[The offline consumer comparison](evidence/2026-12-01-rolled-restoration.json)
uses the actual local Core evaluator for `-2d1` and installed native consumers for
all three pool kinds. Independent server tests prove zero writes during review,
one roll per execution, no partial restoration when another cost is unaffordable,
and no repeated rolls or writes on replay. The previous HEAD regression rejected
these supported results. This is not native live acceptance or a new SDK contract.

## December1 — recursive rerolls and explosions

The module rejected modifiers already supported by Core0.19.3 and current0.22.4.
Admission now supports `rr`, `x` and `xo`, retaining count/comparison syntax and
existing execution limits. Static extrema use individual deterministic results so
newly added dice do not inherit earlier count modifiers. Scaling no longer depends
on a terminating minimum; powerful criticals require a computable maximum.
Unbounded recursive modifiers covering every die face remain unavailable.

[Twenty-four native/Core/module comparisons](evidence/2026-12-01-recursive-dice.json)
match for recursive/one-pass behavior, explicit budgets, modifier order, keep/drop,
counts, margins and result-bound failures. The native method harness fixes physical
faces; it does not sample live randomness. Core evaluator source hashes match the
minimum-version tag. Ordinary criticals retain repeated modified terms. Nested pools
and random unsupported math still fail the current host grammar; no Core change,
compatibility bump or live acceptance is claimed. The earlier recursive-modifier
deferral is superseded; C8 remains partial for other explicit syntax/reference gaps.

## December1 — enchanted attack/check/save inputs

A shared native-schema table now supplies attack critical thresholds/classification,
base-damage inclusion, save abilities, associated checks and activity/DC bonuses.
Existing field-operation helpers compose them; shared attacks, damage and recipient
responses consume them. Missing/wrong activity schemas and malformed parents remain
unavailable. Source and recipient abilities are prepared independently.

The [installed schema/final-preparation oracle](evidence/2026-12-01-activity-combat-fields.json)
confirms base-damage selection and save DC17 from base15 plus bonus2. The bonus is
`persisted:false`: stale saved999 is ignored before effects, with or without an
enchantment. The2e03d0a regression reports unmapped activity fields; the current
fixture produces critical19, the selected save/check rolls and the expected DC.
No UI or SDK changes, automatic target damage or native live acceptance are claimed.

## December1 — signed resource restoration

The [installed consumption methods](evidence/2026-12-01-resource-restoration.json)
confirm deterministic negative hit-die and material costs. Existing shared resource
review now restores spent dice by denomination or smallest/largest order, stopping
at zero spent, and increases an exact existing material stack. Missing classes,
missing/concealed items and unresolved pools remain unavailable. No new document
is created and no resource maximum is raised.

The previous5610d9f planner rejects the native material-restoration fixture; the
corrected planner matches nine installed-method cases, preserves source and uses
the existing owner-bound journal. Combined feature spending/restoration succeeds
once; an unaffordable prerequisite prevents all changes. Negative random costs
remain separate. This closes concrete resource paths, not an entire rubric family;
no UI/Core/SDK change or live native acceptance is claimed.

## December1 — enchanted cost and recovery formulas

The [installed schema/consumer evidence](evidence/2026-12-01-item-consumption.json)
confirms formula operations within existing cost and recovery array entries.
Consumption value/scaling and item/activity recovery formulas now feed the shared
resource engines. Only existing native rows qualify; entries, resource targets,
recovery periods and types remain unchanged.

Against0721b2b, the same cost effect changes from unmapped/no plan to cost3. With
scaling it reviews9 uses; an unaffordable larger selection is rejected. Dice costs
retain the existing roll-and-review flow. Rest recovery matches the installed
constant-formula oracle for both item and activity pools. Tests preserve source,
reject absent/noncanonical rows and malformed parents, and exercise the existing
spending/recovery paths. No UI/Core/SDK change or additional rubric credit is claimed.

## December1 — permanent static status application

The [installed lifecycle oracle](evidence/2026-12-01-status-application.json)
compares raw base-effect statuses against native rider collection and concentration
prompts. Fourteen registered status IDs have neither behavior. These raw sets can
now accompany permanent character effects and configured forms; every stored
secondary status is validated. Incapacitated/Dead, Unconscious, leveled/runtime and
custom statuses remain blocked. No ConditionData preset is inferred from a name.

The same Poisoned profile is blocked on9fb49ba and produces an explicit condition
preview and preserved status payload after this change. Shared condition rules
then apply disadvantage and immunity normally. Re-enabling keeps the existing
copy's status set even if its template changed. Focused source-preservation,
condition/immunity, lifecycle and form checks pass. The existing dialog's condition
summary was rendered and inspected at390/1440px in isolation; browser closed.
No native live acceptance or additional rubric credit is claimed.

A separate native-source check confirmed TransformActivity's form executor uses
`item.effects.get(profile._id)` rather than resolving external profile UUIDs.
Keeping configured forms local matches that native path; creature replacement and
its original-actor context remain a separate coverage gap.

## December1 — linked character-effect profiles

The character application flow now reuses the caller-bound Item profile resolver
already used by enchantments. Exact readable world/owned Item effects and declared,
readable compendium effects can be previewed and applied to owned characters.
The [native application oracle](evidence/2026-12-01-linked-activity-effects.json)
confirms compendium versus world copy identities and same-source re-enabling.
The activity reference ID remains distinct from the linked effect ID.

The source is included in the preview token and revalidated before dispatch;
changed, denied, concealed, ambiguous and undeclared sources produce no write.
Existing copies keep earlier substituted values, and confirmed operations do not
replay after source access changes. Against63aae10, the same qualified source
changes from blocked to a compendium-linked copy with the granting character's
proficiency substituted once. Source documents remain unchanged.

Shared-rule/server tests cover these boundaries and preserve the existing dialog
and two-character authorization checks. No new SDK contract, live mutation or
native operator acceptance is claimed. Timed/concentration/status/rider/dependent
profiles remain outside this application flow; E6/H1 remain partial.

## December1 — enchanted activity availability and scaling

The [installed schema/consumer oracle](evidence/2026-12-01-activity-controls.json)
checks native field declarations, level/attunement/magic visibility and ordinary
resource-scaling selection. One schema resolver now qualifies existing native
activities for resource counters and control changes: level bounds, availability
requirements, slot consumption, scaling permission and maximum formulas.

Against f3cdfd5, the same fixture changes from four unmapped contributions and no
scaling choices to no issues and amounts1–4. Shared resource review accepts4,
rejects5 and respects the projected level gates. Slot-free spell use retains other
item costs. Tests cover native integer/nullable/Boolean behavior, source integrity,
malformed parents and missing/custom/unsupported schemas. No UI, Core/SDK, native
live acceptance or rubric-credit change is involved.

## December1 — enchanted item and activity resources

The [installed resource oracle](evidence/2026-12-01-item-resources.json) checks
prepared counters, spending, recovery and depletion. Native ActivitiesTemplate
items and their existing native activities now accept spent-counter effects and
maximum-use formulas through a shared schema registry. Remaining-use controls,
formula references, reviewed costs and rest recovery consume the same projection.

The prior99a2fb7 source reports three unmapped contributions and an incomplete
remaining-use value5; the current same source has no such issues and yields4.
Spending follows native prepared-counter semantics: a prepared spent3 costs one
and writes4, while the journal retains the stored before-value2. No inverse-effect
formula is invented. Focused tests check item/activity pools, original source,
unknown/malformed schemas, insufficient costs and the existing journal's no-replay
behavior. Resource clocks and custom schemas remain outside this registration.
No layout, SDK/Core or rubric-credit change is involved.

## December1 — D&D numeric effect wrapper

The [installed wrapper oracle](evidence/2026-12-01-numeric-wrapper.json) adds the
D&D application method around Foundry's field primitives. It confirms bounded
add/subtract behavior and null upgrade/downgrade conversion before schema cleaning.
The earlier item-numeric primitive oracle omitted that wrapper; its null-upgrade
result describes bare Foundry fields, not the enclosing D&D effect operation.
Historical evidence remains intact, with that interpretation corrected here.

One shared operation helper now serves actor effects, item numeric fields and
existing damage parts. Against296e894, a20-foot range plus`10 <= 25` changes from
unavailable to25; a null range upgraded by-2 changes from null to0 after cleaning.
Actor ability maxima and damage counts follow the same wrapper. Source data remains
unchanged; unknown references, malformed bounds and unavailable prepared inputs
remain explicit. Focused regressions compare ten native-wrapper cases and existing
phase/item consumers. No UI, Core/SDK or coverage-credit change is involved.

## December1 — permanent activity effects on owned characters

The [installed-method application oracle](evidence/2026-12-01-activity-effects.json)
checks new copies, same-source re-enabling, different sources and ownership. The
module now applies exact owned permanent base profiles to caller-owned characters,
with independent origin/recipient contexts and optional casting-level selection.
Re-enabling retains earlier substituted changes, matching native behavior. Source
copy identity now participates in stale-preview detection; changing that link
requires a fresh review rather than silently creating a different copy.

Server rules rebuild the payload and recheck both owners, world/source state and
exact receipts through the existing journal. Uncertain writes are not replayed.
Resources, hit/save interpretation, another player's request, timed/concentration
behavior, status/rider/dependency graphs and external profiles remain separate.
E6/H1 stay partial; the rubric and its denominator are unchanged.

Focused shared-rule and operation checks cover dual actors, self application,
upcasting, re-enabling, stale identity/world data, ownership and lost receipts.
The actual dialog passed isolated390/1440px visual/interaction checks, including
recipient-specific previews, blocked timing, reader restrictions and Escape.
Screenshots were inspected and the browser closed; no live native writes or
operator acceptance are claimed. Full checkpoint results are in the ledger.

## December1 — character level and tier phases

The [installed-method level oracle](evidence/2026-12-01-character-level.json)
checks base XP/proficiency, initial-adjusted HP bonus/tier and fresh cantrip scaling
across five phase cases. Total level now uses the native integer/minimum schema,
while class levels and embedded scale thresholds remain unchanged. Final level
changes feed activity visibility, profile choices, formulas and one-time effect
replacement without rebuilding earlier capacities or HP. Final tier changes are
independent; persisted level/tier cache values never become the starting point.

An isolated comparison with b776cc1 reproduces prepared/fresh level5, missing tier
and cantrip increase1 for a5→11→17 source. The updated evaluator yields11/17, tier3
and increase3, retaining proficiency3. Native method evidence, shared HP/scales,
activity/application and unknown-reference regressions cover the interaction.
No level-up writes, advancement workflow, new UI layout or live mutation is added.
This completes paths inside existing partial categories, without extra rubric credit.

## December1 — configured permanent forms

The [six-case installed-method oracle](evidence/2026-12-01-forms.json) traces native
profile eligibility, current form detection and create/switch/re-enable/No-form
operations. The shared rules now expose that permanent self-targeted workflow in
activity details. Sources remain immutable; effect bonuses feed the existing
character evaluator after application. Re-enabling retains previously substituted
changes, and switching removes only exact profiles from this activity.

Server operations use owner authorization, fresh world/source checks and the
existing journal. IDs, not client-built effects, are accepted. Lost receipts or
concurrent edits halt subsequent steps without replay. Sequential SDK writes are
not represented as native batch atomicity. Timed/concentration forms, status or
rider dependencies, third-party behavior and creature replacement remain blocked.
This moves H7 from missing to partial; it does not close Transform parity.

Focused native-shape, eligibility, reference, source-integrity and transaction
regressions pass. The actual shared dialog was rendered and inspected at390/1440px
with synthetic SDK data; permanent/unavailable choices, command identity, reader
restrictions, Escape and overflow checks pass. The browser was closed; no live
Actor mutation or native operator acceptance was performed. Screenshots are local
verification artifacts, not new README embeds. Full checkpoint results are recorded
in the ledger and current handoff.

## December1 — remaining prepared class resources

The [installed-method class-resource oracle](evidence/2026-12-01-class-resources.json)
covers hit-die additional/max/value clamping and class/subclass preparation counts.
Explicit class and own-item aliases now expose those values plus die denominations
and the native `hitDice` alias. Existing pool and spell-origin functions remain
the calculation authority; configured filters and enchantment substitution reuse
the completed snapshots. Source counters and earlier capacity formulas stay separate.

The prior committed evaluator leaves a remaining-dice-plus-prepared-spells formula
unresolved; the same current input yields7. Focused coverage checks native pool
cases, cantrip/always-prepared/innate count exclusions, subclass counts, literal
dice expressions, cached capacities after final changes, scope isolation,
concealment, self-reference and source preservation. Cross-item preparation-order
dependencies and advanced Cast lifecycle remain open; no UI or Core changes.

## December1 — Boolean fields and item settings

The [native BooleanField oracle](evidence/2026-12-01-boolean-fields.json) revealed
that schema fields had reused D&D character-flag coercion. Text `0` or `1` could
incorrectly enable hover, flat attacks and custom damage. The prior committed
projection reproduces all three; the corrected shared schema path leaves them
false. Character flags retain the native earlier `_prepareFlagChange` behavior.

The item schema registry now also covers equipping, attunement, identification,
consumable auto-destruction/replacement and spell material consumption. Existing
AC, roll and consumption reviews use those prepared values. Native18-case
primitive evidence and focused consumer checks preserve stored source, malformed
parent handling, concealed-item restrictions and both Actor effect phases.
No automatic inventory write, UI layout or Core contract changes were added.

## December1 — class/subclass casting snapshots

The [installed SpellcastingField oracle](evidence/2026-12-01-class-casting.json)
qualifies preparation maximum, casting levels, combined attack and save DC.
Shared snapshots now feed scoped item formulas, unique class/subclass aliases,
configured roll filters and one-time enchantment substitutions. The class
preparation summary reads that snapshot. Final Actor changes do not rebuild it.
A previous-commit reproduction left a class preparation-plus-save formula
unresolved; the corrected same input returns24.

Four native method cases cover equal/unequal spell bonuses, blank ability and
subclass level inheritance. Focused regressions cover actual utility execution,
final effect input, concealment/ambiguity, per-item isolation, self-reference and
unchanged source. Cross-item preparation-order dependencies and full Cast activity
lifecycle remain incomplete. No UI layout, SDK or source-write changes.

## December1 — selected species and effect order

Movement and senses now use the exact selected-species link already used by
creature type. Shared inheritance runs before initial Actor effects, matching
`Actor5e.applyActiveEffects` → `CharacterData.prepareEmbeddedData`. This fixes
both ambiguous item-list inference and effects starting from empty actor fields:
the previous committed projection produced5ft/30ft from species35ft/120ft plus
initial5ft/30ft changes; corrected results are40ft/150ft. Explicit zero ranges,
false hover and replacement special text are not overwritten by later inheritance.

The [installed-method oracle](evidence/2026-12-01-species-attributes.json) covers
selected/no species and explicit overrides. Focused tests cover exact links with
multiple same-name items, concealment/dangling/duplicate IDs, independent actor
values, effect order and unchanged source. Existing synthetic fixtures now record
the native species ID when inheritance is intended; frozen native captures were
not rewritten. No UI layout, source write or Core contract change.

## December1 — deterministic function compilation

An explicit Math function registry now extends the shared deterministic evaluator.
Static calls inside mixed dice expressions reduce before host submission;
`1d6 + pow(2,3)` becomes `1d6 + (8)`, and static dice-count expressions use the same
path. Random arguments are never sampled during preparation. Unknown/custom
callbacks, scripts, bad domains and out-of-bound values remain unavailable.
The [native FunctionTerm oracle](evidence/2026-12-01-deterministic-functions.json)
records28 installed-method results; mixed dice bounds and reference binding have
focused regressions. This improves C8/G4 without claiming arbitrary expression
or native runtime parity.

Concentration cleanup was rechecked separately: native `getDependents()` combines
serialized references with `DependentsRegistry`, which can contain world documents
outside the character snapshot. An empty local list cannot prove safe complete
cleanup. That boundary remains open; no partial destructive cleanup was added.

## December1 — item numeric field family

The former generic numeric projection could retain fractional armor values and
exceed native training limits. A type-aware registry now covers physical item
quantity/weight/price, armor/Dexterity/strength, equipment/weapon/tool training,
container capacities, weapon ranges and spell preparation. Shared native cleaning
preserves integer rounding, fractional tool increments, limits and nullable
operations. Spell range keeps its distinct FormulaField behavior.

The [native field oracle](evidence/2026-11-30-item-numeric.json) runs installed
NumberField operations and cleaning. The previous committed projection reproduced
15.7 armor and an unmapped quantity change; the same inputs now yield16 and3.
Focused tests cover the shared AC consumer and source preservation. Full74 module
suites plus9 tooling suites pass;502-file typing passes. No UI layout, SDK contract
or compatibility change. G7 remains partial for unregistered fields and full
rider lifecycle; these tests do not establish live native acceptance.

## November30 — external enchantment profiles

Caller-authorized Item sources now supply exact external enchantment templates.
The native [method oracle](evidence/2026-11-30-external-enchantment.json) verifies
UUID selection and application origin/profile identity. Relative riders continue
to use the granting activity's item. Shared previews and server rebuilding retain
existing permanent-effect restrictions; source/character/world changes prevent
writes and allow preview refresh. Removal and interrupted-operation protection
reuse the existing journal. Declared-pack permissions, hidden data, duplicate IDs,
source changes and unchanged templates have focused regressions.

Isolated phone/desktop dialog checks cover initial loading, preview-token submission
and stale-preview recovery; they do not establish native operator acceptance.
H2 remains partial: timed/concentration profiles, complete rider lifecycle and
unsupported dependencies remain open. No Core contract or compatibility change.

## November30 — prepared experience

The shared XP family now covers native default thresholds, clamped percentage and
mode-dependent epic-boon counts before initial effects. Current XP has its native
nonnegative integer schema. Registered initial/final changes and formula/predicate
references preserve earlier caches; the existing XP cell shows final values while
its edit descriptor retains source XP. Untrusted persisted caches are discarded.
The existing leveling-mode declaration now invalidates preparation. No version,
contract or compatibility floor changes were made.

The [native XP oracle](evidence/2026-11-30-experience.json) executes installed
CharacterData preparation and getLevelExp with native CONFIG constants, covering
levels0–20 in all three modes plus an earned boon. Shared tests compare the table,
phase separation, source integrity, final predicates and unavailable inputs.
Full73 module suites,9 tooling suites/62 checks and499-file typing pass; additional
focused final-predicate regression passes. This is offline evidence, not native
operator acceptance. The unbounded level20 maximum, custom CONFIG tables and
actual advancement/boon awards remain explicit limits. Existing rubric scores
stay unchanged because this completes paths within already-partial families.

## November30 — response outcomes

The selected-character response command reports success/failure for non-blind
rolls against its prepared DC. Shared comparison follows native BasicRoll getters:
total at least DC succeeds, with no automatic natural1 failure or natural20
success for ordinary checks/saves. An unconfigured Check DC has no outcome.
Blind command receipts omit outcomes as well as totals. No damage/effect is applied.
The extended [native oracle](evidence/2026-11-30-activity-response.json) executes
the actual getters; focused command/rule tests and497-file typing pass. The full
72-suite checkpoint immediately precedes this bounded extension. E6 remains
partial for other-player requests and target application; scores are unchanged.

## November30 — owned-character activity responses

Check/Save activities now offer a selected owned character through the existing
shared dialog. Origin DC and activity bonuses stay independent from responder
abilities, training, conditional rules, modes and limits. A spellcasting response
uses the responder's casting ability; tool bonuses bind in responder roll data.
Both actors must remain caller-owned. Preview tokens bind exact source fingerprints
and world/runtime identity. The server rebuilds the plan and revalidates before a
journaled SDK roll; interrupted acknowledgements cannot silently reroll. Core
retains visibility and speaker handling; command receipts expose no roll total.
No document resources/effects are changed.

The [native response oracle](evidence/2026-11-30-activity-response.json) executes
installed CheckActivity/SaveActivity handlers and Foundry formula substitution
with explicit target spies. Focused tests cover distinct actor bonuses/training,
concealment, stale source/epoch, both-owner checks, visibility and lost receipts.
Isolated390/1440px browser checks select another character, verify its formula and
submit one request; screenshots inspected. Full72 module suites,9 tooling suites/
62 checks and497-file typing pass. Follow-up route/epoch regressions and final typing also pass. Definite pre-roll
rejections clear pending UI state; an explicit Refresh preview permits retry,
verified in the isolated browser. Uncertain acknowledgements remain protected.
This is not live/native operator acceptance. E6 remains partial: requests to other
players, scene selection and automatic outcome/effect application remain open.
The capability denominator and score are unchanged.

## November30 — linked species creature type

Character creature type now comes from the exact native species link before actor
effects. Registered value/subtype/custom strings feed initial/final conditions,
fresh roll rules and shared identity inspection. A persisted actor type or a
same-name species cannot replace that link. No link uses the native Humanoid
default; nonempty dangling/duplicate/concealed links remain unknown because caller
visibility does not prove absence. Sources stay unchanged.
The predicate regression failed before implementation. The [native link oracle](evidence/2026-11-30-creature-type.json)
executes installed LocalDocumentField and CharacterData methods offline with
explicit collaborators. Initial/final phases remain distinct; arbitrary getters,
external target types and original-actor transformation merging are not qualified.
All71 module/9 tooling suites and492-file typing pass; an additional focused
regression verifies cached skill totals versus fresh type-dependent bonuses.
B8/G2/G8 remain partial; this is not complete species-feature acceptance.

## November30 — currency effect family

The five standard denominations now support shared initial/final numeric effects,
phase-entry formula references and final sheet balances. Native preparation floors
initial fractional amounts; final changes do not repeat rounding or recalculate
cached carrying weight. Edits retain original stored balances. Malformed parents
cannot become invented zero balances, and source documents stay unchanged.
The integration regression failed before implementation; final-input and physical
suites and the full71 module/9 tooling suites plus491-file typing pass. The [native currency oracle](evidence/2026-11-30-currency.json)
executes installed schema/preparation/weight methods offline. Custom denominations
and fractional-digit configuration are not qualified. G1/G3/G4 remain partial.

## November30 — item proficiency consumers

Configured roll filters now read the registered completed item proficiency
scalars through both item aliases. Enchantment origin/target substitutions use
the same snapshots, preserving literal dice and current actor references as
separate values. Scaling limits receive the same scoped formula context.
Unregistered internals and pre-preparation item objects remain unavailable.
The predicate regression failed before implementation. Roll-rule, enchantment
application and scaling suites plus490-file typing pass; the preceding full
checkpoint passed71 module/9 tooling suites. The [native substitution oracle](evidence/2026-11-30-item-proficiency-consumers.json)
executes installed ActiveEffect and Roll methods offline. G4/G8 remain partial;
no target lifecycle or native operator acceptance is implied.

## November30 — shared item proficiency

Weapons, armor/equipment, tools, consumables, spells and features now share one
prepared proficiency snapshot. Numeric and dice-expression references feed item
resources, activity formulas, spending and recovery; attack training uses the
same captured object. Explicit training and category/base-item fallback follow
the native item-family getters. Final actor training/proficiency changes cannot
rebuild this cache. Sources and aliases from other items remain isolated.
The focused formula regression failed before implementation; family/boundary
checks and all71 module/9 tooling suites plus490-file typing pass. The [native
item proficiency oracle](evidence/2026-11-30-item-proficiency.json) executes installed
getters and preparation offline. Item aliases remain dice in dice mode even when
actor roll data is requested deterministically. Unknown capacities remain pending.
Configured predicate and enchantment-substitution access is qualified by the
later consumer checkpoint above. G4/G8 remain partial; no live acceptance is claimed.

## November30 — prepared initiative and concentration values

Shared final references now include initiative modifiers and concentration-save
caches. Initiative modifier changes affect fresh rolls without rebuilding the
cached score; concentration-save cache changes do not replace current save inputs
when rolling. Earlier field ordering and random-bonus simplification are retained.
The focused regression failed before implementation. The [native method oracle](evidence/2026-11-30-session-values.json)
executes installed preparation/configuration methods offline with explicit Roll
collaborators. All71 module and9 tooling suites and489-file typing pass. This
extends G4 without claiming complete field coverage or live acceptance.

## November30 — prepared proficiency reference family

Prepared ability-check/save, skill, tool and initiative proficiency objects now
publish flat bonuses, multipliers, root aliases and flat/dice terms through one
shared snapshot registry. Later actor proficiency changes can affect fresh
skill/tool rolls without changing these captured objects. Half proficiency keeps
its native rounding; dice-mode aliases remain expressions, not invented flat
numbers. Persisted object-shaped caches do not supply these values.
The focused regression failed before implementation and includes a final formula
consuming the prepared values. The [native Proficiency oracle](evidence/2026-11-30-proficiency-values.json)
executes the installed class offline. Earlier/self-dependent reads and arbitrary object mutation remain unqualified;
item-specific objects are covered by the later checkpoint above. G4 remains
partial; no coverage-score or native-acceptance increase is inferred.

## November30 — shared roll-ability effect selectors

Initial/final StringField selectors now cover skill, tool, initiative and
concentration abilities. Initial selections feed preparation; final selections
feed the existing roll dialogs while leaving cached skill/passive totals intact.
Initiative retains its earlier modifier/proficiency and uses the current ability
for conditional bonuses, roll scopes and tie-breaking. Unresolved explicit
selectors cannot silently fall back to a different default roll. The UI layout
and six existing alternate-ability choices are unchanged.
The focused regression failed before implementation; the [native method oracle](evidence/2026-11-30-roll-abilities.json)
executes installed initiative, skill/tool and concentration configuration methods
offline. Custom abilities and unknown references remain unavailable. This extends
G2/G4 without claiming complete field coverage or live acceptance.

## November30 — shared enchantment text operations

Registered item names, descriptions, unit labels and activity text now share
native add/subtract/override and unchanged comparison/multiply operations.
Interpolation reads qualified scalars from the phase-entry owning item/actor;
a preceding rename does not change that input. Rich-text link tokens remain
literal, while unresolved explicit placeholders and bounded recursion stay
unavailable. This replaces separate field-specific concatenation.
The focused regression failed before implementation. The [native StringField oracle](evidence/2026-11-30-item-strings.json)
executes installed field operations and Roll replacement code offline. Dynamic
choice validation and arbitrary runtime inputs are not claimed; G7 remains partial.

## November30 — aggregate hit-die formula references

Completed class pools now supply numeric total, maximum, percentage, die-size and
per-size remaining references, including the native root remaining-dice alias.
They share existing class calculations and ignore persisted aggregate caches.
The snapshot is published only after class-capacity inputs are fixed: late actor
bonuses cannot enlarge the pools, and earlier/cyclic class formulas stay unknown.
Missing or duplicate class identity also stays unavailable. Empty pools match
native zero values. Existing sheet, rest and spend controls are unchanged.
The focused regression failed before implementation; the [native getter oracle](evidence/2026-11-30-hit-dice-values.json)
executes the installed HitDice class offline. This extends G4 reference coverage;
string denominations, earlier getter accesses and arbitrary aggregate writes are
not claimed. No score increase or live acceptance is inferred.

## November30 — communication ranges and units

Language communication pairs now share nullable, nonnegative range calculations
and literal unit operations across initial/final effects, formula snapshots and
sheet inspection. Fractional distances and declared world unit defaults are
preserved; malformed data stays unavailable. An initial formula sees the range
at phase entry, while fresh formulas see the final value. Source data is untouched.
The focused regression failed before mapping and now passes with null, malformed
parent and unit-operation boundaries. The [native field oracle](evidence/2026-11-30-communication.json)
executes installed schema definitions and Foundry field operations offline.
This closes another registered family within G1–G4, without changing the coverage
score or claiming live native acceptance.

## November30 — source-linked enchantment item grants

The module now creates bounded ordinary item/feature grants from exact
caller-readable sources, preserving mechanics and source documents. Creation is
staged under a disabled parent; native dependency/origin flags enable shared
suppression and removal. Source/context revisions and receipt identity/content
are checked before activation. Uncertain writes never replay. Parent forward
links remain only for Cast caches, avoiding duplicate native dependency entries.

Containers, advancement choices, existing dependencies/application origins,
nested creation activities and unqualified effect lifecycles remain excluded.
This supersedes the blanket item-grant creation gap for the supported path.
The regression failed with the original guard and now covers source permission,
source preservation, suppression, removal, rejected source types and uncertain
receipts. The [native copy oracle](evidence/2026-11-30-item-grants.json) independently
confirms new identities, retained mechanics, cleared containers and native parent
flags. Full live transport/operator acceptance remains outstanding.

## November30 — existing granted-item dependencies

Exact permanent parent enchantments on another owned item now qualify transferred
effects, actions and rest through one resolver. Disabled parents suppress those
paths, while item-local enchantments still prepare. The integrated regression
failed before implementation and now passes active/disabled state, source
preservation and missing/external/timed parent boundaries. Nested parents remain
unavailable; arbitrary item-bundle creation is still a separate gap.

The [native method oracle](evidence/2026-11-30-item-dependencies.json) independently
executes item visibility, base-effect suppression and rest recovery. This is
source/method qualification, not native transport or operator acceptance.

## November30 — native attunement preparation

The shared model now derives attunement from magical equippable documents before
actor effects, ignoring persisted count caches and stack quantities. Native flag
normalization, formula snapshots, late count/limit adjustments and control gating
share that state. The regression failed before implementation; focused physical,
armor and final-input checks pass. Hidden/unresolved sources retain unknown totals.
The [offline native method oracle](evidence/2026-11-30-attunement.json) confirms
mixin membership, the count and flag clearing. Source preservation is verified;
this does not claim live native acceptance or change the capability denominator.

## November30 — linked-spell enchantment riders

Permanent Cast riders now preflight exact caller-readable spell sources, create
fresh caches before attaching activities, and enable the parent only after all
receipts match. Native parent cleanup links cover an interrupted attachment.
Sources with transferring effects, nested Cast copies or stored dependencies
remain excluded. The prior blanket linked-spell-rider exclusion is superseded
for this bounded path; other rider and native acceptance gaps remain.

The integrated regression failed before implementation, then passed creation,
reuse prevention, active/disabled grant behavior, exact removal, partial cleanup,
source permissions/freshness and lost-acknowledgement handling. The separate
[native method oracle](evidence/2026-11-30-cast-riders.json) executes installed6.1.2
cache lookup/update/dependent methods offline: an exact precreated cache prevents
a second native copy. This is not live transport ordering or operator acceptance.
The accepted UI and Core/SDK contracts are unchanged.

## November30 — permanent status-bearing enchantment grants

Qualified static binary statuses can now be preserved in copied base-effect
riders. The existing staged journal, source checks and exact dependency removal
remain unchanged. The integrated grant test failed before this change; it now
verifies an active Poisoned grant, an inactive Blinded activity template, parent
disabling, source preservation, full removal and exclusion of lifecycle-bearing
or custom statuses. The [offline native-method qualification](evidence/2026-11-30-enchantment-riders.json)
executes native collectRiders and confirms the allowed status set creates no
additional documents, whereas Unconscious requires Prone. This supersedes the
older blanket status-rider exclusion below. It is not live native acceptance;
concentration, exhaustion, custom/timed/nested grants and linked Cast copies remain
outside this bounded workflow. Capability denominator and scores are unchanged.

## November30 — native deprivation recovery gates

The rest gate incorrectly used native condition-property names as status IDs.
It now checks the actual `dehydration` and `malnutrition` statuses. Correcting the
older synthetic fixture to the native ID reproduced unwanted exhaustion recovery;
both blockers now prevent it, while a disabled provider does not. The native
reference is conditionEffects plus Actor._getRestResult. No additional status
creation or lifecycle automation is implied.

## November30 — shared prepared physical fields

Carried weight, capacity, thresholds, capacity multiplier and percentages now
enter the shared prepared-reference snapshot. Their registered final numeric
effects feed both sheet rows and fresh formulas without recalculating dependent
prepared values. Encumbrance bonus/multiplier formulas also reuse deterministic
scale binding. A composed physical regression failed before the change and now
checks prepared totals, independent final changes, unchanged percentages, source
integrity and an unresolved container that leaves capacity available. Native6.1.2
AttributesFields.prepareEncumbrance is the reference. Automatic encumbrance
condition creation remains a separate lifecycle task. A follow-up concentration
boundary also preserves native null-limit behavior instead of treating it as the
schema's omitted default.

## November30 — qualified concentration roll counts

Static Actor-owned concentration sources now supply `statuses.concentrating` to
fresh formulas and roll predicates. The native getter counts active Actor effects,
not transferred item statuses or dependent targets, and returns an empty count
when the concentration capacity is zero. Known absence stays undefined. Timed,
hidden and conditional providers, or effects changing the lazily cached limit,
remain unavailable. The composed regression failed before the change and verifies
these boundaries and source integrity. Native6.1.2 Actor.concentration and
Actor.getRollData are the reference. No concentration creation/removal or external
dependency cleanup is claimed.

## November30 — shared class hit-die capacities

Class additional-hit-dice formulas no longer have separate implementations in
summary, session, healing, consumption and recovery code. The shared class-context
resolver uses completed actor inputs before final effects, including class-local
level references and deterministic scales. Fresh healing still uses current
Constitution; spending and legacy half-pool recovery use the same cached maximum.
The composed regression failed before this correction and now checks all of those
consumers plus unavailable inputs and unchanged source. Native6.1.2
ClassData.prepareFinalData and HitDice.createHitDiceUpdates supply the reference.

## November30 — completed resource capacity inputs

Item and activity maxima now share the completed actor snapshot before final
actor effects. Formula-based HP, AC and ability references resolve consistently
for item rows, activity rows, edit limits, spending, scaling, recovery, predicates
and enchantment substitution. Fresh action formulas still see later actor changes;
those changes do not rebuild prepared capacities. A composed regression failed
before the correction and now checks both pools, spending, recovery and source
integrity. Native6.1.2 Actor.applyActiveEffects(final) and
ActivitiesTemplate.prepareFinalActivityData establish this preparation boundary.

## November30 — canonical exhaustion references

The native actor exhaustion field now comes from the same exact Condition identity
used for rest recovery, independently of active penalties. Disabled conditions
retain their native numeric reference; absent conditions yield zero despite stale
actor proxy data. Initial proxy effects are replaced during derived preparation,
while final proxy effects change fresh references without activating statuses.
The focused condition regression failed before this change. Rest recovery and
formula preparation share the identity/level resolver; ambiguous or concealed
conditions remain unavailable.

## November30 — prepared ability and spell combat values

One shared calculation now supplies native ability attack bonus/value and DC,
actor spell attack/DC references and casting previews. Applicable initial attack
registrations contribute to static previews; random bonuses stay in actual rolls.
Final registrations and final numeric changes do not rebuild cached actor/class
summaries. Registered late ability attack and actor spell fields remain visible to
fresh references. The focused casting regression failed before the change and now
covers conditional initial bonuses, separate type bonuses, cached/final order,
unknown references and source integrity. Native6.1.2 references:
CommonTemplate.prepareAbilities, AttributesFields.prepareSpellcastingAbility and
SpellcastingField.prepareData. This does not complete advanced target workflows.

## November30 — shared health preparation and counters

Initial effects now compose current HP, temporary HP and death counters using
native NumberField bounds. Final death counters feed the same shared health state
used by eligibility and execution. The completed numeric preparation snapshot now
runs for every character, including those without final effects; it supplies both
fresh references and health workflows. This replaces the temporary separate
reference-only snapshot from the preceding checkpoint. Native nullable current HP
prepares as zero and over-maximum HP clamps before damage/death-save processing.
A composed regression failed on the missing initial mappings before this change;
focused health, death-save, recovery and final-input suites pass. Native automatic
condition creation and concentration cleanup remain separate open work.

## November30 — shared prepared formula references

Fresh rolls now receive the completed registered actor reference snapshot even
when no final-phase effect exists. HP, AC, movement, skills, saves, initiative,
senses and spell pools share the existing preparation functions rather than
individual UI fallbacks. Late effects replace fresh references without rebuilding
cached totals; unresolved references remain unavailable. A composed activity
regression failed without any final effect and now produces the same result with
an unrelated final effect, while a final HP-maximum change alters only that
reference. Source documents remain unchanged. This extends G4 within its registered
scope; arbitrary runtime fields and scripts remain outside the mapping.

## November30 — authoritative exhaustion recovery

Rest recovery now updates the canonical native exhaustion Condition effect through
public SDK effect operations. It removes the final level only after checking its
stored dependency graph. Stale actor proxy values are not written or treated as
condition authority; dehydration, malnourishment and unresolved effects retain
explicit exclusions. HP recovery still uses the pre-rest maximum. Reviews show
condition-level changes, and the shared journal checks ownership, source freshness,
exact receipts and no replay after uncertain writes. The focused regression failed
before this change. Native6.1.2 references: Actor.prepareExhaustionLevel,
_getRestResult, _onUpdateExhaustion and ConditionData._applyDelta. No native/browser
acceptance or general automatic condition lifecycle is claimed.

## November30 — leveled condition preparation

Native6.1.2 ConditionData.prepareDerivedData grants level-based statuses before
actor rules run. Level-six exhaustion now supplies Dead even with automated
penalties disabled, allowing ordinary initial predicates to see it. Stored levels
above six clamp to the native maximum. The regression failed before the fix and
now covers status ordering, separate penalty settings and unchanged source.
Condition/predicate suites pass. This does not create status documents or complete
automatic lifecycle handling; A8 remains partial.

## November30 — selected-level enchantment application

Permanent spell enchantments now have casting-level selection in the existing
dialog. Shared preparation validates ordinary slot capacities and bounded linked
levels, then previews profile gates and origin substitutions. The server rebuilds
the same choice and writes only the reviewed enchantment. Source flags, spell
slots and granting templates remain unchanged; invalid levels and nonowners fail.
Native6.1.2 usage scaling, relevantLevel and item/linked Scaling precedence provide
the oracle. This is not automatic casting or resource spending.

Ordinary and linked application/journal regressions pass. The actual dialog was
exercised at390/1440px with intercepted network: selection, updated preview and
submitted casting level pass; the phone render was inspected. The full71-module-suite /
9-tooling-file (62checks) run and482-file typing pass.
No native/operator acceptance or capability-score promotion. Timed/concentration
application and advanced rider creation remain open.

## November30 — cached spell dependency cleanup

Removing an attached Cast activity previously left its cached spell behind. The
shared local dependency closure now includes the exact copy before deleting its
granting activity. Native6.1.2 ActivitiesTemplate.onUpdateActivities/onDeleteActivities
and CastActivity.cachedSpell are the source oracle. Duplicate, stale-source and
concealed caches block removal; unrelated granting templates remain unchanged.

The failing closure regression now passes through the journaled SDK command,
including ordering and no replay. Enchantment/recovery suites and481-file typing
pass; a9fc1e3 remains the full-suite baseline. No live changes or native acceptance.
F6 remains partial for external and runtime-only dependencies.

## November30 — shared spell-pool effects

The slot-effect regression returned4 instead of8 for an initial override6 plus
final maximum2. Initial current/override and final current/maximum/override fields
now compose through the shared registries. Final override9 does not rederive that
maximum; Pact source8 clamps to2 before final current+1. Spending uses prepared3
and retains source8 as its write precondition, while rest restores the final limit.
Formula references use the same pools. Unresolved maxima remain unavailable.

Native6.1.2 CreatureTemplate schema, MultiLevel/SingleLevelSpellcasting.prepareSlots
and ConsumptionTargetData.consumeSpellSlots supply the source oracle. Casting,
consumption, recovery and final-field regressions pass. The full71-module-suite /
9-tooling-file (62checks) run and481-file typing pass.
No live changes or native/operator acceptance; category scores remain unchanged.

## November30 — current-character status roll context

A poisoned-status conditional bonus previously made an otherwise known check
unavailable. Shared configured-roll predicates now resolve active/absent statuses,
and roll formulas can read an active exhaustion level even when penalties are
disabled. The regression covers both branches, unknown timed providers and
source integrity; condition, roll-rule and damage-rule suites pass. Initial-effect
status dependencies and concentration runtime counts remain separate gaps.
No native/operator acceptance or capability-score promotion.

## November30 — prepared activity resource references

Fresh attack/damage/utility formulas now read prepared item and activity use
counters. The failing case combines an item capacity12, an ability-based activity
capacity14 and later actor modifiers: its current attack is+22 while the activity
still has11 uses remaining. The same capacity feeds spending, rest and enchantment
substitution. This also removes duplicate enchantment-specific counter preparation.
Unknown capacities remain unavailable; source data is unchanged by evaluation.

The full71-module-suite /9-tooling-file (62checks) run and481-file typing pass.
The composed regression covers rolling, spending and long-rest limit selection,
including cached/current separation and source integrity. No live actor changes
or native/operator acceptance. General formula and use-workflow categories remain
partial; these checks do not increase the capability score.

## November30 — shared default activity scaling

An ordinary scaled spell preview produced1d6+1 where the native level/Scaling
context requires3d6+3. Attack bonuses, damage/critical formulas, utility formulas
and non-spell amount defaults now use the shared item context already used by
permanent enchantments. Cantrip level and Scaling retain separate precedence;
invalid flags and unavailable amount choices do not silently revert to base.

The regression failed before the fix. Scaling, activity, linked-spell and forward
suites pass;480-file typing passes. The preceding response checkpoint remains the
full-suite baseline. No native/operator acceptance or coverage-score increase.

## November30 — current-character activity responses

Check/Save activities now expose current-character ability, skill, tool and saving
throw rolls through the existing sheet controls and caller-bound adapter. Native
associated defaults, explicit ability overrides, origin bonuses, Reliable Talent,
visibility and exact roll identities are covered. Deterministic string-scale DCs
use the same binder. Responses never spend resources or apply outcomes/effects.

The full71-module-suite /9-tooling-file (62checks) run and480-file typing pass.
An isolated browser check exercises the real sheet and roll dialog at390/1440px,
including both check and save dispatch; all network requests were intercepted.
The phone dialog was visually inspected. This is not native/operator acceptance.
E6 remains partial: requests for other targets and outcome application are open.

## November30 — linked permanent enchantment context

The blanket cached-spell application block is replaced with exact linked-source
validation. Native relevantLevel now supplies configured casting level to activity
visibility and enchantment profiles; origin/target formulas and prepared counters
use the same qualified context. Explicit scaling flags and cantrip Scaling retain
their separate native precedence. The new level3 cached-spell case failed before
the fix and now passes through the journaled SDK command, including duplicate
request protection. Source replacement and unattuned granting items still block.

The full71-module-suite /9-tooling-file (62checks) run and478-file typing pass.
No live mutation or native/operator acceptance occurred. Timed/concentration
applications, external grants and optional application-level selection remain open.

## November30 — casting summary bonuses

Native simplifyBonus excludes random terms from static totals, but the casting
summary treated every dice bonus as unavailable. The shared bonus evaluator now
preserves that distinction and resolves mapped scale expressions. A failing
Bless-style regression passes after the fix, including retention of the die on
the actual spell attack. Casting, spell-ownership, linked-spell checks and478-file
typing pass. The annotation checkpoint remains the full-suite baseline.

## November30 — native formula annotations

Native Control Weather/Wish duration labels and sword critical-damage labels now
survive as metadata while executable formulas use the existing SDK grammar.
Shared binding covers ordinary damage, critical extras and scaling formulas.
Malformed/nested labels cannot merge operands or enable executable script syntax.
Focused inspector/dice regressions,478-file typing and the full71-module-suite /
9-tooling-file (62checks) checkpoint pass. This is offline regression evidence;
no native/operator acceptance or capability-score promotion is claimed.

## November30 — prepared predicates across execution views

An integration regression found that attack execution rebuilt item-use predicate
limits from late actor proficiency. Execution contexts now retain earlier formula
inputs for those cached counters. The attack's already-prepared proficiency is
also unchanged; a qualifying conditional bonus is no longer silently omitted.
Roll-rule, final-input and ordered-damage checks plus478-file typing pass. This
fix preserves native preparation order without expanding the SDK contract.

## November30 — enchantment activity formula context

Native EnchantActivity.applyEnchantment passes the activity to forApplication;
its modifier, owning-item counters and activity uses were previously omitted.
Shared casting/resource/scaling mappings now supply those fields and preserve
origin/target isolation. Non-spell enchant activities have modifier0; spell
activities use their resolved casting ability. Item targets have no activity
modifier. Capacities remain prepared while direct actor references use final values.

The focused regression failed before implementation, then passed for item/activity
uses, final proficiency, cantrip scaling and target isolation.478-file typing also
passes. This adds formula context, not linked casting or consumption execution;
unknown references still produce an explicit unavailable result. The preceding
full71-suite/9-tooling checkpoint remains the full baseline.

## November30 — staged enchantment rider creation

Same-item permanent rider activities and base effects now use the existing
application workflow. It previews grants, creates the root disabled, remaps copied
effect/forward identities, verifies every write and enables the complete bundle
last. Source templates remain unchanged. Existing removal clears the bundle.
Lost acknowledgements and concurrent edits stop before activation, with no replay.

[Offline native hook evidence](evidence/2026-11-30-enchantment-riders.json) verifies
D&D6.1.2's creation-only collection and local copy shape. The public SDK sends
caller-authorized writes directly; the D&D browser pre-create hook that forces
activation is not invoked on that path. This is source/hook qualification, not
native transport or operator acceptance. Focused command tests cover copies,
remapping, removal and interruption. External item grants, timed/nested/status
riders and linked-spell copies remain open; G7/H2 are still partial.

## November30 — selected-item and scaling predicates

Shared configured predicates now expose qualified item scalar/Set fields and
prepared uses through native item/roll.item aliases. Scaling value/increase is
variant-specific; an object comparison against Scaling itself is not invented.
D20 and damage/healing reuse this context, preserving first-matching-part bonus
allocation. Selected ammunition adds its physical properties to damage conditions.

Native6.1.2 Item5e.getRollData, BaseAttackData.getRollData/getDamageConfig and
DamageActivityMixin.getDamageConfig are the oracle. Selected-item and silvered
ammo regressions failed before implementation. Roll/item-rule, damage, weapon
and ammo checks plus476-file typing pass. G8 remains partial: arbitrary item
internals, target/cross-actor conditions and unregistered derived fields are not
inferred. No new target actions, UI layout changes or SDK contracts.

## November30 — shared resource formula binding

UsesField.prepareData resolves deterministic formulas against item/activity roll
data. The module now shares that binding across counters, source-edit limits,
spending, scaling limits and rest recovery. Mapped string scales and owning-item
use references no longer produce contradictory results. Item capacities remain
prepared before final actor effects; the amount-limit formula's own actor/scale
references remain live. Random or missing capacity inputs are still unavailable.

A display regression failed before the change. Focused consumption, recovery,
controls, linked-spell and forwarding checks pass, along with475-file typing.
Full checkpoint evidence is recorded in the machine ledger. Existing permission,
replay and source-preservation checks remain intact. No SDK or UI contract changes.

## November30 — consumable attacks

The native Torch exposed a blanket ammunition-base gate and an incorrect default
proficiency. Shared attack/damage rules now use ConsumableData's Tavern Brawler
proficiency and ammo-only base offer. Explicit parts on other consumables remain
rollable; direct ammo bases omit weapon-only ability damage. Native6.1.2
ConsumableData getters and BaseAttackData._processDamagePart are the oracle.
The attack regression failed first; weapon/ammunition suites and475-file typing
pass. No UI, resource-spending or source changes; native acceptance remains open.

## November30 — fixed healing and action formula context

Blank nullable DamageData denominations now preserve fixed healing, including
Aid's scaling. Shared action context binds default/cantrip scaling and the
prepared actor spell modifier; bounded deterministic powers support range
formulas without expanding the SDK's random expression grammar. Final modifier
changes retain native preparation order. No source fields are written.

Native6.1.2 prepareSpellcastingAbility and Foundry14 NumberField nullable casting
provide the oracle. Aid and range regressions failed first. Full71module suites,
9tooling files/62checks and475-file typing pass; this also verifies the previous
sense-spacing correction. The976-item offline probe still reports0exceptions
and0projection issues; fixed-healing and missing default scaling/spell-modifier
findings are gone. Synthetic content probes do not establish native acceptance.

## November30 — size, senses and activity descriptions

Shared string mappings cover standard ActorSizeField ordinal operations and
movement/sense descriptions. Species sense text precedes effects exactly once;
final size display does not recalculate prepared carrying capacity. Item text
mapping now preserves activity descriptions/chat notes and unidentified fields;
only ordinary activity descriptions enter the existing sanitized detail view.
Conditional attack instructions remain prose.

The initial size/capacity regression failed before implementation. Focused
physical, scalar, final-trait, item-field, sense and weapon suites pass;475-file
typing passes. The full run found a sense-list spacing regression, fixed and
rechecked against the existing expectation; the next full checkpoint follows.
Native6.1.2 ActorSizeField, prepareRace and installed enchantment keys were read.
The [equipment/spell probe](evidence/2026-11-30-native-equipment-spells.json)
processed976 isolated items without evaluation exceptions, not976 accepted items.
It identified blank nullable damage dice as the next concrete defect; absent
container context and activity templates are separate expected exclusions.

## November30 — calculated dice operands

The shared binder now resolves deterministic parenthetical count/face formulas,
including the level-count pattern in native True Strike content, into literal
SDK dice. Zero plain dice become zero; random/fractional/negative/oversized counts
and zero-count modifier semantics stay explicit gaps. Damage descriptors,
criticals and recovery reuse the binder; no randomness occurs during preparation.
True Strike rider creation and inline damage-type flavors remain separate gaps.

A count regression failed first. Dice/scaling/recovery suites and474-file typing
pass, including an actual damage/critical descriptor and immutable source.
Native6.1.2 DamageRoll.#applyCriticalTerm flattens deterministic count rolls;
Foundry14 DiceTerm evaluates count/face rolls before rolling. C8 remains partial.

## November30 — ability limits and movement effects

Native equipment/spell content exposed rejected ability maximum, hover and
ignored-difficult-terrain targets. The shared scalar/Boolean/Set maps now cover
these fields in both phases. Species hover runs before initial effects; a later
false is retained. Ability maxima use native nullable arithmetic and default20
without clamping current scores. Final arithmetic uses the prepared maximum.
Movement inspection reports terrain exemptions; no scene navigation is added.

Full71module/9tooling suites and474-file typing pass. The failing source-shaped
regression now passes, including species ordering,
final changes and source preservation. Oracle: D&D6.1.2 CommonTemplate schema/
prepareAbilities, MovementField and Actor5e.applyActiveEffects. These are code and
fixture checks, not operator/native acceptance; broad capability scores stay.

## November30 — stored enchantment bundle removal

Permanent enchantment removal now reuses the rest-expiry dependency resolver and
journaled document-change driver. It follows exact stored forward and reverse
links to same-character effects, activities and items, removes children before
the parent, and preserves unrelated content. The modal reports additional removals.
Creation of rider bundles remains separate; this checkpoint does not relax its gate.

The old dependent-removal rejection was reproduced before implementation. Focused
application/recovery suites and474-file typing pass. Mixed effect/activity/item
cleanup, lost child deletion receipt, replay, external/hidden dependencies and
nonempty dependent containers are covered with isolated SDK fixtures. Native6.1.2
EnchantmentData.collectRiders, ActiveEffect5e.getDependents/_onDeleteOperation and
stored dependentOn identity forms were inspected read-only. Runtime/external
registries and concentration cleanup remain outside the qualified snapshot.
H2/G7 remain partial; no native/operator acceptance or score promotion.

## November30 — enchanted damage-field families

A shared schema mapper now handles DamageData leaves on weapon/consumable bases,
healing and indexed existing activity parts: dice, bonus/custom/scaling formulas,
types, modifiers and custom enablement. Array identity is retained; missing indices
are rejected rather than created. Native numeric rounding, nonnegative bounds,
nullable defaults and ordered Set upgrade/downgrade semantics are covered.

The indexed-part regression failed before implementation and now reaches the
shared damage roll with the expected altered dice/type/bonus. Focused field,
scaling and enchantment-application suites pass; the full71module/9tooling suites
and474-file typing also pass. Oracle: native6.1.2 DamageData.defineSchema and
Foundry14 NumberField/SetField active-effect operations, inspected read-only.
No live/native enchantment acceptance is claimed. G7 remains partial for full
rider lifecycle and other unregistered schema families; the coverage score stays.

## November30 — filled-container transfers

The same owned-character transfer action now includes identified nested contents,
with a32-item transaction bound. Shared preflight qualifies every child; copies
retain hierarchy using new recipient IDs. All copies must be acknowledged before
source removal, which proceeds child-first. Existing journal ownership, revision
and replay guards remain. Uncertain/partial outcomes do not retry automatically.

The nested-container regression failed on the former empty-container restriction
before implementation. It now verifies parent remapping, quantities, unequipped
copies, child-first removal and replay. Lost-child-receipt checks preserve every
source item; hidden, invalid, advancement-bound and oversized trees produce zero
writes. Native6.1.2 Item5e.createWithContents and ContainerData._onDelete establish
containment identity and explicit content removal semantics. Fixture acceptance
is separate from a live transfer; no world data changed. D7 remains partial for
unowned-recipient requests, bilateral trading and dependency-bound copies.

## November30 — bounded roll pools

Shared formulas now admit ordinary pools with ordered keep/drop and explicit
success/failure counts. Selection uses original child totals after counting;
critical damage copies whole pools and native Roll.alter leaves their children
unchanged. Nested pools remain unavailable because Core rejects their grammar.
No private host imports, contract changes or new execution path were added.

Focused dice/scaling/recovery suites and473-file typing pass. An offline Core
comparison checks21admitted formulas/42minimized-maximized totals and7rejected
shapes, plus8pool admission cases. This verifies the supported host path without
socket access or native actor mutation. C8/E4 remain partial; totals are unchanged.

## November30 — forwarded cantrip resources and H3 reconciliation

Cantrip forwarding methods now expose bounded resource amounts in the existing
review dialog. Selected amounts affect the outer cause's costs while character
level continues to govern cantrip formula scaling. Method/amount/level identity
is retained through journal rebuilds. Linked/scaling regressions,473-file typing
and isolated390/1440 modal checks pass. The phone capture was inspected; these
are synthetic checks, not native/operator acceptance.

H3 is now implemented within the rubric's bounded capability definition: exact
same-item forwarding, chain/cycle/visibility handling, replacement resources and
Cast method routing, including leveled and cantrip choices. Unfinished destination
execution is still counted in its own rows (such as E6/H1/H5/H7); routing does not
complete those workflows. This closes one actual routing category, yielding
39implemented/18partial/2missing out of59 (81.4%). Routine54 stays85.2% because
H3 is outside that subset. No target or native-parity claim.

## November30 — chained and scaled linked casting

Forward → Forward → Cast now reuses the canonical cache and charges only the
outer forwarding method. Per-method scaling controls available cast levels,
resource review and fresh damage rolls. A Forward alternative can use base level
when the normal Cast is configured to upcast. Intermediate visibility, missing
IDs, cycles and invalid levels remain rejected; the normal Cast range is not
widened by an alternative. Variable cantrip amount causes remain manual.

Oracle: native6.1.2 ForwardActivity.use, CastActivity.use,
ActivityMixin._prepareUsageConfig and ActivityUsageDialog._prepareScalingContext.
Focused shared model/plan/journal regressions and isolated390/1440 modal checks
verify selection, request parameters and no duplicate costs/caches. The full
71module/9tooling suite passed before the final pre-upcast extension; affected
linked/forward suites and473-file typing cover that extension. No live world
was changed. Native acceptance remains outstanding. H3 stays partial because
unsupported leaf execution and cantrip amount forwarding are not complete.

## November30 — final AC formula arrays

Final add/override formula arrays now compose against the prepared list, including
selected base calculations and initial grants. The shared effect inspector shows
the resulting list; AC remains the previously calculated total. Invalid entries
stay pending without erasing a valid cached AC. Native6.1.2 ACFormulasField and
AttributesFields.prepareArmorClass establish this preparation order.

Focused defense/final-formula/final-input suites and473-file typing cover shared
phase behavior, default formulas, initial/final stacking and source preservation.
An optional result narrowing error was caught by typing and corrected before
commit. No new UI layout, SDK contract or native acceptance is claimed.

## November30 — progression metadata effects

String values, dice modifier sets and usage recovery periods now use shared
StringField/SetField operations in both phases. Final dice modifiers combine with
final count/faces before alias generation. String root/value aliases update
together; narrative strings remain display-only. Rest recovery reads the final
period without rebuilding a resource maximum. Unknown references and unbounded
roll syntax remain explicit limitations.

Oracle: native6.1.2 ScaleValueType/Dice/Usage schema and Foundry14 StringField/
SetField operations. A composed scale/rest regression verifies all three field
types, immutable source, phase separation and removal of stale formula aliases.
Full71module/9tooling suites and472-file typing pass. The accepted UI and host
contracts are unchanged.

## November30 — dice progression effects

Native6.1.2 ScaleValueTypeDice count/faces NumberFields now compose in initial and
final phases. Root, die and denomination expressions update together; fresh
activity/recovery/resource consumers use final expressions, while cached
preparation retains its initial projection. Unknown or unsafe dice cannot fall
back to the old formula. Literal modifier sets and string-value effects remain
separate work. The shared scale regression verifies a real utility roll, phase
separation, invalid values and source preservation. Full71module/9tooling suites
and471-file typing pass. No native acceptance claimed.

## November30 — creature profile inspection

Summon/transform profiles now expose eligible forms, counts, CR bounds, creature
restrictions and configured bonuses through the shared activity detail model.
Class-specific bounds do not use total multiclass level. Unknown class/target
context remains pending; no external Actor is fetched or mutated. This is a
calculation foundation, not H5/H7 execution completion or native acceptance.

Oracle: native6.1.2 BaseActivityData.relevantLevel/applicableEffects,
BaseSummonActivityData.availableProfiles and BaseTransformActivityData.availableProfiles.
The composed regression covers class-level filtering, spell/source formulas,
unknown creature data, empty CR limits and unchanged source. Full71module/9tooling
suites passed; explicit471-file typing passed. Existing detail rendering is reused.

## November30 — numeric scale-family extension

CR, distance and usage ScaleValue subclasses now share initial/final numeric
composition. CR/usage clamp to zero, usage applies integer cleaning, and distance
retains its native unconstrained numeric schema. Units and recovery periods stay
unchanged. Native6.1.2 ScaleValueTypeCR/Distance/Usage definitions are the oracle;
focused scale regressions and explicit module typing validate this small extension.
The preceding checkpoint already passed the full suite. Dice/string effect changes
remain outside this numeric mapping; resolving their base scales was already supported.

## November30 — fixed linked casting alternatives

Native6.1.2 Wild Companion offers either a slot or Wild Shape use. Direct,
fixed-level Forward → Cast alternatives now open the canonical spell cache and
appear as casting methods in resource review. The chosen cause replaces both
spell and ordinary Cast costs. Invalid IDs, unavailable activity levels and
incompatible upcast/amount selections reject; no duplicate cache is created.
Scaled, chained and pre-upcast alternatives remain explicit boundaries.

References: ForwardActivity.use, CastActivity.use, ActivityMixin._prepareUsageConfig/
_prepareUsageUpdates/getLinkedActivity. Focused tests cover default/alternate
resources, canonical cache identity, source integrity, server review and replay.
Isolated390/1440 dialog checks verified selection, hidden inapplicable level input,
restored default selection, exact request IDs and no browser errors. The phone
capture was inspected. This is synthetic SDK/browser evidence, not live Wild
Companion or summoning acceptance. All71module/9tooling suites and470-file typing
pass. H3 remains partial.

## November30 — final numeric progression effects

Final numeric ScaleValue changes now start from the resolved owned advancement
plus initial grants. Both @scale.owner.name and its .value alias reach fresh roll
formulas consistently. Progression inspection shows the final number, while prior
HP/resource calculations retain their initial-phase bindings. Invalid deltas
remove both live aliases instead of exposing an unadjusted value as correct.

References: native6.1.2 ScaleValueType.toString/ScaleValueTypeNumber and Actor5e
initial/derived/final preparation order. Focused regressions cover stacked phases,
unknown input, source preservation and cached HP. The first HP test incorrectly
used a stored maximum override; it was corrected to recorded HP advancements so
it exercises the dependency. All71module/9tooling suites and470-file typing pass.
No Core/SDK, UI layout or admission/version changes.

## November30 — legacy enchantment damage mappings

Native6.1.2 EnchantmentData._applyLegacy still recognizes imported attack bonus/
flat, save DC/scaling and damageBonus aliases. These now share current-field
composition. Damage-parts add/override accepts native objects and legacy first-row
tuples, adds independent locked parts to attack/damage/save activities and composes
heal bonus/custom formulas. Damage-type changes cover base and additional parts
in effect priority order. Stored sources remain unchanged. Invalid payloads and
unsupported part removal/arithmetic keep explicit diagnostics.

Focused item-field/application/roll checks pass, including roll output, source
integrity, disable handling and malformed data. All71module/9tooling suites and470-file typing pass. This improves G7 without claiming complete
item schema coverage, rider lifecycle or native acceptance. README/TESTING and
public contracts remain accurate; no UI or version change.

## November30 — activity resource recovery

Native6.1.2 Bardic Inspiration recovery and Magical Cunning use negative consumption
costs. These deterministic costs now restore supported pools through the same
reviewed journal as spending, including a simultaneous feature-use payment. Shared
item uses.value/max/spent and derived spell-slot bindings resolve their formulas;
stale stored slot maxima are ignored. Legacy Lay on Hands amount limits also use
remaining points, including five-point curing increments.

References: ConsumptionTargetData.consumeAttribute/_usesConsumption and UsesField
preparation. Uses spent is floored at zero; generic actor counters retain native
subtraction semantics. No random negative-cost, material-creation or hit-die
recovery support is claimed. Focused checks cover aggregate affordability, replay,
source integrity and legacy limits. All71module/9tooling suites and469-file typing
pass. The613-item offline probe remains exception-free; missing companion classes
in isolated legacy fixtures are not scored as new defects. No live/native acceptance,
Core/SDK change or coverage-score increase. Resource review wording now covers both
costs and recovery; the accepted layout stays unchanged.

## November30 — conditional and critical feature grants

The [native feature probe](evidence/2026-11-30-native-feature-grants.json) now has no
unhandled actor-effect messages across its613 synthetic item contexts. This is not
613 accepted features: missing companion resources, pending activity workflows,
target consequences and native acceptance remain separate.

- Danger Sense reads a pre-collected binary status snapshot. Timed, concealed or
  circular status sources remain unknown. Land resistance gates read the unique
  owned Druid level rather than total character level.
- Improved/Superior Critical and Savage Attacks use native numeric flag defaults
  and ordered initial/final operations. Critical ranges appear in attack labels;
  melee-only bonus dice stay out of thrown damage. Shared chat's automatic critical
  classification is not extended; critical damage remains an explicit choice.
- Aura of Protection's original transferred feature, with no application origin,
  uses its owner's current formula. Applied/external-origin effects and explicit
  unresolved origin references still cannot borrow recipient values.
- Tactical Master adds mastery choices only to trained base weapons. The shared
  item inspector shows them; target-side mastery consequences remain manual.

References:6.1.2 Actor5e.applyActiveEffects/getRollData, ActiveEffect5e._prepareFlagChange/
forApplication, AttackActivity.criticalThreshold, WeaponData.masteryOptions,
SpellData.criticalThreshold and native feature effects. Focused regression checks
cover phase order, disabling, melee/ranged separation, missing contexts and source
integrity. A full-suite run found an explicit-origin diagnostic regression; the
boundary was retained; all71module/9tooling suites and469-file typing pass. No Core/SDK change or new native acceptance; category scores unchanged.

## November30 — class progression and AC grants

Native Divine Order: Thaumaturge and Primal Order: Magician add to their owning
class's numeric cantrip scale. The shared numeric-effect registry now resolves a
unique owned numeric ScaleValue, composes the initial effects, then updates both
formula bindings and progression cells. Persisted system.scale is not trusted;
repeated preparation cannot double the grant. Other scale field/types and final
scale effects retain explicit unsupported states.

Draconic Resilience's object-valued AC formula now enters the shared AC candidate
list, retaining armored/shielded restrictions. Native string/number add shorthand
and explicit array override are supported; malformed definitions remain explicit.
The ordinary AC calculation still chooses the best eligible formula and adds the
shield once. Final-phase formula-array changes remain unimplemented.

Native6.1.2 references: CreatureTemplate._prepareScaleValues, ScaleValueTypeNumber,
ACFormulasField and Foundry14 ArrayField add/override handling. Focused scale,
defense and projection regressions cover level changes, equipment eligibility,
disabling, malformed input and source integrity. Full71module/9tooling suites and
469-file typing passed. Repeating the613-item offline probe removes these concrete
gaps without changing the coverage rubric or claiming native/operator acceptance.

## November30 — native feature initiative and senses

An offline probe of 613 items from verified copies of the installed6.1.2
classes24/classfeatures/races/origins24 packs found concrete shared mapping gaps.
It is gap discovery using synthetic ownership, not native feature acceptance.
Feral Instinct's legacy initiative flag now follows ActiveEffect5e.SHIM_FIELDS
(key, operation and value), including final-phase use. Devil's Sight's old sense
path normalizes to ranges. Witch Sight/Feral Senses upgrades now raise nullable
ranges as Foundry14 NumberField does; non-winning comparisons retain null and
later species fallback. Disabled effects and immutable source are covered.

References: native ActiveEffect5e.SHIM_FIELDS/_applyChangeShim, SensesField,
Foundry14 NumberField._applyChangeUpgrade/_applyChangeDowngrade. Focused projection,
traits and final-flags suites passed. The full maintained suite and typing are
recorded in the current handoff. No UI, contract, compatibility or release change.
Critical flags, class scale adjustments, custom AC grants and additional predicate
contexts remain under investigation; this checkpoint does not close their categories.

## November30 — optional cantrip resource amounts

Cantrips with consumption scaling enabled now offer the configured amount choices
in resource review. Linked cantrips use the granting Cast activity's limit and
default; limits remain source-owned, bounded and rechecked by the server. Automatic
character-level damage and `@scaling` references remain separate from selected
cost-scaling steps, and no ordinary casting slot is charged.

Native6.1.2 ActivityUsageDialog._prepareScalingContext,
ActivityMixin.getLinkedActivity/_prepareUsageUpdates and CastActivity.getRollData
also exposed an incorrect shared binding: the granting item's cost formulas had
inherited the spell's selected scaling. They now retain the original item's
scaling/configured Cast level. Only explicitly scaled costs inherit usage steps.
A linked-cantrip regression failed8 instead of6charges before the correction;
ordinary upcasting, combined resource affordability and source integrity remain
covered. This is offline source/reference evidence, not live native acceptance.

## November30 — combined weapon setup and activity amount

Native6.1.2 weapon modes, DamageField scaling and critical processing now compose
in the shared formula model. A variable-strength attack retains one-handed,
offhand, thrown and exact ammunition choices together with its selected amount.
The existing roll dialog renders both selectors; no formulas are calculated in
the component. The server validates the combination against fresh descriptors.
Resource review already combines the selected amount and weapon/ammunition cost.
The profile bound is512 combinations, with explicit manual handling above it.

Regression coverage establishes thrown/offhand bonuses, scaled dice, criticals,
invalid choices, combined resource costs and source preservation. All71module
suites/9tooling files and469-file typing pass. The current-sheet browser workflow
checks both selectors and ID/choice-only submission at390/820/1440. This closes
the previously recorded combined-choice gap; it does not establish live native
acceptance or change the overall partial-category rubric.

## November30 — rider removal boundary

Removal now checks stored reverse dependency links across owned effects,
activities and items, even when the parent's `flags.dnd5e.dependents` is absent.
The previous planner allowed deletion of that parent alone. A failing regression
established the orphan case; shared descriptors and server planning now reject it
with instructions to remove the bundle in Foundry. Plain permanent enchantments
remain removable. The message does not reveal dependent names or hidden content.

Native6.1.2 ActiveEffect5e.getDependents combines saved references with
`dnd5e.registry.dependents`. `_onCreateOperation` runs collectRiders for the
initiating native user; `_onDeleteOperation` lets the active native GM remove
dependent documents through modifyBatch. Those lifecycle semantics are not a
public SDK capability. Full bundle creation/removal cannot be claimed from
single-document CRUD or a complete-looking local graph. This specific workflow stops
at this boundary without reviving the parked browser/runtime experiment or making
the deferred Core/SDK changes. A future bounded local-bundle workflow is still
module-owned work, but needs an explicit lifecycle design and native acceptance;
it is not implemented by this guard. Other class/species, predicate and
summon/transform gaps also remain; this is not an all-coverage completion claim.
Three affected suites and469-file typing pass, including a server zero-write
check;679 relative Markdown links and diff whitespace checks pass. The immediately
preceding cantrip checkpoint passed the full71module/9tooling suite. No native
bundle acceptance or new Core/SDK contract is claimed.

## November30 — cantrip formula context

Native6.1.2 SpellData.scalingIncrease, CharacterData.cantripLevel,
Item5e.getRollData and ConsumptionTargetData.resolveCost distinguish automatic
formula scaling from the selected cost increase. At total character level11,
`@scaling` is3 and `@scaling.increase` is2, but a fixed1-charge cost remains1.
The shared evaluator now supplies that context to utility rolls, cost display
and spending as well as damage. Spell level remains0; no casting slot is spent.
Unknown level-dependent references remain unavailable without blocking fixed costs.

A focused regression failed with2 charges instead of4 for a3-point formula cost
plus1 fixed charge, then passed after correction. It also verifies multiclass
level, utility formula, source preservation and unresolved levels. All71module
suites/9tooling files and469-file typing pass. No live native acceptance claimed.
Optional cantrip strength choices and NPC scaling remain separate gaps; this
does not promote the overall partial category or change its coverage percentage.

## November30 — existing local rider effects

A stored copied base effect can now follow an exact permanent enchantment on the
same owned item, rather than being rejected solely for `dependentOn`. Its bonus
passes through the ordinary effect pipeline once. The same resolver now gates
copied activities. Disabled/template/false-condition parents suppress and conceal
their child effects; missing, ambiguous, concealed, timed, chained or external
parents remain unresolved. Initial antimagic applicability is not guessed.

Native6.1.2 ActiveEffect5e.dependentOrigin/isConcealed/isSuppressed and
EnchantmentData.collectRiders supply the identity/suppression reference. This is
read-only evaluation of existing documents. It does not create rider activities,
effects or item bundles, run native lifecycle hooks or resolve runtime registries.
Focused effect/availability checks prove one contribution, suppression, source
preservation and no concealed detail leakage. Broader rider application remains
open, so the category and overall percentage are unchanged.

## November30 — linked source replacement

A changed source UUID on an owned Cast activity now offers explicit **Replace
spell**. Casting-settings refresh still preserves the existing spell; replacement
creates the newly authorized source copy and removes the old copy only after
readback confirms the new identity/content. The dialog explains that old local
spell edits/resources are replaced; granting-item charges remain unchanged.
Native6.1.2 CastActivity.cachedSpell/getCachedSpellData defines source identity and
copy format. This two-step repair workflow is module-owned, not a native-use hook.

Both steps use the existing journal with current ownership, world/source and actor
checks. Ambiguous copies, unreadable sources and stored incoming/outgoing spell
dependencies stay blocked with recovery guidance. Lost acknowledgement, mismatched
payloads or concurrent changes preserve the old copy; partial outcomes require
inspection rather than automatic replay. Runtime-only target dependencies remain
outside the source model and are not automatically cleaned up.

All71module suites/9tooling files and468-file typing pass. Isolated390/1440 dialog
checks verify no request on open and explicit ID-only replacement submission;
phone screenshot inspected. No real character changes or native acceptance.
Source replacement closes this bounded linked-spell repair gap; broader feature
and dependency categories remain partial, with no percentage increase claimed.

## November30 — variable-strength activity rules

Ordinary non-spell activities now share amount choices across healing, damage,
critical/utility formulas and reviewed resource costs. Native6.1.2 Scaling uses
one-based `@scaling`/`@scaling.value` and zero-based `@scaling.increase`.
ActivityUsageDialog supplies the maximum; mapped deterministic limits include
class scales and owning-item uses/spent counters. Unknown limits and exhausted
pools stay unavailable. The evaluator's existing100-increase bound is retained
(amounts1–101); larger amounts are explicitly manual. Combined alternate weapon
setups plus scaling still require manual damage resolution.

The retained native6.1.2 Krusky source has a Lay on Hands formula of `@scaling`
and a remaining-pool limit. Offline reevaluation now offers25 amounts, produces
healing7 and plans exactly7 pool points for amount7. This is a source-shape check,
not live native execution. Synthetic independent cases also cover spent3/25,
invalid amounts, depletion, unresolved limits, dice/critical and utility scaling,
source preservation and journal no-replay. No class-specific UI calculation added.

All71module suites/9tooling files,468-file typing and isolated390/1440 resource
modal request checks pass. No live gameplay mutation or Core/SDK changes.
The current partial-category coverage score is unchanged. Remaining source-cache
replacement, rider bundles and native acceptance are separate checkpoints.

## November30 — item-granted spell upcasting

Linked spells now expose the granting Cast activity's allowed casting levels to
both damage/critical rolls and the resource review. Native6.1.2
ActivityMixin._prepareUsageConfig, ActivityUsageDialog._prepareScalingContext and
CastActivity.getRollData define the default and limit: a maximum of3 starting at
level2 offers2/3/4. Blank limits extend to spell level9. Deterministic mapped
actor/item references are supported; unknown limits remain unavailable.

The server validates the selected level again and retains it through random-cost
resolution. Ordinary character slots are not charged. Fixed-level items reject
injected choices; combined costs still check affordability before any updates.
Rolling and spending remain separate existing controls. This is a bounded rule
addition, not native use-hook or full linked-spell parity: cantrip resource scaling,
source replacement and unsupported runtime formulas remain separate work.

Affected linked-spell/consumption tests and467-file typing pass. Isolated phone/
desktop dialog checks verify the level choice and ID/choice-only request. No live
character writes or new native acceptance. Coverage rubric remains unchanged;
this improves a partial category rather than counting it complete.

## November30 — test-suite modernization

The user selected cleanup of obsolete tests from the prior architecture. The
[test audit](2026-11-30-test-modernization.md) records80 retired projection/matrix
suites and their representative catalog replacements. Native fixtures and recent
real-defect regressions remain. Current full offline validation passes71 module
suites and62 tooling checks; the updated current-sheet browser smoke passes at
390/820/1440px. No application or Core/SDK behavior changed.

Earlier failure inventories below are dated history, superseded as the active test
queue. Retired expectations are not counted as fixed mechanics or extra coverage.
Feature gaps and the existing coverage denominator remain unchanged. Follow the
[testing guide](../TESTING.md); do not resume the former field-by-field matrices.

## November30 — regression reconciliation, activity and bonus boundaries

“Historical regression failures” means unresolved tests authored for the earlier
preparation architecture, not accepted failures or tests to discard. Preserve their
native fixtures and source assertions; assess current adapter behavior separately.
The user pushed the prior checkpoints; local HEAD matched its remote-tracking
branch at97df447 before this work (no fetch or remote write).

| Suite | Disposition |
| --- | --- |
| activity-common | Pass. Item-local malformed/context data no longer disables Perception. Added assertions for the affected activity's explicit unavailable state. |
| activity-targets | Pass. Missing template-unit context and unqualified shapes remain unavailable in the item projection; independent Perception stays usable. |
| consumption-references | Pass. Exact identity/ownership assertions retained; malformed cost data blocks the activity, not unrelated skills. |
| applied-rules | Pass. Dice bonuses and bounded advantage now assert supported formulas and unchanged passive totals; unknown predicates/invalid bounds still fail. |
| base-proficiency | Pass. All192 frozen native cases retained. Current roll boundaries, supported expressions/dice and independence from the older preparation cache are asserted separately. |
| bonus-effects | Pass. Native effect fixtures retained. Bounded advantage and dice-bearing formulas assert supported behavior; malformed parents remain unavailable through initial/final preparation. |

This review also found a real catalog defect: record() converted malformed activity
objects to empty defaults, potentially hiding visibility gates or costs. Shared
availability now rejects those inputs for the action and forwarders before rolling
or spending. A new affected-action case failed before the fix and passes afterward.
Native6.1.2 ConsumptionTargetData/schema and D20Roll/BasicRoll remain the references.
The proficiency review found additional calculation defects: fresh rolls included
nonpositive proficiency terms, an untrained `@prof` retained an unrounded fractional
base, and the roll builder re-evaluated registered bonuses without the selected
`@mod` context. Shared checks now follow native6.1.2 Proficiency.hasProficiency,
Proficiency.toString, _buildSkillToolConfig and #rollD20Test. Training predicates
and prepared/passive values remain distinct from the actual roll term.

Bonus-effect regressions also exposed malformed parent records being replaced by
empty defaults when applying a leaf formula or building the final proficiency
snapshot. Initial/final composition now preserves that failure instead of silently
making the input valid. Focused cases failed before these corrections and pass
afterward. No source documents, frozen fixtures or native installations changed.

All61 catalog suites, the six listed regression suites and546-file typing pass.
The full regression command remains unverified and is not claimed green. Other
failures in the earlier inventory still require classification; these six resolved
suites do not imply the remaining failures are obsolete. No removed suites or
global gate restoration. Coverage estimates remain unchanged.

## November30 — permanent enchantment formula application

Mapped origin/target references now use one application-time substitution helper
shared by previews and command planning. Native6.1.2 ActiveEffect5e.forApplication,
Item/Activity getRollData and Foundry14 Roll.replaceFormulaData are the references.
Actor ability/proficiency/class/scale values and qualified numeric item leaves
resolve from the existing model. Dice remain symbolic; applied values remain fixed
after later source changes. Item level/scaling, @mod, consumed resources and runtime
activity data are deliberately not guessed. Unknown references explain the gap.

The existing dialog now shows the selected target's resolved changes. Browser
requests still contain IDs only; the authorized server rebuilds payloads under
actor/world fingerprint and journal protections. Source templates are untouched;
existing duplicate/remove/no-replay behavior remains. No new SDK contract.

All61 current catalog suites and explicit546-file typing pass. Focused command
coverage verifies separate origin/target values, literal dice, retained values,
current proficiency, unknown references and no duplicate writes. Isolated browser
checks at1440/390px verify changing targets, unresolved-profile blocking, ID-only
requests and read-only controls; screenshots visually inspected. No live character
mutation or new native-operator acceptance. The historical full runner remains
unresolved as recorded below; this checkpoint does not claim full CI or raise the
coverage percentage. Rider bundles, external profiles and timed/concentration
application remain separate gaps.

## November30 — health-save formula context

Concentration-specific bonuses now resolve the selected ability modifier and
cached save proficiency, including proficiency dice; explicit actor references
still see current values. Death-save and applied-rule bonuses share the current
Diamond Soul proficiency term. Native6.1.2 rollConcentration/rollDeathSave,
#rollD20Test and BasicRoll.constructParts/mergeConfigs are the source references.
Invalid concentration ability IDs use Constitution. A failing @mod+@prof case
returned no roll before this correction and now returns the independently expected
bonus16. Four affected suites and explicit545-file typing pass; no live mutation.

Cleanup was investigated, not implemented: native endConcentration deletes its
effect and ActiveEffect5e.getDependents/_onDeleteOperation consult the runtime
registry across actors. One character's stored graph cannot establish complete
cleanup. Keep concentration cleanup deferred pending authoritative dependency
coverage; do not delete only the visible root and report complete cleanup.

## November30 — proficiency references and character normalization

Fresh check/save bonus formulas now follow native6.1.2 BasicRoll.constructParts:
`@prof` uses the selected training term (expertise, half proficiency or dice),
while `@attributes.prof` keeps actor context. `@mod` uses the selected ability
modifier. Applied-rule predicates retain their original context. Prepared display
values and cached save proficiency remain distinct from fresh skill/tool rolls.
A focused case failed before the fix (expertise result11 instead of14) and passes
afterward. Character normalization also excludes vehicle-only quality data that
incorrectly inflated initiative. Neither correction mutates source documents.

Full-sheet isolated browser verification exposed and corrected the Refresh spell
button routing past its dialog. Actions → item inspector → refresh → Spells now
works; existing current caches still open directly. Desktop/phone dialog checks
include exact command identity and read-only behavior. No live gameplay writes.

All61 current catalog suites and explicit544-file typing pass. Five directly
affected suites pass, including independent proficiency arithmetic expectations.
This is not a full regression/CI pass. The historical inventory completed36 of149
suites (8passed,28failed) before oversized matrices were stopped. The failures
below are a pre-correction inventory, not28 confirmed defects or resolved failures:

`applied-rules.test.ts`, `base-proficiency.test.ts`, `bonus-effects.test.ts`, `combined-checks.test.ts`, `condition-custom-strings.test.ts`, `condition-family.test.ts`, `conditions.test.ts`, `activity-targets.test.ts`, `consumption-references.test.ts`, `activity-common.test.ts`, `constant-filters.test.ts`, `defenses-initiative.test.ts`, `effect-admission.test.ts`, `effect-metadata.test.ts`, `effect-modes.test.ts`, `effect-phases.test.ts`, `effect-time.test.ts`, `equippable-final.test.ts`, `equipment.test.ts`, `exhaustion.test.ts`, `encumbrance.test.ts`, `filter-dispositions.test.ts`, `equippable-uses.test.ts`, `final-ci-conditions.test.ts`, `final-custom-strings.test.ts`, `final-defense-sets.test.ts`, `final-modes.test.ts`, `feat-custom-strings.test.ts`.

The proficiency/initiative findings above received targeted native-source review
and fixes. Other failures still need bounded classification against6.1.2; neither
blanket expectation changes nor exhaustive old matrices are justified. The full
runner previously stopped at activity-common after62 tooling tests and abilities-source
passed; the reconciliation above resolves that failure without claiming a new full run. Advanced dependencies, concentration cleanup, class/species acceptance and
summon/transform remain open; no coverage-percentage increase is claimed.

## November30 — refresh linked casting adjustments

Item-granted spells now detect outdated native casting adjustments and offer
Refresh spell. One shared mapping supplies creation, comparison and refresh.
The command updates only the existing casting enchantment; the spell ID, player
notes, uses, other effects and granting-item charges remain unchanged. Stale linked
rolls/spending are unavailable until refresh. Same-source refresh needs no
compendium access. Duplicate caches, a changed source UUID or a missing native
adjustment remain explicit Foundry repair cases; source-content replacement,
optional upcasting and rider bundles remain outside this checkpoint.

Native reference: installed D&D6.1.2 `CastActivity.getSpellChanges`,
`getCachedSpellData` and `ActivitiesTemplate.onUpdateActivities` in dnd5e.mjs.
Two focused suites cover creation, preservation, removed overrides, no-op/repeat,
ownership, stale source/actor, uncertain receipts and linked cost/depletion rules.
Explicit543-file typing passes. An isolated real-component dialog check passes
at1440/390px for refresh/view requests and read-only controls; screenshots inspected.
No live character mutation, source content import, Core/SDK change or release.

The full regression command passes62 tooling tests and abilities-source, then
stops at activity-common's old expectation that unrelated malformed item fields
must disable a character skill. The bounded offline inventory is recorded above; no full-CI pass is claimed and historical numeric mismatches are not
assumed obsolete without inspecting native semantics. Coverage rubric unchanged.

## November30 — rules resumption: adapter context

The user resumed module-only rules work after the UI pass. Native6.1.2
`D20Roll.configureModifiers` applies advantage before die limits, so the old
ability-source expectation now covers both bounded advantage and disadvantage.
The same suite exposed a real integration regression: catalog callbacks preceded
lifecycle validation. All adapter roll entry points and initiative now require
supported current world context before consuming a retained model. Source/base
presentation remains available; no second calculation engine is used for rolls.

Three affected suites pass (abilities-source, rules-rolls, rules-check-choices).
Full regression verification follows at the next delivery checkpoint. This fixes
an execution boundary, not an additional completed capability in the rubric.

## November30 — contextual rows and narrative checkpoint

ADR0005 UI implementation and local-host convergence are complete; see the
[current captures and acceptance limits](evidence/2026-11-30-convergence/README.md). Spell rows retain stable context columns;
weapon rows expose named rolls; action grouping uses activation; enchantments
identify their item scope without changing character-effect eligibility. Shared
biography/characteristics/notes use authorized source descriptors and single-field
SDK updates. No browser-global notes fallback. Bounded description translation
uses evaluated previews and readable Foundry fallbacks, with sanitized rendering.

All60 catalog suites pass after updating the intentional action-group assertion.
543-file typing and the isolated desktop/tablet/phone all-page checks pass, including
actual SDK editor callbacks, mocked error/retry, source leaf identity and read-only
rendering. Full regression tooling62/62 passes, then the older abilities-source
assertion fails at line40. Untouched2da967b reproduces it. The overall regression
command is therefore not green; do not report it as CI acceptance.

This presentation/narrative work does not change the59-capability rules rubric:
38 implemented,19 partial,2 missing (80.5% with half credit). The54 routine families
remain85.2%. The next rules pass should reconcile old regression assumptions, then
address rider/dependency bundles, class/species feature acceptance, remaining
predicates/effect targets, linked-cache refresh, concentration and summon/transform
projections. The older lists below are dated snapshots, not a fresh implementation
queue. Time/combat/scene and creation/advancement deferrals remain unchanged.

## November30 — HP structure and equal-height panels

Operator requested matched top-row heights and the Beyond-style HP organization.
Removed the redundant score caption. Current, Max and Temp have labeled columns;
Heal and Damage open the existing health dialog with the appropriate initial type.
Max opens the existing details inspector. Hit dice move to the rest dialog before
review, retaining their counters and spending operation without merging recovery
transactions. Zero-HP death controls and unknown-value limitations remain intact.

Explicit537-file typing passes. Isolated rendered checks at1440/820/390 verify
matched desktop panel heights, no redundant caption/hit-dice row in HP, correct
Heal/Damage defaults, rest-to-hit-dice nested navigation and no horizontal overflow.
Screenshots inspected; compact proficiency/inspiration labels remain whole words.
No live character edits, operation changes, Core contract changes or release.

## November30 — checkpoint1 health/header correction

User review rejected the redundant Health & recovery block and the jarring switch
between full statistics and a compact summary. Removed both the extra block and
the replacement summary. One shared stat header remains mounted across tabs;
working pages retain their full width. Existing HP owns health details, hit dice
and contextual death saves. Concentration remains in Checks & saves.

Verified both [2014](https://www.dndbeyond.com/sources/dnd/basic-rules-2014/combat)
and [2024 rules](https://www.dndbeyond.com/sources/dnd/br-2024/playing-the-game):
death saves occur at the start of a turn at0HP; Stable creatures do not roll them.
Local native6.1.2 character-sidebar.hbs/CharacterActorSheet keeps death controls
in a collapsible tray beneath HP/hit dice, rather than a Health & recovery section.
The module now displays the controls only at known0HP, even if temporary HP is
present. Existing operation eligibility is unchanged; this display correction is
not new stabilization/death automation or a full health-rules parity claim.

Focused projection assertions cover positive/zero/unknown currentHP and temporary
HP; concentration and full reference data remain intact. Explicit537-file typing
passes. Rendered isolated browser checks at1440/390 pass across all eight tabs,
asserting an unchanged stat-header size, no extra health block, healthy/zero-HP
presentation, nested dialogs/controls, search and read-only behavior. Screenshots
inspected. No live Actor edits or new service connections for this correction.
User also accepted retaining this module layout and requested more prominent
tabs after supplying a current Beyond reference. Tabs now use44px bordered
buttons with a filled/inset active state and8px spacing; focused rendered styling
inspection passes. The user rejected the ability-footer placement for Checks & saves; it now sits
immediately left of Short rest and Long rest in the header. Beyond replica claims are removed from the current feature
summary. Prior checkpoint screenshots remain dated historical evidence, superseded in
header layout by this review; operator acceptance of the correction is pending.

## November30 — ADR0005 checkpoint1, ready for layout review

User accepted the plan. The sheet now has a full Overview and wide working pages
with a compact play summary. Checks/saves and health/recovery remain accessible
from the summary; rest and dashboard entry points are retained. Effects has its
own navigation destination. One inspector separates Description, Actions, Effects
and Details across lists and summary inspection. Related effects use exact owning
item IDs and preserve authorization, unidentified restrictions and source eligibility.
No game calculation or write operation was replaced.

The mobile bar uses the existing SDK footer registration; no Core change or floor
increase. BaseModal now restores focus to the invoking control without scrolling,
including nested dialogs. Actual-host inspection reproduced the previous body-focus
loss before the fix and verified both nested-roll and item-row restoration afterward.

Validation:
- Explicit537-file module typecheck; inspector-projection, activities and physical
  rules suites pass. The new projection test covers same-named distinct items,
  non-transferred effects, hidden content, retained controls and immutable source.
- Isolated full-sheet browser checks pass at1440/820/390px across Overview and
  seven working pages: search/empty results, inspectors, nested spell-roll preview,
  mocked feature-use save, return focus, read-only access and no horizontal overflow.
- Actual local Core0.22.4 / Foundry14.371 / D&D6.1.2: Krusky Overview/inventory,
  Javelin description/actions, Shield+1 effects, quick checks and health inspection;
  tablet spells, Zanna wizard spells/Fire Bolt inspection and rest entry. All
  gameplay dialogs were cancelled; no live rolls, spending, edits or recovery.
- At390px the module bar occupies64px and the SDK moves Core tools above it;
  the reservation returns to0px on dashboard navigation. Desktop/tablet/phone
  captures inspected; [selected evidence](evidence/2026-11-30-layout/README.md).

Operator desktop/phone review is pending. Contextual columns, ambiguous quick-roll
labels, native description enrichment and biography/notes remain checkpoints2–3.
The enchantment source inspector still calls direct-character eligibility Excluded
while describing an item enchantment; it does not assert that item bonuses failed.
Clearer status presentation remains in the contextual pass. No rule-coverage credit,
release, version change, new dependency or runtime browser integration.

## November30 — visual alignment audit, awaiting review

The [live visual audit](2026-11-30-sheet-ui.md) compares native Foundry pages and
dialogs with the current Core-hosted sheet and official Beyond references.
[ADR-0005](../adr/0005-character-sheet-presentation.md) proposes contextual lists,
shared inspectors and more content space while retaining existing coverage.
No UI or rules implementation changed during this audit. Raw native description
markup, ambiguous quick-action labels, missing biography/notes and confusing
effect status presentation are explicit findings. The coverage baseline and
enchantment acceptance below are unchanged. This remains the active coverage
ledger; the visual report is its supporting presentation audit.

## November30 — sheet-wide usability follow-up

User rejected inventory-only application of the pattern. Shared compact lists
and the same detail modal now cover Actions, Spells, Features & Traits,
Background, Extras/effects and mobile health summaries. Spells group by level;
features group by class/species/feature; Background includes its owned document.
Descriptions and limitations move into inspection; counters, quick rolls and
resource actions keep their existing descriptors. Related item activities are
available from spell/feature/inventory dialogs. Notes is explicitly unimplemented,
not silently presented as a functioning note editor.

Validation:536-file typecheck and two affected rules suites pass. An isolated
full-sheet fixture exercised all seven desktop tabs at1280/820/360px, with
search, empty results, shared dialogs, nested spell-roll and feature-use editing,
Escape and read-only controls. No inline full cards, browser errors or horizontal
overflow were observed. Screenshots inspected for actions, spells, features,
effects and mobile detail dialogs. No native/production writes, Core/SDK change,
version change or additional rules-coverage credit. Operator review remains pending.

## November30 — inventory usability checkpoint

User selected UI work after confirming item-granted spell loading. Enchantment
application remains unverified: no suitable native test item was found. Inventory
now uses searchable category rows, compact currency and carrying summaries, and
item-name detail dialogs. Quantity/uses edits and detail controls reuse existing
operations; stack weights reuse the physical calculator. Scroll spell placement
and the remaining spell/enchantment UX are still follow-ups, not claimed complete.

Validation: affected physical-rules suite and explicit533-file typing pass.
An isolated full-sheet browser fixture exercised24 items at1280/820/360px,
category/search/empty states, artwork, item dialogs, nested quantity edit/save,
Escape and read-only controls; no horizontal overflow or browser errors. Rendered
screenshots were inspected locally. No native mutation or production probe was
performed, and the updated layout awaits user review. The coverage rubric below
is unchanged by this presentation checkpoint.

## Current scope — November29, user clarification

The user confirmed **module-only rules and character-sheet workflows**. The
upper-90% target is not Foundry feature parity. Combat turns, authoritative clock
synchronization, scene/token placement and native client hooks are a separate
integration backlog. Their absence must not lower the module-only completion
score. Durations, concentration, conditions and their mathematical consequences
are still D&D rules; this scope decision does not erase those calculations.

The older 65-row assessment below remains historical evidence. The current
checkpoint publishes a scoped selection with each exclusion recorded. It mixes some
rule calculations with VTT execution in the same row, so neither that total nor
its effects-category ceiling is the target for this pass. Keep unresolved rule portions of mixed capabilities partial; do not turn a
missing rule into a completed rule just by excluding its automation. Existing
creation/advancement deferrals remain separately identified workflows, not clock
or scene integration. No Core/SDK or native-runtime work is selected.

### Follow-up — attached activity availability

The installed Pact of the Blade and Martial Arts documents mark their attack
activities as rider templates. Those templates could previously offer rolls and
resource use on the granting feature. A shared availability rule now disables
them there, honors level/attunement/magic restrictions, and checks the exact parent
effect for an already attached activity. Forwarding and direct resource requests
cannot bypass the same gate. Missing, disabled, conditional or duration-dependent
parents explain their unavailable state. This is a correctness fix; creating the
full activity/effect/item rider bundle remains partial and earns no extra rubric
credit. Five affected suites and532-file typing pass; no new native acceptance.
See the [delta evidence](evidence/2026-11-29-activity-availability.json).

### Current checkpoint — linked spells and permanent enchantments

Missing linked-spell caches now load from exact caller-readable sources through
existing SDK Item operations. The copy retains native mechanics/artwork and Cast
adjustments. Exact existing caches are reused; missing source access, changed
sources and uncertain writes cannot silently create/spend again. Successful loading
opens the Spells tab. Loading itself does not spend resources.

Permanent native enchantment profiles can now be applied or removed on owned
physical items, features and spells. The shared rules descriptor supplies profile
level gates, target restrictions, effects summaries and availability. The server
recomputes the choice and uses nested SDK effects plus the command journal.
Timed/concentration profiles, riders/dependents, external profiles and unresolved
origin/target substitutions remain explicit exceptions. Resource spending is a
separate action. Existing effects are not duplicated, and removal remains available
when the enchantment itself makes an item ineligible for another application.

Native6.1.2 class profiles exposed additional mapped fields: alternate attack ability
sets, healing/item damage bonuses, custom weapon formulas, preparation, proficiency
and range formulas. These feed the shared evaluator; the UI contains no new
calculations. This does not complete profiles whose riders or other workflows
remain unsupported.

**Fresh scoped assessment:** 59 active capabilities: 38 implemented, 19 partial,
2 missing = **80.5%** with half credit for partial capabilities. The 54 routine
rule families are **85.2%**. These are conservative planning estimates, not native
parity, code coverage or playtest results. The upper-90% target is **not reached**.
The [current evidence](evidence/2026-11-29-item-workflows.json) preserves the older
65-row rubric, lists all active IDs and explicitly separates deferred clock/combat,
original-actor delivery, token-order/teleport orchestration and previously deferred
creation/advancement. Their exclusion is a scope correction, not work completed.
Summon/Transform rule workflows stay visible as missing; partial rule consequences
remain partial even when associated VTT automation is deferred.

The [installed catalog inventory](evidence/2026-11-29-native-catalog-inventory.json)
counts top-level Items separately from embedded effects across nine native packs.
It includes 280 modern class/feature/subclass Items, 235 legacy class-feature Items,
35 legacy race/feature Items and 63 modern origin Items. Pack data was copied before
opening databases; no original pack or local world was changed. Names and field
families guide the remaining work; loading/counting documents proves no behavior.

Verification: 58 existing/affected catalog and journal suites, explicit 530-file
typing, isolated package checks and both new modal flows at360/820/1280px pass.
Browser checks use a mocked SDK; no live Foundry/operator acceptance is claimed.
Next substantive gaps are rider/dependency bundles, class/species feature acceptance,
remaining effect targets/predicate contexts, linked-cache refresh and advanced use
choices, concentration workflows, and summon/transform rule projections. No Core
or SDK work was performed or selected.

### Previous linked-spell checkpoint

Existing native cached Cast spells now resolve the exact owned granting activity
and matching source UUID. Their configured casting level, serialized spell-detail
overrides, flat attack/DC effects and component removals feed the shared model.
Resource review combines spell and granting-item costs, skips the ordinary caster
slot, preserves the native `spellSlot=false` opt-out, and includes cached-spell
removal when a linked consumable is depleted. Costs sharing a pool are aggregated;
failed affordability checks cannot spend the supported subset. All writes use the
existing command journal. Source-identity changes invalidate a reviewed operation
while incidental modification timestamps remain ignored.

This is **partial Cast workflow coverage**: creating/refreshing the cache from an
external source, optional higher casting levels and full native use side effects
are not implemented. Missing, concealed, stale or duplicate links remain explicit.
No name matching, browser runtime or transport was added. The
[latest evidence](evidence/2026-11-29-linked-spell-coverage.json) records the original
rubric separately from the accepted scope, source references and current hashes.

Seven affected rule suites and explicit 520-file typing pass. The command fixture
covers combined costs, confirmed depletion and no replay; these are offline SDK
checks, not live Foundry/operator acceptance. No presentation component changed
in this checkpoint. The earlier packaging artifact predates this checkpoint.

## Previous coverage iteration — November29

The user requested further work toward the upper 90s followed by a fresh audit.
This module-only iteration adds shared calculations and practical inventory
operations. **That target is not yet reached:** routine existing-character coverage
is **82.1%**, up from 77.7%; broader native-character coverage
is **71.5%**, up from 66.9%, using the unchanged 65-row rubric.
This is an implementation estimate, not measured native parity or a release gate.

The [iteration evidence](evidence/2026-11-29-coverage-iteration.json) retains every
capability, its status and limitations, baseline link, native source-map hash,
base commit and hashes of changed implementation files. The original evidence
below remains the pre-implementation baseline. Partial work remains partial even
when several new paths now work; neither test counts nor registry-file counts earn
coverage points.

| Category | Before | After | Implemented / partial / missing |
| --- | ---: | ---: | ---: |
| Character preparation | 93.8% | 93.8% | 7 / 1 / 0 |
| Class, species and casting | 81.2% | 87.5% | 6 / 2 / 0 |
| Checks and roll calculations | 87.5% | 93.8% | 7 / 1 / 0 |
| Equipment and inventory | 71.4% | 92.9% | 6 / 1 / 0 |
| Actions and health | 81.2% | 81.2% | 5 / 3 / 0 |
| Resources and rests | 85.7% | 85.7% | 5 / 2 / 0 |
| Effects and preparation | 50.0% | 50.0% | 2 / 6 / 2 |
| Other native activity types | 0.0% | 7.1% | 0 / 1 / 6 |
| Character lifecycle | 0.0% | 0.0% | 0 / 0 / 2 |

Routine scope has 38 implemented,
16 partial and 2 missing capabilities of 56.
Its partial-credit sensitivity is 75.0–89.3%.
Broader scope retains 65 capabilities and sensitivity
65.0–78.1%.
These ranges describe rubric sensitivity, not statistical confidence.

### Implemented in this iteration

- Inventory imports use exact caller-readable source identities, preserve native
  mechanics/artwork and create unequipped copies. Ordinary gear creation,
  name/quantity editing and container-preserving removal use the command journal.
  Partial/whole stack transfers require ownership of both characters. Recipient
  acknowledgement precedes source reduction; uncertain copies never deplete or
  automatically replay. Dependency-bound items need native transfer handling. This is not atomic
  cross-actor transfer or arbitrary Item authoring.
- All six native scale types now map, including CR and distance; modified dice,
  numeric/die subfields, inheritance and ASCII identifier fallbacks feed the shared model.
- Shared roll expressions support keep/drop, one-pass rerolls, min/max and bounded
  arithmetic functions. Criticals preserve modified-dice distributions; scaling
  changes term counts without altering keep/drop modifiers. Native fractional
  proficiency counts and bounded custom die sizes pass through to SDK rolls.
- Same-item forward chains reuse supported target rolls and outer-cause costs;
  missing/cyclic references and linked Cast targets remain explicit.
- Final Boolean feature flags affect fresh rolls without rebuilding cached totals.
  Permanent item enchantments now map attunement, weight, currency denomination,
  use maxima, flat attacks and save/check DC fields. Explicit fixed spell DCs
  now remain fixed instead of falling back to the default casting DC; a failing
  regression reproduced the defect before its correction.

### Audit corrections and remaining decisions

Native 6.1.2 `Actor5e.applyDamage` updates HP/temp/max counters and invokes hooks;
it does **not** itself automate massive damage or damage-at-zero death failures.
The earlier wording overstated that native automation. Its actual downstream
concentration challenges and combat-dependent downed/bloodied/prone lifecycle
remain gaps. No coverage credit was added for correcting the wording.

Keeping the previously deferred time/combat and original-actor context capabilities
missing imposes an **80% ceiling on the effects category**, even if its other eight
rows become fully implemented. Keeping those two and creation/advancement deferred
also prevents a 95% broader-scope result (maximum 61/65 = 93.8%). This was a scope
conflict in the original rubric; the subsequent user clarification above resolves
it by separating integration work, not by reopening Core or claiming it completed.
No Core/SDK change or parked runtime experiment was selected or implemented here.

Remaining module-owned coverage work:

1. **Linked Cast activities:** resolve the exact authorized spell, preserve native
   cached-spell identity/enchantment overrides, and route cost/scaling ownership
   to the originating item. Ordinary spell rolls are already available.
2. **Enchant activities:** target-item selection, reviewed permanent effect creation
   and recipient/source ownership. Timed application still needs authoritative context.
3. **Spell/feature mapping inventory:** qualify preparation references and enumerate
   class/species-specific features; shared wrappers are not proof of every feature.
4. **Remaining effect schemas/predicates:** item JSON overrides, registered native
   field expansion and derived item/scaling references. Arbitrary scripts stay outside scope.
5. **Target check/save requests and application**, plus unowned-recipient transfer
   design. Neither is proven to require new host contracts without a workflow audit.
6. **Concentration lifecycle/dependent cleanup:** separate stored local graphs from
   native runtime-only targets before selecting implementation.

Time/combat, original-actor dependencies, scene-based activity workflows and
creation/advancement remain visibly separate from this module-only pass. Expanding that scope requires a separate decision; these gaps remain in the
historical broader denominator, not the clarified module-only target.

### Verification

55 shared catalog/content suites pass; final forward-chain regression also passes.
Explicit 518-file module typing passes. The inventory modal passes all six controls
at 360/820/1280px in an isolated mocked-SDK browser fixture, including refreshing
both transfer actors and no horizontal overflow. Screenshots were inspected;
this is not live Foundry acceptance. Isolated packaging/boundaries and local
Markdown/JSON/whitespace checks pass. The package precedes the final fixed-DC
correction, which passed six affected suites and final typing; no release artifact
is selected. No live actors, users or worlds changed.
The prior saved native Krusky/Zanna comparisons were not rerun and do not validate
these new workflows. ADR0004 stays Accepted; no version, SDK floor or release change.

## Coverage audit — November29 (baseline)

Audited module commit `6a06186` against the locally installed **D&D 6.1.2**
source map. This is a read-only implementation audit, not a new native acceptance
run. The [65-capability evidence](evidence/2026-11-29-capability-coverage.json)
records the exact module revision, native source-map hash, implementation paths,
native references, status and limits for each row.

**Estimate: approximately 75–80% for routine existing-character use; approximately
65–70% against broader native character workflows. Whole-system 90% is not established.**
The previous checkpoint completed its selected mechanics pass; it did not prove
that all remaining work requires Core/SDK changes. Module-owned gaps remain.

### Basis and denominator

Each named capability receives 1 for implemented, 0.5 for partial and 0 for missing.
“Implemented” describes the bounded capability, not every possible interaction.
Rows are equally weighted and deliberately group related mechanics: this is a
planning rubric, not code coverage, an exhaustive native-field census, play-frequency
weighting or a measure of remaining effort. GUI quality is outside these scores.

| Capability group | Implemented | Partial | Missing | Estimated coverage |
| --- | ---: | ---: | ---: | ---: |
| Character preparation | 7 | 1 | 0 | 93.8% |
| Class, species and casting | 5 | 3 | 0 | 81.2% |
| Checks and roll calculations | 6 | 2 | 0 | 87.5% |
| Equipment and inventory | 5 | 0 | 2 | 71.4% |
| Actions and health | 5 | 3 | 0 | 81.2% |
| Resources and rests | 5 | 2 | 0 | 85.7% |
| Effects and preparation | 2 | 6 | 2 | 50.0% |
| Other native activity types | 0 | 0 | 7 | 0.0% |
| Character lifecycle | 0 | 0 | 2 | 0.0% |

- **Routine existing-character scope:** 56 capabilities, 35 implemented, 17 partial,
  4 missing; 43.5/56 points, or 77.7%. This excludes the seven additional activity
  types and the creation/advancement lifecycle rows below.
- **Broader native character scope:** 65 capabilities, 35 implemented, 17 partial,
  13 missing; 43.5/65 points, or 66.9%. This includes those workflows, even where
  currently deferred. Counting a deferred gap does not select it for implementation.
- Changing partial credit from 0.25 to 0.75 gives 70.1–85.3% and 60.4–73.5%
  respectively. These are rubric sensitivity ranges, not statistical confidence
  intervals. The rounded estimates above use the 0.5 midpoint.
- Neither scope includes NPC/group/vehicle sheets, GM scene/canvas tools,
  bastions, compendium authoring or third-party scripts. No percentage for the
  entire native D&D system is claimed.

### What works and what remains

Shared preparation, ordinary checks/attacks, casting progression, common resource
spending and rests are the strongest areas. Equipment calculations and moving
owned items between containers work; that does not provide a general inventory
acquisition/editing/transfer workflow.

The 12 class entries and 15 species entries mostly register reusable source mappings.
They are not 12 fully completed class implementations or 15 fully completed species.
Owned grants, scales, activities and supported flags feed common calculations.
There is no complete named-feature inventory for every class/subclass/species, so
**a class-feature completion percentage cannot yet be defended**. Generic support
may cover classes without a dedicated wrapper; wrapper counts are not a denominator.

The main gaps are:

1. **Activity execution:**native 6.1.2 registers 13 activity types. Attack, damage,
   healing, utility and check/save calculations have implementations of varying
   completeness. Specialized `cast`, `enchant`, `forward`, `order`, `summon`,
   `teleport` and `transform` execution is absent from the active catalog workflow.
   `cast` here means an activity invoking another spell; ordinary spell attacks,
   damage and cast-level choices already work. Source/cost inspection alone is
   not execution. Check/save target requests and result application are partial.
2. **Effects and context:**registered initial/final targets, ordinary formulas,
   self/owning-item predicates and permanent enchantment fields cover bounded
   families. Unregistered fields, complex dice/formulas, derived source scaling,
   target/other-actor predicates and complete transformation merges remain gaps.
   Timed/combat effects need authoritative host context; concentration lifecycle
   and runtime dependent cleanup remain incomplete.
3. **Health consequences:**typed damage and death-save rolls work, but damage at
   zero, massive damage and automatic status consequences remain manual. Some of
   these are module-owned rule/workflow gaps, not inherently SDK blockers.
4. **Inventory and lifecycle:**general add/import/create/remove and inter-character
   transfer controls are not restored in the active catalog workflow. Creation,
   applying advancement choices, level-up/rebuild and automatic status lifecycle
   are not complete there. Parked implementations are not accepted functionality.

Do not classify all advanced activities as SDK blockers without examining their
public document operations and required workflows. Conversely, the synchronous
cached actor preparation contract currently lacks an original actor and its
revision; transformation merges cannot safely assume that dependency exists.

### Verification and disposition

This audit inspected local source and retained regression evidence; it made no
live actor changes and did not rerun the mechanics suites. Previous 47-suite,
typecheck and package results establish regression checks, not percentage coverage.
Retained native comparison remains **Krusky 34/34 and Zanna 34/34 core values** from
November 27. The other six saved characters have no native comparison baseline;
Zanna's timed True Strike remains unresolved. This is insufficient for broad
class/subclass or native workflow acceptance.

The appropriate next planning distinction is module-owned workflow gaps versus
explicitly deferred host context, followed by representative native character
acceptance. This audit does not reopen creation/advancement, SDK extensions or the
parked browser experiment, and does not implement GUI changes. ADR-0004 remains
Accepted. The dated checkpoint below is retained as implementation history.

## Implementation checkpoint — November29

The final module-owned pass adds combined skill/tool checks and travel pace;
prepared AC inputs, speed/range fields and AC calculation collections; reviewed
rest expiry with actor-owned effect/item/activity dependencies; qualified owning-item
predicates; already-substituted origin values; and catalog routing for older
ability/save/skill/tool/initiative callback names. Existing source data remains
immutable and server operations use current owner-authorized data.

Current disposition of the previously open mechanics:

| Area | Result / boundary |
| --- | --- |
| Combined checks and travel | Implemented in shared profiles, selected through existing controls. |
| Listed final field families | Implemented; prepared caches remain separate from fresh references. Other unregistered native/custom targets still report unavailable. |
| Rest expiry | Implemented for stored dependency graphs within the owned character, including effects, activities and items. Cross-actor and runtime-only dependencies remain excluded. |
| Origin/item predicates | Literal origin substitutions and qualified owning-item predicates implemented. Derived source-item/scaling and another actor/target need additional prepared context. |
| Transformation merging | External preparation dependency: `ActorPreparationContext` supplies the current actor plus world identity/settings, not the original actor or its revision. Native `Actor5e.getOriginalStats` reads that actor's prepared saves/skills. No private/world cache added. |
| Older callbacks | Common check callback names now resolve the current catalog; unavailable results cannot fall back to old math. Retained noncatalog layouts/helpers are separate historical code, not a remaining catalog feature. |
| Time, combat and concentration | Previously deferred host-context work remains deferred. Rest events do not require a clock; concentration runtime dependents do. |

This closes the selected ordinary module mechanics pass, **not full native parity**.
No Core/SDK changes, native browser runtime, release or live document writes were
performed. Fractional dice counts, arbitrary extended dice syntax/scripts and
unregistered effect targets remain explicit limits of the bounded evaluator.
Automatic targeting, creation/advancement and native use hooks are separate scope.
The next selected pass is GUI recovery; operator acceptance remains outstanding.

Retained HP, movement-bonus, encumbrance and spell-DC input formulas now resolve
through one registry for fresh references. Late changes preserve earlier calculated
HP, speed, capacity and DC. Unsupported dependencies remain unavailable.

Final trait collections/custom text now compose after prepared defense normalization.
Shared damage and inspection consume late defenses, bypasses, languages and training.
Conditions already prepared are not suppressed again by a late immunity change.

The user confirmed skill/tool ability selection works. The following visual pass
restores compact saves/skills, combat summaries, expandable card details and themed
edit/health/rest/inventory controls while preserving SDK navigation. Defense and
condition summaries open full inspection. No rule or server behavior changed.
Isolated renderer fixtures passed at1440/1280/1024/820/360px in a constrained host
container, including edit and ability-roll callbacks and dialog overflow checks.
A separate SDK-mounted rest fixture passed at1280/820/360px through review and
mocked rolled recovery. These checks do not replace operator visual acceptance or
establish native rules parity. The first restored styling pass is ready for review.

Common class/species mappings now feed shared stats, casting, equipment, activity
profiles and desktop/mobile roll/resource controls. This replaces the initial
read-only staging described in the dated landmarks below. Rolling remains separate
from spending resources. Reviewed combined activity costs, shared rest recovery
and cast-level/critical choices are now implemented within the documented boundaries; full native parity remains open.

Private normalization handles older persisted AC, movement, bonus and initiative
shapes. Mapped initial actor changes include Boolean flags and cross-scope mode
counts; permanent item enchantments preserve magic bonuses and source identity.
Initiative uses native fixed-score/tie-breaker settings and ability check scopes.
Initial proficiency contributions now feed class-derived preparation. Final numeric
and ability/proficiency changes preserve cached fields while feeding fresh rolls
according to native phase rules. Supported late roll/damage-adjustment formulas
and individual/global training share a private execution projection; cached
proficiency and initial skill/tool effectValue remain separate. Late modes/bounds
retain initial contribution counts; skill/tool ability choices share the same
roll builder and modal descriptors. The source remains immutable; generic UI consumes
the resulting model.

Offline comparison against the retained November27 native6.1.2 capture matched
34 core values for Krusky and34 for Zanna: six ability scores, six saves,18 skills,
AC, maximum HP, proficiency and initiative. This is retained evidence, not a fresh
native run or coverage percentage. Eight saved characters were evaluated; the
other six lack a native comparison baseline. Zanna's timed True Strike quarterstaff
remains unresolved. Krusky's ordinary mapped calculation issues are empty, which
does not establish every optional mechanic or workflow.

World-time/combat duration inputs are absent from the current public
`ModuleWorldSnapshot` contract (identity/settings only). Timed effects cannot be
completed faithfully by substituting wall time. This is an external-context gap;
no Core change or parked browser experiment is selected. Prepared cross-document predicates, transformation merges and arbitrary module scripts remain
outside the completed mapping; see the disposition table above. Affected item rolls/AC stay pending.

Still required for broader table readiness: operator review, advanced activity
choices, automatic targeting,
concentration cleanup and combat-dependent health conditions. Dashboard cards and combat resources now consume the catalog; older development
layout/action helpers remain a separate fallback. Shared stat/action coverage
is substantially improved, but whole-system90% is not established by these checks.

The [previous audit](2026-11-26-table-readiness.md) and dated landmarks below retain
historical findings. Their old read-only/no-action statements describe those
checkpoints; this section is current. Unselected creation/advancement and parked
runtime research remain separate.

Feature summaries now format the shared evaluated Actions sections instead of a
separate feature-only formula evaluator. Multi-part damage/save previews retain
partial results and unresolved states; temporary HP is labeled explicitly.
Numeric effect inspection uses the actual applied numeric subset, removing false
failures for mapped nonnumeric changes. Focused contributions, scalar/numeric
effects, health/effects and catalog renderer regressions cover this checkpoint.

Initial actor/transfer damage and healing bonuses now share ordered first-match
allocation. Ordinary dice, damage-type/physical-property predicates, stored type
choices, temporary HP exclusions, critical conditions and cast-level bindings are
covered by composed offline regressions. Weapon ability damage is not duplicated
when a rule supplies `@mod`. Source references are native6.1.2 BaseActivityData,
AttackData, HealData and AppliedRules. Permanent item-enchantment registrations remain scoped to the selected
item and compose after actor registrations. Item-only D20 rules never enter unrelated
checks. Qualified item predicates, initial/final item changes and grouped critical
arithmetic are now mapped. Target-dependent conditions remain unavailable. No live damage/resource operation was performed.

Earlier checkpoint verification: the broad offline suite passed9 tooling and
124 module suites; the added item-local composition regression also passed directly. The subsequent
attack-context correction passed the same failing fixture plus shared D20/damage,
weapon-mode and retained AppliedRules regressions.
Explicit478-file typing and final isolated package/boundary checks passed. These
checks cover code composition and source
preservation, not fresh native/operator acceptance.

## Module-only completion pass — November29

The user selected finishing remaining work that can use existing Core/SDK contracts.
Dice-valued D20 scope/rule bonuses now share static and rolled representations,
including passives, fixed initiative and concentration composition. Focused
regressions cover actual formulas, unknown references and native static-zero
behavior. Grouped critical formulas now preserve native top-level term semantics. Recovery
adds gritty repeated daily rolls and the native auto-destroy/lose-all rule, with
reviewed removals and journaled deletion/readback. Focused calculation and synthetic
SDK tests cover these paths. The same pass also adds owned container movement,
random/scaled costs with all-or-nothing affordability checks, source-item predicates,
native item phase/priority ordering, maximum-HP adjustment, and distinct prepared
versus final registered roll contributions. General later Actor field composition
and transformations are not closed by this checkpoint. No host contract, release
version or floor changes.

Final verification for this pass:9 tooling suites and127 module suites passed,
with explicit487-file typing and isolated package/boundary/build checks. Replaying
the retained November27 native snapshots still matches34/34 recorded values each
for Krusky and Zanna. Zanna's timed quarterstaff remains unresolved. These are
offline/saved-source checks, not current native-write or operator acceptance.
The new recovery, inventory, spending and health controls still need local review.

## Coverage disposition at this handoff

| Area | Current state | Remaining work |
| --- | --- | --- |
| Common class/species and base stats | Shared source/grant/scale maps feed the sheet | More representative native comparisons; custom contributions |
| Checks, attacks, damage/healing | Shared D20 traits, alternate skill/tool abilities, weapon/ammunition, cast-level and critical choices | Combined skill/tool and travel pace; fractional dice counts and target-aware choices |
| Health/session | Hit-die healing, death-save outcomes, typed damage/healing and maximum-HP adjustment with shared defenses | Concentration cleanup and combat-dependent conditions; non-native special outcomes stay manual |
| Physical inventory | Nested weight, advisory capacity, currency, attunement, owner container movement | Automatic encumbrance condition writes (native fixed effect identity needs SDK create options) |
| Recovery | Reviewed short/long recovery, including bounded dice-based item/activity uses | Effect expiry, native hooks/time |
| Activity use | Reviewed combined deterministic/random costs, scaling, ammunition/thrown quantities and counters | Targeting and native use effects |
| Effects | Initial scalar/trait effects, final numeric/trait fields, retained input formulas, initial/final roll rules, item enchantment phases/predicates, conditions | Other final fields (AC bonus/min, prepared speeds), non-trait collections, advanced predicates, transformations; authoritative time/combat context |
| Presentation/integration | Beyond-style sheet, SDK navigation, shared sheet/dashboard/combat model | Operator review; retained older layouts and noncatalog action callbacks |

Coordinated fixed/random activity spending is implemented. The next module-owned
work remains advanced choices and consolidation of older development action helpers.
This is code integration within an experimental module, not a production-data migration.
The user keeps SDK/time-context changes deferred. The selected first visual
recovery pass has been implemented and seen by the user. Arbitrary native scripts are not covered
by a static rules map.
Creation/advancement UI and the parked browser experiment remain outside this pass.

Verification: the November29 health checkpoint passed the full offline9 tooling/
118 module suites, explicit466-file typing and isolated package/boundary checks
on localCore0.22.4. Actual renderer fixtures passed360/820/1280 using mocked SDK
operations. Subsequent container and recovery mappings passed focused physical/normalization/
catalog/recovery/activity/formula checks and explicit467-file typing. Rest renderer
checks also passed360/820/1280. Final isolated package/boundary checks passed.
These did not repeat the historical full matrix.
No production/live Actor mutations, fresh native acceptance, remote CI, release
or public-contract/floor change is claimed. Retained34-value native comparisons
remain historical evidence; they were not rerun for these workflows.

## Mapping scope

This is the inventory structure, not a completed coverage table. Populate each
domain from current native schemas/methods, installed content and existing module
code. Every discovered conversion must link to an implementation or an explicit
gap; file counts and this list alone do not establish coverage.

| Domain | Required mapping |
| --- | --- |
| Source normalization | Actor/Item types, identities, references, editions, settings, defaults, persisted versus derived fields. |
| Class/subclass | Levels, scales, feature grants, proficiency contributions, hit dice, resource and casting progression, multiclass composition. |
| Species/race | Owned identity, traits, movement/senses, innate casting, grants and selected choices. |
| Backgrounds/feats/features | Ability/proficiency contributions, choices, prerequisites, resources and passive/active modifiers. |
| Abilities/training | Base/effective scores, modifiers, proficiency/expertise, saves, skills, tools, passives and roll modes. |
| Defenses | AC candidates/overrides, armor/shields, initiative, resistances, immunities, vulnerabilities and damage handling. |
| Health | Maximum/current/temp HP, bonuses, hit dice, damage/healing, death saves and recovery. |
| Movement/physical | Speeds, senses, size, reach where represented, weight, containers, encumbrance and capacity. |
| Equipment | Equip/attune/identify state, quantities, properties, bonuses, charges, ammunition, currency and value. |
| Effects/conditions | Actor versus Item targets, transfers/enchantments, eligibility, ordering, stacking, suppression and expiry inputs. |
| Spells | Class/innate/item sources, preparation, attack/DC, slots/pact slots, cantrip/upcast scales, concentration and rituals. |
| Activities | Native activity types, attack/save/check/damage/healing formulas, targets/range and player choices. |
| Resources | Consumption links, feature/item/spell uses, shared pools, costs and updates. |
| Rest/session | Short/long rest, hit-die spending, recharge/recovery, resource reset and condition/concentration changes. |
| Content/presentation | Names, artwork, rich text, roll references, authorized descriptions and missing source resolution. |
| Creation/advancement | Selection/grant/choice rules and level progression; inventory now, interactive builder delivered after table play. |
| Other Actor forms | NPCs, transformations, companions, vehicles and group actors: inventory supported types and record delivery scope explicitly. |
| Extension mechanics | System flags, module-specific rules and custom scripts: identify generic data-driven support versus explicit adapters/manual behavior. |

For class/species/item catalogs, enumerate actual definitions and their rule
references. Generic definitions can share one evaluator; each need not receive
bespoke code. Separate editions and recorded player choices. Do not treat names
or descriptions as executable instructions. Conditional actions requiring a
target or player decision retain those inputs instead of inventing a static total.

## Delivery sequence

1. **Map and consolidate.** Build the conversion catalog with native file/symbol
   references, source/output paths, dependencies, existing code reuse and gaps.
   Include the actual host input and output contract. Produce a concise domain
   coverage summary, not a new sequential test ledger. Review gaps before promising
   that all necessary inputs exist. Initial character-profile scope is6.1.2,
   with2014/2024 distinctions explicitly recorded.
2. **Render a coherent character.** Connect the shared evaluator/model to both
   sheets and cards. Resolve identity, inventory, abilities, health, defenses,
   spells and resources together for the representative party. Remove duplicate
   component calculations as each domain is replaced. Deliver basic HP/resource
   and equipment management through current SDK contracts.
3. **Complete a turn.** Shared rules provide check, weapon, spell and feature
   choices/formulas; server operations roll and consume through the SDK. Ensure
   changed equipment, effects and resources refresh the same sheet model.
4. **Complete a session.** Finish rests, recovery, death saves and normal ongoing
   conditions; verify both layouts and user review before table-ready claims.

Prior TR-01/02/03/08/12 belong to steps1–2; TR-04/06 to step3; TR-05/07/09 span
steps2–4. TR-10/11 remain proportional test/host qualification work at coherent
delivery checkpoints. Existing creation/advancement scope and external SDK gaps
remain recorded in ADR0001 and prior audits; none is silently marked complete.

## Practical acceptance

A player can open their existing character, understand its totals, manage ordinary
resources/equipment, take martial and caster turns, and rest. Both views and
server actions agree because they consume the same rules. Unknown optional
mechanics leave useful source content visible and identify the affected operation.
Source documents remain intact and contributions are not counted twice.

Use a small representative party, including a multiclass character and meaningful
equipment/effect interactions. Add focused checks for changed formulas and real
defects, then run existing CI at delivery checkpoints. Do not multiply every
class/species/level/state combination or require browser tests for data-only edits.

This plan does not create a Core/SDK contract, raise compatibility floors, select
a release, restart services or authorize Git/remote operations.

## First implementation landmark — November27

- [x] Add `src/rules/` model, catalog, pure evaluator and shared operations.
- [x] Create individual entries for12 classes and15 distinct species identifiers
  observed in the bundled2014/2024 packs. Inventory and exact source hashes:
  [native reference](../reference/rules-catalog-6.1.2.json). These are catalog
  identities and source mappings, not completed class/species mechanics.
- [x] Scaffold weapons, armor, equipment, consumables, tools, containers and loot;
  plus subclass, background, feat, spell, effect, activity and resource domains.
  Optional licensed/community content is not an exhaustive named inventory yet.
- [x] Map class levels, hit-die configuration, casting configuration and species
  movement/sense source fields. Sum base class levels; resolve numeric/text
  ScaleValue progressions at class level, including inherited values, class
  restrictions and subclass parent lookup. Other scale types remain stubs.
- [x] Publish one `derived.catalogCharacter` from the existing module adapter.
  Character sheets use one responsive renderer at desktop/mobile widths, with
  stored/base labels, explicit unfinished calculations and mapping references.
  Named rules use identifiers, not display names; unidentified properties stay hidden.
- [x] Check registry/model/adapter/renderer wiring, source immutability, progression
  refresh, unknown identities and one multiclass/species composition. Existing
  prepared-actor regression and explicit module typing pass.
- [x] Inspect isolated rendered1280px and360px captures; browser checks cover
  tab navigation and no horizontal overflow at360/820/1280px. Synthetic fixture,
  not actual-host acceptance. No Foundry/Core service or production access.

The new character view intentionally presents source/base values and pending
operations. It does not expose the former character edit/roll dialogs yet. Their
code and server action engine are retained; non-character/older model rendering
is unchanged. Dashboard cards and server action formulas still use existing
preparation, not the new catalog. Do not claim those consumers have migrated.
The old preparation also still runs for their contracts; broad legacy gates no
longer decide whether the new source/base sheet fields render.

Following the scaffold: develop Fighter and Orc contributions using owned advancements,
features and effects, then extend the same model to other classes/species. Add
shared effect/grant composition before calling source movement or scales effective
totals. Keep missing HP/AC/check/casting/recovery rules visible; do not implement
another component per field. Wire action descriptors through shared rules as
ordinary controls become ready. Full native comparisons and operator acceptance
remain outstanding; these checks do not establish90% rules coverage.

## Owned contributions landmark — November27

- [x] Resolve owned ItemGrant records and advancement origin/root flags, deduplicate
  links, and identify missing/ambiguous origins without disabling other fields.
- [x] Display recorded trait/size/ability choices without applying them again.
- [x] Support usage scales and plain dice scales with property inheritance. Feature
  progressions use their class/subclass root level; independent traits use character
  level. Duplicate identifiers do not create arbitrary formula bindings.
- [x] Resolve base resource maxima from class/feature scales, class levels and base
  proficiency; show remaining uses, recovery schedule and bounded healing/utility
  previews. Existing deterministic arithmetic is reused, not a second parser.
- [x] Shared mappings cover native Second Wind, Action Surge, Indomitable,
  Adrenaline Rush and Relentless Endurance source shapes. These are read-only base
  previews; conditional feature use and effect-adjusted values are not automated.

The synthetic Fighter/Orc composition checks levels5 and17, root-scoped feature
scales, inherited recovery periods, formula/resource refresh and grant deduplication.
This is not full Fighter or Orc completion, native runtime execution or table
acceptance. No numbers/grants are inferred from a class or feature's display name.
Existing owned sources supply the content and progression tables.

Native reference symbols: `Item5e.scaleValues`,
`ItemDataModel.advancementRootItem`, `Advancement.createItemData`,
`ItemGrantAdvancement.summaryForLevel`, `ScaleValueAdvancement.valueForLevel`,
`UsesField.prepareData`, `Proficiency.calculateMod` in dnd5e6.1.2. Native source
was read from the installed source map and temporary bundled-pack copies; no
live world or source database was changed.


## Base health and effect inspection landmark — November27

- [x] Shared base ability modifiers feed formula bindings and overview rows.
- [x] Compute base maximum HP from complete recorded class HP choices, Constitution
  and deterministic level/overall bonuses; honor a stored maximum override without
  counting advancement HP again. Missing choices remain pending.
- [x] Group base hit dice by denomination, applying each class's additional and
  spent values before aggregation. Current HP remains a separate stored value.
- [x] Show visible Actor/Item effect sources and changes, stored enabled/disabled
  state and explicit pending application. Concealed, unidentified-item and unresolved
  dependent effects are excluded; enabled does not establish native eligibility.

Native6.1.2 references: `ClassData.prepareFinalData`, `HitDice.bySize`,
`CharacterData.prepareDerivedData`, `HitPointsAdvancement.getAdjustedTotal`,
`AttributesFields.prepareHitPoints`, `CommonData.prepareAbilities` and
`ActiveEffect5e.isConcealed`. Base HP does not include effect/condition changes,
custom HP-ability configuration or temporary maximum adjustments. These still
require context/composition and remain separate from effective maximum HP.

Focused domain checks cover recorded HP choices, override precedence, per-level
minimums, independent hit-dice clamps, source preservation and concealed effects.
Catalog/contribution checks and explicit390-file module typing pass. Synthetic
browser review covers overview, feature and effect sections at desktop size and
360/820px overview layouts; actual-host/operator acceptance remains outstanding.

Next: review this read-only sheet foundation with the user, then implement shared
effective-stat/effect composition and ordinary action descriptors. Full Fighter/Orc
completion, other class-specific exceptions and migration of old action/card
preparation remain open. No native runtime, new Core contract or release is added.


## Presentation correction — November 28

User review rejected the generic catalog-grid redesign: the request was to replace
field-by-field rule logic while preserving the existing D&D Beyond-style sheet.
The renderer now restores the desktop ability strip, summary stat blocks,
saves/senses/proficiency and skills columns, main defense blocks and familiar
Actions/Spells/Inventory/Features & Traits/Background/Notes/Extras tabs. Mobile
uses ability/stat blocks and bottom navigation with a section menu. Existing class
theme tokens and ThemeModal are reused. Class/species details live under Features
& Traits; effect inspection and the complete mapping reference live under Extras.

Only presentation selects and formats model cells; it performs no rule calculations,
source lookups, mutations or action execution. Unmapped controls stay explicit.
The old raw/prepared-field widgets were not reattached to the character view.
This corrects presentation scope; it does not expand rule coverage or establish
playable acceptance. Existing catalog integration checks and module typing pass;
synthetic browser navigation/layout at360/820/1280px uses the stylesheet fetched
from the actual local host. Screenshots reviewed. Actual-character user review pending.

Separately, the local review configuration originally returned404 for module CSS:
discovery honored the development module override, whereas assets used the data
root's local/modules directory. Linking that isolated directory to the same module
root restores200 CSS responses without changing Core or production configuration.


## Shared checks landmark — November 28

- [x] One shared operation composes ability/save/skill/tool modifiers, recorded
  proficiency/expertise, global and local deterministic bonuses. Formula parsing
  and display labels reuse existing pure helpers.
- [x] Map source Diamond Soul, Tool Expertise, Jack of All Trades, legacy Remarkable
  Athlete, Alert and Observant semantics. Core's existing world rules setting is
  passed into the catalog; an unknown edition affects only dependent results.
- [x] Generate all18 native skill rows from shared configuration, six saves and
  ability checks, owned tool rows and passive Perception/Investigation/Insight.
  Source advantage and disadvantage cancel for passive scoring.
- [x] Fill the existing D&D-style saves/skills/senses/initiative blocks through a
  generic model-row renderer. No rule formula or source lookup lives in the UI.

Evidence: dnd5e6.1.2 CommonTemplate.prepareAbilities/calculateAbilityCheckProficiency/
calculateToolProficiency; CreatureTemplate.prepareSkill/prepareTools;
AttributesFields.prepareInitiative; Proficiency.flat; AdvantageModeField.combineFields;
CONFIG.skills/characterFlags. Native code inspected from the local source map.
The flat base preview is not an executable roll or effective total. Proficiency
dice execution, applied rules, effects, conditions, cover and transformed-actor
merges remain separate pending work. Skill configuration overrides and custom
native runtime rules are not inferred. Missing/dice bonus formulas remain local
pending rows rather than invalidating the whole character.

Verification: one composed checks-domain suite exercises training/expertise,
global bonuses, passive cancellation, source flags across editions, unresolved
bonuses and immutability. Existing catalog/contribution/health suites and explicit
module typing pass. No additional permutation matrix or native-parity claim.

## Base defense landmark — November 28

- [x] Shared armor formula table and evaluator: equipped armor/shield selection,
  Dexterity caps, attunement-dependent magic, declared formula eligibility/maxima,
  minimums and overrides. No formula is granted by class name.
- [x] Shared movement composition: actor speeds with owned species fallback,
  bonuses, hover and armor strength reduction, using native simplified units.
- [x] Feed the existing AC/speed blocks; all movement modes are in the model and
  generic reference view. Presentation remains D&D Beyond-style.

Evidence: native6.1.2 AttributesFields.prepareBaseArmorClass/prepareArmorClass/
prepareRace/prepareMovement, MovementField, ACFormulasField, magicAvailable and
CONFIG.armorClasses/armorTypes/movementUnits. Sources inspected locally. No
conditions, effect application, cover, encumbrance or transformation semantics
are claimed. Concealed armor and unresolved formulas stay pending; unknown unit
conversion blocks only calculations that need that conversion. Species ambiguity
does not override a recorded actor speed. Legacy AC configuration needs normalization.

One composed domain test covers armor/shields, caps, attunement, formula
eligibility, overrides, species speed inheritance, metric reduction, localized
unknowns and source preservation. No live actor mutations or native parity claim.

## Class casting landmark — November 28

The user redirected the next step from rest to the primary class/species mapping
work. No rest implementation changed. Action reconstruction stays deferred while
shared data/rule coverage is completed.

- [x] Declarative ordinary-slot and Pact Magic tables with shared progression
  metadata for full, half, third, artificer and pact progression.
- [x] Exact class/subclass identifier selection; casting subclass replaces the
  parent configuration. Ambiguity/unknown progressions remain explicit.
- [x] Independent slot pools, edition-dependent half-caster rounding and the
  native single-class exception. Current counters and slot overrides are retained.
- [x] Base per-class melee/ranged spell attack, save DC and preparation limit
  from shared ability/proficiency/formula bindings; no named-class mechanic inference.
- [x] Existing Spells tab consumes generated sections through the compact generic
  row renderer. Spell documents additionally show their stored method/source/state.

Native6.1.2 evidence: CONFIG.SPELL_SLOT_TABLE/pactCastingProgression/spellcasting;
SlotSpellcasting.computeProgression, SingleLevelSpellcasting.prepareSlots,
MultiLevelSpellcasting.prepareSlots, Item5e.spellcasting/class/subclass,
SpellcastingField.prepareData, CommonTemplate.prepareAbilities and legacy settings.
All20 slot rows and8 Pact breakpoints directly compared with installed native
source. One composed domain suite covers separate pools, subclass replacement,
edition-sensitive multiclass rounding, formula dependencies, overrides and source
preservation. Catalog/contribution/check regressions and explicit398-file module
typing pass. Synthetic desktop/mobile navigation and the Spells tab pass at
360/820/1280px, using host-served CSS. No live document mutations or full CI run.

Remaining: prepared spell ownership/counting, spell-specific casting contexts,
effective effects/conditions/applied rules and custom native hooks. No spell or
rest action has been enabled. These are base projections, not native parity or
operator acceptance. Next remains class/species mappings and shared composition.

## Species senses and recorded traits — November28

- [x] Actor sense overrides with species null-range fallback, explicit zero,
  species/actor special descriptions and recorded distance units.
- [x] Recorded armor/weapon training, languages/communication, damage traits with
  physical bypass qualifiers, condition immunities and damage-adjustment expressions.
- [x] Reuse label registries and generic row renderer in the existing sheet blocks.

Native6.1.2 references: SensesField and AttributesFields.prepareRace; TraitsField
schema and language/defense presentation. This is source trait inspection, not
normalized effective damage application or effect-derived defenses. Recorded
advancement grants are not replayed. Unknown label keys stay visible as source IDs.
One domain suite verifies sense inheritance/zero, ambiguous species isolation,
custom labels, physical bypasses and immutability. Catalog regression and explicit
400-file typing pass. Initial test expected string zero without units; corrected
to numeric zero, as required by the existing model contract. No live mutations.

## Spell origins and preparation — November28

- [x] Resolve typed/untyped sourceItem identifiers and recorded advancement roots
  through features and subclasses to the owning class. Species links stay classless.
- [x] Select explicit spell ability, selected class/subclass ability, actor setting
  or native INT default, with shared base attack/DC calculations.
- [x] Count prepared leveled class spells, excluding cantrips, always-prepared and
  innate/at-will/ritual spells. Unresolved ownership stays pending for counts but
  does not invalidate an explicit independent spell ability.
- [x] Compute casting once per character and attach generated spell cells through
  the existing generic renderer, without new per-spell UI rule branches.

Native6.1.2: IdentifiedItemsMap, ItemDataModel.getClassIdentifier, Item5e.spellcasting,
SpellData.availableAbilities/_typeAbilityMod/countsPrepared/prepareFinalData. No
same-name matching, extra content fetch, grant replay or live mutation. Focused
ownership/casting tests and401-file typing pass. Full CI/native character parity
not claimed. Activity-specific overrides and effects remain to be composed.

## Shared activity and resource previews — November28

- [x] Activity activation inheritance, own-use pools and recovery schedules.
- [x] Exact owned-ID/source-UUID/identifier resource links, with ambiguity isolated.
- [x] Save/check DCs using native activity ability context and base formula bindings.
- [x] Unscaled damage/healing/utility expressions, reusing the existing pure builder.
- [x] Generic Actions-tab readout; no per-feature presentation rules or execution.

Native6.1.2 references: BaseActivityData, SaveData, CheckData, UsesField and
DamageData. Compared base automatic/custom damage assembly with the existing
MIT-derived6.0.6 helper; the reused behavior remains consistent. Actor casting
fallback and spell available-ability selection are distinct from SpellData's
INT fallback and are mapped separately. Resource costs describe configuration,
not affordability or an executable action.

One composed Fighter/Wizard/species-feature suite covers resources, ownership,
save DCs, formulas, unknown references and source immutability. Contribution,
casting, spell-ownership and catalog regressions pass; explicit404-file typing
passes. Combined synthetic browser checks at360/820/1280px pass with host-served
CSS, no horizontal overflow/errors; desktop result visually reviewed. Earlier
species and spell landmarks are included in this combined rendering review.
No native actor mutations, runtime browser dependency or Core contract changes.

Remaining shared work: effective effects/conditions/applied-rule composition,
activity visibility/scaling/attack totals and authoritative execution. Rest stays
deferred. No full CI or native calculated-character parity is claimed.

## Effect source planning — November28

- [x] Normalize Foundry14 system.changes and legacy changes without duplicates;
  preserve operation, phase, priority, predicates and replacement context.
- [x] Base eligibility separates disabled, nontransfer, activity/rider templates,
  item enchantments, equipment/attunement suppression and recorded immunity.
- [x] Base antimagic suppresses magical candidates; unresolved time/predicates
  remain local pending dependencies. Prepared-looking source flags are not trusted.
- [x] Conditions block renders recorded statuses and eligibility through the shared
  model; concealed/dependent effects do not disclose names or change targets.

Native references: Foundry14 BaseActiveEffect migration, ActiveEffect.active and
Actor.allApplicableEffects; D&D6.1.2 ActiveEffect5e, ActiveEffectDataModel,
BaseEffectData, ConditionData and Item5e.areEffectsSuppressed. Reused existing pure
constant-filter and item eligibility helpers, without their old global admission
gates. No changes applied to character totals yet. Full predicate/phase ordering,
time context and effect-derived suppression remain separate follow-up work.
Composed effect-plan, health/effect and catalog tests pass. No actor writes.

## Initial numeric composition — November28

- [x] Shared operations table: multiply, add/subtract, downgrade/upgrade and override.
- [x] Native default priorities and stable ties; explicit priorities preserved.
- [x] Numeric schema-family constraints for ability scores/save training and
  skill/tool training, including integer rounding and half-step clamping.
- [x] D&D bounded add/subtract and phase-entry numeric source references.
- [x] Intermediate results and contributing effects in the existing Extras view;
  unsupported targets/predicates remain pending without invalidating base stats.

References: Foundry14 Actor.applyActiveEffects, ACTIVE_EFFECT_CHANGE_TYPES and
NumberField cleaning; D&D6.1.2 Common/Creature schemas and
ActiveEffect5e.applyChangeField. No arbitrary expression execution or source writes.
Concealed/unreadable changes prevent a complete numeric preview; their names and
targets are not exposed. Later phases, formula/string/set changes, origin context,
dynamic predicates and dependent derived recalculation remain unimplemented.
These are initial-phase intermediates, not final values for sheet stat tiles.

The composed numeric suite covers ordering, limits, schema cleaning, snapshot
references and unrelated-target isolation. Full catalog-domain regression, typing
and combined browser verification are recorded in the current handoff; full CI
and native calculated-character acceptance remain separate.

## Mapped projection and derived recalculation — November28

- [x] Apply declared initial numeric/formula/set/flag contributions to a private
  source projection, then rebuild the shared context and derived model once.
- [x] Feed updated abilities/training/bonuses through HP, checks, AC and casting.
- [x] Keep raw actor immutable and expose unsupported rules as calculation details.
- [x] Use calculated model states; preserve the existing presentation layout.

One composed Wizard test verifies CON-to-HP, DEX-to-AC, INT-to-casting, save
training, Observant and language effects together. Catalog-domain suites and
411-file typing passed. Numeric preview assertions were updated deliberately:
initial mapped results now feed the sheet, while unsupported final changes remain
reported. This supersedes the prior intermediate-only staging. Full conditions,
later phases, dynamic predicates, item enchantments and execution remain pending.

## Condition contributions — November28

- [x] Shared status state respects source eligibility and projected immunities.
- [x]2014/2024 exhaustion and automation setting feed checks, HP and movement.
- [x] Cover, Dodge/restrained modes, Poisoned, initiative and movement restrictions.
- [x] Composed condition regression, catalog suites and413-file typing pass.

Native6.1.2 references: config.conditionEffects, settings legacy/exhaustion handlers,
Common/Creature/Attributes preparation and Actor.conditionRollReductions. Contextual
attack conditions, damage application and final effects remain separate work.

## Shared check controls — November28

- [x] Owner controls for ability/save/skill/tool/initiative rolls on both layouts.
- [x] Shared mode/bound formula compiler and current-server descriptor resolution.
- [x] Existing roll modal, public SDK callbacks and host chat/audience routing.
- [x] Composed action regression rejects caller formulas and observes changed stats.

415-file typing passed; synthetic browser verifies modal submission and layouts at
360/820/1280px. A transient host CSS500 was the local watcher restarting; retry
passed. No native actor/chat mutation was used. Full native acceptance outstanding.

## Activity and resource checkpoint — November28

- [x] Default weapon/spell attacks, training, finesse, magic and condition bonuses.
- [x] Damage/healing/utility roll descriptors and basic cantrip scaling.
- [x] Shared source edits, current/temporary HP, slot/use counters and inventory.
- [x] Sanitized descriptions and artwork; existing Beyond composition retained.

421-file typing and all catalog-domain suites pass. Synthetic browser verifies
check/healing callbacks, HP edit and360/820/1280 layouts; desktop reviewed. No
live Actor/chat mutation. Saved native6.1.2 source capture exposed old AC/movement
shapes still used by existing characters: next checkpoint must normalize those
shapes centrally and support native Boolean/mode effects. Fixture success is not
actual-character acceptance or proof of80% completion.

## Normalization checkpoint verification — November28

- Full offline regression:9 tooling suites and107 module suites passed.
- Explicit425-file module typecheck passed. Focused shared initiative and source
  normalization regressions passed after the final changes.
- Saved-source comparison:34/34 core values matched for each of Krusky/Zanna.
- Saved Krusky rendering:1280/820/360px without overflow or browser errors.
  No live Actor, chat or resource mutations; captured artwork was network-blocked.
- Current README, architecture, ADR0004, rules guide and agent guidance reconciled.
  Core API/SDK/authoring/manifest/UI guides and release requirements are unaffected.

The following presentation checkpoint compacts Actions using model summary hints:
rolls, DCs and editable counters remain visible, other details expand on demand.
Card widths now fill their column. Focused catalog/activity tests,425-file typing
and synthetic roll/edit/navigation checks at360/820/1280 passed; saved Krusky
rendering was visually reviewed. Actual local player acceptance remains outstanding.

Contract/import/CSS checks and isolated distribution packaging passed with the
local Core0.22.4 toolchain. No remote CI or pinned0.19.3 CI-toolchain run is claimed.
No release metadata changed.

## Session calculation checkpoint — November28

Shared death/concentration roll descriptors, native death-save eligibility, manual
success/failure counters and per-class hit-dice remaining controls are implemented.
Inventory maps expose properties, attunement and prices. Obsolete broad stubs were
removed where shared calculations already exist; real execution gaps remain.
Native references:6.1.2 Actor5e.rollDeathSave/rollConcentration/#rollD20Test and
AttributesFields.prepareConcentration. Composed regression verifies bonuses,
eligibility, bounded edits and source preservation; renderer regression passes.
Death outcomes, concentration removal, hit-die healing and rest are not automated.

Physical mapping includes nested/weightless containers, currency and native unit
conversion, STR/size/Powerful Build thresholds, and mapped capacity bonuses. Source
references:6.1.2 PhysicalItem, ContainerData, CurrencyTemplate and
AttributesFields.prepareEncumbrance. Container cycles remain pending. No condition
creation or item movement is automated. Focused composed session/physical/catalog
suites and429-file typing pass. No live writes or new public SDK contract.

## Shared scaling checkpoint — November28

- Class dice scales (e.g. owned Sneak Attack progression) bind to activity formulas.
- Spell damage/healing offers explicit base-through9 cast-level formula choices.
  Slots/affordability and spending remain separate; these are roll choices only.
- Whole/half die scaling and ordinary custom numeric/dice terms follow native
  DamageField.scaledFormula and Roll.alter term semantics. Unknown custom syntax
  remains unavailable. Server resolves allowlisted choice from current model.
- Composed regression covers cast levels, invalid choices, scale inheritance and
  custom terms. No new SDK capability or live source mutation.

## Shared recovery checkpoint — November28

Native6.1.2 Actor5e rest methods, HitDice.createHitDiceUpdates, UsesField and
CalendarSetting.manualRecovery supply one pure recovery plan. Shared validated
world options now feed both preparation and actions. Short/long rest defaults,
2014 half/2024 full hit-die recovery (largest first), Pact/ordinary slots, HP,
exhaustion and constant use recovery are mapped. Period ordering matches native
daily → long → short selection. No runtime browser or Core contract is added.

The actual sheet offers a themed review/apply dialog. The existing command journal
checks current owner/world/source, records exact acknowledgements, reads back each
step, and stops on partial/uncertain outcomes. It does not provide cross-client
transactions. The user must inspect uncertain outcomes before another recovery.

Explicit exceptions: dice-based or gritty multi-day formula recovery, missing
calendar settings, uncalculated effect-dependent capacities, automatic effect
expiry/destruction, hit-die healing and native hooks/time advancement. This is a
completed-rest recovery utility, not a simulation of rest eligibility or duration.

Composed regression covers edition, recovery ordering, manual/calendar exclusions,
source immutability, ownership, changed-source rejection and lost-ack/replay safety.
No live Actor mutations or new native acceptance claimed.

## Critical damage checkpoint — November28

Shared attack-damage descriptors now offer normal/critical rolls alongside spell
cast levels. Native6.1.2 DamageRoll term behavior, AttackData melee bonus dice and
activity bonus damage are mapped for additive plain dice/numeric expressions.
World criticalDamageModifiers/criticalDamageMaxDice remain authoritative; missing
settings or complex arithmetic leave critical unavailable without losing the
ordinary roll. Healing and save-only damage do not gain critical choices.
Focused arithmetic/composed tests cover ordinary, numeric, maximized, extra-die,
extra-damage and upcast variants, plus rejected caller modes. No target effects or
resource consumption are implied by rolling.

Recovery scope correction: an unresolved item-only enchantment no longer blocks
unrelated character HP/slot recovery; that item’s own recovery remains explicit.


## Coordinated resource checkpoint — November28

Native6.1.2 ConsumptionTargetData, ActivityMixin._prepareUsageUpdates, SpellData
and limitedUsePeriods supply the shared planner. Item/activity uses, exact owned
links, materials, hit dice, allowlisted Actor counters and ordinary/Pact slots
produce one server-owned review. Duplicate costs aggregate before affordability
checks. One unresolved cost prevents all writes. Auto-destroy stacks decrement;
the final item is explicitly listed for deletion. Empty native casting methods do
not invent slot costs. Linked pool formulas use the linked item's own context.

Activity cards offer Spend resources and retain status across modal closure.
The existing journal provides caller/world/owner/source checks, acknowledged
writes/readback and no automatic replay after partial or uncertain outcomes.
Rest uses the same driver/lifecycle. It is not a cross-client transaction or full
native activity-use implementation; rolling remains separate. No new SDK contract.

Manual exceptions: dice/negative costs, complex scaled linked costs, linked
cast/forward activities, combat-only uses, action-economy costs, target effects,
concentration application and native use hooks. User-deferred SDK/time work stays
explicit. Final sheet styling against main is deferred until primary mapping ends.

Verification:9 tooling and112 module suites passed,444-file explicit typing
passed, and isolated packaging/import/navigation/world-state/CSS checks passed
using local Core0.22.4. Actual renderer fixtures at360/820/1280 cover review,
close/reopen/status/confirm and rest regression. No live actor, inventory or chat
writes and no new native/operator acceptance are claimed.


### Upcast cost follow-up

Ordinary additive numeric consumption scaling now follows native6.1.2
ConsumptionTargetData._resolveScaledRoll: scale amount or target slot level,
with optional per-step additive formula. Affordability includes all scaled costs
before the journal receives a plan. This is shared rules-only work; no UI formula
logic or SDK extension. Complex terms/dice remain manual rather than multiplying
an arbitrary expression's result. Focused composed consumption regression and
explicit module typing pass; no additional live mutation or native acceptance.


## D20 mechanics checkpoint — November28

Shared catalog rolls now map proficiency dice, native floor/ceil half proficiency,
Halfling Lucky, Reliable Talent bounds after die selection, and eligible Elven
Accuracy. Native6.1.2 Proficiency/D20Die/D20Roll supply formulas; existing host
notation handles them without SDK changes. Flat displayed and passive values do
not acquire rolled proficiency. Fractional dice counts and formula-only bounded
initiative HUD remain explicit limitations. Legacy qualification code is retained
outside the catalog path.

Composed checks/attacks/session regressions and existing host formula validation
pass; no live rolls or actor writes. User deferred spending-flow simplification
until coverage work is finished; continue checkpoints without repeated approval.


## Weapon modes checkpoint — November28

Native6.1.2 WeaponData.attackModes and AttackData damage rules now supply shared
one/two-handed, versatile, offhand, thrown and thrown-offhand choices. Thrown
attacks use ranged scopes with the weapon's selected ability; offhand omits only
automatically added positive ability damage. Versatile damage uses its own source
or native next-die fallback. Critical mode composes with each selected mode.
Eligible choices come from properties/flags, never names. Generic roll dialogs
render model choices; the server resolves the selected variant again.

Focused composed weapon/control/attack tests and explicit module typing pass.
Ammunition and target-dependent mechanics remain separate unfinished work.

## Hit-die recovery landmark — November28

- [x] Shared native-edition die/Constitution formula and healing adjustments.
- [x] One-click class die spending and capped HP recovery through existing SDK/journal.
- [x] Recovery from zero clears death counters; temporary HP remains unchanged.
- [x] Focused arithmetic, acknowledgement loss, repeated-operation and ownership checks pass.

Native reference:6.1.2 Actor5e.rollHitDie/calculateDamage and AttributesFields.preUpdateHP.
No real actor was modified. Native hooks, rest expiry and automatic condition updates
remain manual; this is not operator acceptance. No SDK/compatibility changes.

## Ammunition landmark — November28

- [x] Matching owned, identified and available ammunition by native subtype.
- [x] Shared weapon setup choices for attack/damage, including magic bonuses,
  additional damage and replacement damage with critical variants.
- [x] Explicit quantity spending through the existing activity-cost plan, including
  thrown weapons, returning properties, depletion and combined-cost affordability.
- [x] Focused composed cases preserve source and reject unresolved ammunition effects.

Reference:6.1.2 WeaponData.ammunitionOptions, AttackData.getAttackData/_getDamageParts/
_processDamagePart and AttackActivity.rollAttack. Rolling remains separate from
spending. No native last-attack flags, target damage properties or use hooks are
written. Unidentified ammunition mechanics stay concealed. The generic UI renders
shared choices; there is no independent UI rule implementation.

The final renderer check passes on plain local-network HTTP as well as HTTPS;
operation IDs use Web Crypto random bytes without the HTTPS-only UUID API.
Interrupted hit-die status remains available when HP is full or the die pool is
empty. Phone/tablet/desktop verification used mocked SDK responses, not live writes.

## Death-save outcome landmark — November29

- [x] Shared6.1.2 applyDeathSaveResult mapping: ordinary success/failure, natural1,
  natural20 and third success, preserving native success-first evaluation.
- [x] Existing roll dialog now applies outcomes through caller-bound SDK/journal.
- [x] Kept d20 extraction ignores discarded/rerolled/proficiency dice. Missing
  structured acknowledgement never guesses a natural result or rerolls.
- [x] Focused outcome/visibility/ownership/source-change/replay tests and renderer
  checks at360/820/1280 passed; no live Actor/chat writes.

Native reference:Actor5e.rollDeathSave, AttributesFields.applyDeathSaveResult,
D20Die critical getters. Foundry's rollConcentration itself only rolls; automatic
concentration cleanup, downed condition updates, native hooks and message delta
undo are separate. User's SDK/time-context deferral remains in effect.

## November29 — shared health outcomes

- [x] Kept-d20 death saves update counters, stabilize or restore1HP using native
  outcome ordering. SDK chat visibility remains authoritative.
- [x] Owner-entered damage/healing applies typed defenses, shared adjustment
  budgets, physical bypasses, petrification, thresholds, HP caps and temporary HP.
- [x] Inspection and hit-die healing use the same defense normalization. Healing
  from zero clears death counters, including long-rest recovery.
- [x] Immediate operations retain scoped references; repeated/uncertain requests
  do not replay. Immune/full-HP events confirm without redundant document writes.
- [x] Focused shared-rule and command tests cover outcomes, mixed damage, defenses,
  source preservation, ownership and lost acknowledgements. Actual sheet fixtures
  pass360/820/1280 with mocked SDK operations; the phone render was inspected.

Reference: native D&D6.1.2 Actor5e.calculateDamage/applyDamage,
TraitsFields.prepareResistImmune and AttributesFields.applyDeathSaveResult/preUpdateHP.
Custom defense prose, unresolved effects, maximum-HP damage, originating-target
flags, concentration cleanup, death failures from damage, massive damage, downed
conditions and native hooks remain manual. No live Actor/resource/chat mutation
or new native acceptance is claimed.

## November29 — container inventory mapping

- [x] One physical-tree evaluation supplies carried totals and inventory container
  cells: nested quantities, contents weight, capacity and capped usage percentage.
- [x] Native count precedence, capacity-unit conversion, weightless carrying and
  private legacy capacity/quantity normalization are mapped. Over-capacity amounts
  remain visible. Hidden contents and invalid graphs are not guessed.
- [x] Focused physical, source-normalization and catalog checks cover nested bags,
  count/weight priorities, source preservation and hidden content.

Reference: native6.1.2 ContainerData contentsCount/contentsWeight/computeCapacity
and capacity/quantity migrations. Volume does not determine native capacity.
These are read models; moving items, enforcing limits and automatic encumbrance
conditions remain unfinished. No UI-specific calculation or document write added.

## November29 — rolled rest recovery

- [x] Rest preview lists item/activity dice formulas with resolved actor/item/scale
  references. Existing shared arithmetic/dice grammar bounds execution.
- [x] Apply rolls once via SDK before document recovery, clamps spent uses, retains
  totals and reports updated uses. Zero recovery needs no redundant Item update.
- [x] Confirmed or uncertain operations never replay their rolls. Source/owner
  changes still stop remaining writes through the existing command journal.
- [x] Focused recovery, activity, controls and scaling suites pass; explicit467-file
  typing and actual renderer360/820/1280 checks pass with mocked SDK operations.

Reference: native6.1.2 UsesField.recoverUses. Gritty multi-day formulas, formulas
outside the supported grammar, auto-destroy items, native hooks/time and effect
expiry remain manual. The existing rest review is reused without another prompt.
No live rest/resource acceptance or native hook parity is claimed.

## November29 — initial effect predicates

- [x] Catalog effect eligibility and numeric/formula/Set/mode changes reuse the
  existing qualified predicate evaluator over the pre-initial scalar/Set snapshot.
- [x] Ability scores, class-derived level/proficiency and recorded trait membership
  resolve without a native client. Earlier changes do not contaminate predicates
  in the same phase; unknown branches remain explicit even in boolean combinations.
- [x] Focused effect-plan, numeric, projection and predicate integration tests pass.

Native6.1.2 Actor5e.applyActiveEffects and ActiveEffect5e.shouldApplyChange retain
this phase-entry contract. Existing qualified initial-field/filter primitives are
reused, not replaced by another parser. Target/origin/time and later derived
snapshots, dynamic roll rules and later application phases remain unfinished.

## November29 — shared scalar and trait effects

- [x] Native initial HP maximum/adjustment/threshold, AC overrides/cover, movement
  multiplier, sense ranges and attunement/concentration limits share
  schema defaults, cleaning and ordered numeric operations. Nullable values accept
  explicit overrides; unknown nullable arithmetic remains pending.
- [x] Set changes parse native JSON arrays, preserve priority and support negative
  member removal. Damage bypasses/reductions and literal custom trait text reach
  the same projected character used by inspection and health application.
- [x] Non-persisted AC bonus/minimum/cover and movement multiplier are initialized
  before effects, preventing stale prepared totals from being counted again.
- [x] Composed regressions cover HP, AC, DEX saves, movement, senses, languages,
  damage resistance/bypasses and immutable source. Focused effects/normalization
  suites and explicit module typing pass.

Reference: native6.1.2 AttributesFields, SensesField, MovementField,
ActiveEffect5e._applyChangeAdd and existing qualified formula/trait-string helpers.
Later phases, origin replacements and dynamic roll registrations remain unfinished.
No new native comparison, live writes or SDK change is claimed.

## November29 — configured D20 rules

- [x] Shared initial actor/transfer registrations feed ability, skill/tool, passive,
  initiative, saving throw and attack builders. The existing pure AppliedRules
  interpreter supplies numeric bonuses, advantage counts/suppression and bounds.
- [x] Change predicates use configured ability/type/training/skill/tool inputs.
  Effect predicates re-evaluate against fresh roll data. Concentration/death keep
  distinct roll types; flat attacks omit additive rules; fixed initiative uses its
  own passive mode. Unknown categories/predicates do not become a zero bonus.
- [x] Composed fixtures verify totals, mode cancellation/suppression, minimum dice,
  fresh predicates, source preservation and locally unavailable rules. Existing
  shared check/attack/session and AppliedRules suites pass; explicit typing passes.
- [x] Current code still matches all34 saved core values for each of Krusky and
  Zanna against the November27 native6.1.2 snapshot. This is a replay of retained
  evidence, not a new live capture. Zanna's timed enchantment remains unresolved.

Reference: native6.1.2 AppliedRules.collect/filterWith,
D20RollModificationField.combineFields, CommonTemplate/CreatureTemplate check
preparation and Actor5e/AttackActivity roll builders. No UI field-specific rules.
Initial exhaustion scalar mapping was withdrawn on review: native derived
preparation replaces it from the exhaustion effect. Existing condition-based
exhaustion remains mapped; a raw initial scalar cannot claim to change it.
Later-phase registration, item-local rules, dice-valued bonuses, damage/healing
rules, richer predicates and native use hooks remain unfinished. No live mutation
or new native/operator acceptance is claimed.

## November29 — direct roll targets and progress labels

- [x] Initial effects can override global check/save/skill/tool training and scoped
  D20 minimum/maximum values. Native schema bounds/choices apply; malformed choices
  remain explicit. Non-persisted global training starts from zero, never a cached
  source value. The same checks, passives and roll descriptors consume the result.
- [x] Composed checks cover global half training, skill expertise, tool/save
  training, combined die limits, source preservation and invalid choices.
- [x] Removed the completed species trait-composition placeholder and corrected
  outdated feature, inventory, spell and recovery messages. Remaining placeholders
  describe manual targeting/use effects and advanced recovery, not work now done.

Reference: native6.1.2 CreatureTemplate.defineSchema and
D20RollModificationField. Focused roll-target, check, conditional-rule and
normalization tests plus explicit module typing pass. No new renderer layout or
SDK contract. This supplements the configured-roll checkpoint; it is not a
claim that arbitrary dynamic predicates or later phases are complete.

## November29 — subclass and background presentation maps

- [x] Subclasses now show their owning class, casting configuration, exact grants,
  recorded choices and feature resources. Backgrounds show edition, grants,
  choices and resources using the existing shared operations.
- [x] One class-owner map supplies subclass presentation, linked feature scales
  and spell origin resolution. Renamed documents retain identifier-based links;
  missing/duplicate class matches remain explicit.
- [x] Composed fixtures verify multiclass ownership, grant deduplication, resource
  counts, recorded ASI/trait choices, hidden feature privacy and immutable source.
  Existing casting, spell ownership and catalog renderer suites pass.

Reference: native6.1.2 SubclassData, BackgroundData, AdvancementTemplate and
Item5e.class. The persisted results of advancement are displayed, never applied
again. Character creation/level-up choice execution is still outside this pass.

### Verification for this continuation

The existing offline suite passed9 tooling/121 module suites at the conditional
roll checkpoint. Subsequent direct roll-target and origin maps passed focused
checks/casting/normalization/catalog-renderer coverage. Final explicit typing
covers474 module files. Package/boundary verification uses isolated temporary
output; no default Core startup, live character/resource/chat writes, public
contract changes or native acceptance are claimed. Retained native core-value
comparisons continue to match34/34 for each of the two captured characters.

### Owned inventory movement — November29

Shared containment choices feed the inventory dialog and server-recomputed move
plan. Physical items move between owned containers or direct carrying; descendants
move with their parent. Cyclic destinations, missing/duplicate identities and
concealed containers/contents are excluded. No arbitrary paths come from the UI.
The journal checks current ownership/source state and prevents uncertain-write replay.

Native6.1.2 ContainerData.computeCapacity reports usage, not an enforced limit.
The previous “limit enforcement” task was an incorrect assumption; usage remains
advisory. Native Actor5e.updateEncumbrance creates the fixed
ActiveEffect5e.ID.ENCUMBERED with keepId:true. Public SDK effects.create accepts
access/minOwnership only and dispatches no keepId option. Creating a random-ID
duplicate would conflict with native lifecycle. Automatic encumbrance effect
creation therefore joins the explicitly deferred SDK work; no private transport
or alternate effect identity was added. Existing conditions still affect totals.

Focused containment/journal tests and shared catalog/modal SSR pass. Native
operator acceptance remains separate. No live Actor changes or Core edits.

### Random/scaled costs — November29

Native6.1.2 ConsumptionTargetData._resolveScaledRoll alters each top-level dice or
numeric term; it does not multiply an entire expression. The shared interpreter
now preserves arithmetic/groups while binding references, including deterministic
gritty recovery formulas. Bounded ordinary dice costs are reviewed, rolled once
and then resolved together with fixed costs and the casting slot. No resources
are written unless the whole bill is affordable. Each write retains the existing
source/owner/context check and readback; a lost roll acknowledgement also fences
replay. Negative/fractional results are rejected without spending.

Focused checks cover aggregate random costs against one pool, unaffordable/negative
results, unknown roll responses, source changes between rolling and spending,
scaling, ammunition and recovery. Explicit486-file typing passes. No new Core
contract, native hooks or live mutation is claimed.

### Item predicate/phase completion — November29

Native6.1.2 Item5e.applyActiveEffects passes each change's own phase and sorts all
item changes globally, unlike Actor preparation. The shared item evaluator now
composes initial/final item changes in that single pass, including registered roll
rules, and uses qualified item/sourceItem fields for scalar/Set predicates.
Configured roll leaves stay deferred until attack/damage construction. Tests cover
matching/excluded/unknown conditions, cross-item isolation, initial/final item
changes, global priorities and source immutability. Actor later-phase totals,
derived item predicates and authoritative time remain distinct open boundaries.

### Maximum-HP adjustment — November29

Native6.1.2 Actor5e.calculateDamage/applyDamage supplies maximum-HP loss/restoration
semantics: separate source tempmax delta, maximum restoration also heals, temp HP
absorbs ordinary damage only, and maximum is a healing type for ALL defenses.
Shared health planning/commands/dialog now support these operations. Tests cover
combined damage/max loss, restore, immunity and bounded amounts. Current sheet
preparation handles the resulting HP display. Stale armor/movement/passive notes
were corrected to acknowledge their already-mapped effects and conditions.

The previous “special health outcomes” queue did not distinguish native behavior
from extra automation. Native applyDamage does not automatically add death failures
from damage or resolve massive-damage outcomes; these remain manual decisions.
Combat-gated downed status and dependent concentration cleanup are real context
boundaries and are not claimed complete.

### Actor registered-rule phases — November29

Initial/final registrations are ordered by phase, then priority/source order.
The model preserves earlier cached saves, skill bonuses and passives while fresh
roll descriptors include final bonuses/modes/bounds. Final whole-effect eligibility
uses the post-initial field snapshot. The same shared check evaluator builds
both configurations; the presentation receives them, not raw formula logic.

Regressions cover a final save bonus changing the roll but not the earlier cache,
final skill bonuses leaving passives unchanged, and final eligibility changed by
an initial ability override. Existing check, initiative, session, dice and item-rule
regressions pass. General final Actor field composition remains separately open.

## Final cached numeric fields — November29

- [x] Capture final-phase entry values from shared HP, AC, check, passive and
  initiative calculations. Persisted cached values are never accepted as evidence.
- [x] Apply supported final numeric changes in native priority order, with
  phase-entry formula references and whole/per-change predicates. Unknown
  references/targets remain explicit and do not substitute zero.
- [x] Preserve cached dependency order: final HP max/tempmax does not recalculate
  effectiveMax or damage; a final check total does not change a passive or fresh
  roll. Fixed initiative score remains distinct from initiative total.
- [x] Shared health application reads current prepared HP and cached damage; rest
  reads current maximum. Source comparisons and writes remain journal-owned.

This covers health numeric fields and cached AC/check/passive/initiative outputs.
Final ability/training inputs, formula-field changes, derived-item/origin/target
predicates and transformations remain open. No Core/SDK change. Native source
reference: D&D6.1.2 Actor5e.applyActiveEffects/rollD20Test/getInitiativeRollConfig/
applyDamage, CommonTemplate.prepareAbilities, CreatureTemplate.prepareSkill,
AttributesFields.prepareHitPoints/prepareArmorClass/prepareInitiative.

Validation: one composed final-phase regression plus affected numeric/scalar,
roll-rule, health, damage and recovery suites passed; explicit module typing
passed. No live Foundry mutations or fresh native/operator acceptance claimed.

## Host summaries use the catalog — November29

- [x] Dashboard card HP, AC, level, proficiency, identity and trait/training
  summaries now format the same cells as the sheet. Missing catalog values
  cannot fall back to older prepared-looking values.
- [x] Combat HP and hit-die counters use the shared health/pool calculation.
  Hit-die totals are structured data, not parsed from a rendered string.
- [x] The older card path remains only for models without a catalog. Historical
  preparation suites now explicitly exercise that fallback; a new composed host
  regression covers the active path, poisoned older projections, multiclass hit
  dice and final numeric effects.

The catalog character view does not mount the older ItemModal/ModalHost. Its rolls
and resource operations already use shared catalog descriptors. The remaining
older callback families are retained for the older layout and noncatalog paths;
this is development-code consolidation, not data conversion or a player migration.
The old preparation still runs to supply those compatibility projections. No SDK
contract, host chrome or application version changed.

Checkpoint verification after both changes: full offline suite passed9 tooling
and129 module suites; explicit493-file module typing and isolated package/import/
style boundary checks passed. The saved November27 native comparison still matches
34/34 values for Krusky and34/34 for Zanna; the timed quarterstaff remains
unresolved. A final absent-summary guard retains unknown HUD data as unavailable
when a catalog model exists, rather than selecting an older projection; the
focused host integration check passed afterward. No fresh browser/native acceptance:
local services are listening, but the computer-use browser host was unavailable.

### Operator confirmation — November29

The user confirmed the dashboard/combat summaries show correctly after the shared
catalog integration. This closes that visual review; it does not assert complete
effect parity or acceptance of unrelated action/recovery workflows.

### Final ability/proficiency inputs — November29

Mapped final Actor ability scores/modifiers and proficiency through the common
numeric registry. One shared execution-binding overlay exposes final numbers to
fresh checks, attack/damage formulas, hit-die healing, damage adjustments and
recovery/consumption expressions. Missing references remain unavailable.
Preparation consumers retain their earlier inputs: HP/AC, passive scores, activity
DCs, resource limits, ability/save and item attack Proficiency objects. Skill/tool
rolls and Diamond Soul death saves use current proficiency. Initiative keeps its
prepared modifier/proficiency and reads current score only for the tiebreaker.

Primary source: native D&D6.1.2 Common.prepareAbilities,
Creature.prepareSkill/prepareTools, Actor rollD20Test/getInitiativeRollConfig,
Common.calculateSkillToolProficiency, Item.prepareFinalAttributes,
AttackData.getAttackData and SaveData/CheckData.prepareFinalData. No native source
is shipped or executed by the module. A composed regression covers changed and
cached values together, proficiency dice, resource spending/recovery, source
immutability and an unresolved modifier. It caught an undefined damage binding;
that path now stays unavailable. No new native/browser acceptance is claimed.

Final training/formula fields, advanced predicates/activity choices and external
Core/SDK context boundaries remain open. This checkpoint does not close ADR0004.

Verification: composed final-input and updated numeric snapshot regressions pass;
explicit494-file typing and isolated module package/boundary/build checks pass.
All130 offline module suites and9 tooling suites pass across the original run
and a resumed run after updating the obsolete final-score expectation. Saved
November27 native snapshots remain Krusky34/34 and Zanna34/34; Zanna's timed
quarterstaff still requires external time context. Local guide links and diff
whitespace checks pass. No Core/SDK changes, live writes or release changes.

### Initial proficiency integration — November29

Native Character.prepareBaseData assigns proficiency from class levels before
initial effects. The shared numeric composer now uses that derived starting
value, ignores persisted proficiency caches, and passes eligible initial changes
into common preparation. `@prof` and `@attributes.prof` replacement values stay
at phase entry, even if an earlier change modifies proficiency. Final Actor
proficiency then layers over the prepared bonus using the previous checkpoint's
separation. No item-name rule or repeated grant is introduced.

Extended the composed regression with a renamed mastery-style transferred item:
attuned/equipped bonuses apply once to cached saves, attacks, DCs and limits;
unattuned transfer contributes nothing. Later skill rolls use the final bonus.
Missing class context does not promote stored proficiency, and initial cross-field
references do not observe earlier changes from the same pass. Reference:
D&D6.1.2 Character.prepareBaseData and native ActiveEffect phase replacement,
with prior6.0.6 base-proficiency fixtures retained as supporting history.

Verification: all41 shared-catalog suites and explicit494-file typing passed after
this follow-up; the extended composed regression also passed after the final
resource-limit assertion. Saved native comparisons remain34/34 for both characters.
The earlier full130-suite/tooling and isolated package checks remain the preceding
checkpoint baseline. ADR0004's latest summary now reconciles completed container,
random-cost and recovery work without erasing dated history. No release metadata
or public contract changed.

### Late formulas and training — November29

Completed shared final FormulaField composition for check/save/skill/tool,
initiative, attack/damage, death/concentration bonuses and damage adjustments.
Operations compose expressions in priority order. Predicates read phase-entry
prepared data; expressions bind current values at their consuming action. The
same execution context feeds sheet descriptors and server health operations.
Invalid composition remains unavailable in its affected path, preserving unrelated
rolls and cached totals. Final formula contributions are visible in effect details.

Final numeric training includes individual save, skill/tool value and global
check/save/skill/tool coefficients. Ability/save Proficiency objects stay cached.
Skill/tool checks retain initial effectValue and recalculate with current globals;
current value separately controls Reliable Talent. Fresh proficiency also feeds
configured rule predicates and proficiency dice. The generic model distinguishes
current training from prepared roll training when they differ.

Primary evidence: D&D6.1.2 FormulaField._castChangeDelta/_applyChange methods,
Common.prepareAbilities/calculateSkillToolProficiency, Creature.prepareSkill and
prepareTools, Actor.rollSkillTool/rollD20Test/getInitiativeRollConfig,
AttackData.getAttackData and calculateDamage. No browser dependency or copied
native runtime is introduced. Two composed regressions cover these interactions,
source immutability, unknown formulas/training, phase predicates and Reliable Talent.
All43 shared-catalog suites and explicit497-file typing passed. No live actor,
resource or chat writes were performed; native/operator acceptance is not inferred.

Remaining final fields include cached-only formula targets and further numeric,
mode and collection fields. Advanced predicates, transformations, activity/use
choices and previously deferred SDK-context gaps remain open. This does not close
ADR0004 or claim whole-system rules parity. README already describes supported
effect bonuses and remains concise; no feature-list expansion is needed.

Closeout verification: isolated module package/boundary/build checks passed;
saved native snapshot replay remains Krusky34/34 and Zanna34/34 (timed quarterstaff
still unresolved). Final composed formula/training tests passed again after the
proficiency-dice assertion and a local execution-context cleanup. Guide links and
diff whitespace checks passed. No UI assets, Core/SDK contracts, version floors
or release metadata changed. ADR0004 remains Accepted, not completed.

### Late roll modes and limits — November29

Final advantage/disadvantage contributions now clone the qualified initial counts
instead of reconstructing them from a resolved mode. Cross-scope suppression and
ordered overrides remain intact. Nullable d20 bounds support explicit overrides
and mapped arithmetic; unresolved values disable only their affected rolls. The
shared execution projection feeds checks, attacks, initiative and health saves,
while passive scores and fixed initiative retain their prepared values. No UI
calculation, host contract or runtime dependency was added.

Reference: D&D6.1.2 AdvantageModeField, D20RollModificationField, Actor rollSkillTool,
rollD20Test and getInitiativeRollConfig. One composed regression checks counts
across phases, scoped suppression, nullable defaults, phase-entry predicates, all
roll consumers, unknown input and source preservation. All44 catalog suites and
explicit500-file typing pass. This is offline evidence, not native/operator
acceptance. Remaining collection fields, cached-only formulas, advanced predicates
and activity choices are still separate from deferred SDK-context gaps.

### Alternate skill/tool abilities — November29

Skill and tool checks now publish six ability profiles through the existing generic
roll-choice contract. One builder recomputes current modifiers, proficiency,
ability scopes, AppliedRules predicates, mode counts and die limits. The default
recorded ability, cached totals and passive values remain unchanged. Missing
profiles are disabled; a known alternative can still be selected. Dialog/chat
labels identify the chosen ability. The server consumes only choices present in
its current model and rejects caller formulas or unsupported combined checks.

Reference: native6.1.2 Actor.rollSkillTool/_buildSkillToolConfig and
Common.calculateSkillToolProficiency. The composed regression covers legacy
Remarkable Athlete, Tool Expertise, Reliable Talent, late ability effects,
conditional rules, proficiency dice and source preservation. All45 catalog suites
and explicit501-file typing pass. Saved November27 native comparisons remain
Krusky34/34 and Zanna34/34; the timed quarterstaff remains unresolved. This is not
fresh native/operator acceptance. No public contract, version or floor changed.

Before visual recovery, keep the remaining mechanics distinguished:

- **Module work:** combined skill/tool and travel-pace choices; remaining final
  collections and cached-only formula consumers; transformation source merges;
  advanced origin/target predicates; rest-expiry dependency handling and older
  callback consolidation. They are not completed by the new ability selector.
- **External context:** timed/combat-dependent effects, automatic fixed-ID
  encumbrance effects and runtime concentration dependents retain their SDK gaps.
- **Separate scope:** creation/advancement, native browser runtime and arbitrary
  third-party scripts. No implicit resumption.

The planned visual pass compares main's sheet and modal styling while keeping
the catalog data/operations and SDK navigation. It must not reconnect older
field-by-field calculations merely to restore appearance.

Closeout: isolated package/boundary/build checks pass; local documentation links
and diff whitespace checks pass. The existing generic roll modal consumes the
new profiles without component changes. Its interactive ability selector still
needs operator review; no new browser screenshot or live roll is claimed.

### Late trait collections — November29

The module reuses its literal Set/String field adapters for final defense,
condition-immunity, language and equipment-training fields. Prepared damage sets
and petrification grants form the immutable phase-entry snapshot. Changes compose
by priority; predicates see that snapshot, not preceding final changes. Source
arrays remain untouched. Invalid operands or unavailable predicates remain visible
and prevent affected reviewed damage from silently ignoring the effect.

Reference: Foundry14.371 SetField/StringField and D&D6.1.2
TraitsFields.prepareResistImmune, CharacterData.prepareDerivedData and
Actor.applyActiveEffects. The composed regression covers normalization order,
petrification, late immunity versus existing poison, damage bypasses, literal Set
operations, phase-entry filters and source preservation. No native-client runtime
or Core/SDK changes were introduced. The catalog renderer test was aligned with
the accepted “Unavailable” label; missing training now uses its catalog explanation
rather than linking to the older diagnostics UI.

### Retained formula consumers — November29

The native6.1.2 CharacterData.prepareDerivedData and
AttributesFields.prepareMovement/prepareEncumbrance plus Common.prepareAbilities
consume these formulas before the final-effect phase. The input expressions remain
available afterward. The shared registry includes HP per-level/overall bonuses,
movement bonus, carrying threshold bonuses/multipliers and spell-DC bonus. It uses
native defaults, including multiplier one, and serves base and final references.

Final effects compose expressions by priority; current numeric bindings and known
expression dependencies resolve for new actions. Cycles, unknown references and
unsupported arithmetic stay unavailable. Prepared inputs remain separate so an
execution-context read cannot accidentally re-run capacity or DC calculation.
Effect inspection explains this distinction. AC bonus/min and movement-speed
fields have different preparation and remain unimplemented final targets.

One composed regression compares HP, movement, capacity and casting sections before
and after late effects, checks a fresh healing expression, and covers defaults,
unchanged/forward dependencies, current proficiency, cycles and source immutability.
The prior late-trait checkpoint passed46 catalog suites and503-file typing.
This checkpoint passes47 catalog suites and504-file typing. Isolated package and
public-boundary checks are recorded with the current handoff. No live Actor, chat
or resource writes and no Core/SDK changes; native/operator acceptance remains distinct.

### November29 — combined checks and remaining prepared fields

Combined skill/tool profiles use maximum training, tool expertise and native dual-training advantage, with primary check scopes preserved. Travel pace follows native6.1.2 Perception/Survival/Stealth mappings. Choices are shared by preview and server validation; unknown identities and options are rejected. Existing ability-choice regression now includes combined training and pace cancellation.

Final AC bonus/min and movement speeds compose from prepared values. AC totals and maximum speed stay cached; fresh references and speed display see final expressions. Final senses use species fallback before effects. AC calculation sets compose without rebuilding AC. The retained-formula regression covers these interactions. No native runtime comparison is claimed.

### November29 — rest expiry and dependency closeout

The rest plan selects native short/long-rest events; item effects qualify only as
applied enchantments (`type=enchantment`, `transfer=true`). It recursively reviews
stored same-character dependencies and removes children before the root effect.
Item deletion covers embedded descendants; granted activities use the SDK's item
patch API. Ownership, source fingerprints, exact receipts, partial-operation stops
and non-replay semantics are retained. Concentration, external dependents, cycles,
concealed content and malformed identities are listed for separate handling.

Native6.1.2 `ActiveEffect5e.forApplication` substitutes origin values when creating
an effect. Already-substituted literals therefore no longer require a live origin;
unresolved origin references are never rebound to the recipient. Transferred effect
predicates bind qualified item leaves against their exact owner. Common legacy
check callback names resolve catalog descriptors instead of invoking old calculations.

Evidence: composed recovery tests cover expiry graphs, dependent activity/item
removal, source conflicts, uncertain acknowledgements and duplicate execution.
Predicate/check regressions cover exact ownership, substituted/unresolved origins
and callback equivalence. Offline checks are not native/operator acceptance.

Validation for this pass: all47 catalog suites pass, with the affected recovery
suite rerun after preserving dependency order across mixed item/effect/activity
removals. Explicit506-file module typing, isolated package/boundary/build checks,
local documentation links and whitespace validation pass. No native actor writes,
chat posts, service changes or fresh live/native comparisons were performed.
README, architecture, rules guide, ADR0004 and agent guidance reflect the final
scope; Core public API/SDK/authoring guides are unaffected. Visual acceptance is
reserved for the next GUI pass.


### November30 — concentration reminders and ability choices

Shared damage planning now derives concentration DC from actual HP plus temporary
HP loss, following native6.1.2 `AttributesFields.onUpdateHP` and
`Actor5e.getConcentrationDC` (modern maximum30, legacy uncapped). It honors the
already-declared disableConcentration setting, zero limits and qualified Actor
concentration effects. Reminder details survive journal status/replay; no extra
write or effect removal occurs. Unknown applicability stays conditional.

The existing roll selector now offers all six concentration abilities; each uses
the same full save composition rather than replacing a modifier in a CON formula.
Focused session/damage tests cover edition/cap/threshold behavior, overkill,
temporary HP, maximum reductions, mode cancellation, settings and immutable input.
F7/E7 remain partial: concentration cleanup and other damage consequences are open.
No Core/SDK contract, runtime clock or native browser dependency was introduced.


### November30 — preparation scale expressions

Class preparation limits now bind qualified string-scale expressions as well as
numeric scales, using the same shared formula binder as activity/resource rules.
Unknown references and random/narrative values remain unresolved. Ordinary slots,
class/subclass ownership and earlier cached casting fields are unchanged. Removed
the unconditional obsolete casting placeholder; field-specific gaps remain.
Affected casting, spell-ownership and final-cached-formula suites pass. B7 stays
partial pending wider prepared-reference and Cast-origin qualification.


### November30 — executable dice admission and counters

A failing regression established that the module offered101d6 although the host
allows100dice per term. Roll admission now respects Core0.19.3/current0.22.4 length,
nesting and numeric-die limits, and excludes preparation-only round/modulo syntax.
Fractional native proficiency counts now emit ceil(count) integer dice, preserving
native DiceTerm iteration while avoiding the host's fractional-count rejection.
Full assembled d20 formulas pass through the same check.

Added ordered cs/cf, even/odd, df/sf and ms modifiers. Literal count targets are
required by the SDK. Min/max substitutions follow native rolled-face semantics,
including modifier ordering; critical duplication and scaling retain modifiers.
Offline comparison with the local Core evaluator:16accepted formulas,32extreme
comparisons and6rejected inputs matched. No transport, actors or chat were used;
this is evaluator evidence, not native browser acceptance. Source reference:
Foundry14.371 client/dice/terms/die.mjs and dice.mjs; D&D6.1.2 BasicRoll/DamageRoll.
All71module suites and9tooling suites pass;473-file typing passes. C8/E4 remain
partial: pools, recursive explosions and unqualified references remain open.

## Host contract adoption — December 2

ADR-0006 adopts Core0.24/module API1.8/UI3.7 requirements and direct narrative
editing, qualified dashboard conditions and opt-in declared book catalogs.
This does not change the rules-coverage percentage or claim paid-book automation.
The previous blanket SDK keep-ID/time absence is superseded by public effect
create keepId and read-only stored clock support. D&D's Prone rider and numeric
expiry remain module-owned follow-ups with their own rules/acceptance needs.
The public dependency graph is still incomplete for scene/synthetic/external
concentration cleanup. No automatic cleanup or native-client runtime is added.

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
native acceptance. See the [preset evidence](evidence/2026-12-03-cascading-condition-presets.json).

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

## December 3 — fresh content recheck and recovery inspection

[Fresh offline content evidence](evidence/2026-12-03-content-recheck.json) records
613 feature and976 equipment/spell records with no exceptions or Actor/Item
projection errors at89f5e5e. The older saved probes still contained invalid save
ability messages; the fresh runs confirm the existing normalization has removed
those. No duplicate migration was introduced. Generic manual-action notes do not
count as distinct missing calculations, and empty pools, isolated class references
and absent container contents are not demonstrated defects.

The installed Overchannel entry uses long-rest `loseAll`. Rest execution already
supports it, but the inspection summary called it unresolved. The summary now
reports loss of all uses, with a failed-before regression comparing it to the
actual spent=max recovery plan. Unknown recovery types remain pending. Arcane
Lock's numeric material cost is null in the copied source; its descriptive25+GP
text is retained without inventing a numeric input.

All84 maintained module suites and9 tooling suites pass at the preceding
implementation boundary; the recovery-summary follow-up passes its affected suite.
These are isolated regressions, not live native acceptance. The current local
Foundry world is CoC7, so it has not been changed or used for D&D writes. A switch
to D&D and a free test account were requested for the next native check.

The existing broad-family percentage is historical and is not increased by this
sweep. Conditional/prospective effect execution, concentration/external graphs,
creature transformation/summoning and host-dependent time/combat remain distinct
limits; Bastions and the earlier native-runtime experiment remain explicitly
parked. UI refinement has not started.

Final follow-up validation:540-file explicit typing, isolated contract/boundary/
CSS checks and archive compilation pass.191 local documentation links, current
JSON evidence and diff whitespace pass. Package is an unpublished test artifact:
sha256043534353f1102733672f3bf3c3d64c6fdf521bce269384d0da5c5d8b8db5775.
No application/contract version, public compatibility floor or screenshot changed.


## December 3 live confirmation checkpoint

Local Foundry14.371/D&D6.1.2 verification used three disposable characters and
read-only Krusky inspection. The running review service initially had yesterday's
isolated module copy; it was refreshed from the current module branch before
new-rule acceptance. The ordinary character's abilities, HP44/44, AC21,
proficiency3 and speed30 matched native prepared values and the visible sheet.
Its system/items/effects/flags/ownership and modification metadata were unchanged.

Live Unconscious application created the canonical Unconscious (including
Incapacitated) and independent Prone effects. Reapplication preserved identities.
The immune recipient retained a suppressed Unconscious effect, no Prone descendant
and no active statuses in native preparation. The granted timed template remained
inactive; later use retained its explicit timing limitation.

This check exposed two real confirmation defects hidden by complete-document
mock receipts: Foundry update deltas were mistaken for incomplete writes, and its
v14 `ForcedDeletion` activity marker was mistaken for a retained activity.
Shared confirmation now verifies exact IDs/changed leaves, permits omitted leaves
only when the reviewed source already has that value, and still compares full
owner-visible readback. Wrong IDs, missing changed leaves, unrelated edits and
uncertain replay remain rejected. Enchantment activation/dependency linking,
activity re-enabling and form re-enabling consume the shared update rule.

The corrected live enchantment apply/remove cycle confirmed and left zero copied
activities/effects. Form and activity re-enable also confirmed. Focused regressions
reproduced both failures before correction; the maintained84 module and9 tooling
suites pass afterward. See [native receipt evidence](evidence/2026-12-03-live-command-receipts.json).
Native prepared readback is not simultaneous browser-hook acceptance, and this
checkpoint does not promote the historical coverage percentage or close remaining
advanced rules. No Core/SDK contract or existing UI layout changed.
