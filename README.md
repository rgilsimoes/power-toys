# Power Toys

<img src="src/apps/web/public/power-toys-mark.png" alt="Power Toys logo" width="128">

Power Toys is an independent, unofficial prototype based on the T3 Code source code. It is unaffiliated with T3 Tools, Inc.

Run `/power-toys` in a thread composer to open a local panel above it. The proof of concept applies client settings, offers Undo, and can insert a sample prompt into the draft. The slash command runs in the client without sending a message to an agent.

## Install

Extract `power-toys-frontend.zip` and select the extracted folder in T3 Code Desktop under **View → Use Custom Frontend…**. The archive is ready to load and requires only a compatible Desktop app. [Installation and compatibility details](docs/INSTALL.md).

## Power Toys Agentic theme

The dark theme uses the four colors from the [Power Toys Agentic style](docs/POWER-TOYS-AGENTIC.md). It uses deep navy for the workspace, cyan for primary controls and focus, electric blue for secondary controls, and lime for updates and active search matches.

In the Power Toys frontend, select **Power Toys Agentic** under **Settings → Appearance**. In the bundled T3 Code frontend, use **Add theme** to import [power-toys-agentic.json](src/apps/web/public/themes/power-toys-agentic.json).

### Codex Desktop and VS Code

- **Codex Desktop** — Copy the entire [theme string](src/themes/codex/power-toys-agentic.theme.txt). In Codex, open **Settings → Appearance → Dark theme → Import**, paste the string, and select **Import theme**. The port uses Codex's built-in syntax palette and keeps its default fonts. Codex derives the surrounding surfaces from the navy base color.
- **VS Code** — In the Extensions view, select **… → Install from VSIX…** and choose the packaged extension. Run **Preferences: Color Theme** and select **Power Toys Agentic**. The theme covers the workbench, syntax highlighting, diffs, and integrated terminal.

To package the VS Code extension locally, run the following from the repository root.

```sh
mkdir -p dist
(cd src/themes/vscode && npx --yes @vscode/vsce package --out ../../../dist/power-toys-agentic-0.1.0.vsix)
```

## Develop locally

With Git and Node **26.15.1** installed, run:

```sh
npm ci
npm run dev
```

In T3 Code Desktop, open **View → Use Custom Frontend…** and enter `http://127.0.0.1:5733/` in **Load custom frontend**. The first run prepares the pinned upstream checkout and installs its dependencies. Changes in `src/` sync into the running Vite server.

Use `npm run lint` and `npm test` for local checks. The [development guide](docs/INTEGRATION.md) covers browser tests, alternate ports, and reuse of a local T3 Code checkout.

## Build a distribution archive

After `npm ci`, run `npm run build` with `zip` installed. The build prepares a fresh copy of the pinned T3 Code source and packages the compiled frontend, license, dependency notices, and installation guide as `dist/power-toys-frontend.zip`.

[`src/`](src/) contains the Power Toys web UI, shared command and preset logic, and focused tests. The [T3 Code integration patch](patches/power-toys.patch) updates the composer, package exports, and translation catalogs against upstream commit `b5cff56b142c293773c1f131d432457871703b21`.

- [Development and verification](docs/INTEGRATION.md) covers working on the source and running the browser preview.
- [Product spec](docs/SPEC.md) records the working prototype, what the evaluation revealed, and the proposed workspace layout experiment.
- [Upstream MIT license](LICENSE.upstream) applies to the upstream source included in the patch.
