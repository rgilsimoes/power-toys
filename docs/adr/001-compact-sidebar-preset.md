# Appearance Preset: Compact Sidebar

**Status:** Accepted  
**Author:** rgilsimoes  
**Date:** 2026-12-31

## Context

Issue #3 requests an appearance preset for scanning long thread lists and finding threads that need attention.

## Decision

Show Compact Sidebar in `/power-toys → Presets` with a live sample of the one-line layout. Apply stores a native thread-row layout with the title, time or activity, environment icon, and provider. The preset also selects the native single-line density for project folders. The title takes the space left by the metadata and the reserved row controls. Thread rows use the existing preview-recording state to show when a thread is recording.

Apply and Undo write a fresh timestamp through the same client-settings path as the native editor. Undo restores the previous layout and density only where they still match the values written by the preset. The `compact` and `sidebar-compact` aliases remain available.

## References

- [Issue #3](https://github.com/rgilsimoes/power-toys/issues/3)
- [Appearance Preset glossary entry](../../GLOSSARY.md)
