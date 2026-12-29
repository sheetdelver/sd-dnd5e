# Testing the D&D module

Tests follow the shared rules catalog and public module contracts. Use a configured
Core checkout as a read-only toolchain; no Foundry connection is needed for the
offline suite. CI/release toolchains pin published Core v0.27.1, which includes
the optional dashboard icon types introduced in Core v0.26.0. This build pin does
not raise the manifest runtime floors. Run commands from this repository. Add `-- --core /path/to/core`
when it is not under Core's `data/local/modules/dnd5e` directory.

| Command | Purpose |
| --- | --- |
| `npm test` | All current module tests and release/tooling tests; also used by CI. |
| `npm run test:smoke` | Small current workflow, context, host-summary and command-boundary selection. |
| `npm run test:affected -- --test src/tests/rules-checks.test.ts` | Named suites; repeat `--test` for related contracts. Missing paths fail. |
| `npm run typecheck` | Explicit module, UI, server, test and migration typing. |
| `npm run test:workflow -- --browser-tools /path/to/tools --chromium /path/to/chrome` | Actual current sheet with a mock SDK and intercepted network at phone/tablet/desktop widths. |
| `npm run check:package` | Contract/package verification in an isolated temporary data directory. |

`test:deep` aliases the full offline suite; it does not add an exhaustive matrix.
`test:mounted` aliases the current browser workflow. `--list` on the offline runner
prints selection without execution. Playwright is an optional development tool,
never an application dependency. The browser seam does not prove host routing,
SDK sanitization, server authorization or native Foundry behavior.

The roll workflow verifies the saved Core audience on opening/reopening, audience
persistence, empty manual input rejection, and final totals without double-counting
bonuses. `src/tests/rules-rolls.test.ts` also checks invalid manual values, unsupported
profiles/choices and stale lifecycle rejection at the adapter boundary. Browser
requests are mocked; native chat delivery remains an operator check.

Inventory filters use the displayed item categories; armor/shields are separate
from other equipment. The mounted workflow checks Weapons, Containers, Armor,
Equipment and Other items, with search intersection. Shared presentation tests
retain unidentified-item privacy and action/attack overlap.

## What to test

Dashboard presentation regressions cover omitted empty defenses/training, unchanged
full sheet models, colored indicator descriptors, qualified/unknown summaries and
the remaining status budget. Existing condition tests distinguish defense
indicators from active conditions; immunity must not appear as an active condition.
The Core ADR-0083 isolated visual check mounts actual host cards with prepared D&D
fixtures at 390/1450px, light/dark. This is rendered evidence, not native acceptance.

- Shared catalog calculations: a representative valid result, the relevant
  boundary and any proven interaction. Use independent expected values.
- Public operations: ownership, exact identity, stale source/context, failure or
  uncertain receipts, no replay and unchanged unrelated data where applicable.
- UI: current component behavior and submitted descriptors. Test rules in the
  shared layer; do not repeat every formula for each control or layout.
- A reported defect: preserve one focused failing-before/passing-after case.

The runner discovers every `src/tests/*.test.ts(x)` recursively. There is no
historical-failure allowlist. New tests are included automatically. A green suite
means those current contracts pass, not that every D&D rule is implemented.

## Native references and historical evidence

Independent versioned data in `tests/fixtures/native-6.0.6` and its source/provenance
checks remain intact. `catalog-native-reference` compares24 representative frozen
profiles with current catalog rolls/passives. Other rule tests document their
native6.1.2 source reference or independent arithmetic expectations.

Explicit `test:native-*` commands inspect the release they declare; they do not
establish compatibility with a newer native version. Historical `test-mounted-*.mjs`
drivers and their old UI fixture remain reference material, without npm aliases.
Do not use them as current acceptance or extend their per-field matrices. Public-host
probes require their own isolated host configuration; they are not ordinary CI.

The [modernization audit](audits/2026-11-30-test-modernization.md) records each
retired test and its representative replacement. Old results remain dated history.
Outstanding feature coverage belongs to the [rules audit](audits/2026-11-27-rules-catalog.md).

