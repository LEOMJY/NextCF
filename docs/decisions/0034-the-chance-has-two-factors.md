# 0034 — The chance shown counts the people who never submitted

**Date:** 2026-12-31
**Status:** accepted. Changes the target of ADR 0012 and the range of ADR 0021

## Context

The site gave its author a 1700 at 48%. He could not solve it, nor fully follow
its solution. The number was not a bug. It was the chance that a first
submission is accepted, learned from first submissions, and somebody who cannot
solve a problem usually never submits. They were missing from the data.

It can be seen in rounds, because `rating_changes` says who entered. Over 86
rounds of 2026, for problems 200 points above the person, 45% of those who
submitted were right first time, and 22% of those who entered. ADR 0023 found
the symptom (a third of the picks 500 or more points above the person) and
concluded that data made of choices cannot show the cause. That holds for the
submissions. It does not hold for the list of who entered.

## Options

1. **Lower the target and keep the number.** The number would still be wrong by
   an amount that grows with difficulty: 6 points for a problem 200 below the
   person, 36 for one 400 above.
2. **A rule about rating: nothing far above the person.** Hides the worst picks
   and leaves the number on the others wrong.
3. **One new model, fitted on who entered.** Predicts as well as option 4 in
   the trial. Learns from rounds only, and gives up practice, which is most of
   the data.
4. **Two factors.** The chance of getting as far as submitting, fitted on who
   entered, times the existing model.

## Decision

Option 4.

    chance shown = P(submits something) x P(first submission accepted | submits)

- **The first factor** is `reach.py`, committed as `reach_model.json`: the same
  kind of model as the second, one row per person who entered a round and
  problem in it, 1.17 million rows since 2015.
- **All years of rounds, not only recent ones.** A problem has a term of its own
  only if its round is in the data: 7,734 of the 11,244 problems on offer from
  2015, 1,269 from 2025. On people the fit never saw, old rounds cost 0.005 on
  problems of 2026 and gain 0.022 on problems of 2023 (log loss, within 400
  points of the person).
- **Nothing personal in the first factor** beyond rating and how much somebody
  has tried. A term of their own was worth 0.003 on new rounds and nothing on
  the other test, and would need a second fit on every page.
- **The target is 40%**, for everybody. On the new scale that is a problem about
  level with the person; 50% is one about 170 points below. "Too hard" and "too
  easy" move it as before, now between 20% and 65%.
- **Both numbers are stored** with each recommendation. A first submission can
  only be checked against the chance given a submission (`if_sent`).
- **The rating-only curve the pages draw** is refitted for the same event
  (`rating_only` in the same file), within 200 points of the person, where the
  five are chosen. `baseline.json` stays as section 9's yardstick.

## What happens to people already using it

Once, when the new version starts: a target somebody had moved shifts down by
0.10, so it keeps its distance from the default; running plans end, because
their numbers meant something else; everything solved, hidden or skipped stays.

## Measured

`reach.py compare`: spec section 9. Of 67,534 pairs from rounds neither factor
had seen, those called about 40% were solved first try 39% of the time. What
the site called 40% before was solved 6% of the time.

## What it cannot say

- **A round has a clock; practice has none.** For practice the first factor is
  probably too low, by an unknown amount. A visitor who reads a problem and
  gives up looks the same as one who never opened it, so the site's own records
  will not settle this either.
- **On new rounds it beats rating alone by little near the person** (0.5895
  against 0.5908). On problems it has a record of, by more (0.5907 against
  0.6169), and most of the problems on offer have one.
- **On new rounds it is still too hopeful**, by 1 to 5 points within 400 of the
  person's own rating.
- **It learned from people rated 1000 to 1999 now**, like everything else here.

## Consequences

- The monthly refresh has one more step: `python reach.py fit`, about three
  minutes. A check in the dataset tier fails if it is forgotten.
- `/how` and spec section 9 hold one table of this, checked against each other.
- ADR 0023's two rules stay. They answer a different question, whether there is
  evidence at all.
