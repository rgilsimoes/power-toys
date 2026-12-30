# Maintenance dashboard

Open **Maintenance** in the Power Toys panel or enter `/power-toys maintenance` in a thread composer. This opens a local panel in the web and Desktop custom frontend without sending a message. The dashboard lists the environments saved in this client.

## First release

- Show totals for all environments, environments that need attention, and offline environments. Filter by those categories. Each environment has an expandable row.
- Show T3 storage usage and when it was sampled. Put the most constrained T3 volume first and list the other known T3 volumes in the details. Use the server's primary T3 storage reading when individual T3 volumes are unavailable. Show unavailable data explicitly, including for disconnected environments.
- Mark online environments for cleanup review when T3 reports disk pressure or the most recent cleanup report contains failures. Include the last run time and actual space freed. Report reclaimable database space separately. A cleanup report describes a past run.
- In an online environment with cleanup permission, open a confirmation in that row before running its configured T3 cleanup rules. The confirmation identifies the target. During a run, disable repeat submissions and show progress. Afterward show the result or error and refresh disk telemetry.
- Show service restart and OS reboot status as unknown when host-management evidence is unavailable. Restart and reboot controls require a separate host-management integration and are deferred.

The frontend uses the existing T3 resource telemetry, cleanup report, database storage, and cleanup command APIs. It does not change host policies. Resource polling runs only while the dashboard is mounted.

## Verification

Check the Maintenance tab and slash command, including that the command creates no message. Verify healthy, stressed, unsupported and offline environments, and filtering and expanding rows at narrow widths. Test cancel, failure and success against mocked cleanup responses before trying real cleanup on an authorized disposable environment. Verify that only the named target receives the command.
