---
name: YATM
description: Window-bound workspaces for tabs, dressed in timlacault.dev's look — navy mesh backdrop, wide Archivo, Departure Mono metadata, liquid-glass docks.
colors:
  backdrop: "#05070d"
  ink: "#0d0d0f"
  ink-2: "#151518"
  fg: "#ededea"
  fg-2: "#8e8e93"
  line: "#26262b"
  accent: "#4d7cff"
  accent-hover: "#6690ff"
  danger: "#ff6b6b"
typography:
  display: { family: "Archivo Variable", weight: 800, stretch: "125%", case: uppercase, tracking: "-0.03em", leading: 0.92 }
  body: { family: "Archivo Variable", weight: 420, size: "14px", leading: 1.5 }
  mono: { family: "Departure Mono", size: "12px" }
radii: { pill: "999px", frame: "14px", panel: "24px" }
motion:
  ease-out: "cubic-bezier(.2,.8,.2,1)"
  ease-io: "cubic-bezier(.65,0,.35,1)"
---

# YATM design system

Source of truth: `assets/base.css`. The look is lifted from timlacault.dev (`app/assets/css/main.css`, `Dock.vue`,
`Backdrop.client.vue`) so the extension reads as part of the same body of work.

## World

- **Backdrop.** `components/Backdrop.vue`: a Paper Shaders mesh gradient (`#05070d #0b1530 #070a14 #16285c #0a1022`),
  slow, with grain. Speed 0 under reduced motion or while the page is hidden; CSS radial gradients when WebGL is missing.
- **Glass.** `.glass` is the portfolio dock material: translucent ink, `blur(22px) saturate(180%)`, a light top edge
  and a specular sweep. Used by the sidebar, the bottom dock, menus, the palette, settings, toasts and the unbound banner.
  Solid under `prefers-reduced-transparency`.
- **Frames.** Collections are the portfolio's project frames: `--line` border, 14px radius, a mono title bar with an
  accent dot, a faint accent glow underneath.

## Type

- **Display** (`.display`): Archivo 800 at 125% width, uppercase. Workspace titles (clamped to container width), the
  welcome headline, the brand and the settings title. Nowhere else.
- **Body**: Archivo 420–600. Tab titles, buttons, prose.
- **Mono** (`.mono`, `.num`): Departure Mono, lowercase. Breadcrumbs, section labels, facts (`tabs 04`), hostnames,
  counts (zero-padded, accent). This is the metadata layer: if it's a label or a number, it's mono.

## Colour

Ink and fg only, plus one accent, `#4d7cff`, which always has ink text on top (primary pills, the switch button, toast
actions, the brand tile). Workspace colours appear only as small glowing dots (`.tag-dot`). The live workspace's dot
pulses. Dark only: the theme switch was dropped with the portfolio look.

## Components

- **Pills.** `.btn` is a 38px pill with a hairline; `.btn.primary` uses the accent with ink text; `.field` is a 44px pill
  input with an accent focus ring. `.icon-btn` is a round 30px button.
- **Dock.** A centred glass pill at the bottom: Search ⌘K · New · (full view) · Settings. In the side panel it
  stretches edge to edge.
- **Rows.** 44px, 14px radius, title then mono host; actions slide in on hover; the active tab has a mono `active` pill.
- **Sidebar.** A glass panel, 24px radius. Mono group labels with counts, 40px pill items, a dot per workspace, `here`
  in accent on the bound one, and an accent swap button on hover.

## Motion

- Workspace change: a view transition with the portfolio's language-switch blur (out: blur 10px up; in: blur 10px from below).
- Rows stagger in (`.stagger`, 35ms steps, blur 6px → 0); list changes use `row-*` transitions; collapses animate
  `grid-template-rows`; popovers and dialogs enter from `@starting-style` with a blur.
- The sidebar, dock and welcome lines enter once on load. Everything is cut to 1ms under reduced motion.
