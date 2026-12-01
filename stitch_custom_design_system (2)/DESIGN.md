---
name: Minimal Retro Pixel
colors:
  surface: '#131313'
  surface-dim: '#131313'
  surface-bright: '#393939'
  surface-container-lowest: '#0e0e0e'
  surface-container-low: '#1c1b1b'
  surface-container: '#201f1f'
  surface-container-high: '#2a2a2a'
  surface-container-highest: '#353534'
  on-surface: '#e5e2e1'
  on-surface-variant: '#c6c7bb'
  inverse-surface: '#e5e2e1'
  inverse-on-surface: '#313030'
  outline: '#909287'
  outline-variant: '#45483e'
  surface-tint: '#bfcca2'
  primary: '#d3e0b5'
  on-primary: '#2a3416'
  primary-container: '#b7c49b'
  on-primary-container: '#465131'
  inverse-primary: '#576341'
  secondary: '#c8c6c5'
  on-secondary: '#303030'
  secondary-container: '#474746'
  on-secondary-container: '#b7b5b4'
  tertiary: '#f6cfe9'
  on-tertiary: '#42283c'
  tertiary-container: '#d9b4cd'
  on-tertiary-container: '#614459'
  error: '#ffb4ab'
  on-error: '#690005'
  error-container: '#93000a'
  on-error-container: '#ffdad6'
  primary-fixed: '#dbe8bd'
  primary-fixed-dim: '#bfcca2'
  on-primary-fixed: '#151f04'
  on-primary-fixed-variant: '#404b2b'
  secondary-fixed: '#e4e2e1'
  secondary-fixed-dim: '#c8c6c5'
  on-secondary-fixed: '#1b1c1c'
  on-secondary-fixed-variant: '#474746'
  tertiary-fixed: '#ffd7f1'
  tertiary-fixed-dim: '#e1bcd5'
  on-tertiary-fixed: '#2b1326'
  on-tertiary-fixed-variant: '#5a3e53'
  background: '#131313'
  on-background: '#e5e2e1'
  surface-variant: '#353534'
  color-text-primary: '#E8E8E8'
  color-text-muted: '#777777'
  color-border: '#3A3A3A'
  color-slider-fill: '#323630'
  color-canvas-bg: '#FFFFFF'
  color-overlay-hover: '#2E2E2E'
typography:
  display-hero:
    fontFamily: Space Grotesk
    fontSize: 48px
    fontWeight: '700'
    lineHeight: 56px
    letterSpacing: -0.02em
  display-hero-mobile:
    fontFamily: Space Grotesk
    fontSize: 32px
    fontWeight: '700'
    lineHeight: 40px
    letterSpacing: -0.01em
  headline-section:
    fontFamily: Space Grotesk
    fontSize: 20px
    fontWeight: '600'
    lineHeight: 28px
    letterSpacing: -0.01em
  headline-panel:
    fontFamily: Space Mono
    fontSize: 12px
    fontWeight: '700'
    lineHeight: 16px
    letterSpacing: 0.08em
  body-default:
    fontFamily: Inter
    fontSize: 14px
    fontWeight: '400'
    lineHeight: 20px
  body-strong:
    fontFamily: Inter
    fontSize: 14px
    fontWeight: '500'
    lineHeight: 20px
  body-sm:
    fontFamily: Inter
    fontSize: 12px
    fontWeight: '400'
    lineHeight: 16px
  label-mono:
    fontFamily: Space Mono
    fontSize: 11px
    fontWeight: '400'
    lineHeight: 14px
    letterSpacing: 0.04em
  label-mono-bold:
    fontFamily: Space Mono
    fontSize: 12px
    fontWeight: '700'
    lineHeight: 16px
    letterSpacing: 0.05em
  button-text:
    fontFamily: Space Grotesk
    fontSize: 13px
    fontWeight: '600'
    lineHeight: 16px
    letterSpacing: 0.02em
rounded:
  sm: 0.125rem
  DEFAULT: 0.25rem
  md: 0.375rem
  lg: 0.5rem
  xl: 0.75rem
  full: 9999px
