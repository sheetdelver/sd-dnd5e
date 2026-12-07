# Sheet interaction audit — December 5, 2026

Scope: current catalog character sheet and its reachable dialogs, under
[ADR-0008](../adr/0008-sheet-appearance-and-interactions.md). This is a source/flow
audit informed by the operator's rest screenshots, not a claim of native acceptance
for every command. Legacy unused modal implementations are not acceptance evidence.

## Decision

The player chooses a game action and its genuine inputs. The application owns
preparation, validation, freshness, permissions, request identity, execution,
reconciliation and view refresh. Do not expose journal phases, operation references,
status checks, or acknowledgement of manual inspection as normal controls.

Opening a dialog loads current choices automatically. Closing discards the visible
draft; reopening shows current character data rather than a prior operation screen.
Submission has one action-specific button with progress. Success updates the sheet
and retires the completed receipt automatically. A lost reply may trigger a read-only
status lookup; it must not automatically repeat a roll, spend, transfer or deletion.
A genuinely unfinished action gets a concise failure message and useful retry path,
not a request that the player investigate backend state. A new deliberate action is
new intent, not replay of an earlier receipt.

Keep meaningful choices: target, item, quantity, amount/type of damage, spell level,
resource alternative, hit die, effect/form, and consent to a clearly described
removal/replacement. Do not ask the player to supply decisions already determined
by their data/rules or to click Review merely to let the server validate them.

## Findings by ownership

1. `useCharacterOperation` already submits one action and clears confirmed receipts,
   but its consumers replace controls with manual status/inspection steps after
   failures or reopens. It also returns raw server messages to players.
2. `useReviewedOperation` exposes review, execute, status and receipt clearing
   directly to dialogs. It formerly retained even confirmed rest receipts until
   Done, causing Short and Long Rest to show the same previous result.
3. `TemporaryHpModal` owns a separate review/status implementation. This is a third
   interaction path with its own retirement and acknowledgement wording.
4. Automatic effect/response previews exist, but Refresh preview buttons and
   duplicate status controls make backend maintenance appear to be a player task.
5. Some rule workflows are intentionally separate (resource spending, attack roll,
   target effects). Simply hiding buttons or chaining every command would change
   behavior. A future combined action must use the existing shared rule descriptors
   and server execution contract, with an explicit coverage boundary.
6. Technical rule diagnostics are rendered directly in the production sheet.
   Developer detail must be separated from short, contextual player limitations.

## Reachable surfaces and planned treatment

| Surface / source | Current friction | Player-facing target | Disposition |
| --- | --- | --- | --- |
| Rest: `CatalogRecoveryModal`, recovery route/commands | Review → Apply; retained previous result; Check status / inspected | Automatically loaded Short/Long Rest summary; class Hit Dice selection and healing options; Take Rest once | Implemented reference plus selectable dice refinement; isolated checks recorded in ADR |
| Hit Dice, death saves: `HitDieControl`, `DeathSaveControl` | Status button and “I have checked” replace ordinary action | Spend die / Roll save; automatic refresh and reconciliation | Implemented shared automatic reconciliation |
| HP: `CatalogDamageModal`, `TemporaryHpModal`, `TemporaryHpControl` | Generic component editor; separate temp-HP review pipeline; status/inspection prompts | Heal/Damage with amount and relevant advanced inputs; direct temp-HP edit | Implemented simple Heal/Damage entry, advanced options and shared HP/temp-HP commands |
| Casting/resources: `CatalogConsumptionModal`, `CatalogView` | Simple Cast/Use is direct, but advanced choices lead to Review → Apply and manual recovery | Relevant level/resource choices and one Cast/Use button; costs visible before commit | Implemented automatic costs and one Cast/Use action |
| Inventory: `CatalogInventoryModal` | Pending move/edit/transfer can hijack entire dialog; Check inventory / inspected | Add/Move/Save/Transfer/Remove with meaningful destination/quantity choices | Implemented shared handling and source/name search; removal/transfer semantics retained |
| Linked spells: `CatalogSpellCacheModal` | Load/refresh/replacement steps expose cache maintenance | Resolve required linked content automatically where possible; meaningful replacement consent only | Linked loading/refresh runs on opening; replacement consent retained |
| Effects/responses: `ActivityEffectControl`, `ActivityResponseControl` | Refresh preview/status; raw unavailable reasons | Target/profile/level where needed, then Apply/Roll | Implemented automatic previews and shared handling |
| Enchantments: `CatalogEnchantmentModal` | Refresh linked profiles/status; repeated configuration | Pick eligible target/profile, then Apply/Remove | Shared handling implemented; grants/removal consent preserved |
| Forms: `FormControl` | Apply then status; resource spending separate | Select form and apply; show genuine unsupported behavior | Shared cleanup implemented; combined costs still require explicit server support |
| Rolls: `RollModal`, `InitiativeModal` | Specialized D&D choices; manual total now present | Retain genuine roll choices, saved audience and manual input | Current controls retained; audit error/reconnect behavior alongside shared actions |
| Editing: `CatalogEditModal`, narrative editors, appearance, slot boxes | Direct save/toggle paths already exist | Keep direct updates, busy states and inline actionable errors | Preserve and use as baseline; no gratuitous review step |
| Diagnostics: `PreparationDiagnostics`, `CatalogView`, list/inspector notes | Pending-rule counts and technical interpretation explanations in player UI | Contextual unavailable value/action notice; technical detail outside normal sheet | Implemented player messages and explicit developer opt-in; unavailable values preserved |

