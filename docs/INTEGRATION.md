# Develop and verify Power Toys

## Run the frontend in T3 Code Desktop

Install Git and Node **26.15.1**. With nvm, run `nvm install` and `nvm use` from the Power Toys repo to select the version in `.nvmrc`.

```sh
npm ci
npm run dev
```

Once Vite is ready, open **View → Use Custom Frontend…** in a compatible T3 Code Desktop version. In **Load custom frontend**, enter `http://127.0.0.1:5733/` and choose **Trust and Use** if you trust the checkout. The installed app provides its bridge and backend. Keep the dev server running while using this URL. To switch back, choose **View → Restore Bundled Frontend**.

The dev server uses the pinned T3 Code Vite config and binds to loopback. If port 5733 is busy, run `npm run dev -- 5734` and use the resulting URL. Edit files under `src/` in Power Toys. The dev command syncs those edits into the checkout for Vite. Restart the dev command after editing the integration patch or branding script.

`npm run setup` prepares the generated checkout under `.power-toys/` without starting Vite. The dev and test commands also perform setup automatically. To fetch from a local T3 Code Git repo that contains the pinned commit, set `POWER_TOYS_UPSTREAM` to its absolute path on first setup:

```sh
POWER_TOYS_UPSTREAM=/path/to/t3code npm run setup
```

For a standalone browser preview with a local backend, run `./node_modules/.bin/vp run dev --home-dir .t3/power-toys-dev --no-seed` from the generated checkout and use the pairing URL printed by the upstream runner.

## Verify

```sh
npm run lint
npm test
npm run test:browser:install
npm run test:browser
```

ESLint checks Power Toys' source and tooling. The unit and browser commands run the Power Toys suites using upstream's Vitest projects. Playwright Chromium installation is only needed for browser tests.

For a Desktop smoke test, open a draft, run `/power-toys`, select **Deep Focus**, and check that **Undo** restores the prior layout settings. Close the panel with Escape and check that the command created no conversation message.

## Build the distribution archive

With `zip` installed, run `npm run build`. To reuse a local T3 Code Git repo for the build, run `npm run build -- /path/to/t3code`. See the [installation guide](INSTALL.md) to load the resulting archive.

The custom frontend runs with the Desktop app's permissions. This repository distributes source files and an integration patch with upstream MIT attribution. Refer to `TRADEMARK.md` in the upstream checkout before distributing a branded build.
