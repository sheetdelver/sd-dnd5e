# SheetDelver — D&D 5e

An experimental D&D 5th Edition character-sheet module for SheetDelver.
Support is still in development.

## Features

- Character sheets with abilities, equipment and spells.
- Basic check dialogs and initiative integration.
- Combat HUD initiative rolling.
- Reviewed manual temporary HP edits with status recovery for the qualified 2024 profile.
- Compact unavailable diagnostics and responsive desktop/mobile grids.

Requires **SheetDelver Core 0.19.3 or later** (native world context and caller-safe content contracts).

See the [releases](https://github.com/sheetdelver/sd-dnd5e/releases),
[changelog](CHANGELOG.md), [module architecture](docs/architecture.md) and
[working guidance](AGENTS.md).

The module is not yet a complete character lifecycle implementation. Weapon and
spell execution, resting, advancement and several sheet sections have confirmed
gaps. The current [table-readiness plan](docs/audits/2026-11-26-table-readiness.md) and
[ADR-0003](docs/adr/0003-table-ready-recovery.md) prioritize usable existing-character workflows before creation and advancement.
The current native comparison baseline is D&D system 6.0.6. Its
6.0.6/Foundry 14.367 target is a plan, not a present native-parity claim.

Implementation includes exact-release fixtures, explicit module typing,
immutable rule context and a caller-bound metadata catalog. Dynamic optional
content still requires Core dependency E01. These foundations do not implement
character creation, advancement or native activity execution.

## Font licenses

The module includes Roboto, Roboto Slab and Roboto Mono.
License details are in [assets/fonts/README.md](assets/fonts/README.md).

## Release tooling

Use this repository’s independent `npm run release:tag` command. It prepares the
numbered changelog release, pushes its tag for validation, and asks separately
before publication. See [module release instructions](docs/RELEASING.md).

Native system minimum: **6.0.6**. Newer versions are admitted subject to data
validation; tested baselines are recorded in the module documentation.
