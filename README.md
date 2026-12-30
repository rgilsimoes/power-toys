# Power Toys

Power Toys is an independent, unofficial prototype based on the T3 Code source code. It is unaffiliated with T3 Tools, Inc.

Run `/power-toys` in a thread composer to open a local panel above it. The proof of concept applies client settings, offers Undo, and can insert a sample prompt into the draft. The slash command runs in the client without sending a message to an agent.

[`src/`](src/) contains the Power Toys web UI, shared command and preset logic, and focused tests. The [T3 Code integration patch](patches/power-toys.patch) updates the composer, package exports, and translation catalogs against upstream commit `b5cff56b142c293773c1f131d432457871703b21`.

- [Integration and verification](docs/INTEGRATION.md) covers copying the source, applying the patch, running the browser preview, and loading a compatible Desktop custom frontend.
- [Product spec](docs/SPEC.md) records the working prototype, what the evaluation revealed, and the proposed workspace layout experiment.
- [Upstream MIT license](LICENSE.upstream) applies to the upstream source included in the patch.
