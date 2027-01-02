# NextCF — Specification

**Status:** draft
**Written:** 2026-08-11
**Author:** Leo Ma

---

## 1. What it is

A website that tells a competitive programmer which problem to solve next.

You enter your Codeforces handle. It reads your public submission history,
works out which topics you are strong and weak at, and recommends problems
that should be just hard enough — about a 40% chance that you solve them on
the first try. It also shows you the topic breakdown it computed,
because that is useful on its own.
*(First written as "roughly a 70% chance you solve them"; the target became a
50% first-try accept on 2026-09-18 — see "what counts as solved?" in §12 — and
40% on 2026-12-31, when the chance began to count people who never get as far
as submitting, ADR 0034.)*

## 2. Who it is for

Anyone who practises on Codeforces and does not know what to solve next.
Realistically that skews toward the 1000–1900 rating range, where people are
actively training rather than competing at the top.

Chosen over the narrower "USACO students" audience for one reason: the tool
requires a Codeforces handle, and many USACO students do not have one. An
audience that cannot supply the data the product needs is the wrong audience.

Positioning is a separate question from the audience. The product is built for
Codeforces users generally; contest preparation, including USACO, is one use
case worth mentioning when launching, not a constraint on the design.

## 3. Why it should exist

Codeforces lets you filter the problemset by rating, but that rating is the
average difficulty across everybody — not the difficulty for you. USACO Guide
gives every student the same fixed curriculum. Neither one knows that you are
fine at greedy and weak at trees, and neither remembers that you learned
segment trees in June and have since forgotten them.

Nothing found so far models an individual user's per-topic skill and picks
problems against it. Static problem "ladders" exist, but they are the same
list for everybody and most are unmaintained.

*Measured 2026-09-18, and it changes what can be claimed here:* a user's
skill in each topic, estimated from their own history, is worth +0.0002 of log
loss — real, and far below everything else the model knows (ADR 0014). What
does carry the information is each **problem's** own first-try record,
measured from the crowd (+0.024), the user's level and ability beyond their
rating, and each **topic's** difficulty for everybody. The likeliest reason the
per-user topic signal is faint is §8's fourth assumption: people choose their
own problems, so a weakness hides inside the choosing. A recommender that
chooses for them is the one setting where it could surface, and it is measured
again once recommendations are acted on. Until then, the page does not tell
anyone they are weak at a topic, and the differentiator below stands on the
number in §9, which is met.

**The differentiator is measurement, and it is the only one.** Recommenders in
this space are not hard to build, and several have been. What none of them
publish is evidence that their recommendations beat sorting the problemset by
rating. §9 is therefore not an optional extra at the end — it is the reason
this project exists. Skip it and this is a website.

Still to verify: search for existing Codeforces recommenders and training
tools, and if abandoned ones turn up, work out why they were abandoned.

## 4. How it works

Two places, two database files, and the files never meet. Bulk collection and
model fitting happen on the author's own machine, into `dataset.db`. The web app
runs on the server, on `nextcf.db`. Both files use the same schema.

```
  api_client.py   Codeforces API — rate limiting, retries, backoff
  db.py           schema and queries
  sync.py         fetch one user's history as a background job, all or
                  nothing; and the one worker that runs those jobs, one at
                  a time in the order they arrived (ADR 0018)
  collect.py      bulk collection of ~4000 users, run manually
  model.py        solve-probability prediction: the rating-only baseline
                  (ADR 0012) and the topic model (ADR 0014), and the
                  fold-in that fits a visitor into it
  baseline.json   the baseline's two fitted numbers, committed
  topic_model.json  the topic model's crowd part, 244 KB, committed; refit
                  monthly by `model.py fit-topic` from a re-collected dataset
  reach.py        the first factor of the chance: how likely somebody is to
                  get as far as submitting (ADR 0034)
  reach_model.json  what it fitted, 175 KB, committed; refit monthly by
                  `reach.py fit`
  support.json    how many people at each rating attempted each problem,
                  470 KB, written by the same command: what may be offered
                  at all (ADR 0023)
  evaluate.py     the harness — date split, fold-in scoring, §9's number
                  (ADR 0013)
  web.py          routes and pages
  scheduler.py    upkeep: the problemset every six hours, and one recent
                  visitor's history at a time when nothing is queued
                  (ADR 0020)
  logs.py         how the running site writes its log: one format, to
                  standard error, and never a handle (ADR 0022)
  tests/          the checks, and a runner for them (ADR 0019)
  frontend/       the topic chart, a React component, and the Vite build
                  that turns it into static/app/app.js -- built on the
                  author's machine, committed (ADR 0011, ADR 0025)
```

```
  ON THE AUTHOR'S MACHINE — run by hand
  ─────────────────────────────────────────────────────
    collect.py  →  api_client.py  →  [ dataset.db ]
    draw 4000 users: five rating strata of 800, 1000–1999 (ADR 0009)
    fetch every problem, then each user's history and rating changes
    resumable: dies at minute 40, restarts at minute 40
    progress is printed to the terminal; no jobs rows

    monthly: collect.py refresh fetches the same 4000 again, oldest
    first (about 4.5 hours), then model.py fit-topic and reach.py fit
    refit, and the new topic_model.json, support.json and reach_model.json
    are committed

    model.py, evaluate.py  ←  [ dataset.db ]
  ─────────────────────────────────────────────────────

  ON THE SERVER
  ─────────────────────────────────────────────────────
                    [ nextcf.db ]
         a cache of public data; may vanish at any time (§7)
         at startup: fetch the problemset, rebuild the alias
         map — one request, and the recommender has no
         candidate pool without it (ADR 0010)
                          |
  WEB APP
  ─────────────────────────────────────────────────────
      /  landing page
         |    the pitch, and the handle input in the hero itself
         |    scroll past it for how it works; /how and /privacy in nav
         |
         |  enter handle
         v
      web.py  ─ queues a job ─>  jobs table  ─>  sync.py's one worker
         |                                        one at a time,
         |  <── polls "where am I?" ───────────── oldest first
         v
    progress page: position in the queue, an estimate, a countdown
         |
         v
    results page  ←── model.py predicts, picks 5 near target
                      a visitor whose history is already stored gets this
                      page at once, and a line saying a fresh sync is
                      running, where it is in the queue and how long that
                      is -- kept current from /progress/<job>/status,
                      which answers with the line itself; and a button to
                      fetch again at any time, for the page that is out of
                      date in fact rather than by the clock (ADR 0018)
  ─────────────────────────────────────────────────────
                          |
  UPKEEP — a thread inside the web app, every 30 seconds
  ─────────────────────────────────────────────────────
    scheduler.py asks what is due, never keeps a schedule:
      the problemset, if it is over six hours old or empty
      one handle seen in the last 30 days whose history is
      over 20 hours old -- and only while nothing is queued,
      because a visitor waiting comes first (ADR 0020)
  ─────────────────────────────────────────────────────
```

Two things drive the shape of this. First, a sync waits for its turn behind
everybody else's requests — a few seconds alone, much longer in a queue — and a
bulk run takes over an hour; neither fits inside a web request, so both must be
background jobs whose state the page can poll. Second, any job that long **will** be
interrupted, so job state lives in the database. What that buys differs by
job: a bulk run resumes at the user it died on, while one user's sync is
written in a single transaction and simply runs again, because redoing it
costs tens of seconds — see `docs/decisions/0004-sync-interruption.md`.

Training data comes from ~4000 strangers' public histories, not from the
visitor's own submissions. The visitor's history is used only to locate them
inside a model that was learned from the crowd.

The training data gets its own file for two reasons. The server loses its disk
whenever the free instance restarts, which would take an hour of collection
with it. And the web app re-syncs any handle it is asked about, so a training
set sharing its file would change under the evaluation whenever somebody looked
up a user in it — and §9's number has to come out the same every time it is
computed. A separate file is a frozen snapshot, which is also the dataset §9
proposes to publish. See `docs/decisions/0007-dataset-file-and-job-cleanup.md`.

Only the web app may clean up abandoned jobs, because only it starts them. The
scheduler is a thread inside the web app rather than a program of its own, for
the same reason and because the host will not let a separate service read the
web app's disk. Same ADR.

The site never runs or judges anybody's code. Users solve problems on
Codeforces; this reads the outcome from the public API.

## 4.1 Pages

Five URLs. Two are the tool, three are everything else, and the split matters
because the landing page has a different job from the tool — see §7.1.

| URL | Job | Milestone |
|---|---|---|
| `/` | The pitch, **with the handle input in the hero itself**. A POST that cannot be a handle (a space, another alphabet, a link that is not a profile) is refused at the field, with the text kept; whether a handle exists is the results page's question | v0.1 |
| `/progress/<job>` | Show a long job making progress without lying about it | v0.2 |
| `/progress/<job>/status` | The same job as one line, for a results page to keep current — ADR 0018 | v0.7 |
| `POST /results/<handle>/sync` | Fetch this handle again because the visitor asked, then back to their page — ADR 0018 | v0.7 |
| `POST /results/<handle>/feedback` | "Too hard", "too easy" or "skip" on one problem: hide it and mark it in its plan; the plan's presses move the target when it ends — ADR 0021, 0027, 0028. Sent by the page's script, it answers with the list's five as data instead of a redirect, and the page redraws them without a reload — ADR 0030 | v0.7 |
| `POST /results/<handle>/restore` | Put back every problem this visitor has hidden — ADR 0021; as data for the page's script, like feedback — ADR 0030 | v0.7 |
| `/results/<handle>` | Five problems, the probability on each, the topic breakdown | v0.1 crude, v0.4 real |
| `/results/<handle>?topic=<tag>` | The same page, five problems in one topic, at that topic's own target — ADR 0025 | v0.8 |
| `/results/<handle>/recommendations?topic=<tag>` | The five as data, for the topic chart to switch topics without reloading — ADR 0025 | v0.8 |
| `POST /results/<handle>/plan` | End this list's plan: "next five" when it is done, "swap the five" when it is not. The page makes the next plan when it is next shown — ADR 0026 | v0.8 |
| `POST /results/<handle>/undo` | Take back one answer about one problem — ADR 0028; as data for the page's script, like feedback — ADR 0030 | v0.8 |
| `/robots.txt` | Asks crawlers to leave `/results/` and `/progress/` alone: opening those pages makes plans and records showings | v0.8 |
| `/how` | How the model works, and the §9 number | v0.6 |
| `/privacy` | What data is read, what is stored, how to have it removed | v0.7 |

### Why the input is in the hero, not behind a "start" link

§9 requires 20 people to come back a second time. A returning visitor does not
need the pitch again — they need to type a handle and leave. Putting the input
in the hero serves both audiences from one page: the returner types immediately
and never scrolls, the newcomer scrolls past it for the argument.

