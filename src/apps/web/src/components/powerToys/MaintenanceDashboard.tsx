import { RegistryContext, useAtomValue } from "@effect/atom-react";
import { summarizeHostStorage } from "@t3tools/client-runtime/host-storage";
import { formatRelativeTimeLabel } from "@t3tools/client-runtime/relative-time";
import type { EnvironmentId } from "@t3tools/contracts/baseSchemas";
import type { StorageCleanupReport } from "@t3tools/contracts/settings";
import { T, useGT, useMessages } from "gt-react";
import { useContext, useState } from "react";
import { useNowMinute } from "../../hooks/useNowMinute";
import { formatBytes } from "../../lib/formatBytes";
import { environmentAtomList, environmentIdsKey } from "../../state/environmentAtomList";
import { useEnvironments } from "../../state/environments";
import { environmentHostPressureAtom } from "../../state/presentation";
import { serverEnvironment } from "../../state/server";
import { useAtomCommand } from "../../state/use-atom-command";
import { Button } from "../ui/button";

const hostResources = environmentAtomList("power-toys:host-resources", (environmentId) =>
  serverEnvironment.liveHostResources({ environmentId, input: {} }),
);
const cleanupReports = environmentAtomList("power-toys:cleanup", (environmentId) =>
  serverEnvironment.storageCleanupReport({ environmentId, input: {} }),
);
const cleanupPermissions = environmentAtomList(
  "power-toys:cleanup-permissions",
  serverEnvironment.runStorageCleanup.permissionAtom,
);
const databaseStorage = environmentAtomList("power-toys:database", (environmentId) =>
  serverEnvironment.databaseStorage({ environmentId, input: {} }),
);

type Filter = "all" | "attention" | "offline";
type CleanupRun =
  | { readonly state: "running" | "failed" }
  | { readonly state: "finished"; readonly report: StorageCleanupReport };

function useMaintenanceEnvironments() {
  const registry = useContext(RegistryContext);
  const { environments, isReady } = useEnvironments();
  const online = environments.filter((environment) => environment.connection.phase === "connected");
  const supported = online.filter(
    (environment) => environment.serverConfig?.environment.capabilities.storageCleanupRun === true,
  );
  const readOnline = environmentIdsKey(online.map(({ environmentId }) => environmentId));
  const readCleanup = environmentIdsKey(supported.map(({ environmentId }) => environmentId));
  const resources = useAtomValue(hostResources(readOnline));
  const reports = useAtomValue(cleanupReports(readCleanup));
  const permissions = useAtomValue(cleanupPermissions(readCleanup));
  const databases = useAtomValue(databaseStorage(readOnline));
  const pressure = useAtomValue(environmentHostPressureAtom);
  const runCleanup = useAtomCommand(serverEnvironment.runStorageCleanup);
  async function cleanup(environmentId: EnvironmentId) {
    const result = await runCleanup({ environmentId, input: {} }).catch(() => null);
    registry.refresh(serverEnvironment.liveHostResources({ environmentId, input: {} }));
    return result?._tag === "Success" ? result.value : null;
  }

  const rows = environments.map((environment) => {
    const { environmentId } = environment;
    const onlineIndex = online.indexOf(environment);
    const cleanupIndex = supported.indexOf(environment);
    const diskReading = resources[onlineIndex];
    const sample = diskReading?._tag === "Success" ? diskReading.value : null;
    const storage = sample ? summarizeHostStorage(sample) : null;
    const disks = (storage?.disks ?? [])
      .filter((disk) => disk.isT3Storage)
      .sort((left, right) => left.freeBytes / left.totalBytes - right.freeBytes / right.totalBytes);
    const disk = disks[0] ?? (storage?.primarySource === "t3" ? storage.primary : null);
    const reportReading = reports[cleanupIndex];
    const report = reportReading?._tag === "Success" ? reportReading.value : null;
    const database = databases[onlineIndex];
    const reclaimable = database?._tag === "Success" ? (database.value?.reclaimableBytes ?? 0) : 0;
    const offline = onlineIndex === -1;
    const lowDisk = !offline && (pressure.get(environmentId)?.disk ?? "none") !== "none";
    return {
      environmentId,
      label: environment.label,
      offline,
      lowDisk,
      sampledAt: sample?.sampledAt,
      loadingDisk: diskReading?._tag === "Initial",
      disk,
      disks,
      report,
      reclaimable,
      canRun: cleanupIndex >= 0 && permissions[cleanupIndex] === true,
    };
  });

  return { isReady, rows, cleanup };
}

