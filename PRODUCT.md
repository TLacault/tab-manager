# Product

**Name:** YATM (Yet Another Tab Manager)
**Platform:** browser extension, Chrome (MV3) and Firefox
**Register:** product / Operate

## Who
One person with far too many tabs: a developer or student juggling several projects at once (a client site, coursework, a side project). Uses it many times a day, mostly by keyboard, often in a dim room at a big monitor.

## Job
Keep each project's tabs in its own **workspace**. Switching workspace swaps the open tabs of the window for that project's tabs, so the tab strip only shows what you are working on. Each workspace also keeps **resources**: saved links (docs, dashboards, repos) grouped in collections that stay saved even when not open.

## Must keep (from v1)
Workspaces grouped in folders · open tabs synced live per workspace · resource collections · global search over workspaces, tabs and resources · favourites and recents · drag and drop · keyboard shortcuts · export/import JSON · data stays local, no cloud, no tracking.

## Lessons from v1
- v1 lost user data once (a recovery script exists): data safety is a feature. Automatic local snapshots and v1 import are required.
- v1 polled every second and synced every tab of every window into one workspace: sync must be event-driven and per window.
- Wallpaper, grain and blur settings were decoration, not the job.

## Tone
Quiet, fast, precise. The tool disappears behind the user's own tabs. No marketing voice in the UI.
