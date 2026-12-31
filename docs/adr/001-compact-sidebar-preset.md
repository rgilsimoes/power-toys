# Appearance Preset: Compact Sidebar

**Status:** Accepted  
**Author:** rgilsimoes  
**Date:** 2026-12-31

## Context

Issue #3 requests a Compact Sidebar Appearance Preset to make it easier to scan long thread lists and identify threads that need attention. The goal is to fit thread titles and metadata onto a single line, truncate long titles while keeping them accessible, and align provider marks on the trailing edge.

## Decision

Add a new PowerToys preset called "Compact Sidebar" (`compact-sidebar`) that configures `sidebarRowLayout` to:

1. **Top row:** `["projectIcon", "projectName", "spacer", "time"]` - Fit title and metadata onto a single line, giving the title available width while truncating long titles.

2. **Middle row:** `["title:truncate"]` - Display the full title with truncation, keeping the full title accessible (typically via tooltip).

3. **Bottom row:** `["environment:compact", "spacer", "agents"]` - Show environment status (compact), agents, and preserve space for existing row actions.

4. **Hidden fields:** `["branch", "terminals", "pullRequest", "issues", "subagents"]` - Hide fields that would otherwise shift the layout.

5. **Keep:** `["middle", "bottom"]` - Ensure middle and bottom rows are preserved.

The preset includes aliases `compact` and `sidebar-compact` for convenience.

## Consequences

- **Positive:** Users can now compact the sidebar to fit more threads on screen, improving scanability for long threads.
- **Positive:** Long thread titles are truncated but remain accessible (via tooltip).
- **Positive:** Provider marks are aligned on the right edge for consistent visual scanning.
- **Risk:** Some users may prefer the current card-style layout; the preset is opt-in.
- **Mitigation:** The preset can be undone using the existing undo functionality in the PowerToys panel.

## Implementation

1. Added `sidebarRowLayout` to `PowerToysSettings` in `src/packages/client-runtime/src/powerToys.ts`.
2. Added the `compact-sidebar` preset to `BUILT_IN_POWER_TOYS_PRESETS` with the configuration above.
3. Added UI controls in `PowerToysPanel.tsx` under the "Layout" tab:
   - Informational section explaining sidebar row layout
   - Button to apply the Compact Sidebar preset

## References

- Issue: #3 - Add a compact thread sidebar preset
- GLOSSARY.md - Appearance Preset definition
