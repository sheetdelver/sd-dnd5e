# D&D module audits

Release0.5.0 removes the separate experimental designation by owner direction.
The bounded support claims and deferred rule scopes below remain unchanged.

Completed appearance/interaction work (operator-accepted December29): [ADR-0008](../adr/0008-sheet-appearance-and-interactions.md).
It extends ADR-0007 without changing the rules-coverage ledger. The sheet’s Theme
dialog edits character-owned appearance; no general Settings tab is added. The [sheet interaction audit](2026-12-05-sheet-interactions.md) inventories reachable
workflows and sequences removal of player-facing backend bookkeeping. Rest, shared command handling, advanced casting, management and developer
diagnostic separation are implemented. Searchable inventory sources and simplified HP entry complete the selected management targets. The individual-control cleanup has isolated evidence; operator review exposed
additional end-to-end activity gaps (AF-01–08 in the interaction audit). The selected
module-owned follow-through work is implemented and accepted: paid
choices and last-charge/consumed-source rolls, qualified2024 True Strike, Divine
Smite alternatives, Hex/Hunter’s Mark repeat damage, and composed supported actor
effects/forms/enchantments. Hits, criticals and trigger eligibility remain table
choices. Numeric timers, concentration/target cleanup and scene/NPC automation
retain their existing deferrals. This is bounded coverage of the audited families,
not native parity or orchestration of every published spell. See the audit’s final
disposition and acceptance checklist; historical partial checkpoints remain dated.


The current plan is [Rules catalog and playable sheet](2026-11-27-rules-catalog.md),
with [ADR-0004](../adr/0004-data-driven-character-rules.md). The user selected a
maintained rules catalog/shared evaluator and presentation-only sheets, without a
native runtime dependency. Shared calculations and ordinary controls are implemented;
advanced rule mapping and table acceptance remain pending. The current numerical
assessment and its limitations are maintained in that report.

The [November30 visual audit](2026-11-30-sheet-ui.md) is supporting evidence for
the accepted presentation plan. [ADR-0005](../adr/0005-character-sheet-presentation.md)
has its presentation implementation and local-host convergence checks complete.
[Current captures](evidence/2026-11-30-convergence/README.md) record the environment
and limits. Operator acceptance remains separate; UI work adds no rules-coverage
credit. The [test modernization audit](2026-11-30-test-modernization.md) replaces the older
projection/matrix queue; current offline validation is green, with native/operator
acceptance still separate.

[Table readiness and recovery](2026-11-26-table-readiness.md) retains findings
TR-01–12, initial fixes and native-boundary evidence. The new plan carries forward
unresolved outcomes and supersedes its integration-choice pause. No old field/test
matrix resumes and no native-runtime experiment is selected.

The [October23 usability review](2026-10-23-usability-and-delivery-review.md)
remains historical evidence, including the unresolved actual-sheet failure
DD-QA07. Its pause is superseded for this audit; its next-field/checkpoint queue
is not resumed. Preserve proven fixes and distinguish them from table readiness.

The [2026-10-19 character-lifecycle discovery](2026-10-19-character-lifecycle.md)
retains stable DD-01–36 requirements, historical evidence and unresolved E01–E05
dependencies. Nothing is marked complete or discarded by selecting the new audit.

The old milestone ledger and [verification matrix](../plans/0001-verification.md) retain supporting history and uncompleted lifecycle requirements. The current audit above owns delivery sequencing. Ignored `temp/audit-report/` preparation-runtime research remains parked and is not a parallel implementation queue. Core and sibling-module audits are references only.


The historical [independent C08/C09 review](evidence/2026-10-20-c08-c09-review.md)
confirms the DD-R05 correction and bounded tool checks. All maintained checks
pass again. **DD-R06 (low)** records a focused-button preview lost on pointer
exit, corrected by C10. C11 implements bounded combined checks/alternate abilities.
No new Core dependency or full acceptance closure follows.

The earlier [independent C06/C07 review](evidence/2026-10-19-c06-c07-review.md)
confirms DD-R01–DD-R04 corrections. **DD-R05** recommends removing the blanket
adv/dis block for the proven plain numeric profile, with explicit equivalence
criteria and preserved equal-die index diagnostics. A mandatory first-tie Core
extension has not been established. Wider E05 and the existing E01 remain open.

The earlier [C04/C05 review](evidence/2026-10-19-c04-c05-review.md)
confirms DD-R01/DD-R02 corrections and fresh offline checks. **DD-R03/DD-R04**
were corrected in C06: shared card/header availability and nonpersisted
proficiency source/default boundaries. The verification ledger records evidence;
continue the existing mode/passive and public roll qualification roadmap. Neither requires Core changes. The earlier
[C01–C03 review](evidence/2026-10-19-c01-c03-review.md) is retained as historical
failing evidence, not an instruction to redo its completed corrections.

C08 corrects DD-R05 with bounded numeric equivalence and actual consumer tests.
Wider Q00/E05 remains open.

C09 implements bounded independent Actor source tool checks in both layouts.
[Portable evidence](evidence/2026-10-20-c09-tools.json) records R/S/mounted/public-host
checks; combined tool choices, effects and full acceptance remain open.

C11 supersedes C09's selected-check refusal for the qualified numeric source
profile. Effects and full acceptance remain open; see its portable evidence.

Current compatibility correction: [ADR-0002](../adr/0002-native-version-compatibility.md). Offline checks and operator acceptance remain distinct.

System contract adoption is tracked separately in [ADR-0006](../adr/0006-system-contract-adoption.md). Existing rules audits and deferrals retain their scope.
