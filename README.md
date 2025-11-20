# Local Mind Map

A browser-first, offline-friendly mind map prototype that runs locally (no external dependencies) and targets macOS Safari/Chrome on Apple Silicon.

## Features
- Hierarchical and free-form layouts with curved, directional edges
- Node content: text, tags, icons, links, images, Markdown notes, and local attachment references
- Keyboard workflow: add child (Enter), add sibling (Shift+Enter), undo/redo (Cmd/Ctrl+Z / Cmd/Ctrl+Shift+Z), focus search (Cmd/Ctrl+F)
- Theming: light/dark toggle, custom palette, and three font sizes
- Autosave with history snapshots in localStorage
- Import: JSON, OPML, FreeMind XML (or encrypted payloads)
- Export: JSON/Markdown/OPML/FreeMind (optional AES-256 encryption) plus SVG/PNG and print-to-PDF for high-resolution poster output
- Accessibility: keyboard-first controls, zoom/pan, and multi-select via SVG group clicks

## Getting started
1. Ensure Python 3 is available (preinstalled on macOS).
2. From this folder, start a local server:
   ```bash
   npm run start
   ```
   or
   ```bash
   python -m http.server 4173
   ```
3. Open [http://localhost:4173](http://localhost:4173) in your browser.

## Usage tips
- Click a node to edit its fields in the left panel. Use the palette, theme toggle, and font size controls in the top bar.
- Switch between **Hierarchy** (auto-layout) and **Free form** (drag nodes) modes. Collapsing hides child branches.
- Use the search box or `Cmd/Ctrl+F` to jump to a node by title.
- Exports can be protected: enter a password to AES-encrypt the text payload before downloading. Imports will prompt for the password when needed.
- For high-resolution output, use **SVG** (vector), **PNG**, or **PDF** via the browser's print-to-PDF flow.

## Notes
- All data stays in the browser (localStorage and files you export/import). No telemetry or network calls are made by the app itself.
- Large graphs are supported by simple autosave/versioning; if you hit performance limits, reduce visible subtrees by collapsing branches before exporting.
