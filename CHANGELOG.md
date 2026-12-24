# Changelog

Notable changes to Lootglint. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and versions follow [Semantic Versioning](https://semver.org/).

## [Unreleased]

## [0.3.0] - 2026-12-25

### Added

- Pair searches for tablets under Sell, sorted by price: from 6 div, from 2 div and from 1 div. The pairs and prices were read by hand on the official trade site on the night of 2026-12-24 (patch 1.0.1) for all eight tablet types.
- A panel to the right of the searches that lists every mod and condition the picked search looks for.
- Tablet mods that were missing: four additional Abysses, an additional Abyss, Shrine or Strongbox, more Verisium from Remnants, and the larger Overseer rolls.

### Changed

- Only mods that sell without a partner are listed on their own: Ritual rerolls, the additional Verisium Remnant and the additional Temple Crystal.
- Breach tablets with 1 and 2 additional Rare Monsters are told apart.
- Item check says "Sell it" for a known pair and names it.
- Searches can use `^` and `$` for the start and end of a line. "Monsters have X% increased Effectiveness" no longer lights up the Abyss pit mod.

### Removed

- The "Check the price" search. It lit up mods that sell for next to nothing on their own. Mods you marked as Priority yourself are still listed.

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

[Unreleased]: https://github.com/tanser/lootglint/compare/v0.3.0...HEAD
[0.3.0]: https://github.com/tanser/lootglint/compare/v0.2.0...v0.3.0
[0.2.0]: https://github.com/tanser/lootglint/compare/v0.1.1...v0.2.0
[0.1.1]: https://github.com/tanser/lootglint/compare/v0.1.0...v0.1.1
[0.1.0]: https://github.com/tanser/lootglint/releases/tag/v0.1.0
