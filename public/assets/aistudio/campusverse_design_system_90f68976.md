---
name: "CAMPUSVERSE — Precision Campus Wayfinding"
description: "A high-contrast, light-first digital identity and spatial navigation system built for Vasantdada Patil Pratishthan's College of Engineering & Visual Arts, Mumbai."
---

## Overview

CAMPUSVERSE is a unified campus digital identity and smart wayfinding ecosystem. Its design language pairs **Architectural Minimalism** with **Precision Spatial Utility** — clean, sunlit surfaces that keep map geometry, walking paths, and directional instructions effortless to scan for first-time visitors, students, parents, faculty, and event guests.

Deep Navy anchors institutional trust and primary navigation, while Electric Blue powers active walking routes, interactive wayfinding controls, and primary calls to action. Geometric sans-serif headlines (`Space Grotesk`) pair with legible humanist-grotesque body copy (`Ubuntu`) and crisp monospace room codes (`Space Mono`) so room numbers, floor indicators, and walking distances read at a glance.

## Colors

The palette is light-first to maximize outdoor and mobile screen legibility across campus. Deep Navy (`primary` and `navy-brand`) establishes authority and high-contrast structure, Electric Blue (`secondary` and `electric-blue`) highlights active routes and primary interactive actions, and Sky Cyan (`route-cyan`) marks directional nodes and QR checkpoints. Semantic status roles (`success`, `warning`, `error`) are reserved strictly for checkpoint confirmations, floor transitions, and system alerts.

```yaml
colors:
  navy-brand: "#0B1D46"
  on-navy-brand: "#FFFFFF"
  electric-blue: "#2563EB"
  on-electric-blue: "#FFFFFF"
  route-cyan: "#0284C7"
  on-route-cyan: "#131313"
  success: "#15803D"
  on-success: "#FFFFFF"
  success-container: "#DCFCE7"
  on-success-container: "#14532D"
  warning: "#B45309"
  on-warning: "#FFFFFF"
  warning-container: "#FEF3C7"
  on-warning-container: "#78350F"
  light:
    primary: "#0B1D46"
    on-primary: "#FFFFFF"
    primary-container: "#DAE1FF"
    on-primary-container: "#061942"
    secondary: "#0051D5"
    on-secondary: "#FFFFFF"
    secondary-container: "#DBE1FF"
    on-secondary-container: "#00174B"
    tertiary: "#006591"
    on-tertiary: "#FFFFFF"
    tertiary-container: "#C9E6FF"
    on-tertiary-container: "#001E2F"
    error: "#BA1A1A"
    on-error: "#FFFFFF"
    error-container: "#FFDAD6"
    on-error-container: "#93000A"
    background: "#F7F9FB"
    on-background: "#191C1E"
    surface: "#F7F9FB"
    surface-dim: "#D8DADC"
    surface-bright: "#FFFFFF"
    surface-container-lowest: "#FFFFFF"
    surface-container-low: "#F2F4F6"
    surface-container: "#ECEEF0"
    surface-container-high: "#E6E8EA"
    surface-container-highest: "#E0E3E5"
    on-surface: "#191C1E"
    surface-variant: "#E2E2EC"
    on-surface-variant: "#45464F"
    outline: "#75767F"
    outline-variant: "#C5C6D0"
    inverse-surface: "#2D3133"
    inverse-on-surface: "#EFF1F3"
    inverse-primary: "#B6C5F8"
  dark:
    primary: "#B6C5F8"
    on-primary: "#1F2F58"
    primary-container: "#0B1D46"
    on-primary-container: "#DAE1FF"
    secondary: "#B4C5FF"
    on-secondary: "#002A78"
    secondary-container: "#0053DB"
    on-secondary-container: "#EEF0FF"
    tertiary: "#89CEFF"
    on-tertiary: "#00344D"
    tertiary-container: "#002234"
    on-tertiary-container: "#C9E6FF"
    error: "#FFB4AB"
    on-error: "#690005"
    error-container: "#93000A"
    on-error-container: "#FFDAD6"
    background: "#101415"
    on-background: "#E0E3E5"
    surface: "#101415"
    surface-dim: "#101415"
    surface-bright: "#363A3B"
    surface-container-lowest: "#0B0F10"
    surface-container-low: "#191C1E"
    surface-container: "#1D2022"
    surface-container-high: "#272A2C"
    surface-container-highest: "#323537"
    on-surface: "#E0E3E5"
    surface-variant: "#45464F"
    on-surface-variant: "#C5C6D0"
    outline: "#8F9099"
    outline-variant: "#45464F"
    inverse-surface: "#E0E3E5"
    inverse-on-surface: "#2D3133"
    inverse-primary: "#4E5D89"
```

## Typography

A three-role typographic hierarchy built for spatial clarity: **Space Grotesk** for display headings, building titles, and navigation instructions; **Ubuntu** for readable descriptions, directory entries, and controls; and **Space Mono** for room numbers, floor codes, walking distances, and QR checkpoint identifiers. All tabular metrics use `tabular-nums`.

