# Papertide design

Papertide should feel like a good financial paper: calm, exact and quick to read. The home page says what it is in a few words. The analysis stays inside the app.

## Colour

Tokens are RGB channels in `app/globals.css`, exposed through `tailwind.config.ts`, so `bg-ink/10` works.

| Token | Use |
| --- | --- |
| `ground`, `inset` | White page, and a faint tint for hover and bands |
| `ink`, `soft`, `line` | Text, secondary text, hairlines |
| `brand` | Ultramarine: main buttons, links, selected things |
| `accent` | Rose: a second voice, used little |
| `hero`, `deep` | Full ultramarine areas: home page, sidebar, footer |
| `c1` to `c5` | Chart series, in this order. Checked for colour blindness on white |
| `gain`, `loss` | Money gained or lost only, always with a sign |

## Type

Geist throughout. Large headings are tight (`-0.045em` or tighter) and short. Figures use `tabular-nums` so they don't jump. Write in sentence case.

## Layout

- Separate things with space and hairlines, not with boxes. Only the order form has a frame.
- Corners are 4px. No shadows or gradients behind content.
- One main button on a page.
- Every figure says what it means in a sentence beside it.
- No emojis, and an icon only where it is clearer than a word.

## Charts

Plain SVG in `components/charts`. One axis, thin lines, direct labels. A legend names two or more series. Say when values are simulated or assumed.

## Motion

Only the wave on the home page moves by itself. It stops when it is out of sight, and for anyone who asks for less motion.

## Logo

One line that rises like a wave, curls over and becomes a P (`components/brand/logo.tsx`). Files are in `public/brand`. Don't outline, tilt or recolour it beyond white, ink and ultramarine.
