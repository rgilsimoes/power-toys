import { describe, expect, it } from "vite-plus/test";

import {
  BUILT_IN_POWER_TOYS_TEMPLATES,
  COMPACT_SIDEBAR_LAYOUT,
  DEFAULT_POWER_TOYS_SETTINGS,
  MAX_POWER_TOYS_UNDO_STACK,
  applyPowerToysPatch,
  applyPowerToysPreset,
  computeSettingsDiff,
  createInitialPowerToysState,
  isCompactSidebarLayout,
  parsePowerToysCommand,
  resetPowerToysSettings,
  resolvePowerToysTemplate,
  undoPowerToys,
  type PowerToysSettings,
} from "./powerToys.ts";
import { resolveSidebarRowLayout } from "./threadRowLayout.ts";
import { sidebarRowLayoutProblem } from "@t3tools/shared/sidebarRowLayout";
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

const initialEdit = "2026-12-31T12:00:00.000Z";
const appliedAt = "2026-12-31T12:01:00.000Z";
const editedLater = "2026-12-31T12:02:00.000Z";
const undoneAt = "2026-12-31T12:03:00.000Z";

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
    const applied = applyPowerToysPreset(s0, DEFAULT_POWER_TOYS_SETTINGS, "stream", appliedAt);
    expect(applied.state.activePresetId).toBe("stream");
    expect(applied.state.undoStack).toHaveLength(1);
    expect(applied.patch.broadcastMode).toBe(true);

    const settingsAfterStream: PowerToysSettings = {
      ...DEFAULT_POWER_TOYS_SETTINGS,
      ...applied.patch,
    };

    // Re-applying the same preset does not create a duplicate undo entry.
    const noop = applyPowerToysPreset(applied.state, settingsAfterStream, "stream", appliedAt);
    expect(noop.patch).toEqual({});
    expect(noop.state.undoStack).toHaveLength(1);

    // User manually changes an unrelated key; undo must not revert wordWrap.
    const reverted = undoPowerToys(
      noop.state,
      { ...settingsAfterStream, wordWrap: false },
      undoneAt,
    );
    expect(reverted.state.activePresetId).toBeNull();
    expect(reverted.state.undoStack).toHaveLength(0);
    expect(reverted.patch.broadcastMode).toBe(false);
    expect("wordWrap" in reverted.patch).toBe(false);
  });

  it("marks manual layout tweaks as custom and bounds the undo stack", () => {
    let state = createInitialPowerToysState();
    const settings: PowerToysSettings = { ...DEFAULT_POWER_TOYS_SETTINGS };

    for (let i = 0; i < MAX_POWER_TOYS_UNDO_STACK + 5; i += 1) {
      const next = applyPowerToysPatch(
        state,
        settings,
        {
          panelAnimationDurationMs: i * 10,
        },
        undefined,
        appliedAt,
      );
      state = next.state;
      Object.assign(settings, next.patch);
    }

    expect(state.activePresetId).toBe("custom");
    expect(state.undoStack).toHaveLength(MAX_POWER_TOYS_UNDO_STACK);

    const reset = resetPowerToysSettings(state, settings, appliedAt);
    expect(reset.state.activePresetId).toBeNull();
    expect(reset.patch.panelAnimationDurationMs).toBe(0);
  });
});

describe("Compact Sidebar", () => {
  const prior: PowerToysSettings = {
    ...DEFAULT_POWER_TOYS_SETTINGS,
    sidebarRowLayout: { middle: ["title:wrap"], hidden: ["projectIcon", "time"] },
    sidebarRowLayoutSetAt: initialEdit,
    boringSidebarMultilineRows: true,
  };

  it("writes a native single-line layout and restores the exact prior values with a new edit time", () => {
    expect(sidebarRowLayoutProblem(COMPACT_SIDEBAR_LAYOUT)).toBeNull();
    expect(isCompactSidebarLayout(resolveSidebarRowLayout(COMPACT_SIDEBAR_LAYOUT))).toBe(true);
    const applied = applyPowerToysPreset(
      createInitialPowerToysState(),
      prior,
      "compact-sidebar",
      appliedAt,
    );
    expect(applied.patch).toEqual({
      sidebarRowLayout: COMPACT_SIDEBAR_LAYOUT,
      sidebarRowLayoutSetAt: appliedAt,
      boringSidebarMultilineRows: false,
    });
    const roundTrippedLayout = structuredClone(COMPACT_SIDEBAR_LAYOUT);
    const result = undoPowerToys(
      applied.state,
      {
        ...prior,
        ...applied.patch,
        sidebarRowLayout: roundTrippedLayout,
      },
      undoneAt,
    );
    expect(result.patch).toEqual({
      sidebarRowLayout: prior.sidebarRowLayout,
      sidebarRowLayoutSetAt: undoneAt,
      boringSidebarMultilineRows: true,
    });
  });

  it("skips a layout edited since Apply, including edits that recreate the preset", () => {
    const applied = applyPowerToysPreset(
      createInitialPowerToysState(),
      prior,
      "compact-sidebar",
      appliedAt,
    );
    const result = undoPowerToys(
      applied.state,
      {
        ...prior,
        ...applied.patch,
        sidebarRowLayoutSetAt: editedLater,
      },
      undoneAt,
    );
    expect(result.patch).toEqual({ boringSidebarMultilineRows: true });
  });

  it("skips newer changes to density and allows successive Undo after Reset", () => {
    const applied = applyPowerToysPreset(
      createInitialPowerToysState(),
      prior,
      "compact-sidebar",
      appliedAt,
    );
    const afterApply = { ...prior, ...applied.patch };
    expect(
      undoPowerToys(applied.state, { ...afterApply, boringSidebarMultilineRows: true }, undoneAt)
        .patch,
    ).toEqual({ sidebarRowLayout: prior.sidebarRowLayout, sidebarRowLayoutSetAt: undoneAt });

    const reset = resetPowerToysSettings(applied.state, afterApply, editedLater);
    const undoReset = undoPowerToys(reset.state, { ...afterApply, ...reset.patch }, undoneAt);
    const undoApply = undoPowerToys(
      undoReset.state,
      { ...afterApply, ...reset.patch, ...undoReset.patch },
      "2026-12-31T12:04:00.000Z",
    );
    expect(undoApply.patch.sidebarRowLayout).toEqual(prior.sidebarRowLayout);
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