```yaml
typography:
  display-lg:
    fontFamily: "Space Grotesk"
    fontSize: 52px
    fontWeight: 700
    lineHeight: 58px
    letterSpacing: -1.2px
  display-lg-mobile:
    fontFamily: "Space Grotesk"
    fontSize: 32px
    fontWeight: 700
    lineHeight: 38px
    letterSpacing: -0.6px
  display-md:
    fontFamily: "Space Grotesk"
    fontSize: 40px
    fontWeight: 700
    lineHeight: 46px
    letterSpacing: -0.8px
  display-md-mobile:
    fontFamily: "Space Grotesk"
    fontSize: 28px
    fontWeight: 700
    lineHeight: 34px
    letterSpacing: -0.4px
  headline-lg:
    fontFamily: "Space Grotesk"
    fontSize: 32px
    fontWeight: 700
    lineHeight: 38px
    letterSpacing: -0.5px
  headline-md:
    fontFamily: "Space Grotesk"
    fontSize: 24px
    fontWeight: 600
    lineHeight: 30px
    letterSpacing: -0.3px
  headline-sm:
    fontFamily: "Space Grotesk"
    fontSize: 20px
    fontWeight: 600
    lineHeight: 26px
    letterSpacing: -0.2px
  title-lg:
    fontFamily: "Space Grotesk"
    fontSize: 18px
    fontWeight: 600
    lineHeight: 24px
    letterSpacing: 0px
  title-md:
    fontFamily: "Ubuntu"
    fontSize: 16px
    fontWeight: 500
    lineHeight: 22px
    letterSpacing: 0px
  body-lg:
    fontFamily: "Ubuntu"
    fontSize: 16px
    fontWeight: 400
    lineHeight: 24px
    letterSpacing: 0px
  body-md:
    fontFamily: "Ubuntu"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 20px
    letterSpacing: 0px
  body-sm:
    fontFamily: "Ubuntu"
    fontSize: 12px
    fontWeight: 400
    lineHeight: 18px
    letterSpacing: 0.1px
  label-lg:
    fontFamily: "Ubuntu"
    fontSize: 14px
    fontWeight: 500
    lineHeight: 20px
    letterSpacing: 0.1px
  label-md:
    fontFamily: "Ubuntu"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0.2px
  label-sm:
    fontFamily: "Ubuntu"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 14px
    letterSpacing: 0.3px
  mono-md:
    fontFamily: "Space Mono"
    fontSize: 14px
    fontWeight: 700
    lineHeight: 20px
    letterSpacing: 0px
  mono-sm:
    fontFamily: "Space Mono"
    fontSize: 12px
    fontWeight: 400
    lineHeight: 16px
    letterSpacing: 0.2px
```

## Layout & Spacing

Desktop layouts use a 12-column grid within a `1280px` max-width container for marketing and search views, and full-bleed split-pane layouts (`380px`–`420px` side panel + fluid map canvas) for interactive map, indoor floor map, and turn-by-turn navigation views. A strict `4px` / `8px` spatial scale governs all component padding and layout gutters.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 16px
  gutter-lg: 24px
  gutter-xl: 32px
  section: 48px
  page-margin: 24px
```

## Elevation & Depth

Hierarchy relies primarily on **tonal surface layering** (`surface` → `surface-container-lowest` `#FFFFFF` → `surface-container-low` `#F2F4F6`) paired with crisp `1px` `outline-variant` borders. Floating map controls, search dropdowns, and active turn-by-turn instruction cards use soft ambient navy-tinted shadows (`0 8px 24px -4px rgba(11, 29, 70, 0.10)`) to separate cleanly from underlying map geometry without heavy blurs.

## Shapes

Architectural precision with approachable softness: interactive buttons and inputs use `8px` (`DEFAULT`), facility cards and floor panels use `12px` (`md`) to `16px` (`lg`), and filter chips, floor pills, and status badges use `full` (`9999px`) pill geometry.

```yaml
rounded:
  sm: 4px
  DEFAULT: 8px
  md: 12px
  lg: 16px
  xl: 24px
  full: 9999px
```

## Motion & Micro-interaction

Motion is crisp, directional, and purposeful. Hover and selection states resolve within `120ms`, while route cards, floor-plan transitions, and detail drawers enter smoothly over `220ms` with a decelerating curve. Nothing loops or pulses unless actively signaling a user's selected starting checkpoint.

```yaml
motion:
  state-change:
    duration: 120ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 220ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  surface-exit:
    duration: 150ms
    delay: 0ms
    timingFunction: cubic-bezier(0.3, 0, 1, 1)
```

## Voice & Content Strategy

- **Tone of voice:** Clear, reassuring, and direct. Write as a helpful campus guide speaking to someone visiting for the first time — never bureaucratic or overly promotional.
- **Capitalisation:** Sentence case for all instructions, buttons, and body copy; title case for building names, departments, and navigation landmarks.
- **Terminology:** Always use "Floor" (Ground Floor, First Floor … Sixth Floor), "Checkpoint" for QR markers, and "Get Directions" / "Start Navigation" for wayfinding actions.
- **Honesty in positioning:** Never claim live GPS tracking indoors; describe routes as checkpoint-verified or step-by-step walking directions.

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Chip** → `@components/chip.html` — `chip-action`, `chip-input`, `chip-with-icon`
- **Searchbar** → `@components/searchbar.html` — `searchbar-standard`, `searchbar-with-suggestions`
- **Typography** → `@components/typography.html` — `typography-display`, `typography-body`, `typography-label`
