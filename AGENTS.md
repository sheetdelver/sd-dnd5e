# D&D 5e module working agreement

December12 placement clarification: retain a titled Defenses block as the bottom
row below stats, containing only the icons. Individual defense labels stay hidden
except for hover/accessibility. Empty defenses still omit the block; Training
remains sheet-only. Optional SDK `section` supplies this placement without module
CSS or moving existing active condition badges. This supersedes earlier wording
that removed the Defenses block itself.


Read this file, then `temp/AGENT-HANDOFF.md` when present and its current task
references. Read [module architecture](docs/architecture.md) for technical context.
Do not inherit another module's active audit. The 0.5.0 release removes the separate experimental designation by owner direction.

Current direction is [ADR-0004](docs/adr/0004-data-driven-character-rules.md)
and the [rules catalog plan](docs/audits/2026-11-27-rules-catalog.md). On November27
the user selected comprehensive mapping of native data conversions and executable
rules into a maintainable catalog/shared evaluator, with a presentation-only
sheet and no native-client runtime dependency. Normalize authorized source once;
share calculation and action rules across sheets, cards and server operations.
Tables organize lookup/progression data and rule contributions; shared functions
handle formulas, dependencies and effect ordering. Do not duplicate rules by UI
component or class, count grants twice, or claim stored data contains all behavior.

`derived.catalogCharacter` from `src/rules/` feeds the responsive character view,
dashboard card summaries and combat HP/hit-die counters. Older layout/card fallback
regressions are distinct from active catalog integration coverage.
Preserve the D&D Beyond-style ability tiles, stat blocks, saves/skills columns,
content tabs, class themes and mobile navigation. Render model values/states only;
do not reconnect raw-field calculations to recover styling.

Current mappings cover common class/species source data, linked grants, scales,
HP/hit dice, checks, equipment, casting and activity profiles. Normalization handles
older persisted shapes; mapped initial actor effects, permanent item enchantments
and edition-aware conditions feed shared calculations. Initial/final conditional roll registrations feed shared checks, saves, attacks
and damage while preserving earlier cached/passive totals.
Damage/healing bonuses use ordered per-part allocation and fresh variant predicates.
Permanent item enchantment rules stay scoped to the selected item.
Final cached HP/AC/check/passive/initiative fields now preserve native preparation order.
Initial proficiency effects feed class-derived shared preparation once.
Final ability/proficiency inputs reach fresh roll/formula consumers without rebuilding
prepared capacities, DCs or passive scores. Indefinite display/event effects use
shared stored expiry qualification; reading expiry is separate from executing
lifecycle cleanup. Numeric time-dependent effects, advanced predicate
inputs and remaining final fields remain incomplete. Late check/save/attack/damage
formulas and individual/global training now use the shared execution projection;
prepared proficiency objects and skill/tool effectValue remain separate. Final roll
modes/bounds also use that execution projection; retain initial mode counts and
prepared passive/fixed scores. Final trait sets/custom text now feed inspection
and damage without repeating condition or immunity preparation. Retained HP,
movement-bonus, capacity and spell-DC formulas resolve through a shared registry
for fresh references while earlier derived totals stay cached. See the active
audit's current checkpoint for exact evidence and limitations.

Skill/tool ability, combined-training and travel-pace choices reuse those shared roll descriptors, including current
mode/bonus/proficiency inputs; recorded abilities and passives stay unchanged.
Owner controls use shared roll/source-edit descriptors and public SDK operations.
Checks, default attacks and ordinary damage/healing rolls are available; rolling
is separate from resource spending. HP, slots, uses, quantities, equipment and
spell preparation can be edited manually. Activity cards also review and spend
configured deterministic or bounded dice-based costs together through the existing command journal. Older development action/card helpers are retained where not consolidated;
this means code integration, not production-data migration. Shared rest recovery is reviewed and applied through the command journal;
do not revive the old incomplete Rest.tsx execution. Hit-die healing, kept-d20 death
outcomes and owner-entered typed damage/healing use the same scoped journal.
Concentration cleanup and combat-dependent health conditions remain manual. Rest
reviews include bounded dice-based, gritty multi-day and destructive resource
recovery; stored same-character rest-expiry graphs are reviewed and removed through SDK operations; external/runtime target dependencies remain manual. The user authorized continuing toward a practical80%
checkpoint, with local commits between landmarks. Percentage estimates must
identify their scope and never imply measured native parity.

