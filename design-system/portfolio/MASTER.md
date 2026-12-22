# Portfolio design system: "Srijith's line"

The site is a transit map. Scrolling moves a three-car train along a red career line; each
section of the page is a station. Skill lines join the route at the job where they were first
used and run alongside it to the Yard (toolkit), so the bundle visibly grows with the career.

## Source of truth
- `src/journey.ts`: stops, skill lines, route geometry (`VERTS`, `STOP_VERT`), and the shared
  store (`useJourney`) for the active stop and the highlighted line.
- `src/resumeData.ts`: all copy. Job stops point at it by `job` index.

Rules:
- One stop = one `<section id="stop-{id}">` = one station. Order in `STOPS` is scroll order.
- Stops sit on straight track (never on a bend vertex), so station capsules and train dwell line up.
- A stop's `calls` lists only lines actually used at that job (truthful), even if other lines pass through.

## Tokens (src/index.css)
- Paper `#eef1f4` with a map grid; ink `#121722`; secondary ink `#4a5462`.
- Career red `#e5392b`; sun `#ffc93c` for "you are here" states.
- Lines: Backend `#0098c9`, Web `#f2b705`, Data `#11995a`, Cloud `#3157d5`, Mobile `#8a47e6`, Security `#e0337f`.
- Type: Bricolage Grotesque (display, 700–800), Overpass (body), Overpass Mono (codes, labels).

## Components
- Map (`components/Map`): fixed SVG; camera follows the train, zooms out slightly while moving.
  Desktop: full screen behind a right-hand column. Below 960px: a top band (`--band`, 44svh).
  Map extras: grey ghost network (`GHOSTS`) with slow grey trains, pencil landmarks per stop (Rockfort,
  Brihadeeswara, freight yard, skyline, kirana market, server farm), tenure pills on the track leaving each
  stop (`tenure()`), a pulsing ring on the active station, a dashed "Your team?" extension, and paper grain.
  Legend (≥1200px, top-left) greys out lines not yet joined and counts "N of 6 lines open".
- Board (`components/Stops/Board.tsx`): station sign (dark head, red top rule, code, line chips) + white body.
- Ticket: hero. Masked notches, red stub with barcode, slight tilt that straightens on hover.
- Header: logo pill, line-strip nav (dots per stop, red when passed), résumé button.

## Motion
- Train: damped progress, smoothstep between stops (accelerate out, brake in).
- Cards: rise + un-tilt on first view (critically damped spring, no bounce).
- Reduced motion: train and camera jump, no zoom, no tilt animation, no blinking.
- Easter egg: clicking the train shows a "toot toot!" bubble.