spacing:
  gutter: 1rem
  gutter-lg: 1.5rem
  margin: 1rem
  margin-md: 1.5rem
  margin-lg: 2rem
  space-xs: 0.25rem
  space-sm: 0.5rem
  space-md: 0.75rem
  space-lg: 1rem
  space-xl: 1.5rem
---

## Brand & Style

The design system embodies a calm, restrained creative technology studio aesthetic inspired by the early digital era and precision graphic tools. Rather than nostalgic arcade tropes or saturated neon cyberpunk clichés, it honors computing heritage through calculated geometry, monospaced data precision, and disciplined negative space. The UI serves as an understated, tactile instrument where the user's generated QR visual remains the absolute centerpiece.

Key visual attributes:
- **Atmosphere:** Deep, low-fatigue charcoal canvas (`#171717`) anchored by dark functional panels (`#242424`).
- **Accent Philosophy:** Singular, muted organic sage (`#B7C49B`) used deliberately for active states, key focal actions, and selection highlights.
- **Graphic Motifs:** Subtle 1px structural framing, indexed accordion headers (`01 CONTENT`, `02 IMAGE`), monospaced coordinate/dimension readouts, and physical metaphors like perforated postage stamp framing.
- **Emotional Response:** Quiet competence, studio-grade craft, tactile clarity, and effortless utility.

## Colors

The color palette is strictly disciplined, prioritizing high functional contrast and minimal chromatic distraction.

- **Primary (`#B7C49B`):** Muted Sage. Reserved strictly for primary call-to-action buttons (e.g., active download triggers), toggled segmented states, focused inputs, and active slider track indicators.
- **Secondary (`#242424`):** Elevated Surface Charcoal. Powers side rails, setting cards, floating bottom toolbars, and nested control modules.
- **Neutral (`#171717`):** Deep Charcoal canvas foundation. Ensures maximum eye comfort during extended visual calibration.
- **Named Semantic Colors:**
  - `color-text-primary` (`#E8E8E8`): Crisp off-white for headers, prominent field values, and active toggles.
  - `color-text-muted` (`#777777`): Subdued gray for technical prefixes, slider units, and helper instructions.
  - `color-border` (`#3A3A3A`): 1px structural grid dividers, card outlines, and component frames.
  - `color-slider-fill` (`#323630`): Low-saturation olive-tinted fill layer denoting slider progress within track containers.
  - `color-canvas-bg` (`#FFFFFF`): Pristine optical white reserved exclusively for rendering the QR matrix canvas and stamp margins.

## Typography

The typographic system assigns rigorous functional duties across three distinct typefaces:

1. **Space Grotesk (Display / Headings / Buttons):** Provides geometric authority and architectural presence for titles, primary button labels, and hero headlines.
2. **Inter (Body / Interface UI):** Supplies hyper-legible, neutral reading mechanics for general settings copy, descriptions, and descriptive control labels.
3. **Space Mono (Technical / Metadata / Values):** Evokes precision instrument readouts. It handles indexed numbers (`01`, `02`), matrix sizing (`29×29`), output resolutions (`5,772 × 5,772 PX`), slider percentages, and URL input displays.

All uppercase transformations are reserved for `label-mono`, `headline-panel`, and primary button states. Long body copy is always set in Inter to eliminate visual fatigue.

## Layout & Spacing

The interface employs a fixed-split studio workbench layout on desktop and a vertical stack on mobile screens:

- **Desktop (1024px+):** A 360px-wide fixed settings sidebar positioned on the left, paired with an expanding flexible canvas frame on the right. Both zones share a structural outer border and 16px to 24px margins.
- **Mobile (< 1024px):** Layout reflows vertically. The interactive artwork preview is elevated to the top viewport (minimum 320px square), while control rails collapse into accordions below the canvas to prioritize immediate tactile feedback.
- **Spacing Rhythm:** Based strictly on a 4px/8px modular scale. Control rows maintain `space-sm` (8px) internal padding with `space-md` (12px) separation between sibling modules. Outer panels maintain consistent `space-lg` (16px) margins.

## Elevation & Depth