ADR0003's integration-choice pause is superseded; its usability and proportionate
verification principles remain. Do not resume the former field-by-field or
transferred-effect matrix queue. Preserve historical evidence without using it
as the next-work list. The module is not yet accepted as table-ready.

Keep useful code and meaningful regressions. For small changes use affected tests;
run full CI at coherent delivery checkpoints. Do not create exhaustive permutations
without a concrete defect or interaction. Test counts and partial fixture passes
are not evidence that a real character works. No destructive reset or removal of
existing code/tests/history follows from simplifying the plan.

The latest local source investigation used Foundry14.371 / D&D6.1.2. Older
6.0.6 fixtures remain useful history, not current parity evidence. Pin source
references and distinguish2014/2024 content when populating the rules catalog. Minimum-version admission remains ADR0002.
The user deferred SDK extensions on November28: leave authoritative time/combat
context gaps explicit while completing module-owned rules. On November29 the user
selected visual recovery after confirming the alternate-ability controls. Compare
main read-only and restore sheet/dialog presentation while retaining shared
models and operations; visual work does not close outstanding rule coverage. Core contracts and extensions require a separately selected scope. December 2
ADR-0006 adopts the selected new editor/content/status contracts and records
available keepId/clock inputs; the remaining timed-effect and rider rules stay open.

The user deferred simplifying resource prompts until after coverage work. Continue
module-owned landmarks with local commits; do not stop after each checkpoint for
visual approval.

On November30 the user selected sheet-wide usability before further coverage work:
compact searchable groups and shared detail dialogs across inventory, spells,
actions, features, background and effects. Apply presentation changes consistently
across the sheet rather than stopping after one tab. Biography, characteristics and notes now use shared narrative descriptors and explicit Actor leaf updates. Notes remain shared character flags, not private GM notes or browser-wide settings. Keep the existing D&D themes and shared model/action descriptors. Linked
spell loading was user-verified; enchantment application was not. This UI pass
does not raise rule-coverage estimates or close native enchantment acceptance.

## Appearance and interaction refinement

December12 dashboard refinement removes Training and verbose Defenses blocks,
preserving complete sheet coverage. Defense indicators use Core's optional named
icons/colors (introduced in Core0.26.0, SDK3.11/UI3.9; previous SDK3.10/UI3.8), with hidden
accessible/hover labels, no visible text, and existing condition badges first.
Older hosts retain neutral fallbacks; module runtime floors are unchanged.
Do not add module CSS to Core cards or raise floors merely for optional icons.

December5 user selected ADR-0008 after the authenticated Beyond interaction audit,
then clarified appearance belongs to each character and stays in its sheet.
Continue on the existing feature branch. Save theme/surface through public SDK
Actor mutations, preserving character ownership and visible failure handling.
Do not add a generic Settings tab for appearance. SDK tabs remain available for
future general D&D settings, with Core-owned panel styling. Shared visual changes span tabs and
modals. Cast/use/rest simplification retains journal validation and uncertainty
recovery internally; do not equate spending with target/roll execution. December5
operator clarification selects sheet-wide interaction cleanup in
[the interaction audit](docs/audits/2026-12-05-sheet-interactions.md): game choices
belong to players; review/status/receipt/inspection bookkeeping does not. Rest is
the first implemented reference, now with selectable per-class Hit Dice and
world-edition Long Rest recovery. Daily/max-HP options are contextual; server rules
remain authoritative. Shared one-action handling now reconciles internally across inventory/HP/forms/
effects and related controls. Reviewed costs and temporary HP now use one action with shared internal
reconciliation. Developer diagnostics now require explicit `?dnd5eDiagnostics=1` on the sheet URL.
The remaining management targets now include searchable caller-authorized inventory sources and simple HP amount entry with advanced options retained. ADR0008 checkpoints1–5 are completed and operator-accepted December29, following bounded live checks and the form-removal correction. The selected interaction audit is closed for implementation/acceptance;
isolated fixtures do not imply native acceptance. This supersedes the earlier resource-prompt deferral. No new
coverage claim.

