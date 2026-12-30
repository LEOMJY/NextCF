# 0031 — Design direction: the ridge

**Date:** 2026-10-11
**Status:** accepted, and **built**: every page is drawn in it since
2026-11-08, and the card table (ADR 0029), which it superseded, is gone from
the stylesheet (amendment of 2026-11-08, "one set of values"). The brief set one week from the choice to the landing page live:
**2026-10-18**. **Amended the same evening** (below): the tool pages'
ground, the three steps and the results page's arrangement are open again,
and are being settled one change at a time.

## Context

ADR 0029's card table was the current direction, never the settled one. On
2026-09-30 five mock-ups of the results page in it were drawn and the author
liked none. On 2026-10-04 the author decided the theme is replaced before
the public release, and named a reference: the sites in GSAP's showcase.

`docs/design-brief.md` was written before anything was drawn: 27
characteristics that can be checked, summed up as *showcase craft, tool
clarity*. The author answered its four questions the same day. The ground
is not pure black, "be more creative". GSAP is used, for lines that arrive
and scenes tied to scrolling. The first screen's living object is real 3D.
The cards probably go.

Two directions were then built as working pages (devlog, 2026-10-04): each
a landing first screen with its 3D object and one control that works, and
the first screen of the results page, at 1440 and 375 pixels.

- **A, the ridge.** A yellow ground and ink type. The lower half of the
  first screen is a field: every rated problem as a dot. A ridge rises
  where rating alone puts a 50% chance.
- **B, the stair.** An ultramarine ground and bone type. One white flight
  of 28 steps, a hundred points of rating each, edged in the rank colours.

Both were checked against the brief's §5 and spec §7.1's fourteen rules
before the author saw them, and shown with the list of rules each bends.

On 2026-10-11 the author preferred A, named two faults in it, and chose it.

## Decision

**The ridge**, as `static/style.css` and the templates.

**The landing page:**

1. **The first screen.** The headline "Five problems to solve next", in two
   lines. One sentence. The handle field and a button reading "Find my
   five". The five problems of a real sample history (`web.SAMPLE_PACK`) as
   a list: id, name, rating and chance. Under all of it, the field.
2. **The field** is the living object, and it is the product: every rated
   problem that can be recommended, one dot each (10,781 on 2026-10-04).
   Across is its rating, spread inside the hundred it is rounded to. Back
   is its contest, newest in front. A ridge rises where the rating-only
   curve (`baseline.json`) puts the chance within `model.BAND` of 50%. The
   five stand on their own dots as poles with flags.
3. **The control is the axis.** The field's front edge is the rating axis,
   banded in the rank colours, and the visitor's own rating is a pole and a
   flag on it, drawn like the five's. Moving it re-picks the five in the
   browser, by `model.recommend()`'s rule: nearest the target, newest
   contest first. Rating alone gives everybody at one rating the same five,
   all at one rating; the sample, from the full model, runs from 800 to
   1700. So moving the rating closes five scattered flags up onto one
   pole, and the caption says "Rating alone at N: everybody gets these
   five." That is spec §3's argument, held in the hand.
4. **Motion, on this page only.** The headline's lines rise from behind a
   mask and the chances count to their values, once per visit. The field
   arrives front to back, the ridge rises out of it, the five stand up. As
   the first screen is scrolled away the field stands up with it, and lies
   back down when it is scrolled back. Somebody whose system asks for
   reduced motion gets none of this.
5. **After the first screen:** how the five are made, in three statements,
   and the proof: the two measurements, linked to `/how`.

**The tool pages** are the same world with the two colours' jobs swapped.
On the landing page yellow is the ground and "act here" is ink. On the
results and progress pages the ground is a pale tint of the same yellow,
and yellow is the accent: the top bar, the main button, and a highlighter's
stroke under each chance that still asks for a press. The author chose this
over a yellow ground everywhere, with both built side by side: a page used
daily, often at night, should not be the loud one, and rank colours and the
green of "accepted" are weakest on full yellow (orange 1.5 to 1, cyan 1.9,
green 3.3).

**The tokens:**

