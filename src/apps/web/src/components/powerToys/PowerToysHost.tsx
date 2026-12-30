import type {
  PowerToysSettingsPatch,
  PowerToysTemplateContext,
} from "@t3tools/client-runtime/power-toys";
import { updateClientSettings, useClientSettings } from "../../hooks/useSettings";
import { PowerToysPanel } from "./PowerToysPanel";
import { usePowerToysState } from "./powerToysStore";

export interface PowerToysHostProps {
  readonly onInsertTemplate: (prompt: string) => void;
  readonly context?: PowerToysTemplateContext;
}

function updatePowerToysSettings(patch: PowerToysSettingsPatch): Promise<void> {
  return updateClientSettings(patch);
}

function PowerToysPanelConnected(props: PowerToysHostProps) {
  const settings = useClientSettings();
  return (
    <PowerToysPanel
      settings={settings}
      updateSettings={updatePowerToysSettings}
      onInsertTemplate={props.onInsertTemplate}
      {...(props.context ? { context: props.context } : {})}
    />
  );
}

/**
 * Only subscribes to client settings while `/power-toys` is open so ChatView
 * incurs zero extra re-renders during normal thread usage.
 */
export function PowerToysHost(props: PowerToysHostProps) {
  const state = usePowerToysState();
  if (!state.open) return null;
  return <PowerToysPanelConnected {...props} />;
}
