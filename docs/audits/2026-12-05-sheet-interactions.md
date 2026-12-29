# Sheet interaction audit — December 5, 2026

December12 placement clarification: retain a titled Defenses block as the bottom
row below stats, containing only the icons. Individual defense labels stay hidden
except for hover/accessibility. Empty defenses still omit the block; Training
remains sheet-only. Optional SDK `section` supplies this placement without module
CSS or moving existing active condition badges. This supersedes earlier wording
that removed the Defenses block itself.


## December 12 — dashboard review and compact defense indicators

User verified ordinary Cast no longer flashes a modal, Divine Smite exposes Use
and Cast, and True Strike presentation looks correct. Use exhaustion was explained
as the configured free use per Long Rest; separate slot casting remains available.
These observations do not establish every damage/recovery/target workflow.

Selected dashboard cleanup removes Training and long Defenses blocks. Full sheet
coverage remains unchanged. Nonempty defenses now use icon-only indicators with
hover/accessibility labels: blue snowflake for cold, purple droplet for poison,
red flame for fire, plus the other mapped damage types. Neutral shields cover
custom/unknown entries and overflow without inventing a typed defense. Conditions
retain priority within Core's eight-entry budget; empty defenses add nothing.

Core ADR-0083 shipped the optional bounded glyph/color contract in Core 0.26.0
(SDK3.10→3.11, UI3.8→3.9). On December29, module CI/release pins move
v0.24.0→v0.27.1; runtime requirements remain unchanged. This completes the
released-toolchain prerequisite, not the remaining interaction acceptance.

Focused host-presentation/condition regressions and explicit module typing passed.
Actual Core cards with D&D fixtures were rendered at390/1450px, light/dark; icon
colors, visually hidden labels, compact heights and no horizontal overflow passed.
Desktop dark and phone light captures were visually inspected after transitions
settled. No live actors or permissions were modified; operator review of the new
cards was subsequently confirmed by the owner, including the titled bottom-row
Defenses block. Existing scene/time/concentration deferrals remain in force.


Scope: current catalog character sheet and its reachable dialogs, under
[ADR-0008](../adr/0008-sheet-appearance-and-interactions.md). This is a source/flow
audit informed by the operator's rest screenshots, not a claim of native acceptance
for every command. Legacy unused modal implementations are not acceptance evidence.

Current status: completed and operator-accepted December29. The final acceptance
entry below supersedes dated partial/open checkpoint notes. Git/PR publication
remains separate; deferred lifecycle work is unchanged.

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


## December 7 — End-to-end activity flow audit

**Disposition: open findings and proposed implementation sequence.** Earlier
implemented checkpoints describe individual controls and shared operation recovery,
not complete spell/feature execution. The operator's Zanna/True Strike and Smite
review exposed this distinction. No rules-coverage increase, live actor mutation,
new runtime, or reopening of deferred scene/time/concentration work follows.

### Evidence and limits

Read the current `activities/evaluate.ts`, `availability.ts`, `enchantment.ts`,
`effect-application.ts`, `response-plan.ts`, `effects/duration.ts`,
`effects/source.ts`, `CatalogView`, `CatalogConsumptionModal`,
`ActivityEffectControl`, `ActivityResponseControl` and server consumption commands.
Paths are under `src/rules/`, `src/ui/components/`, and `src/server/` respectively.

Compared ten native source definitions at D&D release-6.0.6, commit
`87e94dbd9f930135e0694cd7e7d49f210603cd2c`: 2024 True Strike, Shillelagh,
Divine Smite, Searing Smite, Hex, Hunter's Mark, Magic Weapon, Spirit Guardians,
Sneak Attack, and legacy Divine Smite. Exact source paths are the corresponding
YAML documents under `packs/_source/spells24/`, `classes24/rogue/class-features/`
and `classfeatures/paladin/paladin-features/`. This is a pinned representative
source/flow review, not an exhaustive spell census or native 6.1.2 runtime test.
No installed premium content, live combat, or every third-party activity was tested.

The older bundled Zanna level-5 source already contains a Quarterstaff True Strike
effect and copied Spellcasting Attack. Its rename change explains the native
`Quarterstaff (True Strike)` label. Stored presence is not evidence of a player
casting it during this session. Neither the name nor Foundry's two-choice picker
proves that the first attack ignores the enchantment; both calculated choices
need native verification before claiming equivalence. Do not strip item names
by suffix or silently delete this source record.

