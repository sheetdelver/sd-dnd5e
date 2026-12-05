# ADR-0007: Play layout refinement

**Status:** Accepted
**Date:** 2026-12-04

## Evidence and decision

The December 4 visual review inspected the public D&D Beyond character 149468806,
local Foundry 14.371 / D&D 6.1.2 and the current SheetDelver character sheet.
Beyond keeps a compact play summary and separate mobile stat views. Foundry uses
wide contextual lists and an item inspector. SheetDelver already preserves the
required controls but spends too much space on repeated labels and statistics.
The public Beyond sheet was read-only; owner editing/recovery was not tested.

Keep the established class themes, equal-height desktop ability/stat cards,
persistent desktop statistics, prominent tabs and SDK navigation. On smaller
screens retain HP and a compact play summary across pages; put the full ability
cards on Overview and retain checks in the header dialog. Keep modals rather than
Beyond's overlapping side panel. All operations use existing evaluated descriptors.

## Checkpoints

1. Compact the shared shell across tabs and mobile without changing HP, recovery,
   edit or roll behavior.
2. Improve shared row summaries and activity context across spells, inventory,
   features and effects. Preserve all variants in the inspector.
3. Prioritize play information in shared inspectors, then verify desktop, tablet
   and phone workflows, including a martial character, caster and unknown data.

This does not change rules, permissions, resource spending, persistence or SDK
contracts. Scene workflows, Bastions and other explicitly deferred coverage remain
separate. UI evidence does not raise rule coverage. Preserve ADR-0005's control
inventory and subsequent operator corrections rather than reopening its old layout.
The existing native dialog already has implicit dialog semantics, focus management
and Escape handling; absence of a literal role attribute is not an accessibility bug.
