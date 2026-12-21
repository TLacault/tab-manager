---
name: YATM
description: Window-bound workspaces for people with too many tabs, laid out as a sorting rack of labelled cubbies.
colors:
  plate: "#e9c54a"
  plate-hi: "#f2d469"
  plate-ink: "#1c1705"
  ground: "#111815"
  rack: "#151d1a"
  cell: "#1b2521"
  cell-hi: "#222e29"
  cell-press: "#283630"
  rule: "#2a3833"
  rule-hi: "#3a4b44"
  text: "#e9ede7"
  text-2: "#b0bcb5"
  text-3: "#8a9891"
  danger: "#f07a5c"
  ok: "#5cc4b5"
  light-ground: "#e9ece6"
  light-rack: "#dfe4dc"
  light-cell: "#f7f8f5"
  light-cell-hi: "#ffffff"
  light-cell-press: "#eef1ea"
  light-rule: "#cbd3ca"
  light-rule-hi: "#b3beb3"
  light-text: "#16201b"
  light-text-2: "#435049"
  light-text-3: "#5c6a63"
  light-plate: "#e3b92f"
  light-plate-hi: "#ecc645"
  light-danger: "#b8401f"
  light-ok: "#1f7f73"
  enamel-yellow: "#e9c54a"
  enamel-vermilion: "#e8693f"
  enamel-teal: "#3fb6a8"
  enamel-cornflower: "#6a95f0"
  enamel-lilac: "#a885ea"
  enamel-leaf: "#82c46e"
  enamel-rose: "#e27fae"
  enamel-kraft: "#c9a77a"
typography:
  display:
    fontFamily: "Geist Variable, ui-sans-serif, system-ui, sans-serif"
    fontSize: "clamp(24px, 4vw, 32px)"
    fontWeight: 680
    lineHeight: 1.1
    letterSpacing: "-0.025em"
  headline:
    fontFamily: "Geist Variable, ui-sans-serif, system-ui, sans-serif"
    fontSize: "20px"
    fontWeight: 640
    lineHeight: 1.2
    letterSpacing: "-0.015em"
  title:
    fontFamily: "Geist Variable, ui-sans-serif, system-ui, sans-serif"
    fontSize: "17px"
    fontWeight: 640
  body:
    fontFamily: "Geist Variable, ui-sans-serif, system-ui, sans-serif"
    fontSize: "13.5px"
    fontWeight: 400
    lineHeight: 1.45
    fontFeature: "'ss01'"
  label:
    fontFamily: "Geist Variable, ui-sans-serif, system-ui, sans-serif"
    fontSize: "11.5px"
    fontWeight: 600
    letterSpacing: "0.08em"
  count:
    fontFamily: "Geist Mono Variable, ui-monospace, monospace"
    fontSize: "11.5px"
    fontWeight: 400
    fontFeature: "'tnum'"
  key:
    fontFamily: "Geist Mono Variable, ui-monospace, monospace"
    fontSize: "10.5px"
    fontWeight: 500
    lineHeight: 1
rounded:
  sm: "4px"
  md: "6px"
  dialog: "10px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "12px"
  lg: "16px"
  xl: "24px"
  section: "40px"