### Findings

| ID / family | Verified current behavior | Missing flow or acceptance |
| --- | --- | --- |
| AF-01 — Cast, cost and result | Cast/Use reaches the consumption journal; its rolls are resource-cost rolls. Attack/damage, effect and form controls use separate descriptors and operations. | A successful spend is not completion of the spell. There is no shared use context carrying the selected casting method, level, weapon and completed steps into subsequent controls. Individual planners support levels; continuity across them is missing. |
| AF-02 — Attack as part of casting | True Strike source contains an enchant activity plus two attack rider templates. Templates are now inert; eligible copied attacks are distinct activities. Normal weapon alternatives preserve ordinary rolls. | No complete weapon-selection → spell attack → damage flow. A fixed label or hiding an unresolved variant does not implement it. Instantaneous spell use must not be mistaken for a permanent buff merely because Foundry represents it using a short-lived item effect. |
| AF-03 — Additional damage after a hit | 2024 Divine Smite has damage activities and a textual post-hit activation condition. Legacy Divine Smite has different activation metadata. Sneak Attack has a separate damage activity. | No shared follow-up connection to the original hit/critical or completed resource spend. Keep these as additional damage, not another attack. Trigger restrictions, creature-specific alternatives and edition differences require explicit supported semantics; free-text conditions are not executable rules. |
| AF-04 — Persistent weapon modification | Shillelagh/Magic Weapon use enchantment profiles, restrictions and level variants. The enchantment planner handles qualified applications separately from costs. Numeric effect duration is gated. | Applying a buff, using the modified weapon, and ending the buff are distinct operations. Do not use True Strike's instantaneous design for all buffs, or present hypothetical affected rolls as active. Full timed application/expiry remains deferred. |
| AF-05 — Repeat use and retargeting | Hex has Place Curse, Bonus Hex Damage and Curse New Creature; Hunter's Mark has Mark Creature, Bonus Mark Damage and Move Mark. Their activity-level cost declarations differ. | No connected ongoing-use context or target association. Reusing damage or moving a mark must not be routed through a fresh initial cast/spend. Target death, concentration and replacement/cleanup remain separate unresolved lifecycle inputs. |
| AF-06 — Save/effect/recurring follow-through | Searing Smite includes initial damage/effect and Start of Turn Save. Spirit Guardians contains a save activity with effect metadata. Response commands calculate a responder's save/check outcome; they explicitly do not apply damage/effects/resources. | No automatic on-hit/on-save branch, repeated-turn processing or target lifecycle. A save succeeding in isolation is not a complete spell outcome. Do not impose target-save handling on a caster's ordinary Cast control. |
| AF-07 — Effect inspection versus applicability | The inspector reads source records: Stored state is derived from disabled; Character effect eligibility excludes item enchantments. Applicability is evaluated elsewhere. | Player-visible stored/enabled/scope labels are easily mistaken for active application. Distinguish definitions, applied copies, inactive and unresolved state without claiming cast history. Raw changes belong in technical details; normal attack remains accessible. |
| AF-08 — Target scope | Effect and response dialogs use authorized character recipients; commands prepare source and recipient independently. | This is not general NPC/scene-token targeting or automatic combat resolution. Keep ordinary sheet use independent of an enemy actor or connected Foundry browser; do not widen permissions to make a combined flow appear complete. |

### Proposed checkpoints

1. **Activity identity and weapon choices:** verify the two native Zanna attack
   calculations; unify definition/application/applicability presentation. Preserve
   weapon source identity, show explicit ordinary/enhanced choices, and keep inert
   templates out of play controls. A stored enchantment cannot prove prior casting.
2. **One supported use with connected follow-through:** introduce a module-owned,
   server-validated use plan over existing descriptors/journals. Carry selected
   source/activity, casting method/level, weapon and receipts into attack/damage or
   another supported step. Reuse existing authorization and recovery; do not add a
   second cache or independent write path. Do not spend a slot before discovering
   a required step is unsupported. Closing discards a draft, not completed costs.
3. **Additional and repeat damage:** distinguish cast-with-attack, damage-after-hit,
   ongoing-use and retargeting. Keep only genuine choices such as hit/critical,
   damage alternative and resource selection. A player may resolve hits at the
   table; do not require scene combat/target AC. Never infer a hit from a roll total
   alone, reroll an attack for Smite, or recharge/re-spend an ongoing cast.