December7 operator findings select shared activity-role and target-presentation corrections in ADR0008. Use explicit source metadata, never spell-name exceptions: templates remain inert in inspector Details, ordinary spell attacks remain in Actions, and other spells stay in Spells. Target eligibility comes from the shared restrictions, with applied effects retained for removal. All-unavailable profiles must show a reason. This does not reopen timed/scene/concentration execution.

December 29 casting-detail correction: a new confirmed paid-use context dismisses
the originating inspector to expose inline follow-through. Preserve cancellation
and reopening after an older paid use; never trigger another payment from this
presentation transition. Mounted and local native-world retests passed; other
live acceptance cases remain listed in the interaction audit.

## Current UI refinement

December 4 user selected ADR-0007 after the live Beyond/Foundry/SheetDelver visual
comparison. Preserve desktop statistics, equal-height top panels, prominent tabs
and shared SDK navigation. Mobile keeps compact play statistics with ability cards
on Overview and Checks & saves in the header. Shared row/inspector summaries retain
activity identity, pending values and every variant; numeric conditions remain
numeric. Visual refinement changes no rules or coverage estimates. Close only the
browser instances opened for review and leave user windows/services intact.

## Scope and repository ownership

Latest November30 direction: resume module-owned rules after the accepted
UI checkpoint; preserve its layout and controls. The current rules audit records
proficiency references, context gating and linked casting refresh. The preceding
UI direction was to implement the accepted
[ADR-0005](docs/adr/0005-character-sheet-presentation.md), following the
[live visual audit](docs/audits/2026-11-30-sheet-ui.md). Begin with the shared shell
and inspector (checkpoint1 now implemented); review a desktop/phone example before
broad styling polish. Keep the rules audit as the coverage ledger. Contextual rows and bounded content translation are implemented; local-host convergence evidence is recorded; operator acceptance remains separate; do not use UI improvements to
raise rule-coverage percentages. Preserve all
existing controls, source restrictions and operation descriptors during alignment.
The checkpoint1 review rejected a separate Health & recovery block and a changing
top row: keep the existing statistics mounted across tabs, with contextual death
saves inside HP at0HP. Hit dice now open from rest before recovery review; concentration remains in
Checks & saves. Keep equal-height top panels, no calculated-score caption, and
Current/Max/Temp HP columns with Heal/Damage controls. The user accepts the module layout with stronger tab
buttons; Beyond is a reference, not a replica claim or a request to restore its
side-column composition.

This is an independent SheetDelver system-module repository. Keep its code,
tests, documentation, audits and handoff here. Core and sibling modules are
read-only unless the current user explicitly selects work in those repositories.
An unavailable host contract is an external dependency to report, not permission
to edit Core, import private host code or add a direct Foundry transport.

Use public `@sheet-delver/sdk` entry points. Core owns source/prepared stores,
authorization, world/session lifecycle and shared chat, notifications and dice
presentation. The module owns system rules and its UI. Keep browser UI,
server-only orchestration and environment-neutral rules separated. Do not add a
second world cache/lifecycle or treat module-prepared data as native browser data.

## Git and release boundaries

- Check this repository's branch, status and version before work. Preserve
  unrelated changes, stashes, parked research and native reference checkouts.
- Feature implementation belongs on a user-authorized module branch, not main.
  A task that explicitly authorizes a branch needs no repeated permission.
- Other Git mutations and remote writes need their own scoped user authority.
  Do not infer commit/push/merge/tag/release permission from implementation work
  or an earlier release. Do not reset, discard or rewrite unrelated history.
- When a PR merge is authorized, use squash merge with branch deletion after
  required checks pass; verify merge and removal of that feature branch.
- `info.json` owns module version/compatibility. During implementation, prepare
  terse changelog notes without version bumps. Do not change Core versions,
  compatibility minima or CI toolchain pins as incidental housekeeping.
- Follow this module's CI/release workflows and the host's documented packaging
  contract. Release publication is a separate authorized operation.
- Record any Core/SDK/API requirement changes with explicit old → new versions
  in CHANGELOG.md and the current handoff, alongside manifest/toolchain updates.
  Keep this guidance current when a new required floor is adopted. Use the previous
  release baseline, not intermediate branch bumps; identify the supporting Core
  publication and whether it must precede the module release. Optional adoption
  must name its introduction versions without implying an increased minimum.

## Standalone release tooling