## Implementation order and acceptance

1. Complete and verify Rest as the reference flow. Read-only preview creates no
   journal, a fresh server review validates on submit, and displayed removals/random
   recovery remain visible before the one commit. Do not revive legacy RestModal's
   unimplemented controls or add unsupported edition overrides.
2. Consolidate automatic receipt/status handling for the one-action family; adopt
   it in HP, Hit Dice, death saves, forms, inventory, effects and responses. Keep
   one owner for reconnect and retry behavior; avoid separate timers per dialog.
3. Simplify reviewed resource operations and linked prerequisites, then remove the
   separate temporary-HP interaction implementation where its contracts permit.
   Reuse existing authoritative planners and journal safeguards.
4. Separate developer diagnostics and remove technical workflow vocabulary from
   player-facing errors. Preserve specific permission failures and unavailable
   mechanics that actually affect the attempted action.
5. Run one interaction matrix across affected families: opening/cancelling writes
   nothing; one normal click executes once; double click cannot duplicate; confirmed
   outcomes do not reopen; lost reply checks without replay; stale choices refresh;
   permission/world changes retire stale work; uncertain partial results are never
   reported as success. Review short/long rest and a representative management flow
   visually on desktop/phone. Test the shared mechanism, not every field permutation.

Server authorization, source freshness and request identity remain mandatory.
Their existence does not require player acknowledgement. This audit does not
implement deferred scene Summon/Transform, timed-effect automation, concentration
cleanup or Bastions, and does not increase rules-coverage estimates.

## Shared one-action checkpoint

Inventory, typed HP, standalone Hit Dice/death saves, forms, effects/responses,
enchantments and linked-spell commands now use internal reconciliation. Forms and
action labels remain mounted; progress disables duplicate submission. Previous
receipts are checked automatically on mount/reconnect. A reopened dialog waits for
an in-flight request before looking it up. Lost/non-JSON replies trigger bounded
status-only retries, never mutation replay. An actual unavailable lookup offers
Try again, which also only reads status. Terminal partial/uncertain records stay
fenced on the server while the UI reference retires, refreshes affected characters
and reports incomplete confirmation. Success callbacks run only in the current
owner/world context. Normal preview refresh and inspection buttons are removed.

Mounted shared-mechanism checks pass for normal, duplicate, lost/non-JSON/missing,
partial/uncertain/rejected, close/reopen, user/world/ownership changes and lookup
retry. Real inventory dialogs were inspected at390/1100px with mocked transport.
No native character mutation was performed. Rest was accepted by the operator;
this does not imply native acceptance for all remaining action families.
Reviewed costs, temporary HP and diagnostic separation remain the next steps.

## Reviewed-resource checkpoint

The shared action helper also supports server-issued review IDs: prepare, retain
that ID, compare the displayed choices, then execute once. A changed plan retires
its unused review internally and displays current choices; it never silently
accepts unexpected costs. Ordinary quick Cast/Use remains inline. Advanced dialogs
load a read-only cost preview automatically and submit once, including visible
random costs and item deletion. The new module-private consumption preview uses
the same owner-gated planner without a journal, roll or game write. Temporary HP
now uses the shared helper and a single Save, replacing its separate state machine.
Linked spell load/refresh starts automatically after its sheet action; replacing an
edited spell still needs explicit consent. No attack/target-effect actions are
implicitly combined with resource spending.

