# Pixel QR — image-guided rendering report

## Rekomendasi default (current)

> **True Pixel Art / Retro 16-bit** — 24-color median-cut palette, pixel grid
> 3 × QR modules (auto), **detail boost v10**, EC **H**, 4-module white quiet
> zone, brightness/contrast/saturation at 0, `cover` crop with 0.38 portrait
> bias. Exact boosted payload is encoded and decoded/validated.
>
> Alternatives: **Retro 8-bit** (16 colors, 2 × modules) for a bolder game-art
> look; **Fine Pixel Art** (48 colors, 4 × modules) for more detail; detail
> boost 0 if the original payload must be kept byte-for-byte.

## 1. Diagnosis of the old renderer

The old pipeline was: `encode` → centre-crop image → downscale directly to an
N×N grid (N = QR module count) → brightness/contrast/saturation → for each data
module map the sampled pixel into a **fixed** luminance band matching the QR
polarity → draw one flat `fillRect` per module.

Root causes of poor subject recognizability:

1. **Luminance collapse (dominant).** `mapColorToSafeBand` forced every dark
   module into luminance 10–65 and every light module into 190–250 regardless
   of the source pixel. Mid-tone gradients — which carry most of a face — were
   erased. Only hue and a narrow residual brightness range survived.
2. **Resolution mismatch.** The default payload produced a v3 / 29×29 matrix.
   Smoothing straight from up to 2048 px to 29×29 averaged away edges; about
   half the cells were forced dark, leaving far too few samples for a face.
3. **One flat colour per module.** The QR checkerboard was the only strong
   high-frequency signal, so it dominated perception.
4. **No decision loop.** Anchors and bands were hardcoded; nothing scored
   image fidelity or used the decoder to choose a styling.
5. **Validation/fallback gaps.** Only the small preview canvas was validated;
   export re-rendered at high scale without validation. A failed result was
   still exported, and the UI claimed "Level-H = 30% recovery reserved for
   pixel art", which is false (H restores ~30% of damaged *codewords*; the app
   used none of that budget).

Worth keeping: the encoder wrapper (`isDark` / `isReserved` from the `qrcode`
library correctly identifies all functional patterns), image loading/validation,
crisp integer-scale canvas rendering with a 4-module quiet zone, and the
exact-payload ZXing check.

## 2. New approach

- `image/analyze.ts` samples at **4× the module resolution**, applies the
  existing adjustments, then reduces to per-module mean colour, edge energy
  and a saliency weight (skin-tone / centre / edge heuristic). Optional
  subject-focused crop is derived from that saliency map — no external API.
- `renderer/palette.ts` remaps luminance into the polarity band while
  **preserving chromaticity** (scaling around the luminance axis rather than
  adding a constant to each channel, which clips saturated colours).
- `renderer/generate.ts` builds candidates, decodes each with the real ZXing
  decoder using exact payload comparison at two resolutions, and falls back
  Adaptive → Safe → Conventional. Export re-runs the same pipeline at export
  scale; the filename and badge reflect the actual mode and validation result.
- Functional modules always use fixed anchors and are never sampled, flipped
  or tiled.

## 3. Rendering modes

| Mode | Behaviour | Matrix changes? |
|---|---|---|
| **Safe** (default in Studio) | Strict polarity; dark band 20–78, light band 180–245; chroma preserved; flat modules. | No |
| **Adaptive** | Fixed search space over dark/light band centres, chroma boost and 1×/2× sub-module tiling. Candidates are ranked by a saliency-weighted fidelity score; only the best few are decoded. Best validated candidate wins. | No |
| **Experimental** | Starts from the best adaptive style, ranks data modules by the fidelity gain of flipping, then tries flip budgets of 3%, 2%, 1%. Every tier is decoded; the largest passing tier is used. Uses 2×2 sub-module tiling. | Yes — bounded flips of non-functional modules only |
| **Conventional** | Fixed black/white anchors; automatic fallback. | No |

Experimental output is labelled as experimental in the UI and filename and is
never reported as generally scan-safe.

## 4. Detail boost

QR version is data-driven; it cannot be set directly. The opt-in detail boost
appends a deterministic, visible suffix (`#pixelqr=v10:000…` for URLs, a
bracketed suffix for arbitrary text) until the encoder reaches v7/v10/v15 at
EC H. The **full padded string** is encoded and compared after decoding; the
original text remains a prefix and is displayed in the Studio. Advantages and
costs are explicit in the UI.

