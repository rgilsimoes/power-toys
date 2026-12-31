import { afterEach, expect, it, vi } from "vite-plus/test";
import { page } from "vite-plus/test/browser";
import { showPowerToysDesktopCompatibility } from "./DesktopCompatibility";

afterEach(async () => {
  document.querySelectorAll("dialog[open]").forEach((dialog) => (dialog as HTMLDialogElement).close());
  await expect.element(page.getByRole("dialog")).not.toBeInTheDocument();
  vi.unstubAllGlobals();
});

it("leaves a matching Desktop version alone", async () => {
  vi.stubGlobal("desktopBridge", {
    getUpdateState: vi.fn().mockResolvedValue({ currentVersion: "0.1.18" }),
  });

  await showPowerToysDesktopCompatibility("0.1.18");

  await expect.element(page.getByRole("dialog")).not.toBeInTheDocument();
});

it("shows both versions and lets the user retry restoring the bundled frontend", async () => {
  const restoreBundledFrontend = vi.fn()
    .mockRejectedValueOnce(new Error())
    .mockResolvedValueOnce(undefined);
  vi.stubGlobal("desktopBridge", {
    getUpdateState: vi.fn().mockResolvedValue({ currentVersion: "0.1.19-nightly" }),
    restoreBundledFrontend,
  });

  await showPowerToysDesktopCompatibility("0.1.18");

  const warning = page.getByRole("dialog", { name: "T3 Code version mismatch" });
  await expect.element(warning.getByText(
    "This Power Toys build targets T3 Code 0.1.18. Desktop is running 0.1.19-nightly.",
  )).toBeVisible();
  const restore = warning.getByRole("button", { name: "Restore bundled frontend" });
  await restore.click();
  await expect.element(warning.getByRole("alert")).toHaveTextContent(
    "Could not switch frontends. In T3 Code, choose View → Restore Bundled Frontend.",
  );
  await restore.click();
  await expect.element(warning).not.toBeInTheDocument();
  expect(restoreBundledFrontend).toHaveBeenCalledTimes(2);
});

it("offers the native menu when the Desktop version and restore action are unavailable", async () => {
  vi.stubGlobal("desktopBridge", {
    getUpdateState: vi.fn().mockRejectedValue(new Error()),
  });

  await showPowerToysDesktopCompatibility("0.1.18");

  const warning = page.getByRole("dialog", { name: "T3 Code version unknown" });
  await expect.element(warning.getByText("View → Restore Bundled Frontend")).toBeVisible();
  await expect.element(warning.getByRole("button", { name: "Restore bundled frontend" }))
    .not.toBeInTheDocument();
  await warning.getByRole("button", { name: "Continue with Power Toys" }).click();
  await expect.element(warning).not.toBeInTheDocument();
});
