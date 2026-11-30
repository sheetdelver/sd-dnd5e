# ADR-0005: Character sheet presentation and coverage alignment

**Status:** Implemented — UI convergence checked; operator acceptance and rules audit remain separate
**Date:** 2026-11-30

## Context

The user requested an actual visual comparison of native Foundry, SheetDelver
and D&D Beyond before another UI revision. Compact lists and a shared modal are
already implemented, but their generic summaries omit important play context.
The [visual audit](../audits/2026-11-30-sheet-ui.md) records live observations,
source references, evidence limits and the alternatives considered.

## Decision

Keep the D&D Beyond-inspired typography, ability tiles, class themes and responsive
web navigation. Use Foundry's page-specific information hierarchy: wide lists,
relevant columns and focused item/spell/feature dialogs. This updates presentation
within [ADR-0004](0004-data-driven-character-rules.md); the shared rules evaluator,
source authority, public SDK operations and command journal remain unchanged.

Keep the same top statistics, including abilities and the existing HP panel,
mounted across every tab. **Overview** adds saves, skills/tools, senses and
training beneath that shared header; other tabs use the full content width.
Checks and saves remain accessible through a quick inspection entry. Hit dice
open from the rest dialog before recovery review. HP uses Current/Max/Temp
columns with Heal/Damage controls; Max opens existing health details. Top-row
panels share a height and omit the redundant calculated-score caption. Death-save controls
appear within HP only when current HP is known to be0; unknown HP is not treated
as dying. Roll eligibility and stable/dead outcomes remain owned by existing
session/health rules. No separate Health & recovery block. At phone widths retain
responsive statistics and the existing navigation/inset contracts.

Use one inspector for items, spells, features and actions, with applicable
Description, Actions, Effects and Details sections. A short mechanical summary
precedes prose. No empty tabs or duplicate description cards. Secondary edits and
rolls return to the same item and list position. Keep BaseModal focus/keyboard
behavior and public SDK rich-text sanitization.

Presentation descriptors should identify row kind, group, column priority,
activity identity, source, status and available controls. They reference evaluated
values/operations; React must not calculate attacks, spell ranges, uses or costs.
Missing descriptor context is filled once in the shared projection. Unknown rules
remain explicit. D&D text enrichment is a bounded shared module concern; it must
not introduce macro execution, direct sockets or a native browser dependency.

## Delivery checkpoints

1. **Shared shell and inspector.** Establish Overview versus content-page layout,
   compact play summary, navigation and a structured inspector used by every
   existing page. Carry all controls forward before changing their behavior.
   Review one desktop and phone example with the user before broad styling polish.
2. **Contextual rows across all pages.** Inventory category columns and containers;
   spell methods/origins/time/range/targets/slots; named action variants and
   activation groups; feature origin/uses/recovery; explicit Effects destination.
   Each category uses the same row/inspector primitives and existing operations.
3. **Readable content and missing workflows.** Resolve supported description syntax
   through shared evaluated descriptors. Map biography/personality content and
   design note persistence/visibility. Improve linked-spell loading and recovery
   wording. Preserve remaining unsupported rules with actionable explanations.
   These are real coverage additions where indicated, not styling credit.
4. **Convergence and acceptance.** Compare representative martial and caster
   characters in native Foundry and the actual Core-hosted sheet. Re-audit the
   outstanding rules ledger separately. Close only capabilities with working
   behavior and evidence; retain module-only versus host-dependent boundaries.

Checkpoint locally when each coherent landmark passes focused checks. This
decision does not authorize a release, remote writes, new SDK APIs or expansion
into character creation/advancement, VTT automation or the parked native runtime.

## Coverage preservation ledger

| Existing surface / capability | Proposed destination and acceptance condition |
|---|---|
| Abilities, saves, skills/tools, alternate abilities, proficiency/passives | Overview and quick inspection; same descriptors, roll choices, totals and owner checks. |
| HP/temp/max HP, typed damage/healing, death saves, hit dice | Persistent play summary and Health inspection; retain all existing edits and reviewed operations. |
| AC, initiative, movement, senses, defenses, training, conditions | Summary plus Overview/Effects inspection; every existing value remains available, including uncommon modes. |
| Class/species/subclass/background grants, scales and source details | Features & Traits / Background & Notes; exact source identity and diagnostic details retained. |
| Attacks, saves, healing, damage variants, enchantment and linked actions | Actions and related-item inspectors; no loss of alternate modes, critical/cast choices or actions beyond visible shortcuts. |
| Slots, Pact pools, preparation, item-linked spells and uses | Spellbook with explicit sources and owning-item links; no duplicate spells, costs or implied automatic casting. |
| Currency, quantities, weight/capacity, containers, equip/attune, import/create/move/transfer/remove | Inventory rows, inspector and existing management flow; permission and source restrictions retained. |
| Short/long rest, random costs/recovery, destructive changes, exclusions, partial/uncertain writes | Focused reviewed dialogs; same journal lifecycle and explicit mutation confirmation. |
| Applied/suppressed/unresolved effects and calculation provenance | Effects and Calculation details; separate status types without pretending unresolved results are valid. |
| Theme, dashboard navigation, chat/dice/notifications, mobile navigation | Existing theme and SDK chrome; module must not recreate Core services or obscure their controls. |
| Read-only/unidentified content and actor/session changes | Same authorized projection; UI reorganization cannot reveal hidden details or retain another actor's selected item. |

