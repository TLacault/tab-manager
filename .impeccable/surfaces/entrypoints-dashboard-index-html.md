---
version: 1
slug: "entrypoints-dashboard-index-html"
primary_target: "entrypoints/dashboard/index.html"
related_targets: ["entrypoints/sidepanel/index.html"]
---

# Surface: YATM dashboard + side panel (Operate)

Audience: one person, many projects, many tabs; keyboard first, dim room, big monitor, many visits a day.
Job: see and switch workspaces, see this window's live tabs, keep saved resources, find anything fast.
Constraints: Chrome MV3 + Firefox; side panel ~360px and full tab ≥1280px share one app; local only.

## Direction contract
THESIS: The workspace switcher is a sorting rack of pigeonholes: every project is a labelled cubby holding its own bundle of tabs. Refuses the category default of a grey sidebar list with one blue accent and card grids.
OWN-WORLD: Dark lacquered sorting-frame green (#141b18 ground, #1c2521 cells, hairline #2b3833 dividers), enamel-yellow label plates (#e9c54a) for the active cubby and primary action, per-workspace enamel colours as cubby tags; Geist for UI, Geist Mono for counts and keys. Square-ish 6px corners, 1px rules, no glass, no gradients.
STORY: Open the panel, read which cubby this window holds, see its live tabs and saved collections, jump to another cubby with one key, pull any link out of any cubby via ⌘K.
FIRST VIEWPORT: Left rail = the rack: folders as shelf labels, workspaces as cubbies with tab-count numerals and a favicon stack. Main = active workspace: name plate, switch/open actions top right, "Open now" live list left, collections right. ⌘K bar at top of main. Side panel: rack fills the view, cubby detail slides in.
FORM: candidate 7 of 7 (mail sorting rack / pigeonholes); seed key aa207c2e. Raises: grid discipline from the Crouwel specimen (the rack is a true grid, counts align on a column); stepped state change from the acetate manual (switching is a short two-step slide, no float).
FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
