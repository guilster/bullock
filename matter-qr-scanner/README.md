# Matter QR Scanner

Single-file, fully offline HTML app for scanning Matter onboarding QR codes.

- Open `index.html` in a browser (double-click works; camera scanning needs a secure context, which `file://` and `localhost` both provide).
- Scan with the camera, upload a QR image, or paste the `MT:...` text / an 11- or 21-digit manual pairing code.
- Shows the decoded payload (vendor/product ID, discriminator, passcode, flow, discovery capabilities) and derives the 11- and 21-digit manual pairing codes.
- Auto-detects manufacturer and device for Aqara (VID 4447), Eve (VID 4874) and IKEA (VID 4476) Matter devices; drop-downs allow manual selection otherwise.
- Inventory is stored only in the browser's localStorage; export it to CSV from the app.
- No network requests, no external dependencies at runtime (jsQR is inlined).

`index.html` is built from `src-template.html` + `matter-core.js` + `app.js` via `node build.js`.