```
type     Sofia Sans Extra Condensed 800 (display: headline, numerals,
         buttons, the name). Sentence case; no capitals anywhere.
         Sofia Sans 400 / 600 (reading) · IBM Plex Mono 400 / 600 (data)
space    five steps, kept: 8 / 16 / 32 / 64 / 96
colour   yellow #f5cd1e · ink #15130c · pale #fbf5d6
         secondary text: #4a4108 on yellow, #57501f on pale
         landing   ground yellow, "act here" = ink
         tool      ground pale,   "act here" = yellow
         seven rank colours, Codeforces' own values: always a mark with
         an ink edge, never the colour of text
         green = accepted and warn = wrong: set with the stylesheet, each
         at 4.5 to 1 or more on pale
radius   none
shadow   none
motion   one curve; the landing page only
```

**The headline is sentence case.** The first version set it in heavy
capitals and the author found it hard to read. Capitals are all one height,
so a word loses its outline, and at 180 pixels in a narrow face the letters
closed into a wall. Three treatments were built behind a switch and the
author chose sentence case in the same face, one weight lighter.

**What is served, all of it from this site** (spec §7.1):

```
static/vendor/   gsap.min.js            72 KB   28 KB compressed
                 ScrollTrigger.min.js   44 KB   18 KB
                 SplitText.min.js        7 KB    3 KB
                 three.module.min.js   671 KB  167 KB   layer 3 only
static/fonts/    Sofia Sans Extra Condensed 800, Latin      15.8 KB
                 Sofia Sans 400 and 600, Latin              14.9, 16.1 KB
                 Sofia Sans 400 and 600, Cyrillic            9.5, 10.0 KB
```

`static/vendor/SOURCES.txt` records each library file's address and
fingerprint; the bytes were compared with what cdnjs publishes for them.
The fonts are single weights rather than variable files, which is why they
are small: the two display weights first asked for came to 40 KB as one
variable file, and one weight is 16. The display face is Latin only, as
Unbounded was: it never draws a problem's title. What every visitor
downloads is about 82 KB of fonts and 50 KB of GSAP, 132 KB, inside the
brief's 150.

**"I solved it" is still not a button.** Looking at the results page, the
author asked where to press "solved" and "couldn't solve". ADR 0026 stands:
solved is read from the synced history, never stored. But the question
found a real gap. A history counts as fresh for ten minutes
(`FRESH_FOR_SECONDS`), so somebody who solves a problem in eight and comes
back sees no tick, and the button that would fix it was at the foot of the
page, named for what the system does: "Update from Codeforces". It moves to
directly under the five and is named for what the visitor wants: "Check
what I solved". "Couldn't solve" already exists as "too hard". (*Done
2026-10-14*, on the results page as it is, before its redraw: the form is
drawn by the template and by the React component both, since inside the
component's part of the page the component replaces what the template
wrote; and a press on one topic's five now comes back to that topic.)

## Amendment, the same evening: what is open again

The author looked at the pages again and named three faults: the sentence,
the handle field and the five sat in a narrow column at the far right,
"isolated, put on the edge"; the three steps did not read as steps; and the
results page, with nothing leading, too empty, and on a pale ground that
was itself wrong.

A redraw that answered all three at once was built the same night: the
five as five large columns joined to their dots by lines, numbered steps,
and a results page of five very large lines on full yellow. The author
rejected it outright, "even worse", and said why when asked: too full and
too loud, too many lines and boxes, like a table, and the display face ugly
once it was used everywhere.

**Decided:** go back to the version before that redraw and change one
thing at a time, each change shown and judged before the next.

**The first change was refused too.** The sentence, the handle field and
the five were moved from the far-right column to directly under the
headline, same blocks and same sizes. The author's answer: no, change
everything back. So the prototype is again exactly the version of the
screenshots, right-hand column and all, and nothing is changed in it until
the author says what to change.

**2026-10-12: the right-hand block is where the author put it.** After
several rounds of "a bit left", "down", "too far down", the prototype was
given an editor for dragging and scaling its blocks, and the author placed
the sentence, the handle field and the five by hand: a little higher and
closer together, no change of size. The layout rules now produce that
placement at any window size (devlog, 2026-10-12, later).

**Open again, so not to be built from the Decision above:**

- the ground of the tool pages. The pale one is withdrawn; the full yellow
  one was part of the rejected redraw, and on 2026-10-12 the author said
  plainly that the results page is not to be yellow. What replaces it is
  not chosen: white, light grey and dark are side by side on the
  prototype. The tokens' "tool" line is unsettled;
- how the three steps are shown as steps;
- what the results page leads with;
- where the display face is used besides the headline. Heavy and narrow,
  it reads as ugly when everything is set in it.