Visual hierarchy is communicated through tonal planar layering and crisp 1px borders rather than diffuse drop shadows:

- **Layer 0 (Canvas Base):** Main viewport background at `#171717`.
- **Layer 1 (Panels & Rails):** Elevated studio panels at `#242424` bordered with 1px solid `#3A3A3A`.
- **Layer 2 (Embedded Controls):** Sliders, inputs, and dropzones set to semi-translucent charcoal tints (`rgba(255, 255, 255, 0.04)`) or dark recesses (`#1E1E1E`).
- **Layer 3 (Floating Toolbars & Modals):** Bottom action bars float with a tight `0 4px 20px rgba(0, 0, 0, 0.4)` perimeter shadow and subtle outline.
- **Layer 4 (The Canvas Artwork):** Pure `#FFFFFF` surface standing in optical contrast against the deep dark UI frame, giving the generated QR stamp tactile, tangible presence.

## Shapes

The shape system utilizes soft, restrained geometry to mirror precision instruments:

- **Base Radius (0.25rem / 4px):** Used on inner technical controls, nested slider tracks, button badges, and text inputs.
- **Medium Radius (0.5rem / 8px):** Used on inner control clusters, segmented button enclosures, and upload cards.
- **Large Radius (0.75rem / 12px):** Applied to major outer layout frames and panel enclosures.
- **Stamp Motif (Perforated Scalloped Edge):** A signature physical detail for the QR preview card, mimicking postage stamps using alternating SVG mask-cut radius semi-circles along the card perimeter.
- **Pill Radius (Full / 9999px):** Selectively reserved for bottom floating segmented pills and the primary "DOWNLOAD PNG" action trigger to contrast against the rigid geometric environment.

## Components

### Accordion & Section Headers
- **Container:** Border-bottom 1px solid `#3A3A3A` with collapsible trigger behavior.
- **Typography:** `Space Mono` 12px bold uppercase title prefixed by numeric indexing (e.g. `01 CONTENT`, `02 IMAGE`).
- **Chevron:** Minimal 1px stroke indicator rotating 180deg upon expansion.

### Interactive Slider Rows
- **Layout:** Unified row (height: 38px) with internal fill tracking.
- **Label & Value:** Left-aligned Inter 13px label (`Zoom`, `Contrast`) with right-aligned `Space Mono` value (`1.00×`, `0%`).
- **Track Fill:** Background `#2B2B2B` with filled region `#3A3E36` or muted sage `#B7C49B` on active scrub.
- **Border:** 1px solid `#3A3A3A` with 4px border radius.

### Image Drop Zone
- **Frame:** 1px dashed or solid `#3A3A3A` rounded container with subtle `#1F1F1F` surface fill.
- **Upload Icon:** 16px arrow-tray line icon centered in a 32px elevated square pill.
- **Text:** Inter 13px bold callout ("Drag an image here") paired with Inter 11px muted hint ("or click to browse · PNG, JPG, SVG...").

### URL / Text Input
- **Container:** Dark recess (`#1E1E1E`) framed with 1px `#3A3A3A`.
- **Text:** `Space Mono` 13px in `#E8E8E8`.
- **Active State:** Focus ring rendered as 1px solid `#B7C49B` without external glow.

### Segmented Controls & Scale Selectors
- **Group Container:** Integrated pill or soft-rounded enclosure (`#2A2A2A`) with 2px inner padding.
- **Items:** Subdued text (`#777777`), shifting to `#E8E8E8` on hover.
- **Active Segment:** Elevated solid background (`#FFFFFF` with `#000000` text for Stamp/Scale highlights, or `#B7C49B` for accent modes).

### Bottom Floating Action Bar
- **Bar Styling:** Centered pill bar floating above the preview viewport using surface `#242424`, 1px `#3A3A3A` border, and 8px padding.
- **Readout Widget:** `Space Mono` 12px dimensional metric (`5,772 × 5,772 PX`) rendered in `#777777`.
- **Primary Action (DOWNLOAD PNG):** Pill shape with `#000000` or `#171717` fill, crisp white typography, and download icon indicator. In alternate states, fills with `#B7C49B` and `#171717` bold typography.