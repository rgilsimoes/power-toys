import { msg, type Msg } from "gt-i18n";
import type { ClientSettings } from "@t3tools/contracts/settings";

/**
 * Framework-free core for the in-thread `/power-toys` MVP.
 *
 * All settings keys mirror existing `ClientSettings` fields from
 * `packages/contracts/src/settings.ts` so v1 requires zero server or RPC changes.
 */

export type PowerToysChatWidth = ClientSettings["chatWidth"];
export type PowerToysHtmlPreviewWidth = ClientSettings["htmlPreviewWidth"];
export type PowerToysEffortDisplay = ClientSettings["effortDisplay"];

export type PowerToysSettings = Pick<
  ClientSettings,
  | "chatWidth"
  | "htmlPreviewWidth"
  | "boringSidebarEnabled"
  | "sidebarWorkingShelfEnabled"
  | "proactivePanelsEnabled"
  | "foldBackgroundUpdates"
  | "broadcastMode"
  | "effortDisplay"
  | "panelAnimationDurationMs"
  | "wordWrap"
  | "sidebarRowLayout"
>;

export type PowerToysSettingsPatch = Partial<PowerToysSettings>;
export type PowerToysTab = "presets" | "layout" | "templates" | "maintenance";
export type PowerToysPresetId = "review" | "focus" | "stream" | "compact-sidebar";

export interface PowerToysPreset {
  readonly id: PowerToysPresetId;
  readonly name: string | Msg;
  readonly description: string | Msg;
  readonly aliases: ReadonlyArray<string>;
  readonly patch: PowerToysSettingsPatch;
}

export interface PowerToysTemplate {
  readonly id: string;
  readonly command: string;
  readonly description: string | Msg;
  readonly prompt: string;
}

export interface PowerToysTemplateContext {
  readonly branch?: string;
  readonly pr?: string;
  readonly selection?: string;
}

export interface PowerToysSnapshot {
  readonly label: string | Msg;
  readonly previous: PowerToysSettingsPatch;
  readonly previousPresetId: PowerToysPresetId | "custom" | null;
}

export interface PowerToysState {
  readonly open: boolean;
  readonly tab: PowerToysTab;
  readonly activePresetId: PowerToysPresetId | "custom" | null;
  readonly undoStack: ReadonlyArray<PowerToysSnapshot>;
}

export type PowerToysCommand =
  | { readonly kind: "toggle" }
  | { readonly kind: "close" }
  | { readonly kind: "open"; readonly tab: PowerToysTab }
  | { readonly kind: "preset"; readonly presetId: PowerToysPresetId }
  | { readonly kind: "undo" }
  | { readonly kind: "reset" };

export const MAX_POWER_TOYS_UNDO_STACK = 20;

export const DEFAULT_POWER_TOYS_SETTINGS: PowerToysSettings = {
  chatWidth: "comfortable",
  htmlPreviewWidth: "chat",
  boringSidebarEnabled: false,
  sidebarWorkingShelfEnabled: true,
  proactivePanelsEnabled: false,
  foldBackgroundUpdates: false,
  broadcastMode: false,
  effortDisplay: "label",
  panelAnimationDurationMs: 0,
  wordWrap: true,
};

export const BUILT_IN_POWER_TOYS_PRESETS: ReadonlyArray<PowerToysPreset> = [
  {
    id: "review",
    name: msg("PR Review"),
    description: msg("Group sidebar by project, keep Working shelf and proactive panels on."),
    aliases: ["pr", "pr-review"],
    patch: {
      chatWidth: "comfortable",
      boringSidebarEnabled: true,
      sidebarWorkingShelfEnabled: true,
      proactivePanelsEnabled: true,
      broadcastMode: false,
    },
  },
  {
    id: "focus",
    name: msg("Deep Focus"),
    description: msg("Full-width chat, fold background updates, zero panel animations."),
    aliases: ["deep-focus", "minimal"],
    patch: {
      chatWidth: "full",
      sidebarWorkingShelfEnabled: false,
      proactivePanelsEnabled: false,
      foldBackgroundUpdates: true,
      effortDisplay: "bars",
      panelAnimationDurationMs: 0,
      broadcastMode: false,
    },
  },
  {
    id: "stream",
    name: msg("Pair / Stream"),
    description: msg("Enable Broadcast Mode redaction, widen HTML previews, fold noise."),
    aliases: ["pair", "broadcast", "share"],
    patch: {
      chatWidth: "comfortable",
      htmlPreviewWidth: "wide",
      foldBackgroundUpdates: true,
      broadcastMode: true,
    },
  },
  {
    id: "compact-sidebar",
    name: msg("Compact Sidebar"),
    description: msg("Fit thread rows onto single lines, truncate long titles, align provider marks on the right."),
    aliases: ["compact", "sidebar-compact"],
    patch: {
      sidebarRowLayout: {
        id: "compact-sidebar",
        top: ["projectIcon", "projectName", "spacer", "time"],
        middle: ["title:truncate"],
        bottom: [
          "environment:compact",
          "spacer",
          "agents",
        ],
        hidden: ["branch", "terminals", "pullRequest", "issues", "subagents"],
        keep: ["middle", "bottom"],
      },
    },
  },
];