Use the module-local `npm run release:tag -- [version] --dry-run` and
`npm run test:release`; see [release instructions](docs/RELEASING.md).
`info.json` remains the only version authority. The npm manifest has no version
or dependencies. Tag pushes validate; a separately confirmed workflow dispatch
publishes only after exact-tag validation. Keep the helper, tests and workflow
changes together. Do not run a real release or push merely to verify tooling;
use temporary Git fixtures. No Core checkout is needed to run the helper.

## Data and verification discipline

- Native source fields, prepared results and caller-visible projections are
  distinct. Preserve canonical identities and original source data.
- Use native rules for the selected release. Record version/source provenance.
  Missing data must produce a clear unavailable/unsupported state, not invented
  formulas, dice, defaults or same-name document substitutions.
- Share preparation/action logic across sheets, cards, dialog defaults and
  server execution. UI may format/filter/select; it must not duplicate rules.
- Route caller operations through the public request runtime. Keep permission,
  privacy, source-preservation and failure behavior in regression coverage.
- Use SDK rich-text/URL handling and shared roll/confirmation components.
  Never use native browser alert/confirm/prompt for application flows.
- Treat host .env/settings as production-connected. Do not start Core or connect
  to live Foundry for a test without task-specific authority. Prefer offline
  fixtures and isolated outputs; never copy credentials into documentation.
- Browser tests are isolated development tools, not runtime/backend dependencies.
  Inspect listeners before starting/stopping a needed service and record any
  retained test process in the local handoff.
- Match tests to changed behavior. For confirmed defects, establish a meaningful
  failing case, then prove the fix with the same input and an independent oracle.
  Passing mocks/prepared fixtures do not establish native/operator acceptance.

## Documentation ownership

- `AGENTS.md`: durable working rules and verification entry points.
- `CLAUDE.md`: imports this module's AGENTS.md; do not maintain a second rules copy.
- `temp/AGENT-HANDOFF.md`: one replaceable local task snapshot, when present.
  Keep verified facts, user reports, unknowns, permissions and next steps distinct.
  `temp/` is ignored; a missing local handoff is not an error in a clean clone.
- `docs/architecture.md`: technical behavior and supported boundaries.
- `docs/adr/`: module decisions/plans; `docs/audits/`: durable findings/evidence.
  Number ADRs independently in each module, starting at 0001; identify Core
  decision references explicitly as Core ADRs.
  A handoff names one active module audit. Preserve historical reports and
  deferrals; old unchecked research does not become active work by itself.
- Keep tracked decisions understandable without ignored reports. Do not use
  architecture/ADR/audit files as repeated agent startup or permission notices.
  Record scope decisions once in the decision record and current authority in
  the handoff. Update documentation and tests with the implementation.

## D&D 5e constraints and parked work

Bastion facility management (DND-BASTION-01/H4) is explicitly user-deferred and
outside current character-sheet coverage. Reconsider only on user selection,
starting from Foundry D&D's facility/Order implementation; see ADR0004's scope
addendum. It is not a prerequisite for coverage closeout or UI refinement.

Distinguish bounded supported behavior
from native preparation parity. Persisted Actor source does not contain every
native prepared field; behavior-preserving tests are not native-rule oracles.
Version capture profiles and expectations explicitly when investigating parity.

The native preparation-runtime experiment is parked. Preserve its branches,
stashes, fixtures and `temp/audit-report/` history. Do not resume, integrate,
delete or rewrite it without explicit user direction. Historical checklists
and successful isolated experiments do not authorize a native-runtime project.

Use the module's shared roll frame for HUD integration while preserving the
host-resolved formula/audience and permitted overrides. Keep self-hosted font
provenance/licenses with [the font assets](assets/fonts/README.md).

## Current test policy — November30

Follow [docs/TESTING.md](docs/TESTING.md) and the
[test modernization audit](docs/audits/2026-11-30-test-modernization.md).
The user selected removal of obsolete intermediate-projection/old-layout matrices.
Current tests cover catalog rules, public operations, source integrity and actual
sheet workflows. Keep the independent versioned native fixtures; do not restore
retired matrices or legacy mounted npm aliases to satisfy historical checklists.
Test a shared rule once with meaningful boundaries; add a focused regression for
an actual defect. Current green tests do not increase feature-coverage estimates.

