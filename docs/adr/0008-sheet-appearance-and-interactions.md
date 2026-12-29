# ADR-0008: Sheet appearance and play interactions

December12 placement clarification: retain a titled Defenses block as the bottom
row below stats, containing only the icons. Individual defense labels stay hidden
except for hover/accessibility. Empty defenses still omit the block; Training
remains sheet-only. Optional SDK `section` supplies this placement without module
CSS or moving existing active condition badges. This supersedes earlier wording
that removed the Defenses block itself.


**Status:** Completed — selected interaction scope accepted December 29, 2026
**Date:** 2026-12-05

## Evidence and decision

The owner-authorized Beyond review of Spurt (character 149468806) inspected
appearance galleries, light/dark mode, casting, upcasting, limited uses, inventory,
conditions, rest controls and mobile panels. Ordinary casts and limited uses acted
directly; the tested resources were restored. Rest selection was inspected without
completing a rest. This extends ADR-0007's public, read-only comparison; it does not
invalidate its implemented layout or claim native rules parity.

Keep the accepted SheetDelver layout, persistent statistics, prominent tabs, shared
SDK navigation and modal convention. Improve the shared visual language and action
hierarchy across all tabs rather than adding isolated per-field treatments. Use
original CSS/vector geometry and existing licensed fonts; do not copy Beyond art.
Rules and command descriptors remain the source of behavior. Server authorization,
fresh-state validation, the command journal and uncertain-write recovery remain.

## Checkpoints

1. Shared visual foundation and character appearance: stat frames, typography,
   controls, panel/inspector treatment and real theme previews. The sheet’s Theme
   chooser saves each character’s theme and surface independently.
2. Cast/use flows: relevant choices, action-specific labels, concise feedback and
   one meaningful commit where the existing operation semantics permit. Preview
   internally for simple costs; show destructive/complex or unresolved changes.
   Do not silently combine resource spending, rolling and target application.
3. Cohesive rest surface: preselected rest type, relevant recovery choices and
   hit-die access in context, retaining edition/configuration and failure behavior.
4. Shared inspectors and management: play-first details, counters, searchable
   picking, direct editing and inline recoverable errors across document types.
5. Appearance/responsive review: martial and caster, light/dark, desktop/phone,
   keyboard, busy/error/reconnect. Preserve every covered command and variant.

## Current checkpoint disposition

All five selected checkpoints are complete. Earlier operator reviews accepted
appearance, filtering, slot controls, rests and the compact bottom-row Defenses
block. December29 live acceptance covered casting/paid follow-through, repeat
Hex/Hunter’s Mark damage, composed effects/forms/enchantments, cancellation and
ownership/world transitions. The final form-removal defect was corrected with
server and responsive UI regressions and a live persisted-document retest.

The owner then confirmed casting works as expected and verified the disposable
form review, including Long Rest replenishment, cancellation, applying a stance
and free removal with exhausted uses. The fixture initially lacked a recovery
rule; adding its explicit Long Rest recovery corrected the test configuration,
not the rest implementation. These user confirmations complete the selected
operator acceptance gate. Details and evidence limits remain in the
[interaction audit](../audits/2026-12-05-sheet-interactions.md).

This disposition supersedes dated “next/open/pending” statements below while
preserving their history. It does not claim every published spell or independent
native calculation parity. Commit/PR/CI publication and release are separate;
no release or compatibility version is changed by this closeout.

Backdrops/additional portrait frames remain unselected. Scene/time/concentration,
Bastion and native-runtime deferrals are unchanged and do not block this ADR.

## Preference ownership

Character appearance stays in the sheet’s Theme dialog. Existing character theme
flags remain authoritative, with a class default when absent. Theme and surface
save through public SDK Actor mutations; preserve ownership checks, report failed
writes and retain the last successful selection. Do not use a browser/world-wide
appearance fallback or overwrite other characters. Theme default retains class
surface choices. No SDK floor increase or new server preference service.

The initially proposed general Settings panel and browser/world override were
withdrawn after the user clarified character ownership. No such panel is shipped.
SDK tabs remain the mechanism for future general D&D settings; add a panel when
there are actual general controls, not an empty placeholder.

Backdrops and additional portrait-frame choices require deciding how they compose
with Core's world background. They are a later appearance checkpoint, not permission
to replace that host behavior or add asset downloads/uploads implicitly.

## Boundaries and acceptance

