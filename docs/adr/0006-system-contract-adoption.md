# ADR-0006: System contract adoption

**Status:** Implemented — local verification complete; coordinated publication and operator review pending
**Date:** 2026-12-02

## Decision

Adopt Core ADR-0081 through public SDK contracts, retaining this system's rules,
source identities, UI and lifecycle ownership. The manifest declares kind system,
explicit native prerequisites and provider-linked packs where consumed. Native
minimum versions have no artificial upper ceiling; admission is not parity proof.

The native system remains dnd5e >=6.0.6. Existing SRD packs remain essential
and available regardless of optional content choices. Eight supplemental Item
packs from dnd-players-handbook, dnd-dungeon-masters-guide and dnd-monster-manual
are explicitly supported catalog sources, initially unselected. Admin opts into
individual declared categories; Foundry still owns installation, activation,
entitlement and caller permissions. Native packSourceConfiguration still applies.
No journals, scenes, Actor collections, scripts or undeclared packs are ingested.

Read-only installed metadata verified provider versions PHB 3.0.0, DMG 3.0.0 and
MM 1.4.0. A temporary copy of each pack was structurally inspected, then removed:
PHB classes534/origins80/feats75/spells392/equipment258; DMG equipment548/features23;
MM features680. All documents have string names/IDs and object system data.
The schemas preserve mixed pack subtypes (classes includes features and weapons;
spells includes a consumable). Only metadata/counts are recorded; no paid text
or artwork is copied into the repository. Structural/catalog support is not
full automation or native gameplay parity for those books. Cross-pack references
remain explicit and unavailable if their required source is not selected/readable.

Narrative Edit opens the shared editor directly and returns the persistence promise;
failed saves retain the draft. Dashboard badges consume qualified conditions from
the shared rules model, never HP-derived death or a union of raw effects. Unknown
or unsupported condition state is omitted. Core filters dashboard visibility.

SDK effect keepId and stored clock are now available to later rules work. This
adoption does not implement Unconscious's Prone rider, numeric expiry, automatic
concentration cleanup or native combat hooks. Those need module-owned rules and
acceptance; the public graph remains partial. The existing experimental label and
rules-coverage ledger are preserved, without increasing coverage percentages.

## Compatibility and publication

