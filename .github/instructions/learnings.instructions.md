---
description: QR encoding and matrix-generation learnings for this project
applyTo: 'src/engine/qr/*.ts, src/pages/create/*.ts, src/pages/create/**/*.tsx'
---

## Learnings

- QR version is a property of the encoded matrix, not of the payload string. To use a fixed version without changing scanned text, pass the target `version` to the encoder and use that resulting matrix throughout preview and export; encoding the same payload again without the version option selects the smallest version that fits.
