# 0013 — The evaluation protocol behind section 9's number

**Date:** 2026-09-18
**Status:** accepted; amended the same day for a second, pre-registered
look at the test set — see "Amendment" at the end

## Context

§9's first criterion is a number: does a model predict held-out attempts with
lower log loss than the rating-only baseline, per rating stratum and as one
total weighted by each stratum's share of the audience. §12 carried four
questions that decide what that number means, all due at v0.5. The author asked
on 2026-09-18 for the most accurate model achievable, which cannot be judged at
all without them, so they are settled here, with the harness, in `evaluate.py`.

A protocol is decided before any model is scored against it, for the same
reason a test is written before it is sat: choices made after seeing results
drift towards the results.

## Decision

**The unit is one attempt per (user, canonical problem) — the first
submission.** A recommendation is a problem. Three wrong answers then an
accepted one are one decision to try it, not four. Aliases are folded first
(ADR 0010).

**The event is that first submission being accepted** (ADR 0012). "Eventually
accepted" happens 94% of the time and barely depends on difficulty, so it can
neither be predicted usefully nor recommended from.

**The split is by date, one cutoff for everybody:**

| part | attempts | from | to |
|---|---|---|---|
| train | 774,258 | the beginning | 2025-06-30 |
| validation | 276,535 | 2025-07-01 | 2025-12-31 |
| test | 527,388 | 2026-01-01 | 2026-09-15 |

**Settings are chosen on validation; the test set is scored once.** The
configuration the validation ladder chooses is written into `evaluate.py` and
committed *before* the test set is first scored, so the record shows the
choice was made without it.

**Predictions go through the fold-in, as the website's will.** A model's
problem, topic and context terms are fitted on everything before the period
being scored. A user's own terms are refitted, month by month, from every
attempt that user made before that month — training period or not, because the
website knows a visitor's whole past — and from nothing after. An attempt on
14 March is predicted from what was known on 1 March. That is slightly staler
than the site, which refits on each visit, so the protocol can only understate
what the site does.

**Excluded, and stated:**
- *Problems outside the pool* — gym and unrated problems. The baseline cannot
  score them and they are never recommended. §12's gym question is answered by
  this: excluded from §9, as the simple answer it proposed, and said so.
- *Attempts before the user's first rated contest* — no rating at the time, so
  neither predictor has its main input. 4.6% of submissions. What to show such
  a user is the cold-start question, which stays open for the product.

**Reported:** log loss per stratum, and one total weighted by each stratum's
*population* in `sample_strata` — 8,091 / 6,708 / 4,155 / 2,281 / 869 — not by
how many attempts it contributed. And calibration: attempts binned by what the
model said, against what happened.

## Alternatives

**A random split.** The usual default, and wrong here in a measurable way.
The baseline's calibration gap was 2.0 points on data it had seen and 3.4 on
the year after, with every band erring the same way; by year of attempt the
error drifts steadily from 2016 to 2026. A random split mixes every year into
both halves and reports the 2.0. A date split reports what a model in use
faces, which is only ever the future.

**A cutoff per user** — each user's own last attempts held back. §12's first
option. It puts one user's test period alongside another's training period, so
a new problem's difficulty can be learned from people attempting it at the
same moment as the attempts being tested. One date for everyone matches the
day a model goes live, when nothing later exists for anybody.

**No validation set: choose settings on the test set.** Every choice made by
looking at a set turns that set into training data a little. With a dozen
regularisation strengths and three half-lives tried, the best of them on the
test set would be optimistic by construction. The cost of a separate
validation half-year is a smaller training set, and it is paid.

**Static user terms**, fitted once in training and reused for every later
month. Cheaper, and it misstates the product: a visitor's terms come from
their whole history up to the visit, not from a snapshot a year old. It would
systematically undervalue exactly the per-user information §3 is about.

**Weighting the total by attempts.** It describes the most active users in the
sample rather than the audience: the 1000–1199 stratum is 37% of active users
in 1000–1999 and submits the least.

## Consequences

- **Leakage has checks, not just rules.** Changing a user's later results must
  move none of their earlier predictions, bit for bit; an attempt's own month
  must not be in its history; the baseline's test predictions must not depend
  on test labels. A leak raises no error, so these are the checks that matter
  most in the project.
