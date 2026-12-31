# NextCF

**<https://nextcf.onrender.com>**

Tells a competitive programmer which Codeforces problem to solve next.

You enter your Codeforces handle. It reads your public submission history,
shows how you do in each topic, and recommends five problems where your first
submission has about an even chance of being accepted — hard enough to teach
you something, and chosen from a model that is measured, not guessed.

---

## Status: v0.8 in progress — on its paid disk, ready for strangers

| | |
|---|---|
| Works now | Enter a handle; the history is fetched in the background, then shown with a breakdown by topic and five recommended problems — overall, or in any one topic ([ADR 0025](docs/decisions/0025-problems-by-topic.md)) |
| Practice plans | The five are kept as a plan until you ask for the next: a solve is ticked from your history, "too hard", "too easy" or "skip" marks a problem, one tap undoes a mark, and past plans are listed ([ADR 0026](docs/decisions/0026-practice-plans.md), [ADR 0028](docs/decisions/0028-skip-and-undo.md)) |
| Difficulty that adapts | When a plan ends, its "too hard" and "too easy" move where the next five aim — a small step first, larger while you keep pressing the same way, smaller when you turn back ([ADR 0027](docs/decisions/0027-target-staircase.md)) |
| Looks like | The landing page is the ridge: every problem that can be recommended is a dot in a field, a ridge stands where rating alone gives the chance the five aim at, and the field's front edge is a rating axis to hold, which re-picks five real problems as it moves ([ADR 0031](docs/decisions/0031-the-ridge.md)). The other pages are the same design at low volume: ink on white, yellow only where you are asked to act, and under the five the same field with the five standing in it |
| Remembers you | The browser keeps the last handle typed into the box, and the landing page offers to continue as it; no accounts |
| Built to be used at once by many | Syncs run one at a time, and a waiting visitor sees their place in the queue and a countdown; a returning visitor sees their page at once while it refreshes behind them ([ADR 0018](docs/decisions/0018-one-sync-at-a-time.md)) |
| Built to be left running | A background thread keeps the problem list current and refreshes recent visitors when nobody is waiting ([ADR 0020](docs/decisions/0020-the-upkeep-thread.md)); every failure answers with a status code for its cause, on the site's own page, and is logged without the handle it was about ([ADR 0022](docs/decisions/0022-errors-and-logs.md)) |
| The model | Two chances multiplied: getting as far as submitting, learned from everybody who entered a contest ([ADR 0034](docs/decisions/0034-the-chance-has-two-factors.md)), and that first submission being accepted. The second is a logistic model learned from 4,000 other users: the problem's own record, its topics, the user's rating, their recent practice — [ADR 0014](docs/decisions/0014-topic-model.md), [ADR 0015](docs/decisions/0015-practice-history-and-computed-rating.md) |
| Measured | The second chance: log loss on the first attempts of 2026, which no model was fitted on: **0.5934** against a rating-only baseline's 0.6535, lower in every rating band ([spec §9](docs/spec.md)) |
| Collected (v0.3) | A dataset of 4000 users stratified by rating: 3.9 million submissions and every rating change, refreshed monthly |
| Counted | Visits, for the "50 people used it, 20 came back" test in spec §9 — a handle, a random cookie id, and the `?from=` tag on the link followed, so each post's visitors can be told apart; nothing else. What is kept is on [`/privacy`](https://nextcf.onrender.com/privacy) ([ADR 0017](docs/decisions/0017-visit-records-and-a-paid-instance.md)) |
| Before v1.0 | The five-second test on two or three Codeforces users who have never seen the site, written down before it is run ([`docs/five-second-test.md`](docs/five-second-test.md)) and given by a page of its own (`static/five/`) |
| Target for v1.0 | Was mid-November 2026, and missed; the new date is not set yet |

Hosted on a paid instance with a 1 GB disk since 2026-12-29, so it no longer
sleeps when idle, and the database is on storage that is kept across restarts
([ADR 0017](docs/decisions/0017-visit-records-and-a-paid-instance.md)). It ran
on a free one until then; why is in
[`docs/decisions/0003-hosting.md`](docs/decisions/0003-hosting.md).

Full plan in [`docs/spec.md`](docs/spec.md); what has actually been tried and
broken is in [`docs/devlog.md`](docs/devlog.md).

## Why this exists

Codeforces lets you filter the problemset by rating, but that rating is the
average difficulty across everybody — not the difficulty for *you*. It doesn't
know you are fine at greedy and weak at trees. Static problem "ladders" have the
same issue: one list for everyone.

Other Codeforces recommenders do exist, and some are good. What none of them
publish is **evidence that their recommendations beat simply sorting the
problemset by rating.**

That measurement is the point of this project, not an appendix to it. v1.0 is
not done until the model scores a lower log loss than a rating-only baseline on
held-out submissions and **that number is written down publicly**. It now is —
see [spec §9](docs/spec.md), and [ADR 0013](docs/decisions/0013-evaluation-protocol.md)
for how it was measured so that it could not flatter itself.

## Running it locally

The deployed copy is at <https://nextcf.onrender.com>. To run your own,
Python 3.14.

```bash
py -3.14 -m venv .venv
```

```bash
.venv\Scripts\python.exe -m pip install -r requirements.txt
```

```bash
.venv\Scripts\python.exe web.py
```

Then open <http://127.0.0.1:5000> and enter a handle. An unknown handle gets an
explanation and a way to retry, not a stack trace.

The same fetch also runs from the command line:

```bash
.venv\Scripts\python.exe api_client.py tourist
```

Output:

```
tourist: 100 submissions

RATING  VERDICT                 PROBLEM
 3000  OK                      NPC Challenge
 2800  OK                      Familiar?
 2300  OK                      Tom and Jerry
 1700  OK                      Construct an Array (Easy Version)
```

The handle is optional and defaults to `tourist`. An unknown handle prints an
explanation rather than a stack trace.

> On Windows, use `py -3.14` rather than bare `py`. The launcher defaults to the
> free-threaded build (`3.14t`), which does not reliably have prebuilt packages.
> The model itself needs none: it is plain Python.

## Layout

```
web.py               routes and pages
templates/           the HTML, rendered by Jinja
api_client.py        Codeforces API access
db.py                the database: opening it, creating it, and every query
sync.py              fetches one user's history in the background, one at a time
scheduler.py         keeps the problem list current, and refreshes recent visitors
logs.py              how the running site writes its log — see docs/decisions/0022-errors-and-logs.md
collect.py           draws, collects and refreshes the 4000-user dataset — see docs/decisions/0009-dataset-sample.md
model.py             the rating-only baseline and the topic model; fits a visitor into it
evaluate.py          the evaluation harness behind spec §9's number — see docs/decisions/0013-evaluation-protocol.md
baseline.json        the baseline's two fitted numbers
topic_model.json     the topic model's crowd part, refitted monthly
reach.py             the first factor of the chance: getting as far as submitting
reach_model.json     what it fitted, refitted monthly
support.json         who attempted each problem, by rating: what may be offered — see docs/decisions/0023-guard-rails-on-what-is-offered.md
static/style.css     the whole design system — see docs/decisions/0031-the-ridge.md
static/fonts/        Sofia Sans, Sofia Sans Extra Condensed and IBM Plex Mono, served from this site, each with its licence
static/app/          the built topic chart component, committed — see docs/decisions/0011-bundle-built-locally.md
frontend/            its React source, and the Vite build that makes static/app/ — see docs/decisions/0025-problems-by-topic.md
schema.sql           the tables and the view — see docs/spec.md §6
serve.py             production entry point — see docs/decisions/0003-hosting.md
requirements.txt     direct dependencies
.python-version      pins the Python version for the host
tests/               the checks, and the runner for them — see docs/decisions/0019-checks-into-the-repository.md
docs/spec.md         what is being built, and what is deliberately excluded
docs/devlog.md       dated entries: what was tried, what broke, what was learned
docs/decisions/      one short file per significant technical decision (ADRs)
```

### Collecting the dataset

Runs on your own machine, into `dataset.db`, never on the server. Draw once,
then run until done — a full run is about four and a half hours, and it resumes
where it stopped:

```bash
.venv\Scripts\python.exe collect.py draw
```

```bash
.venv\Scripts\python.exe collect.py run
```

```bash
.venv\Scripts\python.exe collect.py status
```

Do not use the local site while it runs: each program keeps its own
two-second pace, and together they would go twice as fast as Codeforces allows.

Once a month the same users are fetched again and the model refitted, so it
knows the problems released since — about four and a half hours, resumable,
then about forty minutes of fitting:

```bash
.venv\Scripts\python.exe collect.py refresh
```

```bash
.venv\Scripts\python.exe model.py fit-topic
```

## Tests

About 500 checks in 26 scripts. Each one tests a claim by making the failure happen:
a constraint is proved by violating it, a data leak by changing a later result
and demanding that the earlier prediction does not move by a single bit.

```bash
.venv\Scripts\python.exe tests/run.py
```

That is everything that needs nothing outside this repository — about a minute and a half.
Three of the checks have a second half that reads `dataset.db`, the 680 MB
collection that lives only on the author's machine, and they skip it unless it
is asked for:

```bash
.venv\Scripts\python.exe tests/run.py --dataset
```

The topic chart component has its own tests, run by Vitest in `frontend/`;
`tests/run.py` runs them too when the packages are installed, and says it
skipped them when they are not. To install them, and to rebuild the bundle
after changing a component (a check fails until you do):

```bash
cd frontend && npm ci && npm run build
```

`tests/check_mirrors.py` and `tests/check_problem_ids.py` are diagnostics
rather than tests: they call the Codeforces API and print a report instead of
passing or failing, and no test run touches the network. How the suite is
shaped, and why it is not a framework, is in
[ADR 0019](docs/decisions/0019-checks-into-the-repository.md).

## Stack

Python 3.14, Flask, SQLite, hand-written CSS; the model is plain Python, with
no numerical libraries. Pages are rendered by Flask and work without
JavaScript; the one interactive part, the topic chart, is a React component
mounted onto the page Flask drew ([ADR 0008](docs/decisions/0008-react-islands.md),
[ADR 0025](docs/decisions/0025-problems-by-topic.md)). Vite builds it on the
author's machine and the built file is committed, so the host never runs Node
([ADR 0011](docs/decisions/0011-bundle-built-locally.md)). Reasoning, and the list of things explicitly rejected, is in
[spec §7](docs/spec.md).

## Notes

- This site never runs, judges or sandboxes anybody's code. It reads outcomes
  from the public Codeforces API.
- Training data comes from strangers' public submission histories, collected
  into a separate file offline and never stored on the server. A visitor's own
  history is used only to locate them inside a model learned from the crowd.
- There are no accounts and no passwords. A handle is the only identity.

## Author

Leo Ma. This is a learning project, built in the open, mistakes included.
