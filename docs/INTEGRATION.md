# Run the proof of concept

## Apply the patch

Install Vite+ and use Node **26.15.1**, the runtime pinned by the upstream baseline. Clone the upstream source or use a clean checkout with the baseline commit available. From that checkout, create an integration branch and apply the patch.

```sh
git switch -c power-toys-poc b5cff56b142c293773c1f131d432457871703b21
git apply --check --whitespace=error-all /path/to/power-toys/patches/power-toys.patch
git apply --whitespace=error-all /path/to/power-toys/patches/power-toys.patch
vp i
```

The patch contains the integrated code and the composer hooks together. Keep the pinned baseline when evaluating this snapshot. To use a different upstream version, port the changes in that version's checkout and rerun verification.

## Browser preview

From the patched checkout, run:

```sh
vp run dev --home-dir .t3/power-toys-dev --no-seed
```

Use the pairing URL printed by the dev runner. This launch uses a separate development database. The worktree preview was observed to load its HTML but return 502 for API requests when the backend crashed with `SyntaxError: Unexpected identifier 'input'` under Node 22. Check the Node version inherited by the dev runner if that symptom recurs.

## Desktop custom frontend

Build the patched web client:

```sh
(cd apps/web && vp build)
```

In a compatible Desktop version, go to **View → Use Custom Frontend…**, select the patched checkout's `apps/web/dist` directory, then choose **Trust and Use** if you trust the checkout. The installed app provides its own bridge and backend. To switch back, choose **View → Restore Bundled Frontend**.

The custom frontend runs with the Desktop app's permissions. This repository distributes a source patch with upstream MIT attribution. Refer to `TRADEMARK.md` in the upstream checkout before distributing a branded build.

## Verify

```sh
vp test run packages/client-runtime/src/powerToys.test.ts packages/client-runtime/src/state/composerDispatch.test.ts
vp run i18n:check
(cd apps/web && vp build)
```

For a browser smoke test, open a draft, run `/power-toys`, select **Deep Focus**, and check that **Undo** restores the prior layout settings. Close the panel with Escape and check that the command created no conversation message.

The baseline patch was replayed against a clean Git index and produced the same source tree as the tested integration. Nine focused tests, the targeted lint and type check, translation consistency, and the web build passed. The browser smoke check covered opening the panel, applying Deep Focus, and using Undo. Loading the build into the installed Desktop app remains to be verified.
