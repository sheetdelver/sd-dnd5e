# ADR-0003: Deliver a usable D&D table workflow

**Status:** Superseded — implementation direction continues in ADR-0004; table acceptance pending
**Date:** 2026-11-26

The November27 [ADR-0004](0004-data-driven-character-rules.md) selects maintained
module rules and a presentation-only sheet. It resolves the integration choice
below; the historical investigation and incomplete acceptance remain recorded.

## Decision

Prioritize existing-character table use over completing every preparation field.
The user reports the module unusable and requests a simpler delivery plan and
proportionate verification. The [current audit and plan](../audits/2026-11-26-table-readiness.md)
owns findings TR-01–12 and four checkpoints: T1 real sheet/basic management,
T2 martial turn, T3 caster turn, T4 rest/resource session cycle.

This supersedes ADR0001's execution order and the October23 next-work queue;
it does not mark their unimplemented lifecycle scope complete or erase evidence.
The old field/phase permutation ledger is supporting history, not a task list.
The user approved proceeding with T1. Existing local experimental work is kept;
the subsequent instruction authorizes local checkpoints between coherent changes.
It does not authorize a runtime rewrite, code removal or publication.

## Implementation principles

- Trace the failing integrated character before guessing which layer is broken.
- Preserve native source and exact identities; distinguish readable source facts,
  calculated values and executable actions. Unknown calculations do not justify
  hiding unrelated identity/inventory details or inventing effective totals.
- Reuse public SDK lifecycle, document, roll/chat and UI contracts. Keep module
  rules server-side/shared as appropriate; UI submits choices. Do not create a
  new transport, cache or native browser runtime to avoid finishing a workflow.
- Keep useful preparation and recovery code. Simplify simple absolute edits to
  one clear Save where safe; preserve authorization/readback and uncertain-outcome
  protection for consuming, random or multi-step actions.
- Review a complete visible outcome at each checkpoint. Choose targeted existing
  regressions during development; full existing CI belongs to coherent merge
  candidates, not every variable change. New combinatorial tests need a defect
  or concrete interaction to justify them.

## Scope and acceptance

T1 fixes the real sheet and basic bookkeeping; it is not itself a playable-module
release. T2–T4 supply ordinary turn and session operations. A small representative
martial/caster set in the real host, with native comparisons and user review,
defines selected table acceptance. Expand to the actual party's needed mechanics
without promising all classes, editions, plugins or homebrew at once.

Creation/advancement remain later lifecycle work. Native runtime research,
general target automation and unrelated Core extensions stay parked. A missing
public input requires a specific proposal, not an indefinite global blocker.

## Current evidence and next action

Source review and a bounded offline corpus probe confirm missing operations and
coverage gaps. They do not identify the actual failing Actor's root cause or prove
native table behavior. No application tests, contracts or compatibility limits
were weakened. No release/version changes. T1 now has a current local14.371/6.1.2
source trace and initial corrections for empty effect rider metadata and nullable
temporary HP. Applied Item enchantments still impose overly broad restrictions;
the HTTP/rendered-sheet and complete bookkeeping acceptance remain outstanding.
See the current audit for evidence and limits.

## Context boundary checkpoint

The latest user instruction requires reassessment when missing context makes the
sheet depend on substantial duplicate backend work. The current
[integration assessment](../audits/2026-11-26-table-readiness.md#integration-reassessment--november26-follow-up)
confirms that the reviewed server/SDK path supplies sources, not native D&D
preparation or Activity execution. Initial corrections are checkpointed; T1 is
not accepted. Further rule expansion waits for the manual-first versus native
execution decision. No Core contract change, companion or parked runtime experiment
is selected by this assessment.
