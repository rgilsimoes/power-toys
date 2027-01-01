import appCss from "../../index.css?inline";
import { useMessages } from "gt-react";
import { expect, it, vi } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";
import { EnvironmentId } from "@t3tools/contracts/baseSchemas";
import { ProviderDriverKind, ProviderInstanceId } from "@t3tools/contracts/providerInstance";
import {
  ClientSettingsSchema,
  DEFAULT_CLIENT_SETTINGS,
  type ClientSettings,
} from "@t3tools/contracts/settings";
import * as Schema from "effect/Schema";
import { previewThreads } from "@t3tools/client-runtime/thread-row-preview-threads";

import { act, render } from "../../../test/render";
import { localSidebarRowLayoutSetAt } from "../../hooks/useDefaultTheme";
import {
  __setClientSettingsForTests,
  getClientSettings,
  updateClientSettings,
  useClientSettings,
} from "../../hooks/useSettings";
import { SidebarThreadRow, type SidebarProviderEntry } from "../sidebar/SidebarThreadRow";
import { resolveSidebarRowLayout } from "../sidebar/sidebarRowLayout";
import { SharedTooltipProvider } from "../ui/shared-tooltip";
import { PowerToysHost } from "./PowerToysHost";
import { closePowerToysPanel, openPowerToysPanel } from "./powerToysStore";

const mocks = vi.hoisted(() => ({
  save: vi.fn(async (settings: ClientSettings) => {
    Schema.decodeUnknownSync(ClientSettingsSchema)(JSON.parse(JSON.stringify(settings)));
  }),
  recordingKey: "",
}));
vi.mock(import("../../localApi"), async (original) => {
  const actual = await original();
  return {
    ...actual,
    ensureLocalApi: () => {
      const api = actual.ensureLocalApi();
      return { ...api, persistence: { ...api.persistence, setClientSettings: mocks.save } };
    },
  };
});
vi.mock(import("../../browser/browserRecording"), async (original) => ({
  ...(await original()),
  useThreadHasActiveBrowserRecording: (key) => key === mocks.recordingKey,
}));

const noop = () => {};
const environmentId = EnvironmentId.make("local");
const providerInstanceId = ProviderInstanceId.make("codex");
const providers = new Map<string, SidebarProviderEntry>([
  [
    providerInstanceId,
    {
      instanceId: providerInstanceId,
      driverKind: ProviderDriverKind.make("codex"),
      enabled: true,
      displayName: "Codex",
      models: [],
    },
  ],
]);

function Threads({ onSettle, onMenu }: { onSettle: () => void; onMenu: () => void }) {
  const resolve = useMessages();
  const stored = useClientSettings((settings) => settings.sidebarRowLayout);
  const samples = previewThreads({
    environmentId,
    providerInstanceId,
    resolve,
    now: Date.now(),
    random: null,
  });
  return (
    <SharedTooltipProvider>
      <ul aria-label="Test sidebar" style={{ width: "180px" }}>
        {samples
          .filter((_, index) => index === 0 || index === 1 || index === 6)
          .map((sample) => (
            <SidebarThreadRow
              key={sample.thread.id}
              thread={sample.thread}
              variant={sample.remote ? "folder" : "card"}
              layout={resolveSidebarRowLayout(stored)}
              variantAction="settle"
              settlementSupported
              snoozeSupported={false}
              pinningSupported={false}
              multiplePullRequestsSupported={false}
              isPinned={false}
              dropVerb={null}
              dragOverPinned={false}
              sweepAction={null}
              snoozedUntil={null}
              wokeAt={null}
              isActive={sample.remote}
              isRouteThread={false}
              readOpensPullRequestsInRightPanel={() => false}
              jumpLabel={null}
              environmentLabel={sample.remote ? "Studio Mac" : null}
              environmentMachine={sample.remote ? "laptop" : "server"}
              project={null}
              projectDisplayName={null}
              providerEntryByInstanceId={providers}
              timestampFormat={DEFAULT_CLIENT_SETTINGS.timestampFormat}
              onThreadClick={noop}
              onThreadActivate={noop}
              onStartRename={noop}
              onCommitRename={noop}
              onCancelRename={noop}
              onRenameTitleChange={noop}
              onContextMenu={onMenu}
              onSettle={onSettle}
              onActionSweepStart={noop}
              onUnsettle={noop}
              onSnooze={noop}
              onUnsnooze={noop}
              onUnpin={noop}
              onAcknowledgeWoke={noop}
              isRenaming={false}
              renamingTitle=""
            />
          ))}
      </ul>
      <PowerToysHost onInsertTemplate={noop} />
    </SharedTooltipProvider>
  );
}

