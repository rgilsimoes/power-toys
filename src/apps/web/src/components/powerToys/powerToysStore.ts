import { useSyncExternalStore } from "react";
import { localSidebarRowLayoutSetAt } from "../../hooks/useDefaultTheme";
import { getClientSettings } from "../../hooks/useSettings";

import {
  applyPowerToysPatch,
  applyPowerToysPreset,
  closePowerToys,
  createInitialPowerToysState,
  openPowerToys,
  resetPowerToysSettings,
  setPowerToysTab,
  togglePowerToys,
  undoPowerToys,
  type PowerToysCommand,
  type PowerToysPresetId,
  type PowerToysSettings,
  type PowerToysSettingsPatch,
  type PowerToysState,
  type PowerToysTab,
} from "@t3tools/client-runtime/power-toys";

/**
 * Ephemeral client-only store for `/power-toys`.
 * Never persisted into thread messages, search, exports, or provider context.
 */
let currentState: PowerToysState = createInitialPowerToysState();
const listeners = new Set<() => void>();

function setState(next: PowerToysState): void {
  if (next === currentState) return;
  currentState = next;
  for (const listener of listeners) listener();
}

export function getPowerToysState(): PowerToysState {
  return currentState;
}

export function subscribePowerToys(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function usePowerToysState(): PowerToysState {
  return useSyncExternalStore(subscribePowerToys, getPowerToysState, getPowerToysState);
}

export function openPowerToysPanel(tab?: PowerToysTab): void {
  setState(openPowerToys(currentState, tab));
}

export function closePowerToysPanel(): void {
  setState(closePowerToys(currentState));
}

export function togglePowerToysPanel(): void {
  setState(togglePowerToys(currentState));
}

export function selectPowerToysTab(tab: PowerToysTab): void {
  setState(setPowerToysTab(currentState, tab));
}

export async function runPowerToysPreset(
  presetId: PowerToysPresetId,
  currentSettings: PowerToysSettings,
  updateSettings: (patch: PowerToysSettingsPatch) => Promise<void> | void,
): Promise<void> {
  const result = applyPowerToysPreset(
    currentState,
    currentSettings,
    presetId,
    localSidebarRowLayoutSetAt(),
  );
  setState(result.state);
  if (Object.keys(result.patch).length > 0) await updateSettings(result.patch);
}

export async function runPowerToysPatch(
  patch: PowerToysSettingsPatch,
  currentSettings: PowerToysSettings,
  updateSettings: (patch: PowerToysSettingsPatch) => Promise<void> | void,
  label?: string,
): Promise<void> {
  const result = applyPowerToysPatch(
    currentState,
    currentSettings,
    patch,
    label,
    localSidebarRowLayoutSetAt(),
  );
  setState(result.state);
  if (Object.keys(result.patch).length > 0) await updateSettings(result.patch);
}

export async function runPowerToysReset(
  currentSettings: PowerToysSettings,
  updateSettings: (patch: PowerToysSettingsPatch) => Promise<void> | void,
): Promise<void> {
  const result = resetPowerToysSettings(
    currentState,
    currentSettings,
    localSidebarRowLayoutSetAt(),
  );
  setState(result.state);
  if (Object.keys(result.patch).length > 0) await updateSettings(result.patch);
}

export async function runPowerToysUndo(
  updateSettings: (patch: PowerToysSettingsPatch) => Promise<void> | void,
): Promise<void> {
  const result = undoPowerToys(currentState, getClientSettings(), localSidebarRowLayoutSetAt());
  setState(result.state);
  if (Object.keys(result.patch).length > 0) await updateSettings(result.patch);
}

export async function dispatchPowerToysCommand(
  command: PowerToysCommand,
  currentSettings: PowerToysSettings,
  updateSettings: (patch: PowerToysSettingsPatch) => Promise<void> | void,
): Promise<void> {
  switch (command.kind) {
    case "toggle":
      togglePowerToysPanel();
      return;
    case "close":
      closePowerToysPanel();
      return;
    case "open":
      openPowerToysPanel(command.tab);
      return;
    case "preset":
      openPowerToysPanel("presets");
      await runPowerToysPreset(command.presetId, currentSettings, updateSettings);
      return;
    case "undo":
      await runPowerToysUndo(updateSettings);
      return;
    case "reset":
      await runPowerToysReset(currentSettings, updateSettings);
      return;
  }
}
