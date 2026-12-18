# Matter QR Scanner

Single-file, fully offline HTML app for scanning Matter onboarding QR codes.

- Open `index.html` in a browser (double-click works; camera scanning needs a secure context, which `file://` and `localhost` both provide).
- Scan with the camera, upload a QR image, or paste the `MT:...` text / an 11- or 21-digit manual pairing code.
- Shows the decoded payload (vendor/product ID, discriminator, passcode, flow, discovery capabilities) and derives the 11- and 21-digit manual pairing codes.
- Auto-detects the manufacturer for Aqara (VID 4447), Eve (VID 4874) and IKEA (VID 4476) and suggests the device model from the product ID. The model lists are unverified; you can pick another model and give each device your own name.
- After a camera capture the camera stops, so the code on screen can't be overwritten while you fill in the details.
- Warns before adding a device that is already in the inventory.
- Inventory is stored only in the browser's localStorage. Export it to CSV for a backup, and import that CSV again (here or in another browser); devices already present are skipped.
- No network requests, no external dependencies at runtime (jsQR is inlined).

`index.html` is built from `src-template.html` + `matter-core.js` + `app.js` + `vendor/jsqr.min.js` via `node build.js`. Edit the source files, not `index.html`.

`vendor/jsqr.min.js` is [jsQR](https://github.com/cozmo/jsQR) (Apache-2.0).