4. **Effects and lifecycle boundary:** compose only already-supported applications.
   Keep numeric duration, concentration cleanup and scene automation explicitly
   deferred; identify which specific actions still cannot complete. Listing these
   limits is not permission to revive the deferred work or disable ordinary use.

Use explicit activity relationships, restrictions and consumption declarations.
Where meaning exists only in prose, a maintained, versioned semantic mapping is a
separate implementation decision; neither display-name matching nor arbitrary
condition-text interpretation is acceptable. Do not claim every spell can be
orchestrated from its activity type alone.

Acceptance should exercise a full representative flow per supported family,
including source preservation, correct normal/enhanced formula, shared cast level,
free-use versus slot choice, critical damage, no duplicate spending, cancellation
before/after a completed step, and interruption/world-change recovery. An existing
unit test for each independent operation cannot substitute for those flows.
This audit ran no new application tests and made no application changes.


### December 7 implementation checkpoint — bounded continuation

User selected the audit's follow-through corrections. AF-07's player inspection
change is implemented: current dependency qualification replaces misleading
stored-enabled/character-excluded labels; raw changes remain developer-only.
Native Zanna's two attack calculations remain unverified, so checkpoint 1 is not
fully closed.

AF-01 now has a bounded simple-cost continuation: confirmed Cast/Use offers only
that activity's existing ordinary attack/damage/healing/utility roll descriptors.
Paid level/scaling/weapon choices stay attached; server-owned child receipts fence
duplicate or uncertain rolls without spending again. Ownership, current source,
world epoch and original caller/settings are checked. Dismissal clears the UI
context without refund; reconnect/world/actor/user changes discard it. Target
saves are excluded. Critical is an ordinary damage choice, not a detected hit.

This does **not** close AF-01–06/08 or implement the complete proposed use planner.
No required-effect preflight/composition, linked-cause binding, random/compound
cost continuation, True Strike weapon selection, original-hit association,
ongoing mark/retarget context or timed/concentration/scene lifecycle was added.
An existing effect-only Cast control still spends through its existing semantics;
it must not be described as executing the effect. Future composition must qualify
required steps before spending. The new continuation uses dice execution; manual
final totals remain on ordinary sheet controls.

Verification: ten affected rules/journal/presentation suites passed; explicit
module typing (557 files) and nine responsive fixtures passed at this checkpoint.
The fixtures cover paid level, critical choice, one spend, disabled completed roll,
inline dismissal and nontechnical effect details. Server tests cover exhausted
resources, free-use versus slot spending, changed class level, forged choices, owner loss, receipt privacy,
uncertain replay and world transition. These are isolated checks; current native
6.1.2 end-to-end acceptance and operator visual acceptance remain outstanding.


## December 7 — AF-02 bounded weapon-spell checkpoint

2024 True Strike now has an owned-weapon picker and ordinary shared attack/damage
rolls when its canonical identifier, edition and two-rider profile graph match the
supported source. This supersedes the earlier absence of weapon selection for
that bounded case; AF-02 remains partial. It is not a generic buff/timer executor.
Weapon proficiency/value, spellcasting ability, permanent bonuses, conditions and
level-scaled radiant damage are evaluated centrally. The player chooses normal
weapon damage or radiant, then rolls the attack and damage if it hits. Ordinary
weapon controls remain independent. No persisted enchantment or resource is changed.
Only a prior effect with the exact casting-source identity is replaced privately;
unrelated unresolved effects do not become active or silently disappear.

Modified profiles, extra costs, ammunition spending, missing weapon requirements,
flat/non-base attacks and incomplete damage remain explicitly unavailable. Fresh
server catalog lookup is the same authority as ordinary rolls. No new route,
Core contract, compatibility floor or source mutation is introduced.

Evidence: focused rules and existing weapon/activity/consumption/roll/workflow
regressions, explicit module typing, and nine responsive fixture cases. The picker
was inspected at phone/desktop sizes. Saved pinned native Zanna source produces
+7, weapon damage using Intelligence +4, and 1d6 extra radiant damage; her ordinary
attack remains distinct. This is not a live native 6.1.2 comparison. Current
operator/native acceptance, other weapon-spell profiles, paid required-step
composition, hit/critical association, recurring uses and deferred lifecycle
remain open. AF-01/03–06/08 are not closed by this checkpoint.


