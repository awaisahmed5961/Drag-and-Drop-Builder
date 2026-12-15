# Drag-and-Drop Builder

A browser-based visual editor for creating, previewing and saving responsive page layouts. It runs entirely in the browser.

## Preview

![Drag-and-Drop Builder with the block palette on the left, an empty canvas in the center and the Properties panel on the right](docs/images/builder-preview.png)

## Run locally

Use **Node.js 24.15.0** and **npm 11.12.1** to match the verified environment. From the directory containing `package.json`, run

```sh
npm ci
npm run dev
```

Open the local URL printed by Vite, usually [http://localhost:5173/builder](http://localhost:5173/builder). The root URL redirects to `/builder`. If Vite reports that this project is already running, use the URL in the message or stop the previous server with Ctrl+C before restarting.

**Environment configuration** — No environment variables, API keys, backend or database are required. There is no `.env.example` to copy.

## Features

- **Blocks** — Text, heading, paragraph, image, button, container, columns, divider and spacer.
- **Editing** — Add blocks from the palette, reorder them, move content between columns and edit properties with live canvas updates. Controls vary by block and include typography, alignment, dimensions, spacing, colors, borders and shadows.
- **Keyboard access** — Focus a palette tile or drag handle, press Space to pick up, use the arrow keys to move and press Space to drop. The workspace scrolls to keep the keyboard drop target visible. Escape cancels. The editor announces positions and provides move buttons in Properties.
- **History** — Undo and redo additions, edits, deletions and moves.
- **Preview and recovery** — Preview the layout, retry failed renders and return to the builder from unknown routes.
- **Persistence** — Save and load one layout per browser origin, or export and import versioned JSON files. Save before refreshing. Loading a document starts a fresh undo history.

## Build and deploy

```sh
npm run build
npm run preview
```

The build type-checks the project and writes production assets to `dist/`. Preview serves those files locally. For deployment, configure the static host to serve `index.html` for navigation requests such as `/builder` and return normal errors for missing assets.

## Tests and coverage

| Command | Purpose |
| --- | --- |
| `npm test` | Run the full suite once |
| `npm run test:watch` | Rerun tests during development |
| `npm test -- drag.test.tsx` | Run pointer and keyboard drag tests |

Vitest, React Testing Library and jsdom cover block operations, selectors, undo and redo, property editors, drag interactions, validation, file import and export, browser storage, routing and error recovery.

The last verified run passed **112 tests across 11 files**. V8 measured application TypeScript and TSX files under `src/`, excluding test files and setup.

| Statements | Branches | Functions | Lines |
| ---: | ---: | ---: | ---: |
| 95.14% | 91.04% | 96.28% | 97.49% |

To reproduce the report with the current lockfile, install the matching coverage provider temporarily. Run these commands in a clean checkout.

```sh
npm install --no-save @vitest/coverage-v8@5.1.2
npm test -- --coverage --coverage.reporter=text-summary --coverage.include='src/**/*.{ts,tsx}' --coverage.exclude='src/test/**' --coverage.exclude='**/*.test.*'
npm ci
```

The final command restores the locked dependencies. Drag tests simulate geometry because jsdom has no layout engine. Before release, check touch dragging, scrolling, focus and screen-reader announcements in a browser.

## Code guide

React 19 and TypeScript run on Vite 8. React Router handles navigation. Redux Toolkit owns the layout and selection. Zod defines the document schema.

| Location | Responsibility |
| --- | --- |
| `src/App.tsx`, `src/app/`, `src/pages/` | Routes, store configuration, typed hooks and 404 page |
| `src/shared/`, `src/styles/` | Reusable controls and global styles |
| `src/features/builder/components/` | Workspace, block rendering and property editors |
| `src/features/builder/hooks/` and `utils/` | Drag sensors, drop geometry and layout helpers |
| `src/features/builder/store/` | Layout, selection, history and selectors |
| `src/features/builder/types/`, `validation/` and `serialization/` | Block models, validation, JSON and storage |
| `src/features/builder/tests/` and `src/test/` | Feature tests and shared setup |

The store keeps the selected block ID. Selectors derive the selected object. Lightweight wrappers subscribe to dnd-kit while memoized content keeps stable block references. DragOverlay displays the moving block. Redux commits the layout change on drop.

Imports are limited to 2 MiB and 100 blocks. Strict validation rejects unknown properties, duplicate IDs, invalid relationships and out-of-range styles. React renders user text as plain text. URLs accept HTTP(S) without credentials, root-relative paths or an empty value. Remote images still contact external hosts. JSON contains layout data only.

## Limitations and future work

| Current limitation | Potential improvement |
| --- | --- |
| One manual save per browser origin | Add named documents, autosave and recovery of unsaved changes |
| Interactive nesting is limited to columns | Add nested container drop targets with keyboard navigation |
| Images depend on external URLs | Add an asset library and portable image exports |
| Registered drop targets grow with document size | Measure large, image-heavy layouts before increasing the block limit |
| Simulated drag geometry in unit tests | Add cross-browser end-to-end tests for touch, scrolling and keyboard workflows |

### Proposed editor improvements

- **Positioning** — Add relative, absolute, fixed and sticky positioning. Show the relevant edge offsets and stacking order for each mode, with separate settings for desktop, tablet and mobile.
- **Layers and hierarchy** — Show a collapsible tree of sections, columns and blocks. Keep selection in sync with the canvas so users can locate nested elements, rename layers, reorder siblings and lock or hide blocks.
- **Grouped properties** — Organize controls into collapsible sections for Content, Layout, Spacing, Typography, Appearance and Interactions. Show only the sections that apply to the selected element and let users reset each group independently.
- **Element-specific controls** — Add line height and letter spacing for text, aspect ratio and focal point for images, hover and focus styles for buttons, and independent row and column gaps for layouts.
