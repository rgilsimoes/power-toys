# Spec: In-Thread `/power-toys` MVP

Status: Draft v0.1 (off-repo MVP)  
Target upstream baseline: `b5cff56b` (`v0.1.19-nightly.20261230.7019`)

## 1. Problem & Goal

Power users have rich customization controls scattered across ~24 settings sections, keybindings JSON, theme files, and thread details menus. Adding a 25th settings section increases clutter and makes quick context switching (e.g., *PR Review* vs. *Deep Focus* vs. *Screen Share / Stream*) slow.

**Goal:** Deliver a lightweight, zero-idle-chrome customization surface invoked right inside any thread via `/power-toys`, built completely client-side first so it can:
1. Run off-repo in a desktop **Custom Frontend** fork without touching `apps/server/`.
2. Stay cleanly isolated for painless rebases onto upstream releases.
3. Graduate directly into native T3 Code (`packages/contracts`, `packages/client-runtime`, `apps/web`, `apps/mobile`, `apps/mobile-nitro`) if approved.

## 2. Non-Goals (MVP v1)

- No arbitrary JavaScript plugin runtime or remote code loading.
- No new server RPCs, database migrations, or MCP server changes.
- No automatic persistence into thread message history, search indexes, exports, or provider context.
- No new Settings sidebar section.
- No custom frontend branding assets or official trademark usage in forks.

## 3. User Experience

### Entry points
- **Slash command (primary):** `/power-toys` in the composer (autocomplete entry + Enter interception).
- **Direct subcommands:**
  - `/power-toys` → toggle/open panel (defaults to `presets` tab)
  - `/power-toys review` | `focus` | `stream` → apply preset immediately with undo snapshot
  - `/power-toys layout` | `templates` | `presets` → open panel directly on that tab
  - `/power-toys undo` → revert most recent Power Toys change
  - `/power-toys reset` → restore default preset values (with undo snapshot)
  - `/power-toys close` → dismiss panel
- **Command palette (optional hook):** `Power Toys: Toggle` calling the same store action.

### Placement
**Docked strip directly above `<ChatComposer />`:**
- Stays visible while adjusting toggles so the user sees the thread width, redaction, and sidebar/panel changes live.
- Renders `null` when closed (zero layout shift and zero idle listeners).
- Dismisses on `Esc` or `×`.
- Shows an explicit `local only · 0 tokens` badge so users immediately know nothing goes to the model.

### Tabs inside the panel
1. **Presets** — One-click workflow bundles (`PR Review`, `Deep Focus`, `Pair / Stream`). Selecting a preset snapshots the prior values of only the keys it changes, applies the patch through `updateClientSettings`, and enables **Undo**.
2. **Layout** — Live toggles over existing `ClientSettings` fields (`chatWidth`, `htmlPreviewWidth`, `boringSidebarEnabled`, `sidebarWorkingShelfEnabled`, `proactivePanelsEnabled`, `foldBackgroundUpdates`, `broadcastMode`, `effortDisplay`, `wordWrap`). Manual edits mark the active preset as `"custom"`.
3. **Templates** — Clickable reusable prompt starters with safe variable interpolation (`{{branch}}`, `{{pr}}`, `{{selection}}`). Clicking inserts the expanded prompt into the composer draft and closes the panel (never auto-sends).

## 4. Data Model & Verified `ClientSettings` Mapping

Every MVP setting maps directly to an existing key in `packages/contracts/src/settings.ts`:

| Field | Existing type | Used by presets |
| --- | --- | --- |
| `chatWidth` | `"comfortable" \| "wide" \| "full"` | `focus` → `"full"`, others → `"comfortable"` |
| `htmlPreviewWidth` | `"chat" \| "wide" \| "full"` | `stream` → `"wide"` |
| `boringSidebarEnabled` | `boolean` | `review` → `true` |
| `sidebarWorkingShelfEnabled` | `boolean` | `review` → `true`, `focus` → `false` |
| `proactivePanelsEnabled` | `boolean` | `review` → `true`, `focus` → `false` |
| `foldBackgroundUpdates` | `boolean` | `focus` → `true`, `stream` → `true` |
| `broadcastMode` | `boolean` | `stream` → `true`, others → `false` |
| `effortDisplay` | `"label" \| "bars"` | `focus` → `"bars"` |
| `appearanceContrast` | `number` | `stream` → optional future bump |
| `panelAnimationDurationMs` | `number` | `focus` → `0` |
| `wordWrap` | `boolean` | user toggle |

### Safety & rollback invariants
- **Minimal snapshots:** Each undo entry stores *only the previous values of the keys actually modified* by the action (`computeSettingsDiff`). Unrelated settings the user edits later are never clobbered on Undo.
- **No-op suppression:** Applying a preset that already matches current values does not push a duplicate undo entry.
- **Bounded undo stack:** Capped at 20 entries in ephemeral client memory.
- **Safe template expansion:** Plain string replacement for allowlisted variables (`branch`, `pr`, `selection`) — no `eval`, no arbitrary expressions, missing variables render empty.
- **Context hygiene:** Panel state lives strictly in client memory (`powerToysStore.ts`), never in thread messages.

## 5. Architecture

```text
User types /power-toys [arg]
        │
        ▼
composerRunsDraftLocally()   ← never hits provider, works mid-turn
        │
        ▼
parsePowerToysCommand()      ← overlay/packages/client-runtime/src/powerToys.ts
        │
        ├─ open/tab/close ──► powerToysStore (ephemeral UI state)
        ├─ preset/reset ────► computeSettingsDiff() → pushUndo() → updateClientSettings()
        ├─ undo ────────────► popUndo() → updateClientSettings(previousValues)
        └─ template click ──► resolveTemplate() → insert into composer draft (no auto-send)
```

## 6. Upstreaming Checklist (Post-Approval)

1. **Contracts:** Promote types in `powerToys.ts` to Effect Schemas in `packages/contracts/src/powerToys.ts` if packs become persisted/shared.
2. **Client parity:** Reuse `packages/client-runtime/src/powerToys.ts` from `apps/mobile` and `apps/mobile-nitro` (render as a compact sheet/strip above the mobile composer).
3. **i18n:** Wrap visible labels with `gt-react`, run `vp run i18n:generate` in affected apps and `vp run i18n:check` at root.
4. **Tests:** Move `powerToys.test.ts` into `packages/client-runtime/src/` and add a focused browser check for `/power-toys` send interception + Escape dismiss.
5. **Optional v2/v3:**
   - **v2:** Command macros (chains of `STATIC_KEYBINDING_COMMANDS`), user-defined presets/templates persisted locally or in `~/.t3/userdata/power-toys/`.
   - **v3:** Server-synced declarative packs, optional `t3.json` defaults, MCP authoring tool, default right-panel tabs per thread kind, and a visual `data-slot` inspector.