Core minimum **0.19.3 → 0.24.0**; module API minimum **1.5.0 → 1.8.0**;
UI API minimum **3.1.0 → 3.7.0**; roll API remains 1.0.0.
Core's SDK baseline changes 3.8→3.9; this module does not own an SDK version.
The application/system release version is unchanged. Supporting
[Core 0.24.0](https://github.com/sheetdelver/sheetdelver/releases/tag/v0.24.0)
was published on December 3, 2026; CI's pinned tag now exists. Earlier candidate
verification below remains historical evidence. Completing this adoption does not
close the module's rules, UI or native acceptance work.
Older hosts must reject the new required module contract, not ignore prerequisites.
Publication, pushes, tags and stable release numbers require separate approval.

## Verification

All maintained Core module checks pass against an isolated candidate workspace
whose package metadata is 0.24.0, using this branch's actual SDK and tooling.
This includes manifest, import boundaries, typing, styling and entry bundling.
Actual archives also build successfully from isolated source copies, including
Shadowdark migration compilation. These are local candidate artifacts with
unchanged release versions, not publishable replacement releases.
Compatibility checks accept that candidate and reject the real 0.23.0 host as
intended. The actual Core package metadata and user configuration are unchanged.

The full maintained suite passes: 9 tooling suites (62 checks) and 84 module
suites. Content tests cover permission and native-source exclusions; condition
checks cover supported, disabled, unresolved, immune and zero-HP states.

The maintained `scripts/test-editor-adoption.mjs` exercises the actual module
modal and Core editor through the public mock SDK at 390px and 1280px. Direct
editing, pending controls, retained drafts on failure and successful retry pass;
both final rendered captures were inspected. This isolated browser test has no
network or normal runtime browser dependency. The rules coverage ledger remains
59 families, 39 implemented / 19 partial / 1 missing; this is not a new parity claim.

Updated manifest, compatibility assertions, CI/release pins, AGENTS, README,
architecture, changelog and owning audit index where present. CLAUDE delegates
to AGENTS. Local Markdown links and whitespace checks pass. Core public SDK/API,
UI, manifest and authoring guides already describe these contracts; this adoption
does not introduce further host exports. No remote CI, installed archive or live
Admin acceptance is claimed. Publication remains a separate authorized step.


## Inventory recovery correction — December 3, 2026

Operator review found Add existing item timing out alongside Admin and socket
requests. The catalog repeatedly enumerated all readable packs per Item, causing
synchronous event-loop starvation rather than an observed process crash. It now
uses request-local pack access snapshots before and after asynchronous reads, with
a final authorization pass after world Item reads. No cross-request cache,
permission relaxation, extra transport or background lifecycle was introduced.

A synthetic 1,500-item/200-pack reproduction using actual Core permission services
took 73,372 ms before and 255 ms after. These are isolated fixture measurements,
not a live-world performance guarantee. The maintained regression reduces full
pack enumerations from 4,503 to three, checks page totals and late revocation, and
retains native source policy, declared scope and detail-level world Item access.

Plain-text proxy failures now show a readable unavailable message. Shared native
dialogs close while SDK readiness is false, retaining their drafts for same-world
recovery; this prevents top-layer dialogs escaping Core's inert recovery screen.
World replacement still unmounts the owning sheet. The actual inventory browser
fixture verifies error, reconnect, retained quantity and optional DMG source label
at390/1280 without native access. No Actor or inventory writes were performed.


### Native dashboard condition artwork

D&D supplies explicit paths for supported native condition/status icons, verified
against installed D&D6.1.2 conditionTypes/statusEffects and its asset files. Core's
optional ActorCardStatus.img extension (SDK3.9/UI3.7, targeted Core0.24.0) validates
and resolves these paths; missing assets retain the named icon and label. No image
bytes or native client scripts are bundled, and no new statuses are inferred.
Existing Core0.24.0/module API1.8/UI3.7 requirements and module version are unchanged.
This is presentation adoption, not additional condition-rules coverage.


### Leveled dashboard conditions

Operator review identified that the dashboard omitted exhaustion's numeric level.
The existing rules state already qualified that level; the character model now
preserves it in statusLevels and the card label includes it. Automation-disabled
conditions retain their displayed level. Unknown levels are explicit, not guessed.
Tests cover levels2/4, both editions, disabled automation, disabled/removed effects
and invalid/absent levels. No Core contract, compatibility or rules calculation
changes. The preceding inventory picker fix is operator-confirmed to list items;
an attempted DMG addition subsequently exposed the Core lookup issue below.

### Operator acceptance and closeout — December 3

The operator confirmed DMG Amulet of the Planes can be added after Core's derived
UUID lookup correction, and exhaustion now displays its numeric level. Existing
editor save/cancel and dashboard status acceptance stand. Systems continue to own
condition eligibility, levels and formatted presentation; Core only renders the
read-only status contract. No generic SDK boolean/numeric editing API is needed.

Final offline verification passes all nine tooling and 84 source suites, plus
explicit typing of 538 module files against the current Core SDK. Native artwork
fallback retains the previously recorded isolated browser evidence. These checks
do not establish complete native rules or paid-book gameplay coverage.

The user explicitly deferred inventory recovery-dialog refinement. Pre-journal
validation failures currently leave a client operation reference, and a status
check can mask the original error with Operation not found. Simplify that flow
during module UI work while preserving unknown-write and duplicate-command fences;
missing journal state alone is not proof that a mutation never occurred.

Core0.24.0 must publish before this integration's remote CI/release, whose host pin
requires it. Module version and compatibility floors remain unchanged by closeout.
Core's ADR-0081 owns host verification; this module's remaining rule/effect work
and recovery UX remain separate from that release. No native documents, user
configuration or remote references were changed for this closeout.

## December 3 — released-host and branch reconciliation

Adoption and its follow-up fixes are already on feat/adr-0001-character-lifecycle.
No extra adoption branch or module release is required to continue development.
The full contract check against published Core v0.24.0 initially found two direct
console calls in the isolated inventory browser-test script. The script now uses
CLI stdout/stderr, matching the existing editor harness. Its assertions, browser
interactions and product implementation are unchanged. Syntax validation and the
full module check (including typing, import boundaries and entry bundles) pass.
This checkpoint does not rerun the prior browser acceptance or all source suites.

Remaining rules retain the existing capability ledger; effect-ID preservation and
clock availability are inputs to future work, not completed rider/numeric-duration
implementation. Dependency/concentration cleanup and deferred inventory recovery
UX remain explicit. Branch retirement must preserve parked parity research and
any uncommitted release-tool work; it does not authorize retiring rule coverage.
