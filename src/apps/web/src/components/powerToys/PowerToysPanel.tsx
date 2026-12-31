import { useEffect } from "react";
import { msg, T, useGT, useMessages, type Msg } from "gt-react";
import {
  BUILT_IN_POWER_TOYS_PRESETS,
  BUILT_IN_POWER_TOYS_TEMPLATES,
  resolvePowerToysTemplate,
  type PowerToysSettings,
  type PowerToysSettingsPatch,
  type PowerToysTab,
  type PowerToysTemplateContext,
} from "@t3tools/client-runtime/power-toys";

import {
  closePowerToysPanel,
  runPowerToysPatch,
  runPowerToysPreset,
  runPowerToysReset,
  runPowerToysUndo,
  selectPowerToysTab,
  usePowerToysState,
} from "./powerToysStore";

import { MaintenanceDashboard } from "./MaintenanceDashboard";

export interface PowerToysPanelProps {
  readonly settings: PowerToysSettings;
  readonly updateSettings: (patch: PowerToysSettingsPatch) => Promise<void> | void;
  readonly onInsertTemplate: (prompt: string) => void;
  readonly context?: PowerToysTemplateContext;
}

const TABS: ReadonlyArray<{ readonly id: PowerToysTab; readonly label: string | Msg }> = [
  { id: "presets", label: msg("Presets") },
  { id: "layout", label: msg("Layout") },
  { id: "templates", label: msg("Templates") },
  { id: "maintenance", label: msg("Maintenance") },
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
  readonly label: string | Msg;
}> = [
  { key: "boringSidebarEnabled", label: msg("Group sidebar by project") },
  { key: "sidebarWorkingShelfEnabled", label: msg("Working section") },
  { key: "proactivePanelsEnabled", label: msg("Proactive panels") },
  { key: "foldBackgroundUpdates", label: msg("Fold background updates") },
  { key: "broadcastMode", label: msg("Broadcast mode") },
  { key: "wordWrap", label: msg("Word wrap") },
];

/**
 * Docked above-composer panel rendered when the user invokes `/power-toys`.
 * Returns `null` while closed so there is zero idle render or listener cost.
 */
export function PowerToysPanel(props: PowerToysPanelProps) {
  const state = usePowerToysState();
  const gt = useGT();
  const messages = useMessages();

  // Escape is an external keyboard event, so register it only while the panel is visible.
  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- synchronizes Escape key handling with panel visibility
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

  return (
    <section
      aria-label={gt`Power Toys`}
      data-slot="power-toys-panel"
      className="mx-auto mb-2 w-full max-w-3xl rounded-xl border border-border bg-card p-3 text-card-foreground shadow-sm"
    >
      <header className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="font-mono text-xs font-semibold">/power-toys</span>
          <span className="rounded-full border border-border bg-muted px-2 py-0.5 text-3xs font-medium text-muted-foreground">
            {state.tab === "maintenance" ? <T>0 tokens</T> : <T>Local only · 0 tokens</T>}
          </span>
          {state.activePresetId ? (
            <span className="font-mono text-3xs text-muted-foreground">{state.activePresetId}</span>
          ) : null}
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={!canUndo}
            onClick={() => void runPowerToysUndo(props.updateSettings)}
            className="rounded-md border border-dashed border-border bg-muted px-2 py-0.5 text-2xs font-medium disabled:opacity-40"
          >
            <T>Undo</T>
          </button>
          <button
            type="button"
            onClick={() => void runPowerToysReset(props.settings, props.updateSettings)}
            className="rounded-md border border-border bg-muted px-2 py-0.5 text-2xs font-medium"
          >
            <T>Reset</T>
          </button>
          <button
            type="button"
            aria-label={gt`Close Power Toys`}
            onClick={closePowerToysPanel}
            className="rounded-md border border-border bg-muted px-2 py-0.5 text-2xs font-medium"
          >
            <T>Esc</T>
          </button>
        </div>
      </header>

      <div
        role="tablist"
        aria-label={gt`Power Toys sections`}
        className="mb-2.5 flex flex-wrap gap-1 border-b border-border pb-2"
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
              {messages(tab.label)}
            </button>
          );
        })}
      </div>

      {state.tab === "maintenance" ? <MaintenanceDashboard /> : null}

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
                <span className="text-xs font-semibold">{messages(preset.name)}</span>
                <span className="text-2xs leading-snug text-muted-foreground">
                  {messages(preset.description)}
                </span>
              </button>
            );
          })}
        </div>
      ) : null}

      {state.tab === "layout" ? (
        <div className="flex flex-col gap-2">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-border bg-muted/50 px-2.5 py-1.5 text-xs">
            <span>
              <T>Chat width</T>
            </span>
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
                      gt`Chat width: ${{ width }}`,
                    )
                  }
                  className={
                    props.settings.chatWidth === width
                      ? "rounded border border-ring bg-card px-2 py-0.5 font-mono text-3xs font-semibold"
                      : "rounded border border-border bg-card/60 px-2 py-0.5 font-mono text-3xs text-muted-foreground"
                  }
                >
                  {width}
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-md border border-border bg-muted/50 px-2.5 py-1.5 text-xs">
            <div className="mb-1 font-semibold">
              <T>Sidebar row layout</T>
            </div>
            <div className="text-2xs leading-relaxed text-muted-foreground">
              <T>Arrange thread rows in the sidebar. Use the preset or edit manually.</T>
            </div>
          </div>

          <div className="rounded-md border border-border bg-muted/50 px-2.5 py-2 text-xs">
            <div className="mb-2 font-semibold">
              <T>Compact Sidebar Preset</T>
            </div>
            <div className="text-2xs leading-relaxed text-muted-foreground mb-2">
              <T>Fit thread rows onto single lines, truncate long titles, align provider marks on the right.</T>
            </div>
            <button
              type="button"
              onClick={() => {
                void runPowerToysPreset("compact-sidebar", props.settings, props.updateSettings);
              }}
              className="rounded border border-ring bg-card px-2 py-1 font-mono text-3xs font-semibold hover:bg-card/80"
            >
              <T>Apply Compact Sidebar</T>
            </button>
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
                      messages(toggle.label),
                    )
                  }
                  className="flex items-center justify-between gap-2 rounded-md border border-border bg-muted/50 px-2.5 py-1.5 text-left text-xs hover:bg-muted"
                >
                  <span>{messages(toggle.label)}</span>
                  <span
                    className={
                      checked
                        ? "font-mono text-3xs font-semibold text-foreground"
                        : "font-mono text-3xs text-muted-foreground"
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
              <span className="text-2xs text-muted-foreground">
                {messages(template.description)}
              </span>
            </button>
          ))}
        </div>
      ) : null}
    </section>
  );
}