it("previews, applies and undoes Compact Sidebar while preserving newer native edits", async () => {
  using cleanup = new DisposableStack();
  const previous = getClientSettings();
  cleanup.defer(() => __setClientSettingsForTests(previous));
  cleanup.defer(closePowerToysPanel);
  const style = document.createElement("style");
  style.textContent = appCss;
  document.head.append(style);
  cleanup.defer(() => style.remove());
  const editedLayout = { middle: ["title:wrap"], hidden: ["projectIcon", "time"] };
  __setClientSettingsForTests({
    ...DEFAULT_CLIENT_SETTINGS,
    sidebarRowLayout: editedLayout,
    sidebarRowLayoutSetAt: "2026-12-31T12:00:00.000Z",
    boringSidebarMultilineRows: true,
  });
  const settle = vi.fn();
  const menu = vi.fn();
  openPowerToysPanel("presets");
  await using screen = await render(<Threads onSettle={settle} onMenu={menu} />);
  const sidebar = screen.getByRole("list", { name: "Test sidebar" });
  const longRow = sidebar.getByRole("button", { name: /Find out why the sidebar jumps/ });
  const remoteRow = sidebar.getByRole("button", { name: /Rename the settings sections/ });
  const panel = screen.getByRole("region", { name: "Power Toys" });
  const apply = panel.getByRole("button", { name: "Apply Compact Sidebar" });
  const undo = panel.getByRole("button", { name: "Undo" });

  await expect.element(panel.getByText("Preview", { exact: true })).toBeVisible();
  expect(
    panel.element().querySelector('[role="img"][aria-label="Recording preview"]'),
  ).not.toBeNull();
  const stockHeight = longRow.element().getBoundingClientRect().height;
  expect(longRow.element().hasAttribute("data-compact-sidebar")).toBe(false);

  mocks.recordingKey = remoteRow.element().getAttribute("data-sidebar-row")!;
  await apply.click();
  await expect
    .element(panel.getByRole("status").filter({ hasText: "Compact Sidebar applied" }))
    .toBeVisible();
  await expect.element(remoteRow).toHaveAccessibleName(/Studio Mac.*Recording preview/);
  await expect.element(remoteRow).toHaveAttribute("aria-current", "page");
  await expect
    .element(sidebar.getByRole("button", { name: /Add dynamic workflows.*Working/ }))
    .toBeVisible();
  const longTitle = longRow.element().querySelector<HTMLElement>('[title^="Find out why"]')!;
  expect(longTitle.scrollWidth).toBeGreaterThan(longTitle.clientWidth);
  expect(longRow.element().getBoundingClientRect().height).toBeLessThan(stockHeight);
  const providerEdge = (row: Element) =>
    row.querySelector('[data-slot="sidebar-row-provider"]')!.getBoundingClientRect().right;
  expect(providerEdge(longRow.element())).toBe(providerEdge(remoteRow.element()));
  expect(getComputedStyle(remoteRow.element()).backgroundColor).not.toBe(
    getComputedStyle(longRow.element()).backgroundColor,
  );
  const width = longTitle.getBoundingClientRect().width;
  await longRow.hover();
  expect(longTitle.getBoundingClientRect().width).toBe(width);
  const settleAction = longRow.getByRole("button", { name: "Settle thread" });
  longRow.element().focus();
  await userEvent.keyboard("{Tab}");
  await expect.element(settleAction).toHaveFocus();
  const unfocusedShadow = getComputedStyle(longRow.element()).boxShadow;
  await userEvent.keyboard("{Shift>}{Tab}{/Shift}");
  await expect.element(longRow).toHaveFocus();
  expect(longRow.element().matches(":focus-visible")).toBe(true);
  expect(getComputedStyle(longRow.element()).boxShadow).not.toBe(unfocusedShadow);
  await userEvent.keyboard("{Tab}");
  expect(longTitle.getBoundingClientRect().width).toBe(width);
  await userEvent.keyboard("{Enter}");
  expect(settle).toHaveBeenCalledOnce();
  await longRow.click({ button: "right" });
  expect(menu).toHaveBeenCalledOnce();

  await undo.click();
  expect(getClientSettings().sidebarRowLayout).toEqual(editedLayout);
  expect(getClientSettings().boringSidebarMultilineRows).toBe(true);
  await expect.element(longRow).not.toHaveAttribute("data-compact-sidebar");

  await apply.click();
  const newer = { top: ["projectIcon", "time"], middle: ["title:truncate"] };
  const setAt = localSidebarRowLayoutSetAt();
  await act(() => updateClientSettings({ sidebarRowLayout: newer, sidebarRowLayoutSetAt: setAt }));
  await undo.click();
  expect(getClientSettings().sidebarRowLayout).toEqual(newer);
  expect(getClientSettings().sidebarRowLayoutSetAt).toBe(setAt);
  expect(mocks.save).toHaveBeenCalledTimes(5);
  await expect(mocks.save.mock.results[0]?.value).resolves.toBeUndefined();
  expect(mocks.save.mock.calls[0]?.[0].sidebarRowLayout).toEqual({
    top: ["title:truncate", "time", "environment:compact", "agents"],
    middle: [],
    bottom: [],
    keep: [],
    hidden: [
      "projectIcon",
      "projectName",
      "branch:wide",
      "terminals",
      "pullRequest",
      "issues",
      "subagents",
    ],
  });
});