Consumption and temporary-HP server regressions pass, including zero-write
preview ownership, random-cost affordability, field preservation and stale/lost
write fences. Mounted temporary-HP Save/lost-reply cases and9 full sheet workflows
pass. Unexpected combined costs display before execution; ordinary casts open no
modal; lost replies reconcile automatically. All transport is mocked. Diagnostic
separation is the remaining selected checkpoint; native operator checks remain.

## Player/developer presentation checkpoint

Calculation issue counts, rule IDs and preparation diagnostics are hidden during
ordinary play. Developers can explicitly append `?dnd5eDiagnostics=1` to the sheet
URL to inspect already-authorized detail; this is a display switch, not an access
control or a Foundry setting. Removing it returns the ordinary view. Contextual
unavailable values/actions remain unavailable, with concise timing/data/change
explanations. The character-reference fields and their controls remain accessible
under Character details. No rule result is fabricated and no sheet coverage is
removed. Journal/status wording is translated in command feedback.

The selected interaction cleanup is implemented and ready for operator review.
The current browser matrix passes at390/820/1440, including opt-in diagnostics,
ordinary cast without a modal and existing rest/appearance/filter/roll behavior.
Shared command and temporary-HP lifecycle cases pass. Server rules and permission
checks remain in place; no Core/SDK/floor/version changes or native test writes.
One full-suite test still expected the earlier lowercase action-group heading;
its assertion now matches the accepted Bonus Action heading, retaining the check.
Broader ADR appearance ideas and parked rules are not reopened by this closeout.


Final verification:84 module suites and9 tooling suites passed;552-file explicit
typing passed. Nine full mounted sheet workflows and the separate command/tempHP
matrix passed. Completion callbacks are tied to the submitting form, so an old
receipt cannot close/redirect a newly opened form. Phone inventory feedback was
visually checked after this guard. Local guide links and whitespace checks passed.
The test runner uses stdout to satisfy the module logging boundary. All browser
instances created by these fixtures closed; no live Foundry mutation occurred.

Module validation and logic/UI/server bundles succeeded. The isolated package
archive, manifest and checksum were produced and independently verified. The
wrapper later exited143 after printing success; this is recorded separately from
the verified artifact, not described as a clean packaging-process exit. No artifact
was published.


## Remaining management pass

The final ADR reconciliation identified searchable picking and the generic HP
component editor as the remaining selected refinements. Inventory now filters all
authorized source metadata before paging, including world Items; a case-insensitive
literal name search and source selector avoid browsing long lists. Responses stay
bounded to100 rows per source family. The existing caller reader and declared-pack
policy remain authoritative; missing/changed sources and stale queries cannot
submit a previous selection. No access decision is cached between requests.

Heal/Damage defaults to an amount and one action, retaining advanced inputs under
additional options. Confirmed actions close after a successful refresh. A failed
refresh leaves its explanation visible without repeating the write. This completes
implementation of the selected management targets; final operator visual review
remains pending, as does separate native acceptance of unsupported/parked rules.


Management verification:84 module suites passed using the direct tsx loader;
the standard wrapper was interrupted with exit143, so it is not counted as a
complete run. Its9 tooling suites passed (62 checks). Explicit typing passed for
552 files. Nine responsive sheet workflows and the command/search/HP browser
matrix passed, including keyboard activation and failed-refresh visibility.
Phone screenshots were inspected; all fixture browsers closed. Changed-guide
links and whitespace checks passed. No native actor mutation or new acceptance
claim. Final operator visual review remains outstanding.


## December7 — activity semantics across the sheet

The operator reported duplicate unavailable True Strike attacks and an enchantment
picker labeled “Item or spell.” The follow-up explicitly selects a shared audit,
not a named-spell exception. Current shared source, command gates, presentation
builders and representative fixtures were inspected. The retained example-character
snapshot contains95 distinct name/type pairs and9 activity kinds; that historical
sample is supporting evidence, not an exhaustive or current native-content audit.
No live character/source was modified during this review.

