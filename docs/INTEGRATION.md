# Integrating the Overlay into a Custom-Frontend Fork

This guide wires the `/power-toys` MVP into a forked checkout of the upstream source code with minimal rebase surface (5 small edits, all logic in isolated new files).

> **Important:** Per the upstream trademark policy, if you publish a fork or build, replace official branding/icons with your own and clearly state that the project is unofficial. Keep any fork-only branding edits in a single commit at the tip of your branch so you can drop it cleanly if upstreaming.

## 1. Create a fork branch matching your Desktop version

```bash
# In your forked checkout:
git fetch upstream --tags
git checkout -b power-toys v0.1.19-nightly.20261230.7019
```

## 2. Copy the isolated overlay files

Copy `overlay/` from this repo into the root of your fork:

- `overlay/packages/client-runtime/src/powerToys.ts` → `packages/client-runtime/src/powerToys.ts`
- `overlay/packages/client-runtime/src/powerToys.test.ts` → `packages/client-runtime/src/powerToys.test.ts`
- `overlay/apps/web/src/components/powerToys/powerToysStore.ts` → `apps/web/src/components/powerToys/powerToysStore.ts`
- `overlay/apps/web/src/components/powerToys/PowerToysPanel.tsx` → `apps/web/src/components/powerToys/PowerToysPanel.tsx`

## 3. Apply the 5 minimal hooks

Line numbers match baseline commit `b5cff56b`.

### Hook 1 — `packages/client-runtime/src/state/composerDispatch.ts` (~lines 69–89)
Add `readonly powerToys?: boolean;` to `composerRunsDraftLocally` input and import `parsePowerToysCommand` from `../powerToys.ts`:

```ts
if (input.powerToys && parsePowerToysCommand(commandText) !== null) return true;
```

### Hook 2 — `apps/web/src/components/chat/useComposerMenuItems.ts` (~lines 285–300)
Add `/power-toys` next to `/wrapped` in `builtInSlashCommandItems`:

```ts
{
  id: "slash:power-toys",
  type: "slash-command",
  command: "power-toys",
  label: "/power-toys",
  description: "Open Power Toys presets, layout toggles, and templates",
},
```

### Hook 3 — `apps/web/src/components/chat/ChatComposer.tsx` (~lines 2752–2762)
Right next to `if (item.command === "wrapped")`:

```ts
if (item.command === "power-toys") {
  const applied = applyPromptReplacement(trigger.rangeStart, trigger.rangeEnd, "", {
    expectedText: snapshot.value.slice(trigger.rangeStart, trigger.rangeEnd),
    focusEditorAfterReplace: false,
  });
  if (applied) {
    setComposerHighlightedItemId(null);
    togglePowerToys();
  }
  return;
}
```

### Hook 4 — `apps/web/src/components/chat/ChatComposer.tsx` (~line 3590) & `useComposerSend.ts` (~lines 497–525)
- Pass `powerToys: true` into `composerRunsDraftLocally({ ... })`.
- In `useComposerSend.ts`, intercept `const ptCommand = parsePowerToysCommand(promptAtSend)` before sending: execute `dispatchPowerToysCommand(ptCommand, ...)`, clear the draft, and `return` early so nothing hits the agent.

### Hook 5 — `apps/web/src/components/ChatView.tsx` (~line 4555)
Render `<PowerToysPanel />` directly above `<ChatComposer />`:

```tsx
<PowerToysPanel
  settings={clientSettings}
  updateSettings={updateClientSettings}
  onInsertTemplate={(text) => {
    setComposerDraftPrompt(composerDraftTarget, text);
    composerRef.current?.resetCursorState({ prompt: text });
  }}
  context={{
    branch: currentBranch ?? undefined,
    pr: linkedPullRequestNumber ? `#${linkedPullRequestNumber}` : undefined,
  }}
/>
```

## 4. Load it in Desktop

```bash
vp i
cd apps/web && vp build --watch
```

In Desktop: **View → Use Custom Frontend…** → select `apps/web/dist` → **Trust and Use**.  
To recover at any time: **View → Restore Bundled Frontend**.

## 5. Rebasing on a new upstream release

```bash
git fetch upstream --tags
git rebase <new-v-tag>
```

Because the logic and UI live in new files, rebase conflicts are limited to the ~5 tiny hooks above.
