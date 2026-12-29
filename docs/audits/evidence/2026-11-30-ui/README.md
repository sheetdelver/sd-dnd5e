# Live visual comparison — November 30, 2026

Supporting captures for the [visual audit](../../2026-11-30-sheet-ui.md).
These are audit evidence, not current product marketing screenshots.

Native: local Foundry14.371, D&D6.1.2, Krusky, GM play view, Chrome158 headless,
1440×1100 viewport. The character window is approximately800px wide within that
viewport. Canvas software rendering was reported; no performance conclusion is
drawn. SheetDelver: local Core0.22.4, module0.4.1 at `fa12f85`, same character,
ptest account. Both applications used the same local world; no gameplay actions
or document edits were submitted. Native GM was logged out before restoring the
local SheetDelver service. Browser tooling is a test tool only.

| Native reference | SheetDelver comparison |
|---|---|
| [Inventory](foundry-inventory-expanded.png) | [Inventory,1440×1100](sheetdelver-inventory-desktop.png) |
| [Spellbook](foundry-spells.png) | [Spellbook,1440×1100](sheetdelver-spells.png) |
| [Javelin dialog](foundry-item-detail-open.png) | [Javelin dialog,1440×1100](sheetdelver-item-detail-stable.png) |
| Native smaller viewports not tested | [Tablet,820×1180](sheetdelver-tablet.png), [phone,390×844](sheetdelver-phone.png) |

The inventory filename “expanded” records a window-resize attempt; the native
window remained approximately800px wide. The modal comparison uses settled
captures, excluding an earlier transition frame. Native licensed artwork remains
part of the captured application, not a SheetDelver asset or proposed theme.

Additional inspected local captures (all other tabs, Zanna's spellbook, rest
dialogs and phone inspector) were retained as temporary audit artifacts. The
tracked report describes their findings without depending on those files.
D&D Beyond's published screenshots are linked from the report, not republished
here; their historical dates and limitations are explicit.
