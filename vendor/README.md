# Bundled libraries

Kept in the repository so that no third party sees the Wi-Fi passwords and contacts typed in the page.

| File | Package | Version | License | Role |
| --- | --- | --- | --- | --- |
| `qrcode.js` | qrcode-generator, `dist/qrcode.js` | 2.0.4 | MIT, notice in the file | Builds the code |
| `jsQR.js` | jsqr, `dist/jsQR.js` | 1.4.0 | Apache 2.0 | Reads it back as a test |

`jsQR.js` has one correction: in the table for version 23, the alignment pattern at 74 is moved to 78, as in the QR standard. Without it, sound codes of 109 modules fail the test. The tests cover this case.

To update a file, run `npm pack <package>`, extract it, copy the file here, change the version above and run `node --test`.
