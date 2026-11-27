# D&D table-readiness audit and recovery plan

**Date:** 2026-11-26  
**Status:** Plan accepted; T1 repair in progress. Actual-host acceptance pending.  
**Decision:** [ADR-0003](../adr/0003-table-ready-recovery.md)

## Conclusion

D&D is not table-ready. The immediate obstacles are incomplete ordinary actions,
broad availability dependencies and an unresolved real-sheet integration failure.
The existing preparation work is useful but does not compensate for missing play.
Stop the field-by-field implementation queue. Deliver a working existing character
before expanding the interpreter or implementing character creation.

The user's report that the current module is unusable is the product acceptance
state. This audit does not overturn it with passing fixtures. Preserve existing
work; discard the old queue as the execution plan, not source/history by guesswork.

## Evidence and limits

Reviewed module commit `6b86c1c` on `feat/adr-0001-character-lifecycle`, module0.4.1,
and current Core0.22.4 public SDK/hosting code. Native semantics still use the
6.0.6 reference. The installed D&D version/rules and the actual failing character
payload were not captured in this pass. No live Foundry access, writes, services,
full-suite runs or native-runtime experiment occurred.

Inspected adapter/context/preparation, UI layouts/controls, module routes, command
journal, test selection/browser seams, CI and the earlier DD-QA07 report. One
small offline probe exercised the existing seven-source corpus through the actual
adapter. [Portable observations](evidence/2026-11-26-table-readiness.json) contain
only synthetic fixture results; they are not native or authenticated UI evidence.

That probe preserves source and Item counts in every case. The martial fixture
produces level1/HP7 and a check formula. The caster produces level5 but unavailable
HP. No fixture has a selected species. Item-roll resolution is null throughout;
casting is explicitly unimplemented. This explains why a narrow smoke test can
pass without meeting the user's everyday needs. It does not diagnose Krusky's
actual missing data or prove Core is dropping Items.

T1 follow-up: after the user-authorized local update, native source reads confirm
Foundry14.371, D&D6.1.2 and modern rules. The affected Paladin has52 owned Items;
all52 survive the actual module adapter, and its exact owned species resolves.
Core's world-context service supplies the captured settings to this diagnostic.
Level, HP and AC become unavailable inside module preparation. This reproduces
the broad restriction without assuming a transport or missing-Item defect.
It does not yet verify the authenticated HTTP/rendered sheet path.

Two narrow corrections are implemented: empty legacy effect `riders.statuses`
metadata (and the empty object left by native migration) no longer rejects the
effect; null temporary HP projects as zero and can use the existing temporary-HP
edit command. Stored source remains unchanged until an explicit edit. Existing
effect-metadata, health and temporary-HP suites cover these corrections; the
metadata and health regressions were observed failing before the changes.

The affected character remains restricted by applied Item enchantments. Ordinary
spell-scroll enchantments and an enchanted shield currently propagate a global
Actor failure. Native D&D separates Item-targeted effects from Actor effects;
their actual dependencies need separation while preserving armor bonuses and
spell changes. Other captured characters expose timed effects, legacy attribute
fields and status handling. These are T1 follow-up evidence, not new field-matrix
milestones. No native source records were edited during the trace.

Native source reference: installed6.1.2 `ActiveEffect5e.migrateData`,
`Item5e.allApplicableEffects`, `Actor5e.allApplicableEffects`, and
`AttributesFields.hitPoints`. Private character captures remain local; the
repository contains only minimal synthetic regression shapes. The older6.0.2
Fighter capture does not substitute for this current evidence.

## Findings

