# ADR-0002: Minimum native system versions

**Status:** Implemented — offline verification passed; operator acceptance pending
**Date:** 2026-11-26

---

## Decision

User selected minimum-only native system admission after Shadowdark 4.1.2 was
blocked by a tested-version ceiling. Replace the current =6.0.6 restriction with
>=6.0.6. A test baseline remains evidence, not an upper admission bound.

Settings/defaults and rules-context admission use >=6.0.6. Foundry 14 build 367+, schema validation, rule-profile checks and context revision checks remain required. The module remains experimental and its broader lifecycle work stays paused.

Do not infer that all future native behavior has been verified. Actual data,
identity, access and operation checks continue to decide whether a request can
proceed. Core/SDK API ranges, module release version and declared minimum Core
requirements are unchanged. Historical acceptance records remain dated evidence;
this decision supersedes their native-version exclusion policy only.

## Verification and remaining work

Targeted minimum/newer-version and retained failure regressions are required.
Core ADR-0077 owns recovery messaging; this module uses public SDK contracts only.
No production probes, world writes or runtime service changes are authorized by
these tests. Broader feature qualification and operator acceptance are separate.

## Automated evidence (November 26)

Core’s actual world-setting/default resolver reproduced the original ceiling
using the unchanged manifest from Git, then admitted the updated declaration
at the baseline and newer versions while rejecting below-minimum versions.
Module boundary validation, packaging and explicit module TypeScript checks pass.
These are isolated offline checks, not operator/native runtime acceptance.

Rules-context and temporary-HP tests pass with newer admitted versions and below-minimum rejection. Stale review identities, unavailable rules and invalid setting values remain rejected. Negative fixture versions now use 6.0.5 instead of an otherwise-supported 6.0.7.
