---
version: 1
slug: "entrypoints-dashboard-index-html"
primary_target: "entrypoints/dashboard/index.html"
related_targets: ["entrypoints/sidepanel/index.html"]
---

# Surface: YATM dashboard + side panel (Operate)

Audience: one person, many projects, many tabs; keyboard first, many visits a day.
Job: see and switch workspaces, see this window's live tabs, keep saved resources, find anything fast.
Constraints: Chrome MV3 + Firefox; side panel ~380px and full tab ≥1280px share one app; local only.

## Direction contract
THESIS: Pinned by Tim (2026-12-21): a modern SaaS tool in the Linear idiom, practical and beautiful, with clean animation. Replaces the earlier sorting-rack direction (seed aa207c2e), which Tim rejected.
OWN-WORLD: Neutral near-black (#0c0d0f ground, #101113 sidebar, #17181b popovers), hairline white-alpha borders, one indigo accent (#6b77ec), green for "open in this window", tinted letter avatars per workspace. Inter Variable, 13px body, 600 headings. 6px radii, 10–12px for cards and dialogs.
STORY: Open the panel, see which workspace this window holds (green dot), its live tabs and collections; switch with one click or Ctrl K.
FIRST VIEWPORT: Left sidebar (logo, Search ⌘K, workspace groups and folders, New workspace). Main: breadcrumb header (folder › avatar + name), status pill, Switch primary, ⋯ menu; two sections below, Open tabs list and Collections cards.
FORM: brief-pinned Linear-style SaaS; no roll applies.
FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
