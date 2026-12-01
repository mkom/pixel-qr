# Pixel QR --- Design System

**Version:** 1.0\
**Status:** Initial design direction\
**Product:** Pixel QR\
**Design direction:** Minimal Retro Pixel

------------------------------------------------------------------------

## 1. Design Philosophy

Pixel QR should feel like a modern creative technology studio with a
subtle pixel-art identity.

The interface must remain calm, restrained, and easy to use. Generated
QR artwork is the visual centerpiece; the website UI should support it
rather than compete with it.

### Principles

-   Minimal and functional.
-   Pixel-inspired, not arcade-themed.
-   Neutral interface with one muted accent color.
-   Strong typography hierarchy.
-   Square or restrained corner radii.
-   Subtle borders and grid details.
-   Motion should feel playful and snappy, never distracting.
-   No gradients by default.
-   No excessive glow, neon, rainbow palettes, or decorative clutter.

------------------------------------------------------------------------

## 2. Color System

### Core palette

  Token                Hex         Usage
  -------------------- ----------- -----------------------------------------
  `color-background`   `#171717`   Main application background
  `color-surface`      `#242424`   Panels, cards, control surfaces
  `color-muted`        `#777777`   Secondary text and subdued labels
  `color-text`         `#E8E8E8`   Primary text
  `color-accent`       `#B7C49B`   Primary CTA, active state, focus accent
  `color-border`       `#3A3A3A`   Dividers, outlines, component borders

### Color usage rules

-   Charcoal, gray, and off-white form the majority of the interface.
-   Muted sage (`#B7C49B`) is the only primary accent.
-   Use the accent sparingly for primary actions, selected controls, and
    focus indicators.
-   Do not use the accent as a large page background.
-   Uploaded images and generated QR artwork may introduce their own
    colors.
-   Keep text and controls sufficiently contrasted against their
    backgrounds.
-   Do not communicate status through color alone.

------------------------------------------------------------------------

## 3. Typography

### Selected font family

The typography system uses three complementary families:

  -----------------------------------------------------------------------
  Role                    Font                    Usage
  ----------------------- ----------------------- -----------------------
  Display / Headings      **Space Grotesk**       Hero headline, page
                                                  titles, section
                                                  headings

  Body / Interface        **Inter**               Paragraphs,
                                                  descriptions, form
                                                  labels, buttons, UI
                                                  copy

  Technical / Metadata    **Space Mono**          Pixel values, technical
                                                  labels, dimensions,
                                                  metadata, code-like
                                                  details
  -----------------------------------------------------------------------

### Font weights

  Element           Font              Weight
  ----------------- --------------- --------
  Hero headline     Space Grotesk        700
  Page title        Space Grotesk        700
  Section heading   Space Grotesk        600
  Card title        Space Grotesk        600
  Body text         Inter                400
  Supporting text   Inter                400
  Button label      Space Grotesk        600
  Form label        Inter                500
  Technical label   Space Mono           400
  Metadata          Space Mono           400

### Typography rules

-   Use Space Grotesk for expressive, high-impact headings.
-   Use Inter for readable interface and body copy.
-   Use Space Mono selectively to reinforce the digital/pixel character.
-   Do not use a pixel display font as the primary interface font.
-   Avoid using Space Mono for long paragraphs.
-   Keep headings compact and readable; use uppercase selectively, not
    everywhere.

### Font installation

Install the font packages:

``` bash
npm install @fontsource-variable/space-grotesk @fontsource-variable/inter @fontsource/space-mono
```

Import them in `src/main.tsx`:

``` tsx
import '@fontsource-variable/space-grotesk'
import '@fontsource-variable/inter'
import '@fontsource/space-mono/400.css'
```

### CSS tokens

``` css
:root {
  --font-heading: 'Space Grotesk', sans-serif;
  --font-body: 'Inter', sans-serif;
  --font-mono: 'Space Mono', monospace;

  --color-background: #171717;
  --color-surface: #242424;
  --color-muted: #777777;
  --color-text: #E8E8E8;
  --color-accent: #B7C49B;
  --color-border: #3A3A3A;
}

body {
  font-family: var(--font-body);
  background: var(--color-background);
  color: var(--color-text);
}

h1,
h2,
h3,
h4,
.display {
  font-family: var(--font-heading);
}

.mono,
.technical-label,
.metadata {
  font-family: var(--font-mono);
}
```