export const BUILT_IN_POWER_TOYS_TEMPLATES: ReadonlyArray<PowerToysTemplate> = [
  {
    id: "review-pr",
    command: "/review-pr",
    description: msg("Review current PR for bugs, types, and client parity"),
    prompt: "Review {{pr}} on {{branch}} for edge cases, type safety, and client parity.",
  },
  {
    id: "diff-summary",
    command: "/diff-summary",
    description: msg("Summarize current branch changes concisely"),
    prompt: "Summarize the changes on {{branch}} in 5 crisp bullets and flag any risky edits.",
  },
  {
    id: "explain-selection",
    command: "/explain-selection",
    description: msg("Explain the selected snippet clearly"),
    prompt: "Explain what this does and point out subtle gotchas:\n\n{{selection}}",
  },
];

export function createInitialPowerToysState(): PowerToysState {
  return {
    open: false,
    tab: "presets",
    activePresetId: null,
    undoStack: [],
  };
}

export function findPowerToysPreset(idOrAlias: string): PowerToysPreset | undefined {
  const normalized = idOrAlias.trim().toLowerCase();
  return BUILT_IN_POWER_TOYS_PRESETS.find(
    (preset) => preset.id === normalized || preset.aliases.includes(normalized),
  );
}

/**
 * Parse a local `/power-toys [arg]` composer command.
 * Returns `null` when the text is not a Power Toys command so normal messages pass through.
 */
export function parsePowerToysCommand(text: string): PowerToysCommand | null {
  const trimmed = text.trim();
  const match = /^\/power-toys(?:\s+(\S+))?\s*$/i.exec(trimmed);
  if (!match) return null;

  const arg = match[1]?.toLowerCase();
  if (!arg) return { kind: "toggle" };
  if (arg === "close" || arg === "hide") return { kind: "close" };
  if (arg === "undo" || arg === "revert") return { kind: "undo" };
  if (arg === "reset" || arg === "default") return { kind: "reset" };
  if (arg === "presets" || arg === "layout" || arg === "templates" || arg === "maintenance") {
    return { kind: "open", tab: arg };
  }

  const preset = findPowerToysPreset(arg);
  if (preset) return { kind: "preset", presetId: preset.id };

  // Unknown subcommand still opens the panel locally instead of leaking to the agent.
  return { kind: "open", tab: "presets" };
}

/**
 * Compute the minimal patch to apply and the exact prior values needed to revert only changed keys.
 */
export function computeSettingsDiff(
  current: PowerToysSettings,
  desired: PowerToysSettingsPatch,
): { readonly apply: PowerToysSettingsPatch; readonly previous: PowerToysSettingsPatch } {
  const apply: Record<string, unknown> = {};
  const previous: Record<string, unknown> = {};

  for (const key of Object.keys(desired) as Array<keyof PowerToysSettings>) {
    const nextValue = desired[key];
    if (nextValue === undefined) continue;
    if (!Object.is(current[key], nextValue)) {
      apply[key] = nextValue;
      previous[key] = current[key];
    }
  }

  return {
    apply: apply as PowerToysSettingsPatch,
    previous: previous as PowerToysSettingsPatch,
  };
}

export function isEmptyPatch(patch: PowerToysSettingsPatch): boolean {
  return Object.keys(patch).length === 0;
}

