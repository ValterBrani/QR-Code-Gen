# QR Code Generator

[Lire en français](README.fr.md)

Make a QR code for a link, a Wi-Fi network or a contact. It is drawn at its real printed size, and read back automatically to check that it works.

**[Open QR Code Generator](https://qr-code.sacic.me/)**

![A form on the left; on the right, the QR code on a cutting mat whose squares are one centimetre](docs/screenshot.png)

## What it does

- **Three kinds of code:** a link or text, a Wi-Fi network, a contact card. Accents, emoji and other alphabets work.
- **Drawn as you type.** What you download is always what you see.
- **Tested automatically.** Each code is scanned by the page, which tells you if the result differs from what you typed, or if the colours are risky.
- **Real size.** Choose the printed width: each square of the mat is one centimetre. The page estimates the scanning distance and warns you when the code is too small.
- **Export:** SVG at the printed width, PNG and JPG up to 2400 px, copy, or print directly at the right size.
- **Options:** colours, and how much damage the code can take.

The scanning distance is a rule of thumb: about ten times the width of an ordinary code, less for a dense one. Test a printed copy before you make a hundred.

## Privacy

Wi-Fi passwords and contacts stay in the page. Its Content Security Policy blocks every outgoing request, the libraries are included in the repository, and only your theme choice is saved.

A QR code isn't encrypted: anyone who scans a Wi-Fi code can read the password.

## Run it locally

```bash
git clone https://github.com/ValterBrani/QR-Code-Gen.git
```

Then open `index.html`. There is nothing to build.

| File | Role |
| --- | --- |
| `js/payload.js` | Text, Wi-Fi and contact formats |
| `js/code.js` | Builds, draws and reads back the code |
| `js/script.js` | The page |
| `vendor/` | [qrcode-generator](https://github.com/kazuhikoarase/qrcode-generator) and [jsQR](https://github.com/cozmo/jsQR) |

Run the tests with Node 22 or later:

```bash
node --test
```

## QR expert agent

[`.github/agents/qr-expert.agent.md`](.github/agents/qr-expert.agent.md) is a prompt for Copilot Chat, for reviews focused on QR codes.

## License

[MIT](LICENSE). The libraries keep their own licenses, listed in [`vendor/`](vendor/README.md). The Barlow font is under the [SIL Open Font License](fonts/OFL.txt).

QR Code is a registered trademark of DENSO WAVE INCORPORATED.