No Core/sibling changes, rules coverage increase, release/version bump, native
browser runtime or resurrection of deferred scene/timer/Bastion work. Styling must
not conceal unsupported data, disable access to variants or change authorization.
Use shared-component checks and visual inspection rather than per-field matrices.
Record actual implementation, automated checks and operator acceptance separately.


## Checkpoint 1 — December 5

Shared sheet/inspector controls use original double-line frames, an AC shield,
ability-score medallions, accent tabs and consistent focus/disabled states. The
quick chooser previews stat tiles and edits the character’s theme and independent
surface. General Settings registration and manifest preferences were removed
before commit following the scope clarification. Existing versions/floors remain.

The earlier world-wide prototype passed isolated typing, package and browser
checks but is superseded. The corrected character-specific implementation passed explicit543-file typing,
isolated module validation/dry bundles and nine mounted character/viewport cases,
including saved choices, character isolation, permissions and failed saves.
Desktop and phone screenshots were reviewed; test browsers were closed. These
are isolated fixtures, not native command or operator acceptance.
Operator visual review remains pending. Checkpoints2–5 remain open; resource
spending, rests and inventory execution have not been simplified here. No rules
coverage estimate changed. Backdrop/frame options remain a later decision.


### Theme contrast correction

Operator review found nested dark preview tiles inherited Cleric's dark text,
while clickable sheet values used accent text instead of the preview foreground.
Each theme boundary now declares its own text palette before class/surface overrides;
roll/edit values use the same foreground token as preview values. Accent borders
and labels remain themed. Mounted checks compare preview/character foregrounds
and nested light/dark palettes at all three viewports; nine cases passed. This
corrects presentation only, with no character or persistence changes.


### Class palette distinction

Operator review identified four similar pairs. Sorcerer now uses amber-orange,
Warlock magenta/plum, Ranger teal and Wizard indigo. Barbarian red, Bard violet,
Druid olive and Monk sky blue remain. Updated accents, borders, glow and tinted
surfaces together; saved class theme IDs are unchanged. Reviewed the actual CSS
rendered across all twelve choices in theme-default, light and dark surfaces.
No behavioral changes or additional rules tests are needed for these color values.


### Light surface treatment

Light mode now uses visible class-tinted panel, control and header fills instead
of relying on thin colored borders. The main sheet canvas remains neutral and
has no theme-glow gradient. Preview tiles show the same panel fill. Reviewed all
class previews and confirmed the light canvas resolves to the neutral background
with no background image. Character preference storage is unchanged.


### Original-color lightening and neutral chooser

Further operator review rejected accent-derived pastel fills. Light mode now mixes
white into each class’s original card/control/header surface colors; the original
class surfaces remain separately named tokens so no new palette is invented.
The neutral sheet canvas remains unchanged. The appearance chooser alone has a
neutral frame, controls and text independent of the selected character theme;
preview tiles retain their own theme boundaries. Other dialogs retain normal sheet
styling. Explicit typing and nine mounted cases passed, including an assertion
that changing themes leaves the chooser background unchanged. Visually reviewed
the chooser and palette comparison; native/operator acceptance remains separate.


### Alpha correction — supersedes white-mix lightening

The user explicitly rejected mixing white into the original surfaces. Light mode
now preserves original RGB channels with85% alpha using relative rgb(), retaining
original theme text/accents. The neutral canvas and chooser are unchanged. Earlier
white-mix and accent-tint decisions above are historical, superseded proposals.
Palette rendering was visually reviewed across all choices; the computed Bard
background was checked against its original source color and alpha. No opacity
is applied to text or the whole card.


### Host-aware chooser and representative canvas

User clarified neutral means Core’s selected light/dark appearance, not fixed white.
The chooser now consumes inherited Core player surface/text/border tokens and its
native control color scheme follows the host appearance attribute. It does not
persist or duplicate a Core preference. Each preview exterior represents the sheet
canvas, with class colors confined to the inner ability card. Theme-default/Light
canvases are neutral light; explicit Dark canvas is neutral dark. Actual catalog
and fallback sheet canvases use the same token. Original panel RGB/alpha remain.


### System-default surface inheritance

Operator review clarified that the default surface must follow Core appearance,
not force the previously selected light canvas. The selector now says System
default (persisted value `theme` unchanged). Its canvas, panels and preview tiles
respond to the host light/dark attribute; explicit character Light/Dark remain
independent overrides. No duplicate preference store, subscriptions or Core changes.
This supersedes the earlier statement that Theme-default always uses a light canvas.


### Dark class palettes — supersedes shared gray surfaces

