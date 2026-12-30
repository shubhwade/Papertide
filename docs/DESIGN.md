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

Motion belongs to the home page. Inside the app only the data moves.

- Every moving picture is made of fine lines, and shows something: the 24 lines beside "Read it. Trade it. Understand it." are a page of text, then the simulated companies' past year, then how often each moved by how much in a day.
- Canvas drawings use `useScene`. It rests when the drawing is out of sight, and lowers the resolution on slow devices so that movement stays even.
- Things that move when they come into view use `useSeen`, `Reveal` and `RisingHeading`. All text is readable without the script.
- With "reduce motion" on, each drawing is one finished picture, and nothing slides, counts or plays by itself.

## Left edge

The logo, large headings, text and buttons on the public pages start on the same line. Geist leaves space beside large letters, so large headings on the home page use `flush` from `lib/type.ts` to take it away.

## Logo

One line that rises like a wave, curls over and becomes a P (`components/brand/logo.tsx`). Files are in `public/brand`. Don't outline, tilt or recolour it beyond white, ink and ultramarine.
