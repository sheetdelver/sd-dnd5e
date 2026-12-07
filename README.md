# SheetDelver — D&D 5e

An experimental D&D 5th Edition character-sheet module for SheetDelver.
Support is still in development.

## Features

- Themed character sheets, persistent statistics and mobile navigation.
- Character-specific theme and light/dark surface choices in the sheet’s Theme
  dialog. Each character retains its own saved appearance; System default follows
  SheetDelver’s light/dark setting.
- Shared class/species progression, stats, equipment and spellcasting calculations.
- Consistent sheet, dashboard and combat health summaries.
- Activity checks, saves and permanent effects for owned characters, with casting-level choices and linked profiles.
- Skill/tool checks with ability, combined-training and travel-pace choices.
- Ability checks, saves, attacks and damage/healing rolls with weapon, ammunition and cast-level/critical choices.
- Saved roll audience and manual final totals for ordinary sheet rolls.
- Damage/healing and maximum-HP adjustments, death saves, hit dice and spell-slot controls.
- Direct sheet actions with automatic interrupted-reply handling.
- Selectable rest Hit Dice, optional automatic healing, edition-aware long-rest recovery, configured activity costs and local effect expiry.
- Item descriptions, artwork, effects, container movement/capacity and condition inspection.
- Weapons with temporary enchantments offer separate normal and affected attack choices; normal rolls retain permanent bonuses without changing effect state.
- Contextual spell, action, feature and inventory rows with tabbed detail dialogs. Actions retains spell attacks; templates and inactive or unresolved effect variants stay in Details.
- Spell filters, consumed-slot boxes and resource-aware Cast/Use controls.
- Supported 2024 True Strike profiles offer owned-weapon selection, spellcasting attacks and separate radiant damage without changing the weapon.
- Supported 2024 Divine Smite uses offer normal or Fiend/Undead additional damage for one cast, retaining its paid level or free use.
- Supported 2024 Hex and Hunter’s Mark casts offer repeat bonus-damage rolls without spending another slot.
- Simple paid uses retain their level and offer the activity’s follow-up rolls without spending again.
- Category filters across actions, inventory, features, background and notes.
- Editable biography, characteristics and shared character notes.
- Search available item sources, add gear, edit inventory, and transfer stacks or filled containers between characters you own.
- Item-granted spells with refresh, replacement, upcasting and alternate costs; fixed-level scroll actions.
- Permanent item/spell enchantments with casting-level previews and local activity, effect, item and linked-spell grants.
- Permanent configured forms with switching and optional reversion.
- Supported effect bonuses, advantage, die limits and late ability/proficiency and progression adjustments.
- Critical feature bonuses and weapon mastery choices in item details.
- Contextual unavailable-action guidance and opt-in developer diagnostics.

Requires **SheetDelver Core 0.24.0 or later** (native world context and caller-safe content contracts).

See the [releases](https://github.com/sheetdelver/sd-dnd5e/releases),
[changelog](CHANGELOG.md), [module architecture](docs/architecture.md) and
[working guidance](AGENTS.md).

Ordinary rolls remain independent; confirmed non-destructive uses can retain a bounded roll continuation. Complete spell/feature orchestration is not implemented. Time/combat effects, cross-actor dependencies and advanced use hooks remain unfinished;
the module is not yet accepted as table-ready. See the [development plan](docs/audits/2026-11-27-rules-catalog.md).
Native admission does not imply complete rules parity.

## Font licenses

The module includes Roboto, Roboto Slab and Roboto Mono.
License details are in [assets/fonts/README.md](assets/fonts/README.md).

## Release tooling

Use this repository’s independent `npm run release:tag` command. It prepares the
numbered changelog release, pushes its tag for validation, and asks separately
before publication. See [module release instructions](docs/RELEASING.md).

Native system minimum: **6.0.6**. Newer versions are admitted subject to data
validation; tested baselines are recorded in the module documentation.

The unreleased system-contract update targets Core 0.24.0; see [adoption notes](docs/adr/0006-system-contract-adoption.md) for compatibility and publication order.

Supported actor effects can apply with their configured costs in one action, or
continue from an already-paid cast without spending again. Timed and scene-driven
effect automation remains outside the currently supported sheet workflow.