User review rejected the generic dark-gray override because it erased class fills
and made the canvas darker than panels. Dark and system-inherited Dark now reuse
each class’s original card/header/control colors and use its lighter raised shade
for the canvas. Cleric has a silver/slate dark variant because its original palette
is white. The chooser still follows Core; Light alpha behavior is unchanged.
Mounted checks verify twelve distinct dark panel colors and a lighter canvas than
card for every class, alongside host-default inheritance and explicit overrides.

Light-card opacity tuning: the December5 operator review requests80% alpha for
card surfaces, retaining the original RGB channels; other light surfaces remain85%.


## Checkpoint 2a — spell navigation and casting

The operator accepted appearance and selected Beyond-style spell controls. The
Spells tab filters All, Cantrips, available levels, Concentration and Ritual using
evaluated cells. Level headers show the matching normal/pact slot pools, available
and consumed counts, and retain the existing counter editor. Unknown values remain
unavailable; cantrips show At will and have no Cast button.

A leveled spell's Cast button uses its existing activity consumption descriptor.
One unambiguous activity reviews through the server journal and automatically
executes only an exact one-slot decrement. Additional costs, deletions, random
costs and unresolved requirements stay in the review flow. Multiple activities
open the inspector for selection; upcasting and special casting choices remain
available in the activity resource controls. A lost acknowledgement retains the
operation reference for status recovery and is never automatically replayed.
Rolls and target effects remain separate. No new rule execution or Core contract.

Appearance acceptance does not close remaining use/rest/inspector refinements.

Verification: explicit module typing, shared consumption/journal regressions and
host-presentation checks passed. Nine mounted character/viewport cases passed,
including filter selection, direct casting, complex-cost review and lost-response
recovery. Desktop and phone captures were visually reviewed; test browsers closed.
These are isolated fixtures; live operator casting acceptance remains pending.


### Operator correction — slot boxes and inline casting

The initial numeric slot control and available/consumed prose were rejected.
Headers now show Slots followed by one box per slot (filled consumed, empty
available; corrected after operator review); direct toggles spend/restore one through the existing SDK edit path.
Separate pact pools and inline save failures remain. The previous modal editor
is no longer the level-header interaction.

The initial quick-cast flow mounted its review modal during loading and closed it
on success, causing a flash. Ordinary casting now displays a spinner in the Cast
button without mounting a dialog. Only actual choices, complex review or recovery
open the resource dialog. The journal and server execution are unchanged.

Correction verification:546-file typing and nine mounted viewport/character cases
passed. Direct slot writes, failed persistence, inline spinner, zero modal opens
for ordinary casts and existing complex/recovery flows were checked. Desktop
slot-box rendering reviewed; live operator acceptance remains pending.

### Operator correction — Cast/Use availability

The row shortcut now uses the shared resource planner for its label and enabled
state. Ordinary Cast spends its base-level pool (or configured pact pool); when
that pool is empty it disables, regardless of higher slots. Deliberate upcasting
remains available in the inspector without an automatic alternate-level prompt.

Configured free grants show Use and consume their granting item/activity's uses,
without an added caster slot. Depleted uses disable the button. Grants explicitly
requiring slots retain those costs; origin and name do not imply a free cast.
One non-destructive use follows the existing inline spinner and journal flow.
Multiple/random/destructive costs still review, and uncertain writes still recover
by operation status. This changes presentation and confirmation policy, not the
underlying grant-consumption rules or any Core/SDK contract.

Verification: shared consumption and linked-spell regression suites passed,
including exact free-use versus slot-required writes and depletion boundaries.
Nine isolated mounted cases passed at390/820/1440: Cast disables with higher
slots available, Use runs with no slots, then stays disabled when slots restore.
Inline spinner, complex review and lost-response status recovery still pass.
Desktop/phone captures checked; test browsers closed. Native/operator acceptance
of this shortcut refinement remains separate.

### Sheet-wide category filtering

The user accepted Cast/Use and requested matching filters on the remaining content
tabs. A shared control now covers Actions (All, Attack, Action, Bonus Action,
Reaction, Other, Limited Use), Inventory (All, Equipment, Backpack, Attunement,
Other), Features & Traits (All, Class Features, Species Traits, Feats), Background
(All, Background, Characteristics, Appearance) and Notes (All, Orgs, Allies,
Enemies, Backstory, Other). Spells reuses that same control.