The first version of this amendment recorded the redraw as decided before
the author had seen it. That was the mistake to note: a redraw is an
attempt, and belongs in the devlog until it has a verdict.

## Amendment, 2026-10-12: the landing page as built

The landing page is written as real code: `templates/index.html`,
`static/ridge.js`, a section of `static/style.css`, and
`static/field.json`. Live since the evening of 2026-10-12. Building it
settled six things the Decision above left open or had wrong.

1. **The ridge is a second set of values, not a second stylesheet.** The
   tokens keep their names. The ridge's values for them are one `.ridge`
   block, and a page asks for it with `class="ridge"` on `<html>`. Only the
   landing page does. The tool pages keep the card table's values until
   their ground is decided, and then the block moves into `:root`. The
   alternative, a stylesheet of its own for the landing page, would have
   been two files to keep in step and a second set of names for the same
   things.
2. **The dots are a file made on the author's machine.**
   `collect.py field` writes `static/field.json` from the problemset in the
   dataset, and `collect.py refresh` does it every month by itself. The
   server cannot make it: its own database is empty after every restart
   (ADR 0017), which is exactly when a first visitor is looking at this
   page. The file holds what `db.recommendation_pool()` chooses from before
   a person is subtracted, so the field is the recommender's pool and its
   count is the number the page states.
3. **Layer 2 is drawn, not a picture.** Spec §7.1 says "a still image".
   Somebody who asks for less motion, has no WebGL or is saving data gets
   the same field drawn once on a 2D canvas, by the same camera arithmetic,
   with no library fetched. An image file would show last month's
   problemset and would not line up with the axis at every width. The two
   layers put the five's flags within half a pixel of each other.
4. **The frame rate is measured.** Over the first second of drawing: under
   28 frames a second (30, with room for a screen held to exactly 30), the
   field draws at one device pixel per pixel and fewer than half the dots,
   and is measured again; still under, it becomes the still.
5. **Nothing here touches the form.** The card table delayed the form a
   second and a half to play its pack. The ridge's script never reaches for
   it. The only thing held back before the page is drawn is the headline,
   for the moment before its lines rise, and for three seconds at most.
6. **The list lies in front of the field.** Found by looking at window
   sizes nobody had looked at: at 1366 by 768 the last of the five sat on
   the field's far edge, and a rating moved to the top of the slider stood
   five flags on a pole under the list and drew them across the problem
   names. The prototype had both. Now the ground takes only the room under
   the list, poles that stand under it end below it, and the list has the
   ground's colour behind it for the windows too short for either. In the
   author's window none of the three changes anything that can be seen.
   **Still wrong:** in a short window (1366 by 768, for one), a rating at
   the top of the slider puts most of the five flags behind the list. The other answer is a
   first screen taller than the window on short screens, which puts the
   axis below the fold; that is the author's to choose.

What every visitor to the landing page downloads, compressed: 50 KB of
GSAP, 14 of `ridge.js`, 10 of `field.json`, and 66 of fonts (the two Sofia
faces the first screen uses, and IBM Plex Mono's two weights). 140 KB
against the brief's 150. A device that draws layer 3 adds 167.

## Amendment, 2026-11-07: the ridge stays

On 2026-10-17, just after choosing white for the tool pages, the author
paused to see designs completely different from the ridge, for the whole
site. Two rounds followed, each built as working pages on real data
outside the repository (devlog, 10-17 and 11-02 to 11-04):

- **Curve, Console and Balloons** (10-17), all three turned down as boring:
  the main idea, too little motion, a conventional layout.
- **Keycaps** (10-23 to 11-04): every problem a 3D key in a pile that can be
  thrown, a scroll that sorts the pile into columns by your chance, the five
  crossing to the aim. Revised three times on the author's notes (the
  scroll story, keys shaking at rest, where the handle form stood).

**Decided:** the author keeps the ridge. The landing page as built and live
stands, and the exploration is closed. Nothing from the four directions
comes into the repository.

**Next, and what it is built from:** the tool pages in the ridge. Their
ground is **white**, as chosen on 10-17 before the pause, unless the author
changes it when he sees it built; the other open points listed in the
first amendment (the steps as steps, what the results page leads with,
where the display face goes) are still open.

## Amendment, 2026-11-07, later: the results page as built

The author chose, from a working prototype, to lead the results page with a
still of the landing page's field, and said to build it. Built and checked,
not yet pushed:

1. **The quiet surface is a class, `ridge quiet`, on `<html>`.** `quiet`
   is spec 7.1's own name for the tool pages, and the first name tried,
   `tool`, was already the class of the page's content box: the box's
   padding landed on `<html>` too and pushed the page down 64 pixels. The
   `.ridge.quiet` block holds the white values: white ground, the ridge's
   ink, a darker green for solved (5.6 to 1 on white), and yellow as the
   accent -- under a chance that still asks, and on "Check what I solved"
   and "Next five". The head is the one full band of yellow (`--brand`).
2. **Over the five, the field** (`static/strip.js`): every rated problem a
   dot, as on the landing page, from the same `field.json`, the same
   scatter and the same ridge sum, drawn once on a 2D canvas, with the
   visitor's five as flags on their own dots and a line at their own
   rating. A solved problem's flag turns green; that colour change is the
   only motion. The server hands the script the curve, the band and the
   ranks (`web.strip_data`); the five come from the island, which sends an
   event each time it changes them. Without script, or without the field
   file, the figure stays hidden and the table says everything.
3. **Each of the five shows its rank's square and its id** before its name,
   in the template and in the component, so the table and the flags name a
   problem the same way.
4. **Topics, past plans and submissions** keep their markup and take the
   ridge's quiet style: a rule over each heading, the data face for column
   heads, a verdict as a coloured mark beside a word in ink.

Still the card table: the progress page, the error page, /how and /privacy.
Next, in that order, then the card table's tokens and its two fonts go.

## Amendment, 2026-11-08: every page is the ridge

The progress page, the error page, `/how` and `/privacy` followed the
results page. `ridge quiet` is now `base.html`'s default class, so a page
is the quiet surface unless it says otherwise; the landing page says
`ridge`, the yellow poster. The fonts every page asks for early are the
ridge's two. Their rules already drew them from the tokens, so the change
was mostly the values; what the values could not say:

- the progress page's cursor is a square of ink, and its explanation a
  sentence in the reading face;
- the error's reason is set in ink, with the warning colour as a rule down
  its left -- colour as a mark, as on the results page;
- the handle field on the error page is the landing page's, whose sizes
  are counted in the poster's unit; on the quiet surface the unit is fixed
  at 14 pixels, and its button now says "Find my five", where it kept the
  card table's "Open pack";
- a page of prose takes a hairline over each heading, not the results
  page's full rule.

No page now draws in the card table's faces or colours. Its tokens and its
two fonts are still in the stylesheet and `static/fonts/`, unused; removing
them, and folding the `.ridge` blocks into the stylesheet's base values, is
the next step.

## Amendment, 2026-11-08, later: one set of values

The card table is gone from the stylesheet: its tokens (the navy, the
cream, the gold, three radii, the shadow, the rank colours darkened for
text), its two fonts with their licences (109 KB), and every rule of its
that the ridge had been overriding. The two sets of values became one:

- `:root` holds the quiet surface's values, so a page is drawn on white
  unless it says otherwise;
- the landing page puts `class="poster"` on its `<html>`, and a `.poster`
  block gives the same tokens the poster's values. The `ridge` and
  `ridge quiet` classes are gone;
- the few rules the poster needs beyond its values -- a page that runs edge
  to edge, the handle field at the poster's scale, its button's hover --
  are written under `.poster`.

It was meant to change nothing on screen, and was checked that way: the
computed style of every element on nine pages and states, at three widths
and on a touch screen, with every hover and focus state forced on, recorded
before and after and compared. What did change:

- **Hovered links and the keyboard focus ring are ink, not yellow.** On
  white, yellow text is 1.5 to 1, and a yellow ring under the 3 to 1 WCAG
  asks of a focus indicator. The check for readable text had tested the
  card table's values and the poster's, never the white pages'; with one
  set of values it tested them for the first time. On the poster the two
  are unchanged: its accent was ink already.
- **The column headings on /how line up with their figures.** A heading
  rule written for the results page had been overriding /how's own column
  spacing, so each right-aligned heading stood 48 pixels to the right of
  the numbers under it. On a phone the same table gets back the 32 pixels
  between columns it was given on 2026-10-03.
- **The progress page's number has figures of one width again**, as its
  rule always asked: the quiet surface's font shorthand had been resetting
  it.
- **Under reduced motion the results page's buttons change colour at
  once.** The rule that said so was less specific than the rules it was
  meant to override, and did nothing.
- The landing page's head is filled with the yellow the page already is.

