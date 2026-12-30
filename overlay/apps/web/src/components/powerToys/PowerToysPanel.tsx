import { useEffect } from "react";
import {
  BUILT_IN_POWER_TOYS_PRESETS,
  BUILT_IN_POWER_TOYS_TEMPLATES,
  resolvePowerToysTemplate,
  type PowerToysSettings,
  type PowerToysSettingsPatch,
  type PowerToysTab,
  type PowerToysTemplateContext,
} from "@t3tools/client-runtime/powerToys";

import {
  closePowerToysPanel,
  runPowerToysPatch,
  runPowerToysPreset,
  runPowerToysReset,
  runPowerToysUndo,
  selectPowerToysTab,
  usePowerToysState,
} from "./powerToysStore";

export interface PowerToysPanelProps {
  readonly settings: PowerToysSettings;
  readonly updateSettings: (patch: PowerToysSettingsPatch) => Promise<void> | void;
  readonly onInsertTemplate: (prompt: string) => void;
  readonly context?: PowerToysTemplateContext;
}

const TABS: ReadonlyArray<{ readonly id: PowerToysTab; readonly label: string }> = [
  { id: "presets", label: "Presets" },
  { id: "layout", label: "Layout" },
  { id: "templates", label: "Templates" },
];

const BOOLEAN_TOGGLES: ReadonlyArray<{
  readonly key: keyof Pick<
    PowerToysSettings,
    | "boringSidebarEnabled"
    | "sidebarWorkingShelfEnabled"
    | "proactivePanelsEnabled"
    | "foldBackgroundUpdates"
    | "broadcastMode"
    | "wordWrap"
  >;
  readonly label: string;
}> = [
  { key: "boringSidebarEnabled", label: "Group sidebar by project" },
  { key: "sidebarWorkingShelfEnabled", label: "Working section" },
  { key: "proactivePanelsEnabled", label: "Proactive panels" },
  { key: "foldBackgroundUpdates", label: "Fold background updates" },
  { key: "broadcastMode", label: "Broadcast mode" },
  { key: "wordWrap", label: "Word wrap" },
];

/**
 * Docked above-composer panel rendered when the user invokes `/power-toys`.
 * Returns `null` while closed so there is zero idle render or listener cost.
 */