Filters select evaluated descriptors without changing commands, rules, visibility
or saved values. Actions may match multiple categories. Explicit feat types win
over advancement origins. Equipped/carried inventory and attunement are separate
facets; custom and unidentified items remain reachable under All/Other. Narrative
categories use existing biography/characteristic and shared character-note fields,
not new or private Foundry data. Search remains combined with category selection.
No coverage increase, SDK change or saved preference is introduced.

Verification:548-file typing and shared host-presentation/facet regressions passed.
Nine mounted cases passed at390/820/1440, selecting all new filters, intersecting
inventory search, restoring All, and retaining spell/inspector/appearance checks.
Desktop and phone action-filter captures reviewed; test browsers closed. All
requests were mocked. Operator acceptance of the new categories remains pending.

Saving-throw alignment correction: the initial separate marker column shifted
the label and bonus right and was rejected in review. Both now center on the full
tile, with the larger proficiency marker absolutely positioned at the upper left.
Description-list semantics and training indicators are retained. Isolated rendered
geometry checks passed at390/820/1440. No rule, roll or resource behavior changed.


### Roll dialog audience and manual input

Operator review found D&D's custom configuration dialog hardcoded Public Roll and
omitted manual input. The dialog now reads/writes the same browser preference as
Core's SDK roller. It keeps D&D's prepared ability/weapon/scaling/critical fields,
which the generic SDK modal cannot currently render. Execution/chat remain shared
Core services; no separate dice transport or engine is introduced.

Ordinary catalog rolls offer a clearly labeled manual final total. The module
adapter first validates the current supported descriptor and choices, then reports
the numeric constant as Manual total, without adding bonuses or rolling dice.
Empty/non-finite values and unsupported choices cannot bypass the normal gates.
Journaled death saves and activity responses retain their execution contracts;
a final total cannot substitute for the natural die needed by death-save outcomes.
Initiative's existing SDK manual total remains unchanged. No new rule-coverage
claim, Core change or compatibility/version increase.

Verification: shared roll regressions and548-file typing passed. Nine isolated
mounted cases passed at390/820/1440, including inherited/persisted audience and
manual totals without duplicate modifiers. The checks caught an opening-time
Public Roll flash; reading the preference during dialog initialization corrected
it before acceptance. Desktop/phone manual-input captures reviewed; test browsers
closed. Native chat delivery and operator acceptance remain unverified here.


Action ordering correction: group labels/order now come from the same filter
definitions, replacing activation-text grouping with source-order ties. Attack
comes first, followed by Action, Bonus Action, Reaction, Other and Limited Use.
Rows belong to their first matching group and remain discoverable in overlapping
filters, without duplication or changes to action costs. Shared presentation/facet
checks passed; rendered group ordering checked at390/820/1440.


Inventory category correction: user requests the filter names match the list
sections. Both now share one definition for Weapons, Equipment, Armor, Consumables,
Tools, Containers, Loot and Other items, preceded by All in the filter bar. Armor
and shields use the existing mapped armor classification. This supersedes the
equipped/carried/attunement facets above; equipped and attuned state remain visible
in item rows/inspectors. Unidentified entries stay under Other items with no hidden
properties exposed. Container contents retain their type and container label.

The user reconsidered excluding attacks from Action and confirmed that their
overlap is correct. Action/Bonus Action/Reaction membership and Limited Use remain
unchanged, while the All list keeps attacks first. No activity-rule change.

Verification: shared presentation/facet and physical-inventory suites passed,
as did548-file typing and nine mounted workflow cases at390/820/1440. Inventory
category/search behavior and preserved Action/Attack overlap were exercised.
Desktop/phone inventory captures reviewed; isolated browsers closed. No live
character writes or Core/configuration changes.

## Sheet-wide interaction policy — December 5 operator clarification

The user rejected status/review/inspection controls as player workflow across the
sheet, not only in Rest. The [interaction audit](../audits/2026-12-05-sheet-interactions.md)
inventories reachable dialogs, identifies three overlapping command interaction
paths, and sequences shared cleanup. Players choose game actions and genuine
inputs; validation, receipt reconciliation and refresh belong behind the scenes.
Completed operations must retire automatically. Closing/reopening shows a fresh
form. Lost responses must not silently replay mutations, and genuine uncertainty
must not be misreported as success. Keep meaningful destructive consequences
visible in the action's form rather than adding generic review steps.

This selects interaction consolidation within checkpoints2–5. It does not authorize
new rules, Core/SDK changes or hiding unreliable values. Rest is the first reference
implementation; other rows in the audit remain open until independently verified.


### Rest reference checkpoint