## Shared editor adoption

`SD_PLAYWRIGHT_MODULE=/path/to/playwright/index.mjs SD_CHROME=/path/to/chrome node scripts/test-editor-adoption.mjs --core /path/to/core`
(Bash environment syntax) mounts the actual narrative modal with Core's actual
rich-text editor at phone/desktop widths. Network is blocked. It verifies direct
editing, pending protection, rejected-save draft retention, retry and close.
Playwright stays external to runtime dependencies; no running Foundry is required.


ADR-0007's maintained browser workflow checks all eight tabs at 390/820/1440px,
retained HP nodes, mobile ability visibility, no horizontal page overflow, existing
roll options/permissions and inspector Escape/focus restoration. It captures list
and inspector layouts for visual review. These fixtures are not native acceptance.
For live review, ensure the asset endpoint serves the same checkout as the UI:
a temporary copied module directory can otherwise pair old CSS with new components.


ADR-0008's mounted workflow also checks character-owned theme/surface saves,
returning to a saved character after viewing another, ignored global appearance
fallback, failed saves retaining the last successful choice and non-owner controls.
Writes use the public SDK Actor mutation fixture. No general Settings tab is
registered. These isolated checks do not require a running Foundry world.

Theme contrast checks compare nested light/dark preview foregrounds with the
rendered character's roll/edit values. A light active sheet must not recolor dark
preview text, and vice versa; visual captures disable opening animations.

The chooser must follow Core appearance tokens when the host changes light/dark,
while retaining that host background when the character theme changes. Preview
exteriors match the sheet canvas; inner cards reflect the selected theme/surface.

System-default surface checks switch host light/dark and verify the character
canvas, ability card and previews follow it. Explicit Light/Dark remain unchanged
when the host setting differs. The saved `theme` value remains backward-compatible.

Dark appearance retains distinct class panel colors and a lighter canvas than
the panels; a shared gray fill must not replace all class palettes.


Spell controls: the mounted workflow checks level/Concentration/Ritual filters,
at-will cantrips, available/consumed slot counts, one-gesture review/execute,
complex-cost review and lost-response status recovery at desktop/tablet/phone
widths. The consumption suite checks the quick-cast policy against actual shared
plans, including pact/upcast pools, exhausted slots, extra costs and deletions.
These isolated mocks do not establish operator acceptance of a live cast.

Cast/Use resource regressions include exhausted base slots with higher/pact slots
remaining, restored-slot re-enabling, native-shaped cached feat grants, item and
activity daily uses, and explicit slot-consuming grants. The shared planner suites
assert exact writes and no slot charge for free grants. Mounted checks verify Use
loading inline, disabling after a use, and remaining disabled when slots restore.
Browser responses are mocked; native grant rules are covered by planner fixtures,
not inferred from the mock transport.

Category filters: `rules-host-presentation.test.ts` checks overlapping action
categories, depleted limited uses, explicit feat type versus advancement root,
attunement candidates, unidentified/custom inventory and narrative grouping.
The mounted workflow selects each Actions/Inventory/Features/Background/Notes
filter at390/820/1440, checks search intersections and All restoration, then runs
the existing spell, inspector and appearance checks. No real character is changed.

Slot-box checks verify filled consumed/empty available counts, direct spend/restore, unchanged counts
on failed saves and no edit modal. A held casting response verifies the row spinner
and asserts showModal is never called during a successful ordinary cast; complex
review and lost-response recovery retain their existing checks.


Rest interactions: the recovery suite verifies read-only previews share the
execution planner and ownership gates without writes or rolls. The mounted
workflow checks distinct Short/Long summaries, opening/cancelling without a
journal, one-click execution, retirement of an old completed Long Rest before
opening Short Rest, automatic lost-reply reconciliation without replay, and
changed recovery requiring fresh consent. A confirmed lost reply closes the form
as success rather than presenting another rest. Phone/tablet/desktop captures
stop opening animations. Short-rest Hit Dice reuse the existing spend control;
its interrupted-operation cleanup remains in the shared-command audit checkpoint.
All browser responses are isolated fixtures; native rest acceptance is separate.


