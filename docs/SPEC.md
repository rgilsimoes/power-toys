# Power Toys proof of concept

## Goal

Test whether an on-demand panel inside a T3 Code thread is a useful place for workflow controls. Package the prototype as source files and a T3 Code integration patch so it can run as a Desktop custom frontend against the existing server. A later proposal can bring the feature into the native clients if upstream approves it.

## Implemented behavior

- Type `/power-toys` and press Enter or select it from slash autocomplete. The panel appears above the composer in a new draft or existing thread. Escape closes it. The bare command toggles the panel.
- The standalone command runs locally when the draft contains only the command. The direct-send handler checks for attachments and other draft content before intercepting it.
- **Presets** applies PR Review, Deep Focus, or Pair / Stream immediately through the existing client settings API. **Layout** applies chat width and individual toggles immediately. These settings are client preferences and affect other threads using the same client.
- **Undo** restores the previous values of the keys affected by the last Power Toys action, preserving newer edits. The prototype keeps up to 20 entries in client memory. **Reset** applies the prototype's own defaults for the fields it manages, with the same undo behavior.
- **Templates** inserts sample text into the current draft and closes the panel. It substitutes the current branch and linked PR when available. Selecting a template replaces the draft text. The user must send the resulting draft separately.

| Command suffix | Action |
| --- | --- |
| `presets`, `layout`, `templates`, `maintenance` | Open the specified tab |
| `review`, `focus`, `stream`, `compact` | Apply the corresponding preset |
| `undo`, `reset`, `close` | Undo, reset, or dismiss |

The shared parser and settings diff live in `packages/client-runtime/src/powerToys.ts`. The web composer routes the command before provider dispatch and mounts `PowerToysHost` above the composer. The patch also updates the mobile catalogs because they scan shared strings. The panel is implemented on web and in the web frontend used by Desktop. There are no server changes or new RPCs. The open panel, active preset indicator, and undo stack are stored in client memory and excluded from thread transcripts.

## Findings from the prototype

- The preset cards apply settings on click. Selection feedback is subtle and there is no separate Apply or Save action. Most changes are preferences that are visible only in certain thread states. For instance, PR Review enables grouping by project and the Working section, but the upstream sidebar suppresses that section while grouping by project.
- The sample Templates tab overlaps with Skills as a place to reuse prompt instructions. It demonstrated composer integration, and the next design should prioritize controls that act on the workspace.

## Maintenance dashboard

The [maintenance dashboard spec](MAINTENANCE-DASHBOARD.md) covers disk usage, cleanup reporting and running existing cleanup rules on a selected environment.

## Follow-up exploration

Explore built-in **Appearance Presets** and a read-only **Branch and Worktree Inventory** without setting an order. Keep **Review Layout** as a later candidate. See the [T3 Code integration findings and directions](T3-CODE-ADD-ONS.md) for the scope of each.

Before a native upstream proposal, verify the web and Desktop paths, determine the equivalent mobile experience for both clients, and use the shared client runtime for behavior the clients have in common.
