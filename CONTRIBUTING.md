# Contributing

Thanks for helping. Bug reports, item texts that a search gets wrong, translations and code are all welcome.

## Set up

You need Node.js 22.12 or newer (`.nvmrc` names the version used in CI).

```
npm ci
npm run dev
```

## Make a change

1. For anything larger than a small fix, open an issue first so we can agree on the approach.
2. Create a branch from `main`, such as `fix/abyss-search` or `feat/turkish`.
3. Run `npm run check`. It runs the linter, the type check, the tests and the build, as CI does. `npm run format` fixes formatting.
4. Open a pull request.

Nobody can push to `main`, the maintainer included. A pull request is merged once the `check` job passes and its conversations are resolved. It is squashed into one commit, so its title becomes the commit message.

### Titles

Titles follow [Conventional Commits](https://www.conventionalcommits.org/), and CI checks them: `feat: add Turkish`, `fix: match rare Abyss tablets`, `data: update tiers for 1.0.2`. The types are `feat`, `fix`, `data`, `docs`, `style`, `refactor`, `perf`, `test`, `build`, `ci`, `chore` and `revert`. Add `!` before the colon if players lose something they rely on.

Add a line under `Unreleased` in `CHANGELOG.md` if players will notice the change. The maintainer raises the version in a separate pull request, as described in [Releasing](docs/releasing.md).

## Rules for the tool

Lootglint has to stay within [Grinding Gear Games' developer policy](https://www.pathofexile.com/developer/docs). We do not accept changes that:

- read or change the game's memory or files
- automate play
- call undocumented endpoints of the official site, the trade site included
- ask players for a session cookie or password
- use the game's artwork or logos

## Game data

Mod texts and tiers live in `src/data`. In the pull request, name the source and the game patch. A price claim needs a dated source. The tests fail if a search hits the wrong mod or grows past the 250 characters that the search box accepts.

## Translations

Copy `src/i18n/en.json` to your language code, translate the values and add the file to `src/i18n/index.ts`. Keep the `{placeholders}` as they are.

## License

By contributing you agree that your work is released under the [MIT License](LICENSE).