The alternative considered was a pure visual statement with a skip link, which
costs the returning visitor a click on every visit for no gain.

The cost is that the hero has to carry a strong visual statement *and* a form
field at the same time, which is harder to compose. Accepted.

Nothing on the landing page is compulsory reading. Scrolling is optional; the
tool is always one action away.

*Moved 2026-09-28:* the field sits directly under the headline, before the
paragraphs. Below them it was under the first screen on a phone (its top at
941 pixels of 812) and at the bottom edge of a laptop's, which broke the
promise above for exactly the visitor it was made to.

### Why `/how` is not an appendix

§3 states the differentiator is measurement and that it is the only one. The
number from §9 needs a permanent home on the site, not just a Codeforces blog
post that scrolls away. A visitor who wants to know whether to trust the
recommendations should be able to find out in one click.

### Deliberately not a page

**A changelog.** A tool with 50 users has nobody reading release notes. It looks
professional and is mostly a way to feel productive without shipping anything.
One line in the footer if wanted; a page is v2.0.

## 5. What it does NOT do

None of the following are in v1.0, regardless of how good they sound in
October. Anything added here must be argued for as a change to this document,
not slipped in while coding.

- No accounts, passwords, or login. A handle is the only identity.
  *Reconsidered 2026-09-27 and kept for v1.0.* The author asked for a login
  after comparing the incumbent's Training Lab. Its two jobs were separated.
  Remembering who you are needs no account: the browser keeps the last
  handle, and the landing page offers to continue as it. Proving that a
  handle is yours does need one, and that is v1.5 (§11), where the pet
  system needs it too. *Narrowed 2026-09-28:* the handle kept is the last
  one typed into the box, not the last one looked up, which could be
  anybody's (ADR 0026, amended).
- No mobile app.
- No running, judging, or sandboxing of code.
- No social features — no friends, leaderboards, or comparison to others.
- No hints, editorials, or explanations of problems.
- No AI chat, of any kind, anywhere.
- No changelog page — see §4.1.
- No knowledge tracing, bandits, spaced repetition, or USACO problem ratings.
  All v2.0 — see §11.
  *Argued 2026-09-18:* the model now reads a user's recent practice — attempts
  and successes in the last hour, day, week and month, per topic (ADR 0015) —
  which is where the knowledge tracing literature's best simple models get
  their accuracy. That is an **input to the prediction**, measured on
  validation like every other, and it changes nothing a visitor sees except
  better numbers. Knowledge tracing **as a feature** — showing a skill's
  trajectory, warning that one is fading, scheduling reviews — stays v2.0,
  with everything it would need to be designed.

## 6. Data

Seventeen tables and one view. Everything else is computed on demand, not
stored, so there is only one copy of the truth. Both database files use the
same schema (ADR 0007); the last four tables are filled only in `dataset.db`,
by `collect.py`, and stay empty on the server. `visits`, `dismissals`,
`recommendations`, `topic_targets`, `plans`, `plan_problems` and
`test_answers` are the mirror image: filled only on the server, and empty in `dataset.db`.

```
users
  handle         text     — Codeforces handle, unique, primary key
  cf_rating      integer  — their Codeforces rating, may be absent
  target_prob    real     — difficulty target; the column's default is
                            0.70 and the product's is 0.40, so it is read
                            only once the visitor has moved it (ADR 0021)
  target_chosen_at text   — when they last moved it; NULL means never,
                            which is what separates the two defaults
  target_step    real     — the size of the target's last move, and
  target_direction text   — its direction, "harder" or "easier": the
                            staircase's memory (ADR 0027); both NULL until
                            the target has moved
  first_seen     text     — ISO-8601 UTC
  last_synced    text     — ISO-8601 UTC; NULL until a sync completes

problems
  id             text     — contestId + index, e.g. "1234A"; never parsed back
  contest_id     integer  — the contest half; absent for acmsguru
  problem_index  text     — the index half: "A", "E1", or in one contest "14"
  name           text
  rating         integer  — Codeforces' own rating, often absent
  in_problemset  integer  — 1 if problemset.problems lists this id, else 0.
                            The recommendation pool, and what an alias points
                            at (ADR 0010)

problem_tags
  problem_id     text     — which problem
  tag            text     — one tag, e.g. "dp"
                            one row per (problem, tag) pair

problem_aliases
  alias_id       text     — an id the problemset does not list
  canonical_id   text     — the same problem's id in the problemset
                            one row per alias; rebuilt, never edited by hand

submissions
  id               integer  — Codeforces' submission id, primary key
  handle           text     — who submitted
  problem_id       text     — which problem
  verdict          text     — "OK", "WRONG_ANSWER", ...; absent while judging
  participant_type text     — "CONTESTANT", "VIRTUAL", "PRACTICE", ...
  submitted_at     text     — ISO-8601 UTC

jobs
  id             integer
  kind           text     — "sync"; the schema also permits "collect", which
                            nothing writes since ADR 0007
  target         text     — which handle, or which batch
  state          text     — "pending", "running", "done", "failed"
  progress       integer  — submissions fetched; written once, when the history
                            arrives. Recorded, not shown
  started_at     text     — ISO-8601 UTC
  finished_at    text     — ISO-8601 UTC; NULL while the job is unfinished
  error          text     — why it failed, if it did, as a sentence for the
                            visitor
  failure        text     — the same as one of four causes: "rejected",
                            "unreachable", "interrupted", "internal"; the
                            status code a failure is answered with is read
                            from this, never from the sentence (ADR 0022)

recommendations                                         nextcf.db only
  handle         text     — whose page it was shown on
  problem_id     text     — which problem, canonical id
  shown_at       text     — ISO-8601 UTC; the FIRST time it was shown
  probability    real     — the chance as computed, not the printed percent
  if_sent        real     — its second factor alone, the chance given a
                            submission: what a first submission is checked
                            against. NULL when there was one factor (ADR 0034)
  target         real     — what the visitor was aiming at then
  source         text     — "topic" or "rating": which predictor chose it
  model          text     — the fitted_at of both factors' files; NULL for the
                            baseline
  guarded        integer  — 1 if ADR 0023's guard rail held for this visitor
                            (for a topic's list: for this problem)
  topic          text     — the topic the list was filtered to, NULL for the
                            overall five (ADR 0025): the two kinds of pick
                            are judged apart
                            one row per (handle, problem), never updated; at
                            most 500 per handle. The outcome is not stored: it
                            is the first submission after shown_at, read from
                            submissions (ADR 0024)

topic_targets                                           nextcf.db only
  handle         text     — whose
  tag            text     — which topic
  target_prob    real     — that topic's difficulty target, moved by "too
                            hard" and "too easy" pressed on that topic's list
  chosen_at      text     — ISO-8601 UTC
  step, direction         — that topic's staircase, as in users (ADR 0027)
                            one row per (handle, topic), only once its target
                            has moved; until then a topic starts from the
                            overall target
                            (ADR 0025)

plans                                                   nextcf.db only
  id             integer
  handle         text     — whose
  list           text     — "" for the overall five, else the topic
  started_at     text     — ISO-8601 UTC; the first time the list was shown
  ended_at       text     — ISO-8601 UTC; NULL while active
  state          text     — "active", "completed" (every problem settled
                            when it ended) or "swapped" (ended early)
  target         real     — what the plan aims at, fixed when it is made
  source         text     — "topic" or "rating": which predictor chose it
  rating         integer  — the rating the chooser used
  shown          integer  — the rating Codeforces showed then; NULL if none
  looked_up_at   integer  — the guard rail's clamped rating, if it was used
  unguarded      integer  — 1 if the guard rail stood aside
                            at most one active plan per (handle, list): a
                            partial unique index (ADR 0026)

plan_problems                                           nextcf.db only
  plan_id        integer  — which plan; deleted with it
  position       integer  — the order it was shown in
  problem_id     text     — which problem, canonical id
  probability    real     — the chance as computed when the plan was made
  if_sent        real     — as in recommendations
  thin           integer  — 1 if it filled a small topic's list without the
                            guard rail (ADR 0025)
  outcome        text     — "too_hard", "too_easy" or "skip" once pressed; NULL
                            otherwise. "Solved" is not stored: it is an
                            accepted submission between started_at and
                            ended_at, read from submissions

dismissals                                              nextcf.db only
  handle         text     — who pushed it away
  problem_id     text     — which problem, canonical id (ADR 0010)
  reason         text     — "too_hard", "too_easy" or "skip" (ADR 0028);
                            nothing else
  dismissed_at   text     — ISO-8601 UTC
                            one row per (handle, problem): the later
                            answer replaces the earlier one; at most 50
                            per handle, the oldest pushed out (ADR 0021)

visits                                                  nextcf.db only
  id             integer
  visitor_id     text     — a random id from a first-party cookie; NULL if
                            the browser kept none
  handle         text     — the handle whose stored page was shown, in
                            Codeforces' spelling; NULL for every other page,
                            including a lookup that failed
  path           text     — which page was opened
  visited_at     text     — ISO-8601 UTC
  source         text     — the tag on the link followed, "cf" for /?from=cf;
                            a short lowercase word or NULL, anything else
                            dropped (ADR 0017, amendment of 2026-12-06)

test_answers                                            nextcf.db only
  taker          text     — a random number the five-second test's page makes
                            up each time; never the visitor cookie
  question       text     — the answer sheet's name for it: "L1", "T1", "band"
  answer         text     — one row per (taker, question); the first stays
  answered_at    text     — ISO-8601 UTC
                            temporary: goes when the test is over (ADR 0033)

rating_changes                                          dataset.db only
  handle         text     — whose rating
  contest_id     integer  — which rated contest; one row per (handle, contest)
  place          integer  — their place in it; the API calls this "rank"
  old_rating     integer
  new_rating     integer
  rated_at       text     — ISO-8601 UTC; when new_rating took effect

samples                                                 dataset.db only
  id             integer
  seed           integer  — the shuffle's seed (ADR 0009)
  source         text     — which list the users came from
  source_fetched_at text  — when that list was fetched
  rating_min     integer  — 1000
  rating_max     integer  — 1999
  stratum_width  integer  — 200
  per_stratum    integer  — 800; drawn at 400, raised the same night

sample_size_changes                                     dataset.db only
  sample_id      integer
  changed_at     text     — ISO-8601 UTC
  old_per_stratum integer
  new_per_stratum integer — only ever larger; the table refuses otherwise

sample_candidates                                       dataset.db only
  sample_id      integer
  stratum        integer  — the stratum's lower bound: 1000, 1200, ... 1800
  position       integer  — 0, 1, 2 ... within the stratum, after the shuffle
  handle         text
  rating_when_drawn integer — decides the stratum; never updated
  unavailable    text     — NULL, or Codeforces' reason the handle is gone

sample_strata    (a view) — per stratum: population, wanted, collected,
                            unavailable
```