components:
  button:
    backgroundColor: "{colors.cell}"
    textColor: "{colors.text}"
    rounded: "{rounded.md}"
    padding: "0 11px"
    height: "30px"
  button-hover:
    backgroundColor: "{colors.cell-hi}"
  button-primary:
    backgroundColor: "{colors.plate}"
    textColor: "{colors.plate-ink}"
    rounded: "{rounded.md}"
    padding: "0 11px"
    height: "30px"
  button-primary-hover:
    backgroundColor: "{colors.plate-hi}"
  button-ghost:
    textColor: "{colors.text-2}"
    rounded: "{rounded.md}"
    padding: "0 11px"
    height: "30px"
  icon-button:
    textColor: "{colors.text-3}"
    rounded: "{rounded.sm}"
    size: "26px"
  field:
    backgroundColor: "{colors.ground}"
    textColor: "{colors.text}"
    rounded: "{rounded.md}"
    padding: "0 10px"
    height: "32px"
  rack-cell:
    backgroundColor: "{colors.ground}"
    textColor: "{colors.text}"
    padding: "0 10px"
    height: "38px"
  rack-cell-here:
    backgroundColor: "{colors.plate}"
    textColor: "{colors.plate-ink}"
  shelf-label:
    backgroundColor: "{colors.cell}"
    textColor: "{colors.text-2}"
    typography: "{typography.label}"
    rounded: "{rounded.sm}"
    height: "20px"
  link-row:
    textColor: "{colors.text}"
    rounded: "{rounded.md}"
    height: "34px"
  palette:
    backgroundColor: "{colors.cell}"
    textColor: "{colors.text}"
    rounded: "{rounded.dialog}"
    width: "min(640px, calc(100vw - 24px))"
  key-cap:
    textColor: "{colors.text-2}"
    typography: "{typography.key}"
    rounded: "{rounded.sm}"
    padding: "2px 5px"
---

# Design System: YATM

## Overview

**Creative North Star: "The Sorting Rack"**

YATM is a mail-room sorting frame lacquered dark green. Every project is a labelled cubby; folders are the shelf labels screwed to the frame; the cubby this window holds wears an enamel-yellow plate. The rack is a true grid: names run in one column, tab counts align on a ruled column at the right edge, and 1px rules divide the frame rather than cards floating on a void.

The register is product, not marketing. The surface is dense, quiet and keyboard-first, built for a dim room and many visits a day. It has two colour voices only: the green-grey neutrals of the frame and the enamel colours of the label plates (one yellow for "here" and the primary action, eight enamels as per-workspace tags). There is no glass, no gradient, no wallpaper and no grain. Motion is stepped rather than floated: switching workspace lands in two frames, like a drawer clicking into a stop.

Dark is the default theme. Light ("paper") is an opt-in theme that keeps the same roles and the same enamel plate.

**Key Characteristics:**
- Ruled grid rack with a right-aligned mono count column.
- One enamel-yellow plate marks this window's cubby and the single primary action.
- Per-workspace enamel tag colours, carried onto the workspace name plate.
- 1px rules and tonal steps for structure; shadows only on floating layers.
- Geist for UI, Geist Mono for counts, keys and timestamps.
- Stepped, short motion; nothing bounces or floats.

## Colors

A green-black frame with a single enamel-yellow plate and eight enamel tags; everything else is tonal green-grey.

### Primary
- **Enamel Plate Yellow** (`plate`): the cubby this window holds, the primary button, the theme segment's checked state, focus rings, the caret, the selection highlight, drop indicators and the active-tab bar. `plate-hi` is its hover only. Text on it is always **Plate Ink** (`plate-ink`), never white.

### Secondary
- **Enamel Tags** (`enamel-yellow` through `enamel-kraft`): one per workspace, chosen from a fixed set of eight. They appear as the 8px square tag in a rack cell, the 16px swatch in the palette, and as the full background of the workspace name plate (with Plate Ink text).

### Tertiary
- **Live Teal** (`ok`): the "open in this window" status dot and text only.
- **Signal Vermilion** (`danger`): destructive menu items, delete hover, error toasts.

### Neutral
- **Frame Ground** (`ground`): app background, the inside of rack cubbies, field and search backgrounds.
- **Rack Lacquer** (`rack`): the left rail.
- **Cell** (`cell`), **Cell Lit** (`cell-hi`), **Cell Pressed** (`cell-press`): resting buttons and dialogs, hover and selected rows, pressed and palette-selected items.
- **Rule** (`rule`) and **Rule Raised** (`rule-hi`): dividers between cubbies and sections; borders on buttons, fields, dialogs and key caps.
- **Ink** (`text`), **Ink Second** (`text-2`), **Ink Third** (`text-3`): titles and body; labels and secondary actions; hosts, counts, placeholders and hints.
- The `light-*` set is the opt-in paper theme. It maps one-to-one onto the same roles; Plate Ink is shared by both themes.