## 5. Validation results

Automated tests (`npm test`) exercise the real ZXing decoder through a mock
canvas, not a fake status:

- 87 tests pass, including exact-payload decoding for safe, adaptive and
  experimental renders, rejection of a mismatched payload, EC-H version
  targeting (v7/v10/v15), and a v10 detail-boosted render.
- Two decode sizes are required per accepted candidate. Sizes are derived from
  the validation render so they never upscale: v3 → 296 px + 213 px,
  v10 → 520 px + 416 px.
- A visual A/B dump was produced for a synthetic shaded portrait at v3 and v10
  using the same engine and decoder (`old` = legacy mapping, `safe`,
  `adaptive`, `experimental`):
  - v3: legacy valid; safe valid (1 try); adaptive valid (1 try);
    experimental valid with 17 flips.
  - v10: legacy valid; safe valid; adaptive valid; experimental valid with
    83 flips.
  - Node timings: v3 ≈ 9–22 ms per mode; v10 ≈ 33–72 ms per mode. Browser timing
    will differ.
- Visually, at both versions the new safe/adaptive outputs keep the subject's
  skin tones and broad shading better than the legacy checkerboard; the
  experimental flip mode produces the smoothest, most readable face. At v10
  the improvement is substantially larger than at v3, confirming that QR
  version is the main ceiling on recognizability.

The `/lab` route renders five synthetic image classes (portrait, high
contrast, low light, complex background, flat illustration) plus a local upload
side by side in all three modes with decoder verdict, fidelity score, flip
count, attempt count and timing. Use it to compare real outputs before
changing defaults.

## 6. Known limitations

- With polarity preserved, the QR binary pattern is the image carrier; absolute
  photo luminance cannot be reproduced. Faces remain partly speckled at v3.
- Error correction level H does **not** license arbitrary module edits. Mode 3
  uses a bounded flip budget and decoder gate, but a browser decoder passing
  two sizes is not proof of universal compatibility with physical scanners,
  print scaling, lighting or damaged codes.
- The saliency crop is a colour/centrality heuristic, not real face detection;
  it can pick the wrong region for unusual images. Manual zoom/offset remains
  available and authoritative.
- ZXing validation can produce false negatives at high versions when a canvas
  is downscaled aggressively; validation sizes were adjusted to avoid this.
  It can also rarely produce false positives relative to other scanners.
- Higher versions need longer payloads, which changes the decoded text. This
  is opt-in and visible, but may be unacceptable for some use cases.
- Sub-module tiling increases detail but relies on the decoder tolerating
  within-module variation; it is accepted only after decoding passes.
- Candidate search runs synchronously on the main thread (debounced by 220 ms
  in the Studio). If profiling shows jank at high versions, move `generateQr`
  into a Web Worker; no worker was added preemptively.

## 7. Recommended defaults

- Studio default (after the redesign below): **Overlay / Subtle**, EC H, no
  detail boost, pixel-art resolution 128, quiet zone 4 modules,
  `image-rendering: pixelated`, integer module scale.
- For portraits or faces: enable **detail boost V10+** (or V7+ for shorter
  payloads) and use Adaptive; consider Experimental only after checking the
  `/lab` comparison and accepting the labelled risk.
- For maximum compatibility: Safe with no boost, or the automatic conventional
  fallback.

## 8. Testing locally

```bash
npm install
npm test            # unit + decoder-validation tests
npm run build       # typecheck + production build
npm run dev         # open /create for the Studio, /lab for comparisons
```

In `/lab`, set the payload, choose a detail boost, optionally upload a real
photo, then run the comparison. Check the decoder badge and fidelity score for
each mode before exporting from `/create`.

---

# Image-first overlay redesign (reference-driven)

The attached reference is a clean portrait photograph
(`Senyum Hangat di Ruang Nyaman.png`, 941×1672). It is a **source/look
reference**, not an artistic-QR output: it contains no finder patterns, QR
texture or white frame. The visual comparison below is therefore against the
photo's appearance plus the written target description — not a pixel-level
match to a finished QR artwork.

## Stage 1 — Audit of the previous output

The previous overlay renderer (`overlay.ts`, now replaced) kept the image as a
base layer but forced **every** source luminance into a narrow high-key band
(190–246 for Subtle) before drawing small dark marks. A rendered A/B dump with
the attached photo confirmed the failure:

- **Before:** the portrait collapsed into a nearly uniform pale-grey wash.
  Hair (source luminance ≈ 68), skin (≈ 161) and shirt (≈ 216) were all mapped
  into 190–246, so tonal depth and identity were erased. The finder patterns
  were the only clearly visible structure.
- Root cause: light QR modules were protected **globally** by washing out the
  whole image, rather than locally at each module's sampling point.
- Secondary causes: `contain` fit squeezed the tall portrait into a narrow
  centred strip, and the default QR version (v3, 29×29) limited texture detail.

Encoder metadata (`modules.isReserved`), fixed functional anchors, the
4-module white quiet zone, two-size ZXing validation and the conventional
fallback were correct and were kept.

## Stage 2 — Prototype

`src/engine/renderer/overlay.ts` was rewritten around **polarity-pinned pixel
art**:

1. `createPixelArt()` keeps the image's natural luminance, applies the existing
   brightness/contrast/saturation controls, quantizes to 16–24 levels and
   draws nearest-neighbour pixel cells. `cover` fit fills the frame; tall
   images get a 0.38 upward crop bias so the face is preserved.
2. `renderImageFirst()` draws the image as the base layer, then:
   - functional modules: fixed high-contrast full-size anchors;
   - dark data modules: a small **near-black pin** (luminance ≈ 12) at the
     module centre;
   - light data modules: a light pin **only** where local luminance is below
     the mode's threshold; elsewhere the image keeps its own tone.

Mode parameters (after decoder-driven tuning):

| Mode | Pin size | Dark pin lum | Light-pin threshold |
|---|---|---|---|
| **Subtle** | 0.45 × module | 4–20 | 100 |
| **Balanced** | 0.52 × module | 4–18 | 120 |
| **High contrast** | 0.62 × module | 2–14 | 140 |

A pin size ≥ 0.45 was required for pins to survive the 0.8× validation
downscale; a dark pin near luminance 12 was required for ZXing to stop raising
`ChecksumException` without enlarging pins further.

## Stage 3 — Validation

Real decoder tests (`@zxing/browser`, exact payload, two sizes) drove the
parameter choices:

- Dark pins at luminance ≈ 38 failed with `ChecksumException`; pins at ≈ 12
  decoded at every tested size and threshold.
- Pin scale 0.30 failed the 0.8× downscale; 0.45 decoded at 0.8×, 0.85× and
  0.9×. Subtle therefore uses 0.45.
- The final export canvas is now decoded too (`validateFinal: true`); if it
  fails, `generateQr` re-renders a conventional symbol instead of exporting an
  unverified artistic render.

## Stage 4 — Integration

- `overlay.ts`: renderer + styles rewritten; `imageOpacity` and
  `portraitCropBias` are available as engine options.
- `generate.ts`: added final-canvas validation with conventional fallback.
- `useCreateState.ts` / `LabPage.tsx`: removed hardcoded 190–246 band; use
  `cover` with portrait bias and quantization 24; export requests final
  validation.
- `overlay.test.ts`: rewritten for the new strategy (tonal range preserved,
  decoder checks for all modes, dark/light pin checks, wrong-payload rejection).
- `visual-dump.test.ts`: opt-in utility (`PIXELQR_DUMP_DIR`) that writes PNG
  dumps of the attached photo and each mode for manual A/B inspection.

## Stage 5 — Before/after and results

- **Before:** portrait unrecognizable, pale grey wash + finder patterns.
- **After (Subtle):** the face, hair, shirt and background read immediately;
  QR modules appear as a fine dark pixel texture; three finder patterns are
  prominent; a clean white quiet zone frames the artwork. Balanced and High
  Contrast add progressively more QR texture while keeping the face readable.
  Dumps: `pixelqr-before/` and `pixelqr-final2/` in the temp directory.
- `npm test`: **88 passed, 1 skipped** (the opt-in visual dump). Every overlay
  mode decodes at two sizes; a mismatched payload is rejected.
- `npm run build`: passes (only the pre-existing large-chunk warning).

## Known limitations

- The encoded QR polarity still constrains tone: dark modules must stay dark,
  so a fine dark speckle grid is unavoidable. Subtle is image-dominant but not
  invisible.
- Light pins appear as small bright speckles in very dark regions (hair). This
  is the price of protecting light modules without washing out the image.