**Rating changes exist so an old submission is judged by the rating its author
had then.** The rating at time T is the latest `new_rating` with `rated_at` at
or before T. A submission from before a user's first rated contest has no
rating at all, and the analysis has to decide what that means — it is not the
same as a rating of zero. Measured on the first trial collection: one user
rated 1843 today attempted a 1700 problem in 2023 at 1515.

**The whole shuffled order of every stratum is stored**, about 21,000 rows,
not only the 2000 collected. The sample is "the first `per_stratum` available
candidates of each stratum", so a vanished handle is replaced by the next in
line without redrawing; a stratum's row count is its population, which is the
weight §9's total needs; and a stopped collection resumes in the same order.

**Whether a candidate was collected is not a column.** It is
`users.last_synced`, which is already written in the user's own transaction; a
second copy in `sample_candidates` could disagree with it. `sample_strata`
joins the two.

Derived and deliberately not stored: per-topic skill estimates, solve
probability predictions, recommendation lists — except a list's current
plan (ADR 0026), which is stored because keeping it is the point: the five
stay the same until the visitor asks for the next, so they cannot be
recomputed on each view. What happened to them is still derived: "solved"
is read from `submissions`, never written into the plan. **Per-topic solve counts are
derived too** — `db.topic_breakdown()` is one `GROUP BY` over a user's
submissions folded to canonical problems, 13 milliseconds for a 1,800-submission
history, so there is nothing to keep in step and nothing to invalidate. The
alias map in `problem_aliases` is the single exception this document allows, for
the reasons above.

**A visit is two identities and a time, and nothing else.** §9 has to count
people who are not the author and people who came back, so a row carries the
handle that was looked up and a random id from a first-party cookie: one says
what they did, the other counts somebody who read the landing page and left.
No IP address, no user agent and no referrer is stored, which is what keeps
`/privacy` short enough that somebody will read it. "Came back" is derived,
not stored — two visits by one identity on two different days. *Since
2026-12-06* a row also keeps the tag on the link that was followed, when it
has one: the author links each post with its own (`?from=cf`,
`?from=reddit`), so the tag on a person's first visit says which post
brought them. It is a word the author chose, not something read from the
browser, and the referrer header is still never read. The rows
survive only because the file does; see §7 and
`docs/decisions/0017-visit-records-and-a-paid-instance.md`.

**Dates and times are ISO-8601 UTC text**, e.g. `2026-09-07T21:20:00Z`. SQLite
has no date or time type, so the only choice is text or an integer count of
seconds since 1970. Text sorts and compares correctly given one fixed format,
and it is legible when the file is opened by hand — which is most of what
happens to this file between now and v1.0. The API supplies Unix seconds
regardless, so exactly one conversion happens on the way in.

**`last_synced` is the completeness flag**, not merely a cache timestamp. It is
NULL until a user's sync finishes, and it is written inside the same
transaction as that user's rows, so the two cannot disagree. Anything reading
submissions treats NULL as "no data for this user" rather than "this user has
no submissions" — see `docs/decisions/0004-sync-interruption.md`.

**Tags are their own table**, not a comma-separated column, because per-topic
skill is the axis the entire product works along — see
`docs/decisions/0005-tags-as-a-table.md`.

**`problem_aliases` is how one problem with several ids is read as one
problem.** 1,807 of the 13,208 non-gym ids in the collected dataset are not in
the problemset, because a problem shared by a Div. 1 and a Div. 2 round gets an
id in both and the problemset lists only one. It is built from stored rows —
same name, same rating, exactly one problemset candidate — and it is the one
piece of derived data this document allows to be stored, for two reasons: it
depends on the whole `problems` table, so it cannot be computed for one
visitor's page, and §9 has to be reproducible from the file. Two things read it.
A recommendation must not offer a problem the visitor solved under the other id,
which affects 3,360 of the 4,000 users in the dataset. And **per-topic counts
take the canonical problem's tags**, because Codeforces tags the two copies
differently — `1292A` is tagged data structures, dsu, implementation while
`1293C`, the same problem, is tagged constructive algorithms, implementation.
An alias keeps its own tags; they simply stop being counted. See
`docs/decisions/0010-one-problem-many-ids.md`.

**`problems.id` is never parsed back into its parts.** It looks splittable at
the first letter, but contest 921 numbers its problems `01` to `14`, producing
ids like `92114` that could equally mean contest 921 or contest 9211.
`contest_id` and `problem_index` are stored as columns of their own, and a
`CHECK` rejects any row whose id disagrees with them. There is one row per
contest a problem appeared in, not one per problem; `problem_aliases` above is
what ties those rows back together — ADR 0010.

**`participant_type` is stored now and unused until v0.6.** It records whether
a submission was made in-contest, virtually, or in practice, which §12's "what
counts as solved?" and §8's assumption 4 about selection bias both eventually
need. It is stored early because adding the column later is trivial while
*filling it in* later means re-fetching ~2000 users at two seconds a request —
the v0.3 collection run, done twice. The general rule: adding a column is
cheap, adding a column that must be backfilled from a slow external source is
not.

`progress` no longer implies resumption. Under ADR 0004 an interrupted sync
writes nothing, so there is no partial state to resume from. Since 2026-09-13 it
no longer drives `/progress/<job>` either: a sync is one request for the whole
history, so the count jumps from nothing to everything, and the page follows
`state` and shows no number. The column stays as a record of how much arrived.

## 7. Stack

| Layer | Choice | Why |
|---|---|---|
| Language | Python 3.14 | Half known already, and every library needed for the modelling later is Python |
| Web framework | Flask | Smallest thing that works; large amount of beginner material |
| Database | SQLite | A single file on disk. Nothing to install, nothing to run |
| Pages | Jinja templates (ships with Flask) | Every page is rendered on the server first, so it works before and without any JavaScript — layer 1 in §7.1 |
| Interactive parts | React components mounted into those pages -- decided at v0.4, the first built at v0.8: the topic chart (ADR 0025). Vite builds them into one bundle on the author's machine; the built file is committed and served from this site, and the host never runs Node — ADR 0011 | Pieces that react to each other in the browser — a topic chart that filters a table, a target-probability control that re-ranks both, later the pet system — are where hand-written DOM updates tangle. Not the whole front end. See `docs/decisions/0008-react-islands.md` |
| Styling | Own CSS built on design tokens. No framework, no build step | Promoted from "classless framework" — see §7.1. A framework gives a floor but also a recognisable look, and "does not read as templated" is now an explicit goal. Three pages of hand-written CSS is roughly 200 lines and is fully ours |
| Charts | A server-rendered HTML table, with the bar drawn as a CSS gradient behind each row; taken over by a React component where the chart is interactive | No chart library, which is the part that matters. An earlier version of this row said SVG and said a template could not produce the breakdown; both were wrong, and a table reads on a screen reader, reflows at 320px, and is the markup ADR 0008 describes a component mounting onto — ADR 0001, amended 2026-09-15. SVG returns for geometry that is not rectangles, such as the calibration plot in §9 |
| Background jobs | A worker thread plus the `jobs` table | Long work cannot happen inside a web request, and job state must survive a restart |
| Scheduling | A timed loop in a thread inside the web app | Keeps the problemset current and re-syncs people who come back — ADR 0020. Not the host's cron: a cron service on Render cannot read another service's disk, and a second program would break the job-cleanup rule — ADR 0007 |
| Web server | Waitress | Flask's built-in server is development-only. Pure Python, so the deployed setup also runs on Windows and can be tested before pushing |
| Hosting | Render: a paid instance (0.5 CPU, 512 MB) with a 1 GB persistent disk since 2026-12-29; the free one before that — ADR 0017 | Connects to GitHub, redeploys on push. The free tier sleeps when idle and keeps no file it writes; the paid instance is what makes visit records, the nightly re-sync and a cold start of nothing possible — see `docs/decisions/0003-hosting.md` |

Explicitly rejected:

- **React for the whole front end, with Flask returning JSON only** — every
  template rewritten, the web-flow checks rewritten, and a page that shows
  nothing without JavaScript, which breaks layer 1 of §7.1 unless
  server-side rendering is added on top. *History:* React as a whole was
  rejected here until 2026-09-12, reopened in §12, and adopted for the
  interactive parts only on 2026-09-13 — ADR 0008. What this bullet used to
  say still holds for the parts that stay plain: looking professional is a CSS
  problem, not a framework problem.
- **FastAPI** — more concepts before anything runs.
- **PostgreSQL locally** — nothing to gain yet.
- **asyncio / concurrent requests** — the Codeforces API allows at most one
  request every two seconds (its documentation says exactly that, and an API
  key does not raise it), so the rate limit dominates and concurrency buys
  nothing. Collection time is set by how many requests are made, not by how
  many are in flight: one per user is 67 minutes for 2000 users, and a separate
  `user.info` for each user doubles it. Adding async would be complexity with no
  benefit.
- **A job queue library (Celery, RQ)** — needs a separate server process and a
  message broker. One worker thread and a database table does the same job at
  this scale.