------------------------------------------------------------------------

## 4. Layout and Shape

-   Use a clear, consistent spacing scale.
-   Prefer square corners or small radii.
-   Avoid oversized pill-shaped controls unless there is a specific
    usability reason.
-   Use subtle 1px borders to separate panels.
-   Keep the artwork preview visually dominant.
-   Keep the generator controls compact and organized.
-   Use responsive layouts designed for mobile first.

### Suggested component treatment

  Component          Treatment
  ------------------ ------------------------------------------------
  Main panels        `#242424` surface with subtle border
  Primary button     Muted sage background, dark text
  Secondary button   Transparent/dark surface with subtle border
  Input              Dark surface, subtle border, clear focus state
  Active control     Muted sage accent
  Artwork canvas     Neutral frame; artwork itself provides color
  Dividers           Subtle gray border

------------------------------------------------------------------------

## 5. Iconography and Pixel Details

-   Use simple, consistent line icons.
-   Use pixel motifs sparingly: small grid marks, square indicators,
    pixel separators, or tiny block patterns.
-   Avoid turning every icon or component into pixel art.
-   Do not use emoji as interface icons.
-   Ensure icons remain understandable at small sizes.

------------------------------------------------------------------------

## 6. Motion and Interaction

### Motion personality

**Playful & Snappy**, balanced with smooth editorial transitions.

### Landing page

-   Hero typography: short entrance reveal.
-   Hero artwork: subtle pixel reveal.
-   Showcase: scroll-triggered stagger.
-   Feature sections: restrained reveal on entry.
-   Buttons and links: quick hover and press feedback.
-   Avoid excessive parallax and scroll hijacking.

### Generator

-   Prioritize responsiveness over decorative animation.
-   Use short transitions for panel changes and control feedback.
-   Preview updates should feel immediate.
-   Show clear processing feedback for heavier rendering.
-   Do not animate the canvas in a way that interferes with QR
    inspection or scanning.

### Accessibility

-   Respect `prefers-reduced-motion`.
-   Provide visible keyboard focus.
-   Ensure interactive elements work without hover.
-   Never rely on animation alone to communicate important information.

------------------------------------------------------------------------

## 7. Page-Level Application

### `/` --- Landing page

-   Editorial and minimal composition.
-   Strong Space Grotesk headline.
-   Short Inter supporting copy.
-   Pixel QR artwork as the primary visual.
-   Space Mono for small technical metadata.
-   Muted sage for the main CTA.

### `/create` --- Generator

-   Functional workspace with a clear preview/settings hierarchy.
-   Space Grotesk for page title and section headings.
-   Inter for labels, descriptions, and controls.
-   Space Mono for pixel dimensions, QR version, and technical status.
-   Neutral controls so the generated artwork remains the focus.

------------------------------------------------------------------------

## 8. Responsive Behavior

-   Mobile-first layout.
-   Landing page sections stack vertically on small screens.
-   Generator preview appears before settings on mobile.
-   Settings use grouped sections or collapsible panels when needed.
-   Maintain readable text sizes and comfortable touch targets.
-   Prevent horizontal overflow.

------------------------------------------------------------------------

## 9. Design Do / Don't

### Do

-   Use neutral surfaces and restrained sage accents.
-   Let the user's image and generated QR provide visual variety.
-   Use Space Grotesk, Inter, and Space Mono according to their roles.
-   Keep pixel details intentional and sparse.
-   Use GSAP for meaningful storytelling and feedback.

### Don't

-   Don't introduce multiple competing accent colors.
-   Don't use neon green or glowing effects.
-   Don't use gradients by default.
-   Don't use pixel fonts for all interface text.
-   Don't overuse rounded cards or pill buttons.
-   Don't add decorative motion that slows down the generator.

------------------------------------------------------------------------

## 10. Design System Summary

**Visual direction:** Minimal Retro Pixel\
**Display font:** Space Grotesk\
**Body font:** Inter\
**Technical font:** Space Mono\
**Background:** `#171717`\
**Surface:** `#242424`\
**Primary text:** `#E8E8E8`\
**Muted text:** `#777777`\
**Accent:** `#B7C49B`\
**Motion:** GSAP --- Playful & Snappy, used selectively\
**Core rule:** The interface stays quiet; the pixel QR artwork gets the
attention.