| ID / priority | Verified finding and consequence | Evidence / next decision |
| --- | --- | --- |
| TR-01 / first | Actual-sheet failure remains unexplained. Earlier DD-QA07 never captured the real Actor → owned Items → preparation → authorized API → rendered sheet path. | `docs/audits/2026-10-23-usability-and-delivery-review.md`; Core `PreparedActorStore`/`BaseSystemAdapter` preserve Items by default, and `GenericActorPage` passes the response through. Trace the selected artifact and each boundary; do not infer a transport bug from a screenshot. |
| TR-02 / high | One general effect reason still propagates into level/proficiency and HP/HD, even though their real dependencies differ. Unknown mechanics can disable much of a sheet. | `character-profile.ts::characterFacts606`, `health.ts::prepareHealth606`, `numeric-effects.ts`. Separate descriptive/source facts from effective totals; restrict only proven dependent operations. Unknown global transformations can still require broader restriction. |
| TR-03 / high | Missing owned species references render their stored string as a name. An unresolved ID can therefore appear as the species label. | `species-identity.ts::resolveSpecies606` returns `kind: text` for every unmatched string. Preserve exact identity; distinguish genuine free text from unresolved references and show a useful recovery hint. Do not match by name. |
| TR-04 / critical | No modern weapon/spell execution. The adapter resolves checks/initiative, then returns null for `item`; modern activity rows are disabled and casting is explicitly unavailable. | `adapter.ts::getRollData`, `itemRows.ts`, `Actions.tsx`, `SpellModal.tsx`, `module/server.ts`. Build one shared Activity operation; a populated attack label is not an executable attack. |
| TR-05 / critical | Modern damage/healing, equip/attune and rest controls are deliberately disabled. Manual temporary HP is the only registered domain write. | `HitPoints.tsx`, `ItemModal.tsx`, `Rest.tsx`, `module/server.ts`, `server/routes/health.ts`. Complete ordinary resource and inventory edits; distinguish manual bookkeeping from automated rules. |
| TR-06 / high | Modern spell attack/DC are always null; spell metadata/resources are partial and there is no cast/consume/concentrate cycle. | `adapter.ts` sets `castingPreparation` unavailable. `SpellModal.tsx` renders facts but cannot cast. Read owned spell/Activity identity and class rules; handle cantrip and slotted spell as complete workflows. |
| TR-07 / medium | Feature uses and conditions are readouts, not usable controls; no builder/advancement UI is registered. | `Features.tsx`, `Conditions.tsx`, `module/ui.tsx`. Resource use belongs in table play; builder/advancement follow the table baseline, not a prerequisite for it. |
| TR-08 / high | Current smoke coverage does not validate a complete real character. Mounted tests substitute the SDK; controlled-host health tests use synthetic auth/source and fixture UI. | `player-corpus.ts`, `player-workflow.test.ts`, `test-workflow-smoke.mjs`, `test-public-health.mjs`. Keep their proven checks, add one real-host acceptance flow instead of more synthetic permutations. |
| TR-09 / medium | Simple edits and multi-step operations are not consistently separated. Temporary HP hashes the whole Actor and requires review/execute; other controls call generic updates and swallow failures. | `temporary-hp.ts`, `HeroicInspiration.tsx`, `ItemModal.tsx`; Core generic update handler displays errors but does not reject its promise. Plan explicit success/error semantics before reusing it. No authorization bypass was established. |
| TR-10 / medium | Test layering exists, but deep native drivers import executable oracle drivers. Repeated cascades remain possible. | `scripts/lib/test-selection.mjs` supports smoke/affected/deep; e.g. `native-transferred-scalars-oracle.mjs` imports other drivers. Extract inert helpers only when touching that area; do not spend a new milestone rewriting every test. |
| TR-11 / medium | CI uses Core0.19.3 while development is on0.22.4; normal CI does not run the mounted workflow smoke. | `.github/workflows/ci-dnd5e.yaml`. Qualify the actual supported host and one integrated smoke at the first cohesive checkpoint; any floor/toolchain change is explicit. Not proof of incompatibility. |
| TR-12 / delivery | Current documentation is dominated by sequential checkpoint history, not the next usable outcome. | ADR0001 ~3,575 lines; verification ledger ~4,097; architecture ~1,854. This plan becomes the sole execution queue. Prior facts/requirements stay linked as history, not repeated gates. |

Runtime references above are under `src/logic/preparation`, `src/logic`,
`src/ui/components` or `src/server` as named. No row implies a fix was implemented.

## Keep, simplify, replace, defer

**Keep:** exact owned identities, public SDK boundaries, source preservation,
context/ownership checks, known-correct check formulas, useful numeric/effect
preparation, native-source evidence, shared UI blocks and the existing command
journal's uncertain-outcome protection. No blanket rollback to old guessed totals.

**Simplify as each workflow is implemented:** one preparation entry and shared
fact model; clear per-operation availability; concise human-readable diagnostics;
one Activity execution path for sheet and card; small domain-level commands.
A reversible absolute field edit should ordinarily be one explicit Save with
server validation/readback, not a staged maintenance-style ceremony. Rolled,
consuming or multi-document operations retain receipts and no duplicate retry.
Do not discard journal protection merely to remove a button.

**Replace as active process now:** C-number field permutations, multiple competing
next-work sections, case-count progress claims, and blanket demands for every
oracle after each edit. This audit and ADR0003 own delivery order. Historical
requirements remain requirements only where selected for the current workflow.

**Later:** character creation/advancement, generalized content import/discovery,
optional systems/homebrew parity, target/scene automation and the native-runtime
experiment. Existing deferred status is preserved; table readiness is a staged
scope, not a false claim that the full lifecycle is finished.

## Delivery plan — existing-character table use first

### T1 — Open and manage a real character

Start with the user's failing character or an approved local equivalent, then an
ordinary caster. Record module source/artifact, Core/native versions, rules profile
and settings readiness. Inspect owned Item IDs/types/counts at each boundary using
bounded, sanitized captures; no credentials or broad world export.

