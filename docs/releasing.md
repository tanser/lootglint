# Releasing

Lootglint follows [Semantic Versioning](https://semver.org/). The version lives in `package.json`, and the footer of the site shows it.

| Change                                                           | Raise                         | Example       |
| ---------------------------------------------------------------- | ----------------------------- | ------------- |
| Something players rely on stops working, such as old share links | MAJOR (MINOR while below 1.0) | 1.4.2 → 2.0.0 |
| A new tool, option or language                                   | MINOR                         | 1.4.2 → 1.5.0 |
| A fix, or new game data                                          | PATCH                         | 1.4.2 → 1.4.3 |

The project stays below 1.0 until the searches are confirmed in the game.

## Make a release

1. Create a branch and run `npm version 0.2.0 --no-git-tag-version`.
2. In `CHANGELOG.md`, move the notes from `Unreleased` to `## [0.2.0] - YYYY-MM-DD` and update the links at the bottom.
3. Open a pull request titled `chore: release v0.2.0` and merge it.

The Release workflow does the rest: it runs all checks again, creates the tag `v0.2.0` and a GitHub release with those notes and the built site, then deploys that tag. Do not create tags by hand, and never move or reuse one. If a release is wrong, fix it in the next version.

CI rejects a pull request where the version, the lock file and the changelog disagree.

## Roll back

Open Actions, choose Deploy, then Run workflow, and enter an older tag.

## Connect Cloudflare (once)

1. In Cloudflare, create an API token from the "Edit Cloudflare Workers" template. Limit it to your account and to the zone `lootglint.com`.
2. In the repository settings, create an environment named `production` and add the token to it as the secret `CLOUDFLARE_API_TOKEN`. Under deployment branches and tags, allow only `main`.
3. Under Secrets and variables, Actions, Variables, add the repository variable `CLOUDFLARE_ACCOUNT_ID`.
4. Run the Deploy workflow with the newest tag.
