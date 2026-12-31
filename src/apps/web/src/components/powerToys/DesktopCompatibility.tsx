import { useState } from "react";
import { createRoot } from "react-dom/client";

import { Button } from "../ui/button";

export async function showPowerToysDesktopCompatibility(targetVersion: string) {
  const bridge = window.desktopBridge;
  if (!bridge) return;

  let timeout: number | undefined;
  const runningVersion = await Promise.race([
    Promise.resolve()
      .then(() => bridge.getUpdateState?.())
      .then((state) => state?.currentVersion?.trim() || null)
      .catch(() => null),
    new Promise<null>((resolve) => {
      timeout = window.setTimeout(() => resolve(null), 3000);
    }),
  ]).finally(() => window.clearTimeout(timeout));

  if (runningVersion === targetVersion) return;

  const container = document.body.appendChild(document.createElement("div"));
  const root = createRoot(container);
  root.render(
    <DesktopCompatibility
      targetVersion={targetVersion}
      runningVersion={runningVersion}
      restore={bridge.restoreBundledFrontend}
      onClose={() => {
        root.unmount();
        container.remove();
      }}
    />,
  );
}

function DesktopCompatibility({
  targetVersion,
  runningVersion,
  restore,
  onClose,
}: {
  targetVersion: string;
  runningVersion: string | null;
  restore: (() => Promise<void>) | undefined;
  onClose: () => void;
}) {
  const [restoring, setRestoring] = useState(false);
  const [restoreFailed, setRestoreFailed] = useState(false);

  async function restoreFrontend() {
    if (!restore) return;
    setRestoring(true);
    setRestoreFailed(false);
    try {
      await restore();
      onClose();
    } catch {
      setRestoreFailed(true);
      setRestoring(false);
    }
  }

  return (
    <dialog
      ref={(dialog) => {
        if (dialog && !dialog.open) dialog.showModal();
      }}
      aria-labelledby="power-toys-compatibility-title"
      aria-describedby="power-toys-compatibility-detail"
      onClose={onClose}
      onCancel={(event) => {
        if (restoring) event.preventDefault();
      }}
      className="fixed inset-0 m-auto w-[calc(100%-2rem)] max-w-lg rounded-xl border border-border bg-background p-6 text-foreground shadow-xl backdrop:bg-black/50"
    >
      <h1 id="power-toys-compatibility-title" className="text-lg font-semibold">
        {runningVersion ? "T3 Code version mismatch" : "T3 Code version unknown"}
      </h1>
      <p id="power-toys-compatibility-detail" className="mt-2 text-sm text-muted-foreground">
        {runningVersion
          ? `This Power Toys build targets T3 Code ${targetVersion}. Desktop is running ${runningVersion}.`
          : `This Power Toys build targets T3 Code ${targetVersion}. The running Desktop version could not be determined.`}
      </p>
      {!restore || restoreFailed ? (
        <p role={restoreFailed ? "alert" : undefined} className="mt-3 text-sm">
          {restoreFailed ? "Could not switch frontends. " : ""}
          In T3 Code, choose <strong>View → Restore Bundled Frontend</strong>.
        </p>
      ) : null}
      <div className="mt-5 flex flex-wrap gap-2">
        {restore ? (
          <Button type="button" disabled={restoring} onClick={() => void restoreFrontend()}>
            {restoring ? "Restoring…" : "Restore bundled frontend"}
          </Button>
        ) : null}
        <Button type="button" variant="outline" disabled={restoring} onClick={onClose}>
          Continue with Power Toys
        </Button>
      </div>
    </dialog>
  );
}