## Amendment, 2026-12-30: what 20 strangers could not see

The five-second test owed below was run, and no question passed
(`docs/five-second-test.md`; devlog, 2026-12-30). The ridge stays. What
changes is order and words, each for one answer that was missed:

- **On the results page the five come first at every width**, and the field
  comes after them, as it already did on a phone. With the handle in the
  largest type and the field under it, 12 of 20 took the page for their own
  statistics; one saw problems to do next. The handle steps down to the head
  size, and the panel's heading, "Next", becomes the landing page's own
  "Five problems to solve next".
- **The chance is explained before the numbers**, in one sentence, and its
  column is "Your chance". Two of 20 knew what it was. The rating-only
  model's column stays "Chance", because that number is not about the person.
- **The handle field's example is "your handle", not "tourist"**: the
  author's change. Eight of 20 remembered the best-known name on Codeforces.
- **The landing page's sentence begins with what to do** ("Type your
  Codeforces handle") and says the five are picked for the reader. Its second
  half is "hard but doable" for "hard enough to teach you something", so that
  it keeps to three lines.
- **Each row has a "solved" button** (ADR 0026, amendment of this date).

The cost: a results page that opens on a table rather than on a picture, and
on a small screen a row and its flag are no longer in view together.

Left alone: the field on the landing page, which seven of 20 remembered and
which may be part of why the site was taken for a rating tool; and the words
"too hard", which 14 of 20 found, eight of them slowly. Both are looked at
again when the changed pages have been put to new people.

## Alternatives

**B, the stair.** A rank colour always sat on bone there, so none was ever
hard to tell, and the step a rating stands on is a strong picture. On a
phone the flight was small and the numbers on its risers unreadable. The
author preferred A.

**Capitals for the headline**, as first drawn, or the same capitals made
lighter and opened up, or sentence case in the family's wider cut. All
three were built. The author chose sentence case in the condensed face.

**Yellow as the ground of every page.** One ground for the whole site is
the most recognisable. Built, compared, and not chosen, for the reasons
above.

**Four other directions for the whole site**, built 10-17 to 11-04 (see the
amendment of 2026-11-07): Curve, Console, Balloons and Keycaps. Turned
down; the ridge was kept.

**A button the visitor presses to say "solved".** It answers at once, and
it can disagree with the history, which is the truth and is one request
away. It would also need a stored state ADR 0026 deliberately does not
have, and it would teach the model nothing: the model learns from
submissions.

**JetBrains Mono** for data, as the prototype used. ADR 0029 turned it
down for a reason that still holds: IBM Plex Mono is already served, in
four alphabets, and at 13 pixels nobody would see the difference.

**Drawing the field without a 3D library.** The field is points and lines,
and could be written directly against the browser's WebGL with no library
at all, saving 167 KB for every device that gets layer 3. Not taken now:
the prototype works on three.js and the week is short. The brief already
accepts the cost, since the library is fetched only by a device that will
run it and only after the page is on screen. Worth reopening if layer 3
measures slow to arrive on a phone.

## Consequences

- **It is a change of layout, not only of tokens**, which spec §7.1 names as
  the expensive kind: every template, the stylesheet, and each check that
  looks for the card table's elements. Unbounded and Onest leave
  `static/fonts/` with the card table.
- **Spec §7.1's checklist keeps its rules and loses its examples.** Rule 4's
  "gold is act here" becomes the accent above. Rule 8's card games and rule
  9's pack opening described the card table; the ridge's memorable moment
  is the five closing up when the rating is moved.
- **Rules bent, knowingly.** The brief's rule 6 asks for type eight times
  the body size: 11 times at 1440 pixels, 4.5 at 375, where five words in
  two lines cannot be larger. The chance numerals are a third size, where
  the rule wants two. A row of the five has four text styles, where spec
  rule 3 allows three. On a 375 by 812 phone the fifth row of the list ends
  8 pixels below the first screen; the flags in the field carry every id
  and chance above it.
- **Not done yet, and owed before release:** the five-second test on two
  or three Codeforces users, which the brief put before the choice and the
  author made the choice first; layer 2, the still image a device gets when
  it cannot run the field; the check of frame rate that steps down; the
  progress page and the error states in the new theme.
- **After the theme is live:** the results page asks Codeforces by itself
  when the visitor comes back to its tab, so most people never press the
  button. That changes when a sync starts, so it amends ADR 0018 and gets
  its own checks; it is not part of this week.
