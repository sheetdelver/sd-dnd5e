# True Strike 2024 fixture

Mechanical source: Foundry D&D5e 6.0.6, commit
`87e94dbd9f930135e0694cd7e7d49f210603cd2c`,
`packs/_source/spells24/cantrips/true-strike.yml` in the
[upstream repository](https://github.com/foundryvtt/dnd5e/tree/87e94dbd9f930135e0694cd7e7d49f210603cd2c).
The source declares CC-BY-4.0. Copyright and attribution remain with the upstream
D&D system/SRD contributors; see the upstream license and source notices.

The fixture retains the native activity/effect mechanics, removes descriptive
prose, replaces the item ID with `trueStrike`, and renames it `Renamed insight` to
prove admission uses canonical identity and mechanics rather than display text.
The test supplies a wizard and weapon separately. Expected ability/proficiency,
level thresholds and dice are asserted directly, not generated from the evaluator.
This is version-pinned source evidence, not current Foundry runtime parity.