### Operator correction — persisted native defaults and bundled provenance

Operator reported that the new True Strike picker rejected Zanna with “additional
or unresolved attack riders,” although the workflow works in Foundry. The previous
sparse-pack fixture acceptance was insufficient. A read-only copy of the local
Foundry6.1.2 world's persisted actor reproduced two integration mistakes: inert
materialized visibility settings were mistaken for restrictions, and the staff's
bundled effect origin used its compendium item rather than an owned activity UUID.

Both are corrected. Empty/false visibility defaults are accepted; real restrictions
remain checked. Exact profile/applied-effect provenance plus unchanged mechanics
qualifies the bundled copy for replacement inside this single-use calculation.
No world data is changed. The copied persisted Zanna now offers both dagger and
quarterstaff at +7, weapon damage +4 and 1d6 extra radiant damage. Focused regressions
cover neutral defaults, real/malformed restrictions, conditional changes,
conflicting provenance and changed bundled mechanics. The browser fixture now uses
persisted visibility defaults. This is persisted-source and isolated UI evidence;
operator confirmation of the corrected live flow remains separate.


## December 7 — AF-03 additional damage checkpoint

Supported 2024 Divine Smite now connects one completed cast to mutually exclusive
normal versus Fiend/Undead additional damage. Paid level and free-use forwarding
remain attached. The player chooses the applicable damage and critical outcome;
there is no new attack, automatic hit assertion or scene-target requirement.
Server-generated choice groups share one journal receipt, including concurrent
requests and uncertain replies. Real source relationships and mechanical data
admit alternatives; names and prose do not. Unrecognized profiles retain ordinary
separate activity behavior instead of being blocked by this mapping.

Verification includes the native source fixture, copied persisted Krusky (both
slot and free casting), the full affected consumption suite, explicit typing and
nine responsive fixtures. This partially implements AF-03. Automatic original-hit
association, other additional-damage families, required-effect composition and
recurring/retarget flows remain separate. Deferred lifecycle boundaries stand.


## December 7 — AF-05 repeat-damage checkpoint

Qualified 2024 Hex/Hunter's Mark casts retain their explicit cost-free bonus-damage
activity in the current-use panel. Each deliberate roll has its own idempotent
child receipt; the cast is not repeated and no further slot is consumed. Critical
uses the shared formula compiler. Changed source/cost declarations and world
transitions invalidate later rolls; lost replies are not automatically replayed.
No target-save workflow is imposed on the caster.

This partially addresses repeat use, not automatic active-mark tracking. The panel
states that the spell's continued activity is resolved at the table. Move/retarget
cost declarations are verified slot-free but target application, concentration,
expiry, target death and dependency cleanup remain deferred/separate. Explicit
native source fixtures, the complete consumption regression and responsive browser
cases cover this checkpoint. Core/SDK contracts and live actors are unchanged.


## Current disposition after the December 7 checkpoints

| Finding | Current disposition |
| --- | --- |
| AF-01 | Confirmed-use roll continuation implemented for simple, combined, dice-based, variable-linked and destructive costs. Depleted/deleted sources retain paid roll descriptors bound to the confirmed post-use character. Supported actor-effect, configured-form and item-enchantment applications now compose their costs under one journal. Unsupported lifecycle profiles retain their documented boundaries. |
| AF-02 | Qualified 2024 True Strike weapon flow implemented, including persisted visibility defaults and bundled profile provenance. Other weapon-spell semantics are not inferred from this mapping. |
| AF-03 | Qualified 2024 Divine Smite alternatives share one paid-use receipt, including forwarded free casting. Table-resolved hit/critical choices supported. Ordinary other damage activities remain available; arbitrary prose-trigger interpretation and automatic original-hit/target association are not claimed. |
| AF-04 | Numeric-duration weapon buffs remain within the existing time/combat deferral. Ordinary weapon use remains independent; supported permanent/rest applications compose their declared costs. Numeric timing is not converted into permanent behavior. |
| AF-05 | Qualified Hex/Hunter's Mark repeat damage connected without recasting. Move-mark costs remain zero; authoritative active-mark/recipient/retarget cleanup is not implemented. |
| AF-06 | Existing individual damage/save controls remain; automatic turn/save/effect/lifecycle composition remains deferred/separate. |
| AF-07 | Player effect inspection separates definitions, application and current applicability; technical raw fields remain opt-in. |
| AF-08 | Existing owned-character permissions retained. General NPC/scene-token targeting is not added. |