### Named Rules
**The One Plate Rule.** Enamel yellow means "here" or "do this". One cubby and at most one primary button carry it at a time; never use it as decoration.

**The Enamel-Is-Identity Rule.** Workspace colour comes only from the eight enamels and only marks that workspace (tag, swatch, name plate). New colours are not invented per surface.

## Typography

**Display Font:** Geist Variable (with ui-sans-serif, system-ui)
**Label/Mono Font:** Geist Mono Variable (with ui-monospace)

**Character:** Geist is a neutral, engineered grotesk that stays out of the user's tab titles; Geist Mono carries anything counted or typed (tab counts, key caps, snapshot times), so numbers line up on the rack's count column.

### Hierarchy
- **Display** (680, clamp(24px, 4vw, 32px), 1.1): the first-run welcome heading only.
- **Headline** (640, 20px, 1.2; 17px below a 520px container): the workspace name on its name plate.
- **Title** (640, 17px): dialog headings (Settings).
- **Body** (400, 13.5px, 1.45): rows, names, prose; welcome copy capped at 56ch. Secondary text steps down to 12-12.5px in Ink Third.
- **Label** (600, 11-11.5px, 0.08em, uppercase): folder shelf labels, column heads ("Open now", "Collections"), palette groups, menu groups, settings section heads. These are the labels on the frame, always attached to the content they name.
- **Count** (Geist Mono, 11.5px, tabular): tab counts, saved counts, snapshot times.
- **Key** (Geist Mono 500, 10.5px): key caps.

### Named Rules
**The Counted-In-Mono Rule.** Any number the user scans (counts, times, shortcuts) is set in Geist Mono with tabular figures, right-aligned where it sits in a column.

## Layout

The dashboard is a two-column grid: a fixed 272px rack rail on the left and the active workspace on the right. Search sits at the top of the rail on both the dashboard and the side panel, so it is in the same place everywhere. Below the rail's width (the side panel, ~360px) the app collapses to one column: the rack fills the view and a workspace opens as a detail view with a back arrow.

The workspace view is a container-query surface. Its header (18px 24px padding) holds the name plate, meta line and actions, ruled off by a 1px rule. The body is a single column with 28px gaps, becoming two columns ("Open now" at 1.1fr, "Collections" at 1fr, 40px gap) from an 820px container width. Below 520px the header wraps and the primary action goes full-width.

Rhythm is tight: 4/8/12/16/24px steps, 40px between major columns. Rows are 34-38px tall; controls are 26-32px. Density is deliberate: this is a tool used all day, not a page.

### Named Rules
**The True Grid Rule.** In the rack, every cubby uses the same columns (tag, name, favicon slips, count), and the count column is separated by a vertical 1px rule. A new rack element joins those columns rather than adding its own.

## Elevation & Depth

Flat at rest. Structure comes from tonal steps (ground, rack, cell, cell-hi) and 1px rules, never from shadow. Shadows exist only on layers that float above the frame: the command palette, the settings dialog, menus and toasts. Modal backdrops dim the frame with a green-black scrim (rgb(5 10 8 / 0.55)); there is no blur.

### Shadow Vocabulary
- **Lift** (`--shadow`): reserved small lift; a 1px hairline under a soft 24px fall-off.
- **Float** (`--shadow-lg`): palette, settings, menus, toasts. Each theme defines its own, softer in light.

### Named Rules
**The Flat Frame Rule.** Nothing attached to the rack casts a shadow. If it does not float over the frame, it is separated by a rule or a tone, not a shadow.

## Shapes

Square-ish. Controls, rows, rack blocks and fields use a 6px corner; small parts (icon buttons, shelf labels, key caps, the name plate) use 4px; favicons and tag swatches 2-3px; floating dialogs 10px. Borders are 1px throughout; key caps take a 2px bottom border so they read as physical keys. Drop targets use a 1px dashed plate-yellow outline; drop positions use a 2px plate-yellow bar.

The favicon "slips" in a cubby overlap and sit at slight rotations (-4, 3, -1 degrees) like slips of paper pushed into a pigeonhole. This is the one place the grid is allowed to be loose.

