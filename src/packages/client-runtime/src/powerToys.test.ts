import { describe, expect, it } from "vite-plus/test";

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
import { composerRunsDraftLocally } from "./state/composerDispatch.ts";

describe("parsePowerToysCommand", () => {
  it("ignores normal messages and unrelated slash commands", () => {
    expect(parsePowerToysCommand("fix the bug")).toBeNull();
    expect(parsePowerToysCommand("/side why?")).toBeNull();
    expect(parsePowerToysCommand("/power-tools")).toBeNull();
  });

  it("parses bare command, tabs, presets, aliases, undo, reset, and close", () => {
    expect(parsePowerToysCommand("/power-toys")).toEqual({ kind: "toggle" });
    expect(parsePowerToysCommand("  /POWER-TOYS  ")).toEqual({ kind: "toggle" });
    expect(parsePowerToysCommand("/power-toys layout")).toEqual({ kind: "open", tab: "layout" });
    expect(parsePowerToysCommand("/power-toys templates")).toEqual({
      kind: "open",
      tab: "templates",
    });
    expect(parsePowerToysCommand("/power-toys maintenance")).toEqual({
      kind: "open",
      tab: "maintenance",
    });
    expect(parsePowerToysCommand("/power-toys focus")).toEqual({
      kind: "preset",
      presetId: "focus",
    });
    expect(parsePowerToysCommand("/power-toys pr")).toEqual({
      kind: "preset",
      presetId: "review",
    });
    expect(parsePowerToysCommand("/power-toys broadcast")).toEqual({
      kind: "preset",
      presetId: "stream",
    });
    expect(parsePowerToysCommand("/power-toys undo")).toEqual({ kind: "undo" });
    expect(parsePowerToysCommand("/power-toys reset")).toEqual({ kind: "reset" });
    expect(parsePowerToysCommand("/power-toys close")).toEqual({ kind: "close" });
  });

  it("falls back to opening presets for unknown subcommands", () => {
    expect(parsePowerToysCommand("/power-toys unknown")).toEqual({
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
    expect(diff.apply).toEqual({ broadcastMode: true });
    expect(diff.previous).toEqual({ broadcastMode: false });
  });

  it("applies preset, suppresses no-op re-apply, and reverts only touched keys", () => {
    const s0 = createInitialPowerToysState();
    const applied = applyPowerToysPreset(s0, DEFAULT_POWER_TOYS_SETTINGS, "stream");
    expect(applied.state.activePresetId).toBe("stream");
    expect(applied.state.undoStack).toHaveLength(1);
    expect(applied.patch.broadcastMode).toBe(true);

    const settingsAfterStream: PowerToysSettings = {
      ...DEFAULT_POWER_TOYS_SETTINGS,
      ...applied.patch,
    };

    // Re-applying the same preset does not create a duplicate undo entry.
    const noop = applyPowerToysPreset(applied.state, settingsAfterStream, "stream");
    expect(noop.patch).toEqual({});
    expect(noop.state.undoStack).toHaveLength(1);

    // User manually changes an unrelated key; undo must not revert wordWrap.
    const reverted = undoPowerToys(noop.state);
    expect(reverted.state.activePresetId).toBeNull();
    expect(reverted.state.undoStack).toHaveLength(0);
    expect(reverted.patch.broadcastMode).toBe(false);
    expect("wordWrap" in reverted.patch).toBe(false);
  });

  it("marks manual layout tweaks as custom and bounds the undo stack", () => {
    let state = createInitialPowerToysState();
    const settings: PowerToysSettings = { ...DEFAULT_POWER_TOYS_SETTINGS };

    for (let i = 0; i < MAX_POWER_TOYS_UNDO_STACK + 5; i += 1) {
      const next = applyPowerToysPatch(state, settings, {
        panelAnimationDurationMs: i * 10,
      });
      state = next.state;
      Object.assign(settings, next.patch);
    }

    expect(state.activePresetId).toBe("custom");
    expect(state.undoStack).toHaveLength(MAX_POWER_TOYS_UNDO_STACK);

    const reset = resetPowerToysSettings(state, settings);
    expect(reset.state.activePresetId).toBeNull();
    expect(reset.patch.panelAnimationDurationMs).toBe(0);
  });
});

describe("resolvePowerToysTemplate", () => {
  it("expands allowlisted placeholders safely and leaves missing ones blank", () => {
    const review = BUILT_IN_POWER_TOYS_TEMPLATES.find((t) => t.id === "review-pr")!;
    expect(resolvePowerToysTemplate(review, { branch: "feat/auth", pr: "#482" })).toBe(
      "Review #482 on feat/auth for edge cases, type safety, and client parity.",
    );
    expect(resolvePowerToysTemplate(review, {})).toBe(
      "Review on for edge cases, type safety, and client parity.",
    );
  });
});

it("runs Power Toys commands locally when enabled for a text-only draft", () => {
  const draft = {
    holdsOnlyText: true,
    sideChat: true,
    usageLimits: true,
    codexFeedback: true,
    freshSession: true,
    fork: true,
  };
  expect(composerRunsDraftLocally({ ...draft, text: "/power-toys" })).toBe(false);
  expect(composerRunsDraftLocally({ ...draft, powerToys: true, text: "/power-toys" })).toBe(true);
  expect(composerRunsDraftLocally({ ...draft, powerToys: true, text: "/power-toys focus" })).toBe(
    true,
  );
  expect(
    composerRunsDraftLocally({
      ...draft,
      powerToys: true,
      holdsOnlyText: false,
      text: "/power-toys",
    }),
  ).toBe(false);
});