**The server's database does not survive, and that is accepted until v0.7.**
Render's free instance loses every file it wrote whenever it redeploys,
restarts, or spins down after 15 minutes without traffic, and free instances
cannot attach a persistent disk (Render's docs, checked 2026-09-13). An earlier
version of this paragraph named only redeploys; spin-down means the file is
really wiped several times a day.

What that costs depends on what is in the file:

| Data | Comes from | If it is wiped |
|---|---|---|
| A visitor's submissions | Codeforces, in seconds | One re-sync. Accepted |
| The ~4000-user training set | Hours of API calls | Never on the server — `dataset.db` on the author's machine |
| Who visited, and when | Exists only on the server | §9's "20 have returned" cannot be measured |

So `nextcf.db` on the server is a cache that is allowed to vanish, and the
training data never goes there. The third row needs storage that survives,
before any stranger visits, because a visit that was not recorded cannot be
recovered later. See `docs/decisions/0007-dataset-file-and-job-cleanup.md`.

**Answered 2026-09-22 — ADR 0017.** Before the first stranger arrives the
service becomes a **Starter instance with a 1 GB persistent disk**, $7 a month
plus $0.25 a gigabyte, and `nextcf.db` moves onto that disk. The file stays
SQLite, so there is no second database, no second SQL dialect and no network
hop on the path that records a visit; the only thing that changes on the day
it is paid for is a path in the configuration. Until that day development
continues on the free instance and nothing is lost, because every visit
recorded before it is the author's own, which §9 excludes. The free hosted
databases were priced against this and lost on what they leave behind rather
than on price: the instance would still sleep, so the nightly re-sync would
have no process to run in at night, and a returning visitor's rows would still
be wiped several times a day. The same payment ends the cold start ADR 0003
deferred until before launch.

**Done 2026-12-29.** The disk is mounted at `/var/data` and `NEXTCF_DB` points
at `/var/data/nextcf.db`. Everything above about the file vanishing describes
the free instance, and is kept for why the decision was made.

History: moved from v0.1 to v0.2 because v0.1 stored nothing, then carried past
v0.2 unanswered although the devlog twice said it was due before v0.3. The
cache half was answered at v0.3, the half that has to survive at v0.7.

Known risk: the local install is Python 3.14, and the `py` launcher currently
defaults to the free-threaded build (`3.14t`) rather than the standard one.
Free-threaded builds are a separate binary target, and prebuilt packages for
numpy/scipy/scikit-learn — needed for the model in §9 — are not always
published for them. Create environments with the explicit interpreter, not the
bare launcher default. Revisit if an install ever fails with "no matching
distribution".

## 7.1 Design

Promoted to an explicit v1.0 goal, not a v0.8 afterthought. The stated target:
**it must not read as a student project.**

### Two surfaces, judged differently

An earlier draft of this section said animation reads as amateur. That is wrong
as stated, and the correction matters. Heavily animated studio work — the kind
collected in the GSAP showcase — is excellent and is made by professionals. Bad
animation reads as amateur; animation does not.

The distinction that actually applies here is what a given page is *for*:

```
LANDING PAGE — /  (page inventory in §4.1)
  Job: convince a stranger this is worth thirty seconds.
  This is a marketing surface. Expressive type, a strong colour decision,
  a memorable visual idea, motion — all legitimate here.
  It is also the page that appears in the Codeforces blog post screenshot,
  so it has the highest return of anything in this section.
  Constraint it does not get to ignore: the handle input lives in the hero,
  so whatever visual idea is chosen has to accommodate a form field.

THE TOOL — /progress, /results
  Job: return five problems and get out of the way.
  Someone waiting forty seconds on a job does not want cinema, and someone
  comparing five problems wants a table they can read. Calm, fast, legible.

Same tokens on both. The landing page uses them loudly and the tool uses them
quietly, so the two read as one product rather than two websites.
```

Linear's marketing site is animated; the Linear app is not. That is not a
contradiction, it is two kinds of page.

Realistic constraint, not a matter of taste: the showcase sites are weeks of
professional work, often with WebGL, custom illustration and custom type. What
*is* cheap to take from them — and accounts for most of the first impression —
is large confident typography, one decisive colour choice, generous space, and a
single clear visual idea.

### What a good page is — the checklist

Set on 2026-09-30, after the author judged a mock-up of the results page in
the card table "cheap". "Cheap" has to be something a page can be checked
against, or every redesign repeats the argument. This replaces the earlier
list of what causes the amateur read, which is kept inside it as rule 6.

**The definition.** A cheap page shows that nobody decided: things were
added one at a time, and noise, repetition and decoration stand in for the
decisions. A good page shows that every element was chosen, and the
visitor can tell what it is for without being told.

**Every page**

1. **One job, one lead.** Write the page's one job before anything else.
   Every element serves it, or is folded away until needed, or goes. The
   results page: pick one of the five and go and solve it. The landing
   page: make a stranger type a handle.
2. **Say it once.** A control never needs a sentence beside it; if it seems
   to, the control is unclear. An explanation appears once on a page, in
   one line; anything longer belongs on `/how`. A note that applies only to
   this visitor (an extrapolated rating, no rating yet) is information, not
   explanation, and appears only when it applies.
3. **One thing is largest.** In any region one element is clearly the
   biggest and the rest are a clear step down. At most three text styles
   inside one component.
4. **Decoration carries information, or goes.** Every shadow, border, rule,
   chip, uppercase label and colour answers "what does this tell the
   visitor?". Colour has four meanings and no others: a rank colour is a
   rating, gold is "act here", green is accepted, `--warn` is wrong.
   (*2026-10-11, ADR 0031:* in the ridge, "act here" is ink on the yellow
   landing page; the tool pages' accent is not settled. The four meanings
   stand.)
5. **A control looks like a control and says what it does.** A button looks
   pressable, not like a link or a word. Its label names what happens,
   including the consequence the visitor cannot see ("Too hard — next pack
   easier"), not only what they think. And nothing stands in front of it: an
   action a visitor takes on every plan is on the page, one press, never
   behind a menu or a "more" button (added 2026-09-30, when a "Not this one"
   button in front of the three answers made them harder, not clearer).
6. **One design, finished.** The same thing looks the same everywhere on the
   site. The details are done: alignment, spacing on the scale, hover and
   keyboard-focus states, icons that are drawn (never a character such as ✓
   standing in for one), no element overlapping another, figures of equal
   width where numbers line up, and no settled or empty state that looks
   broken. The static tells from before still count here: browser-default
   fonts or controls, spacing chosen ad hoc, unrelated colours, walls of
   text, and an unhandled state (a traceback when a handle is mistyped is
   the loudest of all).

**The landing page** (persuade: the visitor decides to act). From the
direction round of 2026-09-28, written down here for the first time:

7. **The product works in the first three seconds.** Something it actually
   does is on the screen before anything explains it.
8. **The audience's own language.** Rank colours, problem ids, AC, and the
   card games the audience already knows. Nothing a generic product page
   would say.
9. **One memorable moment.** One thing somebody could describe an hour
   later: the pack opening. (*In the ridge, ADR 0031:* the five flags
   closing up onto one pole when the rating is moved. Rule 8's card games
   go with the card table; rank colours, problem ids and AC stay.)
10. **It becomes theirs at once.** Typing a handle is the action that sets
    the moment off.
11. **Bold, and true.** Every number on it is real and comes from the code.

**The tool pages** (operate: the visitor finishes a task):

12. **Calm.** The same visual world at low volume. Motion only where it
    shows a change of state (a hover, a press being answered), never for
    effect.
13. **The five come first.** On a 375 × 812 phone, the first of the five
    starts in the top half of the screen. This is measured, not judged.
14. **Scannable.** Somebody comparing the five sees all five, with rating
    and chance, without reading a sentence.

**How it is used.** Every new page and every mock-up is checked against this
list before it is shown, the way the checks run before a commit, and a
failure names its rule ("rule 5: the buttons look like links"). A rule that
turns out wrong is changed here, on purpose, rather than broken quietly on
one page.

### Design tokens — a system, chosen by the author

The requirement is that **a system exists and is not broken**, as CSS custom
properties in one file. Which system is a design decision and belongs to whoever
is designing.

```
type scale     a fixed set of sizes, from a ratio
spacing scale  a fixed set of steps
colour         a deliberate palette
font           a typeface chosen on purpose
radius/shadow  a decided value, or none
```

The reason this is not a constraint on creativity: the boldest sites run the
tightest systems. A brutal pink-and-yellow showcase site is bold because two
colours were chosen and then applied without flinching. The opposite — eleven
spacing values and nine font sizes — does not read as more creative, it reads as
unfinished, because the eye reads "arbitrary" as "not done yet."

An earlier draft of this section specified exact numbers (a 4/8/16/24/48/96 step
and exactly one accent colour). Those were a reasonable default presented as a
rule, and they are withdrawn. Pick the scale; then hold it.

**Picked on 2026-09-12**, from three directions built as working pages — see
`docs/decisions/0006-design-direction.md`: one monospace typeface, a dark
canvas with a single green accent, 3px radius, no shadow. That was the
working direction, and v0.8 replaced it.

**The card table, since 2026-09-29, as the current direction** (not yet settled as the final one — §12) — see
`docs/decisions/0029-the-card-table.md`. A problem is a card framed in the
Codeforces rank colour of its rating, a plan is a pack of five, and the
landing page is a navy card table that deals a real sample pack. The system
lives in `static/style.css`:

```
type     Unbounded (display) · Onest (reading) · IBM Plex Mono (data); six sizes
space    five steps: 8 / 16 / 32 / 64 / 96
colour   navy table, cream cards; gold = act here and the forecast,
         green = accepted, seven rank colours = a problem's rating
radius   4 / 10 / 16, and one shadow for a card lifted off the table
motion   the landing page only: the deal, a card leaning to the mouse, and
         the pack opening when the form is sent (about 1.5 seconds)
```

The tool pages take the same tokens and keep their layout. The results page
drawn as flat cards is the next step, not yet built.

**The ridge, chosen 2026-10-11** — see
`docs/decisions/0031-the-ridge.md`. It replaces the card table, which stays
live until the new templates are (due 2026-10-18). *2026-10-12:* the landing
page is built in it (`templates/index.html`, `static/ridge.js`,
`static/field.json`), passes its checks, and is live since that evening;
every other page is still the card table. The ridge's values are a second
set for the same token names, in a `.ridge` block of `static/style.css`
that a page asks for with one class on `<html>`, so the two can stand side
by side until the tool pages are decided. It was chosen from two
directions built as working pages against `docs/design-brief.md`. The
landing page's lower half is a field, every rated problem as a dot, with a
ridge where rating alone puts the chance the first five aim at; the field's front edge is a
rating axis the visitor can hold, and moving it re-picks the five.

```
type     Sofia Sans Extra Condensed 800 (display) · Sofia Sans (reading)
         · IBM Plex Mono (data); sentence case, no capitals
space    five steps, kept: 8 / 16 / 32 / 64 / 96
colour   yellow and ink; on the landing page "act here" is ink
         the tool pages' ground: white (chosen 10-17, resumed 11-07);
         their accent: not settled
         green = accepted, warn = wrong, seven rank colours = a rating,
         always a mark with an ink edge
radius   none; no shadow
motion   the landing page only: lines that arrive, numbers that count, the
         field arriving, and the field tied to the scroll (GSAP)
```

*Not settled, as of the evening of 2026-10-11* (ADR 0031's amendment): the
tool pages. A pale ground was chosen at midday and withdrawn when the
author saw the results page whole. A loud redraw on full yellow was built
that night and rejected as worse. What the results page leads with, and on
what ground, is being settled on the prototype one change at a time, and
the rules for tool pages below stand as written until it is.

*2026-11-07* (ADR 0031's last amendment): after two rounds of completely
different directions for the whole site (Curve, Console, Balloons;
then Keycaps), the author kept the ridge. The tool pages are next, on the
white ground chosen on 10-17. *Later that day:* the results page is built
in it -- `class="ridge quiet"`, white, yellow only for "act here", and over
the five a still of the landing page's field with the visitor's own five
standing in it as flags (`static/strip.js`; ADR 0031, "the results page as
built"). *2026-11-08:* the progress page, the error page, /how and /privacy
followed; `ridge quiet` is the default class, so every page but the landing
page is the quiet surface. *Later the same day:* the card table's tokens,
fonts and rules are removed, and the ridge's two sets of values are one:
`:root` is the quiet surface, and the landing page asks for the poster's
values with `class="poster"` (ADR 0031, "one set of values"). Hovered links
and the focus ring became ink, the one visible change meant: yellow on white
cannot be read. *2026-12-06:* on the results page the plan is framed in ink
and its heading is the frame's yellow band, "act here", so the five are the
one region that leads; Topics and Submissions keep the plain rule. The
same day the tool pages' column was centred in the window, with the head's
contents standing over it; it had been left-aligned, which left a wide
window empty on one side. Each topic's bar is drawn in the rank colour of
that topic's average solved rating, a light tint with the rank colour as an
edge where it ends: the colour says how hard the problems solved there were,
the length still says how many. Not a red-to-green scale of strength: the
site has measured no topic weakness worth showing (ADR 0014). *2026-12-08:* in the submissions table each rating has its rank's
square before it, the five's mark. So that a square always means a rating,
a verdict's mark became a round dot: green for accepted, red for a wrong
solution, and hollow with a grey word for a submission never judged as a
solution (did not compile, skipped, still waiting). The same night,
rule 13 was found failing on a phone (the first of the five at 712 pixels,
the field above it 313 tall) and fixed: on a screen up to 640 pixels wide
the field comes after the five. *2026-12-30:* it does at every width, after
strangers took the results page for a profile (ADR 0031, amended).

Because every value is a token in one file, changing type, colour and
spacing later is a one-file change. Layout can change too, at any point. It
just means editing each page's template and CSS, and any check that looks for
specific elements, instead of one file. That makes it the more expensive part
of a late change of direction.

### Interactivity that is in scope

Three things, each because the product needs it rather than because it decorates:

1. **Topic-breakdown visualisation** (v0.4–v0.5). §1 already promises this and
   calls it useful on its own. It is also the only element on the site a
   template cannot produce, and it is the differentiator made visible. Highest
   return of anything in this section.
   **At v0.4 it describes practice, not skill, and it has to say so.** The
   numbers behind it are how many problems in each topic a user has solved and
   how hard those were on average. What it cannot yet say is whether that is
   good, because tree problems are rated higher than implementation problems
   for everybody, so a higher mean in trees may be a fact about trees. Removing
   that confound is model.py at v0.6, and the chart's wording changes then.
   Two things were measured on the way and both constrain what it can show.
   The gap between attempted and solved is not the weakness signal it looks
   like: across the whole dataset 93.7% of problems ever attempted were
   eventually solved, so the ratio is near 95% for almost everyone and
   separates nobody. Difficulty does carry signal — for one 1718-rated user the
   mean rating of solved problems ran from 1800 in trees to 1300 in
   implementation, a 400-point spread where the solve ratio spread was four.
2. **The progress page** (v0.2). Already required — a job running tens of
   seconds is a product surface, and it is the moment of peak user attention.
3. **Solve probability on each recommendation** (v0.4). "70%" is the entire
   pitch; it earns visual weight.

The target-probability control named above shipped on 2026-09-24, and not
as a control: two words under each problem, "too hard" and "too easy",
which hide that problem and, when its plan ends, move the visitor's target
by an adaptive step (ADR 0021, 0027).
A slider would have been more precise and less pressable; the complaint a
visitor actually has is not a number.

### Out of scope on the tool surface

On the progress and results pages: scroll-triggered animation, parallax, page
transitions, custom cursors, animated counters. Not because they are amateur,
but because those pages are read under time pressure by someone who wants to
leave, and motion there costs attention without returning any.

*Amended 2026-12-08 (ADR 0032).* One exception, on the progress page only:
with scripting on, the blinking square is replaced by the landing page's
field and a pixel goat walking its ridge, in a loop. It is allowed because
that page's only message is "still working" and the visitor has nothing
else to read there. It never says how far the fetch has got. It continues
across the page's own reloads, and it stands still for a visitor whose
system asks for less motion. The results page gets nothing of the kind.

**The landing page is not covered by this.** Motion is allowed there if it
carries the visual idea rather than decorating it. The limit on the landing page
is the budget below, not a rule about technique.

### The results page, in order

Set on 2026-09-28, after a review found six paragraphs between the heading
and the first problem, which on a phone was 701 pixels down a 812-pixel
screen. Each had been added for a good reason, one at a time.

```
one line      the target, and how far the plan has got
the five      the table, and the buttons on each row
one group     what Rating and Chance are, then whatever bends the
              numbers, then where the next plan will aim -- one
              measure, one step between sentences
the plan      "swap the five" or "next five"
folded        what is kept but not read on every visit: why Solved
              adds up, the topics not practised yet, past plans
```

A new sentence about the five goes into the group under the table, not
above it. If it seems to need to be above, that is a reason to change the
one line, not to add a second.

*Amended 2026-09-30 by the checklist above (rule 2).* The group under the
five holds only the notes that apply to this visitor. The definition of
Rating and Chance, which applies to everybody, shrinks to the page's one
line of explanation, and the rest of it lives on `/how`.

*Amended 2026-12-30.* There are two lines above the five now. The first says
what the percentage is, which only two of 20 strangers knew when it stood
under the table (the five-second test); the second is the target and the
plan, as before. The rule against adding a line above stands for everything
else. After the five comes the field, at every width, then the topics.

The React rejection in §7 was re-examined against this section and stood at
v0.2; React was adopted for interactive components only on 2026-09-13 (ADR
0008), and it does not change the rule that styling is the tokens in one
stylesheet. What does not need it still does not: SVG
rendered from Jinja and a polling progress page need no client framework. If the
landing page ever wants motion, GSAP adds no build step — served from this site
rather than a CDN, per the next section.

### Heavy effects: three layers, loaded by what the device can do

Nothing on the site is heavy today: one stylesheet, one typeface, a blinking
cursor. This is the rule for when something is — real-time 3D, video, a large
animation library — written down now so the first heavy thing is built to it
instead of having it retrofitted. Decided 2026-09-13.

```
layer 3   the effect itself            added only if this device can run it
layer 2   a still image of the effect  shown whenever layer 3 is not
layer 1   plain HTML: the form, and    always present; needs no JavaScript
          a real link for everything
          clickable in the effect
```

*2026-10-12, the first heavy thing built to this rule:* the landing page's
field (ADR 0031). Two things came out differently from the wording above,
both on purpose. **Layer 2 is a still drawn in the browser, not an image
file**: the same dots, laid out by the same arithmetic, drawn once on a 2D
canvas with no library. A file would be a picture of last month's
problemset after every refresh, and the rating axis under the field has to
line up with it at every width, which a stretched image does not. **"Under
30" is tested as under 28**, because a screen or a power-saving mode that
holds a page to exactly 30 measures as 29.9 one second and 30.1 the next.
The order of the four steps is as written, and `tests/check_landing.py`
holds the script to it.

Each layer works when the one above it fails. The handle input lives in layer
1, so §4.1's promise that the tool is always one action away never depends on
a graphics card. A canvas is also invisible to keyboards and screen readers,
which is a second reason every clickable thing inside an effect needs a real
link in layer 1.

Which layer a visitor gets is decided as the page loads, in this order:

1. The system asks for reduced motion (`prefers-reduced-motion`) → layer 2, and
   a click goes straight to its destination with no camera flight.
2. The browser cannot draw 3D (no WebGL) → layer 2.
3. The browser reports that it is saving data → layer 2.
4. Otherwise load layer 3 — only now, with a dynamic `import()`, so a device
   that stopped at layer 2 never downloads the library — run it for a second or
   two and measure the frame rate. Under 30 frames a second: lower the
   resolution, drop reflections, draw fewer objects. Still under: layer 2.

**Everything a layer needs is served from this site, not a CDN.** Google Fonts,
jsDelivr and cdnjs are all blocked or unreliable in mainland China, where a
large share of Codeforces users are; ADR 0006 already records this for the
typeface. A missing font degrades. A missing 3D library leaves the landing page
without its visual idea — layer 2 catches that, but it should be the
exception, not what every visitor in one country sees.

### Budget, and what it comes out of

Design work for v1.0 gets **a fixed number of hours, set before starting, taken
from §9**. The mechanism is decided; the number is not yet — an earlier draft
put 15 hours here, but that figure was invented rather than estimated and is
withdrawn until it is worked out against the actual milestones.

That time comes out of §9. This is the trade being made deliberately: a tool
nobody trusts the look of does not get used, but §9 is the reason the project
exists, and a beautiful site with no evaluation is the failure mode this whole
document was written to avoid. If the budget overruns, design stops — not §9.

Worth stating plainly: for *this* product the strongest signal of seriousness is
not the CSS, it is publishing a number nobody else has published. Design makes
people willing to look. §9 is what they find.

## 8. Assumptions

Written down because they are guesses, not facts, and should be revisited.

1. **70% is roughly the right difficulty target.** Taken from learning
   research (desirable difficulty; the "85% rule", Wilson et al. 2019). Not
   established for competitive programming. Testing this properly is a v2.0
   experiment.
   *First measurement, 2026-09-17:* it depends entirely on what "solve"
   means. If it means the first submission is accepted, the fitted baseline
   puts 70% at problems about 500 points **below** the user's rating — the
   opposite direction from the usual advice to practise a little above it,
   which this curve puts near 50%. If it means eventually accepted, 70% is not
   on the curve at all. See ADR 0012 and "what counts as solved?" in §12.
2. **Users want to be told what to solve.** Some people enjoy choosing, and
   some deliberately pick problems far above their level to learn new
   techniques. Unknown how large that group is.
3. **A submission with verdict "OK" means the problem was learned.** Ignores
   solving after reading an editorial, or after five attempts.
4. **Public Codeforces histories are representative** of the users this is
   aimed at. Selection bias is likely: harder problems are attempted mostly by
   stronger users, so naive difficulty estimates will be biased.
   *Seen twice since.* Elo's curve says 1% where 37% of first attempts succeed,
   because people attempt hard problems when they already have a chance (ADR
   0012). And per-user topic skill is nearly invisible in the data (ADR 0014),
   most likely because people steer around their weak topics. Both are the
   selection this assumption named. Recommended problems are chosen FOR people,
   so they are the first data this project will have without it.
   *Measured on the site's own picks, 2026-09-26, and it is the largest
   effect found so far.* Run for 60 users, the recommender put 34% of its
   picks 500 or more rating points above the user. For users under 1300 the
   model gives a 2300-rated "difficult version" 51% and Watermelon (800) 38%,
   because the hard version is attempted almost only by people who have
   solved the easy one. The model is calibrated on attempts people chose, and
   the site chooses for them. What to do about it is open (devlog,
   2026-09-26).
   *Measured in the rounds themselves, 2026-12-30: somebody who cannot solve
   a problem usually never submits, so they are missing from the data.* The
   chance shown is "accepted first time, among people who submitted". Over 86
   rounds of 2026, for problems 200 points above the person, that is 45%; of
   everybody who entered the round it is 22%, because half never sent
   anything. At 400 above it is 37% against 8%. Who entered a round is in
   `rating_changes`, so this part of the selection can be seen, and perhaps
   fitted (devlog, 2026-12-30). A trial with a second factor for it does fit
   (devlog, 2026-12-31), and became the chance the site shows the same day
   (ADR 0034).

## 9. How we will know it worked

v1.0 is done when all three hold:

1. The model predicts solve/fail on held-out submissions with **lower log loss
   than the rating-only baseline**, and that number is written down — for each
   of the five rating strata in ADR 0009, and as one total weighted by each
   stratum's real share of the audience.
   **Met, 2026-09-18**, on the 527,388 first attempts of 2026, under the
   protocol in ADR 0013 — scored twice, the second time for the improved
   model and on the terms of that ADR's amendment (configuration committed
   first; the number reported whatever it said, deciding nothing):

   | | baseline | round two, first look | **round three, second look** |
   |---|---|---|---|
   | weighted total | 0.6535 | 0.5989 (8.4% lower) | **0.5934** (9.2% lower) |
   | 1000–1199 | 0.6684 | 0.6043 | 0.5992 |
   | 1200–1399 | 0.6540 | 0.6018 | 0.5956 |
   | 1400–1599 | 0.6416 | 0.5913 | 0.5855 |
   | 1600–1799 | 0.6328 | 0.5906 | 0.5868 |
   | 1800–1999 | 0.6225 | 0.5824 | 0.5766 |
   | calibration gap | 4.8 points | 1.6 points | 1.5 points |

   Round three is what ships. What each part of the model is worth, and what
   the result says about topics, is in ADR 0014; what round three added — a
   user's recent practice, and the rating Codeforces computes with rather
   than the one a new account's profile shows — in ADR 0015. This test set is
   now spent: the next model is judged on the months after 2026-09-15, which
   the monthly refresh collects.

   **A second measurement, 2026-10-03: the forward test.** A different
   question from the table above. Not "how well does this kind of model
   predict a year it never saw" but "did the predictions the site was
   actually making come true". The model and baseline files that were live
   from 09-19 to 10-02 were scored, untouched, on the 31,064 first attempts
   made in the two weeks after their data ended (ADR 0013, last amendment;
   the method was committed before it was run, and it decided nothing):

   | | baseline file | **shipped model** |
   |---|---|---|
   | weighted total | 0.6199 | **0.5650** (8.8% lower) |
   | 1000–1199 | 0.6362 | 0.5788 |
   | 1200–1399 | 0.6190 | 0.5626 |
   | 1400–1599 | 0.6044 | 0.5528 |
   | 1600–1799 | 0.6029 | 0.5527 |
   | 1800–1999 | 0.5934 | 0.5472 |
   | calibration gap | 6.7 points | 2.8 points |

   Lower in every stratum, and the gap of 0.0548 would fall between 0.0501
   and 0.0598 with other people sampled, so it is not luck. Two things it
   found that the first table could not. The model was **less well
   calibrated than on the test year** (2.8 points against 1.5), pessimistic
   by about four points around 50%, where the site aims. And 46% of those
   attempts were on problems released after the fit, where its lead over the
   baseline is half as large: the cost of a month without a refit. The two
   tables are not comparable in absolute terms; ADR 0013 says why.

   **The second forward window, 2026-11-08.** The files live from 10-02 to
   11-08, scored the same way on the 49,846 first attempts made in the five
   weeks after their data ended (ADR 0013, amendment of 2026-11-08): baseline
   file **0.6565**, shipped model **0.6063** (7.7% lower; the gap 0.0503,
   between 0.0429 and 0.0590 with other people sampled), calibration gap 3.3
   and 3.2 points. Close around 50% this time. On the problems released
   after the fit -- over a third of the window -- the model scored 0.6730
   and the rating alone 0.6620. *Corrected 2026-11-15:* this was first
   written down as the model being worse there, but those attempts were on
   the problems of six contests, and with other contests sampled the gap
   would fall between -0.042 and +0.018: no difference that six contests can
   show. One contest, 2261, holds more than all of the model's excess loss.
   What does hold is that both were optimistic about new problems, by about
   ten points -- and the site does not offer a problem released after the
   fit, except to fill a small topic's list (ADR 0023). Nothing was changed
   on account of it.
   *In plainer terms, added 2026-11-15 for /how*, on the problems the model
   knew (31,917 attempts, counted by attempt rather than weighted by
   stratum). Of an accepted attempt and one that was not, rating alone and
   the model gave the accepted one the higher chance 62.9% and 74.1% of the
   time (over the whole window, 61.6% and 70.3%; a coin, 50%). And of the
   16,622 attempts rating alone put at 40% to 60%, the 11% the model put
   under 30% were accepted 27% of the time, and the 21% it put over 70%
   were accepted 82% of the time.

   **The third forward window, 2026-12-08.** The files live from 11-08,
   scored the same way on the 22,262 first attempts made in the four weeks
   after their data ended (ADR 0013, amendment of 2026-12-08): baseline file
   **0.6541**, shipped model **0.5906** (9.7% lower; the gap 0.0635, between
   0.0563 and 0.0704 with other people sampled), calibration gap 5.2 and 2.3
   points -- the widest gap and the best calibration of the three windows,
   a little pessimistic around 50% again. On the problems the files had no
   difficulty for (3,758 attempts on 15 contests) the model was ahead of the
   rating this time, 0.6276 against 0.6551, but that is about 2.4 contests'
   worth, too few to settle the question the second window raised either
   way. Seven of those contests were held before the fit and were not yet
   rated when its data was fetched, and the fit learns only from rated
   problems. Nothing was changed on account of it.

   The baseline is a logistic curve in the rating gap, **fitted** to the data
   rather than Elo's own formula, which measured several times too steep and
   would be beaten by anything (ADR 0012). Two rules follow for the harness.
   The baseline is refitted on the training portion only — the committed
   `baseline.json` is fitted on everything, test set included, and scoring the
   test set with it would be leakage that nothing warns about. And log losses
   are compared only between predictors of the **same** event: "eventually
   accepted" scores 0.207 against "first try"'s 0.639, and the lower number
   means nothing, because an event that happens 94% of the time is easy to
   predict.
   **The number the site shows, since 2026-12-31 (ADR 0034).** Everything above
   is about the chance given a submission. The site shows that times the chance
   of getting as far as submitting, and it is scored on a different question:
   of everybody who entered a round, whose first submission was accepted?
   `reach.py compare`, on 67,534 pairs of a person and a problem from rounds of
   2026-09-16 to 12-06, which neither factor had seen; and on 26,211 pairs from
   July to 09-15, of people the first factor had not seen, on problems it had:

   | log loss | new rounds | within 400 points | new people | within 400 points |
   |---|---|---|---|---|
   | rating only, fitted on this question | 0.4094 | 0.5908 | 0.3902 | 0.6169 |
   | the chance shown before | 0.5519 | 0.6769 | 0.5125 | 0.6450 |
   | the chance shown now | **0.3808** | **0.5895** | **0.3668** | **0.5907** |

   On the new rounds, by the problem's rating minus the person's:

   | Gap | given a submission | shown now | happened |
   |---|---|---|---|
   | -400 | 69% | 68% | 66% |
   | -200 | 62% | 57% | 56% |
   | 0 | 55% | 43% | 39% |
   | +200 | 49% | 24% | 19% |
   | +400 | 42% | 9% | 6% |

   Of what it called about 40%, 39% were solved on the first try there, and 42%
   in the other test. Practice has no clock, so for practice this may be too
   low; these rounds cannot say.
2. At least **50 people who are not the author** have used it, and at least
   **20 have returned** after their first visit.
   *2026-12-30, the first count with strangers in it:* 19 have looked a
   handle up, 0 have returned; nearly all had arrived within the day.
   *The same evening:* 35, and still 0, nearly all of them on one UTC day.
   *2027-01-01:* 35 handles, and 3 people back on another UTC day, times not yet
   checked. The count by cookie says 79, which is not believed: see the devlog.
3. It is live at a URL and stays up.

### Stretch goals

Deliberately aimed at being the reference point rather than the fourth
product, because that target does not require anyone to switch tools:

- **Publish the evaluation** as a Codeforces blog post. The question "do
  problem recommenders actually beat sorting by rating?" is one this community
  keeps asking and nobody has answered with data.
- **Release the dataset and the harness.** Nobody has published a clean
  Codeforces submission dataset for skill modelling, a stated evaluation
  protocol, or baseline numbers. All three have to be built anyway; publishing
  them costs almost nothing and makes them the thing others measure against.
- **500 people try it, 50 return.** Achievable if the blog post lands.
- **Someone who is not the author uses the harness or the dataset.**

Explicitly not a goal: more weekly users than the incumbent. Optimising for
that means competing on landing pages and features, which is a losing fight
and would come out of the time budget for the model.

Second-order, once recommendations have been acted on: **calibration.** Of the
problems recommended at 70%, roughly 70% should actually get solved. If the
figure is 45%, the model is overconfident and the probabilities are wrong.
(Since ADR 0034 only the second factor can be checked this way: a visitor who
gives up without submitting cannot be told from one who never looked.)
*Since 2026-09-26 the data for it is recorded* (ADR 0024): every problem the
site shows, the first time it shows it, with the chance it showed. `python
db.py` prints the calibration table, author excluded. It is also the only
measure of ADR 0023's open question: whether problems the site chose, well
above a visitor's rating, really are as hard as the audit suggests. It
starts counting the day the disk is attached (ADR 0017).

## 10. Milestones

| Version | Does | Target |
|---|---|---|
| v0.1 | Enter a handle, see your submissions. Deployed. | end Aug |
| v0.2 | Background job with a progress page; caching. Design tokens and base stylesheet — see §7.1 | early Sep |
| v0.3 | Bulk collection into `dataset.db`, on the author's machine: 4000 users stratified by rating, with histories and rating changes — rate limited, resumable | mid Sep |
| v0.4 | Per-topic solve counts; rating-only baseline recommender; topic-breakdown chart. **Done 09-17**, except React taking the chart over — moved behind the model | late Sep |
| v0.5 | Evaluation harness; the baseline number written down. **Done 09-18** (ADR 0013) | early Oct |
| v0.6 | First real model, scored against the baseline; `/how`. **Done 09-19**: model 09-18, §9's first criterion met (ADR 0014), improved the same day (ADR 0015); `collect.py refresh`; `/how` 09-19 | late Oct |
| v0.7 | Nightly re-sync, logging, error handling, tests; `/privacy`; visit counting for §9, on storage that survives restarts. **Done 09-26**: visits and `/privacy` (ADR 0017), the queue (ADR 0018), the checks in the repository (ADR 0019), the upkeep thread (ADR 0020), too hard / too easy (ADR 0021), errors and logs (ADR 0022). Two things carried, each by decision: the paid disk is bought before the first stranger arrives, not before then (ADR 0017), and component tests arrive with the first React component rather than before it (ADR 0011, amended) | early Nov |
| v0.8 | Design polish pass and unhandled states — see §7.1. **Per-topic recommendations**, moved here from §11 on 2026-09-26: the topic chart as the first React component (ADR 0025). **Practice plans**, added 2026-09-27: the five stay until they are done, with a history (ADR 0026). *Unhandled states: audited 2026-10-01, every unusual state rendered and read; seven small things fixed (devlog).* *Design: the card table is live as the current direction, not settled (§12).* *2026-10-11: the ridge chosen to replace it (ADR 0031), landing page due live 10-18.* *11-07: four other directions explored and turned down; the ridge stays; tool pages next.* | early Nov |
| **v1.0** | **First public release** | **mid Nov** |
| — | Users, feedback, USACO contest season | Dec–Feb |
| v2.0 | See §11 | spring |

Dates assume 10–15 hours a week and include no slack. They will slip.

*Reordered 2026-09-18.* The author put the model's accuracy first, as the
foundation the recommender stands on, so v0.5's harness and v0.6's model were
built before the React work v0.4 still owed. That follows this document's own
priorities — §7.1 says that if the budget overruns, design stops, not §9 — and
the React island (ADR 0008) now arrives with the chart's interactive version
rather than before it.

*Settled 2026-09-22, before any v0.7 code was written.* The three shapes that
milestone could have taken are decided: visit records live in `nextcf.db` on a
paid disk, bought at launch (ADR 0017); syncs run one at a time behind a queue
the progress page can count (ADR 0018); and the tests are the checks that
already exist, moved into the repository (ADR 0019).

## 11. v1.5 and v2.0 candidates

Recorded so they can be refused now and reconsidered later with real usage
data. **None of these are v1.0.** Anything here that gets built early comes
out of the time budget for §9, which is the point of the project.

### Signing in with Codeforces — v1.5

Asked for on 2026-09-27, after comparing the incumbent. It would make a
visitor's plans and targets theirs alone. Today anybody who types a handle
can press its buttons, which ADR 0021 accepted because there are no
accounts. It would also let a returning visitor be recognised on any device,
not only the browser that remembers them.

How, when it comes: prove the handle by a Codeforces submission, a
compilation error sent to a named problem within a minute and read back
through the API. That is the incumbent's method, and it stores no password.
The alternatives were weighed the same day. Email and password prove
nothing about the handle and need a mail service. Google or GitHub sign-in
proves nothing about the handle either, and Google is unreliable from
mainland China (§7.1).

What it costs, so it is not underestimated: a session (a token the browser
keeps so the server knows it is you), a sessions table, signing out, CSRF
protection on every form that changes something (so another site cannot
submit one in your name), the verification flow and its API requests, and a
/privacy rewritten around a second cookie. Roughly two full days, and
security-sensitive throughout. Built with the pet system, which needs it
for the same reason.

### Pet nurturing system — v1.5, spring

Solving a recommended problem earns coins. Coins buy pixel-art pets, which
have growth stages and are raised over time.

Why it is worth doing rather than dismissing:

- **It targets the weakest success criterion.** Good recommendations do not
  cause return visits — a good recommendation makes the user leave for
  Codeforces. Retention needs a separate mechanism, and gamification is the
  one that demonstrably works (Forest, Duolingo, Habitica).
- **It is a genuine differentiator.** The incumbent is a clean, serious tool.
  This is a different product rather than a worse copy, and the audience is
  largely teenagers who play games.
- **It produces a better experiment than the 70% test.** "Does gamification
  increase problems solved per week?" has a larger effect, appears within
  weeks rather than months, and is measurable from data already collected.

Design decisions already made:

- **Reward scales with difficulty**, specifically `coins ∝ 1 − P(solve)` using
  this project's own model. Otherwise users farm 800-rated problems. This also
  makes the economy depend on the probabilities being well calibrated, which
  ties the feature to §9 rather than bolting it on.
- **Shop before chests.** A shop where coins buy a chosen pet is far simpler —
  no rarity balancing — and avoids frustration. Random chests retain better
  because variable-ratio reward is strongly habit-forming, which is also a
  reason to be careful with an audience of teenagers. Add chests only after
  the shop proves people care.

Why it is not v1.0:

1. **It requires accounts.** A collection tied to a typeable handle is broken;
   anyone could spend anyone's coins. Verification without passwords is
   possible — the incumbent has users submit a deliberate compilation error
   within 60 seconds to prove handle ownership — but sessions and ownership
   are still real work, and §5 currently excludes accounts.
2. **Timing.** v1.0 is already mid-November. Adding this pushes into January
   and collides with USACO contest season, which the calendar exists to avoid.
3. **Dependency.** Gamification amplifies a working product and cannot rescue
   a broken one. If the recommendations are poor, rewards feel manipulative.
   The model has to be good first.

Known risk: art, animation and game feel have no natural stopping point, and
this is more enjoyable to build than debugging a likelihood function. It needs
a fixed slot, not an open-ended one.

### Per-topic recommendations — moved to v0.8

*Moved into v0.8 on 2026-09-26 by the author, with the spec changed first
as §5 requires; the design is ADR 0025.* What made it worth moving: the
audit of that day found the 38-row topic table was information nobody could
act on, and the only thing a visitor could steer was difficulty. Choosing a
topic answers both.

What it is and is not. A visitor **chooses** a topic; the page never
**recommends** one. "You are weak at trees" is the claim ADR 0014 measured at
+0.0002 and §3 refuses to make, and picking a topic for somebody would be
making it.

Pick a topic, get problems in that topic near the target probability. The
model already predicts per problem, so this is a filter over the same numbers.
The cost is the page, and the question of what happens when a topic has too
few unsolved problems near the target. Proposed 2026-09-13 as where the 3D
balloon interaction (§12) would lead.

### Knowledge tracing

v1.0 models a user as a snapshot: "weak at DP." Knowledge tracing models the
*trajectory*: weak at DP in June, solved eight DP problems in July, moderate
now, decaying by October without practice.

The standard approach (Bayesian Knowledge Tracing) treats each skill as a
hidden on/off state with four probabilities — learn, forget, guess, slip — and
updates the belief after every attempt. This is what makes the "you forgot
segment trees" idea in §3 actually work, and it is what makes spaced
repetition possible.

Needs: submission timestamps (already stored) and enough per-user history.

### Bandits (explore vs exploit)

v1.0 always recommends what the model currently thinks is right. But the model
is most uncertain about topics the user has never attempted — and those are
exactly where a hidden weakness might be.

That trade-off is the multi-armed bandit problem: exploit what you believe, or
explore what you don't know. Standard approaches are ε-greedy, UCB (favour
options you are uncertain about), and Thompson sampling.

Directly useful here, because a recommender that only suggests familiar topics
will never discover a gap.

### The 70% experiment

Assumption 1 is a guess. With enough users, randomly assign target
probabilities of 0.60 / 0.70 / 0.80 and measure who improves fastest — an A/B
test, where randomisation is what makes the result causal rather than
correlational.

Needs far more users than v1.0 will have. Attempting it at n=20 produces a
number that means nothing. Calibration (§9) is the version that works at small
scale and should come first.

### Spaced repetition

Schedule revisits of topics the knowledge-tracing model says have decayed.
Depends on knowledge tracing existing first.

### USACO problem ratings

USACO publishes no submission data, so ratings would have to come from users
self-reporting solves. Needs a user base first, which is why it is not v1.0.

## 12. Open questions

- **Does a utility-class framework ever become worth it?** Settled for now as
  no — the styling system is the tokens in `static/style.css`, and React brings
  none of its own (ADR 0008, amended 2026-09-15). The reason is proportion
  rather than taste: React carries a small minority of this site's markup, so
  adding Tailwind would mean two ways of writing styles in one codebase instead
  of one. The trigger to recompute that is React carrying the *majority* of the
  markup, which the pet system at v1.5 (§11) would cause. Not before then, and
  not without an ADR. A component library such as shadcn/ui is a separate and
  weaker case, because it ships an appearance and §7.1 forbids a templated one.
- **Final design direction.** Asked 09-12; the working answer since 09-29
  is the card table (ADR 0029), which replaced terminal (ADR 0006) on the
  live site. **It is the current direction, not a settled one:** on 09-30
  the author said the theme is not decided. How it got here: two rounds of
  landing directions (09-13) and five more drawn side by side (09-28: the
  ladder, balloons, rank balloons, a one-row scoreboard, a forecast) were
  all judged not creative, a site nobody would stop for. The card table
  came from asking what this audience already plays with. Rank colours are
  a rarity scale, so a problem is a card framed in its rating's colour,
  and a plan is a pack of five. The prototype was the author's favourite,
  and navy was kept after six table colours were tried. The review of 09-28
  had found two constraints, and the card table meets both. The claims
  about weak topics and the 70% target were not carried over. The one
  accent became two colours, gold for acting and green for accepted. What
  it has not been tested on is the tool: the results page, read in a hurry
  on a phone, still has the old layout. A mock-up of that page in the card
  table is the next input to the decision, not a commitment to it.
  *09-30:* five versions of that mock-up were drawn, and the author liked
  none of them. They intend to replace the whole theme later. Until then the
  card table stays live as it is: the landing page as built, and the results
  page in its current layout on the card table's tokens. The checklist
  ("What a good page is", §7.1) does not depend on the theme and applies to
  whatever replaces it.
  *10-04:* the author decided the theme is replaced **before** the public
  release, not after, and named a reference: the sites in GSAP's showcase,
  the studio and portfolio sites built with it. What is asked of the new
  theme, in the author's words: creative, more interaction, the main thing
  standing out, and a visitor understanding what the site does the moment
  they see it. `docs/design-brief.md` turns that into 27 checkable
  characteristics, what is and is not taken from the reference, and the
  order of work; it is a draft until the author
  approves it, and four decisions in it are the author's to make first.
  *10-11:* **answered: the ridge (ADR 0031).** Two directions were built as
  working pages; the author chose the yellow field over the blue stair,
  and sentence case over capitals for the headline. The tool pages are
  not settled: a pale ground was chosen and withdrawn the same day, and a
  loud redraw was rejected that night (ADR 0031's amendment). Due live by
  10-18. *10-12:* the landing page is built, checked and live, six days
  inside the week. The tool pages are not, and their ground is not chosen.
  *11-07:* white was chosen on 10-17, then paused while four other
  directions for the whole site were built and turned down; the ridge
  stays, and the tool pages are next, on white.
  Still owed:
  the brief's five-second test on two or three Codeforces users, which was
  meant to come before the choice. *11-16:* its people, its questions and
  what counts as passing are written down before it is run, in
  `docs/five-second-test.md`. *12-28:* a page that gives it to people found
  online, `static/five/`, is built; nobody has taken it yet. *12-29:* it
  shows the whole results page and keeps each answer itself (ADR 0033).
  The first post went up the same day, so answers count until 2027-01-05.
  *12-30:* 20 strangers finished it in one night and **no question passes**.
  The results page is read as a profile, not as five problems to do (1 of
  20 right); the landing page's purpose is caught by 5 of 20. The same day
  both pages were changed for it (amendments of that date to ADR 0031 and
  ADR 0026): the five first at every width, the chance explained above them,
  "solved" on every row, and "your handle" where "tourist" stood. Still
  owed: the changed pages in front of new people, after 2027-01-05.
- **Should the results page ask Codeforces by itself?** Raised 2026-10-11,
  when the author looked for a "solved" button and found none. Solved is
  read from the history (ADR 0026) and a history counts as fresh for ten
  minutes, so somebody who solves a problem in eight and comes back sees no
  tick until they press a button. The button is renamed and moved under the
  five with the ridge (ADR 0031): *done 10-14*, as "Check what I solved",
  and a press on one topic's five comes back to that topic. *Answered
  10-15* (ADR 0018's amendment of that date): the page starts that check
  itself when the visitor returns to its tab, at most once a minute for a
  handle -- the server keeps the same minute -- and ticks the five in place,
  without a reload. Same cost as a press: one sync, two requests.
- **3D balloons as the landing page's visual idea?** Proposed 2026-09-13: one 3D
  balloon per topic in the centre; clicking one makes it rise with the camera
  following, into that topic's recommendations. Material quality (light,
  reflection, latex or foil) is part of the requirement. To settle first:
  (1) the landing page does not know a visitor's topics until a handle is
  synced, so balloons before the input can only be generic topics;
  (2) per-topic recommendations are not a v1.0 page (§4.1, §11);
  (3) a camera flight on every visit costs the returning visitor §4.1
  protects, and the tool pages are meant to stay calm (§7.1).
  Three ways to build it, at very different cost: real-time 3D in the browser,
  3D rendered offline and played back as video or frames, or a no-code 3D tool
  with its own runtime. Real-time is the route for the prototype, written with
  React Three Fiber inside the React build (ADR 0008); an offline render is
  still where layer 2's still image comes from (§7.1). Whether balloons ship
  at all is decided at v0.8, after a prototype with a fixed time limit shows
  whether the material quality is reachable inside the budget.
  *Since 2026-09-29 the landing page's visual idea is the card table (ADR
  0029).* Balloons would now have to fit beside it or replace it; no
  prototype has been built.

### Answered

- **What happens when a sync job is interrupted mid-user?** *(asked 08-11,
  answered 09-07, at v0.2 as scheduled.)* One transaction per user: the whole
  history is fetched, then written and `last_synced` set in a single
  transaction, so an interruption leaves the database exactly as it was. The
  original framing of the question was subtly wrong. Partial data is not worse
  than none — partial data *indistinguishable from complete data* is, because
  every later reader believes it. Making completeness explicit is the fix, and
  once it is explicit, partial data is strictly better than none. See
  `docs/decisions/0004-sync-interruption.md`.
- **Which program may clean up orphaned jobs?** *(asked 09-11, answered 09-13,
  at v0.3 as scheduled.)* Only the web app. The cleanup is correct only when run
  by the program that starts jobs, at the moment it starts, and the web app is
  the only program that starts syncs. It moved out of `init_db()`, which every
  program calls, into `fail_orphaned_jobs()`, which only `web.py` calls. The
  problem was already reachable, not hypothetical: `sync.py` run by hand called
  `init_db()` and failed any sync the web app had running. `collect.py` writes
  no job rows, and the scheduler runs inside the web app. The alternative — a
  heartbeat that any program could check — was rejected as machinery for a
  problem with one program. See
  `docs/decisions/0007-dataset-file-and-job-cleanup.md`.
- **SQLite persistence in production.** *(a known risk since 08-11, due at v0.2,
  answered 09-13.)* The server's database is a cache that is allowed to vanish;
  the training set lives in `dataset.db` on the author's machine; data that
  exists only on the server waits for v0.7, above. Details in §7.
- **React for the front end?** *(reopened 09-12, due at v0.4, answered 09-13.)*
  Option (b): React components for the interactive parts, mounted into pages
  Flask still renders; not (a), plain JavaScript, and not (c), React for
  everything. The results page is expected to grow pieces that change each
  other — tables, the topic chart, a probability control — and the pet system
  follows at v1.5. (a) would have worked until the first of those, and adding
  (b) then would have been additive rather than a rewrite; the author chose to
  set it up once, before the first interactive component, rather than switch
  in the middle of building one. See `docs/decisions/0008-react-islands.md`.
- **One problem, two ids.** *(asked 09-11, answered 09-15, at v0.4 as
  scheduled.)* A stored `problem_aliases` table, built from rows already held:
  same name, same rating, exactly one problemset candidate. 1,527 of the 1,680
  unlisted contest ids, 91%. A second, independent method — clustering contests
  by when their in-contest submissions happened, then matching names inside a
  cluster — agreed with it on all 1,239 ids where both fire, and is kept as a
  check rather than shipped. The question turned out to have a second half
  nobody had looked for: Codeforces tags the two copies of a shared problem
  differently, so per-topic counts were division-dependent before this. They now
  read the canonical problem's tags. Two things had to be fixed to make any of
  it possible — the database did not record which ids are in the problemset, and
  the web app never fetched the problemset at all. See
  `docs/decisions/0010-one-problem-many-ids.md`.
- **How does the React bundle get built, and tested?** *(asked 09-13, answered
  09-15, at v0.4 as scheduled.)* Built by Vite on the author's machine, with the
  built file committed; Render never runs Node. A check hashes the component
  sources at build time and fails when the working tree disagrees, which is what
  makes committing generated code safe. Building on the host was rejected mainly
  because a build failure would take the whole site down, on top of the cold
  start ADR 0003 already accepted. Component tests are Vitest, and arrive
  in the same change as the first component -- moved from v0.7 on 09-26,
  when v0.7 finished with no component to test. See
  `docs/decisions/0011-bundle-built-locally.md`.
- **What counts as "solved"?** *(asked 08-11, due at v0.5, arrived at v0.4,
  answered 09-18.)* **The first submission being accepted.** "Eventually
  accepted" runs from 82% to 99% across the whole rating range -- people keep
  going until a problem falls -- so it can be neither predicted usefully nor
  recommended from, and a 70% target does not exist on it. The recommender aims
  at a **50%** first-try accept: about 200 points above the user under the
  baseline, where ordinary advice puts practice; solved eventually about 93% of
  the time; and the attempt that tells the model most about the person making
  it. The topic breakdown still counts any accepted submission, because it
  answers a different question -- what someone has done, not what the model
  should have predicted. ADR 0012, ADR 0013. *(Since 2026-12-31 the chance also
  counts people who never submit, and the aim is 40%: ADR 0034.)*
- **How is the data split into what the model learns from and what it is
  tested on?** *(asked 08-11, answered 09-18, at v0.5 as scheduled.)* By date,
  one cutoff for everybody: train before 2025-07-01, validation to the end of
  2025 for every choice, test from 2026-01-01, scored once. The unit is the
  first attempt per (user, canonical problem). A random split was measured to
  flatter a model by more than a point of calibration, because the error drifts
  by year. A user's own terms are refitted month by month from their past
  only, the way the website does it. ADR 0013.
- **How does what the model learned reach the server?** *(asked 09-13, due at
  v0.6, answered 09-18.)* As `topic_model.json`: the crowd's part of the model,
  keyed by tag name and problem id, 244 KB, committed, refitted monthly. A
  visitor's own part is never stored; it is fitted from their history on each
  visit. Answered for this model, not for any model -- one too large for a
  repository would reopen it. ADR 0014.
- **What happens to gym submissions?** *(asked 09-15, answered 09-18, at v0.5
  as scheduled.)* Excluded from section 9, and said so: gym problems have no
  rating, so the baseline cannot score them, and they are never recommended.
  Whether they say something about a user is a question for a later model.
  ADR 0013.
- **Cold start: what is shown to somebody with three submissions?** *(asked
  08-11, due at v0.6, answered there in two halves, 09-18 and 09-19.)* Nothing
  special. Somebody with a few rated attempts is folded in like anybody else,
  and the regularisation does the right thing on its own: with little evidence
  their own terms stay near zero, so they are predicted as an average user at
  their rating, level and experience, on problems whose difficulty the crowd
  has measured. The other half of the question — a visitor who has never been
  in a rated contest, and so has neither the gap nor the level the model is
  built on — is served from a starting rating of **1000**, chosen on the
  attempts people made before their first rated contest and moved from there by
  their own practice. 1400, what Codeforces itself computes a new account from,
  made the model too hopeful about them. ADR 0014, ADR 0016.
- **Where do visit records live?** *(asked 09-13, answered 09-22, at v0.7 as
  scheduled.)* In `nextcf.db`, which stays one SQLite file and gains a
  `visits` table; before the first stranger arrives the service becomes a
  Starter instance with a 1 GB persistent disk and the file moves onto it,
  $7.25 a month. A visit carries the handle looked up and a random id from a
  first-party cookie, and nothing else about the visitor. The free hosted
  databases were priced on 2026-09-22: two are ruled out by their own terms —
  Render's free Postgres expires 30 days after it is created, a free Supabase
  project pauses after a week without activity — and the rest lose because the
  web app would still sleep, which leaves the nightly re-sync with no process
  to run in and a returning visitor's rows wiped several times a day. ADR
  0017.
- **What does the tenth visitor in a queue see?** *(asked 09-13, answered
  09-22, at v0.7 as scheduled.)* A position, an estimate and a countdown that
  moves, while syncs run **one at a time** in the order they arrived — option
  (a), which had never been chosen because interleaving is simply what one
  thread per sync and one shared limiter produce. It was right while syncs
  paged a thousand submissions at a time and jobs differed in size; since
  09-13 every job is two requests. One at a time leaves the last visitor's 40
  seconds untouched, cuts the average from 31 to 22 and the first visitor from
  22 to 4, and it is what makes a position quotable at all: under interleaving
  everybody is tenth. A returning visitor whose rows are still stored sees
  them at once while a fresh sync runs behind the page — option (c), which
  depends on the disk above. What that page shows is a line under the
  timestamp: re-syncing, how many syncs are ahead of it, and about how
  long, counting down and asking `/progress/<job>/status` for the line
  again until it says the fresh numbers are ready. When no sync is running
  the same place holds a button, because a page can be out of date in fact
  while the clock still calls it fresh. ADR 0018 and its three amendments.