function pushSnapshot(
  stack: ReadonlyArray<PowerToysSnapshot>,
  snapshot: PowerToysSnapshot,
): ReadonlyArray<PowerToysSnapshot> {
  const next = [...stack, snapshot];
  return next.length > MAX_POWER_TOYS_UNDO_STACK
    ? next.slice(next.length - MAX_POWER_TOYS_UNDO_STACK)
    : next;
}

export function openPowerToys(state: PowerToysState, tab?: PowerToysTab): PowerToysState {
  return {
    ...state,
    open: true,
    tab: tab ?? state.tab,
  };
}

export function closePowerToys(state: PowerToysState): PowerToysState {
  return { ...state, open: false };
}

export function togglePowerToys(state: PowerToysState): PowerToysState {
  return { ...state, open: !state.open };
}

export function setPowerToysTab(state: PowerToysState, tab: PowerToysTab): PowerToysState {
  return { ...state, tab };
}

export interface PowerToysApplyResult {
  readonly state: PowerToysState;
  readonly patch: PowerToysSettingsPatch;
}

export function applyPowerToysPreset(
  state: PowerToysState,
  currentSettings: PowerToysSettings,
  presetId: PowerToysPresetId,
): PowerToysApplyResult {
  const preset = findPowerToysPreset(presetId);
  if (!preset) return { state, patch: {} };

  const diff = computeSettingsDiff(currentSettings, preset.patch);
  if (isEmptyPatch(diff.apply)) {
    return {
      state: { ...state, activePresetId: preset.id },
      patch: {},
    };
  }

  return {
    state: {
      ...state,
      activePresetId: preset.id,
      undoStack: pushSnapshot(state.undoStack, {
        label: preset.name,
        previous: diff.previous,
        previousPresetId: state.activePresetId,
      }),
    },
    patch: diff.apply,
  };
}

export function applyPowerToysPatch(
  state: PowerToysState,
  currentSettings: PowerToysSettings,
  desired: PowerToysSettingsPatch,
  label: string | Msg = msg("Layout tweak"),
): PowerToysApplyResult {
  const diff = computeSettingsDiff(currentSettings, desired);
  if (isEmptyPatch(diff.apply)) return { state, patch: {} };

  return {
    state: {
      ...state,
      activePresetId: "custom",
      undoStack: pushSnapshot(state.undoStack, {
        label,
        previous: diff.previous,
        previousPresetId: state.activePresetId,
      }),
    },
    patch: diff.apply,
  };
}

export function resetPowerToysSettings(
  state: PowerToysState,
  currentSettings: PowerToysSettings,
): PowerToysApplyResult {
  const diff = computeSettingsDiff(currentSettings, DEFAULT_POWER_TOYS_SETTINGS);
  if (isEmptyPatch(diff.apply)) {
    return {
      state: { ...state, activePresetId: null },
      patch: {},
    };
  }

  return {
    state: {
      ...state,
      activePresetId: null,
      undoStack: pushSnapshot(state.undoStack, {
        label: msg("Reset defaults"),
        previous: diff.previous,
        previousPresetId: state.activePresetId,
      }),
    },
    patch: diff.apply,
  };
}

export function undoPowerToys(state: PowerToysState): PowerToysApplyResult {
  if (state.undoStack.length === 0) return { state, patch: {} };
  const last = state.undoStack[state.undoStack.length - 1]!;
  return {
    state: {
      ...state,
      activePresetId: last.previousPresetId,
      undoStack: state.undoStack.slice(0, -1),
    },
    patch: last.previous,
  };
}

/**
 * Safe plain-text template expansion. Only allowlisted placeholders are replaced;
 * missing values render empty and no code is ever evaluated.
 */
export function resolvePowerToysTemplate(
  template: Pick<PowerToysTemplate, "prompt">,
  context: PowerToysTemplateContext,
): string {
  const values: Readonly<Record<string, string>> = {
    branch: context.branch ?? "",
    pr: context.pr ?? "",
    selection: context.selection ?? "",
  };
  return template.prompt
    .replaceAll(/\{\{(branch|pr|selection)\}\}/g, (_match, key: string) => values[key] ?? "")
    .replaceAll(/[ \t]{2,}/g, " ")
    .trim();
}
