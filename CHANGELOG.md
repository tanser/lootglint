# Changelog

Notable changes to Lootglint. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and versions follow [Semantic Versioning](https://semver.org/).

## [Unreleased]

### Added

- Tablet searches for pairs under Sell: two good mods of the tablet's own type, a good mod plus a map-wide bonus, and waystones plus a bonus for Irradiated tablets. For Expedition the first one pairs the additional Verisium Remnant with the additional Runic Modifier.
- A panel to the right of the searches that lists every mod and condition the picked search looks for.
- Tablet mods that were missing: four additional Abysses, an additional Abyss, Shrine or Strongbox, more Verisium from Remnants, and the larger Overseer rolls.

### Changed

- Default mod values follow several guides for 1.0, with 0.5 guides where 1.0 has nothing yet. The About page links them all. Values you changed yourself stay as they are.
- Searches can use `^` and `$` for the start and end of a line. "Monsters have X% increased Effectiveness" no longer lights up the Abyss pit mod.

## [0.2.0] - 2026-12-24

### Added

- Craft Run: buy an almost good item, make one small craft and sell it. It opens trade searches with the filters filled in, tells you the most to pay from the prices you look up, reads the crafted item, and keeps a log that separates luck from your picks. The run stays in your browser.

### Removed

- The guild ledger from the list of ideas for later.

## [0.1.1] - 2026-12-24

### Added

- Visit counts with Cloudflare Web Analytics, without cookies. The About page says what is counted.

## [0.1.0] - 2026-12-24

First public version. The searches pass the automated tests but have not been tried in the game yet.

### Added

- Stash searches for tablets and waystones: Sell, Run and Clean up.
- Preview stash with sample items.
- Verdict for one pasted item.
- Editable mod values, saved setups and share links.
- Home page, a navigation shared by all tools and an address for each tool.
- About page: how the tools decide, where the data comes from and who makes them.
- Price service for poe.ninja data. Not connected to the site yet.

[Unreleased]: https://github.com/tanser/lootglint/compare/v0.2.0...HEAD
[0.2.0]: https://github.com/tanser/lootglint/compare/v0.1.1...v0.2.0
[0.1.1]: https://github.com/tanser/lootglint/compare/v0.1.0...v0.1.1
[0.1.0]: https://github.com/tanser/lootglint/releases/tag/v0.1.0
