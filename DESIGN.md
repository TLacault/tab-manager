---
name: YATM
description: Window-bound workspaces for people with too many tabs; a quiet, keyboard-first tool in the Linear idiom.
colors:
  ground: "#0c0d0f"
  sidebar: "#101113"
  surface: "#17181b"
  surface-raised: "#1d1e22"
  hover-wash: "rgb(255 255 255 / 0.045)"
  active-wash: "rgb(255 255 255 / 0.075)"
  hairline: "rgb(255 255 255 / 0.075)"
  hairline-strong: "rgb(255 255 255 / 0.12)"
  ink: "#eeeff1"
  ink-muted: "#a1a5ad"
  ink-faint: "#7d828c"
  indigo: "#6b77ec"
  indigo-hover: "#7c87f2"
  indigo-wash: "rgb(107 119 236 / 0.16)"
  on-indigo: "#ffffff"
  live-green: "#4cb782"
  danger-coral: "#ec6a5e"
  light-ground: "#fcfcfd"
  light-sidebar: "#f5f5f7"
  light-surface: "#ffffff"
  light-surface-raised: "#f7f7f9"
  light-ink: "#17181c"
  light-ink-muted: "#565a63"
  light-ink-faint: "#6c707a"
  light-indigo: "#5e6ad2"
  light-indigo-hover: "#525dc4"
  light-live-green: "#2f9a68"
  light-danger-coral: "#d1453b"
  ws-indigo: "#6b77ec"
  ws-cyan: "#26b5ce"
  ws-green: "#4cb782"
  ws-amber: "#e2b93b"
  ws-orange: "#f2994a"
  ws-coral: "#ec6a5e"
  ws-violet: "#b483f5"
  ws-slate: "#95a2b3"
typography:
  display:
    fontFamily: "Inter Variable, ui-sans-serif, system-ui, -apple-system, sans-serif"
    fontSize: "clamp(20px, 3.2vw, 26px)"
    fontWeight: 600
    lineHeight: 1.2
    letterSpacing: "-0.02em"
    fontFeature: "'cv11', 'ss03'"
  palette-input:
    fontFamily: "Inter Variable, ui-sans-serif, system-ui, sans-serif"
    fontSize: "15px"
    fontWeight: 400
    lineHeight: 1.5
  title:
    fontFamily: "Inter Variable, ui-sans-serif, system-ui, sans-serif"
    fontSize: "14px"
    fontWeight: 600
    lineHeight: 1.5
    letterSpacing: "-0.01em"
  body-large:
    fontFamily: "Inter Variable, ui-sans-serif, system-ui, sans-serif"
    fontSize: "13.5px"
    fontWeight: 400
    lineHeight: 1.5
  body:
    fontFamily: "Inter Variable, ui-sans-serif, system-ui, sans-serif"
    fontSize: "13px"
    fontWeight: 400
    lineHeight: 1.5
    fontFeature: "'cv11', 'ss03'"
  ui:
    fontFamily: "Inter Variable, ui-sans-serif, system-ui, sans-serif"
    fontSize: "12.5px"
    fontWeight: 500
    lineHeight: 1.5
  section-heading:
    fontFamily: "Inter Variable, ui-sans-serif, system-ui, sans-serif"
    fontSize: "12.5px"
    fontWeight: 600
    lineHeight: 1.5
  meta:
    fontFamily: "Inter Variable, ui-sans-serif, system-ui, sans-serif"
    fontSize: "12px"
    fontWeight: 400
    lineHeight: 1.5
  label:
    fontFamily: "Inter Variable, ui-sans-serif, system-ui, sans-serif"
    fontSize: "11.5px"
    fontWeight: 500
    lineHeight: 1.5
  micro:
    fontFamily: "Inter Variable, ui-sans-serif, system-ui, sans-serif"
    fontSize: "11px"
    fontWeight: 500
    lineHeight: 1
  avatar-initial:
    fontFamily: "Inter Variable, ui-sans-serif, system-ui, sans-serif"
    fontSize: "10.5px"
    fontWeight: 650
    lineHeight: 1
rounded:
  hairline: "2px"
  xs: "4px"
  avatar: "5px"
  sm: "6px"
  md: "8px"
  lg: "10px"
  xl: "12px"
  pill: "999px"
  round: "50%"
spacing:
  "1": "2px"
  "2": "4px"
  "3": "6px"
  "4": "8px"
  "5": "10px"
  "6": "12px"
  "7": "16px"
  "8": "20px"
  "9": "28px"
  "10": "32px"
  "11": "48px"