Short/Long Rest now open distinct, automatically loaded recovery summaries. Short
Rest includes existing Hit Dice spending in context. One Take Rest action performs
a fresh review and applies an unchanged plan; a changed plan refreshes the visible
choices before another deliberate submission. Opening/cancelling creates no
journal or writes. Completed receipts retire automatically, including when a lost
response is confirmed by an internal lookup. Old results no longer replace a new
rest. Pending execution is queried without replay; partial/uncertain results stay
explicitly incomplete and reload current character values. This does not implement
the shared Hit Dice control's interrupted-operation cleanup, which remains next.

Verification: shared recovery/expiry/exhaustion regressions and548-file typing
passed. Nine mounted cases at390/820/1440 passed, covering read-only opening,
one-click execution, old Long Rest → fresh Short Rest, lost response without
re-execution, changed plans and existing casting/filter/roll/appearance behavior.
Stable phone Short Rest and desktop Long Rest captures were inspected; opening
animation is disabled in captures. Test browsers closed, all transport mocked.
No native rest or production character mutation was performed. Native/operator
acceptance and the remaining interaction audit rows remain open.


### Rest selection refinement

The operator selected Beyond-style Hit Dice boxes and recovery options for both
rests. Short Rest presents one class row per pool with formula/total and persisted
consumed boxes. Select available dice, then Take Short Rest to roll/spend/heal and
recover eligible resources. Roll selected Hit Dice optionally handles incremental
spending within the same rest without repeating short-rest resource recovery.
Automatic healing defaults on; manual application retains rolls and consumed dice.
Long Rest restores the same pools according to the active Foundry world's edition,
not a per-rest player override. The next Short Rest reads those restored counts.

The always-visible new-day control is superseded by conditional daily recovery,
unchecked unless the player elects it for an applicable manual-calendar resource.
A contextual maximum-HP option resets only a recognized stored adjustment, never
arbitrary ongoing effects; off by default for Short Rest, on for eligible Long Rest.
Selections and fresh plans remain authorized/fingerprinted/journaled server-side.
This extends module-owned rest interaction; scene/timer/Core deferrals stay parked.

Recovery and standalone Hit Die regressions pass, including separate class pools,
manual healing, per-die Constitution/cumulative caps, modern/legacy restoration,
invalid/overspent selections and duplicate/lost-response behavior. Nine mounted
phone/tablet/desktop cases pass. Native/operator rest acceptance remains separate;
remaining sheet-wide interaction audit items are not closed by this refinement.

Final phone/desktop review passed six mounted cases after tightening the dice-only
freshness comparison and expressing Long Rest dice recovery as available counts.
Settled Short/Long Rest captures were inspected. An initial narrowed visual runner
omitted characters required by its later assertions; that harness attempt failed,
then passed with the required fixture set restored. No application regression was
inferred from that harness error. Test browsers closed; native rest remains untested.

### Shared one-action interaction checkpoint

Following operator acceptance of the rest controls, the one-action family now
handles receipt reconciliation internally. Inventory/HP/form/effect/response/
enchantment/spell-cache controls retain player inputs and action labels during
execution. Lost replies and reopens use bounded read-only status checks; stale
world/user/ownership results cannot refresh or notify a new context. Terminal
incomplete results are visibly unsuccessful, never replayed. Server journals,
permissions and rules remain unchanged. Effect/profile previews refresh internally;
only actual read failures expose a retry. Mounted shared lifecycle and phone/desktop
inventory checks passed with mocked SDK transport; native acceptance is separate.

### Reviewed costs and temporary HP

Advanced resource dialogs now load costs automatically and use one Cast/Use action.
A read-only consumption preview shares the authorized planner; fresh review is
compared to displayed costs before execution. Unexpected costs remain visible and
require a deliberate action, not a technical Review/Apply sequence. Random rolls
and destructive costs stay explicit. The shared command helper retains server-issued
review IDs and reconciles lost replies without replay; temporary HP reuses it for
one Save. Linked spell prerequisites resolve on opening, with replacement consent
preserved. Consumption/temp-HP backend and mounted workflows pass; native
acceptance and diagnostic presentation remain separate.

### Player-facing diagnostic separation

The selected sheet interaction audit is implemented and ready for operator review.
Technical calculation counts, rule references and preparation detail require the
explicit `?dnd5eDiagnostics=1` sheet URL switch. Ordinary users retain unavailable
values/actions with short explanations; no rule is bypassed or hidden data fetched.
Character reference fields remain reachable as Character details. The switch is
local presentation only, not authorization, and works in development or production.
Normal sheet controls never ask the player to clear or inspect a command receipt.
Broader backdrop/portrait ideas and parked rule work remain outside this cleanup.