Selectable rest dice: the recovery suite executes cumulative/multiclass batches,
per-die formulas and healing caps, manual HP application, full/half long-rest
restoration, contextual maximum-HP reset and daily controls, malformed/overspent
selections, duplicate execution and lost-roll no-replay. The standalone Hit Die
regression also runs: its existing full-HP availability behavior is unchanged.
Mounted fixtures select two boxes, spend with manual healing, roll another die,
verify exhausted boxes after reopening and restoration after Long Rest. They also
check conditional options/defaults and keep the earlier rest/status regressions.
Transport fixtures establish interaction behavior; backend runtime fixtures establish
exact writes. Neither is native/operator acceptance of a live rest.


One-action controls: `scripts/test-character-command.mjs` uses the same external
`--browser-tools` and `--chromium` options as the workflow smoke script. It mounts
the shared hook and real inventory dialog with mocked SDK transport. It checks
single dispatch/double click, lost/non-JSON replies, missing receipts, partial and
uncertain outcomes, close/reopen while pending, old world/user/ownership results,
status-only retry and current recipient refresh. Phone/desktop screenshots are
written to its printed temporary directory. Browsers close in `finally`.

Reviewed-resource fixtures now check read-only preview creates no journal/write,
then matches the authoritative review, and denies nonowners. Mounted workflow
covers complex-cost display followed by one Cast, automatic lost acknowledgement
recovery and no modal during simple casting. The command runner includes real
temporary-HP Save with server-issued review identity and lost execute reply.


Developer diagnostics: append `?dnd5eDiagnostics=1` to a sheet URL to show technical
calculation details and rule references. Remove it to test ordinary play. This
reveals only data already authorized for the current user; it is not a permission
or environment gate. Mounted fixtures verify hidden-by-default detail, explicit
opt-in and removal, while unresolved action buttons remain disabled. The existing
activity test now expects the accepted `Bonus Action` group capitalization.


Remaining management fixtures: `content.test.ts` covers literal search beyond the
first page, world-only/pack selection, bounded input, first/second world pages and
late permission revocation. `test-character-command.mjs` covers stale search replies,
source changes, empty/error results, actual item UUID submission, one-click HP actions,
keyboard activation, typed/multiple amounts and completed-write/failed-refresh feedback.
Inspect its phone screenshots with animations disabled. These are mocked transports;
final live visual acceptance belongs to the operator.


Activity semantics: `rules-activity-availability` covers exact template membership
in flags/profiles/references, standalone spending rejection and receiving-copy
identity. `presentation` covers the Actions/Spells split, retained inspector
activities and unavailable-profile defaults. `rules-enchantment-application`
checks type/category restrictions, explicit spell targeting and removal after
eligibility changes. The mounted command fixture checks weapon-only choices,
blocked-profile explanations and inert template Details; existing actor-effect,
form, linked-spell and cache suites retain execution-boundary coverage. These are
synthetic checks, not an exhaustive native spell-content certification.


`rules-weapon-use.test.ts` checks distinct normal/affected weapon roll identities,
retained permanent magic and actor conditions, critical damage, inventory shortcut
selection, immutable source, and stale/hidden/template/permanent-error boundaries.
The responsive workflow fixture includes a timed-enchanted weapon, exercises its
normal roll and verifies that Inventory and the inspector expose separate choices.
These are synthetic source/UI tests, not a live enchantment-expiry oracle.


Weapon-use coverage also asserts that disabled, unapplied and confirmed-expired
effects create no normal/affected pair, and their granted attacks stay out of
play lists. Unresolved variants remain only in Details; confirmed-active variants
remain actionable. The responsive fixture verifies that distinction while still
submitting the normal weapon roll.


## Confirmed-use and effect-inspection checkpoint