components:
  button-secondary:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    typography: "{typography.ui}"
    rounded: "{rounded.sm}"
    padding: "0 10px"
    height: "28px"
  button-secondary-hover:
    backgroundColor: "{colors.surface-raised}"
  button-primary:
    backgroundColor: "{colors.indigo}"
    textColor: "{colors.on-indigo}"
    typography: "{typography.ui}"
    rounded: "{rounded.sm}"
    padding: "0 10px"
    height: "28px"
  button-primary-hover:
    backgroundColor: "{colors.indigo-hover}"
  button-ghost:
    textColor: "{colors.ink-muted}"
    typography: "{typography.ui}"
    rounded: "{rounded.sm}"
    padding: "0 10px"
    height: "28px"
  button-ghost-hover:
    backgroundColor: "{colors.hover-wash}"
    textColor: "{colors.ink}"
  icon-button:
    textColor: "{colors.ink-faint}"
    rounded: "{rounded.sm}"
    size: "26px"
  icon-button-hover:
    backgroundColor: "{colors.active-wash}"
    textColor: "{colors.ink}"
  field:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    typography: "{typography.body}"
    rounded: "{rounded.sm}"
    padding: "0 10px"
    height: "32px"
  nav-item:
    textColor: "{colors.ink-muted}"
    typography: "{typography.ui}"
    rounded: "{rounded.sm}"
    padding: "0 8px"
    height: "30px"
  nav-item-selected:
    backgroundColor: "{colors.active-wash}"
    textColor: "{colors.ink}"
  link-row:
    textColor: "{colors.ink}"
    typography: "{typography.body}"
    rounded: "{rounded.sm}"
    padding: "0 10px"
    height: "36px"
  link-row-hover:
    backgroundColor: "{colors.hover-wash}"
  status-pill:
    textColor: "{colors.ink-faint}"
    typography: "{typography.label}"
    rounded: "{rounded.pill}"
    padding: "0 8px"
    height: "22px"
  status-pill-live:
    textColor: "{colors.live-green}"
  collection-card:
    rounded: "{rounded.lg}"
    padding: "4px"
  menu:
    backgroundColor: "{colors.surface}"
    rounded: "{rounded.lg}"
    padding: "4px"
    width: "220px"
  palette:
    backgroundColor: "{colors.surface}"
    rounded: "{rounded.xl}"
    width: "min(640px, calc(100vw - 24px))"
  palette-item:
    typography: "{typography.body}"
    rounded: "{rounded.md}"
    padding: "0 10px"
    height: "38px"
  palette-item-selected:
    backgroundColor: "{colors.active-wash}"
  segmented-control:
    backgroundColor: "{colors.sidebar}"
    rounded: "{rounded.md}"
    padding: "2px"
  segmented-option-selected:
    backgroundColor: "{colors.surface-raised}"
    textColor: "{colors.ink}"
    rounded: "{rounded.sm}"
    height: "26px"
  avatar:
    textColor: "{colors.ink}"
    typography: "{typography.avatar-initial}"
    rounded: "{rounded.avatar}"
    size: "18px"
  kbd:
    backgroundColor: "{colors.surface-raised}"
    textColor: "{colors.ink-muted}"
    typography: "{typography.micro}"
    rounded: "{rounded.xs}"
    padding: "2px 5px"
  active-badge:
    backgroundColor: "{colors.indigo-wash}"
    textColor: "{colors.indigo}"
    typography: "{typography.micro}"
    rounded: "{rounded.xs}"
    padding: "1px 6px"
  toast:
    backgroundColor: "{colors.surface-raised}"
    textColor: "{colors.ink}"
    typography: "{typography.ui}"
    rounded: "{rounded.lg}"
    padding: "8px 8px 8px 12px"
---

# Design System: YATM

## Overview

**Creative North Star: "The Quiet Console"**

YATM is a modern SaaS tool in the Linear idiom: a near-black, neutral workspace where structure comes from hairlines and tonal steps, not from decoration. The user's own tabs and workspace names are the only content with weight; chrome recedes into faint gray, and a single indigo accent marks what is actionable or selected. Density is high but calm: 13px body, 28–38px row heights, generous gutters between sections.

Motion is part of the system, not garnish. Everything moves on two durations (120ms for state, 200ms for spatial change) and one decelerating curve, so switching workspaces, opening the palette, collapsing a collection and reordering a row all feel like one material. Dark is the default theme; light mirrors every token one-for-one.

The previous "mail-sorting rack" direction was rejected by the user and is not part of this system.

