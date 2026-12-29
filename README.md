# SheetDelver — D&D 5e

[SheetDelver website](https://sheetdelver.com/) · [Releases](https://github.com/sheetdelver/sd-dnd5e/releases) · [Changelog](CHANGELOG.md)

A D&D 5th Edition character-sheet module for SheetDelver.
The selected sheet-interaction work is operator-accepted; rules coverage remains
bounded and does not imply complete native Foundry parity.

## Features

- Responsive character sheets with persistent statistics, searchable category tabs
  and character-specific themes. System-default appearance follows SheetDelver.
- Shared class/species, equipment, spellcasting and effect calculations across
  sheets, dashboard cards and combat health summaries.
- Compact dashboard defense icons and active conditions, including numeric exhaustion.
- Checks, saves, attacks and damage/healing with relevant ability, weapon,
  ammunition, critical and casting choices; saved roll audience and manual totals.
- Resource-aware Cast/Use buttons, consumed-slot boxes and optional follow-up rolls
  that retain the confirmed casting choices without paying twice.
- Supported 2024 True Strike weapon attacks, separate free/slot Divine Smite methods,
  and repeat Hex/Hunter’s Mark bonus damage.
- Selectable Short Rest Hit Dice, optional automatic healing and edition-aware
  Long Rest recovery from configured resource rules.
- Supported actor effects, configured forms and item enchantments with composed
  costs. Returning to No form and removing enchantments do not spend another use.
- Search available item sources, add/edit gear, transfer owned stacks or containers,
  and inspect descriptions, artwork, conditions and granted spells.
- Direct HP, slot, use and equipment controls; editable biography and shared notes.
- Permission-aware actions with automatic refresh and interrupted-reply handling;
  developer calculation diagnostics remain opt-in.

## Requirements and scope

- **SheetDelver Core 0.24.0 or later.** Upgrade Core before installing this module
  if coming from the previous release's Core0.18.0 minimum.
- **Foundry Virtual Tabletop v14, build 367 or later within v14.**
- **Foundry D&D 5e system 6.0.6 or later.** Newer versions are admitted subject to
  data validation. The latest local acceptance used Foundry14.371 / D&D6.1.2.
- Optional owned-content packs are declared in `info.json`; installed content and
  caller permissions determine which sources are available.

Colored dashboard indicators are optional Core0.26.0 / SDK3.11 / UI3.9 capabilities;
older compatible hosts retain fallback presentation. CI/release builds use
Core0.27.1, which is a tested toolchain pin, not a higher runtime minimum.

Ordinary roll buttons remain independent from spending; confirmed uses expose
supported follow-through. Hit/target decisions remain with the table. Automatic
numeric time/combat effects, concentration/cross-actor dependency cleanup,
scene-based Summon/Transform, Bastions and arbitrary native use hooks remain
outside the implemented scope. Configured effect-based forms are not a complete
Wild Shape workflow. The 0.x release series continues to evolve; support for every
class, spell or table workflow is not implied.

## Guides

- [Architecture and supported boundaries](docs/architecture.md)
- [Testing and contribution checks](docs/TESTING.md)
- [Accepted appearance and interaction work](docs/adr/0008-sheet-appearance-and-interactions.md)
- [Coverage and audit index](docs/audits/README.md)
- [Module contract adoption](docs/adr/0006-system-contract-adoption.md)
- [Release procedure](docs/RELEASING.md)
- [Contributor working agreement](AGENTS.md)

Use this repository’s independent `npm run release:tag` helper after merging
implementation. It prepares the numbered changelog version, validates the tag and
publishes the validated package through separate confirmed steps.

## Font licenses

The module includes Roboto, Roboto Slab and Roboto Mono.
License details are in [assets/fonts/README.md](assets/fonts/README.md).
