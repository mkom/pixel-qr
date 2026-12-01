# Pixel QR --- Product Requirements Document (PRD)

**Version:** 1.0\
**Status:** Draft\
**Product type:** Client-side web application\
**Routes:** `/` and `/create`\
**Deployment:** Cloudflare Pages

## 1. Product Overview

Pixel QR is a browser-based creative QR generator. A user enters a URL
or text, uploads an image, and the application transforms the image into
a pixel-art visual integrated with a functional QR code.

Image processing, QR rendering, and validation run locally in the
browser. The MVP does not use AI, paid inference APIs, accounts, or a
backend.

**Product statement:** Turn your image into a scannable piece of pixel
art.

### Principles

-   Art and function: the result must look distinctive and remain
    scannable.
-   Local-first: uploaded images stay in the browser.
-   Simple creation: no account required.
-   Visual restraint: the interface stays quiet so the artwork is the
    focus.
-   No AI dependency: use deterministic image-processing algorithms.

## 2. Goals and Non-Goals

### Goals

1.  Create an interactive landing page at `/`.
2.  Create a generator at `/create`.
3.  Accept URL/text and an uploaded image.
4.  Generate a QR matrix and map image-derived pixel values into its
    visual modules.
5.  Preserve required QR structures and validate scanability.
6.  Provide visual controls and PNG export.
7.  Deploy as a static application on Cloudflare Pages.

### Non-goals for MVP

-   AI image generation or AI APIs.
-   Accounts, saved projects, database, or cloud image storage.
-   Dynamic QR redirects, analytics, payments, or collaboration.
-   Native desktop/mobile applications.
-   Guaranteed scanning on every device, camera, print size, or lighting
    condition.
-   SVG export unless it can preserve the artwork and scan reliability.

## 3. Target Users and User Stories

### Target users

-   Creators making distinctive QR artwork for portfolios or social
    profiles.
-   Small businesses making branded QR codes for menus, packaging, or
    promotions.
-   Designers experimenting with pixel-based visuals.

### User stories

-   As a visitor, I want to understand the product from the landing
    page.
-   As a user, I want to enter a URL or text encoded by the QR.
-   As a user, I want to upload an image and see it transformed into a
    pixel-based QR visual.
-   As a user, I want to adjust pixel density and image appearance.
-   As a user, I want to know whether the result decodes correctly.
-   As a user, I want to download a PNG.
-   As a privacy-conscious user, I want my image to stay in my browser.

## 4. Product Experience and Routes

  Route       Purpose
  ----------- -----------------------------------
  `/`         Interactive product landing page
  `/create`   QR generator and pixel-art editor
  `*`         Not-found page or redirect to `/`

### Landing page `/`

The landing page is an interactive introduction, not a dashboard.

Sections: 1. Navigation: Pixel QR wordmark and Create link. 2. Hero:
clear headline, short explanation, example artwork, primary CTA to
`/create`. 3. Artwork showcase: curated examples with artwork as the
focus. 4. How it works: enter content, upload image, customize and scan.
5. Features: image-to-pixel mapping, visual controls, local processing,
PNG export. 6. Final CTA and minimal footer.

#### Motion

Use GSAP and ScrollTrigger selectively: - Hero typography and artwork
reveal. - Subtle pixel-reveal effect. - Staggered showcase and feature
reveals. - Small hover feedback. - Respect `prefers-reduced-motion`. -
Avoid scroll hijacking, long blocking animations, and excessive
parallax.

### Generator `/create`

Desktop: - Header with product identity and return link. - Main artwork
preview. - Settings panel for payload, image, and visual controls. -
Export action and scan-validation status.

Mobile: - Compact header. - Preview near the top. - Controls below in
logical groups. - Accessible upload and export actions. - No horizontal
overflow.

## 5. Functional Requirements

### FR-01: QR content input

