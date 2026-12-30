# Brand

Logo, icon and colours of Symptide, for places outside the app such as a checkout page, a store or an article. The app and the website do not load anything from this folder.

The SVG files are the originals. The PNG files are drawn from them at twice the size, with a transparent background.

| File | Use |
| :- | :- |
| `logo-light` | Name with moon, for light backgrounds |
| `logo-dark` | Name with moon, for dark backgrounds |
| `logo-waves-light` | With waves, for light backgrounds |
| `logo-waves-dark` | With waves, brings its own night sky |
| `mollie-checkout.png` | `logo-waves-light` on white, 375 x 150, as used on the Mollie checkout (at most 640 x 150 there) |
| `icon.svg` | App icon for scaling. It is a redrawn copy: the app's own icons come from `werkzeug/icons.mjs` |

Kept elsewhere:

- App icons: `public/icon-192.png`, `public/icon-512.png`, `public/icon-mask.png`, drawn by `node werkzeug/icons.mjs`
- Link preview: `website/assets/vorschau.png`, drawn by `werkzeug/vorschau.html`. No slogan on it
- Moving logo on the start screen: `public/start.js`, with the moon as it stands today

## Colours

| Colour | Hex |
| :- | :- |
| Night, background and dark text | `#14113A` |
| Accent, line and waves | `#B3A6FF` |
| Glow in the icon | `#7C6CE8` |
| Buttons with white text (contrast 5.2:1) | `#6A58DC` |
| Dark side of the moon | `#2C2660` |

The sky takes other colours in each cycle phase, see `phasen` in `public/daten.js`.

## Font

Inter, weight 600, letters set slightly closer (-0.045 em). In the logos the letters are shapes, so no font is needed. Licence: `licenses/Inter-OFL.txt`.
