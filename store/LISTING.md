# Store listing — YATM 2.0

Images in this folder: `screenshot-1..5.png` (1280×800), `promo-small.png` (440×280), `promo-marquee.png` (1400×560).
Icon: `public/icon/128.png`. Screenshots are real captures of the extension with demo data (no personal data), framed in the portfolio style.

## Name
YATM: workspaces for your tabs

## Summary (Chrome ≤132 chars, same as the manifest description; Firefox summary)
One workspace per window: switch and its tabs swap in one move. Saved links per project, Ctrl/⌘K search. Local only.

## Category
Chrome: Productivity › Tools (Workflow & Planning) · Firefox: Tabs

## Description

YATM gives every project its own workspace: a client site, your job hunt, exam revision, a side project. Each browser window holds one workspace, and its tabs are saved as you open and close them.

Switch workspace and the window's tabs swap in one move: this window's tabs are saved and closed, the other project's tabs reopen (background tabs stay unloaded, so even 40 tabs open instantly). If a workspace is already open in another window, YATM takes you there instead.

WHAT'S IN IT
• Workspaces bound to windows, synced live from your tabs
• Collections: saved links per workspace for the docs, dashboards and repos you keep coming back to
• Drag and drop: tabs into collections, links between collections, tabs onto another workspace
• Ctrl/⌘ K: one search across open tabs, saved links and workspaces, with favourites and recents
• Folders to group workspaces
• Side panel (Chrome) / sidebar (Firefox) next to the page, plus a full-page dashboard
• Shortcuts: Alt+Shift+Y opens YATM, Alt+Shift+D the dashboard, Alt+Shift+S saves the current tab; right-click › Save to workspace

NOTHING GETS LOST
• Tabs that aren't in a workspace are kept as an "Unsorted" workspace when you switch away
• Every delete can be undone
• Automatic snapshots every 6 hours and before any import, restorable from Settings
• Export and import JSON backups; YATM 1.x backups import too, and updating from 1.x migrates your data

PRIVATE BY DESIGN
No account, no server, no analytics. Everything stays in your browser's local storage.

Open source: https://github.com/TLacault/tab-manager

## Chrome privacy practices

Single purpose: Organise browser tabs into workspaces, one per window, and switch between them.

Permission justifications:
- tabs: Reads and manages the window's tabs to save them into workspaces and swap them when switching workspace.
- storage: Stores workspaces, saved links and backups locally in the browser.
- contextMenus: Adds a "Save to workspace" item to the right-click menu to save the current page or a link into a workspace.
- favicon: Shows each saved tab's and link's site icon, read from the browser's favicon cache.
- sidePanel: Opens YATM in the side panel to manage and switch workspaces next to the current page.
- Remote code: No, all code is in the package.

Data usage: no user data collected. Certify: not sold to third parties; not used for purposes unrelated to the single purpose; not used for creditworthiness or lending.

## Firefox
Licence: All rights reserved · Support site: https://github.com/TLacault/tab-manager/issues
Notes for reviewers: built with WXT + Vue 3 + Vite. Build: `pnpm install && pnpm build:firefox` (Node 20+, pnpm 10); output in `.output/firefox-mv3`. The innerHTML warnings come from Vue's runtime and @paper-design/shaders, not app code.
