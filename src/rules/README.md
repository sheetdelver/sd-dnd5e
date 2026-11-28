# Character rules catalog

`evaluateCharacter` accepts an immutable authorized Actor source and returns the
serializable `CharacterRulesModel`. The adapter publishes it as
`derived.catalogCharacter`. `CatalogView` renders groups/sections/cells without
looking at raw Actor fields or interpreting rules. Presentation preserves the
existing D&D Beyond-style composition; selecting a model cell for an ability tile
or stat block is layout, not a second rule implementation. Class/species feature
sections remain generic, so new mappings appear without feature-specific UI code.

- `classes/<identifier>` and `species/<identifier>`: named entries sharing source
  maps; add specific contributions here as they are implemented.
- `items/`: weapon, armor, equipment, consumable, tool, container and loot maps.
- `subclasses`, `backgrounds`, `feats`, `spells`, `effects`, `activities`,
  `resources`: domain foundations with explicit unfinished rules.
- `shared`: source mapping, base character fields and progression operations.

A field selects exactly one `path`, shared `operation`, or `pending` explanation.
It has a stable ID and display label. Replacing a pending field with a mapped
source/shared operation automatically updates the renderer; no new UI branch is
needed. Add formula operations as typed shared functions, never dynamic scripts.
Class and feature scale rows are generated from owned advancements and use a
shared lookup. `shared/context.ts` resolves exact owned grant/root links and
provides base formula bindings. `shared/operations.ts` interprets mapped operations
for resources, choices and previews; it reuses the existing deterministic parser.
`shared/health.ts` calculates base HP from recorded class advancements and
Constitution, or honors a stored maximum override; hit-dice pools follow class
level/additional/spent values. Missing HP choices remain pending. Ability modifiers
also enter the shared base formula context. `effects/source.ts` exposes visible
stored changes without claiming they are active or applying them to totals.
Concealed, unidentified-item and unresolved dependent effects are omitted.
`effects/plan.ts` normalizes modern/legacy changes and computes base eligibility
separately from application. Source state, changes, conditions and unsupported
dependencies share this plan. Disabled/template/unequipped/unattuned effects do
not become active merely because their source contains a change. Timed effects
need authoritative time/combat inputs; nonconstant predicates need their phase's
prepared snapshot. Conditions in the sheet are explicitly source readouts.
`effects/numeric.ts` shares arithmetic and priority ordering across declared
numeric schema families in `effects/numeric-targets.ts`. Initial-phase previews
clean values using native constraints and retain per-effect contributions.
References read the phase-entry snapshot, never the result of an earlier change
in that phase. Only mapped source-number references are supplied; origin data,
derived roll context and later phases stay pending. These previews do not replace
base fields or count as final effective totals.
`shared/checks.ts` emits check/save/skill/tool/passive sections and initiative,
using optional Core-provided rules edition for feature differences. Its cells carry
format/detail hints consumed by generic compact rows. Base flat bonuses are not
effective rolls. UI components still only render cells. Dice/usage scales preserve inherited fields.

`shared/defenses.ts` selects equipped armor/shields and declared AC formulas from
`items/armor/calculations.ts`; it composes base AC, attunement-dependent magic,
movement overrides/species fallback, bonuses and armor strength reduction. No
class/species display name grants a mechanic. Effects, conditions and encumbrance
remain outside these base results. Unknown formulas and concealed armor stay pending.

`classes/casting-progression.ts` holds ordinary/Pact slot tables and progression
rules; `shared/casting.ts` selects owned class/subclass casting configurations,
combines pools, applies edition-sensitive rounding and stored slot overrides, and
emits per-class base attacks/DCs/preparation limits. Current counters remain separate
from calculated maxima. These sections feed the existing Spells tab through the
generic renderer. Spell ownership follows typed source identifiers and advancement roots; prepared
counts exclude cantrips, always-prepared and innate spells. Ability context follows
spell overrides, linked casting configuration and native fallbacks. Effects and
activity-specific overrides remain pending; no casting/recovery action is enabled.

`shared/traits.ts` reads recorded advancement results (training, languages and
defenses) without granting them again. Senses inherit from a single owned species
only when the actor range is absent/null; explicit zero is preserved. Shared label
registries are reused, with unknown identifiers retained as source keys.

`activities/evaluate.ts` composes class/species feature and spell activity previews
from the same context: activation inheritance, uses/recovery, exact owned-resource
links, save/check DCs and unscaled damage/healing/utility expressions. Resource
summaries are shared with feature tables. The existing pure damage-source builder
is reused; its base formula assembly was checked against native6.1.2. Numeric
references are substituted without executing dice. Missing/ambiguous dependencies
affect their own cells, not the entire character. Activity ability selection uses
native spell/class context and actor casting fallback. The Actions tab renders
generated sections only; availability, scaling, consumption and execution remain
explicitly pending.

States are `source` (stored fact), `base` (calculation before effects), `pending`
(unimplemented interpretation), and `missing` (no usable source value). Preserve
zero and false. Never promote a base value to an effective total by relabeling it.
Unknown named entries use generic schema maps; names do not trigger mechanics.
Stored grants are not reapplied. Named class/species entries are not declarations
that all their features, editions or custom effects are implemented.

Source provenance and scope: [inventory](../../docs/reference/rules-catalog-6.1.2.json).
Current work: [active plan](../../docs/audits/2026-11-27-rules-catalog.md).

From the Core checkout, run the focused catalog test with:

```sh
node --import tsx data/local/modules/dnd5e/src/tests/rules-catalog.test.ts
```

The test checks the registry and one representative composed model through the
real adapter and renderer. It does not establish complete native rule parity.

## Mapped effect projection — November28

The evaluator now builds a private actor projection before deriving the shared
model. Mapped initial numeric effects, formula bonuses, trait sets and supported
boolean feature flags feed checks, HP, AC, casting and resource calculations.
`effects/project.ts` uses declared target families and shared operations; it never
writes calculated data to Foundry. The renderer receives calculated cells and
pending-rule explanations, with no raw-field interpretation. This supersedes the
earlier preview-only staging above. Unmapped phases, item enchantments, dynamic
predicates and conditions remain explicit gaps; calculated does not imply full
native preparation parity. Original source remains available for effect inspection.

## Shared conditions — November28

Mapped active statuses now contribute to checks/passives, casting attack bonuses,
cover AC/Dexterity saves and movement. Exhaustion uses the world rules edition and
automation setting, including legacy half maximum HP. Advantage/disadvantage cancel
across source and condition contributions. Missing settings or timed applicability
remain visible in calculation details. These calculations do not apply damage or
execute contextual attack rules. Raw source and condition documents remain unchanged.