**Key Characteristics:**
- Neutral near-black ground with three tonal steps (ground, sidebar, surface) and white-alpha hairlines.
- One indigo accent; green means only "open in this window".
- Inter Variable throughout, small and precise (11–15px in the app, one 20–26px display on Welcome).
- 6px default radius; 10–12px for cards, menus and dialogs; pills only for status.
- Hover-revealed row actions; nothing competes with content at rest.
- 120ms / 200ms motion on cubic-bezier(0.2, 0.8, 0.2, 1), with view transitions, row FLIP and @starting-style entrances.

## Colors

A neutral graphite palette with cool-gray inks, one indigo voice and one green signal.

### Primary
- **Linear Indigo** (indigo; light theme light-indigo): primary buttons, focus rings, the selected drop target, the "Active" tab badge, the caret, selection wash, the logo tile. Hover lightens in dark (indigo-hover) and deepens in light (light-indigo-hover).
- **Indigo Wash** (indigo-wash): soft fill behind accent states: focus halo on fields, drop-over groups and collections, the unbound-window banner, text selection.

### Secondary
- **Live Green** (live-green): reserved for "this workspace is open in this window": the sidebar live dot with its 3px halo, the status pill, success toast dots.

### Tertiary
- **Danger Coral** (danger-coral): destructive menu items, delete icon-button hover, error toast dots. Never a fill.
- **Workspace Tints** (ws-indigo through ws-slate, eight hues): per-workspace identity, used only through the avatar (22% tint fill, 85% tint text via color-mix in oklab) and menu swatches. Amber also colors the "favourite" star.

### Neutral
- **Ground** (ground): main content background.
- **Sidebar** (sidebar): the left rail and segmented-control track; one step above ground.
- **Surface** (surface): popovers, menus, palette, dialogs, fields, secondary buttons.
- **Surface Raised** (surface-raised): toasts, kbd keys, palette footer, selected segment, secondary-button hover.
- **Hover / Active Wash** (hover-wash, active-wash): translucent white overlays for row hover and selected/pressed states; they work on any of the grounds.
- **Hairline / Hairline Strong** (hairline, hairline-strong): 1px dividers and card borders; strong for inputs, buttons, dashed empty states.
- **Ink / Ink Muted / Ink Faint** (ink, ink-muted, ink-faint): primary text; secondary text and nav labels; hosts, counts, group labels and icons.

### Named Rules
**The One Voice Rule.** Indigo is the only chromatic UI color. It marks the one primary action per view, focus, and selection; nothing else gets it.

**The Green Means Here Rule.** Green appears only for "open in this window" and success. Never use it as a decorative or brand color.

**The Tint-Through-Avatar Rule.** Workspace colors live only in the avatar and swatches. Rows, headers and cards stay neutral regardless of workspace color.

## Typography

**Display Font:** Inter Variable (with ui-sans-serif, system-ui, -apple-system, sans-serif)
**Body Font:** Inter Variable
**Label/Mono Font:** Inter Variable, with tabular-nums for counts and timestamps

**Character:** One family, set small and tight, with the cv11 and ss03 alternates on (single-storey a, rounder punctuation). Hierarchy comes from weight (400 / 450 / 500 / 600) and ink tone, not size jumps.

### Hierarchy
- **Display** (600, clamp(20px, 3.2vw, 26px), 1.2, -0.02em): Welcome screen headline only.
- **Palette input** (400, 15px): the command palette query field.
- **Title** (600, 14px, -0.01em): workspace name in the header bar, Settings dialog title.
- **Body large** (400, 13.5px): Welcome name field.
- **Body** (400, 13px, 1.5): default text, link titles (450 weight), sidebar brand (600, -0.01em).
- **UI** (500, 12.5px): buttons, menu items, toasts, settings copy; at 600 it is the section heading (Open tabs, Collections, collection names).
- **Meta** (400, 12px): hostnames, counts (tabular-nums, ink-faint), sidebar folder labels (500), empty-state hints.
- **Label** (500, 11.5px): status pill, palette group headers, menu labels, palette footer.
- **Micro** (500, 11px): kbd keys, the "Active" badge, the 20px header avatar initial.
- **Avatar initial** (650, 10.5px): 18px sidebar avatars.

### Named Rules
**The Small Steps Rule.** The app ramp is 11, 11.5, 12, 12.5, 13, 13.5, 14, 15px. Half-pixel steps are deliberate; do not round them to whole pixels or add sizes between.

**The Weight Not Size Rule.** Distinguish headings by weight (600) and ink, not by size. Nothing inside the app exceeds 15px except the Welcome display.

## Layout