## Components

### Buttons
Compact and quiet; the frame does the talking.
- **Shape:** 6px corners, 30px tall, 1px Rule Raised border.
- **Default:** Cell background, Ink text, 500 weight at 12.5px, 15px icon with a 7px gap.
- **Primary:** Enamel Plate background and border with Plate Ink text. One per view.
- **Ghost:** no fill or border, Ink Second text; Cell Lit on hover.
- **Hover / Active:** background steps to Cell Lit, border to Ink Third; press nudges down 1px. Transitions are 120ms.
- **Icon button:** 26px square, 4px corners, Ink Third glyph; Cell Pressed and Ink on hover; danger variant turns vermilion on hover.

### Inputs / Fields
- **Style:** 32px tall, Frame Ground fill, 1px Rule Raised border, 6px corners, Ink Third placeholder.
- **Focus:** the border turns Enamel Plate; the caret is always plate yellow.
- **Inline edit:** renames happen in place over a single 1px plate-yellow underline.

### Navigation (the Rack)
- **Shelf label:** a small 4px plate of Cell with a Rule Raised border, uppercase label type, a rotating chevron; the folder's count sits right in mono.
- **Cubby block:** a 1px-ruled block of 38px cells on Frame Ground; cells are divided by 1px rules.
- **Cell states:** hover to Cell; keyboard-selected to Cell Lit with a 2px inset Ink Third bar on the left; **this window's cubby** fills with Enamel Plate and Plate Ink. On hover, the favicon slips give way to a swap button.
- **Drag:** the lifted cell fades to 40%; the target cubby takes a 2px plate outline.

### Workspace Name Plate (signature)
The workspace's name sits on a 4px-cornered plate filled with its own enamel colour, in Plate Ink at headline size, with a 16px outlined swatch button to recolour it. Below it, a meta line in Ink Third with mono counts and a teal "open in this window" status.

### Link Rows
34px rows with favicon, title and host (host hides below a 380px container). Hover lifts to Cell Lit; actions (star, save, close) appear on hover or focus; a starred row keeps its plate-yellow star visible. The active tab carries a 3px plate-yellow bar at the left edge.

### Command Palette
A native `dialog` at up to 640px wide, 10px corners, Cell background, Float shadow, entering with a 180ms 6px drop. A 50px search bar is ruled off from grouped results; the selected item turns Cell Pressed and shows an enter glyph; the footer lists keys as key caps.

### Key Caps
Geist Mono 10.5px in Ink Second, 1px Rule Raised border with a 2px bottom edge, 4px corners, minimum 18px wide.

### Toasts
Inverted: Ink background with Ground text, 6px corners, Float shadow, bottom-centre, a 240ms rise. Errors take Signal Vermilion.

### Motion
Ease is a long-tail out (cubic-bezier(0.16, 1, 0.3, 1)) for 120-240ms UI transitions. Workspace switching is stepped (`steps(2, jump-none)`): header and body each slide 10px in two frames over 180ms, the body 60ms behind. Reduced-motion collapses everything to 1ms.

## Do's and Don'ts

### Do:
- **Do** mark this window's cubby and the one primary action with the Enamel Plate, and set text on it in Plate Ink.
- **Do** align counts on a right-hand mono column separated by a 1px rule.
- **Do** separate attached content with 1px rules and tonal steps; reserve the Float shadow for palette, dialogs, menus and toasts.
- **Do** use stepped motion for state changes such as switching workspace, and keep transitions within 120-240ms.
- **Do** keep search at the top of the rail, in the same place on the dashboard and the side panel.
- **Do** ship both themes from the same roles: dark by default, light on request.

### Don't:
- **Don't** use glass, backdrop blur, gradients, wallpaper or grain.
- **Don't** use the plate yellow decoratively or on more than one cubby at a time.
- **Don't** invent workspace colours outside the eight enamels.
- **Don't** put shadows on rack cells, rows or the rail.
- **Don't** float or bounce on switch; the switch is a two-step slide.
- **Don't** use white text on enamel colours; Plate Ink only.