A follow-up read of the pinned native sources confirms Shillelagh profiles use
60-second effects, Magic Weapon 3600 seconds, Searing Smite 60 seconds, and Spirit
Guardians 600 seconds. Hex/Hunter's Mark profiles use 3600-second effects and
concentration; Spirit Guardians also requires concentration. All those effect
profiles specify turn-start expiry. They cannot be treated as permanent merely
to connect their buttons. This is source evidence for the existing deferral, not
permission to defer unrelated module-owned work or a claim that all coverage is
complete. Operator acceptance of the new connected flows remains outstanding.


## December 7 — AF-01 compound-cost continuation

Roll continuation no longer uses the single-slot/single-use shortcut predicate.
An exact activity's damage/healing controls can follow a fully confirmed
deterministic multi-charge or combined resource payment. Existing cost review and
execution remain authoritative; partial payment cannot authorize the roll.
Random costs, deleted source items, alternate linked casting and required-effect
composition remain open. The affected consumption suite includes a before/after
regression, paid-level retention, no duplicate spending/rolling and a lost second
payment reply. No UI, Core contract or live character changes are required.


## December 7 — AF-01 fixed alternate casting

Fixed Forward methods now retain the canonical cached spell's challenge and the
selected payment's level, including after the final charge. Existing eligibility
and exact method identity are rechecked; a missing method cannot become standard
casting. The linked-spell regression covers attack/damage, paid-level rejection,
last-charge use, unchanged slots and duplicate requests. Variable-charge methods
still require pre-spend capacity handling; random/destructive and required-effect
composition remain open.


## December 7 — AF-01 resolved cost dice

The confirmed resolve-cost receipt now carries follow-up descriptors built from
the final cost and paid options. Parent confirmation still gates execution, so
an unaffordable random result, lost cost reply or partial payment cannot produce
a follow-up roll. Status and execution share the same receipt reader. Focused
regressions reproduce the former missing continuation and verify final scaling,
no replay, unavailable funds and uncertainty. Variable linked capacity, destructive
source handling and required-effect composition remain open.


## December 7 — depleted and consumed sources

Variable/last-charge casting and consumed items now retain validated use descriptors
through a final post-payment fingerprint receipt. The deleted item is not restored;
current ownership/context and unchanged post-use source are mandatory. Paid options
cannot be replaced and the existing child receipts prevent duplicate rolls.
Focused regressions cover a last potion, exhausted variable range, replacement
levels and external edits. Required-effect composition remains the open AF-01
application boundary; timing/scene automation stays explicitly deferred.


## December 7 — composed actor-effect uses

Supported character-effect applications now combine the selected resource costs
and effect/rider writes in one journal. Recipient/profile validation happens
before spending. Cost dice resolve once; unaffordable results apply nothing.
Conditional riders are recalculated against the post-payment recipient, with
reserved canonical steps. Partial/lost replies never replay payment or effects.
A confirmed cast can also retain its exact supported application; applying it
uses a server-issued child identity and does not charge again. Utility uses with
a supported application open that selection before payment. Unsupported timed,
concentration and scene effects do not suppress independent ordinary casting.

Consumption, linked-spell, actor-effect suites and explicit module typing pass.
Nine isolated responsive browser cases pass, including both combined application
and paid continuation, lost replies, stable identity and no extra cost requests.
Phone/desktop dialogs were visually inspected; this is fixture evidence, not live
Foundry acceptance. Forms and item enchantment cost composition remain under
review; this checkpoint does not close the entire follow-through audit.


## December 7 — selected follow-through implementation closeout

The four proposed checkpoints now have implementations and representative flow
coverage. This closes the selected module-owned implementation pass, pending the
operator’s visual/table review. It does not expand the rules catalog’s coverage
percentage or claim every spell, feature or native hook is executable.

1. **Activity identity:** ordinary versus qualified enhanced weapon choices remain
   distinct; inert templates and uncertain applicability are inspectable without
   disabling normal attacks. Qualified2024 True Strike retains weapon selection,
   spellcasting attack and damage. The operator confirmed the persisted-source fix.