| Family | Finding | Shared correction / boundary |
| --- | --- | --- |
| Direct attack/save/damage/heal/utility | Every spell activity entered Actions, duplicating Spells | Actions keeps ordinary spell attacks and non-spell activities; all spell activities remain in their owning inspector |
| Enchantment and other attached activities | Source templates appeared as unavailable independent actions | Exact rider membership from flags, profile or reference metadata identifies templates; shared availability blocks them, Actions/shortcuts exclude them, Details retains inert definitions |
| Granted/copied activities | Could be confused with their source templates | Receiving-item identities remain distinct; ordinary granted attacks stay in Actions, subject to existing dependency gates |
| Item enchantment targets | Picker exposed targets later rejected by type/category/property/magical restrictions | Evaluated eligibility drives picker choices; applied effects remain available for removal after eligibility changes; server validation remains authoritative |
| Spell/feature targets | A global weapon-only fix would reject legitimate configured targets | Use each activity's declaration; explicitly permitted spell/feature targets remain supported |
| Effect, enchantment and form profiles | All-unavailable profiles left a blank default and no reason | Prefer a usable profile, otherwise select the first unavailable profile so its limitation is visible; execution stays disabled |
| Duration/concentration/rest expiry | Generic “permanent” wording contradicted profile behavior | Neutral effect wording and actual profile limitations; no new timer/combat/concentration execution |
| Cast/Forward | Source and resolved activities have different roles | Existing resolution/cost identity retained; resolved spell attack type drives the shortcut, exact templates never independently spend resources |
| Summon/Transform | Scene-changing and configured-form behaviors differ | Preserve existing form controls and inspector data; deferred scene workflows stay unavailable |

No names, classes, spell IDs or source-pack lists select these behaviors. Unavailable
ordinary actions are not treated as templates merely because they are blocked.
Internal definitions are retained for inspection rather than deleted or counted as
new rule support. Existing read/ownership, fresh-preview and command-journal gates
are unchanged. Declared template detection also prevents standalone consumption
when raw source has rider references but lacks a precomputed flags list.

The 2024 [True Strike reference](https://www.dndbeyond.com/spells/2619204-true-strike)
includes a weapon attack and instantaneous spell duration; Foundry's stored timed
rider is a separate implementation concern. This correction does not implement a
combined True Strike weapon-selection/attack workflow or timed-effect execution.
Final live/operator verification of these presentation corrections remains pending.


December7 verification: nine affected rules/presentation suites passed; explicit
module typing checked552 files successfully. Nine responsive sheet workflows and
the shared command browser matrix passed. The latter verifies that rejected spell
targets are absent from a weapon-only picker, a blocked timed profile shows its
reason with Apply disabled and no request sent, and attached templates remain
inspectable without action controls. Phone output was visually inspected. These
are isolated synthetic fixtures, not exhaustive published-content or native
acceptance. No live source/actor writes or service changes were performed.


### December7 — separate ordinary weapon use

Operator confirmed Zanna's Quarterstaff reported unavailable effect timing. A
source-copy reproduction shows an applied one-turn enchantment blocks the weapon's
ordinary and granted attack calculations; disabling it in a copy restores the
ordinary attack. No live actor was changed. The older saved example has
transfer:false, so its unmodified state is not a current-world capture.

The selected correction now offers Normal and With effects rows. A source-based
normal calculation omits only that weapon's applied temporary enchantments, keeps
permanent magic and character modifiers, and never changes native effect state.
Original affected/granted activities retain their existing limitations. Exact
keys distinguish normal attack/damage rolls throughout the shared catalog path;
no spell names or alternate privileged source reads select this behavior. The
regular inventory shortcut uses Normal. Resource/application commands remain on
the original activity; automatic timed execution stays deferred.


Normal-use verification:85 module suites passed via the direct tsx loader, and
explicit module typing checked554 files. Nine responsive browser workflows passed,
including submitting the distinct normal attack key, retaining the unavailable
affected action, and showing both inspector choices at390/820/1440px. Phone output
was visually inspected. A final focused pass also verifies malformed effect flags
do not create a normal-use exemption. All evidence is isolated; native source
state was not changed and final operator review remains separate.


### December7 follow-up — activity visibility follows applicability

Stored effect/grant data alone is not evidence of an active affected action.
Disabled, unapplied and confirmed-expired parents now keep their granted
activities out of play lists and shortcuts. Unknown timing, unresolved parents
and unresolved dependency chains stay distinctly unresolved. Both categories
remain inspectable under Details, with roll/edit/use controls removed there.
Confirmed-active variants remain in Actions. Normal weapon preparation no longer
creates an extra affected choice for a confirmed-inactive temporary enchantment.
This corrects the previous checkpoint's display semantics, not expiry rules.


Applicability follow-up verification:10 affected rules/presentation suites passed;
explicit typing checked554 files; nine responsive browser cases passed. Tests
cover disabled/unapplied/confirmed-expired parents, active variants, normal roll
submission and moving unresolved variants into inert Details. Phone output was
inspected. No live actor changes or new timed-expiration acceptance is claimed.
