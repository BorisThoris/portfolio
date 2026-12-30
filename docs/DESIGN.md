# Design

One idea: the page is a building in Sofia, and the code paints every pixel of it.

## The picture

- A scene is an `Actor` with `step(dt)` and `draw(surface)`. It writes whole cells into an array; nothing is smoothed, blurred or scaled by a fraction on an ordinary screen. Soft light is an ordered dither.
- Things have weight: springs, gravity and friction, not easing curves. What settles stays still, and the roof's letters cost nothing at rest.
- One clock (`stage.ts`) runs 30 steps a second, only for pictures on screen, and stops while the tab is hidden.
- The hour is the visitor's. The sky switch in the header overrides it and also picks the page's day or night colours, so there is no separate theme.
- A room shows a real screenshot of the running app (`public/rooms/<slug>.webp`), never a title card. Its painted scene is the "Pixel version" behind the button, and a press changes something in it. A new room is a screenshot, one file in `scenes/` and a line in `scenes/index.ts`.
- Pictures arrive in coarse, dithered cells, sharpen in steps once they are on screen, and stay sharp.

## The page

- Everything sits on a 3px grid: borders, corners, button depth, dividers. No rounded corners, blur or gradients.
- Column widths are multiples of a scene: 336 cells wide at 2, 3 or 4 pixels a cell, so two rooms and a wide one line up.
- Tram yellow is for the one main action and the current choice. Links have their own colour in each light.
- Jersey 10 for titles and figures, never under 24px; Onest for everything else, Cyrillic titles included. The résumé uses Onest only.

## Rules

- Every scene works by keyboard and has a label that says what it shows. Text is always real text beside the picture.
- With reduced motion, or the pause switch, nothing moves; a press still shows its result.
- Sound is off until the visitor turns it on.
- A live build loads only when asked for, and one runs at a time.
- Figures on the page come from the counting jobs. Sales and wishlists are private and never go here.
- `npm run check` must pass before a push.
