# Divine Smite 2024 fixture

Mechanical source: Foundry D&D5e6.0.6 commit
`87e94dbd9f930135e0694cd7e7d49f210603cd2c`,
`packs/_source/spells24/1st-level/divine-smite.yml` in the
[upstream repository](https://github.com/foundryvtt/dnd5e/tree/87e94dbd9f930135e0694cd7e7d49f210603cd2c).
Source declares CC-BY-4.0; upstream D&D system/SRD attribution and licenses apply.

Descriptive prose is removed, name/ID changed, and inert persisted visibility
defaults added. Mechanics remain source-derived. The tests separately add a caster,
resource pools and forwarding activities equivalent to the local persisted Krusky.
Expected base/upcast/critical dice and resource writes are asserted directly.
A cached local compendium and copied persisted character were checked during
implementation; neither establishes native runtime parity or current live acceptance.