Final selected-interaction verification:84 module suites,9 tooling suites,
552-file typing,9 mounted sheet cases and the shared command/tempHP matrix passed.
Old receipt completion cannot close/redirect a newly opened form. One stale
heading-capitalization assertion was corrected without dropping its coverage.
Local guide links/whitespace checks passed. Test browsers closed; no native writes.

Module validation and logic/UI/server bundles succeeded. The isolated package
archive, manifest and checksum were produced and independently verified. The
wrapper later exited143 after printing success; this is recorded separately from
the verified artifact, not described as a clean packaging-process exit. No artifact
was published.


### Remaining management targets

Inventory Add now searches names across caller-readable, declared compendium
sources and world Items, with an optional source filter. Search is literal and
bounded, applied before pagination; source UUIDs remain authoritative. World Items
are filtered before paging rather than passing one-based pages to the zero-based
SDK reader. No new source cache, privileged fallback or arbitrary pack read is added.
The picker invalidates prior selections on query/page changes and ignores late
responses; empty/error states cannot submit an old item. Search retries only read.

Heal/Take damage opens with an amount and one action. Types, multiple amounts,
properties, maximum-HP adjustment and multipliers remain in additional options.
Successful actions refresh and close; a failed refresh keeps its explanation visible
instead of silently dismissing it. Shared commands never repeat a mutation for
this failure. No damage/rest rules or authorization were changed.

Final operator review: search an optional-book/world item and add it; apply ordinary
healing/damage and inspect typed damage options; exercise inventory move/edit/transfer,
advanced Cast/Use and temporary HP; check phone layout and keyboard navigation.


Management verification:84 module suites passed using the direct tsx loader;
the standard wrapper was interrupted with exit143, so it is not counted as a
complete run. Its9 tooling suites passed (62 checks). Explicit typing passed for
552 files. Nine responsive sheet workflows and the command/search/HP browser
matrix passed, including keyboard activation and failed-refresh visibility.
Phone screenshots were inspected; all fixture browsers closed. Changed-guide
links and whitespace checks passed. No native actor mutation or new acceptance
claim. Final operator visual review remains outstanding.


### December7 operator addendum — shared activity semantics

The True Strike screenshots exposed generic presentation issues, selecting the
cross-family audit in [the interaction audit](../audits/2026-12-05-sheet-interactions.md).
Activities now carry source kind and template/action role from explicit metadata.
The Actions tab retains spell attacks and non-spell actions, with other spells in
Spells. Source templates move to inert definitions under their owner's Details;
real granted activities remain playable when existing rules permit. No original
activity is removed from the shared model or inspector.

Enchantment choices use the source activity's type/category/property/magical
restrictions, retain already-applied effects for removal and label the target
contextually. They do not globally forbid spell targets or promise permanence.
Effect/enchantment/form dialogs show an unavailable profile's reason instead of a
blank selection when none can run. No named-content exception or expansion of
scene/time/concentration coverage is introduced. Automated evidence and operator
acceptance remain distinct; this addendum supersedes the earlier “no remaining
selected issue identified” statement for the operator's new findings.


December7 verification: nine affected rules/presentation suites passed; explicit
module typing checked552 files successfully. Nine responsive sheet workflows and
the shared command browser matrix passed. The latter verifies that rejected spell
targets are absent from a weapon-only picker, a blocked timed profile shows its
reason with Apply disabled and no request sent, and attached templates remain
inspectable without action controls. Phone output was visually inspected. These
are isolated synthetic fixtures, not exhaustive published-content or native
acceptance. No live source/actor writes or service changes were performed.


### December7 operator decision — normal weapon use

An equipped Quarterstaff with a timed enchantment lost both its normal and
effect-modified rolls because the current effect duration is unresolved. The user
explicitly selected separate regular-use and affected actions. This supersedes
the assumption that blocking the affected weapon calculation is sufficient UX.

For weapons with applied temporary enchantments, expose a labeled Normal attack
alongside the unchanged With effects action and any granted attacks. Normal use
reprepares a source copy omitting only that weapon's temporary enchantments;
permanent weapon magic, character conditions/modifiers and other item effects
remain. It is a deliberate roll choice, not an assertion of expiry. The original
effect records are neither changed nor deleted. Granted/template activities never
become ordinary attacks. Unknown permanent mechanics and normal visibility gates
still block affected calculations.

