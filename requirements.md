# Mind Map Application Requirements

## User Environment
- **macOS version:** 15.6.1 (24G90)
- **Chip:** Apple M1
- **Preferred experience:** Browser-based UI served locally

## Confirmed Requirements
- **Node content:** Support text, tags, icons, images, and links.
- **Edge styles:** Prefer curved edges with directional arrows on connections.
- **Keyboard and editing workflow:** Include shortcuts for creating child/sibling nodes, quick-add while editing, collapse/expand, focus/zoom into subtrees, multi-select, undo/redo, and in-map search/quick jump.
- **Layout and styling:** Prioritize hierarchical/tree and free-form layouts; allow manual drag positioning alongside auto-layout; include light/dark toggle, a custom color palette, and at least three font size options.
- **Data storage and export:** Store locally in JSON and Markdown with autosave and versioning. Support import/export for FreeMind `.mm`, OPML, Markdown outline, and image/vector outputs (PNG/SVG/PDF).
- **Collaboration and sync:** Local-only (offline) operation; no remote sync or multi-user editing for now.
- **Attachments and rich content:** Nodes support images, files, URLs, and markdown notes.
- **Performance expectations:** Typical map sizes may be large; ensure large graphs are supported (consider lazy loading/virtualization as needed).
- **Security and privacy:** Encryption required for exports; otherwise offline-first with no telemetry implied.
- **Accessibility:** Keyboard use only.
- **Testing and packaging:** Provide a packaged archive for distribution; simple local run commands acceptable.
- **Printing and export fidelity:** Support high-resolution outputs suitable for standard poster-size printing (across PNG/SVG/PDF) with layout quality preserved.

## Outstanding Clarifications
- None; all requested areas are covered. If priorities shift or new features are needed, we can revisit and extend these requirements.
