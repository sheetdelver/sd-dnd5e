# November30 presentation convergence

Captured from the actual local SheetDelver host, Core0.22.4, Foundry14.371,
D&D6.1.2, Chrome158, using the authorized passwordless ptest account. Module
checkpoint f552dd4 plus the final short-label/placeholder polish in this commit.
The native visual baseline remains the earlier [November30 audit](../../2026-11-30-sheet-ui.md);
this session did not log a second browser into native Foundry.

- [Krusky inventory](krusky-inventory.png):1440×1100, Paladin theme, contextual weapon/gear rows.
- [Zanna desktop](zanna-desktop.png):1440×1100, Wizard theme, stable statistics and spell columns.
- [Zanna tablet](zanna-tablet.png):820×1100, scrolled to spell content.
- [Zanna phone](zanna-phone.png):390×844, scrolled to content with Core tools and module navigation visible.
- [Biography editor](biography-editor.png):actual SDK editor in the module's theme; inspected then cancelled.

Krusky retained44/44HP, AC21, Javelin/Warhammer+7,132.2lb carried/285lb capacity.
Zanna retained31/32HP,10temporaryHP, AC12, spell attack+7/DC15 and Fire Bolt2d10.
These match the earlier native/live evidence for these characters, not exhaustive
rule equivalence. All eight Krusky tabs were opened; spell/dialog content and
narrative editor entry were inspected. No actual rolls, note saves, rest, resource
spending, inventory changes or enchantment application were performed.

Automated approval review rejected clicking the live Fire Bolt roll control because
it could create chat/game state. The click was not performed or bypassed. Existing
isolated fixtures cover dialog interactions; this is not live roll acceptance.

The separate isolated browser fixture exercised all eight pages at1440/820/390,
SDK rich-text editing with mocked writes, failure/retry draft retention, leaf patch
identity, non-owner/secret handling and unsafe markup. No horizontal overflow or
browser errors were observed. These screenshots establish presentation only.
