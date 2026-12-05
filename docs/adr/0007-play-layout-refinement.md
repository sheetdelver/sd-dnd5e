# ADR-0007: Play layout refinement

**Status:** Implemented — operator review pending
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


## Verification and limits

December 4: focused inspector/host presentation regressions passed, including
exact activity identity, unresolved conditions, numeric levels and hidden-item
boundaries. The maintained mounted workflow passed nine character/viewport cases
at 390/820/1440px across all eight tabs, existing roll choices and permissions,
retained HP, overflow checks, inspector Escape and opener focus restoration.
Module typing checked 542 files. No rule coverage increase is claimed.

Read-only live review on the existing local Core 0.24 / Foundry 14.371 / D&D 6.1.2
sandbox inspected Krusky's inventory, spells and Javelin inspector and Zanna's
spell list and tablet features. Current CSS had to be copied to the sandbox's
separate temporary asset directory; working components already used the checkout.
No application/backend change or normal user configuration change was needed.
The current module stylesheet is authoritative, not that temporary copy.

Screenshots remain local review evidence, not published README illustrations.
The Core floating tools control still occupies space above mobile navigation;
its positioning is host-owned and remains a separate follow-up. No full accessibility
or live write-workflow acceptance is claimed. The isolated browser exercises
commands through the mock SDK; existing characters were not modified.