## Verification commands

Run from a configured Core/toolchain checkout with this repository available at
`data/local/modules/dnd5e` (or adapt that path to the isolated CI data root):

```sh
node data/local/modules/dnd5e/scripts/test.mjs --smoke
node data/local/modules/dnd5e/scripts/typecheck.mjs
npm run module:check -- dnd5e
```

Root TypeScript excludes module source; explicitly include the module when
checking types. Use isolated package output when validating distribution.
The current workflow is `.github/workflows/ci-dnd5e.yaml`; inspect its pinned
host version before running compatibility checks. Tools may run from Core,
but module work does not authorize changing Core files or generated settings.

## Native admission policy (November 26, 2026)

[ADR-0002](docs/adr/0002-native-version-compatibility.md) supersedes prior exact/upper native-version
admission instructions. Use native >=6.0.6; record tested versions separately.
Preserve schema, source, authorization and Foundry-generation checks. Core/SDK
contract ranges and release versions are unchanged. Do not claim future-version
parity merely because a version passes admission.

## November29 module-mechanics closeout

The final pass covers the listed prepared AC/movement/sense fields and AC sets,
local rest-expiry graphs, qualified owning-item predicates, substituted origin
values and common check callback aliases. The current audit distinguishes completed
module work from original-actor/target/time/runtime dependencies. Do not reopen old
remaining-work paragraphs as an implementation queue. GUI recovery is next;
Core/SDK changes stay deferred. Preserve explicit unsupported states for unregistered
effects, arbitrary scripts and extended formula syntax. No full-parity claim.

## Latest coverage direction — November29

The user selected further category coverage toward the upper 90s and a fresh audit.
The current iteration evidence is linked at the top of the active rules-catalog
report; preserve its baseline denominator and explicit unsupported states. Do not
claim the target is met from test totals or shared wrapper counts. Inventory
management/transfers, six scale types, bounded dice modifiers, fractional native
proficiency terms, forward chains and final flags now have focused implementations.
The user confirmed module-only scope: report deferred host clock/combat/scene
synchronization separately from module rules and sheet workflows. Keep rule
consequences and module-owned missing features visible; do not exclude a feature
merely because Foundry exposes it through an activity. The older GUI-next closeout is historical, not the current task queue.

Missing linked-spell caches and permanent owned-item/spell enchantment profiles
now have shared descriptors, caller-bound source resolution and journaled SDK
application. Bounded permanent same-item rider activities/effects now use disabled
parent staging, verified copies and final activation; exact stored bundles can be
removed. Timed effects, external/nested grants and unresolved origin/target
substitution are separate gaps. Keep native pack inventory counts separate from
functional coverage; loading a pack or recognizing a field does not prove a
feature works. The latest audit records this checkpoint and its acceptance limits.

## November30 resumed rules checkpoints
Concentration/death-save formula references now use the shared selected roll
context. Cleanup still requires dependency coverage beyond one character.
Permanent enchantment application substitutes mapped origin/target references
once, with target-specific previews and independent server rebuilding. Do not
rebind stored origin literals after levelling or add arbitrary runtime properties
to resolve unknown references. These updates preserve the accepted UI layout.

Permanent profile application also supports registered static raw status sets.
Keep `effects/status-application.ts` shared by forms and character-effect previews.
Validate secondary statuses. Incapacitated/Dead may apply at qualified recipient
concentration count zero; active or unknown concentration remains blocked. The December3 checkpoint admits unconditional permanent Unconscious profiles
through the shared status-rider planner in activities/forms. Keep canonical Prone
independent, preserve existing disabled IDs and journal each keepId write.
Explicit ordinary binary status-rider lists share the verified eleven-entry
preset table and deduplicate against implicit riders. Exhaustion riders initialize
level1 only when absent; existing levels and disabled conditions are preserved.
Use the shared native condition ID function for creation, lookup and recovery.
Native Incapacitated/Paralyzed/Petrified/Stunned presets require a known-zero
recipient concentration count. Preserve their explicit secondary statuses; reject
capacity-changing applications before writes. Conditional riders, arbitrary leveled/runtime/custom condition
creation and explicit document rider graphs remain separate.
Do not infer ConditionData presets or missing statuses from condition names.

## System contract adoption — December 2, 2026