- **The baseline in the harness is refitted on the training period**, never
  read from `baseline.json`, which was fitted on everything (ADR 0012).
- **Problem ratings are a small, deliberate leak shared by both sides.**
  Codeforces rates a problem days after its contest, so an in-contest attempt
  is scored using a rating that did not yet exist. Both predictors use it
  identically, so the comparison is fair, and the product only ever
  recommends problems that are already rated. Noted rather than engineered
  away.
- **Half of the test period is new problems.** 51% of 2026's attempts are on
  problems nobody in the dataset attempted before 2026. A model's per-problem
  terms cannot help with those; only what generalises — topics, context, the
  user — can.
- **The same data gives the same number.** Every fit is deterministic and
  converges to the unique optimum of a convex objective; a check refits twice
  and compares bit for bit.
- **When the dataset is extended or re-collected**, the split dates move with
  it, and every number reported under the old dates is reported as such.

## Amendment — 2026-09-18: the test set, looked at a second time

"Scored once" was written for one model. Hours after that model was scored
(0.5989, commit 0100491), a better one was found on validation — the practice
history and the computed rating of ADR 0015, 0.6038 → 0.6010 frozen — and the
only number that could describe *it* on unseen data is a test number.

**Allowed once more, on these terms:**

1. **The configuration is committed first.** `evaluate.FINAL` is set to round
   three and committed before `evaluate.py final` runs, as the first time.
2. **The test number decides nothing.** Round three ships because validation
   chose it. The test number is reported whatever it is — better, the same or
   worse than 0.5989 — and there is no going back to round two on its account.
   A look that could change the choice would make the test set part of the
   choosing, which is the one thing it exists not to be.
3. **Both numbers stay on the record**, each with the configuration and the
   commit it belongs to. §9 shows the latest and says it is the second look.
4. **This is the last look at this test set.** The next model is judged on the
   months after it: the monthly refresh (`collect.py refresh`) brings attempts
   from after 2026-09-15 that no model has seen, and those become the test set
   the next time one is needed, under the same rules.

**Why the risk is small, and what it is.** The danger of a reused test set is
choosing on it: try twenty things, keep whichever the test set liked, and the
number it reports is the luck of the draw. Here nothing was tried on it — every
choice in round three was made on validation — and the two looks are at two
models chosen independently of it. What a second look does cost is the claim
that the test set was never seen when *anything* was decided: round three
was built by someone who knew round two's test result, and knew for example
that 2026 was about two points pessimistic. That knowledge did not choose a
single setting here, but it is stated rather than left for a reader to wonder
about.

**One thing the rerun changes that is not the model.** From this amendment on,
`evaluate.load()` gives every model the rating Codeforces computes with (ADR
0015), and only the baseline the shown one. The baseline's numbers are
therefore unchanged — 0.6533 on validation, 0.6535 on test — and every model
number before this date was measured on shown ratings, which is how the
devlog reports them.

## Amendment — 2026-10-03: the forward test, written down before it is run

The amendment above said the months after 2026-09-15 become the next test
set "the next time one is needed". The refresh of 2026-10-01 brought the
first of them in. This is what will be done with them, written and committed
before a single one is scored.

**What is scored.** Not a kind of model this time: two files.
`topic_model.json` and `baseline.json` as they stand at commit `0d4360c`, the
last commit before the refit. They were committed in `186779b`, fitted on
1,578,181 first attempts of which the newest was made at
2026-09-15T09:13Z, and they answered every visitor from 09-19 until the
refit of 10-02 replaced them. `final` asks how well this kind of model
predicts a year it never saw. This asks whether the predictions the site was
actually making came true.

**The command.** `evaluate.py forward --shipped 0d4360c`. It reads the two
files out of git, so the files scored are the files that shipped.