Shared character notes are now implemented; private GM notes are outside this surface. Companion Extras, full enchantment acceptance,
advanced riders/predicates/concentration and the other open rules-audit items are
not made complete by renaming tabs. Existing source data must not be deleted when
a projection or workflow is unsupported.

## Verification proportional to the changes

Use focused shared-model tests when presentation mappings or content translation
change. Reuse existing operation tests unless the operation changes. Test one
representative interaction per shared control family, then integrated martial,
caster and mixed-source/resource examples at the end of a checkpoint. No
per-field or per-CSS-variable test matrix.

Inspect the real Core host at desktop, tablet and phone widths (including820px
and390px), with dialogs, keyboard navigation, search, long names and host tools
present. Verify modal return focus/list position, read-only content and unavailable
action messages. Record any deferred host issue separately rather than bypassing
the SDK. Run the normal complete checks at the final coherent delivery checkpoint.

Acceptance requires both the preservation ledger and the relevant rules outcomes.
Screenshots prove layout; automated tests prove their assertions; operator/native
tests prove only the exercised workflows. None independently establishes full
sheet parity or an upper-90% completion claim.

## Checkpoint1 — November30

The shared shell and structured inspector are implemented. Overview holds the
full character summary; other pages use compact play controls and wider lists.
Exact item identities link already-authorized effects to inspection. Existing
rolls/edits/resources remain available through the same descriptors. Mobile
navigation registers its height through the existing SDK contract; BaseModal
restores nested and list focus without scrolling. No Core contract or version
changes.

The [active audit](../audits/2026-11-27-rules-catalog.md) records focused automated
and actual-host checks. Review the desktop and phone layout before broad styling
polish. Checkpoints2–4 remain open, including contextual columns, readable native
markup, biography/notes and final native/coverage convergence. No new rules-parity
credit or completed-ADR claim follows from this checkpoint.

### Checkpoint1 operator correction

The user rejected the extra Health & recovery block and the top statistics
changing shape between Overview and other tabs. The shared top statistics now
remain mounted across pages. HP owns contextual death saves; hit dice and health
details stay accessible within that panel, and concentration remains in Checks &
saves. This supersedes checkpoint1's compact-summary layout, not its wider content
pages or shared inspector. The active audit records rules/native verification and
focused regression evidence. Further operator review and checkpoints2–4 remain open.

The user supplied a current Beyond screenshot and accepted the module's own
layout with refinements, not a replica claim. Navigation now uses separated,
bordered buttons with a filled/inset selected state. Preserve this selected
layout rather than restoring Beyond's side columns by inference.

The later HP review moves hit dice out of the HP panel into rest; it supersedes
the earlier checkpoint1 HP/hit-dice grouping while preserving the operations.

## Checkpoints2–3 — contextual rows and readable content

The shared projection now supplies contextual spell columns, named action variants,
activation groups, category-specific weapon shortcuts and explicit item-enchantment
scope. Slots, preparation, uses, recovery and all alternative actions remain in the
same model and inspector. Recorded context formulas use the existing evaluator;
unresolved references remain explicit rather than guessed.

Native inline attack/damage previews use evaluated descriptors. Unsupported inline
options and external document references retain a readable Foundry fallback;
this is not a full native text-enrichment engine. Description links never execute.
Native biography, characteristics and existing shared note flags are editable
through public SDK Actor leaf patches. Read-only views hide editors; SDK sanitization
and unrevealed-secret display filtering apply. Failed saves retain the draft.

Focused content/inspector assertions,543-file typing and the60 catalog suites pass.
The isolated browser fixture covers all eight pages at1440/820/390px, real SDK
editor callbacks, mocked save failure/retry, per-field patch identity, read-only
content, unsafe markup and horizontal overflow. Actual-host convergence is recorded
separately. No gameplay writes, Core/SDK changes or release metadata changes.

Full regression entry point currently stops at the pre-existing
`abilities-source.test.ts:40` expectation that advantage plus a die bound is
unavailable. The same failure reproduces from untouched commit2da967b in an isolated
snapshot; current catalog rules support that combination. This UI scope does not
change the underlying rule or silently weaken the older test. Reconcile that
legacy assertion in the subsequent rules audit; full CI is not claimed passing.

## Checkpoint4 — convergence and disposition

The selected presentation implementation is complete. [Current local-host evidence](../audits/evidence/2026-11-30-convergence/README.md)
compares martial/caster values and page hierarchy with the earlier native visual
baseline. Krusky's eight pages and Zanna's desktop/tablet/phone spellbook retain
shared controls, source restrictions and SDK navigation. The final polish shortens
roll labels, uses dashes for empty list fields and removes repetitive context notes.
Owner review is still invited; native gameplay writes were intentionally not part
of this visual audit. The approval-review rejection of a live roll-control click
is documented with the evidence; no bypass or actual roll occurred.

The current rules ledger remains separate and unchanged by this UI pass. No release
or push was authorized. Full CI remains blocked by the independently reproduced
older regression expectation noted above; this is recorded for the next rules pass,
not declared fixed or used to invalidate the narrower presentation checks.