2. **Connected use:** paid slot/method/level/amount stays attached to validated roll
   descriptors, including combined/random costs, final charges and consumed items.
   Child receipts prevent replay. Supported utility effects, configured forms and
   enchantments preflight their choices before charging, then apply under the same
   journal. Already-paid actor-effect continuation does not spend again.
3. **Additional/repeat damage:** qualified2024 Divine Smite alternatives share one
   paid choice; Hex/Hunter’s Mark bonus rolls create deliberate repeat events without
   recasting. Ordinary Sneak Attack/other damage descriptors remain rollable. Hit,
   critical and trigger eligibility are table choices; no target AC/hit inference
   or arbitrary prose automation is introduced.
4. **Application boundary:** supported permanent/rest/display profiles, form
   replacement/reversion, enchantment bundles and their local removal retain the
   existing planners and SDK writes. Random costs resolve once; lost/partial replies
   stop before later writes and cannot replay. Removal of an enchantment is free.
   World/ownership loss halts application; upcast forms retain the paid level.

The unchanged deferrals still prevent automated timed Shillelagh/Magic Weapon,
Searing Smite turn effects, Spirit Guardians recurring target resolution, and
Hex/Hunter’s Mark concentration/retarget cleanup. Summon/creature Transform, general
NPC/scene actors, Bastions and the native-runtime experiment remain deferred.
Independent casting/rolling remains available where applicable. Unrecognized
custom mechanics require an explicit mapping, never a spell-name fallback.

Final operator checks:
- Zanna: normal Quarterstaff versus True Strike weapon attack/damage.
- Cast/upcast and limited free use: correct pool once, paid-level follow-up rolls.
- Divine Smite: choose normal or Fiend/Undead damage, including Critical hit.
- Hex/Hunter’s Mark: repeated bonus damage without another initial payment.
- A supported effect/form/enchantment: choose its target/profile, apply once, verify
  the cost and resulting character/item together; cancel before submission changes
  nothing. Enchantment removal must not consume another use.
- Switch world/character or disconnect with a dialog open: no old use may execute
  in the new scope. Uncertain completion refreshes without an automatic second use.

Verification distinguishes isolated module/browser evidence from native/operator
acceptance. The maintained deep suite passed86 module and9 tooling suites. New
focused form/enchantment/effect checks include malformed resource inputs, stale
previews, payment readback loss and interruption. Responsive fixtures passed at
390/820/1440px, with phone/desktop application dialogs visually inspected. No live
character, Core configuration, module version or compatibility floor was changed.


Delivery validation also passed explicit typing of567 module files, isolated
manifest/import/logging/navigation/world-state checks and packaging of all three
entry points. Final responsive run passed9 cases; temporary browsers were closed.
Changed Markdown links and whitespace checks passed. Public Core SDK/API contracts,
module authoring/manifest/UI guides and compatibility versions are unchanged.
README, architecture, testing guidance, changelog, audit index and this ADR/audit
were reconciled together; no embedded screenshot or release metadata was changed.


## December 7 operator correction — Cast and Smite

Operator review found that Cast still flashed a resource dialog and Smite's cost
and damage dialogs were too elaborate. The earlier mounted checks held review
only; a new held Actor refresh reproduced the flash after confirmed execution.
Cast now keeps its inline spinner during that refresh, without an application
delay. Failed refresh feedback remains visible.

Qualified additional-damage uses now show one concise form: slot or configured
free-use method, damage alternative, critical-hit toggle and formula. “Use and
roll damage” explicitly pays and rolls through the existing parent/child journals;
it neither rolls the original attack nor chooses a target. Ordinary simple costs
have no before/after accounting list, and there is no second roll dialog or
continuation panel. Saved Core roll visibility is respected. Complex/custom costs
retain their required choices. Paid-but-unconfirmed damage cannot be automatically
replayed. Final operator acceptance remains pending; this corrects presentation,
not the standing scene/time/concentration deferrals.

Validation: focused consumption tests (including native paid/free Smite), explicit
568-file typing, isolated module compliance/packaging and nine responsive fixtures
passed. Phone/desktop Smite screenshots were inspected; temporary browsers closed.
The refresh-delay regression failed before the display fix and passed afterward.
No live character or production test was performed.