Two-pane app: a fixed 248px sidebar and a fluid main column. Below 700px viewport width (the side panel, ~380px) the sidebar and a workspace take turns in a single pane, sliding 12px sideways on swap. The main column is a 48px header bar (20px left / 12px right padding, hairline bottom) above a scrolling content area (16px 20px 48px padding). The content is a container-query grid: one column, becoming two equal columns (Open tabs | Collections) at 900px container width with a 32px gap (28px single-column). Under 520px container width, padding tightens to 8px and the status pill drops its text.

Spacing runs on a 2/4px base: 2, 4, 6, 8, 10, 12, 16, 20, 28, 32, 48px. Row gaps are 1–2px in lists, 6px between collection cards, 12px between sidebar groups. Row heights: 22 (folder header, status pill), 26 (icon buttons, segments), 28 (buttons, group heads), 30 (nav and menu items), 32 (fields, section heads), 36 (link rows, Welcome controls), 38 (palette items), 48 (header bars), 52 (palette and Settings headers).

Overlays: palette min(640px, 100vw − 24px) at 12vh from the top; Settings min(560px, 100vw − 20px); menus 220px min; toasts fixed bottom-right 16px (stretched full-width in narrow layouts).

## Elevation & Depth

Flat by default. Depth on the page comes from tonal layering (ground → sidebar → surface → surface raised) and hairlines. Shadows are reserved for floating layers that sit above the page, where a single composite shadow plus a 1px ring does the work of a border. Dialogs dim the page with a 45% black backdrop.

### Shadow Vocabulary
- **Pop** (`box-shadow: 0 0 0 1px rgb(255 255 255 / 0.06), 0 4px 8px rgb(0 0 0 / 0.25), 0 16px 48px -8px rgb(0 0 0 / 0.6)`; light: `0 0 0 1px rgb(0 0 0 / 0.06), 0 4px 8px rgb(0 0 0 / 0.04), 0 16px 40px -8px rgb(0 0 0 / 0.16)`): menus, command palette, Settings, toasts.
- **Button lift** (`box-shadow: 0 1px 2px rgb(0 0 0 / 0.2)`): primary button and selected segment only.
- **Focus halo** (`box-shadow: 0 0 0 3px` indigo-wash): focused fields and drop-target collections; inline edit uses a 1px indigo ring plus 4px wash.
- **Live halo** (`box-shadow: 0 0 0 3px` green at 20%): the sidebar live dot; the status-pill dot pulses to 4px over 2.4s.
- **Mark glow** (`box-shadow: 0 8px 24px -6px` indigo at 60%): the Welcome logo mark only.

### Named Rules
**The Float-Only Shadow Rule.** If it is in the page flow, it has no shadow. Pop is for things that float over content.

## Shapes

Small, consistent rounding. 6px is the default for every interactive element (buttons, icon buttons, fields, nav items, rows, menu items, focus outlines). Containers step up: 8px for palette items and the segmented track, 10px for collection cards, menus, toasts, banners and empty states, 12px for the palette and Settings dialogs and the Welcome mark. Small tokens: 4px for kbd, favicons, the Active badge and inline edit; 5px for workspace avatars and palette swatches; 2px for the drop-indicator line. Fully round only for status pills (999px) and dots and color swatches (50%). Borders are always 1px hairlines; empty states use a dashed hairline-strong border.

## Components

### Buttons
Compact and quiet; the primary is the only filled one in view.
- **Shape:** gently rounded (6px), 28px tall, 10px side padding, 12.5px / 500, 14px icon with 6px gap. Welcome controls scale to 36px tall, 14px padding.
- **Primary:** indigo fill, white text, transparent border, 1px button-lift shadow.
- **Secondary:** surface fill with hairline-strong border; hover steps to surface raised.
- **Ghost:** transparent, ink muted; hover gets hover wash and ink.
- **Icon button:** 26px square (22px in group heads), ink faint; hover active wash and ink; danger variant turns coral on hover.
- **Hover / Press:** background and color at 120ms; press scales to 0.98. Disabled is 45% opacity.

### Chips
- **Status pill:** 22px pill with hairline border, 11.5px label and a 6px dot. Live variant is green text, 30% green border, pulsing dot; other-window variant has an indigo dot.
- **Active badge:** 11px / 500 indigo text on indigo wash, 4px radius, appended to the active tab row.
- **Kbd:** 11px / 500 on surface raised, hairline border, 4px radius, 18px min width.

### Cards / Containers
- **Collection card:** 10px radius, hairline border, sidebar tint at 60% over ground, 4px internal padding, 30px header with chevron and hover-revealed actions. Drop-over swaps border to indigo with wash fill and focus halo.
- **Empty state:** 20px padding, dashed hairline-strong border, 10px radius, centered 500-weight message with 12px faint hint.
- **Shadow strategy:** none in flow (see Elevation).

