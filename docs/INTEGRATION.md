# Develop and verify Power Toys

Use the [installation guide](INSTALL.md) to load a distribution archive. Build the archive with `./scripts/build-frontend.sh` from the Power Toys repo. You can pass the absolute path to a local T3 Code Git repo that contains the pinned commit to reuse its Git objects.

## Integrate with T3 Code

Install Vite+ and use Node **26.15.1**, the runtime pinned by the upstream baseline. Clone the upstream source or use a clean checkout with the baseline commit available. From that checkout, create an integration branch, apply the patch, and copy the contents of the Power Toys `src/` directory into the checkout root. The source paths mirror the upstream directory structure.

```sh
git switch -c power-toys-poc b5cff56b142c293773c1f131d432457871703b21
power_toys_dir=/path/to/power-toys
git apply --check --whitespace=error-all "$power_toys_dir/patches/power-toys.patch"
git apply --whitespace=error-all "$power_toys_dir/patches/power-toys.patch"
cp -R "$power_toys_dir/src/." .
vp i
```

Keep the pinned baseline when evaluating this snapshot. To use a different upstream version, port the changes in that version's checkout and rerun verification.

## Browser preview

From the patched checkout, run:

```sh
vp run dev --home-dir .t3/power-toys-dev --no-seed
```

Use the pairing URL printed by the dev runner. This launch uses a separate development database. The worktree preview was observed to load its HTML but return 502 for API requests when the backend crashed with `SyntaxError: Unexpected identifier 'input'` under Node 22. Check the Node version inherited by the dev runner if that symptom recurs.

## Load a local development build in Desktop

Build the patched web client:

```sh
(cd apps/web && vp build)
```

In a compatible Desktop version, go to **View → Use Custom Frontend…**, select the patched checkout's `apps/web/dist` directory, then choose **Trust and Use** if you trust the checkout. The installed app provides its own bridge and backend. To switch back, choose **View → Restore Bundled Frontend**.

The custom frontend runs with the Desktop app's permissions. This repository distributes source files and an integration patch with upstream MIT attribution. Refer to `TRADEMARK.md` in the upstream checkout before distributing a branded build.

## Verify

```sh
vp test run packages/client-runtime/src/powerToys.test.ts packages/client-runtime/src/state/composerDispatch.test.ts
vp run i18n:check
(cd apps/web && vp build)
```

For a browser smoke test, open a draft, run `/power-toys`, select **Deep Focus**, and check that **Undo** restores the prior layout settings. Close the panel with Escape and check that the command created no conversation message.

The original proof of concept passed focused tests, targeted lint and type checking, translation consistency, and the web build. The browser smoke check covered opening the panel, applying Deep Focus, and using Undo. Loading the build into the installed Desktop app remains to be verified.