The consumption suite exercises simple paid use through its exact activity's
follow-up damage/healing: free-use preservation, last-slot exhaustion, frozen paid level after a class-level
change, rejected replacement level/key, no second cost, ownership loss, blind-roll
receipt privacy, uncertain acknowledgement without replay, and world epoch change.
Inspector regressions distinguish definition/inactive/unapplied/unresolved/active
states and keep raw effect changes behind diagnostics. The responsive workflow
checks inline continuation, retained casting level, critical choice, one spend,
finished-roll disablement, dismissal, and player-facing effect inspection at
390/820/1440 widths. Requests are intercepted fixtures, not native parity evidence.

Operator acceptance still needs a real supported paid spell/feature. Cast/Use
should spend once, show its available follow-up roll inline, and retain its paid
level when rolling. Closing the continuation keeps the completed cost. Ordinary
roll controls remain independent. True Strike's complete weapon workflow, post-hit
association, recurring marks and timed/scene effects are not accepted by this test.


## Weapon-spell checkpoint

`rules-weapon-spell.test.ts` covers renamed 2024 source admission, edition/graph
rejection, proficiency and value requirements, base/spell attacks coexisting,
scaling at levels 1/5/11/17, critical radiant dice, permanent magic and Poisoned,
unchanged source, stale/deleted targets, rejected forged/offhand options, exact
prior-source replacement and unrelated timed-effect gates. Missing base damage or
an unresolved additional damage part cannot produce a partial playable attack.
See [fixture provenance](../src/tests/fixtures/true-strike-2024.md).

The responsive workflow fixture selects a weapon and radiant damage, submits an
attack and critical extra damage through the shared roller at 390/820/1440 pixels,
and closes the picker. All requests are intercepted; no native actor is mutated.
The saved native Zanna source also evaluates to +7 with her spellcasting ability,
weapon damage plus 4 and one extra radiant die. That is a source-fixture result,
not native 6.1.2 runtime acceptance. Live acceptance should compare both her normal
weapon attack and the spell picker without treating source effect presence as a
record of casting. Ammunition/cost-bearing weapons and other spells remain outside
this bounded path.


The True Strike regression additionally materializes native6.1.2 visibility
schema defaults and bundled-compendium effect origins. Empty/false defaults must
allow the picker; actual restrictions, conditional changes, conflicting origins
and modified copied effects remain rejected. The responsive fixture uses those
materialized defaults. A read-only copied local Zanna actor independently confirms
both staff/dagger descriptors, without modifying the running world's database.


## Additional damage alternatives

The consumption suite now runs the native 2024 Divine Smite fixture through
review, one spend and one selected damage roll. It checks paid upcasting, critical
normal/Fiend/Undead dice, grouped concurrent requests, lost acknowledgement,
no duplicate spending, free uses, changed sibling costs and 2014 isolation.
Persisted-style forwarding activities verify separate slot/free payment groups.
A read-only copy of local Krusky independently yields 2d8/3d8 alternatives for
both ordinary first-level casting and his free casting, with distinct costs.
This is persisted-source evaluation, not a live actor mutation/native roll oracle.

The browser fixture covers both alternatives and critical selection at
390/820/1440; after one roll, both choices disable while only the selected one
says Rolled. Existing simple continuation checks remain. Fixture provenance is
[recorded here](../src/tests/fixtures/divine-smite-2024.md).


## Repeat damage checkpoint

Native 2024 Hex/Hunter's Mark fixtures exercise one initial payment followed by
two separate bonus rolls, retained critical choice, same-event replay prevention,
changed resource declarations, lost replies and world transitions. Move-mark cost
previews remain empty and do not create another paid-use continuation. The browser
fixture rolls twice after one cast, verifies distinct invocation identities and
one resource execution at all three widths, using its intercepted HTTP origin.
See [repeat fixture provenance](../src/tests/fixtures/repeat-damage-2024.md).
No test here establishes automatic mark state, target movement or timed expiry.