-   Accept URL or plain text.
-   Prevent generation when empty.
-   Validate and trim input where appropriate.
-   Explain when content exceeds QR capacity.
-   Encode the exact user-provided content after documented
    normalization.

### FR-02: Image upload

-   Support PNG, JPEG, and WebP.
-   Provide drag-and-drop and file picker.
-   Show an image preview.
-   Handle invalid, unsupported, or oversized files.
-   Do not upload images to a remote server.

### FR-03: Image preparation

-   Resize source image to an internal processing canvas.
-   Provide crop/fit positioning for square artwork.
-   Read brightness and color values.
-   Support brightness, contrast, and saturation.
-   Keep the source file unchanged.

### FR-04: QR generation

-   Generate a QR matrix using an established encoder.
-   Expose error-correction selection where supported.
-   Use high error correction as an initial default, subject to capacity
    and scan tests.
-   Identify and protect finder patterns, separators, timing patterns,
    alignment patterns, format/version information, and quiet zone.
-   Do not treat all QR modules as freely editable image pixels.

### FR-05: Image-to-pixel QR rendering

This is the core product capability.

-   Sample the uploaded image and map image-derived values to eligible
    QR modules.
-   Preserve the encoded dark/light state of each data module. The image
    may influence color, texture, or visual treatment only when the
    module remains reliably distinguishable as dark or light to a
    decoder.
-   Preserve all functional QR structures.
-   Maintain a clear quiet zone.
-   Render modules with a consistent pixel-grid aesthetic.
-   Provide a conventional high-contrast QR fallback if artistic
    rendering fails validation.
-   Never claim scanability solely because rendering succeeded.

**Critical constraint:** QR data modules encode specific binary values.
A renderer must not arbitrarily flip dark modules to light or vice versa
to reproduce a photograph; that corrupts the payload. Image mapping must
preserve the QR matrix's encoded polarity. Visual similarity is
constrained by QR structure, payload length, error correction, and scan
testing.

### FR-06: Visual controls

MVP: - Pixel density/module rendering scale. - Brightness. - Contrast. -
Saturation. - Image crop/position. - Foreground/background appearance
within safe contrast constraints.

Later: - Dithering patterns. - Limited color palettes. - Pixel shape
variants. - Additional finder-pattern styling. - Additional export
formats.

Constrain or disable controls that could compromise readability.

### FR-07: Live preview

-   Update preview when settings change.
-   Debounce expensive rendering.
-   Keep the interface responsive.
-   Show processing state when needed.
-   Do not display stale output as current.

### FR-08: Scan validation

-   Decode rendered output in-browser.
-   Compare decoded content with intended payload.
-   Show states: Not tested, Checking, Valid, Failed.
-   On failure, suggest safer contrast or less aggressive styling.
-   Revalidate after material rendering changes and before export.
-   Offer a conventional QR fallback.

### FR-09: Export

-   Export PNG.
-   Render at configurable output size with crisp pixel scaling.
-   Include quiet zone; do not crop QR structures.
-   Export latest settings and validated render.
-   If validation fails, warn before export and do not label it
    verified.

### FR-10: Privacy

-   Keep uploaded images in browser memory.
-   Do not send image data or QR payloads to an application server.
-   Do not persist them in local storage by default.
-   Revoke temporary object URLs when no longer needed.
-   Explain local processing in the interface.

## 6. Visual and UX Requirements

### Design direction

**Minimal Retro Pixel** --- restrained, modern interface with pixel-art
details. The generated artwork, not the interface, provides most of the
visual interest.

### Color palette

  Token        Value         Usage
  ------------ ------------- ---------------------------
  Background   `#171717`     Main background
  Surface      `#242424`     Panels and controls
  Muted        `#777777`     Secondary text
  Text         `#E8E8E8`     Primary text
  Accent       `#B7C49B`     CTA, focus, active states
  Border       Subtle gray   Dividers and outlines

### Design rules

