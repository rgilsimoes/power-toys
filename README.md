# Power Toys

Power Toys is an independent, unofficial prototype based on the T3 Code source code. It is unaffiliated with T3 Tools, Inc.

Run `/power-toys` in a thread composer to open a local panel above it. The proof of concept applies client settings, offers Undo, and can insert a sample prompt into the draft. The slash command runs in the client without sending a message to an agent.

## Install

Extract `power-toys-frontend.zip` and select the extracted folder in T3 Code Desktop under **View → Use Custom Frontend…**. The archive is ready to load and requires only a compatible Desktop app. [Installation and compatibility details](docs/INSTALL.md).

## Build a distribution archive

With Git, Node **26.15.1**, Vite+, and `zip` installed, run:

```sh
./scripts/build-frontend.sh
```

Distribute `dist/power-toys-frontend.zip`. The build script fetches the pinned T3 Code source, integrates Power Toys in a temporary checkout, and packages the compiled frontend with the license, dependency notices, and installation guide.

[`src/`](src/) contains the Power Toys web UI, shared command and preset logic, and focused tests. The [T3 Code integration patch](patches/power-toys.patch) updates the composer, package exports, and translation catalogs against upstream commit `b5cff56b142c293773c1f131d432457871703b21`.

- [Development and verification](docs/INTEGRATION.md) covers working on the source and running the browser preview.
- [Product spec](docs/SPEC.md) records the working prototype, what the evaluation revealed, and the proposed workspace layout experiment.
- [Upstream MIT license](LICENSE.upstream) applies to the upstream source included in the patch.
