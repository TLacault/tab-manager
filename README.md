# YATM: workspaces for your tabs

[![Chrome MV3](https://img.shields.io/badge/Chrome-MV3-4285F4?logo=googlechrome&logoColor=white)](https://developer.chrome.com/docs/extensions/)
[![Firefox](https://img.shields.io/badge/Firefox-142%2B-FF7139?logo=firefoxbrowser&logoColor=white)](https://extensionworkshop.com/)
[![WXT + Vue 3](https://img.shields.io/badge/WXT-Vue%203-42b883?logo=vuedotjs&logoColor=white)](https://wxt.dev)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)

One window, one project. A workspace holds a project's tabs and the links you keep coming back to.
Switch workspace and the window's tabs swap in one move; everything you open or close is saved as you go.

| Dashboard | Side panel | ⌘K |
|---|---|---|
| ![Dashboard](docs/dashboard.png) | ![Side panel](docs/sidepanel.png) | ![Palette](docs/palette.png) |

## What it does

- **Workspaces bound to windows.** Each window holds one workspace. Its tabs sync live, per window, from browser events (no polling).
- **Swap in place.** Switching closes this window's tabs and reopens the workspace's tabs, background tabs unloaded so a 40-tab switch is instant. A workspace already open in another window is focused instead of duplicated.
- **Nothing is lost.** Switching from a window with unsaved tabs keeps them as an "Unsorted" workspace. Deletes have Undo. Automatic snapshots every few hours and before any import or restore, restorable from Settings.
- **Collections.** Saved links per workspace (docs, dashboards, repos), drag and drop from tabs, between collections, or straight from a web page.
- **Move tabs between projects.** Drag a tab onto another workspace in the rack.
- **Find anything.** `Ctrl/⌘ K` searches every open tab, saved link and workspace, with favourites and recents.
- **Side panel / sidebar.** Toolbar button (or `Alt+Shift+Y`) opens YATM beside the page; `Alt+Shift+D` opens the full dashboard; `Alt+Shift+S` saves the current tab. Right-click › Save to workspace.
- **Local only.** No account, no network, no tracking. Export and import JSON backups (v1 backups import too; upgrading from v1 migrates automatically).

## Develop

```sh
pnpm install
pnpm dev            # Chrome with the extension loaded, hot reload
pnpm dev:firefox    # same for Firefox
pnpm check          # type-check + tests
```

## Release

```sh
pnpm zip              # .output/yatm-<version>-{chrome,firefox,sources}.zip
pnpm publish:stores   # check, zip, then submit to the Chrome Web Store and AMO
```

`publish:stores` uses `wxt submit`; store credentials go in `.env.submit` (create it once with `pnpm wxt submit init`). Bump `version` in `package.json` before each release.

## Stack

WXT (Manifest V3 for both browsers) · Vue 3 · TypeScript · Vitest · Geist · Lucide icons.
The background worker is the single writer: pages send operations, it applies them in order and writes `storage.local`; window bindings live in `storage.session`.