[ADR-0006](docs/adr/0006-system-contract-adoption.md) owns this coordinated adoption. Minimum Core
0.19.3 → 0.24.0; module API 1.5.0 → 1.8.0; UI API 3.1.0 → 3.7.0;
roll API 1.0 unchanged. CI/release toolchains now target published Core 0.27.1
(previous pin v0.24.0) to build the optional dashboard indicator types. Runtime
Core >=0.24.0 and API floors are unchanged; older hosts retain neutral fallback
presentation. The owner accepted the final bottom-row Defenses block.
Do not lower requirements to run on an older host or pre-bump module versions.
Core must publish first. Preserve historical decisions and unrelated module work.

The December3 condition checkpoint includes explicit Unconscious/Dead presets and
Unconscious's independent Prone descendant. Existing canonical presets never rerun
creation. Active/unknown concentration stays gated; no clock/combat/HP lifecycle
or external dependent cleanup is implied. Preserve the shared planner and journal.

The December4 application checkpoint admits indefinite display-only effects and
shortRest/longRest roots through the shared duration helper and existing rest
journal. Actor applications, forms and root enchantments share this boundary;
keep numeric clocks, other expiry events and external dependencies separate.

Independent condition riders are creation-only. Re-enabling an existing effect
or form must not recreate removed conditions or advertise new rider writes.
The December4 native-hook evidence supersedes the earlier re-enable expectation.

Creation-only riders may use qualified predicates through the recipient's
private original-source probe. Reuse the preparation pipeline; never prepare
context.actor a second time. False/antimagic-suppressed parents create no riders;
unknown applicability stays unavailable. Prospective rider batches use the same original-source probe for completed
condition immunity. Unknown immunity and external lifecycle handling remain gated.
Native first evaluation is initial for statuses/initial changes, final for
final-only changes, and after final preparation for inert parent profiles.
Preserve a condition already evaluated initially when applying final changes.
December4 live evidence supersedes the initial-only creation-probe assumption.

Ordinary enchantment item grants may include Cast activities. Reuse the shared
source resolver/cache builder and journal: empty activity staging, receipted owner
ID, caches, activity restoration, root activation. Reverse cache cleanup links
must exist before forward references; do not rely on browser hooks or replay a
lost receipt. Owned-character container trees now use complete membership receipts and
child-first cleanup. Other source containers, advancement and recursive grants
remain separate. Never delete player-added contents with a granted container.


On December4 the user explicitly deferred Summon and creature-changing Transform
scene execution, retaining Foundry behavior. Do not create a companion-copy
substitute. Ordinary configured forms stay supported. ADR0004 records the scope;
scene execution/NPC parity receive no implementation credit.


December4's empty-provider correction supersedes the blanket concentration-capacity
restriction: complete absence of actor-owned source providers proves count zero
through a capacity change. A zero count alone does not; disabled/concealed or
latent providers keep the gate. No active concentration cleanup is authorized.

December7 operator selected separate normal weapon use when a temporary enchantment
blocks affected rolls. Preserve the source-copy projection, permanent magic and
actor conditions; never turn granted/template attacks into normal ones or mutate
effect state as a side effect of rolling. `normal:` keys use the ordinary catalog
authority. This selection does not reopen timed lifecycle automation.

Operator clarification: effect presence is not active applicability. Keep inactive
and unresolved effect-dependent variants out of play controls; retain inert
Details with distinct states. Confirmed-active variants stay in Actions. Do not
turn unknown timing into an assertion of expiry or remove underlying source data.


December7 confirmed simple uses may retain exact activity roll descriptors and
paid options for inline continuation. Keep the parent/child journal scope,
fresh-source/world checks and no-replay behavior. This is partial AF-01, not a
complete spell executor: required-effect composition, True Strike weapon flow,
on-hit association, recurring/retarget behavior and deferred lifecycle remain
open. Ordinary sheet manual totals remain separate. Effect inspection distinguishes
current applicability from stored flags; raw changes require developer diagnostics.

December7 AF-02 adds a bounded 2024 True Strike weapon-use projection. Admission
requires canonical identifier/edition and the supported native activity/effect
graph; never infer spell semantics from names or enchantment type. Reuse ordinary
preparation and server-rebuilt catalog roll keys. No effect is persisted or expired
by this flow; only the exact prior source application is replaced inside its
private calculation. Unrelated timed effects remain gated. Ammunition, extra
weapon/casting costs, unknown profiles and hit/trigger orchestration stay separate.