**The window.** First attempts from 2026-09-16T00:00Z to the end of the
refreshed dataset (each user's fetch on 10-01 or 10-02). A whole day after
the last moment any of the model's data was collected. The unit, the event
and the exclusions are the protocol's own, unchanged.

**How each attempt is predicted.**

- The crowd's part of the model is the file, untouched. Nothing is refitted.
- A user's own numbers are folded in once, from their attempts before the
  window opens. The site folds a visitor in again on every visit, so this is
  staler than the site and understates it.
- The columns describing one attempt (the rating at the time, the count of
  earlier attempts, recent practice) come from what was strictly before
  that attempt, as everywhere in the harness.
- A problem released after the fit has no difficulty in the file and is
  scored with none, as the site scores it.
- The baseline is the file's curve on the shown rating.

**What will be reported**, whatever it is:

1. The headline: log loss weighted by each stratum's population, baseline
   file against model file.
2. The same per stratum, and the calibration table and gap for both.
3. A 95% interval for the gap between them, from 2,000 bootstrap draws of
   users within strata, with a fixed seed. Two weeks is about a twelfth of
   the 2026 test set, so how much of the gap could be luck has to be said.
4. The headline again, split into problems the file had a difficulty for
   and problems released since.

**The terms**, as before:

1. **Written first.** This amendment, the command and its checks are
   committed before the command is run on the real window. The checks prove
   on made-up data that a result inside the window cannot change an earlier
   prediction, that an attempt's own result is not an input to it, and that
   a file fitted on the window's attempts is refused.
2. **It decides nothing.** The refit has already shipped and stays, whatever
   this says about the model before it. No setting is chosen on this window.
3. **Reported whatever it is**, in §9 beside 0.5934 and not in place of it:
   a second measurement, smaller, of a different thing.
4. **One look.** A window is scored once by the file that preceded it. The
   model fitted on 10-02 has learned from this one; its own window opens
   where its data ends.

**How it differs from `final`, so the two numbers are not read as one.** It
scores files, not a configuration refitted inside the harness. Its baseline
was fitted on everything up to 09-15, not on a training period. Its users
are folded in once, not monthly. And its model was fitted on all of 2026 up
to September, where `final`'s had seen none of 2026. Each of those makes it
a different measurement, and the last makes it an easier one for both
predictors: they are predicting two weeks ahead, not up to nine months.

### The result (run 2026-10-03, after commit `7b44277`)

`evaluate.py forward --shipped 0d4360c`: 31,064 first attempts by 2,537
people, 2026-09-16 to 2026-10-02.

| | baseline file | **shipped model** |
|---|---|---|
| weighted total | 0.6199 | **0.5650** (8.8% lower) |
| 1000–1199 | 0.6362 | 0.5788 |
| 1200–1399 | 0.6190 | 0.5626 |
| 1400–1599 | 0.6044 | 0.5528 |
| 1600–1799 | 0.6029 | 0.5527 |
| 1800–1999 | 0.5934 | 0.5472 |
| calibration gap | 6.7 points | 2.8 points |

The gap between them is 0.0548. With other people sampled it would fall
between 0.0501 and 0.0598 (95%), so it is not the luck of the sample.

Split by whether the file knew the problem:

| | attempts | baseline | shipped model | gap |
|---|---|---|---|---|
| problems it had a difficulty for | 16,670 | 0.6574 | 0.5853 | 0.0721 |
| problems released since the fit | 14,394 | 0.5761 | 0.5419 | 0.0342 |

What the model said against what happened:

| said | happened | attempts |
|---|---|---|
| 8.1% | 16.7% | 18 |
| 16.4% | 15.3% | 425 |
| 25.6% | 26.8% | 1,343 |
| 35.3% | 39.8% | 2,223 |
| 45.3% | 49.9% | 3,136 |
| 55.2% | 58.6% | 4,293 |
| 65.2% | 67.1% | 5,407 |
| 75.2% | 78.3% | 7,063 |
| 84.3% | 86.7% | 5,702 |
| 93.2% | 92.0% | 1,454 |

**What it says, and what it does not.**

- The shipped model predicted the two weeks after it better than the
  rating-only curve, in every stratum, by more than luck. The relative gain,
  8.8%, is close to the 9.2% of the 2026 test.
- **It was less well calibrated than on the test year: 2.8 points against
  1.5, and pessimistic in the middle by three to five points.** Attempts it
  called 45% were accepted 50% of the time, and 55% was 59%. `/how` says the
  model is "about two points pessimistic" there; on this window it was
  about four. The site aims at 50%, so this is the part of the range that
  matters most.
- **Nearly half of the window's first attempts, 46%, were on problems
  released after the fit**, 64% of them made inside a contest and 73.0% of
  them accepted (problems the file knew: 90% practice, 61.9% accepted).
  There the model has no
  difficulty for the problem and its lead over the baseline is half as
  large (0.034 against 0.072), with a calibration gap of 4.1 points. This is
  the cost of a month without a refit, measured for the first time, and it
  is larger than the 0.003 the validation runs put on a monthly refit. Those
  runs measured a whole year of attempts; a recommendation is almost always
  an older problem, so the top row of the split is the one that describes
  what the site offers.
- The absolute numbers are lower than the test's (0.5650 against 0.5934)
  and are not comparable with it. Both predictors here saw 2026 up to
  September and predict two weeks ahead. And these two weeks were easier
  than the year: 67.0% of the window's first attempts were accepted,
  against 61.9% for 2026 before it, with the same share of practice (59%).
  A rise like that is also what a model that has not seen it reads as its
  own pessimism.
- It is two weeks and one sample of people. It says nothing about problems
  the site chose for somebody, which are well above their rating more often
  than the problems people choose for themselves (ADR 0023). That is still
  only measurable from the site's own record (ADR 0024).

Nothing was changed on account of it.

## Amendment — 2026-11-08: the second window, written down before it is run

The November refresh brought in the month the October model never saw. The
procedure is the amendment of 2026-10-03 unchanged; only the files and the
window are new, and they are written down here and committed before the
window is scored.

**What is scored.** `topic_model.json` and `baseline.json` as they stand at
commit `a1d5103`, the last commit before the November refit. They were
committed in `53f78cd`, fitted on 1,623,766 first attempts of which the
newest was made at 2026-10-02T02:50Z, and they answered every visitor from
the October refit until the refit of 2026-11-08 replaced them.

**The command.** `evaluate.py forward --shipped a1d5103 --since 2026-10-03`.

**The window.** First attempts from 2026-10-03T00:00Z to the end of the
refreshed dataset (each user's fetch on 2026-11-08). A whole day after the
last fetch for the data the model saw (2026-10-02T02:57Z).

**Everything else is as before:** how each attempt is predicted, the four
things reported, and the terms. It decides nothing -- the November refit
has shipped and stays. It is reported whatever it is, beside the first
window and `final`, not in place of either. One look.

One difference to read the result by: this window is five weeks, where the
first was two and a half, so the files predict further ahead, and more of
the window's problems were released after the fit.

### The result (run 2026-11-08, after commit `ad6068a`)

`evaluate.py forward --shipped a1d5103 --since 2026-10-03`: 49,846 first
attempts by 2,582 people, 2026-10-03 to 2026-11-08.

| | baseline file | **shipped model** |
|---|---|---|
| weighted total | 0.6565 | **0.6063** (7.7% lower) |
| 1000–1199 | 0.6612 | 0.6046 |
| 1200–1399 | 0.6548 | 0.5985 |
| 1400–1599 | 0.6506 | 0.6120 |
| 1600–1799 | 0.6613 | 0.6253 |
| 1800–1999 | 0.6418 | 0.6040 |
| calibration gap | 3.3 points | 3.2 points |

The gap between them is 0.0503. With other people sampled it would fall
between 0.0429 and 0.0590 (95%), so it is not the luck of the sample.

Split by whether the file knew the problem:

| | attempts | baseline file | shipped model |
|---|---|---|---|
| problems the model had a difficulty for | 31,917 | 0.6535 (7.2 pt) | **0.5735** (3.0 pt) |
| problems released since | 17,929 | **0.6620** (8.1 pt) | 0.6730 (10.6 pt) |

What it says:

- **Lower in every stratum again, by about the same margin as the first
  window** (0.050 against 0.055), over a window twice as long.
- **Around 50%, where the site aims, it was close: attempts it called 45%
  were accepted 47% of the time, and 55% was 54%.** The first window's four
  points of pessimism there did not recur. At the top it was optimistic:
  85% was 78%.
- **On problems released after the fit it was worse than the rating alone**
  -- 0.6730 against 0.6620, and ten points off in calibration. In the first
  window its lead there had been half its usual size; over five weeks it is
  gone and reversed. A problem the file does not know gets the average
  difficulty, and the model's confidence about the person is then applied
  to a guess about the problem. Over a third of this window's attempts were
  on such problems.
- A recommendation is almost always an older problem, which the top row of
  the split describes, so the five the site showed were mostly in the part
  where it was 0.080 better than the baseline. A month between refits is
  where the cost shows: the problems a person is likely to be offered new
  are the ones the model knows least.

Nothing was changed on account of it. Whether new problems should fall back
to the rating alone until the next refit is a model change, to be chosen on
validation and scored on a later window, under the terms above.

### Correction, 2026-11-15: the split, counted by contest

The third bullet above says the model was worse than the rating alone on
problems released after the fit. That was read off two numbers with no
interval between them, and it does not survive one.

`evaluate.py forward` now gives each part of the split its gap and two
intervals: with other people sampled, as the whole window always had, and
with other contests sampled (`interval_by_group`). The same files and the
same window, run again -- the totals above came out the same to the last
digit:

| | attempts | gap, baseline − model | other people (95%) | other contests (95%) |
|---|---|---|---|---|
| problems the model had a difficulty for | 31,917 on 1,848 contests | +0.0801 | +0.0704 .. +0.0911 | +0.0746 .. +0.0854 |
| problems released since | 17,929 on 10 contests | −0.0110 | −0.0155 .. −0.0064 | **−0.0423 .. +0.0175** |

Drawn by people, the new-problem gap looks real. But those 17,929 attempts
are on the problems of six contests, plus four single attempts on older
problems the file had no difficulty for -- about 4.5 contests' worth, which
the command now says. The attempts on one contest's problems rise and fall
together, so six contests are six pieces of evidence, and drawn by contest
the interval holds zero: the window cannot tell the model from the rating
on new problems. One contest, 2261 -- 3,821 attempts, where the model said
70% on average, the rating 67%, and 47% were solved -- holds more than all
of the model's excess loss there.

What the breakdown does show, read as a diagnosis and choosing nothing:

- **Both were optimistic about new problems.** 58% of those attempts were
  accepted; the model said 69% and the rating 66%, most of it in contest
  2261. A new contest's problems were harder than their ratings said.
- The model was a little more confident than the rating there: its
  predictions would have had to be pulled about a fifth of the way toward
  even to fit, the rating's not at all. That is the mechanism the third
  bullet described; the window cannot say how much it costs.
- The fourth bullet's last sentence is wrong. The site does not offer a
  problem released after the fit: ADR 0023's support rule asks for 30
  people near the visitor's rating in the data the model was fitted on, and
  a new problem has none. It reaches a page only to fill a small topic's
  list, marked as resting on little evidence, or for a visitor outside the
  ratings the data covers. The part of the split where the model lost
  ground is a part the five almost never come from.

So the fall-back idea has no support in this window, and is not taken up.
A future window with more contests released after the fit can ask again;
the command now prints what it needs to answer.

**Also printed from 2026-11-15, in plainer terms.** For /how, `forward`
prints two measures of the same gap as single attempts, for the whole window
and for each part of the split, counted by attempt rather than weighted by
stratum. They describe; like everything else here, they decide nothing.

- *Pairs* (`pair_accuracy`): of an accepted attempt and one that was not,
  how often a predictor gave the accepted one the higher chance. A coin
  scores 50%.
- *Coin tosses* (`coin_flips`): the attempts the rating put at 40% to 60%,
  split by what the model said about them, with how many were accepted.

On the second window's problems the model knew: pairs 62.9% for the rating,
74.1% for the model; of 16,622 coin tosses, the 11% the model put under 30%
were accepted 27% of the time, and the 21% it put over 70%, 82%. /how shows
these (`web.PLAIN`).

## Amendment — 2026-12-08: the third window, written down before it is run

The December refresh brought in the four weeks the November model never saw.
The procedure is the amendment of 2026-10-03 unchanged, read with the
correction of 2026-11-15; only the files and the window are new, and they are
written down here and committed before the window is scored.

**What is scored.** `topic_model.json` and `baseline.json` as committed in
`a1ce113`, the November refit, and unchanged since. They were fitted on
1,679,573 first attempts, none made later than 2026-11-08T10:38Z, and they
have answered every visitor since that refit was pushed. They keep answering
until the December refit is pushed.

**The command.** `evaluate.py forward --shipped a1ce113 --since 2026-11-09`.

**The window.** First attempts from 2026-11-09T00:00Z to the end of the
refreshed dataset (each user's fetch on 2026-12-07, between 02:05Z and
06:33Z). The first whole day after the last fetch for the data the model saw
(2026-11-08T10:52Z).

**Everything else is as before:** how each attempt is predicted, the four
things reported, and the terms. Since 2026-11-15 each part of the split also
has two intervals, with other people sampled and with other contests sampled;
for problems released after the fit, the second is the one read. It decides
nothing: the December refit passed its own check, the old and new files
compared before shipping, and ships whatever this says. It is reported
whatever it is, beside the first two windows and `final`, not in place of
any of them. One look.

One difference to read the result by: this window is four weeks, between the
first's two and a half and the second's five. The files have no difficulty
for the problems of eight recent contests, numbered 2272 to 2285. One was
held after the fit. The other seven were held in the two weeks before it, but
Codeforces had not yet rated their problems when the November data was
fetched, and the fit learns only from rated problems. All eight fall in the
split's second part, against six contests in the second window. That is
still under the ten contests' worth below which the command warns, so the
second part can ask the fall-back question of 2026-11-15 again but may not
settle it. As before, the answer chooses nothing: a fall-back would be a
model change, chosen on validation and scored on a later window.

### The result (run 2026-12-08, after commit `37da061`)

`evaluate.py forward --shipped a1ce113 --since 2026-11-09`: 22,262 first
attempts by 1,659 people, 2026-11-09 to 2026-12-07.

| | baseline file | **shipped model** |
|---|---|---|
| weighted total | 0.6541 | **0.5906** (9.7% lower) |
| 1000–1199 | 0.6503 | 0.5929 |
| 1200–1399 | 0.6711 | 0.6080 |
| 1400–1599 | 0.6397 | 0.5640 |
| 1600–1799 | 0.6476 | 0.5799 |
| 1800–1999 | 0.6439 | 0.5900 |
| calibration gap | 5.2 points | 2.3 points |

The gap between them is 0.0635. With other people sampled it would fall
between 0.0563 and 0.0704 (95%), so it is not the luck of the sample.

Split by whether the file knew the problem:

| | attempts | baseline file | shipped model | gap | other people (95%) | other contests (95%) |
|---|---|---|---|---|---|---|
| problems the model had a difficulty for | 18,504 on 1,751 contests | 0.6546 (6.2 pt) | **0.5847** (3.2 pt) | +0.0699 | +0.0622 .. +0.0775 | +0.0633 .. +0.0764 |
| problems released since | 3,758 on 15 contests | 0.6551 (2.3 pt) | **0.6276** (4.3 pt) | +0.0275 | +0.0169 .. +0.0391 | +0.0123 .. +0.0849 |

What it says:

- **Lower in every stratum, by the widest margin of the three windows**
  (0.064, against 0.055 and 0.050).
- **The best calibrated of the three (2.3 points), and a little pessimistic
  around 50% again**: attempts it called 45% were accepted 50% of the time,
  and 55% was 58%. At the top it was a few points optimistic: 85% was 82%,
  94% was 91%. The rating alone was pessimistic through the middle by four
  or five points.
- **On problems the files did not know, the model was ahead of the rating
  this time**, and the interval across contests does not hold zero. The
  command still says those 3,758 attempts are about 2.4 contests' worth, and
  an interval drawn from so few contests settles nothing. So the second
  window and this one point opposite ways, and neither can be read as an
  answer: the fall-back question stays open, and nothing here asks for it.
  The model's calibration there was the worse of the two (4.3 points
  against 2.3) even while its log loss was lower.
- **A smaller window than the second**: 22,262 attempts by 1,659 people in
  four weeks, against 49,846 by 2,582 in five. Fewer of the 4,000 practised
  in these weeks; why is not this test's question.

In plainer terms, by attempt: of an accepted attempt and one that was not,
rating alone gave the accepted one the higher chance 62.9% of the time and
the model 72.8% (on the problems the model knew, 62.8% and 73.6%). Of the
9,205 attempts on those problems that rating alone put at 40% to 60%, the
13% the model put near 23% were accepted 25% of the time, and the 18% it put
near 78%, 83%.

Nothing was changed on account of it. /how still shows the first two windows
(`web.FORWARD`, `web.PLAIN`); this one is recorded here and in spec section 9.
