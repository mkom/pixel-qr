# Pixel QR

Pixel QR turns a link or text payload and an image into a scannable pixel-art QR code. Image processing and QR generation happen locally in your browser; your files and payloads are not uploaded.

**Public app:** [https://pixelqr.mzkom.my.id](https://pixelqr.mzkom.my.id)

## Features

- Preview a QR code as pixel art while adjusting the source image.
- Upload PNG, JPEG, or WebP images up to 10 MB.
- Adjust image position, zoom, brightness, contrast, and saturation.
- Validate the generated QR code and export a high-resolution PNG (up to 8× scale).
- Use the responsive creation studio on desktop or mobile.

## Getting started

Requires Node.js and npm.

```bash
npm install
npm run dev
```

Open the local URL printed by Vite, then select **Create Pixel QR** or navigate to `/create`.

## Routes

- `/` — landing page and QR gallery
- `/create` — QR creation studio

## Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the Vite development server |
| `npm run build` | Type-check and create a production build |
| `npm run preview` | Preview the production build locally |
| `npm run lint` | Run ESLint |
| `npm run test` | Run the Vitest suite |
| `npm run test:watch` | Run Vitest in watch mode |

## Cloudflare Pages

Build command: `npm run build`

Build output directory: `dist`

The `public/_redirects` file keeps client-side routes available when they are opened
directly or refreshed.

## Tech stack

React, TypeScript, and Vite; QR generation and validation use `qrcode` and ZXing Browser. Image processing runs client-side.

The browser-tab icon is the SVG at [`public/favicon.svg`](./public/favicon.svg).