-   Charcoal, gray, and off-white dominate.
-   Muted sage is the only primary accent.
-   Uploaded images and artwork may supply additional colors.
-   Avoid neon, rainbow palettes, gradients, and excessive glow.
-   Use square or restrained corner radii.
-   Use subtle pixel-grid details, not decoration everywhere.
-   Maintain readable hierarchy and contrast.
-   Avoid emoji as interface icons.

### Typography

-   Headings: Space Grotesk or similar geometric sans-serif.
-   Body: Inter or similar neutral sans-serif.
-   Technical labels: Space Mono or similar monospace.

### Accessibility

-   Label all controls.
-   Support keyboard navigation and visible focus.
-   Do not communicate status through color alone.
-   Respect reduced motion.
-   Maintain readable contrast and mobile touch targets.

## 7. Technical Architecture

### Selected stack

  Layer                   Technology
  ----------------------- --------------------------
  Framework               React
  Build tool              Vite
  Language                TypeScript
  Styling                 Tailwind CSS v4
  Routing                 React Router
  Animation               GSAP + ScrollTrigger
  QR encoding             `qrcode` (`node-qrcode`)
  Image processing        Browser Canvas API
  QR decoding             `@zxing/browser`
  Background processing   Web Workers where useful
  Hosting                 Cloudflare Pages
  Source control          GitHub

### Architecture

-   Static single-page application.
-   Client-side routes `/` and `/create`.
-   QR generation, image processing, rendering, and validation run
    in-browser.
-   No required application API, database, or server-side image
    processing.
-   Cloudflare Pages serves static assets.

### Suggested source structure

``` text
pixel-qr/
├── public/
│   ├── fonts/
│   └── assets/
├── src/
│   ├── app/
│   │   ├── router.tsx
│   │   └── layouts/
│   ├── pages/
│   │   ├── home/
│   │   └── create/
│   ├── components/
│   │   ├── landing/
│   │   ├── editor/
│   │   ├── ui/
│   │   └── pixel/
│   ├── engine/
│   │   ├── qr/
│   │   ├── image/
│   │   ├── renderer/
│   │   └── validation/
│   ├── animations/
│   ├── workers/
│   ├── hooks/
│   ├── styles/
│   └── main.tsx
├── package.json
└── vite.config.ts
```

### Engine boundaries

Keep processing logic independent from React components: - `qr/`: encode
payload and expose QR matrix/functional-region metadata. - `image/`:
load, crop, resize, and adjust image pixels. - `renderer/`: map image
values to eligible modules and render to Canvas. - `validation/`: decode
final output and compare payloads. - `workers/`: move expensive
processing off the main thread when profiling warrants it.

Verify that the selected QR library exposes the matrix and metadata
needed. If not, add an adapter or choose a compatible encoder; do not
infer functional regions from a finished bitmap.

## 8. Performance Requirements

-   Avoid loading generator code on the landing page where practical.
-   Lazy-load generator and decoder on `/create`.
-   Avoid full-resolution processing on every slider movement.
-   Use a lower-resolution preview during interaction and export
    resolution on demand.
-   Use Web Workers when profiling demonstrates a benefit.
-   Keep animations lightweight.
-   Resize large images and provide clear feedback.

## 9. Error and Empty States

Provide clear messages for: - Empty QR content. - No image uploaded. -
Unsupported image format. - Image too large or unreadable. - QR payload
exceeds capacity. - QR rendering failure. - QR validation failure. -
Export failure. - Unsupported browser feature.

Never silently fail or leave a blank preview.

## 10. Deployment Requirements

### Cloudflare Pages

-   Connect GitHub repository.
-   Production branch: `main`.
-   Build command: `npm run build`.
-   Output directory: `dist`.
-   Configure SPA fallback so direct navigation to `/create` works.
-   No environment secrets required for MVP.
-   Verify both routes in production.

### Deployment checks

