import { EnvironmentId } from "@t3tools/contracts/baseSchemas";
import type { StorageCleanupReport } from "@t3tools/contracts/settings";
import { expect, it, vi } from "vite-plus/test";
import { render } from "../../../test/render";
import { MaintenanceDashboardView } from "./MaintenanceDashboard";

it("filters environments and confirms cleanup for just the selected host", async () => {
  const now = new Date("2026-01-01T10:00:00Z");
  const report: StorageCleanupReport = {
    trigger: "manual",
    startedAt: now.toISOString(),
    finishedAt: now.toISOString(),
    bytesFreed: 200,
    counts: { failed: 0, removed: 1, kept: 0 },
    entries: [],
    omittedCount: 0,
  };
  const clean = vi.fn().mockResolvedValueOnce(null).mockResolvedValueOnce(report);
  const offline = {
    environmentId: EnvironmentId.make("home"),
    label: "Home server",
    offline: true,
    lowDisk: false,
    sampledAt: undefined,
    loadingDisk: false,
    disk: null,
    disks: [],
    report: null,
    reclaimable: 0,
    canRun: false,
  };
  await using screen = await render(
    <MaintenanceDashboardView
      isReady
      cleanup={clean}
      rows={[
        {
          ...offline,
          environmentId: EnvironmentId.make("build"),
          label: "Build server",
          offline: false,
          lowDisk: true,
          sampledAt: now.getTime(),
          disk: { freeBytes: 100, totalBytes: 1000, usedBytes: 900, usedPercent: 90 },
          canRun: true,
        },
        offline,
      ]}
    />,
  );
  await expect
    .element(screen.getByRole("progressbar", { name: "T3 disk usage" }))
    .toHaveAttribute("value", "90");
  await screen.getByRole("button", { name: "Needs attention" }).click();
  await expect.element(screen.getByText("Review cleanup")).toBeVisible();
  expect(screen.container.querySelectorAll("details")).toHaveLength(1);
  await screen.getByText("Build server").click();
  await screen.getByRole("button", { name: "Run T3 cleanup" }).click();
  await screen.getByRole("button", { name: "Cancel" }).click();
  expect(clean).not.toHaveBeenCalled();
  await screen.getByRole("button", { name: "Run T3 cleanup" }).click();
  await screen.getByRole("button", { name: "Run cleanup", exact: true }).click();
  await expect.element(screen.getByRole("alert")).toHaveTextContent("Could not run cleanup.");
  await screen.getByRole("button", { name: "Run T3 cleanup" }).click();
  await screen.getByRole("button", { name: "Run cleanup", exact: true }).click();
  await expect.element(screen.getByRole("status")).toHaveTextContent("Cleanup finished.");
  expect(clean.mock.calls).toEqual([["build"], ["build"]]);
  await screen.getByRole("button", { name: "Offline" }).click();
  await expect.element(screen.getByText("Status unknown")).toBeVisible();
  expect(screen.container.querySelectorAll("details")).toHaveLength(1);
});
