# D&D 5e module working agreement

Read this file, then `temp/AGENT-HANDOFF.md` when present and its current task
references. Read [module architecture](docs/architecture.md) for technical context.
Do not inherit another module's active audit. This module remains experimental.

Current direction is [ADR-0004](docs/adr/0004-data-driven-character-rules.md)
and the [rules catalog plan](docs/audits/2026-11-27-rules-catalog.md). On November27
the user selected comprehensive mapping of native data conversions and executable
rules into a maintainable catalog/shared evaluator, with a presentation-only
sheet and no native-client runtime dependency. Normalize authorized source once;
share calculation and action rules across sheets, cards and server operations.
Tables organize lookup/progression data and rule contributions; shared functions
handle formulas, dependencies and effect ordering. Do not duplicate rules by UI
component or class, count grants twice, or claim stored data contains all behavior.

The first landmark now publishes `derived.catalogCharacter` from `src/rules/`
and renders source/base facts and pending rows through one responsive character
view. Preserve the established D&D Beyond-style presentation: ability tiles, stat
blocks, saves/skills columns, content tabs, class themes and mobile bottom navigation.
The catalog refactor replaces rule interpretation, not that visual design. Render
model values/states only; do not reconnect raw-field calculations to recover styling.
12 class and15 species entries have common source mappings; shared owned
feature links, progression scales, base resources, HP, hit dice and ability
modifiers are mapped. Mapped initial effects feed shared calculations; source effects remain inspectable.
Effect inspection normalizes Foundry14 system.changes and legacy changes, with
base eligibility and condition readouts. Timed/predicate-dependent applicability
remains pending without its required snapshot.
Initial numeric effect previews use shared operations and schema constraints for
ability scores and training. A private source projection now feeds mapped initial
numeric/formula/set/flag effects into shared derived calculations. Pending phases
remain listed in calculation details; these are not a claim of full native parity.
Base checks, saves, skills, tools, initiative, equipment AC and species movement
now use shared rules, mapped initial effects and condition contributions.
Species sense inheritance and recorded training/languages/defenses are mapped.
Class/subclass casting selection, shared spell/Pact slot pools and base casting
bonuses/preparation limits, spell origins/abilities and prepared counts are mapped. Prioritize class/species coverage and the
shared model. The latest user direction authorizes continuing toward a practical80% milestone, including reconnecting ordinary actions after their shared rules. Rest remains a later workflow; do not reuse its incomplete old execution.
Shared checks now expose owner roll controls through the existing modal and SDK callback. Full feature/effect interpretation and activity execution remain incomplete.
Shared activity previews map activation, resource links, save/check DCs and base
damage/healing/utility formulas; they now offer separate attack and ordinary formula rolls. Resource spending and target effects are still manual. Source-edit descriptors support HP, slots, item/activity uses, quantities, equipment and spell preparation through public document mutations.
Continue class/species contributions and shared effective-stat composition; do not add a component per
completed field. Existing action/card preparation is retained and has not migrated.
Inventory remaining source semantics, reuse correct existing implementations and
record explicit gaps while delivering whole outcomes.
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
Core contracts and any needed extensions must be assessed per player workflow.

## Scope and repository ownership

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

Keep the experimental designation and distinguish bounded supported behavior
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

## Verification commands

Run from a configured Core/toolchain checkout with this repository available at
`data/local/modules/dnd5e` (or adapt that path to the isolated CI data root):

```sh
npx tsx data/local/modules/dnd5e/src/tests/prepared-actor.test.ts
npx tsx data/local/modules/dnd5e/src/tests/presentation.test.ts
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