## Compound-cost continuation checkpoint

The consumption regression first reproduces the missing continuation for a
multi-charge use and a combined slot/use payment. Both retain their exact roll
and paid level after full confirmation, without weakening shortcut eligibility.
Repeating the roll request does not spend or roll again. A lost second payment
reply leaves the compound use incomplete and cannot authorize a roll. Unresolved,
random, destructive and unpaid plans remain excluded. These are synthetic SDK
execution tests of orchestration, not a new claim of native spell-rule parity.


## Fixed alternate casting continuation

The linked-spell suite reproduces missing follow-up controls and verifies a fixed
base-level Forward method against a canonical Cast configured at level two. It
spends the final charge once, retains the cached +7 attack, rolls base 2d6 rather
than canonical 3d6, rejects a replacement level, and rejects a removed cause.
Retries do not duplicate dice or costs, and caster slots remain untouched. These
are synthetic execution tests using the existing native-shaped cache fixture;
no live character or independent native roll is claimed.


## Resolved random-cost continuation

The consumption suite verifies that an unresolved cost offers no continuation;
a confirmed 1d2 cost plus slot payment retains its paid-level damage afterward.
Status returns the same final plan, and retries repeat neither costs nor damage.
An unaffordable 1d6 result and a lost cost-roll reply both prevent payment and
follow-up damage. These are command-journal tests with synthetic SDK drivers,
not native transport acceptance.


## Depleted and consumed sources

Consumption tests cover deleting the last healing potion, rolling its retained
2d4+2 once, and preserving the deletion on retries. Linked-spell tests cover a
variable charge-based limit dropping to zero after payment while the paid
level-three 4d6 remains usable; replacement level and external actor changes are
rejected. Both use synthetic SDK execution; no live source is mutated.

The actor-effect suite covers composed self/other applications, deterministic/
random/destructive costs, unavailable profiles before spending, partial replies,
owner/world changes and paid-parent child identity. The workflow browser fixture
checks effect preflight and already-paid application at390/820/1440px, including
read-only recovery without a second spend. No live characters are mutated.


Form/enchantment composition regressions exercise payment plus the real existing
application drivers, including random costs, source deletion, granted bundles,
upcast form flags, stale previews, ownership/world loss and uncertain replies.
Malformed route choices reject before writes. The mounted workflow covers form,
enchantment and effect selection before payment at phone/tablet/desktop sizes;
network is intercepted and every temporary browser closes in `finally`. These
checks establish module behavior, not live Foundry hook or arbitrary spell parity.


December7 operator corrections add a held Actor-refresh fixture after a confirmed
Cast receipt. Assert no dialog is ever mounted through that interval; a failed
refresh still produces visible feedback without another payment. The native-data Smite fixture exposes both Use and Cast. It verifies limited-use
exhaustion leaves slot casting available, spending opens no modal and performs no
damage roll, optional inline critical damage preserves visibility, and an
uncertain damage reply cannot repeat payment or damage. The consumption suite
checks that normal/Fiend damage share a payment group while free/slot methods do
not. These assertions supersede the prior forced use-and-roll fixture.


### Confirmed casting from details

The workflow smoke suite exercises this transition at 390, 820 and 1440 pixels:
cancel preserves the inspector without executing; a held completion refresh keeps
it mounted; confirmed use dismisses it and exposes inline damage. Follow-up damage
executes without paying again, and an existing paid context permits reopening the
inspector. The pre-fix regression timed out with the inspector still visible.
These mounted checks use the mock SDK; live resource checks are recorded separately
in the [interaction audit](audits/2026-12-05-sheet-interactions.md).


### Free form removal

`rules-forms.test.ts` enters a form using the last available charges, then removes
it with no further payment. It also rejects a stale removal preview, verifies
idempotent replay and leaves an already-empty form unchanged. The mounted workflow
checks that an exhausted activation is disabled while No form hides activation
costs and enables removal at 390/820/1440px. Live persisted-document evidence is
recorded separately in the interaction audit.
