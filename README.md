# Cat Printer

A web-based app for printing to Bluetooth cat thermal printers (GB01, MX05, and similar).
No installation required — runs entirely in the browser via the Web Bluetooth API.

## Features

- **Stacked modules** — combine blocks in any order; reorder with up/down buttons
  - **Drawing canvas** — draw freehand with adjustable brush size and canvas height
  - **Text** — choose font, size, weight, and alignment; text auto-wraps to the print width
  - **Image import** — load any image, scaled to print width with Floyd-Steinberg dithering or simple threshold, with optional invert
- **Print all** — all modules are composited and sent to the printer in one pass

### Fonts

Includes a selection of fonts suited for thermal printing:
Sans-serif, Serif, Monospace, [Anton](https://fonts.google.com/specimen/Anton), [Courier Prime](https://fonts.google.com/specimen/Courier+Prime), [Press Start 2P](https://fonts.google.com/specimen/Press+Start+2P), [Permanent Marker](https://fonts.google.com/specimen/Permanent+Marker)

## Requirements

- A browser with Web Bluetooth support (Chrome / Chromium / Edge on desktop; Chrome on Android)
- A compatible cat thermal printer paired over Bluetooth

## Usage

Open `index.html` directly in a supported browser (or serve it over HTTP/HTTPS — Web Bluetooth requires a secure context for non-localhost).

1. Click **Connect** and select your printer from the Bluetooth device picker
2. Add one or more modules with the **+ Drawing**, **+ Text**, or **+ Image** buttons
3. Click **Print All** to send everything to the printer

## Browser Compatibility

Web Bluetooth is required. As of 2025:

| Browser | Support |
|---|---|
| Chrome / Chromium (desktop) | ✅ |
| Chrome (Android) | ✅ |
| Edge | ✅ |
| Firefox | ❌ not supported |
| Safari | ❌ not supported |

## Protocol Notes

Tested on the MX05. Should work on GB01 and similar printers that share the same BLE protocol.

- Printer width: 384px (48 bytes per row, 1-bit packed)
- BLE service UUID: `0xAE30`, advertised as `0xAF30`
- Energy level doesn't appear to have an appreciable effect on the MX05; there may be two rough ranges: `0x0000–0x00FF` (light) vs `0x0100–0xFFFF` (dark)
- DPI command (`0xA4`) shows no observable difference — `0x33` is used as the conventional value

## License

MIT — see [LICENSE](LICENSE)

## See Also

- [gb01print](https://github.com/amber-sixel/gb01print) — Python CLI for GB01
- [xssfox's protocol gist](https://gist.github.com/xssfox/b911e0781a763d258d21262c5fdd2dec) — protocol reverse engineering notes
- [kitty-printer](https://github.com/NaitLee/kitty-printer) — TypeScript protocol implementation
