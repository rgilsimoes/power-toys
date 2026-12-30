# Power Toys (Unofficial Companion MVP)

> **Unofficial project notice:** This repository is an independent, unofficial prototype and is not affiliated with, endorsed by, or maintained by T3 Tools, Inc. It uses no T3 Code logos, wordmarks, or brand assets. It is designed to be tested via a custom frontend build of an MIT-licensed fork based on the T3 Code source code, with clean boundaries so it can be proposed for upstream inclusion later.

## What this is

A minimal, non-intrusive, **in-thread** workflow customization layer invoked with `/power-toys` inside the chat composer:

- **Zero idle chrome:** Adds no new Settings section and no permanent sidebar clutter.
- **Zero agent tokens:** Handled locally by the client (`composerRunsDraftLocally`) — never sent to a provider or queued behind a running turn.
- **Instant preview & rollback:** Switch workflow presets (`review`, `focus`, `stream`), tweak live layout/display settings, insert prompt templates, and revert with one-click **Undo**.
- **Fork-friendly & upstream-ready:** Keeps zero edits in `apps/server/` and zero new RPCs during v1. Pure logic lives in an isolated `client-runtime` module so mobile clients can share it if upstreamed.

## Repository layout

```text
power-toys/
├── docs/
│   ├── SPEC.md          # Product, UX, schema, safety & upstreaming spec
│   └── INTEGRATION.md   # Minimal hooks to load this overlay in a custom-frontend fork
└── overlay/
    ├── packages/client-runtime/src/
    │   ├── powerToys.ts       # Framework-free core (presets, parser, diff, undo, templates)
    │   └── powerToys.test.ts  # Unit tests (Node built-in test runner, zero deps)
    └── apps/web/src/components/powerToys/
        ├── powerToysStore.ts  # Ephemeral UI state store (useSyncExternalStore)
        └── PowerToysPanel.tsx # Docked above-composer panel UI
```

## Target baseline

Verified against upstream source commit `b5cff56b` (`v0.1.19-nightly.20261230.7019`).

## Quick start

Run the pure core tests (no install needed on Node 22.18+):

```bash
npm test
```

To try the UI inside a running desktop custom-frontend build, follow [docs/INTEGRATION.md](./docs/INTEGRATION.md).
