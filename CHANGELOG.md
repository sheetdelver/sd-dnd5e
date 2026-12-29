# Releases

Release summaries; implementation history and verification limits are recorded in
[the module audits](docs/audits/README.md).

## Unreleased

## 0.5.0

- Shared character rules catalog
- Character themes and responsive sheets
- Streamlined casting and rest controls
- Connected activity costs and follow-ups
- Compact dashboard defense indicators
- Searchable inventory and direct editing
- Free form removal
- Remove experimental registry restriction
- Validated release artifact reuse

Compatibility from published 0.4.1: Core minimum **0.18.0 → 0.24.0**;
module API **1.1.0 → 1.8.0**; UI API **3.1.0 → 3.7.0**. Roll API remains
**1.0.0**; existing major-version upper bounds are unchanged. Native D&D system
minimum is **6.0.6**. Install compatible Core before updating this module.

Colored dashboard icons optionally use SDK **3.11.0** / UI **3.9.0**, introduced
in Core **0.26.0** (previous SDK3.10/UI3.8); older compatible hosts retain fallback
presentation. CI/release builds use Core **0.27.1** (previous branch pin0.24.0).
These optional types and build pins do not raise the runtime minimum.

The separate experimental designation and registry flag are removed.
ADR-0008's selected interaction scope is
operator-accepted; automatic time/combat effects, concentration/dependency cleanup,
scene-based transformations and Bastions remain deferred. See the
[accepted interaction audit](docs/audits/2026-12-05-sheet-interactions.md) for
local checks and their limits; this is not a claim of complete native rules parity.

## 0.4.1

- Reused native HUD roller
- Centered native roll dialogs
- Required Core 0.18.0

## 0.4

- Adopted UI API 2
- Required Core 0.14.2
- Added module presentation checks
- Refreshed release validation tooling

## 0.3

- Adopted prepared Actor lifecycle
- Typed prepared Actor consumers
- Added Actor preparation regressions

## 0.2

- Initial experimental module release
- Added themed character sheets
- Added rest and resource dialogs
- Bundled CSP-compatible local fonts
- Added validated release packaging