Both attack and damage use distinct catalog keys consumed by the same authoritative
roll path, including weapon modes and critical damage. Inventory shortcuts prefer
the normal choice. Effect/resource commands stay on their original actions and
continue rebuilding from unchanged source; this does not add automatic spending,
timed application/expiration or a full True Strike spell-use sequence.


Normal-use verification:85 module suites passed via the direct tsx loader, and
explicit module typing checked554 files. Nine responsive browser workflows passed,
including submitting the distinct normal attack key, retaining the unavailable
affected action, and showing both inspector choices at390/820/1440px. Phone output
was visually inspected. A final focused pass also verifies malformed effect flags
do not create a normal-use exemption. All evidence is isolated; native source
state was not changed and final operator review remains separate.


### December7 clarification — stored is not active

The operator clarified that unapplied effects must not advertise affected attacks.
Activity presentation now distinguishes action, template, inactive and unresolved
dependency states using exact effect references. Only confirmed-active dependency
variants enter Actions, shortcuts and the inspector's Actions tab. Inactive and
unresolved definitions remain inert under Details with distinct explanations.
Unknown timing is never labeled inactive or silently treated as an expired effect.

Normal weapon alternatives consult current dependency applicability: disabled,
unapplied and confirmed-expired enchantments do not create extra With effects
choices. An applied but unresolved temporary enchantment can still offer the
explicit Normal alternative selected above; its affected definition stays in
Details. Confirmed-active affected variants remain playable. This refines the
prior checkpoint's presentation without changing native state, expiry execution,
server eligibility or resource commands. Missing local/external parent references
are unresolved for presentation, not proof of an active grant.


Applicability follow-up verification:10 affected rules/presentation suites passed;
explicit typing checked554 files; nine responsive browser cases passed. Tests
cover disabled/unapplied/confirmed-expired parents, active variants, normal roll
submission and moving unresolved variants into inert Details. Phone output was
inspected. No live actor changes or new timed-expiration acceptance is claimed.


## December 7 — bounded activity continuation

The selected follow-through audit now has two implemented corrections: accurate
player-facing effect applicability and a confirmed simple Cast/Use context for
that exact activity's existing roll descriptors. Paid choices and duplicate-roll
fencing remain server-owned. The inline continuation clears on dismissal or
identity/connectivity change; it never refunds a completed spend. No new Core
contract, compatibility floor or version authority is introduced.

This is partial AF-01 and the AF-07 inspection correction, not full spell execution
or native parity. The [interaction audit](../audits/2026-12-05-sheet-interactions.md)
retains the open weapon, on-hit, recurring-use and lifecycle boundaries and the
remaining acceptance work. Existing ordinary roll controls remain available.


## December 7 — bounded weapon-spell continuation

AF-02 now admits the explicit 2024 True Strike graph, offering a proficient owned
weapon, damage-type choice and shared attack/base/extra-radiant rollers. This
supersedes the earlier missing picker for that supported graph only. A private
preparation projection retains ordinary weapon use and unrelated effect gates;
it does not write an enchantment, expire effects or imply a known hit. The same
server-rebuilt catalog authority validates its roll keys. Source identity and
mechanical structure, not display labels, admit this mapping.

Unknown/modified profiles, ammunition, extra costs and unresolved damage remain
unavailable. Isolated rule and responsive browser verification is recorded in the
[interaction audit](../audits/2026-12-05-sheet-interactions.md); native/operator
acceptance and the broader AF-01–08 flows remain open. Core/API versions and
release metadata are unchanged.


The operator's immediate True Strike rejection exposed invalid assumptions about
sparse pack versus persisted native data. The follow-up accepts inert visibility
schema defaults and exact bundled-effect provenance, while preserving actual
mechanical restrictions. Verification now includes a read-only copy of the local
Zanna actor, not only the older pack fixture; see the interaction audit correction.


## December 7 — additional-damage alternatives

The next AF-03 checkpoint connects supported 2024 Divine Smite alternatives to
one confirmed use, retaining paid level or forwarded free use. Normal versus
Fiend/Undead damage is a player choice; critical uses the shared roller. One child
receipt prevents executing both alternatives, including races and lost replies.
The copied persisted Krusky profile is verified alongside native source fixtures.
No automatic hit detection, new attack, target requirement or SDK change follows.
The interaction audit retains the remaining families and lifecycle deferrals.


## December 7 — repeat damage without recasting