export function PowerToysPanel(props: PowerToysPanelProps) {
  const state = usePowerToysState();

  // Escape dismisses the panel only while open.
  useEffect(() => {
    if (!state.open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      event.preventDefault();
      closePowerToysPanel();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [state.open]);

  if (!state.open) return null;

  const canUndo = state.undoStack.length > 0;
  const lastUndoLabel = canUndo
    ? state.undoStack[state.undoStack.length - 1]?.label
    : undefined;

  return (
    <section
      aria-label="Power Toys"
      data-slot="power-toys-panel"
      className="mx-auto mb-2 w-full max-w-3xl rounded-xl border border-border bg-card p-3 text-card-foreground shadow-sm"
    >
      <header className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="font-mono text-xs font-semibold">/power-toys</span>
          <span className="rounded-full border border-border bg-muted px-2 py-0.5 text-[10px] font-medium text-muted-foreground">
            local only · 0 tokens
          </span>
          {state.activePresetId ? (
            <span className="font-mono text-[10px] text-muted-foreground">
              {state.activePresetId}
            </span>
          ) : null}
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={!canUndo}
            title={lastUndoLabel ? `Undo: ${lastUndoLabel}` : "Nothing to undo"}
            onClick={() => void runPowerToysUndo(props.updateSettings)}
            className="rounded-md border border-dashed border-border bg-muted px-2 py-0.5 text-[11px] font-medium disabled:opacity-40"
          >
            Undo
          </button>
          <button
            type="button"
            onClick={() => void runPowerToysReset(props.settings, props.updateSettings)}
            className="rounded-md border border-border bg-muted px-2 py-0.5 text-[11px] font-medium"
          >
            Reset
          </button>
          <button
            type="button"
            aria-label="Close Power Toys"
            onClick={closePowerToysPanel}
            className="rounded-md border border-border bg-muted px-2 py-0.5 text-[11px] font-medium"
          >
            Esc
          </button>
        </div>
      </header>

      <div
        role="tablist"
        aria-label="Power Toys sections"
        className="mb-2.5 flex gap-1 border-b border-border pb-2"
      >
        {TABS.map((tab) => {
          const active = state.tab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => selectPowerToysTab(tab.id)}
              className={
                active
                  ? "rounded-md border border-border bg-muted px-2.5 py-1 text-xs font-semibold text-foreground"
                  : "rounded-md border border-transparent px-2.5 py-1 text-xs font-medium text-muted-foreground hover:text-foreground"
              }
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {state.tab === "presets" ? (
        <div className="grid gap-2 sm:grid-cols-3">
          {BUILT_IN_POWER_TOYS_PRESETS.map((preset) => {
            const active = state.activePresetId === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                aria-pressed={active}
                onClick={() =>
                  void runPowerToysPreset(preset.id, props.settings, props.updateSettings)
                }
                className={
                  active
                    ? "flex flex-col gap-0.5 rounded-lg border border-ring bg-muted p-2.5 text-left"
                    : "flex flex-col gap-0.5 rounded-lg border border-border bg-muted/50 p-2.5 text-left hover:bg-muted"
                }
              >
                <span className="text-xs font-semibold">{preset.name}</span>
                <span className="text-[11px] leading-snug text-muted-foreground">
                  {preset.description}
                </span>
              </button>
            );
          })}
        </div>
      ) : null}

      {state.tab === "layout" ? (
        <div className="flex flex-col gap-2">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-border bg-muted/50 px-2.5 py-1.5 text-xs">
            <span>Chat width</span>
            <div className="flex gap-1">
              {(["comfortable", "wide", "full"] as const).map((width) => (
                <button
                  key={width}
                  type="button"
                  aria-pressed={props.settings.chatWidth === width}
                  onClick={() =>
                    void runPowerToysPatch(
                      { chatWidth: width },
                      props.settings,
                      props.updateSettings,
                      `Chat width: ${width}`,
                    )
                  }
                  className={
                    props.settings.chatWidth === width
                      ? "rounded border border-ring bg-card px-2 py-0.5 font-mono text-[10px] font-semibold"
                      : "rounded border border-border bg-card/60 px-2 py-0.5 font-mono text-[10px] text-muted-foreground"
                  }
                >
                  {width}
                </button>
              ))}
            </div>
          </div>

          <div className="grid gap-1.5 sm:grid-cols-2">
            {BOOLEAN_TOGGLES.map((toggle) => {
              const checked = props.settings[toggle.key];
              return (
                <button
                  key={toggle.key}
                  type="button"
                  aria-pressed={checked}
                  onClick={() =>
                    void runPowerToysPatch(
                      { [toggle.key]: !checked },
                      props.settings,
                      props.updateSettings,
                      toggle.label,
                    )
                  }
                  className="flex items-center justify-between gap-2 rounded-md border border-border bg-muted/50 px-2.5 py-1.5 text-left text-xs hover:bg-muted"
                >
                  <span>{toggle.label}</span>
                  <span
                    className={
                      checked
                        ? "font-mono text-[10px] font-semibold text-foreground"
                        : "font-mono text-[10px] text-muted-foreground"
                    }
                  >
                    {checked ? "ON" : "OFF"}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      ) : null}

      {state.tab === "templates" ? (
        <div className="flex flex-col gap-1.5">
          {BUILT_IN_POWER_TOYS_TEMPLATES.map((template) => (
            <button
              key={template.id}
              type="button"
              onClick={() => {
                props.onInsertTemplate(resolvePowerToysTemplate(template, props.context ?? {}));
                closePowerToysPanel();
              }}
              className="flex items-center justify-between gap-3 rounded-md border border-border bg-muted/50 px-2.5 py-2 text-left hover:bg-muted"
            >
              <span className="font-mono text-xs font-semibold">{template.command}</span>
              <span className="text-[11px] text-muted-foreground">{template.description}</span>
            </button>
          ))}
        </div>
      ) : null}
    </section>
  );
}