### Operator reference correction — separate use and damage

The supplied Beyond screenshot shows two Divine Smite methods: Use for the
once-per-long-rest resource and Cast for a spell slot. This supersedes the
preceding one-submit design. Action/bonus-action activation does not determine
the payment label. The sheet now exposes both configured methods independently,
collapsing qualified normal/Fiend damage alternatives only within the same payment
group. Exhausting Use does not consume or disable available slot casting.

Ordinary shortcuts spend without opening a resource modal or automatically rolling
damage. The confirmed paid context offers optional inline damage/critical controls;
Done discards that presentation without rolling. Arbitrary multi-activity choices
retain their inspector. Existing visibility, owner/world checks and single-child
receipts remain; the Cast-refresh display fix is retained.

Validation: native-data consumption regressions, explicit568-file typing, isolated
compliance/packaging and nine responsive browser cases passed. Phone methods and
desktop optional damage were visually inspected. No live character was changed;
operator acceptance remains pending.


## December 29 local interaction checkpoint

Tested the working module with Core 0.27.1 against the authorized local Foundry
14.371 / D&D 6.1.2 world, signed in as passwordless ptest. These are SheetDelver
interaction checks against native persisted documents, not a claim that the native
Foundry browser was used to independently calculate every result.

| Check | Observed result |
| --- | --- |
| Zanna normal versus True Strike | Normal Quarterstaff attack rolled `1d20+2`; True Strike rolled `1d20+7`. Normal damage preview was `1d6+(-1)`; True Strike showed `1d6+(4)` weapon damage and separate `1d6` radiant damage. Neither path changed items, effects or resources. Damage previews were inspected, not submitted. |
| Krusky free Divine Smite | Use changed spent uses 0→1, left level-one slots at 4, disabled Use and retained Cast. Optional Fiend/Undead damage rolled `3d8`. |
| Paid Smite | Cast changed level-one slots 4→3 with no inserted dialog observed by a DOM mutation observer. Optional critical normal damage rolled `4d8` without another payment. |
| Cancel and upcast | Cancelling a level-two selection changed nothing. Submitting it changed level-two slots 2→1 and left level-one slots at 3. Its Fiend/Undead follow-up rolled `4d8`, retaining the paid level. |
| Session loss | Logging out with True Strike's weapon dialog open removed the dialog; the subsequent actor request returned 401. World-switch and ownership-demotion cases were not repeated here. |

All three modified resource fields were restored from the pre-test baseline.
Krusky's system/effects and item gameplay data then matched that baseline; native
modification timestamps changed as expected. Zanna's gameplay data was unchanged.
Five test roll messages remain in the sandbox chat as evidence; no previous chat
messages were removed.

**Open UI follow-up:** after casting from the spell detail inspector, the inline
paid-use damage controls are behind that still-open inspector until it is closed.
Quick Cast/Use from the list does not have this obstruction. Correct the transition
without losing cancellation context or repeating payment, and add mounted coverage
before declaring the detailed casting path accepted.

Still unverified live this round: repeat Hex/Hunter's Mark damage, supported
cost-plus-effect/form/enchantment application/removal, world switching and ownership
loss. Existing isolated evidence remains valid but is not a substitute for those
live checks. No time/combat/concentration/scene/Bastion scope was reopened.

The published-toolchain checkpoint also passed host-presentation/condition tests,
explicit typing of 568 module files, module compliance and isolated packaging.
Runtime minimums and module version remain unchanged.


### December 29 follow-up — inspector transition corrected

The preceding open UI finding is now corrected: `CatalogDetailModal` observes the
existing paid-use operation identity and closes when a newly confirmed use creates
inline follow-through. It does not close for cancellation, failed preparation or
failed refresh, or merely because an older paid use already exists when opened.
No command, resource rule, endpoint or retry behavior changed.

The mounted regression failed before the fix with Divine Smite's inspector still
visible after payment. The complete nine-case workflow suite then passed at
390/820/1440 pixels, including cancellation with zero execution, delayed refresh,
one payment and one follow-up roll, and reopening details after a completed use.
Explicit typing of all 568 module files passed. Phone and desktop follow-up
screenshots were inspected; these are local test artifacts, not README replacements.

