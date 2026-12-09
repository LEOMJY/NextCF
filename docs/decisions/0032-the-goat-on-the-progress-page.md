# 0032 — The goat on the progress page

**Date:** 2026-12-08
**Status:** accepted

## Context

The progress page is where a visitor waits while their history is fetched:
a few seconds at the front of the queue, half a minute or more further
back. It is the one moment of peak attention on the site (spec §7.1), and
until now it showed one thing that moved: a blinking square of ink.

In the redesign that started on 2026-12-06 from "it looks boring", the
fifth step was this page. Spec §4.1 sets the limit: the page must show a
long job without lying about it. A sync is one request for the whole
history, so there is no true moment between "none" and "all", and a bar or
a percentage would be invented.

## Options

1. **Keep the square.** Honest, and nothing to build. It is the thing that
   read as boring.
2. **A pixel figure climbing a zigzag rating line through bands of the
   rank colours, falling back at the top and climbing again.** Built as a
   one-off page on 2026-12-07 and rejected outright: the idea, the
   background and line, the figure and the rhythm were all wrong. The line
   looked like a chart that meant something, and the fall back read as
   failure.
3. **The landing page's field, with a figure walking its ridge.** The
   author's choice after option 2. The visitor has just come from that
   field on the landing page, so the waiting page continues the picture
   instead of starting a new one.

## Decision

Option 3. The square is replaced, when scripting runs, by the field: every
rated problem a dot, lifted into a ridge where rating alone gives the aim.
An original pixel goat walks it there and back: along the flat in front,
up the front slope, back along the crest through older contests, and home
again, stopping three times to graze. Its scarf is the rank colour of the
rating it stands on.

- **The ridge is the landing page's sample rating** (1491, aimed at 50%),
  not the visitor's. This page does not know their rating yet; finding it
  out is what the sync is for.
- **The walk is a loop, never a measure.** Nothing about where the goat is
  says how far the fetch has got.
- **The loop has no seam.** The goat turns round at each end instead of
  fading out and appearing again at the start. Each move speeds up and
  slows down instead of starting and stopping dead, and the legs change
  step with distance walked, not with a clock. The first version faded and
  jumped back; the author found it harsh, and this fixed it.
- **It survives the page's own reloads.** The page reloads itself every 2
  to 10 seconds. Where the goat is comes from a start time kept in the
  browser's session storage, so each reload continues the walk.
- **It is drawn as a goat.** Horns curving back, an ear out sideways and a
  beard. The first drawing had none of these and was read as a dog or a
  deer.

The three layers of §7.1 hold. With no script, the square blinks as
before. If there is no fitted curve or no field file, the server sends no
script and the square stays; if the field fails to arrive, the square
stays. For a visitor whose system asks for less motion, the field and the
goat are drawn standing still on the crest.

## Consequences

- One more script, 18 KB (7 KB compressed), sent only to this page and only when there
  is a field to draw. The field file is already cached from the landing
  page for most visitors.
- §7.1's list of what is out of scope on the tool pages gains a stated
  exception: a loop on the progress page, which only says "still working".
  The results page stays calm.
- The goat is the first pixel animal on the site. The pet system planned
  for v1.5 (§11) is a separate feature; this does not start it, and it
  adds no coins, no collection and no state.
