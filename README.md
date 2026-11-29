# Gmail PFP Maker

A small browser app that makes Gmail-style letter avatars. Pick a glyph, set a background, download the image.

![Gmail PFP Maker in Russian](docs/preview.png)

![Gmail PFP Maker in English](docs/preview-en.png)

## What it does

- Use a letter from A-Z or a-z, a digit, or your own text up to four characters. Cyrillic works.
- Choose from 16 background presets, the color picker, a hex field, or the random color button. The first three presets match the sample avatars: `#000000`, `#512DA7`, `#AB46BC`.
- Use a solid color or a two-color linear gradient. Set both colors and the angle, pick one of six gradient presets, or generate a random pair.
- Switch the whole interface between Russian and English. The choice is remembered.
- Set the text color to white, dark, automatic by background brightness, or your own hex value.
- Pick a square (the file Gmail stores), a circle (what Gmail shows in the interface), or a rounded square.
- Set font weight to 400, 500, or 700 and scale the glyph from 70% to 120%.
- Export PNG, JPG, or SVG at 128, 256, 512, or 1024 px.
- Save up to eight of your own presets. Settings and theme survive a reload.

The preview and the downloaded file use the same canvas renderer, so the image you save matches what you see.

## Run it

Open `app/index.html` in a browser. There is no build step and no server. The app works offline; Roboto is bundled in `app/fonts/`.

## Files

| Path | What it holds |
| --- | --- |
| `app/index.html` | Layout |
| `app/styles.css` | Frutiger Aero styling, light and dark themes |
| `app/app.js` | State, canvas rendering, export, presets |
| `app/i18n.js` | Russian and English interface strings |
| `app/fonts/` | Roboto Regular, Medium, Bold (Apache 2.0) |
| `app/images/` | The wallpaper and a hand-written SVG fish |
| `examples/` | Sample avatars and the wallpaper source |
| `docs/preview.png` | Russian interface screenshot |
| `docs/preview-en.png` | English interface screenshot |

## Credits

Roboto is licensed under Apache 2.0. The wallpaper came with the project. The fish was drawn as SVG for this app.

Русская версия: [README.ru.md](README.ru.md).