export function MaintenanceDashboard() {
  const data = useMaintenanceEnvironments();
  return <MaintenanceDashboardView {...data} />;
}

export function MaintenanceDashboardView({
  rows: environments,
  isReady,
  cleanup,
}: ReturnType<typeof useMaintenanceEnvironments>) {
  const gt = useGT();
  const messages = useMessages();
  const now = Date.parse(`${useNowMinute()}:00.000Z`) + 59_999;
  const [filter, setFilter] = useState<Filter>("all");
  const [confirm, setConfirm] = useState<EnvironmentId | null>(null);
  const [runs, setRuns] = useState<Partial<Record<EnvironmentId, CleanupRun>>>({});

  async function confirmCleanup(environmentId: EnvironmentId) {
    setConfirm(null);
    setRuns((previous) => ({ ...previous, [environmentId]: { state: "running" } }));
    const report = await cleanup(environmentId).catch(() => null);
    const outcome: CleanupRun = report ? { state: "finished", report } : { state: "failed" };
    setRuns((previous) => ({ ...previous, [environmentId]: outcome }));
  }

  const rows = environments.map((row) => {
    const run = runs[row.environmentId];
    const latestRun = run?.state === "finished" ? run.report : null;
    const report =
      latestRun && (!row.report || latestRun.finishedAt >= row.report.finishedAt)
        ? latestRun
        : row.report;
    const attention = !row.offline && (row.lowDisk || (report?.counts.failed ?? 0) > 0);
    return { ...row, report, run, attention };
  });

  const attentionCount = rows.filter((row) => row.attention).length;
  const offlineCount = rows.filter((row) => row.offline).length;
  const visible = rows.filter(
    (row) => filter === "all" || (filter === "attention" ? row.attention : row.offline),
  );
  const filters = [
    { id: "all", label: gt`All` },
    { id: "attention", label: gt`Needs attention` },
    { id: "offline", label: gt`Offline` },
  ] as const;
  const relativeTime = (time: string) => formatRelativeTimeLabel(time, messages, now);

  return (
    <section
      aria-label={gt`Maintenance dashboard`}
      className="max-h-[55vh] space-y-3 overflow-y-auto pe-1"
    >
      <h2 className="text-sm font-semibold">
        <T>Maintenance</T>
      </h2>
      <dl className="grid grid-cols-3 gap-2">
        {[
          { label: gt`Environments`, count: rows.length },
          { label: gt`Needs attention`, count: attentionCount },
          { label: gt`Offline`, count: offlineCount },
        ].map(({ label, count }) => (
          <div key={label} className="rounded-lg border border-border p-2">
            <dt className="text-xs text-muted-foreground">{label}</dt>
            <dd className="text-lg font-semibold tabular-nums">{count}</dd>
          </div>
        ))}
      </dl>
      <div className="flex flex-wrap gap-1" role="group" aria-label={gt`Filter environments`}>
        {filters.map(({ id, label }) => (
          <Button
            key={id}
            type="button"
            size="xs"
            variant={filter === id ? "outline" : "ghost"}
            aria-pressed={filter === id}
            onClick={() => setFilter(id)}
          >
            {label}
          </Button>
        ))}
      </div>
      {visible.length === 0 ? (
        <p className="text-xs text-muted-foreground">
          {isReady ? <T>No environments match this filter.</T> : <T>Loading environments…</T>}
        </p>
      ) : (
        <div className="divide-y divide-border overflow-hidden rounded-lg border border-border">
          {visible.map(
            ({
              environmentId,
              label,
              offline,
              lowDisk,
              attention,
              sampledAt,
              loadingDisk,
              disk,
              disks,
              report,
              reclaimable,
              run,
              canRun,
            }) => {
              return (
                <details key={environmentId}>
                  <summary className="grid cursor-pointer gap-2 p-3 text-xs hover:bg-muted/50 sm:grid-cols-3">
                    <span className="min-w-0">
                      <span className="block truncate font-semibold">{label}</span>
                      <span className="text-muted-foreground">
                        {offline ? <T>Offline</T> : <T>Online</T>}
                      </span>
                    </span>
                    <span className="min-w-0">
                      {disk ? (
                        <>
                          {gt`${{ free: formatBytes(disk.freeBytes) }} free / ${{ total: formatBytes(disk.totalBytes) }}`}
                          <progress
                            className={
                              lowDisk
                                ? "block h-1.5 w-full accent-destructive"
                                : "block h-1.5 w-full accent-primary"
                            }
                            value={disk.usedPercent}
                            max={100}
                            aria-label={gt`T3 disk usage`}
                          />
                          {sampledAt !== undefined ? (
                            <span className="text-muted-foreground">
                              {relativeTime(new Date(sampledAt).toISOString())}
                            </span>
                          ) : null}
                        </>
                      ) : loadingDisk ? (
                        <T>Reading storage…</T>
                      ) : (
                        <T>Storage unavailable</T>
                      )}
                    </span>
                    <span
                      className={attention ? "font-semibold text-warning" : "text-muted-foreground"}
                    >
                      {attention ? (
                        <T>Review cleanup</T>
                      ) : offline || !disk ? (
                        <T>Status unknown</T>
                      ) : (
                        <T>No cleanup flags</T>
                      )}
                      {report ? (
                        <span className="mt-1 block font-normal text-muted-foreground">
                          {gt`${{ bytes: formatBytes(report.bytesFreed) }} freed · ${{ time: relativeTime(report.finishedAt) }}`}
                        </span>
                      ) : null}
                    </span>
                  </summary>
                  <div className="space-y-2 bg-muted/40 p-3 text-xs">
                    {disks.map((volume) => (
                      <p key={volume.mount} className="break-all">
                        {gt`${{ mount: volume.mount }} · ${{ free: formatBytes(volume.freeBytes) }} free of ${{ total: formatBytes(volume.totalBytes) }}`}
                      </p>
                    ))}
                    {lowDisk ? (
                      <p>
                        <T>T3 Code reports low disk space.</T>
                      </p>
                    ) : null}
                    {report ? (
                      <p>
                        {gt`${{ removed: report.counts.removed }} removed · ${{ kept: report.counts.kept }} kept · ${{ failed: report.counts.failed }} failed`}
                      </p>
                    ) : (
                      <p>
                        <T>No cleanup report available.</T>
                      </p>
                    )}
                    {report?.entries
                      .filter((entry) => entry.outcome === "failed")
                      .map((entry) => (
                        <p
                          className="break-all text-destructive"
                          key={JSON.stringify([
                            entry.kind,
                            entry.path,
                            entry.projectPath,
                            entry.threadId,
                          ])}
                        >
                          {entry.path} {entry.reason}
                        </p>
                      ))}
                    {reclaimable > 0 ? (
                      <p>{gt`${{ bytes: formatBytes(reclaimable) }} reclaimable from the T3 database`}</p>
                    ) : null}
                    <p className="text-muted-foreground">
                      <T>Service restart and host reboot status unknown.</T>
                    </p>
                    {run?.state === "failed" ? (
                      <p role="alert" className="text-destructive">
                        <T>Could not run cleanup.</T>
                      </p>
                    ) : null}
                    {run?.state === "running" ? (
                      <p role="status">
                        <T>Running cleanup…</T>
                      </p>
                    ) : null}
                    {run?.state === "finished" ? (
                      <p role="status">
                        {run.report.counts.failed > 0 ? (
                          <T>Cleanup finished with failures.</T>
                        ) : (
                          <T>Cleanup finished.</T>
                        )}
                      </p>
                    ) : null}
                    {canRun && run?.state !== "running" ? (
                      confirm === environmentId ? (
                        <div role="group" aria-label={gt`Confirm T3 cleanup`} className="space-y-2">
                          <p>{gt`Run the configured cleanup rules on ${{ environment: label }}? Eligible files may be deleted.`}</p>
                          <div className="flex flex-wrap gap-2">
                            <Button
                              type="button"
                              size="xs"
                              variant="destructive"
                              onClick={() => void confirmCleanup(environmentId)}
                            >
                              <T>Run cleanup</T>
                            </Button>
                            <Button
                              type="button"
                              size="xs"
                              variant="outline"
                              onClick={() => setConfirm(null)}
                            >
                              <T>Cancel</T>
                            </Button>
                          </div>
                        </div>
                      ) : (
                        <Button
                          type="button"
                          size="xs"
                          variant="outline"
                          onClick={() => setConfirm(environmentId)}
                        >
                          <T>Run T3 cleanup</T>
                        </Button>
                      )
                    ) : null}
                  </div>
                </details>
              );
            },
          )}
        </div>
      )}
    </section>
  );
}