- Detail is capped by QR version. The default exact payload produces v3;
  opt-in detail boost (v7/v10/v15) yields a much finer texture but changes the
  decoded text by a documented suffix.
- `cover` crops non-square images; the 0.38 portrait bias is a heuristic and
  manual zoom/offset remains authoritative.
- ZXing success at two sizes does not guarantee every physical scanner, print
  size or lighting condition. No external scanner testing was performed.

## Recommended default (superseded)

This was the recommendation for the image-first overlay renderer. The current
recommendation is at the top of this file and in the final section.

**Overlay / Subtle**, pixel-art resolution 128, EC H, no detail boost, 4-module
quiet zone. Use Balanced or High Contrast when scan robustness matters more
than subtlety; enable detail boost v10 for portrait sources when a longer
decoded payload is acceptable.

---

# True pixel-art rendering engine

## Pipeline

`crop → pixelate → median-cut quantization → pixel-art enhancement → QR
integration → ZXing validation → export`

The image is no longer a photograph with QR dots on top. It is transformed
into pixel art **first**, and the QR matrix is expressed using that same pixel
grid.

- `src/engine/image/quantize.ts`: dependency-free median-cut quantizer.
- `src/engine/renderer/pixelArt.ts`:
  - `downsampleToGrid()` performs the real pixelation (smooth downsample to a
    small working grid, then all subsequent drawing is nearest-neighbour with
    integer square cells).
  - `createPixelArtImage()` applies brightness/contrast/saturation and reduces
    the image to a 16/24/48-color palette.
  - `workingGridSize()` snaps the working resolution to an exact multiple of
    the QR module count, so every QR module covers k×k whole pixel cells.
  - `renderPixelArtQr()` maps the quantized palette into a dark band and a
    light band according to the encoded QR polarity; functional modules keep
    fixed high-contrast anchors, and the 4-module quiet zone stays white.

## Presets (real parameter changes)

| Preset | Pixel grid | Palette | Character |
|---|---|---|---|
| **Retro 8-bit** | 2 × modules | 16 colors | Largest visible blocks |
| **Retro 16-bit** | 3 × modules | 24 colors | Balanced detail (default) |
| **Fine Pixel Art** | 4 × modules | 48 colors | Smaller blocks, more detail |

A resolution override is available and is snapped to a whole number of QR
modules so the grid relationship is never broken.

## Comparison prototype

`PIXELQR_DUMP_DIR=... npx vitest run src/engine/renderer/pixelArt.test.ts`
writes the four stages for the attached portrait:

1. `00-source.png` — original photo.
2. `01-pixelated.png` — downsampled/upscaled pixels, no quantization.
3. `02-quantized.png` — genuine pixel art (square blocks, limited palette,
   clearly separated shadows and highlights, face still recognizable).
4. `03-qr-<preset>.png` — final Pixel QR for each preset.

Inspected result: stage 3 is unmistakably retro pixel art; stage 4 at v3 keeps
the pixel-art look but the 29-module grid is coarse. At v10 (via the existing
visible detail boost) the face, eyes, smile and hair read clearly while the
finder/alignment patterns remain conventional square QR structures.

## Validation

- All three presets decode with the exact payload at two sizes.
- The default v10 + Retro 16-bit export path is tested with `validateFinal`.
- Validation sizes are now whole multiples of the module count
  (v10: 520 + 390 px instead of 520 + 416 px), removing false negatives at
  high versions on nearest-neighbour downscale.
- Conventional fallback is preserved and re-validated before export.
- `npm test`: **96 passed, 2 skipped** (opt-in visual dumps).
- `npm run build`: passes (pre-existing chunk-size warning only).

## Known limitations

- The default v3 matrix is too coarse to preserve facial detail in pixel-art
  form; the generator therefore defaults to the visible v10 detail boost. The
  decoded string includes the documented suffix and is validated exactly.
- QR polarity still forces two luminance bands; fine gradations are reduced,
  though the bands were softened as far as ZXing allowed.
- `cover` crops tall images; the 0.38 portrait bias is a heuristic and manual
  zoom/offset remains authoritative.
- Browser decoder success is not proof for every physical scanner.

## Recommended default

**True Pixel Art / Retro 16-bit**, 24-color palette, v10 detail boost, EC H,
4-module quiet zone. Use Retro 8-bit for a stronger game-art look, Fine for a
more detailed image, and a lower detail boost if the exact original payload
must be preserved.