### Inputs / Fields
- **Style:** 32px tall, surface fill, hairline-strong border, 6px radius, ink-faint placeholder, indigo caret.
- **Focus:** border turns indigo with a 3px indigo-wash halo (120ms); no outline.
- **Inline edit:** in-place text input with 1px indigo ring and 4px wash, 4px radius; Enter saves, Esc cancels.

### Navigation
- **Sidebar:** sidebar ground with hairline right edge. 48px brand row (20px indigo logo tile, 13px / 600 name). Search row with Ctrl K keys. Folder groups with 12px / 500 faint toggles and rotating chevrons; workspace items are 30px rows: avatar, name, count, with live dot or elsewhere icon. Hover: hover wash; selected: active wash and ink. On hover the count fades and a swap button slides in from 4px right.
- **Header bar:** breadcrumb (faint folder › chevron › 20px avatar + 14px / 600 title), status pill, primary Switch, ⋯ menu.
- **Narrow:** single pane, slide-back transition between list and detail.

### Link Row (signature)
36px rows: 16px favicon (4px radius, letter fallback), title at 450, faint 12px host. Hover wash; actions fade and slide in from 4px right; a starred row keeps its amber star visible. Drop position is a 2px indigo line inset 8px. Hosts hide under 380px container width.

### Command Palette (signature)
Centered dialog at 12vh, 12px radius, Pop shadow, 45% backdrop. 52px search bar with 15px input and 16px icon; grouped results (11.5px faint group headers); 38px items, 8px radius, selected item in active wash with an enter arrow sliding in; surface-raised footer with kbd hints.

### Menu
Popover menu, 220px min, 4px padding, 10px radius, Pop shadow. 30px items, 12.5px, 14px faint icons, 9px gap; hover active wash; destructive items coral; hairline separators bleed to the edges; color swatches as 18px circles that scale to 1.12 on hover, checked shown by a 2px surface + 1.5px color double ring.

### Toast
Bottom-right stack, surface raised, 10px radius, Pop shadow, 12.5px / 500 text, a 6px green (or coral) dot, an indigo text action with wash hover.

### Motion
- **Tokens:** fast 120ms (color, background, opacity), med 200ms (transform, layout, enter). Ease cubic-bezier(0.2, 0.8, 0.2, 1) for everything spatial; ease-in-out cubic-bezier(0.65, 0, 0.35, 1) only for the looping status pulse.
- **Workspace change:** same-document view transition on the main pane (view-transition-name: main), 180ms; old content fades up 3px, new rises from 4px.
- **Lists:** TransitionGroup on tabs, collections, sidebar items and toasts. Enter from 4px above with fade (200ms), leave fades at 120ms (absolutely positioned so siblings don't jump), reorders FLIP on 200ms.
- **Collapse:** collections and folders animate grid-template-rows 1fr ↔ 0fr with opacity (200ms); chevrons rotate 90° on the same timing.
- **Entrances:** menus/popovers and dialogs use @starting-style with display/overlay allow-discrete: popovers from translateY(−4px) scale(0.98), palette from −6px, Settings from +8px; backdrops fade in. Toasts enter from 8px below at 0.98 scale. Welcome rises 8px over 400ms.
- **Reduced motion:** all animations and transitions collapse to 1ms; view transitions are skipped entirely.

## Do's and Don'ts

### Do:
- **Do** build every surface from the token set: ground, sidebar, surface, surface raised, and the white-alpha washes and hairlines.
- **Do** keep one indigo primary action per view, and keep green strictly for "open in this window" and success.
- **Do** use the recorded type ramp (11, 11.5, 12, 12.5, 13, 13.5, 14, 15px; display clamp(20px, 3.2vw, 26px) on Welcome only).
- **Do** use 6px for controls, 8/10/12px for containers by size, 999px only for status pills.
- **Do** animate with the two durations (120ms, 200ms) and cubic-bezier(0.2, 0.8, 0.2, 1); animate opacity, transform and grid-template-rows, never height.
- **Do** reveal row and group actions on hover and focus-within, and keep them keyboard reachable.
- **Do** mirror every new token in the light theme.

### Don't:
- **Don't** put shadows on in-flow elements; Pop is for floating layers only.
- **Don't** spread workspace tint colors beyond the avatar and swatches.
- **Don't** reintroduce wallpaper, grain, blur or the rejected mail-sorting-rack styling.
- **Don't** add display-size type inside the app chrome; hierarchy is weight and ink.
- **Don't** add new durations or easings per component.
