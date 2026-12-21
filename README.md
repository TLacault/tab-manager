<img src=".github/readme/banner.webp" alt="YATM: workspaces for your tabs, one window per project" width="100%">

<p align="center">
  <img src="https://img.shields.io/badge/Chrome-MV3-ada2ff?style=flat-square&logo=googlechrome&logoColor=white" alt="Chrome MV3">
  <img src="https://img.shields.io/badge/Firefox-142%2B-ff9a8a?style=flat-square&logo=firefoxbrowser&logoColor=white" alt="Firefox 142+">
  <img src="https://img.shields.io/badge/WXT-Vue%203-c9f26b?style=flat-square&logo=vuedotjs&logoColor=white" alt="WXT + Vue 3">
  <img src="https://img.shields.io/badge/tracking-none-d9a2ff?style=flat-square" alt="No tracking">
</p>

I always have several projects going at once: a client site, internship applications, DSA revision. Each one comes
with its own pile of tabs, and they all end up in the same window. YATM gives every project a **workspace**. A
window holds one workspace, its tabs sync as you open and close them, and switching swaps the whole window to another
project in one move.

Each workspace also keeps **collections**, for the links you come back to (docs, dashboards, repos) and don't need
open all the time. `Ctrl/⌘ K` finds any tab, link or workspace. Everything stays in your browser: no account, no
network.

**Install:** [Chrome Web Store](https://chromewebstore.google.com/detail/lbemobchhigacijglkpgcbenhepdookl) · [Firefox Add-ons](https://addons.mozilla.org/firefox/addon/yatm-workspaces-for-your-tabs/) · or load `.output/chrome-mv3` unpacked after `pnpm build`.

<table>
  <tr>
    <td width="50%"><img src=".github/readme/desktop.webp" alt="Dashboard showing the workspace open in this window"><br><b>This window's workspace</b> · open tabs synced live next to its saved collections.</td>
    <td width="50%"><img src=".github/readme/desktop-other.webp" alt="Dashboard showing another workspace"><br><b>Switch here</b> · any other workspace's tabs replace this window's, or open in a new window.</td>
  </tr>
  <tr>
    <td width="50%"><img src=".github/readme/palette.webp" alt="Search palette"><br><b>⌘K</b> · one search across open tabs, saved links and workspaces.</td>
    <td width="50%"><img src=".github/readme/sidepanel.webp" alt="Side panel, list and workspace"><br><b>Side panel</b> · the same app next to the page (the sidebar on Firefox).</td>
  </tr>
</table>

## What it does

- **Workspaces bound to windows.** Each window holds one workspace. Browser events keep its tabs in sync per window (no polling), and after a browser restart windows find their workspace again by matching URLs.
- **Swap in place.** Switching saves this window, closes its tabs and reopens the workspace's tabs. Background tabs open unloaded, so a 40-tab switch is instant. If the workspace is already open in another window, that window gets focus instead of a duplicate.
- **Nothing is lost.** Tabs that don't belong to any workspace are kept as an "Unsorted" workspace when you switch away. Deletes can be undone. A snapshot is taken every 6 hours (the last 12 are kept) and before every import or restore; restore one from Settings.
- **Collections.** Saved links for each workspace. Drag them in from your tabs, between collections, or straight from a web page.
- **Move tabs between projects.** Drop a tab on another workspace in the sidebar.
- **Shortcuts.** `Alt+Shift+Y` opens the side panel, `Alt+Shift+D` the full dashboard, `Alt+Shift+S` saves the current tab. Right-click › *Save to workspace* also works.
- **Backups.** Export and import JSON. v1 backups import too, and an install over v1 migrates its data on its own.

## Run it

```sh
pnpm install
pnpm dev              # Chrome with the extension loaded, hot reload
pnpm dev:firefox      # same in Firefox
pnpm check            # vue-tsc + vitest
pnpm build            # .output/chrome-mv3 (pnpm build:firefox for Firefox)
```

Release:

```sh
pnpm zip              # .output/yatm-<version>-{chrome,firefox,sources}.zip
pnpm publish:stores   # check, zip, then submit to the Chrome Web Store and AMO via wxt submit
```

Store credentials go in `.env.submit` (create it once with `pnpm wxt submit init`). Bump `version` in `package.json` before each release.

## How it's built

WXT (Manifest V3 on both browsers) · Vue 3 · TypeScript · Vitest. The look is timlacault.dev's: a Paper Shaders mesh
gradient, Archivo and Departure Mono, glass docks, blur transitions.

The background worker is the only thing that writes. Pages send it operations, it applies them one at a time and
saves to `storage.local`. Window ↔ workspace bindings live in `storage.session`.

| Where | What |
|---|---|
| `entrypoints/background.ts` | Sync, switching, bindings, snapshots, commands, context menu, every operation |
| `entrypoints/{dashboard,sidepanel}/` | The two pages; both mount `components/App.vue` |
| `components/` | `Rack` (sidebar), `WorkspaceView`, `Palette` (⌘K), `Settings`, `Backdrop` (shader) |
| `composables/store.ts` | Reactive mirror of storage for the UI, view transitions |
| `utils/migrate.ts` | v1 → v2 migration and import parsing |
| `utils/logic.test.ts` | Migration, import, search and sync-filter tests |
| `wxt.config.ts` | Per-browser manifest (side panel vs sidebar, favicon permission, gecko id) |

## Docs

- [PRODUCT.md](PRODUCT.md): who it's for and what it has to get right.
- [DESIGN.md](DESIGN.md): the design system.