Live retest on the same authorized Core 0.27.1 / Foundry 14.371 / D&D 6.1.2 sandbox:
cancel kept details open and slots at 4; deliberate casting changed slots 4→3,
closed both dialogs, and exposed the damage controls within the viewport. The
Fiend/Undead control rolled `3d8` while slots stayed at 3. Details reopened normally.
The slot was restored and full system/items/effects matched the baseline. One new
test chat roll remains. ptest was logged out after testing. This closes this UI
finding only; the other live acceptance cases above remain open.


### December 29 remaining acceptance checks — completed

User selected all three remaining cases. Tested Core 0.27.1 / Foundry 14.371 /
D&D 6.1.2 on the local sandbox with a disposable D&D
character owned by ptest. The native GM browser created and cleaned up the fixture;
ptest's authenticated module APIs performed the game operations. Hex/Hunter's Mark
used the tracked native-source spell fixture; application profiles were purpose-built
permanent effect/form/equipment fixtures. This verifies native persistence and
request lifecycle, not independent native calculation parity or arbitrary spell coverage.

| Acceptance case | Observed result |
| --- | --- |
| Repeat Hex/Hunter's Mark damage | Each initial cast spent one slot (4→3→2). Each permitted a normal `1d6` and critical `2d6` follow-up without another slot payment. Replaying an invocation created no duplicate chat roll. |
| Cost plus actor effect | One use and one effect were applied; repeating the same operation changed neither again. |
| Cost plus enchantment | One use and one target-item effect were applied; duplicate submission was idempotent. Removal spent nothing. Opening then closing the mounted enchantment dialog changed no resources or effects. |
| Cost plus form | Entering spent one use and created one form; duplicate submission changed neither. The initial removal exposed a defect: it spent a second use, and depleted uses blocked leaving. The correction below passed against the same native actor. |
| Ownership loss | Revoking ownership of only the disposable actor removed the open enchantment dialog. The held action returned 403 with gameplay state unchanged. Restoring ownership did not revive it: execution returned `rejected-zero-write`, with slots still at 2. |
| World transition | D&D → Setup → CoC7 removed the open dialog and required login. The old D&D request returned 401. After returning to D&D and a fresh ptest login, the old reviewed action returned `rejected-zero-write`; slots remained 2 and no dialog reopened. |

**Form correction:** removal now validates the source/world token and current
ownership without requiring or spending activation resources. The UI hides
activation costs for No form and uses a Remove form button, disabled when no form
is present. Entering a form still pays normally. In the live retest, entering
spent the final use (2→3); leaving removed the form with uses still at 3, despite
the preview reporting insufficient activation uses. Replayed removal changed nothing.

The new server regression failed before the fix (expected confirmed removal, got
rejected-zero-write), then passed. It covers stale tokens, exhausted removal,
idempotent replay and already-empty removal. The nine-case mounted workflow suite
passed at 390/820/1440px, including disabled exhausted activation and enabled free
removal. Explicit typing of 568 module files, compliance and isolated packaging
also passed. The phone form screenshot was visually inspected.

All temporary actor data and four new roll messages were removed. Existing
characters and prior chat were untouched in this round. Original D&D world restored;
owned ptest/GM sessions and test services closed. The user-owned Foundry server
remains running. The previously reported Core behavior retaining `/actors/:id`
while displaying No World Available was observed again; its separate deferral is
unchanged and it did not preserve or execute the pending module action.

These three selected live gates are complete. Final operator reassessment and Git/PR
publication remain separate; ADR-0008 is not being silently closed. No new Core
work, version/floor change or time/combat/concentration/scene scope was introduced.


### December 29 operator acceptance and closeout

The owner confirmed casting “looks good and works as expected,” then reviewed the
disposable form fixture and confirmed it “works as intended.” The supplied test
sequence covered Long Rest recovery, cancel-before-apply, Strong Stance Strength
10→12→10, exhausted free removal, and Swift Stance movement30→35→30ft. This is
operator-reported acceptance, distinct from the agent-observed live API checks.

The custom fixture originally had one use with no recovery declaration. Its
explicit Long Rest `recoverAll` rule was added so the operator could repeat the
check; no rest implementation changed. The fixture remains in the local sandbox
for review and has not yet been deleted. No user session/server was interrupted.

ADR-0008's selected scope is now Completed. Earlier pending statements are dated
history. Separate rule deferrals, Git/PR/CI publication and release remain outside
this acceptance decision.