-   Landing page loads.
-   Direct navigation and refresh on `/create` work.
-   No critical browser-console errors.
-   Upload, generation, validation, and PNG export work in production.
-   No image or payload is unintentionally sent to a remote service.

## 11. MVP Acceptance Criteria

The MVP is ready when: 1. `/` explains the product clearly. 2. Landing
CTA navigates to `/create`. 3. Landing uses restrained pixel visuals and
GSAP motion. 4. User can enter URL or text. 5. User can upload a
supported image. 6. Application generates a QR from the content. 7.
Image is transformed and integrated without changing the encoded QR
matrix. 8. Functional QR structures and quiet zone remain intact. 9.
User can adjust initial visual controls. 10. Rendered output is decoded
and compared with the intended payload. 11. Validation failures are
communicated honestly and a conventional QR fallback is available. 12.
User can export PNG. 13. Main experience works on desktop and mobile.
14. Image processing occurs locally. 15. Cloudflare Pages supports
direct navigation to both routes.

## 12. Development Roadmap

### Phase 1 --- Foundation

-   Create Vite + React + TypeScript project.
-   Configure Tailwind CSS v4.
-   Configure React Router.
-   Establish design tokens and base components.
-   Confirm Cloudflare Pages build.

### Phase 2 --- Landing page

-   Build navigation, hero, showcase, how-it-works, features, CTA, and
    footer.
-   Add GSAP and ScrollTrigger.
-   Add reduced-motion behavior.
-   Verify responsive layouts.

### Phase 3 --- QR engine proof of concept

-   Generate QR matrix from user input.
-   Identify functional and data regions.
-   Upload and process image.
-   Implement first image-to-module renderer.
-   Verify decoding.
-   Compare with conventional QR baseline.

### Phase 4 --- Generator interface

-   Build `/create`.
-   Add content input and image upload.
-   Add live preview and visual controls.
-   Add loading and error states.

### Phase 5 --- Validation and export

-   Integrate browser QR decoding.
-   Compare decoded content with intended payload.
-   Add fallback rendering.
-   Implement high-resolution PNG export.
-   Test with real mobile scanner apps.

### Phase 6 --- Quality and deployment

-   Test mobile and desktop.
-   Test large and difficult images.
-   Check accessibility and reduced motion.
-   Deploy to Cloudflare Pages.
-   Verify production routing and functionality.

## 13. Risks and Mitigations

  -----------------------------------------------------------------------
  Risk                                Mitigation
  ----------------------------------- -----------------------------------
  Artistic treatment makes QR         Preserve QR matrix and validate
  unscannable                         output

  Image mapping changes encoded       Separate encoding from rendering;
  modules                             never flip module polarity

  Some payloads leave little image    Explain trade-offs and test payload
  detail                              length/QR version

  Functional patterns are obscured    Explicitly identify and protect QR
                                      functional regions

  Large images slow editor            Resize previews and use workers
                                      when useful

  Browser decoder passes but external Test multiple real scanner apps and
  scanners fail                       devices

  Library lacks required matrix       Verify in proof of concept before
  metadata                            committing
  -----------------------------------------------------------------------

## 14. Open Technical Decisions

Resolve through implementation experiments: 1. Whether the selected QR
encoder exposes enough matrix and functional-region information. 2. The
exact mapping method that preserves module polarity while producing a
recognizable image. 3. Which sampling and dithering methods balance
image similarity and scan reliability. 4. Practical payload length, QR
version, output size, and contrast limits. 5. Which decoder settings and
external scanner tests define release validation.

## 15. Success Measures

-   Users can complete creation without an account.
-   Generated artwork exports successfully.
-   Outputs marked valid decode to the expected payload.
-   Users can understand and recover from failed validation.
-   Application works on desktop and mobile.
-   Core workflow requires no paid API or remote image processing.

**Product principle: A beautiful QR that cannot be scanned is not a
successful Pixel QR.**
