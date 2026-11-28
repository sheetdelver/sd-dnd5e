# SheetDelver — D&D 5e

An experimental D&D 5th Edition character-sheet module for SheetDelver.
Support is still in development.

## Features

- D&D Beyond-style desktop layout and mobile navigation, with labeled base values and mapping gaps.
- Class/species mappings, linked features and base progression/resource previews.
- Base ability modifiers, advancement HP, hit-dice pools and visible stored effects.
- Base saves, skills, tools, passive senses and initiative from shared rule mappings.
- Equipment-based AC, species movement/senses and recorded training/defenses.
- Class/spell casting contexts, prepared counts, multiclass slots and Pact Magic previews.
- Activity resource costs, save DCs and base damage/healing previews.
- Effect/condition inspection and ordered numeric effect previews.
- Mapped effects feed shared stat calculations; unsupported rules stay visible.
- Combat HUD initiative rolling.
- Shared desktop/mobile rendering as rule mappings are completed.
- Shared checks, attacks, damage and healing rolls.
- HP, slots, uses, equipment and inventory counters; readable item descriptions.

Requires **SheetDelver Core 0.19.3 or later** (native world context and caller-safe content contracts).

See the [releases](https://github.com/sheetdelver/sd-dnd5e/releases),
[changelog](CHANGELOG.md), [module architecture](docs/architecture.md) and
[working guidance](AGENTS.md).

The current character view is a read-only mapping foundation; character action
controls are not yet connected. The module is not yet table-ready. Weapon and spell execution, resting,
advancement and several sheet sections have confirmed gaps. See the
[current development plan](docs/audits/2026-11-27-rules-catalog.md) for the shared
rules and presentation work. Native admission does not imply full rules parity.

## Font licenses

The module includes Roboto, Roboto Slab and Roboto Mono.
License details are in [assets/fonts/README.md](assets/fonts/README.md).

## Release tooling

Use this repository’s independent `npm run release:tag` command. It prepares the
numbered changelog release, pushes its tag for validation, and asks separately
before publication. See [module release instructions](docs/RELEASING.md).

Native system minimum: **6.0.6**. Newer versions are admitted subject to data
validation; tested baselines are recorded in the module documentation.