AF-05 now retains explicitly cost-free 2024 Hex/Hunter's Mark bonus rolls after the
initial payment. Per-event identities reuse the existing journal and shared roller;
retries cannot repeat an event and later deliberate rolls do not recast. This is
a table-resolved shortcut, not authoritative mark/concentration/expiry tracking.
Move-mark applications and other target lifecycle work remain separate. The
interaction audit and testing guide record verification and unchanged boundaries.


### December 7 — compound-cost continuation

AF-01 now also retains an activity's rolls after deterministic, non-destructive
multi-charge and combined costs. Eligibility is separate from quick-cast review
policy. Full payment confirmation remains mandatory. Linked/random/destructive
continuations and required-effect composition are still open; no lifecycle
deferral or contract version changes. See the current interaction audit.


### December 7 — fixed alternate casting

AF-01 now connects fixed linked Forward payments to the cached spell's existing
rolls. Paid level and challenge are retained without recasting. Variable linked
capacity, random/destructive source handling and required-effect composition
remain open; Core/SDK contracts are unchanged.


### December 7 — resolved cost dice

AF-01 now retains follow-up rolls in the final resolve-cost receipt. Only fully
confirmed payments can use them; unaffordable/uncertain costs do not continue.
Random-cost continuation is no longer an open boundary. Variable linked methods,
destructive source handling and required-effect composition remain open.


### December 7 — depleted-source continuity

AF-01 now retains server-validated roll descriptors for variable/depleted and
deleted use sources. The confirmed post-payment fingerprint plus existing
owner/world checks bind this continuation; no consumed item is recreated.
Required-effect composition remains open; prior variable/destructive exclusions
are superseded. No Core/SDK contract change.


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

## December 29 resumption — published dashboard toolchain

The owner accepted the final compact bottom-row Defenses block before the CoC7
detour. Core ADR-0083 shipped in 0.26.0 (optional SDK3.11/UI3.9). Module CI/release
pins advance **v0.24.0 → v0.27.1** to build against published supporting types.
Runtime Core >=0.24.0, module API >=1.8, UI API >=3.7 and roll API >=1.0 remain
unchanged; the optional presentation retains neutral fallbacks on older hosts.
Module version remains 0.4.1. No new Core work or deferred rule scope is selected.
Remaining operator checks are the current interaction audit's bounded use/roll,
effect/form/enchantment and interrupted-context cases, not another dashboard review.


### December 29 local acceptance checkpoint

Core 0.27.1 / native Foundry 14.371 / D&D 6.1.2 checks passed for normal versus
True Strike attacks, independent free/slot Smite spending, critical and upcast
follow-up damage, cancel-before-submit and session-loss dialog retirement. Resource
changes were restored and verified; five test chat rolls remain. Damage preview,
native-persisted state and independent native calculation are distinguished in the
[interaction audit](../audits/2026-12-05-sheet-interactions.md#december-29-local-interaction-checkpoint).

The detailed casting path still leaves its inspector over the inline paid-damage
controls. That UI transition is the next correction. Repeat damage, composed
application/removal and world/ownership-transition live checks remain open; this
checkpoint does not close ADR-0008 or revive deferred rule work.


### December 29 inspector correction

The preceding inspector obstruction is fixed using the existing confirmed paid-use
context. A new paid continuation dismisses the inspector; cancellation preserves
it, and later reopening remains available. No new commands or payment paths were
introduced. Mounted regression evidence (failed before, nine responsive cases
passed after), 568-file typing and a restored-state local native-world retest are
recorded in the interaction audit. Other live acceptance cases remain open.


### December 29 remaining live gates completed

Repeat Hex/Hunter's Mark damage, composed effect/form/enchantment applications,
free removal, cancellation and ownership/world transitions now have bounded live
evidence in the [interaction audit](../audits/2026-12-05-sheet-interactions.md).
Testing exposed one correction: form removal must bypass activation costs, including
exhausted pools, while retaining source/world/ownership validation. Server and
responsive UI regressions plus a native persisted-document retest passed.

All disposable data and owned test sessions/services were removed; the original
D&D world was restored. These results supersede the preceding open live-gate list,
not the standing rule deferrals. Operator reassessment remains the next gate; this
ADR is not closed and no release or compatibility version changes are implied.


### Release designation

After accepting the selected work, the owner chose0.5.0 as a usable0.x release
without the separate experimental designation. The manifest flag is cleared so
Core can expose the module through normal registry discovery. Specific limitations
and compatibility gates remain documented; no deferred implementation is added.
