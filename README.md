# Lootglint

[![CI](https://github.com/tanser/lootglint/actions/workflows/ci.yml/badge.svg)](https://github.com/tanser/lootglint/actions/workflows/ci.yml)
[![Release](https://img.shields.io/github/v/release/tanser/lootglint)](https://github.com/tanser/lootglint/releases)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

An open source endgame toolkit for Path of Exile 2. It writes stash searches that show which tablets and waystones to sell, run or throw out, gives a verdict on a pasted item, and plans small crafts to resell.

> **Early version.** The searches pass the tests here but have not been tried in the game yet. Check an item before you throw it out.

## What it does

- **Sell, Run or Clean up:** pick a goal and paste the search into your stash. Each search fits the game's 250 characters.
- **Check one item:** copy an item in the game with Ctrl+C and paste it to see why it is worth keeping.
- **Craft Run:** start with a budget, buy an almost good item, make one craft and sell it. You look up the prices, it works out the most to pay, the risk and how much of your profit was luck.
- **Your own values:** change what a mod is worth and every search follows.

It runs in the browser, needs no account and never touches the game. The public site counts visits with Cloudflare Web Analytics, without cookies. The code in this repository contains no analytics, so your own copy counts nothing.

## Run it

You need Node.js 22.12 or newer.

```
npm ci
npm run dev            # local site
npm run check          # lint, types, tests and build
npm run build:preview  # one HTML file in dist-preview/
```

## Layout

| Path           | Contents                                                              |
| -------------- | --------------------------------------------------------------------- |
| `src/tools.ts` | List of pages. Home, navigation, titles and sitemap are built from it |
| `src/core`     | Search builder, item readers, Craft Run math. No interface code       |
| `src/data`     | Mod texts, default values, craft contracts and samples                |
| `src/i18n`     | Interface texts, one file per language                                |
| `src/ui`       | React interface                                                       |
| `worker`       | Price service for Cloudflare Workers                                  |
| `tests`        | Tests                                                                 |

## After a game patch

1. Edit the mod texts and tiers in `src/data/tablets.ts` and `src/data/waystones.ts`, and the crafts, material prices and league name in `src/data/contracts.ts`.
2. Update `DATA_INFO` and `CRAFT_INFO`.
3. Run `npm run check`.

## Prices

Prices are optional. Deploy the worker with `npx wrangler deploy` from `worker`, then build the site with `VITE_PRICE_API` set to the worker's address. The worker has only been tested with made-up responses.

## Known limits

- English game client only.
- "Monsters have X% increased Effectiveness" cannot be told apart from the Abyss pit modifier by a search. The item check tells them apart.
- Craft Run calculates only the Fracturing Orb chance. The others need mod weights, so the player estimates them.
- The trade links use the address format of the official site, which is not documented and can change.
- Default values come from a farming guide, not from sales. poe.ninja prices tablets by type and rarity, not by mod.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md). The most useful report right now is an item that a search gets wrong. Report security problems [privately](SECURITY.md).

## Who makes it

Lootglint is run by [tanser](https://github.com/tanser). Claude, the AI model made by Anthropic, designed the interface and wrote the code (Claude Opus 5.6). Changes go through public pull requests and automated tests. Anthropic does not run or endorse this project.

## License

[MIT](LICENSE). See also the [third-party notices](THIRD_PARTY_NOTICES.md).

This product isn't affiliated with or endorsed by Grinding Gear Games in any way.
