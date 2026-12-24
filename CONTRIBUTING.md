# Contributing to VTTForge

Thanks for considering it. Every package is on npm and below 1.0, so the API still moves. That makes these the most useful contributions today:

- Boilerplate reports. Open an issue with a pattern from your own Foundry system or module that VTTForge could take off your hands.
- API feedback. Where the shape feels wrong, say so before it hardens at 1.0.
- Bug reports with a reproduction. A scaffolded project plus the diff that breaks it is ideal.
- Docs fixes. Always welcome.

Code contributions are welcome too.

## Prerequisites

- Node.js 26 or higher.
- Bun 1.5.0+ installed (`curl -fsSL https://bun.sh/install | bash`, or `brew install bun`). Corepack is not involved: Bun is not corepack-managed.
- A Foundry VTT v14 installation, or Docker plus a foundryvtt.com license, for anything that touches sheets or the dev loop.

## Setup

```bash
git clone https://github.com/vttforge/vttforge.git
cd vttforge
bun install
```

## Commands

```bash
bun run build       # tsdown build of every package
bun run test        # bun test across the monorepo
bun run typecheck   # bun check in every package, after building its dependencies
bun run lint        # bun lint, bun fmt --check, syncpack, and the template pin check
bun run format      # bun lint --fix, then bun fmt
bun run knip        # unused exports and dependencies
```

While you work, run only the tests your change touches: `bun run test --changed=origin/main` inside a package runs the test files that import a file changed since `main`. Go through `bun run test` rather than bare `bun test`, so the package's own flags apply (the CLI's skips the template tests), and pass the ref, since without one `--changed` sees only uncommitted edits. Run the whole suite once before you push. A test can depend on something it does not import, such as the examples' built `dist/` that the CLI tests read, so `--changed` can miss it.

This repository lints with `oxlint.config.mts` and formats with `oxfmt.config.mts`. The projects that use `vttforge lint` run Biome, with the config in `packages/cli/lint/`.

## Dependencies

`package.json` overrides `vite@5` to `^6.4.3`. VitePress 1.6.4 depends on vite `^5.4.14`, and vite 5 ended at 5.4.21 with four open advisories (server.fs.deny bypass, optimized-deps path traversal, an esbuild dev-server issue, and an NTLM hash disclosure via launch-editor), none backported. All four are fixed in 6.4.3, and VitePress runs fine on it. Revisit when VitePress 2 moves off vite 5 on its own.

## Running Foundry locally

For sheet or runtime work you want a real Foundry v14 with the example system loaded. `docker-compose.dev.yml` uses the [felddy/foundryvtt](https://hub.docker.com/r/felddy/foundryvtt) image and mounts the **built** `examples/simple-system` and `examples/simple-module` read-only into the container's data tree.

1. Copy the env template and fill in your Foundry license and foundryvtt.com login. They stay on your machine; never commit `.env`.
   ```bash
   cp .env.example .env
   ```
2. Build the examples once, so `dist/` exists for the mounts:
   ```bash
   bun --filter @vttforge-examples/simple-system build
   bun --filter @vttforge-examples/simple-module build
   ```
   Use `dev` instead of `build` to keep rebuilding on every edit.
3. Start Foundry:
   ```bash
   docker compose -f docker-compose.dev.yml up
   ```
4. Open <http://localhost:30000>. The first boot downloads the licensed Foundry build into the `foundry-dev-data` volume; later boots are fast.
5. Create a world on **VTTForge Example**, or enable the example module in any world.

`Ctrl+C` stops the container. `docker compose -f docker-compose.dev.yml down -v` wipes worlds and settings.

Foundry credentials are personal and licence-gated. Never commit `.env`.

## The end-to-end suite

`apps/e2e` boots a real Foundry v14 in Docker with both examples installed and
asserts what a mock cannot: that Foundry accepted the data models, that each
sheet is filed under the id it was given, that a sheet actually draws, and that
the module's sub-type is namespaced.

```bash
bun run build
bun --filter @vttforge-e2e/foundry test:e2e
```

It needs the same three credentials as the compose file above and stops with a
clear message without them. `apps/e2e/README.md` explains how it boots without
ever driving Foundry's setup screens.

In CI it runs on every push to `main`, against the maintainer's licence. It
never runs on a pull request from a fork, because GitHub does not hand secrets
to those workflows.

## Changesets

If your PR changes anything user-visible in a `@vttforge/*` package, add a changeset:

```bash
bun run changeset
```

It asks which packages changed and at what level. The bot reminds you on the PR if you forget.

## Commit style

[Conventional Commits](https://www.conventionalcommits.org):

- `feat(core): add PackageConfig.getFlag`
- `fix(vite-plugin): manifest sync drops styles on rebuild`
- `docs: explain the sheet id`
- `chore(deps): bump tsdown`

Scopes are package names (`core`, `cli`, `vite-plugin`, `styles`, `testing`, `types`, `dev-module`) or `docs`, `ci`, `deps`, `release`. One scope per PR.

## Pull request checklist

- [ ] A changeset, if a package changed
- [ ] Tests for behaviour changes
- [ ] `bun run typecheck`, `bun run test` and `bun run lint` pass
- [ ] Docs updated if the change is user-visible

The PR template carries the same list.

## Security

Do not open a public issue for a vulnerability. See [SECURITY.md](./SECURITY.md).

## Code of Conduct

The [Code of Conduct](./CODE_OF_CONDUCT.md) governs participation.

## License

Contributions are licensed under the [MIT License](./LICENSE).