Do not equate materialized native schema fields with active restrictions. Validate
against persisted character source as well as sparse pack fixtures. Bundled effect
provenance may differ from post-cast owned activity origins; qualify exact source
relationships and unchanged mechanics rather than matching effect names.

Additional-damage alternatives reuse native forwarding and the confirmed-use
journal. Keep free/slot methods separate and mutually exclusive damage choices
under one child receipt. Do not infer hits, creature types or trigger eligibility
from totals or prose. The current mapping covers qualified 2024 Divine Smite;
other profiles retain their existing controls, not blanket restrictions.

Repeat-damage shortcuts do not prove active spells or targets. Requalify the exact
cost-free source activity on every new event and bind retries to the same journal
identity. Never allow a repeat identity to bypass single-use alternative groups.
Keep concentration/expiry/retarget automation separate from table-resolved rolls.


Confirmed deterministic multi-charge and combined costs may retain their activity
rolls. Keep continuation eligibility independent of the quick-cast UI predicate;
partial payment never authorizes rolling. Random/destructive source handling and
required-effect composition remain separate open work.

Fixed linked Forward casting may continue through the canonical cached spell's
rolls with its paid level. Never substitute the standard method when the selected
cause disappears. Variable methods still need pre-spend capacity handling.

Dice-based costs retain follow-up rolls only in the confirmed final resolve-cost
receipt, with full parent payment confirmation. UI/status and server authorization
share that receipt. Do not reroll costs or use unresolved previews to continue.
This supersedes the random-cost continuation exclusion; deleted source items and
required-effect composition remain open.

Variable/deleted use sources now retain reviewed roll descriptors, bound to a
confirmed post-payment fingerprint and original owner/world context. Never
recreate a consumed item or recompute exhausted capacity to continue that use.
This supersedes variable/destructive roll exclusions, not lifecycle deferrals.

Supported actor-effect applications now compose costs and effects in one journal;
paid continuations use exact server-issued child identities. Preserve recipient
preflight, post-payment rider evaluation and no-replay handling. Forms/item
enchantment payment composition remains a separate current follow-through check.


December7 follow-through closeout supersedes earlier partial AF-01–08 notes:
selected module-owned use composition is implemented for operator review. Form and
enchantment dialogs preflight/apply their declared costs through the shared driver;
removal remains separate and free. Use one journal/actor lock, preserve source and
recipient checks, and never replay uncertain costs or writes. Retain qualified
semantic mappings and the existing time/concentration/scene deferrals. Do not turn
this bounded closeout into a full-native-parity or every-spell completion claim.


December7 operator correction: simple Cast must stay inline through the confirmed
receipt's Actor refresh, not merely through server review. Qualified additional
damage uses expose configured Use and Cast methods separately, retaining the
existing parent/child journal and saved roll audience. Damage is optional and
inline. Do not force use-and-roll, infer costs from action type or spell name,
or replay payment after a damage/refresh failure.


December 29 live correction: leaving a form is not another activation. Keep
removal free even with exhausted uses, while preserving source/world token and
ownership checks. The form dialog hides activation costs for No form and labels
its action Remove form. Live and regression results belong in the interaction audit.


ADR0008 closeout: the owner accepted casting and the final disposable form review
on December29. Do not reopen dated pending notes as tasks. Git/PR publication is
separate, and standing rule deferrals remain unchanged. The retained local review
fixture and cleanup state are recorded only in the current handoff.


0.5.0 release baseline: compared with published0.4.1, required Core0.18.0→0.24.0,
module API1.1.0→1.8.0 and UI API3.1.0→3.7.0; roll API1.0.0 unchanged. Core0.24.0
must precede module adoption. Optional icon capability versions and CI0.27.1 pin
are not additional runtime floors. Release metadata is set by the module helper.


December29 release decision: the owner considers the accepted module usable and
wants the0.x release to carry its development status without a separate experimental
designation. `info.json.experimental` is false for0.5.0, allowing normal registry
discovery. Preserve explicit coverage/compatibility limits; this does not select
any deferred rule implementation or imply full native parity.
