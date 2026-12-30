import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  BUILT_IN_POWER_TOYS_TEMPLATES,
  DEFAULT_POWER_TOYS_SETTINGS,
  MAX_POWER_TOYS_UNDO_STACK,
  applyPowerToysPatch,
  applyPowerToysPreset,
  computeSettingsDiff,
  createInitialPowerToysState,
  parsePowerToysCommand,
  resetPowerToysSettings,
  resolvePowerToysTemplate,
  undoPowerToys,
  type PowerToysSettings,
} from "./powerToys.ts";

describe("parsePowerToysCommand", () => {
  it("ignores normal messages and unrelated slash commands", () => {
    assert.equal(parsePowerToysCommand("fix the bug"), null);
    assert.equal(parsePowerToysCommand("/side why?"), null);
    assert.equal(parsePowerToysCommand("/power-tools"), null);
  });

  it("parses bare command, tabs, presets, aliases, undo, reset, and close", () => {
    assert.deepEqual(parsePowerToysCommand("/power-toys"), { kind: "toggle" });
    assert.deepEqual(parsePowerToysCommand("  /POWER-TOYS  "), { kind: "toggle" });
    assert.deepEqual(parsePowerToysCommand("/power-toys layout"), { kind: "open", tab: "layout" });
    assert.deepEqual(parsePowerToysCommand("/power-toys templates"), {
      kind: "open",
      tab: "templates",
    });
    assert.deepEqual(parsePowerToysCommand("/power-toys focus"), {
      kind: "preset",
      presetId: "focus",
    });
    assert.deepEqual(parsePowerToysCommand("/power-toys pr"), {
      kind: "preset",
      presetId: "review",
    });
    assert.deepEqual(parsePowerToysCommand("/power-toys broadcast"), {
      kind: "preset",
      presetId: "stream",
    });
    assert.deepEqual(parsePowerToysCommand("/power-toys undo"), { kind: "undo" });
    assert.deepEqual(parsePowerToysCommand("/power-toys reset"), { kind: "reset" });
    assert.deepEqual(parsePowerToysCommand("/power-toys close"), { kind: "close" });
  });

  it("falls back to opening presets for unknown subcommands", () => {
    assert.deepEqual(parsePowerToysCommand("/power-toys unknown"), {
      kind: "open",
      tab: "presets",
    });
  });
});

describe("computeSettingsDiff & undo stack", () => {
  it("diffs only keys that actually change", () => {
    const diff = computeSettingsDiff(DEFAULT_POWER_TOYS_SETTINGS, {
      chatWidth: "comfortable",
      broadcastMode: true,
    });
    assert.deepEqual(diff.apply, { broadcastMode: true });
    assert.deepEqual(diff.previous, { broadcastMode: false });
  });

  it("applies preset, suppresses no-op re-apply, and reverts only touched keys", () => {
    const s0 = createInitialPowerToysState();
    const applied = applyPowerToysPreset(s0, DEFAULT_POWER_TOYS_SETTINGS, "stream");
    assert.equal(applied.state.activePresetId, "stream");
    assert.equal(applied.state.undoStack.length, 1);
    assert.equal(applied.patch.broadcastMode, true);

    const settingsAfterStream: PowerToysSettings = {
      ...DEFAULT_POWER_TOYS_SETTINGS,
      ...applied.patch,
    };

    // Re-applying the same preset does not create a duplicate undo entry.
    const noop = applyPowerToysPreset(applied.state, settingsAfterStream, "stream");
    assert.deepEqual(noop.patch, {});
    assert.equal(noop.state.undoStack.length, 1);

    // User manually changes an unrelated key; undo must not revert wordWrap.
    const reverted = undoPowerToys(noop.state);
    assert.equal(reverted.state.activePresetId, null);
    assert.equal(reverted.state.undoStack.length, 0);
    assert.equal(reverted.patch.broadcastMode, false);
    assert.equal("wordWrap" in reverted.patch, false);
  });

  it("marks manual layout tweaks as custom and bounds the undo stack", () => {
    let state = createInitialPowerToysState();
    let settings = DEFAULT_POWER_TOYS_SETTINGS;

    for (let i = 0; i < MAX_POWER_TOYS_UNDO_STACK + 5; i += 1) {
      const next = applyPowerToysPatch(state, settings, {
        panelAnimationDurationMs: i * 10,
      });
      state = next.state;
      settings = { ...settings, ...next.patch };
    }

    assert.equal(state.activePresetId, "custom");
    assert.equal(state.undoStack.length, MAX_POWER_TOYS_UNDO_STACK);

    const reset = resetPowerToysSettings(state, settings);
    assert.equal(reset.state.activePresetId, null);
    assert.equal(reset.patch.panelAnimationDurationMs, 0);
  });
});

describe("resolvePowerToysTemplate", () => {
  it("expands allowlisted placeholders safely and leaves missing ones blank", () => {
    const review = BUILT_IN_POWER_TOYS_TEMPLATES.find((t) => t.id === "review-pr")!;
    assert.equal(
      resolvePowerToysTemplate(review, { branch: "feat/auth", pr: "#482" }),
      "Review #482 on feat/auth for edge cases, type safety, and client parity.",
    );
    assert.equal(
      resolvePowerToysTemplate(review, {}),
      "Review on for edge cases, type safety, and client parity.",
    );
  });
});