Repair the first demonstrated integration fault and unjustified preparation
restriction. Show name, species/class, level, abilities, HP/AC, inventory, features
and owned spell/Activity descriptions. Keep unaffected details accessible when an
operation is unsupported. Implement ordinary current/temp HP editing and basic
owned equipment/quantity controls with explicit success/failure and refresh.
Check/table input is an intentional manual value, never an unlabeled replacement
for an unknown effective total. Do not require a new character or strip effects
from the user's Actor to make it display.

Exit: the same character is usable in the actual SheetDelver host at desktop and
phone/tablet size, matches selected native facts, retains edits after returning
to dashboard/reopening, and handles a failed write visibly. User verifies this
before proceeding to a new major workflow. T1 is not full table-readiness.

### T2 — Complete a martial turn

Use existing ability/save/skill/initiative support, then implement one ordinary
owned weapon Activity from selection through attack, damage and posted card.
Support the relevant advantage/disadvantage and critical behavior, and ammunition
or limited-use consumption when selected. Resolve Actor+Item+Activity identities
server-side; UI supplies intent, never authoritative formulas or calculated costs.
Use the shared SDK roll/chat presentation. Retry cannot spend or roll twice.

Exit: a player can complete a representative martial turn without opening Foundry
for an ordinary attack. A special unsupported rider remains explicit and manual;
it must not silently alter the base result or disable unrelated actions.

### T3 — Complete a caster turn

Implement casting ability/DC, selection of an owned spell/Activity, cantrip and
slotted casting, supported upcast scaling, slot/use consumption and concentration
bookkeeping. Include a selected attack spell and save-based spell; a save card may
ask the GM/target to resolve the save rather than pretending target automation.
Show exactly which effects remain manual. Preserve source spell copies and stable
activity identity. Resource exhaustion must be visible before dispatch.

Exit: a caster can cast, see the result, spend the intended resource once and keep
concentration state. Failures must not imply an unperformed cast or refund a
confirmed spend automatically. Validate only the rules the selected spells use.

### T4 — Complete the session cycle

Short/long rest with hit-die choice and native recovery rules, spell/feature/item
resources, basic condition/inspiration management and inventory state. Reuse
shared calculations and commands. Native world-clock/scene-dependent automation
is not invented; ordinary explicitly completed rests should not wait for a
universal scene engine. Explain unresolved conditional recovery in the review.

Exit: an ordinary martial and caster (plus one multiclass where the table needs
it) can play, take damage, heal, spend resources, rest and resume; refresh/reconnect
does not lose state or repeat side effects. Record user acceptance against this
small session script. Only then claim the selected table baseline is usable.

After T4, revisit builder/advancement and the retained ADR0001 lifecycle goals.
Do not promise complete arbitrary-class/homebrew support from these examples.

## Verification proportional to risk

- During a small change: affected existing regression(s), plus one test for a
  demonstrated bug. UI-only edits get the relevant rendered check. No mandatory
  full suite or snapshot of every internal field per edit.
- At a complete T checkpoint: module typing/contracts, representative workflow
  smoke in the actual host, affected rule comparisons and operator review.
- Before merge/release: existing CI once for that coherent candidate, package
  checks, and the selected acceptance script. Fix relevant failures; do not delete
  meaningful tests just to make CI green. Optimize proven duplicate execution.
- Deep native comparisons: only changed interpreter domains, system upgrades or
  a demonstrated interaction. No new Cartesian matrix without a concrete reason.
- Every update answers: what can the player now do, what still cannot work, and
  what evidence supports it. Stop once those acceptance checks pass.

The current seven-case offline probe is diagnostic evidence only. No claim is
made that existing browser or full CI checks were rerun during this planning pass.

## Core boundary and unresolved inputs

Current SDK provides caller-bound Actor/Item/effect writes, roll/chat, world
settings, package metadata, shared dialogs and lifecycle events. That is enough
to investigate the failing sheet and build bounded ordinary operations. The lack
of arbitrary undeclared-pack discovery does not block owned-item play.

No new CAS/transaction promise or native world-clock/scene model was found in the
public runtime/world contracts. Keep their limitations specific to operations
that need them. Do not turn E01–E05 into a universal stop condition or silently
edit Core. If a real workflow needs a missing contract, present one bounded
proposal and its player impact before expanding architecture.

Before implementation/native acceptance: confirm actual D&D version and 2014/2024
profile, select the representative characters and an explicitly authorized local
Foundry instance or sanitized capture. The 2024 target is inherited from ADR0001,
not newly imposed on a table using different rules. The precise Krusky defect is
still unknown until that trace; this audit has not fabricated a root cause.
