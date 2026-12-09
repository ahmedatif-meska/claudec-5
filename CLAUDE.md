# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

"Flowlane", a Kanban web app: vanilla JS, no framework, built and served with Vite. `index.html` holds the markup (sidebar, topbar, pages, modals, SVG sprite), `src/style.css` the CSS (numbered sections 1-8) and `src/main.js` the script (numbered sections 1-18). `kanban.html` is the original single-file version, kept untouched for reference.

Run: `npm install`, then `npm run dev` (http://localhost:5173). `npm run build` outputs `dist/`; `npm run preview` serves it. No tests. The only network dependency is the Google Fonts link; the app works offline without it.

## File layout

The original `kanban.html` (now split across `index.html`, `src/style.css`, `src/main.js`) was ordered: design tokens and CSS (numbered sections 1-8) → an inline SVG icon sprite (`<symbol id="i-…">`, used via `<use href="#i-…">`) → markup (sidebar, topbar, `#page-home`, `#page-board`, three modal overlays, `#menu`, `#toasts`) → one `<script>` with numbered sections 1-18. Keep the numbered section banners when adding code.

## Architecture (needs reading several sections to see)

**State is one JSON object**, `state`: `{ activeBoardId, theme, me, boards: [{ id, name, columns[], tasks[], activity[] }] }`. Tasks reference their column by `colId`; **a task's position in the board is its position in `board().tasks`** (there is no per-column order field), so reordering means splicing that array (`moveTask`). `ui` is separate, non-persisted view state (page, search, filters, sort). Helpers `board()`, `task(id)`, `column(id)` always resolve against the active board.

**Mutation flow**: every change does `pushUndo()` (JSON snapshot, max 30, Ctrl+Z) → mutate `state` → `commit(activityText?)`, which logs to the board's activity feed (capped at 40), debounces `save()` (250 ms) and calls `renderAll()`. New mutations should follow this pattern. Activity text is raw HTML, so run user strings through `esc()` before putting them in it.

**Rendering is full re-render by string templates**: `renderAll()` = `renderChrome()` + `renderDashboard()` + `renderBoard()`, each rebuilding `innerHTML`. There is no virtual DOM or diffing, so inline-edit state (contenteditable titles) is lost on re-render; code works around this with blur handlers and `Escape` → `renderBoard()`. All user-supplied text must go through `esc()`.

**Event handling is delegated** on `#board` (click, contextmenu, dblclick, keydown, blur, and the drag events) rather than bound per card, because cards are recreated on every render. Cards and columns are found with `closest('.task' / '.column')` and the `data-*` attributes (`data-id`, `data-col-add`, `data-col-menu`, `data-title`, `data-col-title`).

**Drag and drop** uses native HTML5 DnD with a shared `placeholder` element: `dragover` positions the placeholder via `afterElement()`, `drop` computes the target index from the placeholder's position and calls `moveTask`. Columns are draggable only while the pointer is down on the header (`pointerdown` sets `draggable=true`, cleared in `cleanupDrag`/`pointerup`). Cards set `draggable=false` while their title is being edited.

**Task modal edits a draft copy** (`draft`, deep-cloned from the task, or `blankTask()` for new ones) and only writes back to `state` in `saveTaskModal()`. Checklist/comment/attachment edits inside the modal therefore don't hit `state` or undo until Save.

**Dashboard buckets columns by title**, not by id: `kindOf(col)` regex-matches the column name (done/complete/shipped → done; progress/doing/review/active → progress; to-do/backlog/inbox/new → todo), falling back to first column = todo, last = done, others = progress. `isDone()`, overdue counts and "completed this week" all depend on this, so renaming columns changes dashboard stats.

**Persistence** (`Store`, key `flowlane:v1`): tries `window.storage` (an async host-provided key/value API, e.g. when embedded in an artifact/sandbox), then `localStorage`, then an in-memory fallback. `normalise()` runs on load to backfill missing task fields and reset invalid `theme`/`me`/`activeBoardId`; **add a default there when introducing a new task or board field**, since old saved data won't have it. If the schema changes incompatibly, bump `KEY`.

## Things to know

- Members, labels and priorities are hard-coded constants (`MEMBERS`, `LABELS`, `PRIORITIES` in script section 1); there is no user management. "Who am I" (`state.me`) is only used to attribute activity and comments.
- Attachments store only `{name, size}`; nothing is uploaded.
- `exportBoard()` / `importBoard()` (section 15) are intentionally unwired (header buttons were removed). They work if hooked to a button or called from the console.
- Theming is CSS variables on `:root` with a `html[data-theme="dark"]` override block; toggle via `state.theme` → `applyTheme()`.
- Responsive breakpoints are 1080 / 860 / 520 px. Below 860 px the sidebar becomes an off-canvas drawer and `placeSwitcher()` moves the board `<select>` from the topbar into the current page's `[data-slot]`.
- Keyboard shortcuts (section 17): `N` new task, `/` search, `1`/`2` pages, `C` add column, `D` dark mode, `?` shortcuts list, Ctrl+Z undo, Ctrl+Enter save task. The shortcuts modal markup lists them, so update both when changing keys.
