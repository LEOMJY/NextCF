# Development log

Dated entries: what was tried, what broke, what was learned. Newest at the
bottom.

---

## 2026-08-11 — Picked the project

Spent about a week deciding what to build instead of building. Worth writing
down why, because most of the value was in the rejections.

### What got rejected, and why

**Anything needing permission from the school.** An intramural league
scheduler, a course-selection planner, a club-conflict optimiser. All died the
same death: my school's schedules are fixed by administration and students
have no say, so there is no decision for software to support. Four ideas, one
cause. The lesson is that a project whose value depends on an adult saying yes
is not a project I control.

**A self-hosted judge with diagnostics.** Rejected on taste. The interesting
part was the algorithms — shrinking a failing test case to its smallest form,
estimating a solution's complexity empirically — but the bulk of the work is
sandboxing untrusted C++, Docker, and Linux operations, which I do not want to
spend a winter on.

**Mesh-to-papercraft unfolder.** Killed by thirty minutes of searching.
Blender already ships a Paper Model export add-on, papercraft-maker.com
exists, and polyzamboni has 10,000+ downloads against a 17,000-member
subreddit. I would have been the fourth entrant with no differentiator.

**Minecraft voxeliser.** Several converters already exist, and "I want my
model in Minecraft" is a want, not a problem.

### The origami one, which nearly won

The idea: take a 3D model, extract its structure automatically as a tree —
four legs, tail, neck, body — and generate a box-pleated origami base with
flaps matching that tree. Essentially TreeMaker, except the stick figure comes
from the model instead of being drawn by hand.

I liked this more than anything else and it survived five rounds of culling.
What killed it was looking at the actual tools:

- **TreeMaker** (Lang): you draw the tree, it packs circles and rivers.
- **Box Pleating Studio** (Tsai): you place the flaps, it generates the CP,
  including stretch gadgets. Its own manual says it exists "to help origami
  designers to blueprint their models" — the designer decides.
- **ExplOri 22.5**: you draw the tree, it searches a database of 22.5° crease
  patterns and ranks matches. Also generates reference-point folding
  sequences.
- **Origamizer** (Tachi/Demaine): reproduces a surface exactly, and the output
  is famously impractical to fold.

Three independent tools, three different folding systems, all taking a
hand-drawn tree as input. Nobody automates mesh → tree, so the gap is real —
but the reason nobody does it is visible in ExplOri's editor: drawing a
sixteen-node tree takes about three minutes. I would have spent four months
automating a three-minute task.

Posted on r/origami to check. Top reply pointed at Origamizer, which does not
do what I want, but the fact that a knowledgeable person's first instinct was
"that already exists" is its own signal — I would have spent the project's
life explaining the difference. Another commenter said the *opposite* tool
would be more useful: read a crease pattern, produce a folding sequence.
That is a real and much bigger pain, and also an open research problem. Noted
for later, not attempted now.

Broader lesson: computational geometry for fabrication is a mature research
field. Every problem I found interesting had a professor attached to it. That
is why I kept finding them interesting, and why I cannot win there in three
months.

### What I chose

A recommender for USACO students, built on Codeforces data. Spec is in
`docs/spec.md`.

It survives the tests that killed everything else: I am the user, so nobody's
permission is needed; the audience is reachable through channels I am already
part of; and the result is measurable without needing users at all, by
comparing the model against a rating-only baseline on held-out data.

Its weakness is originality — recommenders exist. The differentiator has to be
that I actually measure whether mine beats the obvious baseline, which nobody
competing appears to have published. If I skip that measurement, this is just
a website.

### Stack

Python, Flask, SQLite, deployed on Railway or Render. Reasoning in the spec.
Chosen for smallest number of new concepts between now and something running,
not for capability.

### Next

Build v0.1: enter a handle, see your submissions, deployed. Seven tasks,
starting with installing Python and getting a page to say hello.

---

## 2026-08-12 — Competitor found; architecture and scope revised

### CF Recommender exists and is mature

Found `cfrecommender.vercel.app` after about six minutes of searching. It does
the whole pipeline I had planned: reads your history, diagnoses weak topics,
calibrates difficulty, outputs a practice queue with solve-probability
estimates. Its Codeforces blog post has +82 and 43 comments, thirteen months
of iteration, and an "overwhelming response from users worldwide."

I am not going to out-feature that as a fourth entrant. What matters is what
the comments on that blog post say:

- The author states plainly that formulating a good weak-topic heuristic is
  what he struggled with, and that a user's suggested fix — accepted-to-
  submission ratio per topic — broke down for higher-rated users.
- A user diagnosed a concrete failure: they avoid DP, so they have few DP
  submissions, so the tool reports DP as a *strength*. Low attempt count read
  as high skill.
- The same user raised tag attribution: solving a problem tagged both `dp` and
  `greedy` using greedy still counts as DP evidence.
- In thirteen months nobody has published a single number showing the
  recommendations beat sorting by rating.

So the project narrowed. It is no longer "build a recommender." It is
**estimate per-topic skill properly and prove it works** — the piece the
incumbent publicly says is hard, with named failure modes to target.

Also relevant: I have 0 Codeforces submissions. I am not currently my own
user, which was this idea's biggest advantage. Fixing that by actually
practising on Codeforces starting now, which I need for Gold anyway.

### Audience widened

Switched from "USACO students" to Codeforces users generally. The tool
requires a Codeforces handle and many USACO students do not have one — an
audience that cannot supply the data the product needs is the wrong audience.
The cost of this is losing one of two differentiators, so measurement is now
the only one.

### Architecture: background jobs, not concurrency

Initial plan had the API fetching done concurrently to speed it up. That was
wrong. Codeforces rate-limits to roughly one request every two seconds, so
2000 users takes about an hour regardless of how many requests are in flight.
The rate limit dominates; concurrency buys nothing and would be complexity for
its own sake.

What the problem does demand: background jobs (an hour-long run cannot happen
inside a web request), resumability (a job that dies at minute 40 must not
restart at zero), rate limiting with backoff, and a nightly scheduler. Added a
`jobs` table and split the code into modules. Milestones extended by roughly
two weeks; v1.0 moves from late October to mid November.

### v2.0 written down rather than built

Knowledge tracing and bandits both belong in this project eventually — the
first makes the "you forgot segment trees" idea real, the second decides when
to recommend an untouched topic instead of a familiar one. Both recorded in
spec §11 and explicitly excluded from v1.0, because anything built there comes
out of the evaluation harness, which is the reason the project exists.

### Name

NextCF.

---

## 2026-08-12 — Pet system considered, scheduled for v1.5

Idea: earn coins by solving recommended problems, spend them on pixel-art pets
with growth stages. Inspired by Forest.

Kept rather than dismissed, for three reasons. Retention is the weakest of the
three v1.0 success criteria, and recommendation quality does not drive it — a
good recommendation makes the user leave for Codeforces. It differentiates
from the incumbent, which is a clean serious tool rather than a game. And it
produces a better experiment than the planned 70% difficulty test, because the
effect is larger and visible within weeks.

The design point that makes it non-trivial: reward has to scale as
`coins ∝ 1 − P(solve)` using this project's own model, or people farm
800-rated problems. That makes the economy depend on the probabilities being
well calibrated, which links the feature to the evaluation work instead of
sitting beside it.

Deferred to v1.5 because it needs user accounts (§5 currently excludes them),
because v1.0 is already at mid-November and this would push it into contest
season, and because gamification amplifies a working product rather than
rescuing a broken one — the model has to be good first.

---

## 2026-08-13 — Python installed; a tooling detour

### Python 3.14.7 is in

First task of v0.1 done. Installed from python.org, all-users
(`C:\Program Files\Python314`), with "Add to PATH" ticked. `pip` 26.2.1,
`sqlite3` 3.50.4 available from the standard library, so the database layer
needs nothing installed.

Pinned the version in spec §7, which previously just said "Python". The
deployed copy will need to match, and hosting platforms want the version
stated explicitly.

### python-lsp-server: attempted, abandoned, removed

Went looking for `python-lsp-server` thinking it was needed. It is a *language
server* — a background program the editor talks to for autocomplete, error
squiggles and go-to-definition, over a shared standard called LSP. The editor
itself is a text box and understands no language; the server does all of it.

The install was attempted and failed partway (see WinError 17 below), then
abandoned once it became clear it was redundant, and the partial install was
removed.

Redundant because VS Code's Python extension already ships **Pylance**, a
language server, and it was already installed here — `ms-python.vscode-pylance`
was in the extension list the whole time. Running two servers on one file means
every error reported twice.

The thing that made this click: C++ has had exactly the same arrangement on
this machine for years, invisibly. `ms-vscode.cpptools` bundles an 18 MB
`cpptools.exe`, which is what produces C++ autocomplete. It is *not* the
compiler — `g++` lives separately in MSYS2 and only runs on build. Two
programs, two independent ways to break, which is why "squiggles everywhere but
it compiles fine" is a real failure mode.

Python's equivalent is split across three extensions rather than one:
`ms-python.python` (finds interpreters and venvs), `ms-python.vscode-pylance`
(the language server), `ms-python.debugpy` (the debugger).

`python-lsp-server` is the right answer only for editors that cannot use
Pylance — Neovim, Helix, Emacs — since Pylance is licensed to Microsoft's build
of VS Code. Revisit only if the editor changes. The switch, if ever needed, is
the `python.languageServer` setting, which accepts `Default | Jedi | Pylance |
None`.

### Open: WinError 17 on pip install --user

`pip install --user` died with `[WinError 17] The system cannot move the file to
a different disk drive` while renaming a file *inside a single directory* under
`AppData\Roaming`. `TEMP` and the target are both on `C:`, so the plain
cross-drive explanation does not hold — something is redirecting that path, most
likely OneDrive folder backup.

Not diagnosed yet, and it is not cosmetic: the same call fails the same way for
`pip install flask`. Resolve before setting up the virtual environment.

### Free-threaded build is the launcher default

`py --list` shows `3.14t` (free-threaded, no GIL) marked as default ahead of
the standard build. Free-threaded is a separate binary target and prebuilt
packages for the scientific stack are not always published for it. Nothing is
broken today, but a virtual environment created from the bare launcher default
could fail to install numpy later, with an error that does not obviously point
at this cause. Recorded as a known risk in spec §7.

### Cleaning up a wrong install

Installed Python 3.13 through winget before settling on 3.14, then removed it
again. Worth recording that `winget uninstall` is not a complete uninstall: it
left empty folders and `HKCU\SOFTWARE\Python` registry keys behind, both of
which had to be cleared by hand. Verified clean afterwards.

### Next

Still v0.1: virtual environment, install Flask, get a page to say hello.

Note: the first script does not need Flask or any third-party package.
`urllib.request` and `json` are both in the standard library, so step one can be
written and run today despite `pip` being broken — fetch one user's submissions
from `user.status` and print them.

---

## 2026-08-12 — Where depth matters, and where it does not

Stopped treating every part of this codebase as equally worth understanding
deeply. Shipping is the priority right now, and the depth-versus-speed
trade-off is better managed per part than enforced across everything.

The line I actually care about: the skill model, the evaluation harness and the
data pipeline are mine to understand, because that is the part of this project
that is not interchangeable, and the part that cannot be debugged without
understanding it. Flask boilerplate, CSS and page layout are delivery
mechanism.

What replaced it is a graduated standard. Boilerplate and CSS get
written and moved past. The API client, rate limiting and background jobs get
read properly, because their failures are silent and specific to this project.
The model, harness and calibration get understood line by line, because a log
loss worse than the baseline cannot be fixed by rewriting the code — that
debugging requires understanding it.

The point is that a single standard applied to both Flask templates and the
evaluation harness treats interchangeable plumbing and the actual contribution
as the same thing, which they are not.

---

## 2026-08-14 — Design promoted to a v1.0 goal

Decided the site must not read as a high-school project, and that the previous
plan — Pico.css plus one design pass at v0.8 — was too weak for that.

My instinct was that this needed "interactive things". That turned out to be
backwards, and it is the useful thing I learned today: **over-animation is a
stronger amateur signal than plainness.** Scroll-triggered entrances, parallax,
particle backgrounds and page transitions read as "someone found a library". The
sites that actually look expensive — Stripe's docs, Linear, Vercel, Tailwind —
are *less* interactive than amateur ones, not more.

What actually causes the amateur read is static and boring to fix: default
fonts, ad-hoc spacing, pure black on pure white, no type hierarchy, and
unhandled states. A Flask traceback when someone mistypes a handle is the
loudest tell of the lot.

So the changes are mostly about restraint, not addition:

- Design tokens move to **v0.1**, not v0.8 — type scale, spacing scale, one
  neutral ramp plus one accent, one typeface, nothing outside the scale.
  Retrofitting spacing across templates later is expensive; polish applied late
  is cheap.
- **Dropped Pico.css** in favour of own CSS. A classless framework gives a floor
  for free but also a recognisable look, and "not templated" is now the goal.
- **Topic-breakdown chart as server-rendered SVG** from Jinja, no chart library,
  promoted to a v0.4 deliverable. It is the one element on the site a template
  cannot produce, and it is the differentiator made visible.
- Three interactive elements total, all justified by the product: that chart,
  the progress page, and the solve probability on each recommendation.
- Everything decorative explicitly out until v1.5.

Written up as `docs/decisions/0001-design-as-a-v1-goal.md` — the first ADR in
this repo, which the definition of done has been asking for since day one.

### The cost, written down so it cannot be quietly forgotten

Budget is roughly 15 hours and it comes out of §9. The tiebreak is stated in
both the spec and the ADR: **if the budget overruns, design stops, not §9.**

§11 already warns that the pet system is "more enjoyable to build than debugging
a likelihood function" and needs a fixed slot rather than an open-ended one.
Design is the same trap wearing a different costume, arriving seven months
earlier. Hence the number.

Also worth keeping in view: for this product the strongest signal of seriousness
is not the CSS, it is publishing a number nobody else has published. Design gets
people to look. §9 is what they find.

### Still true

`.py` files in this repo: 0. v0.1 due end of August, and it now includes the
base stylesheet as well as the handle form.

### Same-day correction to the above

Pushed back on three of the four things that had been written into the spec,
and was right to on all three.

**"Over-animation reads as amateur" was wrong.** I showed the GSAP showcase —
bleibtgleich'26, Nodeck, Bombon, Era Residence — and asked whether that counts
as over-animation. It does not. Those are professional studio sites and they are
excellent. Bad animation reads as amateur; animation does not.

What replaced the bad rule is a better distinction, and it is the useful thing
that came out of this: **the landing page and the tool are different surfaces
with different jobs.** The landing page has to convince a stranger to spend
thirty seconds, and it is the screenshot that goes in the Codeforces blog post —
expressive work belongs there. The progress and results pages are read by
someone under time pressure who wants to leave for Codeforces, and motion there
costs attention and returns nothing. Linear's marketing site is animated; the
Linear app is not.

**The exact token numbers were invented.** 4/8/16/24/48/96 and "exactly one
accent colour" were written in as a rule. They are one reasonable system,
and the one-accent part is contradicted by the showcase sites, which commit hard
to two or three. The real requirement is that a system exists and does not get
broken. Which system is mine to pick.

**Tokens in v0.1 was wrong.** It silently grew v0.1 without changing the
deadline. Moved to v0.2, where it pairs with the progress page anyway. v0.1
answers one question: does this run.

**The 15-hour budget was invented too**, so the number is withdrawn until it is
estimated properly. I kept the mechanism — the budget comes out of §9, and if it
overruns design stops. That is the strictest option and I chose it deliberately,
for the reason §11 already gives about the pet system: this kind of work has no
natural stopping point.

ADR 0001 amended in place with all four corrections and the general lesson:
personal defaults stated in the imperative are indistinguishable from real
constraints, and end up in the spec as if they were.

What I actually want, now written down properly: an expressive landing page, and
a tool that is fast and calm.

---

## 2026-08-14 — Site structure decided; landing page added to the spec

§4's diagram never had a landing page. It went `browser -> enter handle`, which
quietly assumed the tool *was* the site. Fixed.

### Five pages

`/`, `/progress/<job>`, `/results/<handle>`, `/how`, `/privacy`. Written up in
spec §4.1, with reasoning in `docs/decisions/0002-site-structure.md`.

My idea was one landing page holding everything — the pitch, how it works,
privacy, per-version notes — with a link to skip into the tool if you just want
to work. Two changes came out of discussing it.

**The handle input goes in the hero itself**, not behind a skip link. The reason
is §9: it needs 20 people to come back a *second* time, and a returning visitor
does not want the pitch again. With the input in the hero, one page serves both
— the returner types immediately and never scrolls, the newcomer scrolls past it
for the argument. A skip link would charge a click on every visit forever.

The cost, accepted: the hero has to hold a strong visual statement *and* a form
field at the same time. That is harder to compose than either alone.

**Privacy and how-it-works get their own pages.** A page that is simultaneously a
sales pitch and a privacy policy is neither, and splitting them lets the pitch
stay short, which is most of what makes a pitch work.

### `/how` is a v1.0 requirement

Not an appendix. §3 says measurement is the only differentiator, so the §9
number needs a permanent address on the site instead of living only in a
Codeforces blog post that scrolls away. Someone deciding whether to trust the
recommendations should reach that in one click. Scheduled at v0.6, because
that is when the number first exists.

### Changelog cut

Wanted per-version notes on the site. Cut to v2.0 and written into §5. Nobody
with 50 users reads release notes — it looks professional while being a way to
feel productive without shipping. A footer line if I still want it later.

### Style

One token set across both surfaces, used loudly on `/` and quietly in the tool,
so they read as one product rather than two websites. The failure mode to watch
for is the two drifting into different visual languages.

### Still true

`.py` files: 0. v0.1 is now two pages instead of one — both allowed to be crude —
and still due end of August.

---

## 2026-08-14 — WinError 17 diagnosed; it was never OneDrive

### The previous diagnosis was a guess, and it was wrong

The 08-13 entry blamed OneDrive folder backup for `pip install --user` dying with
`[WinError 17] The system cannot move the file to a different disk drive`. Not
true. `%APPDATA%` is `C:\Users\leoma\AppData\Roaming`, and the registry key that
records folder redirection —
`HKCU\...\Explorer\User Shell Folders` — redirects only Desktop, Documents and
Pictures into OneDrive. AppData is untouched.

### What it actually is

The terminal I had been running pip from was hosted inside a **packaged-app
container** (MSIX): a Windows sandbox that hands an application a private view
of the filesystem, so writes to some paths are silently redirected somewhere
else. Measured directly rather than assumed — a file written to

```
C:\Users\leoma\AppData\Roaming\_vtest\marker.txt
```

physically appeared at

```
D:\WpSystem\<SID>\AppData\Local\Packages\<package-id>\LocalCache\Roaming\_vtest\marker.txt
```

The path says `C:`. The bytes are on `D:`.

That is the whole bug. The last step of every pip install is renaming a staged
file into its final home. Under AppData one side of that rename resolves to the
real `C:` and the other to the redirected copy on `D:`. Windows sees a rename
across two volumes — which is not a rename, it is a copy plus a delete — and
returns `ERROR_NOT_SAME_DEVICE`, which Python reports as WinError 17.

It also explains the detail that made no sense before: the failure happened
"inside a single directory". It only looked like a single directory.

A probe over seven rename combinations matches this exactly — every rename with
one end under AppData failed, every rename with both ends in a plain directory
succeeded:

| Rename | Result |
|---|---|
| within `%TEMP%` (not redirected) | OK |
| within the project folder on `D:` | OK |
| within `%APPDATA%` — same directory | **WinError 17** |
| `%TEMP%` → `%APPDATA%` | **WinError 17** |
| `%TEMP%` → `%LOCALAPPDATA%` | **WinError 17** |
| `%APPDATA%` → `%TEMP%` | **WinError 17** |
| `%TEMP%` → `D:` (a genuine cross-volume move) | **WinError 17** |

### Not yet confirmed: whether my own terminal has this problem at all

Everything above was measured from inside the container, so it says nothing about
a normal PowerShell window. `pip install --user` may well work fine there. Worth
one command to find out, but it does not block anything, because the fix below is
what I wanted regardless.

### The fix, verified end to end

A **virtual environment** — a private folder holding its own copy of Python and
its own installed packages, so projects cannot break each other — placed inside
the project on `D:`. It never touches AppData, so the redirection cannot apply.

Created one in a throwaway folder on `D:` and installed Flask into it
with no workarounds, no environment variables, nothing special. Exit code 0.
Flask 3.1.3 imports and constructs an app object. Probe deleted afterwards.

This also confirms the free-threaded risk recorded in spec §7 is real and is
handled by naming the interpreter explicitly. The venv built from the standard
3.14 build pulled `markupsafe-3.0.3-cp314-cp314-win_amd64.whl` — a prebuilt
binary. `cp314`, not `cp314t`. `py` on its own still defaults to `3.14t`, so
environments get created with `py -3.14`, never bare `py`.

### Separately: AppData is EFS-encrypted and the key is missing

Turned up while chasing this and unrelated to pip. Both
`C:\Users\leoma\AppData\Roaming` and `...\AppData\Local` carry the EFS
(Encrypting File System) attribute, and `cipher /c` reports:

```
E Roaming
  Key information cannot be retrieved.
```

If that is accurate on the real filesystem and not an artifact of the container,
it is a data-loss risk with nothing to do with this project: files encrypted with
a key that cannot be produced are unreadable after a Windows reinstall or a
profile reset. Flagged, not acted on. Check from a normal terminal before doing
anything about it.

### Added `.gitignore`

The repo had none, and the venv would have been the first thing committed by
accident. Ignores `.venv/`, `__pycache__/`, `*.db` and `.env`. The database is
generated data and the venv is rebuilt from `requirements.txt`; neither is source.

### Lesson

Two sessions of "it's probably OneDrive" cost more than ten minutes of measuring
would have. The tell was there in the original error and got explained away: a
rename inside one directory cannot fail with a cross-device error, so the
directory was not one directory. When the evidence contradicts the theory, the
theory is wrong — do not invent a mechanism to rescue it.

### Next

Unchanged, and now actually unblocked: virtual environment, Flask, a page that
says hello. Step one still needs no third-party package at all — `urllib.request`
and `json` are standard library, so fetching one user's submissions from
`user.status` can be written first.

---

## 2026-08-14 — Repo published

<https://github.com/LEOMJY/NextCF> — public, 22 commits of history intact.

Created the empty repo through the browser instead of installing the GitHub CLI.
One less thing on the machine for a five-minute job. Left "add a README", "add
.gitignore" and "choose a license" all unticked: any of them puts a commit on
GitHub's side that my local history does not share, and the push then fails with
an error about unrelated histories.

Renamed the branch `master` → `main` before pushing, matching what GitHub has
defaulted to for years.

The point of pushing history rather than uploading files: 22 dated commits are
the evidence this was built over weeks and revised when the evidence said so.
Uploading a folder through the web form publishes the code and throws all of
that away.

### Added before publishing

- `README.md` — says v0.1 plainly. A CLI script, no web interface, no model. Its
  example output was verified by running the script rather than written from
  memory, which caught two wrong claims (100 submissions, not 10, and a column
  a space narrower than written). Writing down output you did not actually see
  is how a README starts lying.
- `requirements.txt` — Flask only. pip resolves the other seven.
- `.gitignore` extended to cover local editor and tooling config, which was
  untracked but *not ignored* — a stray `git add .` would have published
  machine-specific paths. Untracked is not the same as safe.

### Checked before making it public

Audited every tracked file. Nothing sensitive, no keys anywhere. The devlog
stays candid about mistakes — it is a record, not a brochure, and the mistakes
are the part worth reading.

### Known defect, not yet fixed

The results table is misaligned: `RATING` is six characters, the values format
to five, so every row sits one column left of its header. Two separate `>5`
literals in `api_client.py` encode one shared value, which is the actual defect —
they will drift. Wants a module-level constant. Cosmetic now, not cosmetic at
v0.4 when that table *is* the product.

### Open

No LICENSE file, so the default is "all rights reserved". That directly
contradicts the spec §9 stretch goal of releasing the dataset and harness for
other people to measure against — nobody can legally build on a repo with no
licence. Decide before v1.0.

Hosting is now unblocked: spec §7 picks Railway or Render, and both deploy from
GitHub on push.

---

## 2026-08-14 — First code: `api_client.py`

`.py` files: **1**. The venv exists in the project folder, built with
`py -3.14` explicitly, and Flask 3.1.3 installed into it without incident.

### Layout decided

Modules sit flat at the repo root, as spec §4 already listed them — not nested
in a package folder. At eight files a package buys nothing but import
ceremony. `templates/` and `static/` will be separate directories only because
Flask requires those exact names.

### The bug worth remembering

First version caught `urllib.error.URLError` and printed
`could not reach Codeforces: Bad Request` for a handle that does not exist.
Both halves of that sentence are wrong.

Codeforces does **not** answer `200 OK` with `status: FAILED` for a bad handle,
which is what the code assumed and what its comment claimed. It answers
**HTTP 400**, which makes `urlopen` raise before the body is ever parsed — and
the actual explanation is in the body of that error response:

```
{"status":"FAILED","comment":"handle: User with handle nosuchuser42qq not found"}
```

`HTTPError` is itself readable like a response, so the fix is to catch it and
`.read()` it. Now prints
`Codeforces rejected the request: handle: User with handle nosuchuser42qq not found`.

This is the failure mode this file is most exposed to: it
did not crash, it did not produce a stack trace, and the wrong explanation was
sitting in a code comment that read as authoritative. The only reason it was
caught is that the bad-handle path was actually run instead of assumed to work.

Also relevant to §7.1, which calls an unhandled traceback on a mistyped handle
the loudest amateur tell on the site: the message that will eventually reach
the browser now says what was wrong with the input.

### Scope held

No rate limiting, retries or backoff yet — v0.3, per spec §4. `count=100` is
hardcoded; paging through a full history comes with `sync.py` at v0.2.

### Next

`requirements.txt` (via `pip freeze`) so a host can rebuild the venv, then
`web.py` — one route, one template, the handle form. That is v0.1 done bar
deployment.

---

## 2026-08-15 — `web.py`: the site exists

`.py` files: **2**. Two routes, five templates, no CSS. Everything v0.1 asked
for except being deployed.

```
GET  /                 the pitch and the handle input
POST /                 read the field, redirect
GET  /results/<handle> the table
```

### The handle goes in the URL, not in the form submission

The obvious version renders the results straight out of the POST. I did the
POST → redirect → GET version instead, so submitting the form sends the browser
to `/results/tourist` and the table is served from there.

The reason is that a URL containing the handle is bookmarkable, shareable and
safe to reload, and one rendered out of a POST is none of those — reloading it
re-submits the form, which is where the "Confirm Form Resubmission" dialog comes
from. Spec §4.1 had already written `/results/<handle>` as the URL, so this was
really just a matter of building what the spec said rather than what was
shortest.

Used `url_for()` everywhere instead of writing `/results/` as a string. Rename a
route later and every `url_for` follows it; every hardcoded path silently 404s.

### `required` on the input is not validation

The field has `required` and `maxlength`, and both are enforced by the browser
and only by the browser. Nothing stops a request arriving at that URL without
ever loading the page, so the empty check happens again in Python on arrival.
Obvious once stated, easy to not state.

Same reasoning produced a handle pattern check before the API call — cheap junk
filter, deliberately permissive, and explicitly not authoritative, since
Codeforces is what decides whether a handle is real.

### No tracebacks reach the browser

§7.1 calls a Flask traceback on a mistyped handle the loudest amateur tell on
the site, so the two failure paths from `api_client` get real pages and honest
status codes:

| What happened | Page says | Status |
|---|---|---|
| Handle does not exist | Codeforces' own explanation | 404 |
| Network unreachable | could not reach Codeforces | 502 |

502 rather than 404 for the network case because the user did nothing wrong —
4xx means "your request was bad", 5xx means "my end failed". The error page
brings the form back with the bad value still in it, so a typo is one keystroke
from fixed.

Ordering trap noted in a comment: `HTTPError` is a *subclass* of `URLError`, so
if it ever escaped `api_client` the wrong `except` would swallow it. It does
not today, but that is a fact about the other file.

### Templates stay dumb

Deciding what to show for a missing rating happens in `display_row()` in Python,
not in the template. A template that makes decisions is program logic living
somewhere I cannot step through in a debugger.

That does mean the "these fields are sometimes absent" knowledge is now written
in both `api_client.py` and `web.py`. Fine at two call sites; it comes out into
one place when `sync.py` becomes the third.

One thing I nearly got wrong: the missing-rating test is `is not none`, not
`if row.rating`, because `0` is falsy and would print as missing. No Codeforces
problem is rated 0, so it would have worked — a truth test that happens to work
on today's data is a bug with a delay on it.

### Verified rather than assumed

Ran all six paths through Flask's test client, including both failures, before
writing any of this down: `/` renders the form, an empty submission is 400, a
good one redirects to `/results/tourist`, junk input and a nonexistent handle
are both 404 with an explanation, `tourist` returns a table of 100 rows. Also
checked that `/results/<script>` renders escaped — Jinja does that by default,
which is the actual reason not to build HTML with f-strings.

### Deliberately not done

No stylesheet at all. Design tokens are v0.2 and v0.1 answers one question:
does this run. Every request also blocks on a Codeforces call for as long as
that takes — which is exactly the problem the background job and progress page
exist to solve, also v0.2.

### Next

Deployment, which is the last thing v0.1 needs. `app.run(debug=True)` is the
local path only — the debug traceback page has an interactive console in it,
which is remote code execution for anyone who can load it. A host runs the app
under a production server instead.

---

## 2026-08-15 — Deployment prepared: Render and Waitress

Picked the two things §7 had left open as "Railway or Render", written up in
`docs/decisions/0003-hosting.md`.

**Render** over Railway, for a boring reason: Railway's free allowance is trial
credit, and the three months between now and v1.0 are months where nobody is
visiting. Paying for idle capacity during development is the wrong place to
spend money on this. The cost of that choice is that Render's free tier sleeps
when idle, so the first visitor after a quiet spell waits about a minute — and
that lands in exactly the wrong place, since §9 needs 50 strangers arriving at
once from a blog post. Recorded as something to revisit *before launch*, not
before then.

**Waitress** over gunicorn, which is the more standard answer, because gunicorn
does not run on Windows. That would mean the production setup could only ever be
tested by deploying it. Waitress runs the same command on both machines, so
"works locally, breaks on the host" becomes a class of failure I find out about
before pushing rather than after.

### What was actually missing from the code

Three things, none of them in `web.py`:

1. **A real server.** The dev server warning is not boilerplate — it serves one
   request at a time, and debug mode's traceback page has an interactive Python
   console in it.
2. **The port.** `app.run()` hardcodes 5000. A host assigns a port at launch and
   announces it in an environment variable, so it has to be read at runtime.
3. **The interface.** The dev server binds `127.0.0.1`, meaning this machine
   only. On a host that is invisible from outside; it has to be `0.0.0.0`.

All three live in `serve.py`, which imports `app` from `web.py` and hands it to
waitress. Importing does not start the dev server, because that call sits behind
`if __name__ == "__main__"` — so debug mode cannot reach the internet even by
accident.

`serve.py` is a module §4 never listed. It exists so the start command is in the
repo instead of typed into a hosting dashboard, where it would be outside
version control and lost if the service were ever recreated.

### Checked rather than assumed

Pinned `waitress==3.0.2` after querying PyPI for what actually exists, instead
of writing a plausible-looking version number. Same habit as the README output:
a pinned version that was never verified is a build failure with a delay on it.

### Deliberately still open

§7's SQLite risk — hosts wipe the filesystem on redeploy — moved from v0.1 to
v0.2. v0.1 stores nothing, so there is no data to lose yet, and deploying a
stateless app first splits "does the pipeline work" from "does the data
survive". Those are much harder to debug at the same time.

`.python-version` pins 3.14. If Render does not offer it, dropping to 3.13 costs
nothing today, since nothing here uses a 3.14 feature — but that should be a
decision, not whatever the host happens to default to.

---

## 2026-08-15 — v0.1 is live

<https://nextcf.onrender.com>

Deployed on the first attempt, which I did not expect. v0.1 done on 15 August
against an end-of-August target.

### Verified from outside, not from the browser tab I had open

| Request | Result |
|---|---|
| `/` | 200, form renders |
| `/results/tourist` | 200, 100 rows |
| `/results/nosuchuser42qq` | 404, error page rather than a crash |

The middle one is the one that mattered. The deployed copy calls the Codeforces
API from a datacenter address in Oregon rather than from my home connection, and
that was the failure I thought most likely — plenty of APIs treat cloud IP ranges
differently. It answered normally. Worth knowing now rather than at v0.3, when
2000 users get fetched from that same address.

The third confirms the error handling survives the move. A mistyped handle on the
public site shows an explanation, not a 500.

### The gotcha in the Render form

Render detects Flask and pre-fills a start command using **gunicorn**. Since
`requirements.txt` has waitress instead, leaving that autofilled value would have
built successfully and then failed to start — the two steps are separate, and a
green build says nothing about whether the app runs.

### Not yet observed

The cold start. Everything above was measured within minutes of deploying, so the
instance was awake; every request came back in under half a second. The ~60s
wake-up only shows up after a genuine idle period, and I have not seen it yet.
Not a problem now, and ADR 0003 already says it gets revisited before launch
rather than before then.

### What v0.1 actually proves

Very little about the product, and that is fine. It answers "does the whole chain
run" — browser, route, API client, Codeforces, table, on a machine that is not
mine. Everything the project is *for* is still ahead: no database, no per-topic
skill estimate, no recommendation, no evaluation. It recommends nothing.

### Next

v0.2: SQLite and `db.py`, fetching moved into a background job with the progress
page, and the base stylesheet and design tokens. The persistence question from §7
becomes real the moment `db.py` exists, since a free Render instance has no
persistent disk — its own pricing page says so.

---

## 2026-09-07 — Three weeks off; the cold start finally measured

Away from the project for three weeks. Nothing was built. Recording it because
the gap is real and the milestone dates in §10 were written assuming 10–15 hours
a week, which did not happen.

### The site stayed up

<https://nextcf.onrender.com> answered after three weeks of zero traffic, no
intervention and no redeploys. That is the third v1.0 criterion in §9 — "it is
live at a URL and stays up" — holding for the first non-trivial stretch.

### Cold start: 31.5 seconds

The 08-15 entry listed this as not yet observed, because everything had been
measured minutes after deploying while the instance was awake. Now measured
properly, on a genuinely idle service:

| | |
|---|---|
| First request after 3 weeks idle | **31.5s** |
| Requests while warm (08-15) | under 0.5s |

ADR 0003 and the README both guessed "about a minute". The real figure is half
that, so the README has been corrected. Still slow enough to matter on the day
the Codeforces blog post lands and fifty strangers arrive at once, which is
exactly when ADR 0003 says to buy a paid instance — that plan is unchanged, and
now it rests on a measurement rather than an estimate.

Worth noting the guess was wrong in the *pessimistic* direction. Same lesson as
the WinError 17 entry, cheaper this time: a number nobody measured is not a
number.

### Where v0.2 stands

Not started. It is four things — `db.py` and the schema from §6, `sync.py` as a
resumable background job, the `/progress/<job>` page, and the design tokens plus
base stylesheet from §7.1 — and §12 has an open question that has to be answered
while building it: what happens when a sync job is interrupted mid-user, given
that partial data in the database is worse than none.

---

## 2026-09-07 — Schema decided before any of it was written

`db.py` does not exist yet and deliberately was not started. Three decisions
had to be made first, because all three change the `CREATE TABLE` text, and
changing that text after the file holds two million rows is a migration rather
than an edit.

### Partial data was the wrong way to state the problem

§12 has said since 08-11 that "partial data in the database is worse than
none." Writing out the actual failure showed the sentence is not quite right,
and the precise version is what decides the design.

Fetch 300 of a user's 5000 submissions, die, and the database holds 300 rows
and a fresh `last_synced`. Nothing crashed, nothing was logged, and every later
reader believes it has the complete history. The model learns the user has
solved twelve DP problems instead of four hundred, and that lands inside the §9
number, which is the one output that has to be trustworthy.

The damage is not the missing rows. It is that **nothing records that they are
missing**. Partial data indistinguishable from complete data is what is worse
than none. Once the distinction is explicit, partial data is strictly better
than none, because it is work not repeated.

That reframing changed the goal from "prevent partial writes" to "make
completeness machine-checkable", and the answer fell out: one transaction per
user, with `last_synced` written inside it, so the flag and the rows cannot
disagree. ADR 0004. Resumability lives at the user boundary, which is where §4's
"dies at minute 40" actually is — that is `collect.py` at v0.3, where the unit
is one user out of 2000. Redoing one user costs about 100 seconds.

Same lesson as the WinError 17 entry and the cold-start entry, in a third form:
the sentence I had written down was a guess phrased as a fact, and it did not
survive being stated precisely.

### Tags moved out of `problems` into their own table

§6 said `tags text — comma separated for now`, and the "for now" was carrying
the whole argument. Not for the performance reason — 10,000 problems scan in
under a millisecond and always will. Because topics are the axis the entire
product works along: §1 promises the breakdown, §3 says it is the
differentiator, and `model.py` at v0.6 wants "this user's submissions on
problems tagged X" as its central query.

Worth recording that the migration would have been cheap — the tag strings are
already stored, so building the table later is one script over rows on disk,
with no re-fetch and no data loss. It was decided on *when* the cost lands, not
how big it is: one `CREATE TABLE` in the week the schema is written, versus
rewriting queries in the week the first model is being fitted. ADR 0005.

### Dates are ISO-8601 UTC text

SQLite has no date type. Text or Unix integer seconds are the only options.
Picked text because it is legible when the file is opened by hand, which is
most of what happens to this file over the next two months, and it sorts
correctly given one fixed format. The API gives Unix seconds either way, so one
conversion happens on write regardless.

### Things the spec got wrong that its own v0.1 code already knew

`web.py:display_row` handles `contestId` being absent — acmsguru problems have
none. §6 defines `problems.id` as contestId + index, so under the spec those
problems cannot be stored at all. The API contradicted the spec and the code
found it first, a month before the schema did.

Same shape: §6 lists `verdict` as text with four example values, but
`api_client.format_submission` already substitutes `"TESTING"` because a
submission still being judged has no verdict at all.

### Still open, to settle while writing `schema.sql`

Not decided yet, listed so they are not silently skipped:

- **Handle casing.** Codeforces handles appear to be case-insensitive for
  lookup. If so, storing what the visitor typed makes `Tourist` and `tourist`
  two users with two disjoint histories, which corrupts the §9 dataset quietly.
  Verify against the API, then store the canonical handle from the response
  rather than the form input, and put `COLLATE NOCASE` on the column.
- **`problems.id` when `contestId` is absent.** Skip those problems, or build
  the id from `problemsetName`. About twenty problems either way.
- **`participantType`.** The API says whether a submission was in-contest,
  virtual or practice. §12's "what counts as solved?" and §8's assumption 4
  both need it eventually. Adding the column later is trivial; *filling it in*
  later means re-fetching 2000 users at two seconds a request. The rule worth
  keeping: adding a column is cheap, adding a column that must be backfilled
  from a slow external source is not.
- **Indexes.** `submissions(handle)` and `submissions(problem_id)`. Every index
  gets a comment naming the query it exists for; one that cannot be named
  should be deleted.
- **`CHECK` on `jobs.state`**, so a typo'd state is an error at the write
  rather than a mystery later.
- **Stale jobs.** A job killed by the host stays `running` forever and
  `/progress` polls it forever. One worker thread in one process means any job
  still marked running at startup is orphaned, so `init_db()` marks them
  failed. Correct only while there is one process — comment it as such.
- **Two things that will bite on the first run:** `PRAGMA foreign_keys = ON`
  (off by default, per connection, so `REFERENCES` is decorative without it),
  and `PRAGMA journal_mode = WAL`, without which the sync thread writing blocks
  the progress page reading and produces "database is locked". The v0.2
  architecture is specifically one thread writing while a request reads, so
  that is not a hypothetical.
- **Threading.** A `sqlite3` connection cannot be used from a thread other than
  the one that created it. One connection per thread, created where it is used,
  never a module-level global.

### Next

`schema.sql`, then `connect()` and `init_db()`, then a throwaway script that
inserts fake rows and inserts them a second time to prove the count does not
change. That last check is the one that proves ADR 0004 works, and it is far
easier to run now than through a background thread later. `nextcf.db` goes in
`.gitignore` — a binary file in version control produces conflicts that cannot
be resolved.

Still unanswered and now due: §7's known risk that Render's free tier has no
persistent disk, so the database is deleted on every redeploy. Not a v0.2
blocker — losing a local cache of public data costs one re-sync — but it has to
be answered before v0.3, when what gets wiped is an hour of API calls.

---

## 2026-09-09 — `schema.sql`

The five tables from §6 exist as a file. No Python yet — `db.py` is next, and
keeping the schema separate means it can be read, diffed and run on its own.

### Every constraint was checked by making it fail

Writing `CHECK` and `REFERENCES` into a file proves nothing. A constraint that
is silently not enforced is worse than no constraint, because it reads as a
guarantee. So each one was tested by attempting the thing it forbids and
asserting the database refused:

```
ok  users.handle is case-insensitive (Tourist == tourist)
ok  STRICT rejects text in an INTEGER column
ok  CHECK rejects a misspelled job state
ok  foreign key rejects a submission by an unknown handle
ok  re-inserting a tag leaves one row
ok  inserting the same 3 submissions twice leaves 3 rows
ok  a second pending job for the same handle is refused
ok  ...but a retry after that job failed is allowed
ok  an interrupted transaction leaves 0 rows and last_synced NULL
ok  join across all three tables reads back (inserted as 'Tourist')
```

Two of those are the ADRs made testable rather than asserted. "Inserting the
same 3 submissions twice leaves 3 rows" is ADR 0005's dedupe and the property
that makes a re-run of a sync harmless. "An interrupted transaction leaves 0
rows and `last_synced` NULL" is ADR 0004 itself — and it checks *both* halves,
because a rollback that discarded the rows while leaving the completeness flag
set would be the exact corruption the ADR exists to prevent.

The foreign-key test is the one that would have quietly passed for the wrong
reason. SQLite has foreign key enforcement **off by default**, per connection.
Without `PRAGMA foreign_keys = ON` in the test setup, every `REFERENCES`
clause in the file is decorative and that test would have "passed" by never
being enforced at all.

### Decisions made while writing it

- **`problems.id` when `contestId` is absent** — the id becomes
  `problemsetName + index`, e.g. `acmsguru100`. No collision with the normal
  `1234A` form is possible, since contest ids are numeric and this one starts
  with letters. `db.py` owns building the string; two callers formatting an id
  by hand is two chances to format it differently.
- **`verdict` is nullable rather than storing `"TESTING"`.** A submission
  still being judged genuinely has no verdict. `"TESTING"` is a display
  decision and belongs in `display_row`, not in storage.
- **`finished_at` added to `jobs`.** Without it there is no way to distinguish
  a job still working from one that stopped.
- **A partial unique index on `jobs`** — at most one job per target in
  `pending` or `running`, so two people typing the same handle at the same
  moment cannot start two syncs. The `WHERE` clause exempts finished and
  failed rows, so a retry after a failure is still allowed. Both halves are
  tested above.
- **`submissions(handle, submitted_at)` rather than `submissions(handle)`.**
  The results page wants that user's rows newest first, and including the
  timestamp lets the index serve the sort as well as the filter. SQLite reads
  an index backwards, so one ascending index covers `DESC` too.
- **`STRICT` on all five tables.** Without it SQLite treats column types as
  suggestions and stores `"banana"` in an INTEGER column without complaint.

### `progress` stopped meaning what §6 said it meant

§6 described `jobs.progress` as "how far through, so work can resume". Under
ADR 0004 an interrupted sync writes nothing, so there is no partial state to
resume from and the column only drives the progress page. Fixed in §6 rather
than left to be misread later — the phrasing predated the decision that
contradicted it.

Also corrected in §6: `participant_type` and `finished_at` are in the schema
and were not in the document.

### `.gitignore` had a hole

It ignores `*.db`, but WAL mode writes `nextcf.db-wal` and `nextcf.db-shm`
next to the database, and neither matches that pattern. Added both before the
first run rather than after wondering what those files were.

### Next

`db.py`: `connect()` and `init_db()`. The two settings deliberately left out
of `schema.sql` live there, because both belong to a connection rather than to
the schema — `PRAGMA foreign_keys = ON`, which the test above proved is not
optional, and `PRAGMA journal_mode = WAL`, without which the sync thread
writing and the progress page reading collide as "database is locked".

`init_db()` also marks any job still in `running` at startup as `failed`. One
worker thread in one process means such a job is orphaned by definition. That
is correct only while there is one process, and needs a comment saying so.

---

## 2026-09-11 — `problems.id` checked against the real API

The 09-09 entry named the id format as the one line in `schema.sql` worth
checking before real data lands, because it becomes the foreign key in roughly
two million submission rows and changing its shape afterwards means rewriting
every one of them. So it was checked against the live API instead of reasoned
about: all 11,385 problems in `problemset.problems`, the 453 in the acmsguru
archive, tourist's 5,474 submissions, and one Div. 2 contest.

### Unique, but not splittable

No id is produced twice. The format itself is sound.

What the data did break is an assumption nobody had written down: that an id
can be split back into contest and index at its first letter. The shapes of
the index field:

| Shape | Problems | Example |
|---|---|---|
| one letter | 10,490 | `1234A` |
| letter and digit | 880 | `1189D1`, the easy/hard version pairs |
| letter and two digits | 1 | |
| digits only | 14 | contest 921, indices `01` to `14` |

Those fourteen make ids like `92114`, and nothing in that string says whether
it is contest 921 problem 14 or contest 9211 problem 4. Nothing collides today.
But the results page will need the contest number back to build every problem
link, and a gym filter needs it too, and for these fourteen it cannot be
recovered by parsing.

Fix: `contest_id` and `problem_index` as columns of their own, so the id is
never parsed, plus a `CHECK` that the id equals the two joined — two copies of
one fact can drift, and this makes drift an error at the write. The column is
`problem_index`, not `index`, because SQLite rejects a column named `index`
with a syntax error. That was tried rather than assumed. Schema tests are now
at 14, three of them for this.

### One problem, two ids

When a Div. 1 and a Div. 2 round run together they share problems, and each
shared problem has an id in both contests. Contest 1293, Codeforces Round 614
(Div. 2), asked for its own problem list:

```
1293A  ConneR and the A.R.C. Markland-N   listed in problemset
1293B  JOE is on TV!                      listed in problemset
1293C  NEKO's Maze Game                   not listed -- problemset has 1292A
1293D  Aroma's Search                     not listed -- problemset has 1292B
1293E  Xenon's Attack on the Gangs        not listed -- problemset has 1292C
1293F  Chaotic V.                         not listed -- problemset has 1292D
```

The problemset keeps one copy. A Div. 2 contestant's submissions carry the
other. In one real Div. 2 participant's full history, **29 of 230 solved
problems were stored under an id the problemset does not list**. One history
is an example, not an estimate — but the audience in §2 is mostly Div. 2, so
it is not a rare case either.

The consequence lands at v0.4: a recommender drawing from the problemset and
checking "already solved?" by id would offer those 29 problems back to that
user as new. It also splits the crowd's attempts on one problem across two ids,
which matters for the per-problem difficulty estimate at v0.6.

This is not a flaw in the id format — any contest-plus-index scheme has it —
and the schema does not change for it. Storing the id each submission was
actually made against is the choice that keeps it fixable, because a mapping to
the problemset's id can be built later from rows already stored. Collapsing
the two ids at write time would destroy which contest a submission came from,
which cannot be undone. Now in §12, due at v0.4.

Name matching will not build that mapping on its own. The problemset holds
seven different problems called "Elections", and reuse is not limited to
adjacent contests: `1230D` appears in the problemset only as `1210B`.

### The first check was aimed at the wrong source

The first attempt looked for duplicates *inside* `problemset.problems` — same
name, contests close together, same rating and tags. It reported 69 pairs. They
were mostly one contest containing seven different problems all named
"Treasure Hunt". And it could never have found the real case, because the
problemset had already dropped one copy of every shared problem before the data
arrived.

What found it was asking the places the data actually comes from: a contest's
own problem list, and a real user's submissions. Checking a derived dataset
for a problem its own construction removed says nothing either way.

### Also found

- **acmsguru is 453 problems.** The 09-07 entry said "about twenty". The rule
  handles all of them, but the number was a guess written as a fact.
- **`user.status` includes gym submissions.** tourist has 155. Store or skip is
  a `sync.py` decision; with `contest_id` stored, `contest_id >= 100000` filters
  them either way.
- **`contest.standings` refuses paging for non-gym contests.** Anonymous callers
  get the whole table or HTTP 400. Relevant if `collect.py` at v0.3 finds users
  through standings.
- **That 400 first arrived with no reason attached**, because the check script
  did not read the error body — the exact lesson from `api_client.py` on 08-14,
  repeated in a throwaway script. The body said precisely what was wrong.

### Handle casing, verified

The 09-07 entry said handles "appear to be" case-insensitive and asked for that
to be checked against the API before `COLLATE NOCASE` was relied on. It was not
checked then, and the comment in `schema.sql` went on to state it as fact
anyway — a guess that hardened into a code comment. Now checked:
`user.status?handle=TOURIST` answers OK, and the submission it returns names
the author as `tourist`.

So `COLLATE NOCASE` on both handle columns now rests on a measurement, and the
second half of that 09-07 item stands: `sync.py` must store the handle the API
returns, never the one typed into the form.

### Next

Unchanged: `db.py`, `connect()` and `init_db()`.

---

## 2026-09-11 — `db.py`: the settings that are not the schema

`db.py` exists with `connect()` and `init_db()`, plus `utc_now()`, because
`init_db()` needed a timestamp and the format in §6 only holds if one function
produces every timestamp. No queries yet, and nothing calls it yet — wiring
`init_db()` into startup comes with `sync.py`, when something needs the data.

### What it owns

`schema.sql` holds everything that is a property of the tables. `db.py` holds
what is not:

| Setting | Applies to | Set in |
|---|---|---|
| `PRAGMA foreign_keys = ON` | every connection; off by default | `connect()` |
| rows readable by column name | every connection | `connect()` |
| `PRAGMA journal_mode = WAL` | the file, and persists | `init_db()`, once |
| one timestamp shape | every writer | `utc_now()` |

### Checked by making each failure happen

```
ok  init_db creates all five tables
ok  running init_db a second time keeps existing data
ok  the file stays in WAL mode, even for a plain connection
ok  connect() refuses a submission by an unknown handle
ok  ...while a plain sqlite3.connect() silently stores the same row
ok  rows are readable by column name
ok  startup fails pending and running jobs, spares done ones, unblocks the handle
ok  a connection used from another thread raises ProgrammingError
ok  with WAL, a read during a write succeeds and sees 0 uncommitted rows
ok  ...without WAL, the identical read fails with 'database is locked'
ok  utc_now() has exactly the spec section 6 shape
```

Two of those are counterfactuals, run deliberately. A test that `connect()`
rejects a bad foreign key would also pass if something else happened to reject
it; sending the identical insert through a plain `sqlite3.connect()` and
watching it succeed is what proves the pragma is doing the work. Same for WAL:
the identical read, on the identical schema, with the journal mode left at its
default, fails with "database is locked" — the error the progress page would
have hit during every sync.

The WAL test also shows ADR 0004 from the reader's side. While the writer held
three uncommitted rows, the reader saw zero, not three. A page reading during a
sync sees the user as they were before it started, never half-written.

The write lock in that test is forced with `BEGIN EXCLUSIVE` so the result does
not depend on timing. It is the lock every writer holds at the moment it
commits, so it is the realistic worst case rather than an invented one.

### Orphaned jobs: `pending` too

ADR 0004 said `init_db()` would mark jobs still `running` at startup as failed.
Writing it exposed a case the ADR missed. A job created but not yet started
when the process died stays `pending` — and the partial unique index from 09-09
refuses a second unfinished job for the same handle. So a stale `pending` row
does not merely sit there: that handle could never be synced again. The cleanup
covers both states, the test reproduces the lockout before cleanup and confirms
it is lifted after, and the ADR is amended.

Worth noticing how it happened. The index was right. The cleanup rule was right
for the case it named. Together they produced a permanent lockout that neither
shows on its own, and it only surfaced because the test inserted a stale row
and then tried to start a new job, instead of checking the two in isolation.

### Small things that were decisions

- **Paths resolve from `db.py`'s own location**, not the working directory. A
  bare `nextcf.db` means "wherever the program was started", which differs
  between running `web.py` by hand and the host running `serve.py`.
- **`NEXTCF_DB` overrides the path**, the way `serve.py` reads `PORT`. Where the
  file lives in production is still the open §7 question; if the answer is a
  mounted disk, it becomes a host setting rather than a code change.
- **`utc_now()` uses `strftime`, not `isoformat()`.** `isoformat()` gives
  `2026-09-11T14:03:00.123456+00:00`, which as text sorts *before*
  `2026-09-11T14:03:00Z` from the same second, because `.` comes before `Z`.
  Two shapes in one column would silently break every `ORDER BY` on it.
- **`connect()` checks that foreign keys actually turned on** rather than
  trusting the pragma, and **`init_db()` checks the journal mode it got back**.
  A pragma SQLite does not act on fails silently, and a filesystem that cannot
  do WAL answers with the old mode instead of raising.
- **The one f-string in the file formats a table name into SQL**, in `main()`.
  Placeholders stand in for values, never for names, so there is no
  alternative — and it is safe only because the names come from
  `sqlite_master`, not from outside.

Also confirmed the database never reaches git: `python db.py` created
`nextcf.db`, and `git check-ignore` matches it, `nextcf.db-wal` and
`nextcf.db-shm`.

### Next

The queries, in `db.py`, one function per caller need — the list is in the
09-07 entry. Two rules to hold while writing them:

- **Every timestamp goes through `db.py`**, including converting the API's
  `creationTimeSeconds`. That conversion belongs beside `utc_now()`, not as a
  second `strftime` written inside `sync.py`.
- **The problem id is built in exactly one function**, which raises when an API
  object has neither `contestId` nor `problemsetName`.

One constraint to carry into v0.3. The orphan cleanup is safe only while one
program uses the database, and §4 plans three — alongside a web app that never
stops, so §4's "they do not run at the same times" cannot literally hold. The
comment in `init_db()` first said "one process" and meant only two copies of
the web app; it now names `collect.py` and `scheduler.py`. §12 has the question
of which program may run the cleanup, due before `collect.py` touches `jobs`.

---

## 2026-09-12 — `db.py`: the queries

One function per question a caller actually asks, and none written ahead of a
caller that asks it. The list is the one from the 09-07 entry and has not grown:

```
reads        get_user, get_submissions, get_job, get_active_job
job records  create_job, start_job, set_job_progress, finish_job
the sync     save_sync
conversions  problem_id, iso_from_unix
```

### `save_sync` is one function because ADR 0004 is a promise about a transaction

The ADR says the rows and `last_synced` become permanent together or not at
all. The only way to keep that promise is to make the whole write a single call
that nothing can use halfway, so the user, its problems, their tags, the
submissions and `last_synced` all sit in one `with conn:` block and `sync.py`
never sees the seams.

The rows are shaped before the transaction opens. A malformed submission then
raises before anything is written at all, which is better than rolling it back,
and it keeps the transaction short — a transaction is a lock, and a lock is
time other threads spend waiting.

### Three decisions that only appeared while writing it

**Submissions update the verdict on conflict rather than being ignored.** ADR
0004 described `INSERT OR IGNORE`: Codeforces' submission ids are stable, so
re-inserting one is a no-op. That is right about duplicates and wrong about
verdicts. A submission fetched while it was still being judged has no verdict
at all, and `OR IGNORE` would leave it NULL for good, however many times the
user re-synced. A rejudge or a successful hack can also change a verdict that
was already there. So the conflict clause updates the verdict and nothing else;
the other five columns are facts that cannot change. Either way no duplicate
row is created, which is the property the ADR actually depends on.

**Problems are updated too**, for the same kind of reason. Codeforces gives a
new problem its rating days or weeks after the contest, so a problem stored
with `rating` NULL on the day of the round has to pick it up later — the
rating-only baseline in §9 is built on exactly that column.

**Tags are deleted and re-inserted**, per ADR 0005. Inserting without deleting
would accumulate every tag a problem has ever had, with nothing marking which
ones are current.

### `get_submissions` returns three different things

`None` for a handle that was never synced, or whose sync did not finish. `[]`
for a user who synced fine and genuinely has no submissions. Rows otherwise.

`None` versus `[]` is the same distinction as NULL versus 0, and it is the
reason nothing else may query the submissions table directly: this is the only
place ADR 0004's completeness rule is enforced, so there is exactly one
function that could get it wrong.

### The job functions commit on their own, and that is the point

Each of `create_job`, `start_job`, `set_job_progress` and `finish_job` has its
own `with conn:`. A job's failure record has to survive the rollback that
destroyed the work it describes, so it cannot be written inside the transaction
doing that work. The test for it creates a job, lets a sync fail, and checks
the job row is still there and can be marked failed while the user it was
syncing is still absent.

The cost is a footgun, now written above those functions in capitals: calling
one inside another `with conn:` would commit the enclosing transaction too, and
make half a user permanent — the exact thing ADR 0004 exists to prevent.

### Checked

19 now, 8 of them new:

```
ok  problem_id builds both forms and refuses to invent a third
ok  save_sync stores user, problem, tags and submissions, newest first
ok  syncing twice: no duplicates, verdict and rating updated, tags replaced, first_seen kept
ok  the same handle in another casing updates one user, not two
ok  one broken submission leaves the whole sync unwritten
ok  None for never-synced and half-synced, [] for synced with nothing
ok  job lifecycle: one active at a time, retry after it finishes
ok  a job's failure record survives the sync that rolled back
```

The casing one turns yesterday's API measurement into a property of the code:
`save_sync` called with `tourist` and then `TOURIST` updates one row instead of
creating a second user.

### Where the API's shape now lives

The 08-15 entry recorded that "these fields are sometimes absent" was written
down in both `api_client.py` and `web.py`, and said it should move into one
place when `sync.py` became the third caller. That place is `save_sync`, which
takes the raw dicts the API sent and is the only code that knows `verdict`,
`rating`, `contestId` and `problemsetName` can be missing.

The cost is that `db.py` now knows Codeforces' field names. The alternative was
a third module translating between the two, which is more ceremony than one
function is worth at this size. The day a second data source appears, that
trade stops being right.

`web.py` still has its own copy in `display_row`, because it still reads from
the API directly. That goes when the results page starts reading from the
database instead — the same change that wires `init_db()` into startup.

### Next

`sync.py`: fetch the pages, update progress as they arrive, call `save_sync`
once at the end. Then `/progress/<job>`, then the design tokens.

Two things it has to do that nothing enforces yet. Pass the handle the API
returned, not the one typed into the form. And call `get_active_job` before
`create_job`, so a second visitor typing a handle that is already syncing joins
that job instead of hitting the unique index.

---

## 2026-09-12 — `sync.py`, and a comment that was printing itself on the live site

### The page has been saying this since 08-15

A screenshot of the landing page, above the title:

```
is a Jinja comment: it is stripped when the page is rendered, so it never
reaches the browser. would be sent. #}
```

`base.html` opened with a comment explaining what a Jinja comment is — and to
explain it, it wrote one out in the middle of itself. Jinja comments do not
nest: they end at the first closing marker. So the comment ended halfway
through its own explanation, and the rest of the sentence became page content.
The `<!-- -->` it mentioned turned into a real HTML comment, which is the hole
in the middle of the sentence.

Every visitor since 08-15 has seen it. Nothing caught it because it is not a
syntax error, the page still answers 200, and every check written so far asked
about status codes and table contents — never about what the page actually
says. The 08-15 entry claimed all six paths were "verified rather than
assumed"; they were, for everything except the words on the screen.

There is now a check that renders `/`, the error page and a rejected POST, and
fails if the HTML contains `{#`, `#}`, `{%`, or any wording from that comment.
It would have caught this on the day. Like the schema and db checks it is a
scratch script rather than part of the repository — tests are v0.7 in §10, and
that gap is now three scripts and 23 checks wide.

The comment now explains the rule without writing the marker, and says why.

### `sync.py`

`user.info` first, for the two things `user.status` does not give: the
canonical spelling of the handle, and the Codeforces rating. Everything after
that uses the API's spelling, never the one typed into the form. Then it pages
through the history writing nothing but `jobs.progress`, and hands the whole
list to `save_sync` in one call.

Run against the live API:

```
job 1: syncing tourist
  1000 submissions fetched
  ...
  5474 submissions fetched
done
5474 submissions stored

  jobs           1 rows
  problem_tags   9029 rows
  problems       3134 rows
  submissions    5474 rows
  users          1 rows
```

### Page size is a trade between requests and progress

`PAGE_SIZE = 1000`. One request for everything is fastest and leaves the
progress bar at zero until it is over. 100 at a time gives the finest progress
and needs 55 requests for a history this size, at an API that asks for one
request every two seconds. 1000 puts almost every user in a single request and
still moves the bar for the heavy ones; tourist took six requests and about
fifteen seconds.

The two-second wait between pages lives in `sync.py`, not `api_client`, and
that is temporary. Real rate limiting — shared by every caller, with retries
and backoff — belongs in `api_client` at v0.3, where `collect.py` will need it
for 2000 users in a row.

### The paging loop is correct because of how somebody else sorts

`user.status` answers newest first, so a submission made *during* the loop
shifts everything down one place and the next page repeats a row already
collected. Repeats are harmless: `save_sync` keys submissions by Codeforces'
own id. If the API answered oldest first, the identical shift would *skip* a
row instead, and nothing in this code would notice. The loop looks equally
correct either way, which is exactly why it is written in a comment there.

### `except Exception` on purpose

`run_sync` catches everything. Normally that hides bugs. Here the opposite: the
thread's only way to tell anybody anything is the `jobs` row, so an exception
that escaped would kill the thread in silence and leave the job marked
`running` forever, with a visitor watching a progress page that will never move
or explain itself. The visitor gets a sentence; the real error goes to the log.

### Two visitors, one handle

`start_sync` looks for an unfinished job first and returns it if there is one.
If two requests both look and both find nothing, the unique index refuses the
second insert and the loser reads back the winner's job. The check is an
optimisation; the index is the guard.

`jobs.target` gained `COLLATE NOCASE`, for the same reason `users.handle` has
it: without it `Tourist` and `tourist` are different targets, the index would
allow one unfinished job of each, and the same person would be fetched twice at
the same time.

### Changing `schema.sql` after a database exists

That `COLLATE NOCASE` never reached the local `nextcf.db`. Every statement in
`schema.sql` is `CREATE TABLE IF NOT EXISTS`, and the table already existed, so
the change was silently skipped. The file was deleted and rebuilt, which costs
nothing today: it holds a cache of public data, and no local copy matters.

That stops being true the first time a database holds something worth keeping.
From then on a change to `schema.sql` needs a migration — a script that
transforms existing data into the new shape — and `IF NOT EXISTS` will quietly
do nothing at all. Worth knowing before the deployed copy holds data, which is
the same §7 question due before v0.3.

### Next

`/progress/<job>`, and the wiring: `web.py` calls `init_db()` at startup,
starts a sync instead of blocking on the API, and the results page reads from
the database. That last change is also when `display_row`'s copy of "these
fields are sometimes absent" finally goes away.

---

## 2026-09-12 — Retries, and a contradiction that sat in §4 for five days

### The spec was arguing with itself

ADR 0004 decided on 09-07 that an interrupted sync writes nothing and simply
runs again. §6 and §12 were updated to match. §4's module list was not:

```
sync.py         fetch one user's history, as a resumable background job
```

So for five days the repository held the decision in one file and the opposite
claim in another — and §4 is the part anybody reads first. Nothing caught it
because nothing checks documents against each other; it surfaced only when
somebody remembered §4 and asked why the code did not match.

Both now agree, and §4's paragraph about interruption says which job resumes
and which one restarts.

### What resumability is worth here, measured rather than assumed

The question behind the re-examination: if a user has 10,000 submissions and
the fetch dies at 8,000, is all that work wasted?

tourist's 5,474 submissions are six requests and about fifteen seconds. At that
rate:

| history | requests | fetch time |
|---|---|---|
| 500, which is most people | 1 | about a second |
| 5,000 | 5 | about 13 seconds |
| 10,000 | 10 | about 28 seconds |
| 20,000 | 20 | about a minute |

The wasted work is tens of seconds. The hour-long job people picture is
`collect.py` at v0.3 — 2,000 users — and that resumes at the user it died on,
losing at most one user's fetch.

### Retrying beats resuming

Three ways not to waste work, in order of value:

1. **Retry the failed request.** Prevents the loss instead of limiting it, and
   covers what actually goes wrong: a blip, a 503, a rate limit.
2. **Stop early on a re-sync**, when the pages reach submissions already
   stored. At v0.7's nightly re-sync this is the difference between six
   requests and one for a 5,000-submission user with three new solves — across
   2,000 users, between an hour and minutes.
3. **Resume mid-user.** Saves tens of seconds, and only when the process was
   killed rather than the request refused.

One more thing that makes the third weaker than it looks: even with
incremental writes the data stays unusable until the sync finishes, because
`last_synced` is still NULL. Resuming saves fetching time; it never makes the
page work sooner.

So `api_client` retries now, and `sync.py` is unchanged.

### What is retried, and what must not be

| Failure | Retried | Why |
|---|---|---|
| HTTP 5xx | yes | their end is broken, not the request |
| dropped connection, timeout | yes | nothing about it is permanent |
| "Call limit exceeded" | yes | our fault, and waiting is exactly the fix |
| handle does not exist | **no** | it will not exist in six seconds either |
| any other 4xx | **no** | the request is wrong; repeating it is pointless |

Three attempts, waiting 2 seconds then 4.

The distinction is carried by `TemporaryFailure`, a subclass of `RuntimeError`
on purpose: `web.py` and `sync.py` already catch `RuntimeError`, so one
escaping after the last attempt is handled correctly by code written before
this existed.

Checked without touching the network, by replacing `urlopen` with a script of
prepared answers and `sleep` with a counter — 7 checks, instant, including that
a nonexistent handle is asked exactly once and waits zero seconds. Retrying
that one would make a visitor wait six seconds to be told the same thing.

### The re-sync proved itself by accident

Running `sync.py tourist` a second time, only to confirm the retry change had
not broken the normal path:

```
first run:   5474 submissions, 3134 problems, 9029 tags
second run:  5476 submissions, 3135 problems, 9033 tags
```

tourist had submitted twice in the fifteen minutes in between. The second run
stored the two new submissions and the one new problem, and duplicated none of
the 5,474 already there. That is the `ON CONFLICT` clause doing the job it was
written for, on real data, without a test having to arrange the situation.

### Next

Unchanged: `/progress/<job>`, then the wiring, then the design tokens.

---

## 2026-09-12 — The site reads from the database

`/progress/<job>` exists, and the pages are wired to the database. Nothing in a
web request waits on Codeforces any more — `web.py` no longer imports
`api_client` at all. Only `sync.py` talks to the API, from a background thread.

### The shape of it

```
POST /              ->  redirect to /results/<handle>
GET  /results/x     ->  fresh data in the database?  show the table
                        missing, unfinished or stale? start a sync,
                                                      redirect to /progress/<job>
GET  /progress/7    ->  running?  the count, and the page reloads itself
                        done?     redirect to /results/<handle>
                        failed?   the reason, in a sentence
```

Deciding in one place matters more than it looks: the form does not decide
anything, so a link somebody shares behaves exactly like typing the handle.

### A connection per request, not per process

`get_db()` opens one on first use and a teardown closes it when the request
ends. A sqlite3 connection belongs to the thread that made it, and the server
runs requests on a pool of threads it reuses, so a connection that outlived a
request would eventually be used from the wrong one. Flask's `g` is the
per-request scratch space that makes this three lines.

### The progress page does not invent a percentage

Codeforces never says how many submissions a person has. The only way to find
out is to keep asking until a page comes back short — which means a percentage
on this page would be a number nobody knows. §4.1 asks this page to show a long
job making progress *without lying about it*, so it shows a count that is true
and no bar that is not.

It reloads itself with `<meta http-equiv="refresh" content="2">`. No
JavaScript: it is the smallest thing that works, it survives scripting being
turned off, and when the job finishes the next reload lands on the redirect to
the results page, so leaving needs no extra code. The cost is the whole page
re-fetched every two seconds. Replacing it with a small `fetch()` against a
JSON endpoint is the upgrade, and it belongs with the design pass.

That cost showed up immediately in an unexpected way: a screenshot of the
progress page times out, because a page that reloads every two seconds never
finishes rendering. Funny, and a fair warning about what the flicker will look
like to a person.

### Ten minutes of freshness

Stored data older than ten minutes starts a re-sync instead of being shown;
inside that window the stored copy is served without touching the API. That is
the caching §10 asks for in v0.2.

The other option was to show stale data at once and refresh behind the back of
the page. Better for somebody returning, worse to reason about, and it needs a
way to tell the page that newer data has arrived. Left for the design pass.

### Run for real

Typed `Benq` into the form in a browser. The progress page counted up —
`5000 submissions fetched so far` — and then redirected itself to a table of
8,574 submissions.

Which exposed the next problem: that page was 8,574 table rows and 50KB of
HTML. The database holding every submission is right; the page showing every
submission is not. The table now shows the newest hundred **and says what it is
hiding** — "Showing the 100 most recent of 8574 submissions" — because a list
quietly cut short reads as "that is all there is".

### The 08-15 plan finished

`display_row` used to read raw API dicts and know which Codeforces fields go
missing. That knowledge now lives once, in `db.save_sync`, which is exactly
what the 08-15 entry said should happen when a third caller appeared. What is
left in `display_row` is a display decision: a submission with no verdict in
the database is shown as `TESTING`.

### Checked

57 checks: 14 schema, 20 database, 7 retry, 3 render, 13 web flow. The web
flow ones run against a temporary database with `start_sync` replaced, so they
touch no network and finish instantly.

One of them failed first time and was right to: two fake submissions had been
given the same contest and index, which makes them the same problem, so only
the first name was stored. The fixture was wrong, not the code — but it is
worth noticing that a test fixture can encode a misunderstanding just as easily
as code can.

### Next

The last thing v0.2 asks for: the design tokens and the base stylesheet from
§7.1. Every page so far is unstyled browser default.

---

## 2026-09-12 — The design system, and v0.2 is finished

### Three directions, built rather than described

§7.1 says the token system is a design decision belonging to whoever is
designing. Describing fonts and colours in words is a bad way to make that
decision, so three complete directions were built as working HTML — editorial,
terminal, product — each rendering both surfaces §7.1 distinguishes, using the
site's real copy and a real 8,574-row history. A design decision made against
lorem ipsum is a decision about lorem ipsum.

Terminal was chosen. ADR 0006 has the alternatives and why they lost.

```
type     IBM Plex Mono, five sizes: 13 / 16 / 20 / 25 / clamp(34, 5.2vw, 64)
space    five steps: 8 / 16 / 32 / 64 / 96
colour   canvas #0b0d10, ink #e8ecf1, muted #79838f, accent #7cf03d
radius   3px
shadow   none
```

### Same tokens, two volumes

The landing page uses the display size, the accent on the headline and the
button, and the two largest spacing steps. The tool pages use the same file:
heading down from display to head, rows tightened from 1.6 to 1.45, and the
accent only on a verdict that says OK — which is the one thing somebody
scanning a table of 100 rows is looking for.

That is what §7.1 means by one product rather than two websites, and it is
cheap to check: the tool pages import no CSS of their own.

### Two things the browser found that reading could not

Both appeared the moment a real page was on screen with real data:

- **The problem names were links and did not look like links.** The underline
  used `--line`, which is the near-invisible colour meant for borders on a dark
  canvas. Discoverable by hovering, which is no use to anyone scanning. They
  are underlined in `--muted` now.
- **The timestamp broke across two lines** — `2026-09-` on one, `12T06:02:52Z`
  on the next. ISO-8601 has no spaces, so the browser broke it at a hyphen. It
  is wrapped in a `<time>` element now, which is the right element anyway, with
  `white-space: nowrap`.

Neither would have been caught by reading the CSS, and neither is the kind of
thing a test can assert without knowing to look for it.

### One piece of motion, on purpose

A blinking block cursor after the number on the progress page. §7.1 rules
scroll-triggered animation and page transitions out of the tool surface because
those pages are read under time pressure — but it also names the progress page
as the one moment of peak attention, and a cursor that blinks is the honest way
to say "still working" without inventing a percentage. It stops blinking under
`prefers-reduced-motion`.

### The type is the one external dependency

The font comes from a CDN, which adds no build step and matches what §7 already
tolerates. A visitor who cannot reach it gets the fallback mono stack and the
same design in a different face, which is a degradation rather than a break.

Worth knowing, and now in ADR 0006: that CDN is blocked in mainland China, and
a real share of Codeforces users are there. Self-hosting the two weights is the
fix if it ever matters.

### v0.2 is done

| | |
|---|---|
| `db.py` and the schema from §6 | done |
| `sync.py` as a background job | done |
| `/progress/<job>` and the wiring | done |
| Design tokens and base stylesheet | done |

57 checks: 14 schema, 20 database, 7 retry, 3 render, 13 web flow. All five
scratch check scripts still live outside the repository, which is now the
largest untidy thing in this project — §10 puts tests at v0.7, and that is
three milestones away from where the coverage actually is.

*Corrected 2026-09-12, after counting:* both totals above first said 43, and
said four scripts. There are five, and 57 checks — `check_schema.py` was left
out of the sum, twice, by adding up the scripts that had been run most recently
instead of running all of them. The commit messages of the day still say 43;
they are history and stay as they are. Same lesson as the cold start and the
acmsguru count, in the cheapest possible form: a number nobody measured is not
a number, and that includes numbers about your own work.

### Next

v0.3: bulk collection of ~2000 users, rate limited and resumable — the first
job that really does run for an hour, and therefore the first place where the
resume boundary in ADR 0004 earns its keep. Two things already written down
that it needs: rate limiting shared across callers in `api_client`, and a
decision about which program may run `init_db`'s orphan cleanup (§12).

---

## 2026-09-12 — Two decisions that were written down harder than they were made

Rereading the design records at the end of v0.2 turned up two places where the
documents said more than I meant.

**The terminal direction is the working look, not the final one.** ADR 0006
said "accepted" with nothing qualifying it. What was actually decided was a
system good enough to make the v0.2 pages usable and legible. The final
direction is now an open question for v0.8. The token file makes that cheap
for type, colour and spacing. Layout can still change. It costs more because
it touches every template, not one file.

**React is open again.** §7 rejected it, and §7.1 said the rejection "stands".
I think a restrained use of React, components without showing off, can be
worth it for a site that is supposed to have real design. Written down as three
options in §12 instead of being decided on a feeling: stay on Jinja, React for
the interactive pieces only, or React for everything. The deadline is v0.4,
because the topic chart is the first thing where the choice changes the code.

What I learned: "accepted" in an ADR reads as permanent to anyone who opens it
later, including me. If a decision is only for now, the status line has to say
so.

---

## 2026-09-13 — Two v0.3 questions, and one answer for both

§12 had one question marked for v0.3: which program may clean up orphaned jobs.
A second one was overdue without being marked. §7's risk that the host wipes the
database was moved from v0.1 to v0.2, carried past v0.2 unanswered, and this log
said twice that it had to be settled before v0.3. ADR 0007 has both.

### The disk is wiped more often than §7 said

Render's documentation, read properly this time: a free instance loses the files
it wrote on a redeploy, on any restart, **and whenever it spins down after 15
minutes without traffic**. §7 only named redeploys. In practice the server's
database disappears several times a day, and a free instance cannot attach a
disk that survives.

Whether that matters depends on what is in the file:

| Data | Comes from | If it is wiped |
|---|---|---|
| A visitor's submissions | Codeforces, in seconds | One re-sync |
| The ~2000-user training set | An hour of API calls | An hour |
| Who visited, and when | Exists only on the server | §9's "20 returned" is unmeasurable |

So the training set lives in its own file, `dataset.db`, on my machine, and never
goes to the server. The server's `nextcf.db` is a cache that is allowed to
vanish.

A separate file rather than the local `nextcf.db` for a second reason: the web
app re-syncs any handle older than ten minutes. Look up somebody in the training
set and their rows change, and `evaluate.py` run twice gives two numbers. The §9
number has to come out the same every time.

Visit records are the row that has nowhere to go yet. Nothing is worth paying to
keep before strangers visit, so they are due at v0.7. Looking for where they
would be built turned up a gap: **no milestone counted visits at all**, though
§9 is measured on them. That is in v0.7's row now.

### The cleanup bug was already reachable

`init_db()` did two things: create missing tables, and mark every unfinished job
failed. The second is right for the web app, because when it starts, every sync
thread from its last run died with the old process. §12 asked what happens when
another program calls it.

It did not need `collect.py` to happen. `sync.py`'s `main()` already called
`init_db()`. Start the site, type a handle, run `sync.py` in a terminal during
the sync, and the visitor is told the server restarted while their job carries
on. No data is damaged — ADR 0004 guarantees that — but the page shows a failure
that did not happen, and a retry starts a second sync of the same handle.

The fix is a split. `init_db()` only creates what is missing, and any program
may call it. `fail_orphaned_jobs()` does the cleanup, and only `web.py` calls
it. `collect.py` will write no job rows at all: it runs in a terminal, prints
its progress there, and resumes by skipping users whose `last_synced` is set.

A heartbeat was the alternative: every running job writes "still alive", and
any program can fail a job that goes quiet. It works for any number of programs,
but the limit has to be longer than the longest silence, and one API call can be
silent for 36 seconds with the current retries. That would make a timeout in
`api_client.py` quietly decide when `db.py` kills jobs. Too much machinery for
one program.

### Checked by being two programs

The check does not call a function and pretend it is a second program. It
starts real, separate Python processes against a file holding a running sync.
`import db; db.init_db()` has to leave the job running; `import web` has to mark
the same job failed. The first one failed before the change, with the live sync
turned into `'failed'` — the bug reproduced, then fixed.

59 checks: 14 schema, 22 database, 7 retry, 3 render, 13 web flow.

### What I learned

A question put off without a date does not wait, it drifts. The persistence
risk moved milestone twice and was then simply behind. The two new questions in
§12 each have a milestone attached.

And a function named for one job should do one job. Anybody reading
`init_db()` at a call site would assume it only creates tables, which is exactly
how `sync.py` came to call it.

### Next

Rate limiting in `api_client`, shared by every caller inside one program. The
first question there is whether two programs on one machine — `collect.py` and
the local site — also need to share it, since Codeforces sees one address
either way. Then `collect.py`.

---

## 2026-09-13 — A second round of design directions

Not v0.8 work yet, and nothing is decided. Written down because it changes what
v0.8 starts from.

### Why the first round felt merely usable

Checked against a list of the defaults generated sites keep landing on, the
first round did badly. All four typefaces are on that list: Instrument Serif,
IBM Plex Mono, Space Grotesk, Inter. Two of the three directions are among the
most common generated looks: near-black with one neon accent (terminal) and
off-white paper with a serif headline and a dark red accent (editorial). The
live landing page also puts a small label above the headline, which a strong
headline does not need. None of these are wrong on their own. Together they
explain why the result looked like a template, even though it was not built
from one.

### Four more, from the audience's own world

This time the starting point was things a Codeforces user already knows by
heart, not what a technical site usually looks like: a problem statement with
the handle input in the Input box, the rank colours, a calibration plot, and
ICPC balloons. All four were built as one working page, kept locally and not
in the repository. The five problems on it are real; the 1520-rated history
and every probability are illustrative.

My ranking: rank colours first, balloons second, statement and calibration
plot flat.

### The rank colours feel stiff, and why

They are the real handle colours: `#808080`, `#008000`, `#03a89e`, `#0000ff`,
`#aa00aa`, `#ff8c00`, `#ff0000`. Two properties make
them harsh as large fields. They are fully saturated, and their lightness
varies wildly: pure blue is far darker than orange at the same saturation, so
a stack of them reads as uneven blocks. They were chosen to colour a handle in
a line of text, not to fill half a screen. Keeping the hues recognisable while
evening out the lightness is a design task, not a reason to drop the idea.

### Balloons: 2D does not explain itself

A flat cartoon balloon asks the visitor to work out what it stands for. The
idea instead: a 3D balloon per topic in the centre of the page; click one, it
rises, the camera follows, and you arrive at that topic's recommendations. The
material has to be right: light, reflection and the feel of latex or foil.

Three problems before it can be built, recorded in §12: the landing page does
not know a visitor's topics until a handle is synced; per-topic recommendations
are not a v1.0 page (added to §11); and a camera flight on every visit charges
the returning visitor that §4.1 exists to protect. A realistic balloon also does
not explain what it means by itself. Labels do that.

---

## 2026-09-13 — Rate limiting, shared by every thread in a program

Codeforces asks for one request every two seconds. Until today only `sync.py`
was polite about it, with a two-second pause between pages of one history. Two
visitors syncing at once were two threads with no idea the other existed, and
nothing at all paced `collect.py`, which does not exist yet but will make
thousands of requests in a row.

### A queue of time slots

`api_client.RateLimiter` sits in front of every attempt at every request. Each
caller takes the next free two-second slot under a lock, moves the marker along,
lets go of the lock and sleeps until its slot.

```
thread A arrives at 0.0   takes slot 0.0   marker → 2.0   goes at once
thread B arrives at 0.1   takes slot 2.0   marker → 4.0   sleeps 1.9
thread A arrives at 1.2   takes slot 4.0   marker → 6.0   sleeps 2.8
```

Four choices in those few lines, each for a reason:

- **The gap is between request starts.** A request that itself takes 1.5
  seconds owes only half a second more. Pausing after each request finishes
  would make every slow request slower for nothing.
- **Sleeping happens outside the lock.** A thread holding the lock while it
  slept would make everybody behind it wait just to ask for a slot.
- **The clock is `time.monotonic()`, not the wall clock.** The wall clock can
  jump when the computer corrects its time, and a jump backwards of an hour
  would become an hour's wait. A monotonic clock only moves forward.
- **Every attempt waits, retries included.** A retry after "Call limit
  exceeded" is the last request that should jump the queue. When the retry has
  already slept 2 or 4 seconds, its slot has arrived and the limiter adds
  nothing — which the retry checks now prove, because the limiter shares their
  fake clock and any extra wait would show up.

`sync.py`'s own pause between pages is gone. Kept, it would have stacked on top
of the limiter.

### The check that proved nothing

The first version of the threads check released four threads at the same
instant and asserted they went 0.2 seconds apart. It passed. Then, as a test of
the test, the lock was deleted — and it still passed, 20 runs out of 20.

Not because the lock is unnecessary. The gap it protects, between reading the
free slot and moving the marker, is a couple of bytecodes, and the GIL almost
never switches threads inside it. Forcing a switch into that gap with a
one-millisecond sleep made two threads take the same slot at once; the same
forced gap with the lock in place did not. That pair is now a check of its own.

It matters more here than in most projects: spec §7 already notes that the
Windows launcher defaults to the free-threaded Python build, which has no GIL,
and there the race needs no forcing.

What I learned: a check that passes is not evidence until it has been seen to
fail. This one was written test-first and did fail first — for the missing
class. That proved it could see the class was missing, not that it could see
the lock was.

### Not shared between programs

Each program that imports `api_client` gets its own limiter. `collect.py` and
the local site running at the same moment would each keep their own pace and
together go twice as fast.

Sharing a limiter between programs needs somewhere both can see: a lock file,
or a row in a database both open. ADR 0007 just gave the two programs different
database files, and file locking behaves differently on Windows and on the
Linux server. All of that buys the ability to do something with an easy
alternative — not running collect.py while using the local site. On the server
there is only ever one program, so there is nothing to share.

### Run for real

Two syncs started at the same moment, every request's start time logged:

```
  0.03s  user.info    Thread-2
  2.03s  user.info    Thread-1
  4.03s  user.status  Thread-2
  6.03s  user.status  Thread-1
  ...
 40.03s  user.status  Thread-2
 42.03s  user.status  Thread-2
 44.03s  user.status  Thread-2
Benq     done   8585
jiangly  done  11147
```

23 requests, exactly two seconds apart, alternating between the threads until
Benq's shorter history finished. No "Call limit exceeded".

That log is also the next problem. Two visitors at once took 44 seconds between
them; ten would leave the last one waiting minutes, and §9's launch is a blog
post that sends people at once. The pace cannot go up. What the progress page
says while a job waits for its turn can change, and so can whether a stored
history is shown before re-syncing. In §12 for v0.7.

67 checks: 14 schema, 22 database, 7 retry, 8 rate limit, 3 render, 13 web flow.

### Next

`collect.py`: fetch the problemset, then ~2000 users' histories into
`dataset.db`, skipping users already complete. The first question is which 2000
users, since that choice decides who the model learns from — §8's assumption 4
about selection bias starts there.

---

## 2026-09-13 — The limit is exact; the number of requests is not

### Checked against the source

The spec said "roughly one request every two seconds", taken from memory. The
Codeforces API documentation says "at most 1 time per two seconds", with
"Call limit exceeded" past that. An API key unlocks private data such as hacks
during a contest; nothing there says it raises the limit. The pace is fixed.

### What a visitor actually waits for

A visitor waits for the requests queued ahead of them, two seconds each. The
pace cannot change, so the only things that can are how many requests there are
and the order they go in.

**How many.** The 44-second run in the previous entry used Benq and jiangly, two
of the longest histories on the site: 23 requests. A history under 1000
submissions is two requests, `user.info` and one page. Ten visitors like that
arriving together is 20 requests, 40 seconds for the last one. Not minutes.

**In what order.** `RateLimiter` hands out slots to whoever asks next, so ten
jobs interleave and all of them finish near the end. Finishing one job before
starting the next does not help the last visitor, but it helps everyone before
them:

```
ten visitors, two requests each      first done   last done   average
interleaved (now)                        22s          40s        31s
one job at a time                         4s          40s        22s
```

This is the scheduling result from greedy problems: shortest job first
minimises the average wait, provable by swapping any adjacent pair that is out
of order. The catch here is that a job's size is unknown until its first page
comes back.

### Two ideas that the free server cancels

Fetching only a returning visitor's newest page, or showing their stored
history at once, both assume the server still has their rows. On the free
instance a spin-down after 15 idle minutes wipes the database, so the next day
there is nothing to top up or show. Both now hang on the v0.7 storage decision,
which until today was only about counting visits. Recorded in §12.

### A wrong estimate in §7

§7 said 2000 users takes "about an hour". That is one request per user. If
`collect.py` also asks `user.info` separately for every user, it is at least
twice that. Two things to try before writing it: `user.info` accepts several
handles in one call (three came back in one request), and `user.ratedList`
returns every rated user with their rating in a single call, which may make
per-user `user.info` unnecessary for choosing the 2000 at all. Its response is
large, so the 10-second timeout may need to be longer for that one call.

### Something that broke without code

`docs/spec.md` and `docs/devlog.md` were found with the last commit's additions
missing: both files had been replaced, in the same instant, by the copies from
the commit before. Most likely an editor still holding the old text saved it
over the new. Git had the right version and `git restore` brought it back,
but a `git commit -a` would have deleted the rate-limiting entry for good.
`git status` and a look at the diff before every commit is what catches this.

### Next

Unchanged: `collect.py`, starting with which 2000 users, and now also how few
requests per user it can manage.

---

## 2026-09-13 — One request per history

### Measured before deciding

Three things were guessed in the previous entries. All three measured today:

| Request | Result | Size | Time |
|---|---|---|---|
| `user.status` jiangly, no count | 11,148 submissions | 6.3 MB | 2.6 s |
| `user.status` Um_nik, no count | 7,369 submissions | 4.1 MB | 2.2 s |
| `user.ratedList`, active only | 40,929 users; 20,544 rated 1000–1900 | 15.2 MB | 3.6 s |

And 25 random active users rated 1000–1900, whole histories through the real
rate limiter: median 685 submissions, 18 of 25 under 1000, the largest 6,594.
Paging 1000 at a time would have been 41 requests for those 25; whole histories
were 25. The slowest single download was 3.0 seconds.

One worry disappears with the numbers. A 10-second timeout looked too short for
a response of several megabytes, but `urlopen`'s timeout is how long to wait for
the *next* piece of data, not a cap on the whole download. A big response that
keeps arriving never trips it.

### Why sync paged at all

Pages of 1000 existed for one reason: so `/progress/<job>` could count upwards.
At v0.2 that cost almost nothing, because nothing made a request wait. Since the
rate limiter, every page is another two-second turn — jiangly was 13 requests
and about 26 seconds, against 2 requests and about 5 in one go. Most people are
a single page either way, so the saving lands on long histories and on
everybody queued behind them.

So a sync is now `user.info` and one `user.status` with no count. The same two
long histories synced together, request start times logged:

```
  0.02s  user.info    Benq
  2.02s  user.info    jiangly
  4.02s  user.status  Benq
  6.02s  user.status  jiangly
  6.06s  Benq done       8,585 stored
  8.87s  jiangly done   11,149 stored
```

8.9 seconds and 4 requests, where the paged version took 44.6 seconds and 23.
In the browser, Um_nik's 7,369 submissions went from the progress page to the
results table in 4 seconds.

### The progress page lost its number, on purpose

With one request there is no true moment between "none" and "all", so the count
went. The alternative was a simulated bar that estimates progress. §4.1 asks
this page to show a job "without lying about it", and a simulated bar is a lie
that usually gets caught — stuck at 99%. On a product whose pitch is a number
people can trust, the first number a visitor sees should not be invented.

The page now shows the blinking cursor alone at display size, "fetching from
Codeforces", and a sentence that says why it can take longer: everyone takes
turns. The CSS class that held the count was `.progress-count`; it holds no
count any more, so it is `.progress-cursor` now.

### Dropped: fetching only what is new

§12 listed topping up a returning visitor with only their newest submissions.
Under one-request syncs it saves no request — still `user.info` plus one call —
only a couple of seconds of download. And it hid a silent bug. Stop at "the
first submission already stored", and the one stored while it was still being
judged is skipped, so its verdict never arrives. An accepted solution hacked
after an Educational round would keep saying OK for the same reason. A full
fetch gets both right with no extra code. Recorded in §12 as dropped, with the
reason, so it is not proposed again without it.

### For later heavy effects: three layers

Nothing on the site is heavy yet. The rule for when something is — the balloon
experiment, video, anything with a big library — is now in §7.1: plain HTML
underneath, a still image above it, the effect on top only when the device can
run it, and everything served from this site rather than a CDN, because the
common CDNs and Google Fonts are blocked or unreliable in mainland China.

68 checks: 14 schema, 22 database, 7 retry, 9 rate limit and request count,
3 render, 13 web flow.

### What I learned

"Asking for everything at once is fastest" was written in `sync.py` on 09-12 and
was true the whole time. What changed was the cost on the other side of the
trade: a progress count was cheap when pages were free and expensive once each
one waited two seconds. A trade-off written down with its reason is worth
rereading when one side of it moves.

### Next

`collect.py`, starting with which 2000 users. `user.ratedList` gives 20,544
active candidates in the target range, with ratings, in one request.

---

## 2026-09-13 — The typeface moves in

### What was actually known about China

ADR 0006 said the font CDN "is blocked" in mainland China. Checked against
GreatFire, which tests addresses from inside the country: `fonts.googleapis.com`
is *unreliable* — one of its last two conclusive tests, on 2026-08-18, showed
interference — and `fonts.gstatic.com`, which serves the files, was reachable
when last tested in March. So a visitor there sometimes gets IBM Plex Mono and
sometimes does not. "Blocked" was stronger than the evidence.

The part that mattered more was not in the ADR at all. The link to Google's
stylesheet sits in `<head>` and blocks rendering: the browser draws nothing until
that request resolves. When interference means a connection that hangs rather
than one that fails, the whole page stays blank until it times out.

### Is self-hosting slower?

Probably not, and the one advantage people remember for Google Fonts is gone.
A browser used to reuse a font another site had already downloaded from Google;
since 2020 every major browser keeps a separate cache per site, so each site
downloads its own copy anyway. What is left is Google's servers being closer to
most visitors, against two fewer connections to open before the text is final.
Not measured — an estimate of tens to hundreds of milliseconds either way, once
per visitor.

Also a privacy point for `/privacy` at v0.7: every page view used to send the
visitor's address to Google. It does not now.

### Which files

IBM publishes Plex Mono split into subsets by alphabet. "Latin1" covers ASCII,
Western European letters, curly quotes and dashes — every handle, and nearly
every problem name. 17,544 and 17,872 bytes for the two weights, about what
Google was sending. Both were checked against the hashes in IBM's repository
after downloading; `LICENSE.txt` failed that check the first time only because
Git on Windows converts line endings before hashing, and matched with
`--no-filters`. The SIL Open Font License asks for that file to travel with the
fonts, so it sits beside them. `.gitattributes` marks `*.woff2` binary so no
line-ending conversion ever touches a font.

### What falls outside the subset

All 11,401 problem names from `problemset.problems`, checked character by
character against the subset's `unicode-range`: 51 names (0.4%) have at least one
character it does not cover. Nearly all are Russian titles; the rest are `√`,
`⅓`, `θ`, `⟩`, `š` and `ō`.

`unicode-range` in the `@font-face` rule sends each such character to the next
font in `--mono`, one character at a time. On Windows that is Consolas. Rendered
next to Plex, it reads fine and stays aligned, but a Russian title is visibly a
different face — thinner, rounder — and a name that mixes Cyrillic and Latin
letters, like `⅓ оf а Рrоblеm`, shows the change mid-word. IBM's Cyrillic,
Latin2 and Pi subsets would cover all of those except `θ` and `⟩`, which Plex
Mono does not have at all; a browser downloads a subset only when a page uses a
character from it.

### Checked

Two new render checks: no page loads a stylesheet, font or script from another
server, and every `url()` in an `@font-face` is a real file that starts with the
woff2 signature and is served as `font/woff2`. The second exists because a typo
in a font path fails silently — the browser just uses the fallback and says
nothing. In the browser both weights report `loaded`, from `/static/fonts/`,
with no request to Google.

70 checks: 14 schema, 22 database, 7 retry, 9 rate limit and request count,
5 render, 13 web flow.

---

## 2026-09-13 — React for the interactive parts

§12 had React open with three options and a v0.4 deadline. Decided early, at
v0.3: **(b)**, React components mounted into pages Flask still renders. ADR 0008
has the alternatives.

### What a table does and does not need

My first reason was "there will be tables". That is not a reason on its own:
the results page has had a 100-row table since v0.2, drawn by Jinja with no
JavaScript at all. React earns its place when pieces in the browser change each
other — pick a topic in the chart and the table filters; move the target
probability and both re-rank. Written by hand, every change has to be pushed
into every place that shows it, and the bug is the one place forgotten. That is
what the results page is heading towards, and the pet system at v1.5 is more of
the same.

### The honest version of the other reason

I also did not want to switch from (a) to (b) later. Moving later would have
added a build and a mount point without rewriting templates or routes, so this
does not avoid a rewrite; it moves the setup cost forward to before the first
interactive component instead of the middle of one. I would rather pay it once
there.

### What it costs, written down so it is not a surprise at v0.4

- Node and a build step. How the bundle reaches the server is open in §12.
- A JavaScript test tool, because the Python checks cannot see inside a
  component.
- Layer 1 from §7.1 still applies: Jinja draws the page first, and a component
  takes a piece of it over. If the bundle fails, the page still works.
- No Tailwind or component kit comes with it. `style.css` stays the only
  styling system.
- The hours come out of the same budget as §9.

Real-time 3D, if the balloon experiment gets that far, is React Three Fiber —
the same three.js renderer, with ready-made pieces for dropping quality on weak
devices that §7.1's layers need. Whether balloons ship is still v0.8.

---

## 2026-09-13 — Russian titles in the same face

The fallback for characters outside Latin1 looked acceptable on paper and not on
screen. Rendered in the browser next to Plex, a Russian title came out in
Consolas — aligned, readable, and obviously a different typeface — and a name
mixing Cyrillic and Latin letters changed face in the middle of a word.

IBM's Cyrillic, Latin2 and Pi subsets cover every such character in the 11,401
problem names except `θ` and `⟩`, which Plex Mono does not have at all. Six more
files, two weights each, 86,504 bytes in the repository, every one checked
against IBM's hashes. The `@font-face` rules were generated from IBM's own CSS
rather than copied by hand, because a mistyped `unicode-range` fails silently.

Measured in the browser: a page in plain English downloads only the two Latin1
files. Put a Russian title, a `√` and an `ō` on it, and exactly the files for
those characters follow — Cyrillic in both weights because one line was bold,
Latin2 and Pi in regular only. Visitors pay for an alphabet only when they see
it.

---

## 2026-09-13 — Who goes into the dataset

`collect.py`'s first question was not how to fetch 2000 users but which 2000.
ADR 0009 has the decision and the alternatives; this is how it was reached.

### Measured first

`user.ratedList` with `activeOnly=true` returned 40,929 users. Half are rated
1000–1900, the range §2 names. Above 1600 they thin out fast: 835 in 1800–1999,
376 in 2000–2199. Below 1000 are many accounts still in their first six rated
contests, whose displayed rating Codeforces raises in steps, so their number is
not yet their level.

### Stratified, not simply random

A simple random draw from 1000–1999 follows the crowd: about 735 users at
1000–1199 and about 80 at 1800–1999. The model would be weakest for the top of
the audience, and one average would hide that. So: five strata of 200 points,
400 users drawn at random from each, and §9 reported per stratum plus one total
weighted back to each stratum's real share. The weighting is the price —
1000–1199 is 37% of the audience and 20% of the sample, and forgetting to
reweight would quietly describe the sample instead of the people using the site.

### Rating history, because of leakage

The rating-only baseline predicts an attempt from the user's rating. An attempt
from three years ago predicted with today's rating lets the prediction know how
strong the user later became. That is data leakage, and it flatters the baseline
and the model alike, which makes the comparison §9 depends on meaningless. So
every user's rating changes are fetched too: one more request each, about an
hour more, and the alternative is fetching 2000 users again later.

### Filters wait for the analysis

Nobody drawn is skipped. "At least thirty problems" is a `WHERE` clause at v0.5,
and changeable; the same rule applied during collection would be permanent. The
rated list does not report submission counts anyway.

### An idea that was never written down

Before any of this, the plan for testing the model was: hold back a user's most
recent submissions, let the model learn from the earlier ones, and see whether it
predicts the recent ones. Checking the documents turned up only "held-out
submissions" in §9 and "train/test split" in §4 — the actual idea existed only in
conversation. It is in §12 now, for v0.5, with the three details it still needs:
one cutoff date for everyone or each user's own latest submissions, a count or a
share, and whether the unit tested is a submission or a problem. "What counts as
solved?" had no deadline at all; it has v0.5 now, because the harness cannot label
a test attempt without it.

### Next

`collect.py` itself, and the two tables `dataset.db` needs that `nextcf.db` does
not have yet: rating changes, and the record of the draw.

---

## 2026-09-13 — `collect.py`

Written, checked, and tried for real on ten users. The full two-hour run has not
started: the tables it fills were shown first, because changing them after two
hours of collection means collecting again.

### Three commands

`draw` fetches the rated list and stores every stratum's shuffled order. `run`
fetches the problemset, then collects users — whole history and rating changes,
two requests, one transaction — until each stratum has 400. `status` prints the
table. `draw` refuses a second draw, before downloading anything, because a
second draw would silently change who is in the dataset.

### Decisions inside the code

- **The whole shuffled order is stored**, about 21,000 candidates, not just the
  2000. A handle that has vanished is replaced by the next in line; the row
  count per stratum is the population the §9 weighting needs; and a stopped run
  resumes in the same order. Each pool is sorted before shuffling, because the
  API does not promise to list users in the same order twice, and the same seed
  over a differently ordered list gives a different draw.
- **Round-robin across strata.** One user per stratum per round, not stratum
  1000 to completion first. A run stopped after an hour leaves every stratum
  about equally full, instead of a half-dataset of low-rated users that looks
  usable and is biased.
- **Only "not found" skips a user.** Any other refusal — a 403, a proxy's
  error page — stops the run. Recording those as unavailable could empty every
  stratum in minutes while looking like progress.
- **"Collected" is not a column.** It is `users.last_synced`, written in the
  user's own transaction; `sample_strata`, a view, joins the two.

### A bug found on the way, in `api_client`

A history is several megabytes, so a download that stalls halfway is the
likeliest interruption of a two-hour run. Tested against a local server that
sends headers and then goes quiet: `read()` raises `TimeoutError`, and a server
that hangs up early raises `IncompleteRead`. Neither is a `URLError`, so neither
was retried — and in `sync.py` both fell through to "Something went wrong on our
side" for what was only a slow network. They are now retried and, if they
persist, reported as the network failure they are.

### Testing the tests

All thirteen collect checks passed on the first implementation, which after the
rate-limiter lock proves nothing on its own. So `collect.py` was broken on
purpose three ways, each in a throwaway copy:

| Broken how | Caught by |
|---|---|
| fill strata one after another | "a run stopped halfway leaves the strata within one user" — `[3, 3, 1, 0, 0]` |
| shuffle without sorting first | "the same seed draws the same order even if the API lists users differently" |
| treat any refusal as "not found" | "a refusal that is not 'handle not found' stops the run" |

The first attempt at the first mutation changed a counter that the next round
recomputed from the database, so it broke nothing, and "not caught" meant a
broken mutant rather than a missing check. A mutation needs checking as much as
a test does.

### The trial

`draw --per-stratum 2` into a throwaway file, then `run`: ten users, 40 seconds,
4 seconds each — 2000 users is about 2 hours 13 minutes. 11,578 problems
(11,401 from the problemset, the rest ids only seen in histories), 307 rating
changes.

The rating changes did what they are for. One collected user is rated 1843 today
and attempted a 1700 problem in May 2023 at 1515; predicting that attempt with
1843 would have been exactly the leakage ADR 0009 describes. Their first
submissions came before their first rated contest, where "rating then" is
nothing at all — a case v0.5 has to decide, not a zero.

75 checks: 14 schema, 22 database, 9 retry, 9 rate limit and request count,
5 render, 13 web flow, 13 collect.

### Next

The real draw and run, once the tables are agreed.

---

## 2026-09-15 — The real draw, and 800 per stratum

`collect.py draw` against the live list: seed 1918731084, 8,091 / 6,708 /
4,155 / 2,281 / 869 candidates per stratum — about 1,100 more active users than
two days earlier, because "rated in the last month" is a moving window. That is
the reason the draw stores the date it was made.

### 400 became 800

The collection was going to run overnight, and two and a quarter hours of it
would have left the rest of the night idle. So, with 211 users collected, each
stratum was raised to 800: 4000 users, about four and a half hours.

It needed no redraw because the whole shuffled order of every stratum was stored
at the draw — the next 400 per stratum are simply the next in line, the same
users a draw of 800 would have picked. A new command, `collect.py extend`, raises
the number and records the change in `sample_size_changes`. It refuses to lower
it, which would leave collected users outside the sample, and refuses anything
above the smallest stratum, 869, which would make the strata unequal. Three new
checks; 78 in total.

Stopping the first run to restart it was the first real use of ADR 0004 on this
dataset. The process was killed mid-user; afterwards `integrity_check` was clean,
no user had `last_synced` unset, and no submission belonged to an incomplete
user. The half-fetched user had simply never been written.

### Keeping the machine awake

An overnight run on a laptop stops when the laptop sleeps. Changing the power
settings would work and would have to be remembered in the morning. Instead the
collection runs under a Windows `SetThreadExecutionState` request, held by the
process that runs it and released when that process ends — nothing to undo. It
does not stop a closed lid from sleeping.

### Measured while it ran

The first 56 users averaged 783 submissions, which puts the finished
`submissions` table near three million rows and `dataset.db` near 1.3 GB.

---

## 2026-09-15 — The dataset is collected, and v0.3 is finished

### The run

Started 00:56, stopped once on purpose at 211 users to raise the target to 800
per stratum, restarted at about 01:23, finished at 05:24. 3,789 users in about
four hours: 3.8 seconds each, close to the 4 measured on the trial.

No handle was unavailable. No request was retried. Nothing stopped the run that
was not meant to. The screen was off from 01:36 and the laptop stayed awake.

### What is in `dataset.db`

| | |
|---|---|
| users | 4,000 — 800 in each stratum, every one complete |
| submissions | 3,875,775 |
| rating changes | 160,633 |
| problems | 30,082, of which 11,401 are the problemset |
| file size | 680 MB |

Checked: `integrity_check` ok, no foreign-key violations, no user without
`last_synced`, no user outside the sample, no user with zero submissions or
zero rating changes.

One cross-check came free. Every user's rating was recorded twice from
different endpoints — `rating_when_drawn` from the rated list, `cf_rating` from
the last entry of `user.rating` — and all 4,000 agree.

| stratum | median submissions | mean | largest |
|---|---|---|---|
| 1000–1199 | 211 | 368 | 5,690 |
| 1200–1399 | 368 | 651 | 7,114 |
| 1400–1599 | 528 | 886 | 10,725 |
| 1600–1799 | 808 | 1,333 | 13,269 |
| 1800–1999 | 990 | 1,607 | 13,845 |

### Two estimates that were wrong

**Size.** Estimated at 1.3 GB from the first 56 users; 680 MB at the end. The
estimate divided a file size that included a large write-ahead log, and the
problem and candidate tables that are the same size whether 56 or 4,000 users
are collected.

**Submissions per user.** Estimated at 783 from the same 56; 969 over all 4,000.
The medians above are far below the means because a few histories are enormous,
and a mean taken from 56 people in a distribution like that is mostly luck.

Neither mattered — the disk had room either way — but both were stated with more
confidence than 56 users can carry.

### What the data already says

- **Gym is 9.1% of submissions**: 353,922 to 16,874 gym problems, from 2,142 of
  the 4,000 users. Gym problems have no rating and are never recommended. New
  question in §12, for v0.5.
- **1,807 non-gym problem ids are not in the problemset.** The upper bound on
  §12's "one problem, two ids", due at v0.4.
- **4.6% of submissions predate their author's first rated contest**, so there
  is no "rating at the time" for them. For v0.5.
- **61% of submissions are practice**, 26% in contest, 11% virtual, 2% out of
  competition.

### Is 4,000 enough?

Asked last night about going to 6,000. The data answers part of it. For each
rated problem, how many of the 4,000 attempted it:

| problem rating | problems | median attempting | fewer than 10 | 30 or more |
|---|---|---|---|---|
| 800–1100 | 2,405 | 165 | 2% | 91% |
| 1200–1500 | 2,122 | 82 | 7% | 76% |
| 1600–1900 | 2,599 | 47 | 15% | 62% |
| 2000–2400 | 2,777 | 26 | 27% | 47% |

The thin end is the hard problems. But who attempts those is the other half of
the answer: 85% of attempts on problems rated 2000–2400 come from the 1600 and
1800 strata, and 1800–1999 is already 800 of its 869 candidates. More users from
the lower strata — which is where 6,000 would have to find most of them — would
add little where the data is thinnest. If v0.6 shows hard problems are estimated
badly, the lever is more users rated 1600–1799, not more users overall.

### v0.3 is done

| | |
|---|---|
| Rate limiting shared across threads | done |
| `collect.py`, resumable | done, and resumed for real |
| The dataset | 4,000 users, stratified |
| §12 questions due at v0.3 | answered |

78 checks. The dataset is on this machine only, as ADR 0007 intends, and is not
backed up; losing it costs one night.

### Next

v0.4: per-topic solve counts, the rating-only baseline, the topic-breakdown
chart — and before any React is set up, the three things written down for that
moment.

---

## 2026-09-15 — One problem, many ids

v0.4 opened with the two §12 questions due at it. This entry is the first one.
It was supposed to be a filter on the recommender and turned out to be a bug in
the thing v0.4 is actually for.

### The question was only half the problem

§12 said: a problem shared by a Div. 1 and a Div. 2 round has an id in both
contests, the problemset lists one, and a recommender drawing from the
problemset would offer people problems they had already solved. All true.
1,807 of the 13,208 non-gym ids in the dataset are unlisted this way, carrying
146,869 submissions and 48,526 solves across 3,528 of the 4,000 users.

The half nobody had looked at is that **Codeforces tags the two copies
differently**.

```
1292A  NEKO's Maze Game  1400  data structures, dsu, implementation   listed
1293C  NEKO's Maze Game  1400  constructive algorithms, implementation    not
```

"Marcin and Training Camp" manages three ids and three different tag sets:
`1210B` with two tags, `1229A` with three, `1230D` with four.

So a solve was filed under different topics depending on which division its
solver was in. Measured after the map was built: of its 1,527 pairs, 1,142 —
three in four — disagree on tags, and 34,856 solves in the dataset sit on the
wrong side of one. It has a direction. The listed copy is the lower contest id
in 1,493 of 1,527 pairs, which is the Div. 1 half, so the misfiled solves are
the Div. 2 ones, and §2 says the audience is mostly Div. 2.

Per-topic solve counts are the first thing v0.4 builds. So this stopped being a
filter on the recommender and became a correctness bug in the measurement, which
is what moved it to the front of the milestone instead of somewhere inside it.

One suspicion was checked and dismissed on the way. `save_problemset` and
`save_sync` share a writer that replaces a problem's tags every time it sees
one, so a later sync could in principle have overwritten good problemset tags
with worse ones. It had not: all 11,401 problemset problems are stored, and all
11,401 have tags identical to the live problemset. The two copies differ at
Codeforces, not here.

### The database could not answer the question

Nothing in `problems` recorded whether an id was in the problemset. The "11,401
are the problemset" line in yesterday's entry came from `collect.py`'s printed
output, not from a query — the number was true and the file could not reproduce
it. Without that fact stored there is no map to build and no pool to recommend
from, and ADR 0007 requires §9 to be recomputable from the file alone.

That is now `problems.in_problemset`, cleared and re-set on every problemset
fetch so it describes the current fetch rather than an older one — the same
shape ADR 0005 already uses for tags.

### Two methods, and why only one ships

**B, which ships.** Same name, same rating, and exactly one listed candidate.
1,527 of 1,680 unlisted contest ids — 91%.

**A, which does not.** A `CONTESTANT` submission can only be made while its
contest is running, so the earliest one per contest says when that contest
started; contests starting within twenty minutes of each other were run
together, and inside such a cluster problems sharing a name are the same
problem. 325 clusters, 1,251 mapped — 74%.

Both were run against the whole dataset before choosing. They fire together on
1,239 ids and **agree on all 1,239**. That is what made B safe to ship alone:
not that it looked reasonable, but that a method built out of completely
different facts reached the same answer every time it had an opinion.

A is now a check rather than dead code, and it earns its place by being
independent. If Codeforces renames a problem, or a rating moves, or the
clustering window stops being right, the two stop agreeing and something fails
loudly instead of quietly changing §9's number.

§12 warned that name matching alone would not work, and gave `1230D`, which the
problemset lists only as `1210B`, as the awkward case. It is: A maps it to
`1229A`, which is not listed either, so A declines. B goes straight to `1210B`.
Both examples from §12 come out right — `1293C → 1292A` and `1230D → 1210B`.

The 153 ids B leaves alone are mostly not a loss. 134 belong to contests the
problemset omits entirely — April Fools rounds, unrated rounds, contests since
removed — which are unrecommendable whatever happens. The real remainder is 7.

### What it buys

3,360 of the 4,000 users have at least one solve that is invisible without the
map; median 6, mean 13, largest 362. By stratum the count rises steeply, because
stronger users simply submit more:

| stratum | solves the map reveals |
|---|---|
| 1000–1199 | 1,389 |
| 1200–1399 | 3,982 |
| 1400–1599 | 7,043 |
| 1600–1799 | 13,508 |
| 1800–1999 | 16,070 |

### The first migration

Changing `schema.sql` does nothing to a database that already exists — every
statement in it is `IF NOT EXISTS`, which is what makes it safe to run at every
startup and useless for changing a table. So `init_db()` gained `_migrate()`:
each change guarded by a test of what the file currently looks like, so running
it twice does nothing and running it on a half-migrated file finishes the job.

No `schema_version` counter. The guards are the version, they cannot disagree
with reality, and a counter would be a second copy of the truth. When the list
gets long enough to be hard to read, that is the moment for numbered migration
files — not before.

`ALTER TABLE ... ADD COLUMN` on the 680 MB file: **0.0 seconds**, because SQLite
records the column and its default and does not touch a row. The whole
migration, the problemset fetch and the map build together took under two
seconds. Afterwards `integrity_check` was ok, `foreign_key_check` clean, no
alias points at an unlisted problem and no listed problem is an alias.

### A promise that did not survive contact with the work

ADR 0007 left removing `'collect'` from `jobs.kind` for "the next schema change
so one rebuild covers both". This was meant to be that change. It is not.

The premise was that a schema change means rebuilding a table, so a second
rebuild rides along free. Adding a column rewrites nothing, so there was no
rebuild to ride on. Removing a value from a `CHECK` still costs a full rebuild
of `jobs` — rename, recreate, copy, drop — and doing it needs either the table's
definition duplicated in Python or string surgery on the definition SQLite
stores. That is real risk for something with no effect on behaviour, since
nothing writes `'collect'`.

Changing `schema.sql` without migrating was considered for about a minute and is
worse than both: a new database would then disagree with every existing one.
So it stays, with the reason written in the schema next to it, and waits for a
change that rebuilds a table for a reason.

### Found while checking: the server has no problems to recommend

`save_problemset` has exactly one caller, `collect.py`. `web.py` has never
fetched the problemset. So `nextcf.db` knows only the problems its visitors
submitted to, and the rating-only baseline — which runs there — would have had
an empty candidate pool and could only have offered people problems they had
already attempted.

Not built yet, deliberately. It belongs with the recommender, where "the pool
is not ready yet" is a state that has to be designed rather than bolted on. The
free instance wipes the file on every spin-down, so it will be a startup fetch
of one request.

### The React questions

Both answered, both recorded: the bundle is built here by Vite and committed,
Render never runs Node, and a check hashes the component sources at build time
so a forgotten rebuild fails instead of shipping. Building on the host was
rejected mostly because a build failure would take the whole site down, on top
of the cold start ADR 0003 already accepted. Node LTS installed; Vitest decided
and deferred to v0.7, where ADR 0008 already put it.

Tailwind was reconsidered properly rather than waved away, and the old reason
for refusing it turned out to be wrong. ADR 0008 said a component library or a
utility-class framework "would collide with the token file", which lumps two
different things together. A component library ships an appearance, so ADR
0001's argument against Pico.css applies to it. Tailwind ships none, and it can
read CSS custom properties as its configuration, so one source of truth is
achievable. The answer is still no, for a reason that is actually true: React
carries a small minority of this site's markup, so adding Tailwind would mean
two ways of writing styles in one codebase rather than one. The trigger to
recompute it — React carrying the majority, which the v1.5 pet system would
cause — is written into §12 so it is a trigger rather than something that
quietly never happens again.

### Counted

101 checks, 13 of them new. The 78 recorded yesterday does not survive a recount
— summing each script's own "N passed" line gives 88 before today. The number
had been carried by hand; it is now counted by running them.

### Next

The rest of v0.4: per-topic solve counts on top of the canonical tags, the
rating-only baseline recommender with the problemset fetch that feeds it, and
the topic-breakdown chart.

---

## 2026-09-15 — Per-topic solve counts, and a signal that was not there

`db.topic_breakdown()` and `db.problem_totals()`. One `GROUP BY` each over a
user's submissions folded to canonical problems, 13 milliseconds for a
1,803-submission history.

Counting is in problems, not submissions. Three wrong answers and an accepted
one are four submissions and one solved problem, and nobody has practised a
topic four times by failing it three times first. Aliases fold first, so a
Div. 2 contestant's `1293C` and a Div. 1 contestant's `1292A` are one problem,
and the tags come from the canonical copy — the rule ADR 0010 settled this
morning, now with a check that would catch it being broken.

### The column that was supposed to show weakness

The plan was solved and attempted per topic, with the gap between them as the
weakness signal: 5 solved of 40 attempted is a topic someone is struggling
with, 5 of 5 is a topic they have barely opened.

It does not work, and it fails for a reason that is obvious in hindsight.
Across the whole dataset, of 1,817,020 (user, problem) pairs ever attempted,
1,701,748 were eventually solved — **93.7%**. Competitive programmers submit
when they think they are right and then keep going until the problem falls.
The first user checked came out at 95–100% on every single topic:

```
greedy                   393 solved / 402 attempted    98%
dp                       173 / 182                     95%
data structures          123 / 129                     95%
constructive algorithms  192 / 199                     96%
```

A number that is 96% for everybody and every topic separates nobody. The
column stays, because "0 of 30" and "0 of 0" really are different and it costs
nothing, but nothing gets built on top of it.

### What was there instead

Difficulty. Same user, same topics, mean rating of the problems they solved:

```
trees            1800        brute force     1399
graphs           1700        greedy          1348
dfs and similar  1700        math            1329
dp               1546        implementation  1323
```

A 400-point spread where the solve ratio had a four-point spread. So the
breakdown gained two columns: `rated_solved` and `mean_solved_rating`.

Mean rather than median: SQLite has no median, and problem ratings are bounded
and roughly symmetric inside one user's range, which is the case where the two
agree. That is not in tension with yesterday's warning about estimating from 56
users — that was about a heavy-tailed quantity, submissions per user, where the
mean is mostly luck. Ratings are not that.

`rated_solved` is a separate column and not a detail. A third of the problemset
has no rating, and one of the two users checked had topics where the mean rested
on one or two problems. A mean over 2 and a mean over 393 must not look alike in
a chart.

### What the chart is allowed to claim

Not skill. The per-topic means cannot even be compared with each other as they
stand, because tree problems are rated higher than implementation problems for
everyone — a higher mean in trees may be a fact about trees rather than about
the user. Asking how far up a topic's own difficulty range somebody has climbed,
relative to people like them, is exactly what model.py is for at v0.6.

So v0.4's chart describes practice and says so, and §7.1 now records that the
wording changes at v0.6. Writing "you are weak at dp" from these numbers would
be the project claiming the thing it exists to measure, three milestones before
it has measured it.

### ADR 0004 made literally true

That ADR says one gatekeeping function enforces the completeness rule "rather
than remembered in five". It was a sentence inside `get_submissions`, and the
two new queries would have been the second and third place to remember it. It
is now `has_complete_data()`, which all three call. The rule it protects is not
"some rows are missing" but "some rows are missing and nothing says so", and it
only takes one reader that forgot to ask.

Both new functions return None for a user who was never synced or whose sync did
not finish, the same three-case contract `get_submissions` already had.

### Counted

115 checks, 14 new. The most valuable one is that the tags come from the
canonical copy: every other check here would still pass with that rule broken,
and the bug is invisible — a number wrong by one topic, on the page whose whole
job is to say which topics you are good at.

### Next

The chart itself, and the rating-only baseline with the problemset fetch that
feeds it.

---

## 2026-09-15 — The topic breakdown, on the page

`/results/<handle>` now opens with the breakdown and the submissions table below
it, because the table is a log and the breakdown is a shape.

### It is a table, not an SVG

ADR 0001 said "server-rendered SVG for the topic-breakdown chart", and §7 said
"the topic breakdown is the one thing a template cannot give us". The second
sentence is just wrong — a proportional fill is one `linear-gradient` with two
stops at the same position — and the first turned out to be the less important
half of its own decision.

What that ADR actually argued was against a chart library: no runtime
dependency, no canvas, Jinja already has the data, it has to survive with no
JavaScript and appear in a screenshot. A table satisfies every one of those. So
the rule against chart libraries stands and the SVG half is narrowed to charts
whose geometry is not rectangles — the calibration plot §9 wants will be SVG,
hand-written, still with no library.

Three things the table does better, and none of them are close. A screen reader
reads thirty-nine rows of numbers with no ARIA written for it. It reflows —
checked at 320, 375 and 1085 pixels. And it is literally the markup ADR 0008
describes a React island mounting onto: "a table is drawn by Jinja first and the
component takes it over."

ADR 0001 amended, §7 corrected.

### The bar's shape was decided by a failure

First version: the bar had a column of its own, an 8px track with a fill inside
it. Fine on a laptop. At 375px the track measured **2 pixels**.

The arithmetic is not subtle. The label wants 125px, `948/964` wants 71, and
`1776 (926 rated)` wants 141 because it was told not to wrap — 337 of the 343
a phone has. The bar column was the flexible one, so it got what was left,
which was nothing. Adding a minimum would have pushed the page into a sideways
scroll under a chart whose entire point is a horizontal comparison.

So the bar stopped being a column and became the row's own background, a
gradient with a hard stop at the percentage. A background cannot be squeezed by
its neighbours. That is not a fix, it is the failure being made impossible, and
it collapses two layouts into one mechanism that works at every width. The
narrow-screen rules that remain are two lines: let the rating cell break at its
own space, and drop the column gutters one step to `--s1`.

Verified at 320px, the narrowest phone worth worrying about: no sideways
scroll, the longest bar spans all 288 available pixels.

### A floor, and why it is honest

One solve against a best of 948 is 0.1% of the row — a pixel, which reads as a
rendering fault. But "you have solved one" and "you have never solved one" is
exactly the distinction this chart exists to draw, so the width has a floor of
1%, and a topic with nothing solved still gets a true zero and no bar at all.
Exaggerating 0.1% to 1% is the more truthful rendering, not the less: the exact
figure is in the next column, and the bar's job is shape.

### No green anywhere in it

Thirty-nine accent-coloured bars would turn the accent into decoration, and ADR
0006 spends it on one meaning — this is good, or this is where you act. The
bars are `--muted` on the canvas, and the accent is being saved for the
recommendations.

That is the single most tempting edit anybody will ever make to this
stylesheet, so it has a check: any rule whose selector names a chart element and
reaches for `--accent` fails it.

### What the page is allowed to claim

Under the heading, one line: *What you have practised. Not yet how good you are
at it.* Under the chart, the two things that look like mistakes and are not —
the Solved column adds to more than the problems solved, because a problem
carries about three tags; and some solved problems have no tags at all, so no
row can account for them. tourist has 162 of those.

The footnote also says the per-topic averages are not comparable between rows
yet. Writing "you are weak at dp" from these numbers would be the project
claiming the thing it exists to measure, three milestones early.

### Smaller

The header said `v0.2` while v0.3 was finished. Fixed. A stale version number
on a live page is the same class of tell as an unhandled error.

### Counted

127 checks, 12 new. The two that earn their place are the bar widths — a chart
that is wrong is worse than no chart, because it is wrong confidently — and the
accent rule.

### Next

The rating-only baseline recommender, with the problemset fetch at startup that
ADR 0010 says it needs, and which the chart also wants before it can say "you
have never attempted flows".

---

## 2026-09-17 — The rating-only baseline, and the question it could not avoid

The results page opens with five recommendations now. Getting there meant
measuring what the baseline should be before writing it, and the measurement
changed the plan twice.

### Elo's formula is not a baseline for this data

The obvious baseline was Elo's own curve, `1 / (1 + 10^(-gap/400))`, since that
is how Codeforces ratings are built. Checked against 1,578,181 first attempts —
one per (user, canonical problem), with the rating each user had *at the time*
from `rating_changes`:

| user − problem | first try accepted | Elo says |
|---|---|---|
| ≤ −800 | 37% | 1% |
| −200..−1 | 50% | 36% |
| +400..+599 | 72% | 95% |

Several times too steep. People attempt hard problems when they already have a
good chance — the selection effect §8 assumption 4 predicted, now with a number.
A baseline that says 1% where the truth is 37% would lose to anything, and §9's
"beats the baseline" would then be about calibration, not topics.

So the baseline is fitted: a logistic curve in the rating gap, two parameters,
maximum likelihood by Newton's method written out in `model.py`. `a = 0.2550`,
`b = 0.1215`. Fitted on counts per distinct gap rather than 1.5 million rows,
which gives the identical answer — ratings are integers and problem ratings are
multiples of 100, so there are only a few thousand distinct gaps and the counts
are everything logistic regression uses.

The check that matters most on it feeds the fit expected counts from a curve
chosen in advance and asserts that curve comes back out to six decimal places. A
fitting routine only ever run on real data can be wrong forever, because nobody
knows what the right answer was.

### A bug that looked like a finding

The first run of the measurement had "first try" and "eventually" identical in
every row. That is not a property of competitive programmers; it is SQLite. The
query leaned on the rule that a plain column in a `MIN()` query comes from the
row holding the minimum — a rule that only holds when there is exactly *one*
min or max in the query. There were two, so the "first verdict" came from an
arbitrary row, which happened to be the accepted one.

The tell was that the numbers were too tidy. Real data does not agree with
itself to the percent in nine rows out of nine. Rewritten with `ROW_NUMBER()`,
which says what it means and relies on no rule. Two days ago this same trick was
kept out of `_rebuild_aliases` on the grounds that most readers would have to
look it up. It turns out the writer did too.

### The question that arrived two milestones early

§12 scheduled "what counts as solved?" for v0.5. The recommender cannot pick a
problem without it:

- **Eventually accepted** runs from 82% to 99% across 1,600 rating points.
  People keep going until the problem falls, so the curve barely moves. 70% is
  not on it; the fit puts 70% at problems 1,318 points *above* the user, far
  outside anything measured.
- **First submission accepted** runs from 37% to 83%, and puts 70% at problems
  about 490 points *below* the user.

Which also means §1's 70% points the opposite way from the usual advice to
practise a little above your rating, which this curve puts near 50%. §8 calls
70% a guess not established for competitive programming, and this is the first
thing measured that bears on it.

That decision belongs to the author and was not taken silently. The recommender
runs on "first try" with the target unchanged, the page says in words exactly
what its percentage means, and ADR 0012 and §12 record both as provisional.

Also noted: log losses cannot be compared across the two events. "Eventually"
scores 0.207 and "first try" 0.639, and the smaller number means nothing — an
event that happens 94% of the time is easy to predict. Written into §9 so the
harness never compares them.

### A trap written down before anyone falls in it

`baseline.json` is fitted on all of `dataset.db`, and the page should use
exactly that. But the v0.5 harness must not: whatever it holds back for testing
is inside the data this file was fitted on, so scoring the test set with it
gives the baseline a look at the answers, and nothing would warn anyone. The
harness refits on its training portion. It is in ADR 0012 and §9 now, because
by v0.5 the reason would be forgotten and the file would look like the obvious
thing to reuse.

### The problemset reaches the server

ADR 0010 found that nothing but `collect.py` ever fetched the problemset. The web
app now does, in a background thread when it starts — started by `serve.py` and
by `python web.py`, never by importing the module, because every check imports
it and none of them may reach Codeforces. The debug reloader runs `web.py`
twice, so the fetch waits for the child that actually serves; otherwise every
save during development would spend two requests. The results page says "still
loading" until the problemset arrives rather than guessing from an empty pool,
because an empty pool also means somebody has solved everything.

### On the page

Five problems, the rating of each, and the chance — in the accent colour, the
first thing on the results page to use it outside an OK verdict, because it is
the one place anybody is being asked to act. One sentence says what the number
is, and that everybody at the visitor's rating is shown the same five, which is
precisely what the baseline is and what the model exists to fix. An unrated
visitor is told why there is nothing, rather than shown an empty table.

Two things caught in the browser: the centre rating printed as `2800.0`, because
`round(x, -2)` returns a float; and the sentence said "at your rating — around
2800", which reads as if 2800 were the visitor's own rating. Both fixed, the
first with a check.

### Counted

147 checks, 20 new. The staleness check refits the whole baseline from
`dataset.db` and compares it with the committed file, the same way the React
bundle will be guarded.

### Next

The author's decision on the event and the target. Then React takes over the
topic chart, which is where ADR 0008 said it would start.

---

## 2026-09-18 — How wrong the baseline is, and in which directions

Measured to answer two questions: how far the baseline's probabilities are from
what really happens, and what a better model would have to know. Nothing in the
code changed.

### What a log loss number means

| predictor | log loss |
|---|---|
| know nothing — always say 58.9%, the overall first-try rate | 0.6773 |
| Elo's formula, unfitted | 0.9135 |
| the fitted baseline | 0.6392 |

Elo is worse than knowing nothing. Log loss punishes confidence that turns out
wrong far harder than it rewards confidence that turns out right, and Elo says
1% about attempts that succeed 37% of the time. That is ADR 0012's argument in
one number.

The more sobering line is the gap between the first and third rows: knowing the
rating gap takes log loss down by 5.6%. Most of what decides a first attempt is
not in the rating. That is the headroom the v0.6 model has, and it also says
what a realistic win looks like — a few hundredths, not a halving.

### In-sample flatters it, and time is why

Calibration — group attempts by what the baseline predicted, compare with what
happened — measured on the data it was fitted to: an average gap of 2.0
percentage points.

Then fitted on attempts before 2025 only, and scored on the 1,004,413 from 2025
on, which it never saw: 3.4 points, and every band had the same sign. The model
under-predicted everything after its cutoff, by as much as 11.9 points on the
hardest problems. By year of attempt the error drifts steadily, from 6 to 9
points too optimistic in 2016–2018 to 3 points too pessimistic in 2026.

This is illustration, not §9's protocol — the cutoff was picked for the
demonstration. But it is evidence for §12's split question: a random split would
have reported the flattering 2.0, because it mixes every year into both halves.
A split by time reports what happens to a model that is used after it was
fitted, which is the only way it will ever be used.

The likeliest cause is that a rating lags a skill that is changing. Someone
improving quickly solves above their rating until the next contest catches it
up, and the users in this dataset were drawn for being active now. The rating
system itself has also changed over the years — ADR 0009 already notes the
step-by-step scheme new accounts get today. Both are hypotheses. Knowledge
tracing (§11) exists for the first.

### The errors have structure

Mean prediction against real rate, split by things the baseline cannot see:

| | predicted | real | gap |
|---|---|---|---|
| in contest | 63.6% | 60.9% | −2.7 |
| in practice | 54.4% | 56.7% | +2.3 |
| users rated 1000–1199 | 54.0% | 57.9% | +3.9 |
| users rated 1800–1999 | 61.5% | 59.8% | −1.7 |
| constructive algorithms | 59.6% | 53.1% | **−6.5** |
| binary search | 53.5% | 49.8% | −3.7 |
| dp | 52.6% | 53.1% | +0.5 |

Random error would scatter around zero whichever way the attempts were grouped.
This does not: contest attempts fail more than their rating says, practice
attempts succeed more, and a constructive problem is six and a half points
harder to get right first time than its rating suggests — for everybody.

That last row is the first direct evidence for §3's claim that topics carry
information rating does not. It is a property of the topic, before anything is
known about a particular user's skill in it. The per-user part — that one
person is weak at constructive and another is not — is what the model has to
find next.

### Two kinds of wrong

Worth separating before anyone tries to "minimise the gap". Calibration error is
systematic: the baseline says 53% for a group that succeeds 50% of the time,
and that can be fixed. The other kind cannot: one attempt succeeds or it does
not, so even a perfect model saying 60% is "wrong" on four attempts in ten.
Log loss has a floor above zero, set by how unpredictable a single attempt
genuinely is, and nothing gets below it.

And the fit is already the best curve of its shape — that is what maximum
likelihood means. Doing better needs more information in, or a different shape,
not a better fit of this one.

---

## 2026-09-18 — The most accurate model the data allows

The instruction was: add information to the prediction, whatever it costs,
because everything the recommender does later stands on it. Two things were
settled before any of that, and one was corrected.

**Settled: first try, and 50%.** The recommender aims at problems whose first
submission is accepted half the time. Under the baseline that is about 200
points above the user's rating, where ordinary advice puts practice; such a
problem is solved *eventually* about 93% of the time; and an attempt at 50% is
the one that tells the model most about the person making it — in a Rasch model
an item's information is P(1 − P), largest at one half, the reason adaptive
exams work that way. 70% had meant problems 500 points below the user.

**Corrected: "perfect".** No model can know whether one particular submission
will pass; one attempt is a coin toss even to the true probabilities. What can
be had is the lowest log loss on data the model has never seen, and
probabilities that mean what they say. That is what was built towards.

### The order: the harness first

"More accurate" means nothing without something that can say a change made it
worse. So v0.5's harness came before v0.6's model, and ADR 0013 fixed the
protocol before any model was scored: first attempts per (user, problem); a
date split — train before 2025-07, validation to the end of 2025, test from
2026, looked at once; the baseline refitted on train; the user's own terms
refitted month by month from their past only, the way the website will; strata
weighted by population.

The leakage rules got checks rather than comments. Flip every result a user has
after some month, and every prediction before that month must not move by one
bit. It does not.

### The model

Logistic, additive, one term per kind of information, each switched on in turn
and kept only if validation log loss fell (ADR 0014 has every row):

| added | validation | gain |
|---|---|---|
| rating-only baseline | 0.6533 | |
| context: contest or practice | 0.6515 | 0.0018 |
| how hard the topic is | 0.6456 | 0.0059 |
| **how hard this particular problem is** | **0.6195** | **0.0261** |
| the user, beyond their rating | 0.6148 | 0.0046 |
| the user in each topic | 0.6147 | 0.0001 |
| recent history counting more | 0.6139 | 0.0008 |
| the gap's curve allowed to bend | 0.6126 | 0.0012 |
| **the user's rating level itself** | **0.6058** | **0.0069** |
| experience | 0.6049 | 0.0009 |
| position in the contest | 0.6044 | 0.0005 |
| a line in time | 0.6038 | 0.0005 |

Two rows carry most of it. A problem's own first-try record, measured from the
crowd, is worth more than everything else together — rating says how hard a
problem is to solve, the record says how treacherous it is to submit. And the
user's rating level, not only its distance from the problem's: at the same gap,
a 1100 gets it right first time more often than an 1800 does.

Calibration got worse through the first round, from 1.8 points to 3.0, and back
to **1.0** by the end of the second. The time trend fixed it: first attempts
succeed a little more often every year, and a model fitted on the past was
pessimistic about the future until it could see time. In the 45–55% band where
recommendations are chosen: said 45.0%, happened 45.0%; said 55.0%, happened
55.4%. A calibration layer on top made things worse and was left out.

### The row that matters most is the smallest

"The user in each topic" — §3's "fine at greedy, weak at trees" — is worth
+0.0001 added and +0.0002 taken back out. It stays, because it helps, but it is
nowhere near the story §3 tells. Topics matter as a property of the *topic*:
constructive algorithms is harder on a first try than its rating says, for
everybody.

The likeliest reason is the one §8's fourth assumption named before any of
this existed. People choose their own problems. Someone weak at trees attempts
the tree problems they can do, so their record in trees looks fine, and the
weakness is hidden in the choosing. A recommender that chooses *for* them is the
one situation where the signal could surface — so it is not dead, it is
unmeasurable from this data, and it should be measured again once
recommendations are being acted on.

§3 has been annotated with this, not rewritten. What the product can honestly
claim changed; what it is for did not.

### Three bugs in the fitting, all caught by checks built to catch them

**It never converged.** The first full run hit its 60-sweep ceiling on every
fit. An additive model has directions along which parameters trade a constant
without changing a prediction — every user's number up by 0.1, the intercept
down by 0.1 — so the loss is flat and coordinate steps crawl. Each has a closed-
form best point, so the fit now jumps there after every sweep: 6 sweeps instead
of 167 on the synthetic check, and a check recomputes the objective from the
parameters to prove the jumps move no prediction.

**Two directions were missed**, and the check found them: a topic's difficulty
could sit in the topic or be spread across every user's skill in it, or across
every problem carrying it. The topic's gradient sat at 0.06 until they were
added. It mattered beyond speed — a new problem or a new visitor only ever sees
the topic's number, so whatever of it was parked elsewhere, they never got.

**A check that was wrong.** With all the extra columns in, the level column's
gradient read 2.2e-2 and failed. Its curvature was about 8,000, so the parameter
was 3e-6 from its optimum — closer than the tolerance on anything else. The
check was measuring raw gradient where it should measure how far a Newton step
would still move the column. Fixed in the check, not the model.

### What the small runs got wrong

Every ladder was first run on 200 users, to check the code before spending an
hour. On those 200, topic difficulty made predictions *worse*, by 0.0037. On
all 4,000 it made them better by 0.0059 and turned out to be what a new problem
falls back on. A 200-user run exercises code and says nothing about models; the
09-15 entry learned the same thing about a mean taken from 56 users, and it was
true again.

Three regularisation grids put their best value on the edge of the grid, which
means the real best was outside it. Each was widened before the full run.

And the first ladder added each kind of information in a fixed order and kept
it regardless, so a part that only helps in company could not show it. An
ablation was added at the end — the full model with each part taken out — and
it is the table that decides what stays.

### The test

Configuration written into `evaluate.FINAL` and committed first (487c76a), so
the record shows it was chosen without the test set. Then 2026, once:

| | baseline | model |
|---|---|---|
| weighted total | 0.6535 | **0.5989** — 8.4% lower |
| 1000–1199 | 0.6684 | 0.6043 |
| 1200–1399 | 0.6540 | 0.6018 |
| 1400–1599 | 0.6416 | 0.5913 |
| 1600–1799 | 0.6328 | 0.5906 |
| 1800–1999 | 0.6225 | 0.5824 |
| calibration | 4.8 points | 1.6 points |

Every stratum. **§9's first criterion is met.** The model is still about two
points pessimistic in the middle of the range in 2026 — said 45.2%, 47.9%
happened — where the baseline said 45.6% and 51.0% happened.

### Shipping it

`topic_model.json`: the crowd's part, 10,996 problems and 39 topics by name,
244 KB, fitted on all 1,578,181 attempts. The website folds a visitor into it
from their own history, having built their inputs with the harness's own SQL
and derivations — a check compares the two on 25 real users, every field of
every attempt, because the day they differ the site runs a model nobody scored.

One thing was found only by thinking about who will actually visit. The model
learned from users whose rating at the time sat, 99.8% of it, between about 350
and 2370, and its level term is a straight line. At tourist's 3528 that line
would add −1.95 to the log-odds — a thousand points of extrapolation dressed as
a measurement. The shipped model holds the level to the range it saw, and the
page tells anyone outside it that their chances are an extrapolation. The time
line stops 183 days after the newest attempt, so if the monthly refits ever
stop, predictions stop drifting instead of walking off.

### What it cost

- **A third request per sync**, for the rating history. Without it a visitor's
  past would be judged at today's rating and anybody who has climbed would look
  weaker than they are. Ten visitors at once now wait a minute for the last,
  not forty seconds.
- **A monthly re-collection**, about four and a half unattended hours, then a
  refit and a commit. `collect.py` cannot do it yet — it skips users it has —
  so a refresh mode is owed before the first one.
- **About two hours of fitting** across the two ladders, the monthly-refit
  comparison and the test. Pure Python throughout: nothing installed.

### Next

`/how`, which now has a number to hold. `collect.py --refresh`. Then React
taking the chart over, which the reorder moved behind this.

---

## 2026-09-18 (evening) — What the user did lately, and a rating the profile hides

The brief, after the push: find any way at all to make the predictions more
accurate — read what has been published, try what has not been tried here —
and make the site faster wherever it can be.

### Faster pages, steadier picks

**A results page spent 42% of its time scoring problems**, one `predict()` call
per problem, 11,000 of them, on a host with a tenth of a CPU. Most of each
problem's logit does not depend on the visitor at all — context, the problem's
own difficulty, its topics, its position — so `PracticeScorer` works that part
out once per fitted model and adds each visitor's part in one tight loop.
79 ms to 32 ms locally for one real history, 64 ms for tourist's. It is a
second copy of the model's arithmetic, which this project otherwise avoids, so
a check scores every problem both ways, with every column switched on and both
guard rails in play, and fails on any difference.

**The five recommendations reshuffled** whenever the clock moved. For a typical
user 143 unsolved problems sit within half a point of 50%, and the model is
calibrated to about a point and a half — so "the five nearest" was choosing on
noise. Now every problem within 2.5 points of the target counts as equally
right, and the five are chosen among them on something that means something:
the newest first, then each one sharing the fewest topics with those already
picked. The first version picked whatever added the most *new* topics and so
always opened with the problem carrying the most tags — eleven, for one real
user. A long tag list says more about the labelling than the lesson.

### Reading first

What has been measured on data like this, and what of it applies:

- **DAS3H** (Choffin et al., EDM 2019): this model's exact shape — ability,
  item and skill difficulty — plus counts of recent attempts and successes per
  skill, in time windows. The most direct fit.
- **Gervet et al.** (JEDM 2020): logistic regression on such counts did best
  on datasets of moderate size or with very many attempts per learner; deep
  knowledge tracing on the largest, or where precise timing matters most.
  Ours has hundreds of attempts per user, and no deep learning stack.
- **Logistic knowledge tracing** (Pavlik et al.): a recency-weighted share of
  recent successes.
- **Knowledge tracing machines** (Vie & Kashima 2019): this model already is
  one, with the pairs that matter.
- **Debiasing for self-selection** (TSDR, 2026): real, and untestable here —
  the test set chooses its problems the same way the training set does.

### A screen before a fit

A full fit with new columns takes a quarter of an hour, so candidates were
screened first: stack them on the current model's validation predictions, fit
on 2025-07..09, score on 2025-10..12. It answers "is there information here the
model lacks?" in minutes. Gains in log loss:

| candidate | gain |
|---|---|
| overall recent form, 1 hour to 30 days | +0.0023 |
| practice in the problem's topics, 1 hour to 30 days | +0.0016 |
| practice in the problem's topics, all time | +0.0012 |
| recency-weighted success share | +0.0012 |
| a new account's hidden rating (below) | +0.0012 |
| rating dynamics: peak minus current, recent changes | +0.0011 |
| previous attempt's outcome | +0.0007 |
| level × topic | +0.0006 |
| all-time successes | +0.0004 |
| time since the previous attempt | +0.0003 |
| the problem's age at the attempt | +0.0002 |
| having been in the problem's contest | +0.0000 |

### The rating on the profile is not the rating

The screen's second round asked what the rating itself might be hiding, and
Codeforces' own rules answered. Since May 2020 a new account is computed from
1400 but shown 0, and what is shown gets 500, 350, 250, 150, 100 and 50 added
after its first six rated contests. After one contest the profile says 900
less than the rating Codeforces works with. The model read the profile.

| contests so far | hidden | model said | happened |
|---|---|---|---|
| 1 | 900 | 46.3% | 56.7% |
| 2 | 550 | 51.1% | 59.8% |
| 3 | 300 | 55.2% | 58.4% |
| 4 | 150 | 58.1% | 60.3% |
| 5 | 50 | 58.8% | 57.7% |

The error shrinks exactly as the hidden amount does, and 12% of all attempts
in the dataset are by accounts still inside their first six contests.

**The first rule for spotting a new account was wrong.** It took "first rating
change starts from 0" to mean the new system. All 4,000 accounts start from 0
in the API — the ones from before 2020 jump straight to about 1400 after their
first contest, the new ones to about 400. Looking at the first contests of
2020 in order put the switch between contest 1355 (16 May) and contest 1358
(26 May), so the rule is by date.

### The full model

Validation, frozen at its start:

| | log loss |
|---|---|
| round two (ADR 0014) | 0.6038 |
| + the computed rating alone | 0.6031 |
| + practice history | 0.6012 |
| + practice history + computed rating | **0.6010** |
| + practice history + hidden amount as learned columns | 0.6008 |
| + that + rating dynamics | 0.6008 |

History is the prize: 0.0026, every stratum better, a quarter as much again as
all of round two's columns. Refitted monthly, as the product runs, the whole
of round three scores 0.5980 on validation against round two's 0.6007. On top of it the rating's contribution is small,
because a newcomer's rapid improvement already shows in how much they are
winning lately.

**Is the history too fresh to be fair?** Every attempt in the evaluation has
its history counted up to the second before it. The website counts up to the
moment the page is opened, and the attempt comes minutes or days later. So
the whole model was refitted twice more with the history counted as of an
hour, then a day, before each attempt: 0.6007 and 0.6015, against 0.6010 fresh
and 0.6031 without. An hour costs nothing — slightly better, within noise — and
a day keeps three quarters of the gain. The number was not flattered by the
freshness.

**The computed rating was kept over the learned columns** despite 0.0002. That
difference is below what validation can resolve, and the learned version would
be learning partly from how the sample was drawn: everyone in it reached
1000–1999 by September 2026, so its new accounts are the ones that succeeded.
A real newcomer is not preselected to succeed. Adding back what Codeforces hid
is arithmetic that is true of every account. The results page now says so when
it applies — "Codeforces shows you 700 but computes with 1250" — because
otherwise a newcomer sees problems picked for a rating they have never seen.

### Tried and taken out

With history on, a fit needs 33 sweeps instead of 5 to 13. The guess was that
the history columns and each user's own number, both saying how strong a user
is, were undoing each other's steps, so they were stepped together — an exact
Newton step for the global columns and every user's b at once, cheap because
each attempt has one user. Built, checked, measured: still short of
converging after 27 sweeps, against 33 for the plain step to finish. The slow
direction is somewhere else — most likely the topic columns against each
user's topic numbers — and seventy lines that would save a tenth of a fit
at best were deleted.

### Smaller things

- **A sync is two requests again.** `user.info` was fetched for the handle's
  spelling and the current rating, and both were already in the other two
  answers. Two seconds off every sync; the tenth visitor in a queue waits
  40 seconds, not 60.
- **`collect.py refresh`** fetches every collected user again, oldest first,
  resumable, drawing nobody new: the monthly refit can now actually happen.
  A collected user whose handle has gone keeps their rows and their place.
- **The laptop went to sleep for three and a half hours** in the middle of the
  full-model runs. Two of them report 13,500 seconds for work that takes 800.
  Long runs need sleep switched off.

### The test, a second time

Round three was committed in `evaluate.FINAL` (fb5a987) before the test set
was scored for it — on the terms of ADR 0013's amendment: the number is
reported whatever it is, and decides nothing. Nine monthly refits, from 37
sweeps for the first (cold) to 6–12 for the rest, about 75 minutes:

| | baseline | round two | round three |
|---|---|---|---|
| weighted total | 0.6535 | 0.5989 | **0.5934** |
| 1000–1199 | 0.6684 | 0.6043 | 0.5992 |
| 1200–1399 | 0.6540 | 0.6018 | 0.5956 |
| 1400–1599 | 0.6416 | 0.5913 | 0.5855 |
| 1600–1799 | 0.6328 | 0.5906 | 0.5868 |
| 1800–1999 | 0.6225 | 0.5824 | 0.5766 |
| calibration | 4.8 pt | 1.6 pt | 1.5 pt |

9.2% below the baseline now, against 8.4%, in every stratum. The gain on the
test year is twice the gain on validation (0.0055 against 0.0027), which fits
where it comes from: the newer the attempt, the more of it is made by new
accounts and by people in the middle of a burst of practice. The model is
still about two points pessimistic in 2026 — said 45.2%, happened 47.5% —
which is what ADR 0015 expects of a sample drawn on its future rating.

This test set is now spent. The next model is judged on what the October
refresh brings: months no model has seen.

### Next

- The first `collect.py refresh` and refit in October — and with it a fresh
  test window.
- What to do for a visitor with no rating at all, now that Codeforces' own
  answer is known — it computes a new account from 1400, and the 4.6% of
  attempts made before a first rated contest can say whether that works.
- `/how`, which now has a number to hold.

---

## 2026-09-19 — Round four: five more ideas, none of them better

Asked whether anything more could be had, by any method, as long as the
website did not get slower. Read first — item response theory, knowledge
tracing benchmarks, Elo systems with adaptive update sizes, multidimensional
models — then tested the five candidates that would cost the site at most a
multiply per problem. Validation, frozen, against round three's 0.6010:

| candidate | validation | |
|---|---|---|
| each problem its own slope on the rating gap (2PL), penalty 100 | 0.6009 | within noise |
| the same, penalty 30 | 0.6015 | worse: it fits noise |
| topic difficulty depending on the level | 0.6016 | worse |
| the fold-in's half-life 365 days instead of 180 | 0.6010 | no change |
| half of the users in training | 0.6017 | what 2,000 more users were worth |

**2PL** is the textbook step up from this model's shape: a problem that
separates strong and weak users sharply gets a steep slope, a trap that
catches everybody a flat one. The slopes do differ — the middle 90% run from
−0.09 to +0.08 around 0.10 — but knowing them predicts nothing better. The
research summary matches: over a model that already has per-problem
difficulty, per-item discrimination often does not pay.

**Level × topic** was the screen's best remaining candidate at +0.0006 and is
worse in the full model. The screen fitted its weights on the first half of
validation and scored the second; fitted on the training years, the pattern
does not carry forward. A screen says information exists *somewhere near the
validation period*; only the full model says whether it can be learned from
the past. That difference was always there, and this is the first time it
decided something.

**Half the users** costs 0.0007. Doubling the dataset again would be worth
less than that, for four and a half hours of collection and double the
monthly refresh. The model is not short of data.

Every round has been worth less than the one before — 0.039, 0.010, 0.003 for
the monthly refit, 0.003 for round three, nothing for round four — and the
last five ideas moved the number by less than it moves between two random
halves of a month. With this data and this kind of model, the prediction is
about as good as it gets. What would move it is new information: the fresh
sample and the October window for the pessimism, and above all what people do
with problems the site chose for them — the one setting in which a weakness in
a topic can show, because the user did not pick the problem.

Nothing from this round ships; the code stayed in the experiment.

---

## 2026-09-19 — `/how`, and a landing page that had stopped telling the truth

**The landing page was wrong on the live site for two days.** Written at v0.2,
it said the site would *eventually* pick problems at a 70% chance, and then, in
bold: "Right now it does none of that." Both became false on 09-17, when the
recommendations went live, and nothing checked the pitch against the product.
Now it says what the site does and what it can back up, and links to where
that is shown. The version beside the name still said v0.3, and the button
still said "Show my submissions". A check now fails if the landing page claims
the site does nothing, or mentions 70%.

**`/how`** is §4.1's page: what the percentage means, what the model knows
about a problem and about a visitor, §9's number by rating band, and a
calibration table — *when it said 50%, what happened*. It ends with what the
model cannot know, including that it does not claim anybody is weak at a
topic, and why. It is on the quiet surface: prose at the measure, tables for
numbers, no new token.

Two decisions in it:

- **The numbers live in one place in the code**, `web.EVALUATION`, and a check
  compares them with spec §9. The page and the spec making different claims
  about the one number the project exists to publish would be worse than
  either being missing.
- **An honest zero point.** Log loss has no natural scale for a reader, so the
  page gives two: guessing 50% every time scores 0.693, and always guessing
  the usual success rate 0.672. Measured from the second, rating alone gets
  0.019 below it and the model 0.079 — "about four times as far" is a claim a
  reader can check with a subtraction.

Two layout fixes found only by looking: a two-column table of numbers at full
width read as two columns a page apart, so it is now as wide as its contents;
and a header that does not wrap made the first table 9px wider than a 375px
phone, fixed by shortening "Rating at the time" to "Rating band".

v0.6 is done. Next is v0.7.

---

## 2026-09-19 — Recommending to somebody with no rating

Until today a visitor who had never entered a rated contest got the topic
breakdown and nothing else: the model is built on the rating at the time of
each attempt, and they have none. They are exactly the people who most need
to be told what to practise.

**The data for the question was already there, unused.** The harness drops
every first attempt made before the user's first rated contest — 79,453 of
them — because there is no rating at the time. That is what an unrated
visitor's history looks like, and since every decision so far excluded those
attempts, the 2026 ones had never been scored: a fresh test for this one.

**The obvious answer was measurably wrong.** Codeforces computes a new account
from 1400, and after ADR 0015 — the model reads the rating Codeforces computes
with — 1400 was the consistent choice. On validation it made the model too
hopeful: problems it put at 55% were solved first time 49% of the time. The
best start was 1000 (0.5927, against 0.5990 at 1400 and 0.6888 for knowing
nothing), with 1200 close behind. A first contest usually takes a new
account's rating *down* from 1400, and the people who have not entered one
yet are weaker, on average, than the system's starting number.

**The rating-only curve cannot do this at all**: given any starting rating it
scores 0.68–0.72, no better than guessing, because the rating it runs on is
exactly what is missing. The topic model scores about as well on unrated
attempts as on rated ones — most of what it knows is about the problem, and
the rest comes from the visitor's own practice.

**The test, once, as committed (36f0b52):** 0.6271 against 0.6835 for knowing
nothing on 2026's 15,659 pre-rating attempts — and six points pessimistic.
These were people who reached 1000–1999 within months of their first contest,
the fastest newcomers of the year in a sample drawn on its future; a real
unrated visitor was not chosen for that. The start stayed at 1000, as
committed: its error makes problems a little easier than intended, which is
the safe way round for a newcomer, and the page says an unrated account's
chances are less certain.

Shown on the page: "You have no rating yet, so these chances start from
1000 …", checked with a real history re-saved under a handle with no rating.
---

## 2026-09-22 — v0.7 opens by settling three questions

v0.7's row in §10 — nightly re-sync, logging, error handling, tests,
`/privacy`, visit counting — could not be started honestly without answering
two things §12 had been carrying since v0.3. Both were answered before any code
was written, and the second one turned out to be a decision nobody had ever
made.

### Where visit records live

Free tiers move, so they were priced rather than remembered:

| | free | paid | the catch |
|---|---|---|---|
| Render web service | sleeps after 15 idle minutes, ~1 min to wake; 750 instance hours a month | Starter $7/month | a free instance cannot have a disk |
| Render persistent disk | — | $0.25 per GB per month | ends zero-downtime deploys |
| Render Postgres | 1 GB | $6/month + $0.30 per GB | the free one **expires 30 days after creation** |
| Neon | 0.5 GB, 100 compute-hours a month | usage-based | scales to zero after 5 idle minutes, cannot be disabled |
| Supabase | 500 MB | $25/month | **pauses after a week without activity** |
| Turso | 5 GB, 500M rows read a month | $4.99/month | metered on rows scanned |

Two died on their own documentation. Render's free Postgres expires inside a
month, and a free Supabase project pauses after a week of quiet — which is the
state this site is in most days before launch, so it would be paused on the
morning the blog post goes out.

The choice was the one that needs no storage code at all: `nextcf.db` stays one
SQLite file and gains a `visits` table, and before the first stranger arrives
the service becomes a $7 Starter instance with a $0.25 disk. Development
continues free until then, and nothing changes in the code on the day it is
paid for — only a path in the configuration.

What sank the free hybrid was not its price but what it leaves behind. The web
app would still sleep, so the nightly re-sync scheduled in this same milestone
would have no process to run in at night, and a returning visitor's rows would
still be wiped several times a day, which kills showing them anything
immediately. $7.25 buys three things at once: the records, an instance that is
awake at night, and the end of the one-minute cold start ADR 0003 deferred
until before launch. ADR 0017.

A visit is the handle looked up, a random id from a first-party cookie, a page
and a time. No IP address, no user agent, no referrer — which is most of what
makes `/privacy` writable in a paragraph.

### The tenth visitor, and an answer that was never a decision

The queue question had a fact underneath it that nobody had noticed:
**interleaving was never chosen.** Every sync runs in its own thread and
`api_client.RateLimiter` hands the next two-second slot to whoever asks, so
requests from different visitors alternate. That is a consequence of two other
decisions, not a decision.

It was also right, until 2026-09-13. While a sync paged the history a thousand
submissions at a time, jobs differed in size — a dozen requests for a long
history, two for a short one — and interleaving stopped one long history from
blocking everybody behind it. ADR 0004's amendment made a sync one request for
the whole history, and every job has been the same size since. The protection
has had nothing to protect for nine days, while its cost stayed: everybody
waits as long as the last person.

One at a time, in arrival order: the last visitor still waits 40 seconds, the
average falls from 31 to 22, and the first visitor from 22 to 4. It also makes
the progress page able to say something true that it could not say before — a
position. Under interleaving everybody is tenth. So the page gets a position,
an estimate in seconds, and a countdown that moves between polls, and it is
honest because the pace is arithmetic: two requests a job, two seconds a
request, one job at a time.

Simulated on 2026-09-13 and worth remembering as the trigger to revisit: one
ten-request job ahead of nine two-request ones costs 38 seconds average one at
a time against 34 interleaved. The decision holds only while every job is the
same size. ADR 0018.

A returning visitor whose rows are still there sees them at once, labelled with
when they were synced, while a fresh sync runs behind. Under a rush, anybody
with stored rows is served from them and everybody else waits with the
estimate; no cap on the queue, because a cap turns away exactly the strangers
§9 counts at the one moment they arrive.

### The tests were never in the repository

181 pass/fail checks in 14 scripts, plus two read-only API diagnostics, have
been sitting in a directory git ignores since v0.2. From the repository's point
of view this project has no tests, while §10 schedules them at v0.7 and the
definition of done requires them.

They move into `tests/` under the names they already have, because every
document says "a check fails if …". No framework: a runner script and three
tiers — what needs nothing outside the repository runs every time, what needs
the 680 MB `dataset.db` runs on this machine before a commit that touches the
model, and the two diagnostics that touch the network never run inside a test
run. Every file gets read before it is committed, because the repository is
public. ADR 0019.

### Next

Code, in this order: the tests move first, so everything after them is tested
inside the repository; then visit counting and `/privacy`; then the queue, the
worker and the progress page; then the scheduler; then logging and error
handling.

---

## 2026-09-22 — The checks move in

ADR 0019 decided it; doing it turned up four things that had been true only
because nobody outside could see them.

**Three checks found the repository by counting directories upward** —
`parents[2]`, correct two levels down and wrong one level down. Moving them
without noticing would have broken imports in exactly the silent way the move
was supposed to be safe from.

**Every scratch database was created inside the checks' own folder.** Invisible
in a directory git ignores; in the repository it means temporary files in the
working tree. Three empty scratch directories were sitting there from the
morning's crashed run, which is the argument made concrete. They use the system
temporary directory now.

**Every docstring opened with "throwaway check"**, true while they lived
outside and false the moment they became the suite.

**"Run from the repo root" was an instruction the reader had to obey**, and
three files enforced nothing. Each file now goes there itself, so a check run
from any directory behaves identically -- checked by running one from
`C:\Users`.

Two decisions inside the runner are worth recording.

**It refuses to start under an interpreter without the project's
dependencies.** Found by making the mistake: run under the system Python
instead of the project's environment and four checks die on an import, while
two report 21 passed 1 failed and 8 passed 3 failed -- numbers indistinguishable
from real defects, in code that is fine. Half an hour was nearly spent on the
wrong thing.

**A skipped check is not a passed check.** Each file's counter calls a skipped
test passed, because the function returns without asserting anything. With the
dataset tier off that reported "181 passed" for 178 real results. The runner
counts the skip lines back out.

Both tiers pass: 178 passed, 3 skipped in 54 seconds without `dataset.db`; 181
passed in 119 seconds with it.

---

## 2026-09-22 — Counting visits, and a page that admits it

The second half of ADR 0017, built: an eleventh table, a cookie, a recording
hook, `/privacy`, and the two queries section 9 will be read out of.

### Two identities, because one cannot do it

A visit is four things -- the handle looked up if there was one, which page,
when, and a random id from a cookie this site sets. Section 9 asks two
questions of them, and they have to be counted twice because neither identity
answers both.

Counted by cookie, a browser that refuses cookies looks like a new person on
every visit: too many people. Counted by handle, everybody who read the pitch
and left is invisible, and two people looking up the same handle are one:
too few. Neither is the truth. `db.visit_counts()` returns both, so a claim
about section 9 has to say which one it used, and the distance between them is
the honest error bar.

### What is not counted, which took more care than what is

The progress page reloads itself every two seconds (`templates/progress.html`).
Counting page views there would turn one visitor waiting forty seconds into
twenty people, and nothing afterwards could tell that the number was inflated.
So the recording runs from one `after_request` hook with a list of four
endpoints -- the landing page, results, `/how`, `/privacy` -- and four
conditions: a GET, a 200, an endpoint on the list, a database that opened. A
redirect is not a visit either: a stale results page redirects into a sync, and
the visit is counted when the page finally renders, once.

Also not stored: no IP address, no user agent, no referrer. The check asserts
it by sending all three and looking for them in the row.

### The cookie

Random, first-party, `HttpOnly`, `SameSite=Lax`, 180 days, and `Secure` only
when the request really arrived over HTTPS -- which behind Render's proxy means
reading `X-Forwarded-Proto`, because TLS ends at the proxy and the app sees
plain HTTP. A value that comes back malformed is replaced rather than trusted:
it came from the browser, which means it came from outside.

`/privacy` says all of this in a paragraph, and a check holds the page to the
code: it fails if the page stops naming the cookie, stops giving its life in
days, or stops promising no IP address -- the same trick that keeps `/how` and
spec section 9 from drifting apart.

### Twenty checks, then breaking the code on purpose

All twenty passed first time, which is the moment to distrust them. Eight
deliberate mutations, each in a fresh copy of the repository: count the
progress page, drop the status check, trust the browser's cookie, turn off
`HttpOnly`, store the user agent, group days by month, ignore the excluded
visitors, and delete one promise from `/privacy`. All eight were caught, each
by the check meant to catch it.

The first attempt ran them in one copy without rebuilding it, and two mutants
appeared to fail for the same reason -- the second was reading the first one's
damage. A mutation test that shares a working tree can report a false pass, so
each mutant now gets a fresh copy.

### A defect the checks could not find, because they were the defect

Running the real app afterwards showed six visit rows in `nextcf.db` that no
browser had made. `check_templates.py` renders pages to look for leaked
template comments, and it had never needed a database of its own -- until
rendering a page started recording that it was rendered. So the suite was
writing visits into the developer's real database, which on any machine that
matters would be writing into the number section 9 exists to produce.

Fixed twice over: that check gets its own temporary database, and `tests/run.py`
now points `NEXTCF_DB` at a throwaway file for every check, so the next one
that forgets cannot do the same. Verified by counting rows in the real file
before and after a full run: 0.

### Next

The queue and the progress page (ADR 0018), then the scheduler, then logging
and error handling.

---

## 2026-09-22 — The queue, and a page that can count

ADR 0018, built. Syncs now run one at a time in the order they were asked for:
one worker thread, the `jobs` table as the queue, and `claim_job` -- an UPDATE
with `WHERE state = 'pending'` -- as the thing that makes "one at a time" true
even when sync.py is run by hand against the same file while the web app is up.

What that buys is not a shorter wait for the last visitor; the rate limit
decides that. It is that everybody in front of them stops waiting as long as
the last one: first visitor four seconds instead of twenty-two, average
thirty-one down to twenty-two. And it makes a position quotable at all, which
is the whole of what the progress page gained:

    2 syncs ahead of yours -- about 12 seconds.

Both numbers are arithmetic, not guesses: two requests a job, two seconds a
request, one job at a time. The page can only be LATE (a retry inside
api_client waits two seconds, then four), so it says "about", and every reload
corrects it. It reloads itself every two seconds at the front of the queue and
every ten at the back, because somebody with eight syncs ahead has nothing new
to read for half a minute -- and a launch spike of a hundred people polling
every two seconds is a hundred page renders a minute on half a CPU. In between
reloads a nine-line inline script counts the number down; with scripting off
the number simply changes on each reload instead, and nothing else differs.

**A returning visitor never waits.** If a history is already stored, that page
is rendered at once -- labelled "showing what was stored then", with the fresh
sync running behind it. That only works when the rows survive, which on the
free instance they mostly do not; it becomes the common path the day ADR 0017's
disk is attached.

### The check that was blind, and the mutant that proved it

Eighteen checks, all passing, then ten deliberate mutations in fresh copies of
the repository. Nine were caught. The tenth -- the worker running every job in
a thread of its own, which is exactly the thing ADR 0018 forbids -- **passed**.

The fault was in the check's own fake. It counted how many syncs were running
by incrementing a counter after claiming a job and decrementing it in an outer
`finally` that also ran when the claim FAILED, so a mutant in which dozens of
callers lost the claim drove the count below zero, and the assertion that it
never exceeded one could not fire. A fake that lies is worse than no fake: it
makes a check look like evidence. Fixed, the same mutant reports six syncs
running at once.

### Two things the work turned up

**A job whose run throws is now closed by the worker.** `run_sync` writes its
own failures into the jobs row, so anything that escapes it leaves the row
saying "running" for ever -- one worker, so that is both a visitor counting
down on a page that will never change and a queue that never moves again. The
worker marks it failed and carries on. Found by a check that deliberately
explodes a job, which was written to prove the worker survives and proved
something else as well.

**One existing check had to be rewritten rather than fixed.** "Data older than
the freshness window starts a re-sync" asserted a redirect, which is the
behaviour ADR 0018 deliberately replaced. A check encoding the old contract is
not a failure to repair quietly; it is the decision arriving, and the check now
states the new one.

Verified against the running site rather than only in tests: five real handles
queued at once, the page for the last of them said "2 syncs ahead of yours --
about 12 seconds", and a results page whose sync was aged by two days came back
instantly with the banner and a job queued behind it.

### Next

The nightly scheduler, then logging and error handling.

---

## 2026-09-22 (later) — The re-sync becomes a button

The queue shipped an hour ago with a returning visitor's page re-syncing
behind them. Reading the finished page, the author asked the question the code
had answered for everybody: how would the visitor know that is happening, and
who decided they wanted it?

The banner did say a sync was running. Saying so after starting it is not the
same as asking, and two things follow from that.

**Only the visitor knows whether it is worth doing.** The numbers change when
they solve something, which is a fact about their afternoon and not about the
timestamp in the database.

**The requests come out of a shared queue.** This is the part that decides it.
ADR 0018's fourth decision is about the day a blog post sends a crowd; under
the original wording every returning visitor who merely opened a page put two
more requests in front of somebody who was actually waiting for a first sync.
Now a returning visitor costs nothing unless they ask, which is strictly
better exactly when it matters most.

So: the page shows what is stored, says which sync the numbers are from when
they are old, and offers a button. Pressing it queues the sync and lands on
the progress page with everybody else's position and estimate. If a sync for
that handle is already running -- theirs, or another visitor's -- the page
offers a link to it rather than a button that would queue a second.

A form and a POST, not a link: a GET that starts work is followed by browsers
prefetching, crawlers and link checkers, and each would take a turn in the
queue. The button is offered inside the freshness window too, quietly and
without the caveat, because somebody who solved a problem two minutes ago is
exactly who wants it.

Five checks now cover what the page starts and what it does not: reading a
stale page queues nothing, the button queues one and redirects to the queue, a
GET to the same address is 405, a sync already running is offered as a link,
and a fresh page still shows the button. Four mutations -- re-sync behind the
page again, allow GET, forget the running job, never call the numbers old --
were each caught by the check meant for them.

The quiet surface keeps its one rule: the button is bordered, not filled. The
accent means "this is where you act" (ADR 0006), and where to act on this page
is a recommendation, not a refresh.

---

## 2026-09-22 (later still) — The re-sync, third shape: automatic and visible

Three shapes in one day, and the middle one was wrong in a way worth writing
down.

The first version re-synced behind a returning visitor's page and said so in
one sentence at the top. The complaint against it was that the visitor cannot
tell what is happening -- how long, whether it has finished, whether to
reload. The button answered that by taking the thing away: no automatic sync,
press this if you want one. That does answer the complaint, and it answers it
by removing what the complaint was about rather than by showing it.

**Third shape: automatic again, and shown while it happens.**

    ● Re-syncing, 2 syncs ahead of yours — about 12 seconds.
      The numbers below are from the sync above.

Measured in a browser, on a page whose handle was two days stale with two
other syncs queued in front of it:

| when | the line said |
|---|---|
| 1s | Re-syncing, 1 sync ahead of yours — about 8 seconds |
| 4s | Re-syncing, 1 sync ahead of yours — about 6 seconds |
| 6s | Re-syncing — about 3 seconds |
| 9s | Fresh numbers are ready — show them |

Two status requests in the whole minute, because the interval follows the
queue -- two seconds at the front, ten at the back -- and the asking stops the
moment the answer stops changing.

### One sentence, one template

The endpoint answers with the LINE, not with numbers. The obvious design --
return JSON, have the script build the sentence -- puts that sentence in two
places, one in Jinja and one in JavaScript, and the day somebody edits one of
them the page starts saying two different things depending on whether you
waited. So `_sync_line.html` is rendered by the page at first load and by
`/progress/<job>/status` afterwards, and the script only swaps it in. The
fragment carries its own state and its own next interval in data attributes,
so the script knows nothing about the queue's arithmetic either.

Without JavaScript the line is still there, with the numbers the page was
built with. It stops changing; nothing on the page becomes untrue.

### A mutant that was right to survive

Seven mutations, six caught. The survivor set `job_id = None` where the page
looks for a sync already running -- and every check still passed, because
`start_sync` refuses to queue a second job for a handle anyway, so nothing
duplicated.

It was not an equivalent mutant, though. It broke a case no check covered: a
page whose numbers are FRESH while somebody else's sync of that handle is
running showed no line at all. That is the one moment when a visitor most
needs to be told the numbers are about to move under them. A check for it now
exists, and it kills the mutant.

### What this costs, and the lever if it is wrong

Every returning visitor who opens a page spends two requests in front of
somebody waiting for a first sync. The freshness window holds that to one
refresh per visitor per ten minutes, which is why it is accepted -- but the
day a blog post sends a crowd is the day to check it. The lever is written
into ADR 0018: lengthen the window, or start automatically only while the
queue is short. And one thing the button did and this does not: force a
refresh inside the window, for somebody who solved a problem two minutes ago.

---

## 2026-09-23 — Both: the sync starts itself, and the button is there anyway

The third shape kept the automatic refresh and showed it happening; the second
had replaced it with a button. Neither on its own is right, because they cover
different pages.

**Automatic** covers a page that is out of date by the clock: the stored copy
is older than ten minutes, so fetch it and say so.

**The button** covers a page that is out of date in fact: somebody was here
eight minutes ago, has solved something since, and the freshness window tells
them to wait for no reason. Nothing the server knows can tell it that. Only
the visitor can.

So both, and the page shows whichever is true -- the live line while a sync is
running, the button while none is. They never appear together, because "a sync
is running" and "press to start a sync" are not both true at once.

One thing that changed with it: the button now comes back to the results page
rather than sending the visitor to the progress page. That was the right
destination when the button was the only mechanism and the results page said
nothing; now the line there gives the position, the estimate and the end of
the sync without taking away the page they were reading. Landing on a queue
page they will be redirected off again is a round trip ending where it
started.

Five mutations, all caught: redirect to the queue instead of the page, allow
GET, show the button while a sync runs, redirect without starting anything,
and delete the button. 227 checks pass.

Measured in a browser: an old page started its own sync and showed the line
with no button; nine seconds later the same page reloaded fresh with the
button and no line; pressing it brought back the line, counting down, and then
"Fresh numbers are ready".

---

## 2026-09-23 — The upkeep thread, and the half of it that got smaller

`scheduler.py` has been named in §4 since 08-11 as "nightly re-sync of users
already known". Writing it meant asking what it is actually for, and the two
halves came out unequal.

**The problemset half grew.** Codeforces runs contests every week, and a
problem that is not in the pool can never be recommended. The app fetches the
pool once, at startup -- which on the free instance happens several times a
day, so today it is kept fresh by accident. On the paid instance of ADR 0017
the process stays up, and a site running for a fortnight would be recommending
from a fortnight-old pool. The same fetch has never had a retry either: it
logs a failure and gives up, leaving the recommender with no candidates until
the next restart.

**The visitor half shrank**, because of work done this week. It was written
down when a stale page meant a queue and a wait; since ADR 0018 a returning
visitor gets their page at once and the refresh happens behind it in about
four seconds. A nightly re-sync now saves four seconds rather than a wait. It
stays -- a page that is already fresh beats one that becomes fresh while you
read it, and it is the mechanism §9's calibration will need once the site
records what it recommended -- but it is no longer the reason the thread
exists.

### No schedule anywhere in it

The obvious shape is "run at 03:00", and it is wrong for a process that
restarts several times a day and sleeps at night. A plan kept in memory is
repeated on every restart or lost with it; a plan kept in the database needs a
row, a clock and an argument about time zones.

So the thread asks a question instead: *whose history is older than twenty
hours, among handles seen in `visits` in the last thirty days?* Oldest first,
one at a time. After any number of restarts the answer is still right, because
it is computed from rows that are already there -- the visits (ADR 0017) and
each user's `last_synced`. Twenty hours rather than twenty-four so somebody
who visits at the same time each day is always due.

### Visitors first, and the thing that makes this safe

Nothing is queued while any sync is waiting or running. A background refresh
in front of somebody watching a progress page is four seconds they did not ask
for, and the rule also means this can never build a queue of its own: at most
one of its jobs is ever in flight, and under load it does nothing at all. The
problemset is exempt -- one request, in nobody's way.

Fifteen checks, six mutations, all caught: drop the visitors-first guard,
refresh people who never visited, take the newest history instead of the
oldest, move the clock on a failed fetch, stop treating an empty pool as
urgent, and forget to start the thread in serve.py. 243 checks pass.

### Two owners, two requests

Running `serve.py` to see it work printed the same line twice:

    problemset: 11409 problems, 0 aliases
    problemset: 11409 problems, 0 aliases

The entry points started a problemset fetch of their own, as they had since
v0.4, and the scheduler's first tick found an empty pool a second later --
because the first fetch was still in flight -- and fetched it again. Two
owners of "the problemset is current" cannot agree on whether it has been
done.

So the startup fetch is now the scheduler's first tick and nothing else's:
`web.start_problemset_fetch` is gone, the entry points start two threads
instead of three, and serve.py prints that line once. Cheap to fix, and it
would never have shown up in a check -- both fetches succeed, and the site is
correct either way. It only shows when you run the real program and read what
it says.

### What it does today: almost nothing

On the free instance the process sleeps at night and `visits` is wiped on
every spin-down, so "seen in the last thirty days" is usually empty. The half
that works today is the retry of a failed problemset fetch. The rest starts
working the day the site is paid for -- which is the same sentence as ADR
0017's, and the third feature this week whose value is waiting on that disk.

---

## 2026-09-24 — A UX audit, and the three things it was right about

Walked the site as a stranger would, on a phone and on a desktop, and scored
it against Nielsen's ten heuristics: 29 out of 40. The three worst findings
were all logic rather than looks, and all three are fixed.

### The results page was still shaped like v0.1

Its third act was a hundred rows of the visitor's own submissions -- the whole
product, back when the product was "enter a handle, see your submissions".
Measured on a phone: **twelve and a half screens**, nine of them that table.

Cut to ten. Not zero, because the table does one job the rest of the page
cannot: it is the only evidence that this site read *their* history, for
somebody who has just handed over a handle and wants to see their last solve
in there. Ten rows prove it; a hundred bury it, and bury the five
recommendations above them. The page is now 5.7 screens.

### One mistyped character cost two API requests, every time, for ever

Measured: ask for a handle that does not exist, wait four seconds, get the
error. **Reload, and it asks Codeforces again.** A shared link with a typo in
it, or anything that retries, spends the queue everybody else is waiting in.

The fix needed no new table, because the answer was already on disk: a failed
job, with its reason, in `jobs`. A handle refused in the last ten minutes is
answered from that row at once. A handle does not start existing in ten
minutes -- but Codeforces does have bad minutes, so the page carries a button
that ignores the memory and asks again. Reloads now take no requests at all.

Ordering matters more than it looks here: a sync in flight beats the memory,
or pressing "try again" would show the old failure while the new sync ran.

### We knew the browser and still asked it to type its own name

ADR 0017's cookie recognises a returning visitor, and the landing page still
showed an empty box. Now the last handle that worked is kept in
`localStorage` and filled in -- selected, so the first keystroke replaces it
-- with a line underneath that says where it came from and a button that
forgets it.

Deliberately not the visitor cookie: that cookie is counted, `/privacy` says
it is used for nothing else, and that sentence should stay true. A
convenience that never leaves the device keeps it true, and `/privacy` now
says that as well.

### Also found, not yet fixed

Timestamps are machine format everywhere a human reads them
(`last synced 2026-09-23T04:30:17Z`). The live line has no `aria-live`, so a
screen reader never hears that the refresh finished, and the progress page's
two-second reload re-announces the whole page. The topic table is 39 rows with
no action attached. And the difficulty is fixed at 50% with no way for a
visitor to say "too hard" -- which is the next thing, and the one that needs
a decision rather than a fix.

---

## 2026-09-24 — Two words under every problem

The UX walk-through earlier today scored user control 2 out of 4 for one
reason: a visitor who finds all five problems too hard has nowhere to say so.
§7.1 has planned a target-probability control since v0.4, and
`users.target_prob` has sat in the schema since v0.2 with a comment saying
nobody can choose a target yet.

It is not a slider. Under each recommendation there are two words, **too
hard** and **too easy**, and pressing one says two things at once: that
problem goes away, and the difficulty target moves one step.

Both halves are needed, and the argument for each is the other one's failure
mode. Only moving the target, and the problem somebody just pushed away can
still sit inside the window at the new target and come back on the next page
-- which is the single outcome that makes a button feel ignored. Only hiding
the problem, and pressing it three times says "these are all too hard" while
the site answers "fine, not those three".

### The step is five points because that is what visible costs

On the fitted baseline (ADR 0012, a = 0.2550, b = 0.1215 per 100 rating
points) 50% sits 210 rating points above the visitor and 55% sits 45 above.
So one press is worth about **165 rating points**: small enough that two
presses are not absurd, large enough that the list visibly changes. Measured
in the browser on tourist's page: "Aiming at 50%" with five problems at
48-52% became "Aiming at 55%" with five different problems at 53-57%.

The ladder stops at 0.65 rather than 0.70, which looks arbitrary and is not.
0.70 is the value `users.target_prob` was created with, and leaving it
unreachable keeps "nobody has ever chosen this number" something the data can
still say. The other half of that is a new column, `target_chosen_at`: the
column's default is 0.70, the product's default is 0.50, and a visitor could
also choose 0.70 -- without a timestamp beside it those three are one number.

### The inversion

"Too hard" asks for easier problems, which is a HIGHER probability of solving
them. That is the one thing in this feature somebody will get backwards, and
it is invisible in code and obvious to every visitor exactly once. So it is a
named function, `model.nudge_target`, with a check whose first line is the
direction -- and the mutation that flips the sign is caught by it.

### What this is, besides a button

`dismissals` is the first record this project keeps of a visitor JUDGING a
recommendation. §9's calibration needs exactly that kind of row, and so would
the v1.5 pet system. What is still missing is the other half: the site does
not record what it *offered*, so it cannot yet say "you solved two of the five
we suggested" or answer the calibration question for problems it chose. That
is the next piece, and it belongs beside this table.

Fifteen checks, seven mutations, all caught. 263 pass, in 62 seconds.

---

## 2026-09-26 — Two bugs from this week, both about what a page is allowed to claim

A review of the week's code found seven things. Two of them were real
defects we had written ourselves in the last three days, and they went first,
ahead of logging and error handling.

### A typo was counted as a person

`record_visit` decided a visit was "somebody using the site under a handle"
from two facts: the endpoint was `results`, and the answer was 200. That was
true when it was written. Two days later the remembered-failure page arrived
-- a handle refused in the last ten minutes is answered from the failed job
at once -- and it answers 200 too, because that request did work. Reload a
mistyped handle and `visits` gained a row naming a handle that does not
exist, which §9's handle counts would have counted.

The obvious fix is to give that page an error status. It would have worked,
and it would have left the real mistake in place: the visit record was
reading what was *asked for* (the URL) as if it were what was *found*. Any
future page that renders under `/results/<handle>` without being that
handle's page would make the same wrong claim. So the rule moved to the one
place that knows: the results view calls `shown_handle()` when it has
rendered a stored history, with Codeforces' spelling of the handle, and
everything else is a visit with no handle. The typo is still a visit --
somebody came -- it just names nobody.

What status the failure page *should* answer with is a real question, and it
belongs to the error-handling work next rather than to this fix. This fix
does not depend on the answer.

### The undo disappeared exactly when it was needed

"Put back the N problems I hid" sat inside the template branch that draws the
five problems. Dismissals are stored and apply in every state, so the moment
a visitor hid enough to empty the pool -- or the problemset was still loading
after a restart -- the list and the way back vanished together. The empty
state also said "You have solved every rated problem", which was false for
them.

The button now sits after all the branches, and an empty list with hidden
problems gets its own sentence pointing at it.

Five new checks, written first and seen to fail; seven mutations, each in a
fresh copy of the repository, all caught. 268 pass, in 66 seconds.

---

## 2026-09-26 (later) — Errors that say why, and a log that says what happened

v0.7's logging and error handling, ADR 0022. Before starting, the site was
measured breaking on purpose. A mistyped URL, a GET to a button and an
exception in a view all got Flask's white page. A sync that worked left no
trace anywhere. And every remembered failure answered 200.

### The status code is the cause

Three decisions were made before any code: status by cause, no handles in
the log, and the two review findings about the feedback route folded in.

The first needed a column. The obvious shortcut was to read the cause out of
`jobs.error`: "Codeforces rejected..." means 404, "Could not reach..." means
503. That works until either side rephrases a sentence, and then it fails
without telling anyone. So a job now closes with a sentence for the person
*and* one of four words for the program, and `finish_job` refuses one
without the other.

Writing the four words turned up a bug that had been there since the
retries were added. `TemporaryFailure` is a subclass of `RuntimeError`, so a
"Call limit exceeded" that outlasted every retry was caught by the
`RuntimeError` clause and reported as "Codeforces rejected the request". The
site blamed the handle for Codeforces' bad minute. Under the new rules that
would have been a 404. It is now caught first, as `unreachable`.

This morning's entry said a typo is "still a visit, just naming nobody".
Since this afternoon it is not a visit at all. The page answers 404, and
visits count only 200s. The progress page a typo passes through first was
never counted either, so the two paths now agree.

### The log

`logs.py` configures Python's own `logging` once, and only the entry points
call it. Every request gets one line (method, route pattern, status,
milliseconds), every sync gets a start and an end with its cause, and every
unexpected exception is logged with its traceback, where the old `print`
lines kept only the message.

No handle goes in, and it took more care than expected: the handle turned up
in four places. The path of a results page is a handle, so requests are
logged by route pattern. Codeforces' own refusal names the handle, so it
goes to the jobs row and not the log. The old sync failure line printed the
handle outright. And the fourth was found only by reading the finished diff:
Flask logs an uncaught exception as "Exception on <path>", so a results
page that crashed would have written its handle. That line is replaced with
one naming the route. Each of the four has a check that searches the
captured log for the handle it was about.

`/privacy` says the log exists and holds neither handles nor IP addresses.
Reading that page for the edit turned up an older gap: its "whole list" had
never mentioned the too hard / too easy records or the record of fetches,
both of which are kept per handle. It does now.

### The stuck job ADR 0018 predicted

`urlopen(..., timeout=10)` limits each wait for bytes, not the body. A
server sending one byte every nine seconds never trips it, and with one
worker running every sync that stalls the whole queue. Python cannot stop a
thread from outside, so the limit had to go inside the read. The body is now
read in 64 KB chunks, with a 60-second deadline per attempt. The check feeds
it a body that never ends and a fake clock.

### A mutant that survived for a good reason

Twenty-three mutations, each in a fresh copy of the repository. Twenty-two
were caught. The survivor deleted the 500 handler, and nothing changed: the
handler for `HTTPException` was already answering, because Flask wraps an
uncaught exception in `InternalServerError`, which is one. The 500 handler
was dead code, so it is gone. The 500 sentence now lives in the one handler,
a check pins it, and the replacement mutation is caught.

### Seen on the first real run

The log's first minute under waitress showed a `GET (no route) 404` after
every page: the browser asking for `/favicon.ico`, which the site has never
had. It was invisible until requests were logged. The icon is a design
decision, so it waits for v0.8.

24 new checks; 292 pass, in 68 seconds.

---

## 2026-09-26 (evening) — v0.7 closed, with two things carried on purpose

§10's row for v0.7 listed eight things. Six are built: the nightly re-sync,
logging, error handling, the tests, `/privacy` and visit counting. The
header says v0.7.

Two are carried to later, and §10 now names them rather than letting "done"
cover them:

- **Storage that survives restarts.** The code needs nothing more. ADR 0017
  decided that the disk is paid for just before the first stranger arrives,
  because until then every visit recorded is the author's own, and §9
  excludes the author.
- **Component tests (Vitest).** ADR 0011 put them in v0.7, and there is no
  component. The React topic chart was moved behind the model on 09-18. The
  decision taken today ties Vitest to the first component rather than to a
  milestone, and ADR 0011 is amended.

Writing that amendment turned up something the documents had wrong. The
"staleness check" ADR 0011 relies on, the one that fails when a component is
edited and not rebuilt, was never written. There has never been a bundle for
it to guard. The ADR described it as if it existed. It now says the check
arrives with the first bundle, and the first commit of a bundle must include
it.

The README had fallen three milestones behind in places. It still said
"still to come: `scheduler.py`" and "181 checks in 14 scripts". Two comments
in `web.py` still promised v0.7 work, and one of those promises, a re-sync
that stops early, was dropped on 09-13. All of it now describes what exists.

Next is v0.8: the design pass, and every unhandled state made deliberate.
Before launch, separately: the paid disk, then the author-exclusion settings
on Render, then checking that the database file really is on the disk.

---

## 2026-09-26 (night) — Fifty kept, and a floor that finally says so

The last two review findings on the too hard / too easy buttons (ADR 0021,
amended).

### Anybody could hide everything for anybody

With no accounts, that is by design (§5). What was not designed was the
size. A handle could hold one dismissal per problem, about 11,000, and a
script could press for as many handles as it cared to sync. Two answers were
on the table: refuse the press at a cap and ask the visitor to put some back,
or let the new one push out the oldest. The author chose pushing out, at 50
per handle. It never turns a visitor away, and a problem hidden 50 presses
ago may come back, which the page says once a visitor reaches the cap.

That choice also answered half of an open question, whether a dismissal
lasts forever: not past 50 newer ones. Whether it should also expire with
time is still open.

The delete runs in the same transaction as the insert, ordered by time and
then by rowid. The rowid part is not decoration. A mutation that dropped it
was caught, because the check presses 51 times inside one second and time
alone cannot tell those presses apart.

### The floor

An 800-rated visitor asking for easier problems hits the bottom of
Codeforces: nothing is rated below 800. ADR 0012 wrote that down on 09-17,
but the page never said it. The third "too hard" returned the same five
problems, which reads as a broken button.

The page now names the wall it has hit. Either no problem left reaches the
target (the floor, or its mirror image for a very strong visitor), or the
target is at the end of its ladder. The first is shown first, because it is
the one that explains an unchanged list.

One mutation survived the first round of checks. Measuring "misses the
target" without the model's band would call five problems a point under
50% a floor, and none of the real pages in the checks ever landed all on one
side. A check now asks `target_limits` about that case directly, and the
mutation is caught.

8 new checks; nine mutations in fresh copies, all caught in the end. 300
pass, in 62 seconds.

---

## 2026-09-26 (late) — An audit that looked at what is recommended, not how

The site was walked as a stranger would walk it, on desktop and phone, and
the recommender was run for real users. The earlier audit (09-24) scored the
pages; this one checked the five problems. The problems were the finding.
Nothing below is fixed yet. It is written down so the decisions are made on
measurements rather than memory.

### The five problems are chosen on a probability measured under selection

The recommender was run exactly as the site runs it, at the default 50%, for
60 users drawn at random from the dataset (a scratch copy; the dataset itself
was not touched):

| | picks, out of 300 |
|---|---|
| rated 500 or more **above** the user | 102 (34%) |
| rated 500 or more below | 15 (5%) |
| a "hard version" whose easy version the user has not solved | 18 |
| tagged `*special` (Kotlin Heroes, April Fools, Russian-only rounds) | 13 |
| median spread between the easiest and hardest of the five | 1,000 rating points |

At the easiest target, 65%, 25% of picks are still 500 or more above the
user. The difficulty ladder cannot fix this, because the cause is per
problem.

The cause is §8's fourth assumption, at full strength. For users rated
under 1300, the model gives 2233E2, a 2300-rated "difficult version", a 51%
first-try chance, and gives Watermelon (4A, rated 800) 38%. Among the 188
dataset users who attempted 2233E2, 58% were accepted first time, because
nearly everyone attempts the hard version after solving the easy one. Among
those who attempted Watermelon, many were on their first submission ever.
The model is calibrated on attempts people **chose**. The site offers
problems it chose **for** them, and there it is confidently wrong at the
hard end. ADR 0012 and ADR 0014 both predicted the direction. Nobody had
measured the size.

Seen on the page: a 1491-rated visitor got problems rated 1000 to 2300,
all at 49–50%. Pressing "too hard" on the 2300 one moved the target to 55%
and brought back problems rated 2400 and 2500. At 65% the list still held
two problems rated 2300.

The `*special` finding is worse than a bad number. 2199A was recommended at
"1000"; it is from Kotlin Heroes: Episode 14, and Codeforces accepts only
Kotlin for it. 371 such problems are in the pool.

### Bugs confirmed by running them

- **A double-click moves the target twice.** Two identical POSTs from one
  press moved it 65% → 55% while hiding one problem.
- **The upkeep thread can stick on one handle forever.** A handle whose sync
  keeps failing, for example one renamed on Codeforces, keeps the oldest
  `last_synced`, so every tick picks it again. Five simulated ticks
  refreshed the same dead handle five times and nobody else. It cannot happen
  on the free instance, where `visits` does not survive; it will on the paid
  disk.
- **A pasted profile URL, or `@handle`, is refused.**
  `https://codeforces.com/profile/tourist` answers "There is nothing at this
  address".

### Friction, confirmed on the page

- On a 375px phone, the handle field is below the fold on the landing page.
- "Too hard" and "too easy" are 62×16 pixels, 16 pixels apart, and do
  opposite things.
- The target can only be moved back by hiding more problems, and "put back"
  does not reset it.
- Pressing either button gives no confirmation. The only sign is "Aiming at
  55%" inside a paragraph, and the page jumps to the top.
- Nothing on the results page explains why a 1000-rated problem and a
  2300-rated one both say 49%.

---

## 2026-09-26 (later that night) — The fixes that did not need the model

The author read the audit and chose to fix, now, everything in it that
does not touch the model.

**No `*special` problems in the pool** (ADR 0010, amended). Kotlin Heroes,
April Fools and the other rounds with rules of their own are left out by
their tag. The model still learns from them; they are only never offered.

**The same answer twice counts once** (ADR 0021, amended). The first
design was a read-then-write, and the obvious argument for replacing it
turned out to be wrong in an instructive way. A mutation that put the
read-then-write back survived the concurrent check, twice. Two requests
arriving at the same instant *could not* move the target twice, because
the route computes the new target from what it read, and both read the
same number. The double move needs the second request to arrive after the
first has committed. That is the case the stored row stops, and the
sequential check covers it. The survivor was equivalent, and the docstring
that said otherwise is corrected.

**A failed sync counts as a try** for the upkeep thread (ADR 0020,
amended). A mutation that skipped a failed handle *for ever* survived the
first check. Now a second check holds that the handle is tried again once
its twenty hours pass.

**A pasted profile address, or `@handle`, is read as the handle.** Writing
the check turned up a second half nobody had seen. The box had
`maxlength="24"`, and a browser cuts a paste to that before sending it. So
even a perfect server would have received `https://codeforces.com/p`. The
box now takes 100 characters, and a check reads the limit off the rendered
page.

**`/how` says what its calibration table is true of**: attempts people
chose themselves. On the problems the site chooses, especially far above
the user's rating, the model is likely too hopeful. Spec §8's fourth
assumption now carries the audit's numbers.

9 new checks. Ten mutations, each in a fresh copy of the repository: nine
caught, one equivalent. 309 pass. The dataset tier was run as well, because
a query changed: 311 pass, and `dataset.db`'s modification time is the same
before and after.

Still open, and the author's to decide: the model itself.

### One candidate, measured before choosing

The author's first idea was to leave out problems whose success rate is not
real. Made concrete, that means offering a problem only if people near the
visitor's rating have actually attempted it, using their rating at the
time. Measured on the same 60 users:

| offered only if at least this many attempters were within 200 of the user | pool, median | picks 500+ above | hard version without the easy one |
|---|---|---|---|
| no rule (today) | 10,536 | 35% | 18 |
| 10 | 5,722 | 26% | 15 |
| 30 | 3,278 | 18% | 15 |

It helps, and it does not fix it. 2233E2's attempters were mostly rated
1500–2100 at the time, so it passes the rule for most users. What made them
succeed is something rating does not show: they had solved E1 first. The
selection is on preparation, not only on level.

*Corrected the same night by the screen below: that last explanation was
only partly right.*

---

## 2026-09-26 (night) — The screen that said no, and why that settles it

The author chose three steps for the model: screen a new input, add a guard
rail, then record what is recommended. This entry covers the first.

The candidate was "solved the easier version first". It is observable, so
unlike the bias itself it could be measured. The method is ADR 0015's.
Round three is fitted on train and frozen at the start of validation; it
reproduced **0.6010** exactly, as ADR 0015 recorded. The candidate columns
are stacked on its predictions, fitted on 2025-07..09 and judged on
2025-10..12, against the same stack without them as the control. The test
set was not touched.

| | 2025-10..12 | gain |
|---|---|---|
| control (recalibration only) | 0.5976 | |
| + later version, easier solved first | 0.5976 | 0.0000 |
| + other problems of the same contest solved before | 0.5970 | +0.0006 |

It does not go in. The reason matters more than the number:

| validation attempts on a later version (E2, E3, ...) | attempts | happened | round three said |
|---|---|---|---|
| the easier one NOT solved first | 1,121 | 40.1% | 41.0% |
| the easier one solved first | 1,880 | 43.2% | 39.2% |

**On attempts people chose, the model is already right, even for those who
skipped E1.** They succeed 40% of the time because they are exactly the
people who judged that they could. The selection is not on any one thing a
column could record. It is on the choosing itself. So the bias the audit
found cannot be measured from offline data, let alone fixed with it; ADR
0015 said this in one sentence, and now there is a number behind it. The
same-contest column's +0.0006 is the size level × topic had in ADR 0015's
screen before it got worse in the full model, and it does nothing for
recommendations, so it is parked.

### The guard rail, measured before it is built

On the same 60 users, with two rules that do not change a single prediction:
offer a problem only if enough people near the visitor's rating attempted
it ("support"), and never offer a later version before the easier one is
solved.

| support near the user | easier version first | 500+ above | later version without the easier one | spread of the five |
|---|---|---|---|---|
| — | — | 35% | 19 | 950 |
| — | yes | 36% | 0 | 1,000 |
| 30 | yes | 17% | 0 | 750 |
| 60 | yes | 12% | 0 | 700 |

The version rule on its own removes its 19 problems, and the model simply
fills the slots with other problems far above. Support does the work on
level.

It has a hole. The dataset holds users rated 1000–1999, so almost nobody
near 2400 attempted anything:

| visitor rating | problems with 30+ attempters near them | 60+ |
|---|---|---|
| 800 | 1,494 | 963 |
| 1500 | 4,082 | 2,650 |
| 2000 | 2,274 | 968 |
| 2200 | 371 | 4 |
| 2400 | 0 | 0 |

Built as it stands, the rule would give a 2400-rated visitor an empty page.
A visitor outside the data's range has to be looked up at the nearest
rating that has support, and told so, which is what `level_range` already
does for the model's straight lines.

---

## 2026-09-26 (still that night) — The guard rail, built

ADR 0023. The author chose 30 attempters, the easier version first, and the
nearest covered rating for visitors outside the data.

`support.json` holds, for every problem, how many people attempted it at
each rating (bins of 100, the rating Codeforces computed with at the time).
It is 470 KB and covers ratings 800–2100. `model.py build-support` wrote it
in a minute without refitting anything, and `fit-topic` writes it from now
on, so the monthly refresh gains no step. `dataset.db`'s modification time
was the same before and after.

Through the site's own code, on the 60 users: picks 500+ above the user
went from **35% to 20%**, later versions before the easier one from **19
to 0**, and nobody fell back to the unguarded list. The estimate before
building was 17%; the gap is the rating used, and 20% is the number that
describes the site.

In the browser, the 1491-rated visitor from the audit now gets five
problems rated 1300–1900, where before it was 1000–2300. "Too hard" once
moves the list to 900–1800, where before it brought 2400 and 2500. At 65%
one 2300 still comes through. Looking at why showed the limit of the rule:
classic hard problems such as 600E "Lomsat gelral" were attempted by 227
people near 1491, because mid-rated people work through them from training
lists. Support cannot tell a problem people studied from one they could
solve cold. The remaining 20% is that, and only a record of what was
recommended can measure it.

For tourist, the page stacked two notes both beginning "Your rating is
outside…": the model's level range, and now the guard rail's. They are one
sentence when both apply. `/how` states the rule, with the threshold read
from the code rather than typed.

11 new checks, and a dataset-tier check that `support.json` is still what
`dataset.db` says. Ten mutations in fresh copies, all caught. 320 pass.

---

## 2026-09-26 (the last of it) — Writing down what was recommended

ADR 0024, the third of the author's three steps. `recommendations` holds
one row per (handle, problem), written the first time the problem is shown,
with the chance as computed. Outcomes are read from `submissions` when the
report runs: the first submission after the showing, with problems tried
before the showing left out. The report is `python db.py`, next to the visit
counts. `/privacy` says it exists. The page does not use it yet; the
author's call is to wait for data first.

It starts counting nothing until the disk is attached (ADR 0017). It is
there so that the day strangers arrive is also the day the product's claim
starts being measured on the problems it chose, which is the one place
§9's number never looked.

A mutation survived for a reason worth writing down. Breaking the alias fold
in the report passed every check, because the checks' fixture never cleared
a visitor's submissions. One check's accepted submission was still there
for the next, and the alias check passed without reading the alias at all.
The fixture now starts each check clean, and the mutation is caught. The
bug was in the checks, not in the code. It is the same kind of failure as
the shared working tree that gave a false pass on 2026-09-22 ("Counting
visits, and a page that admits it"): state left over from one run, read by
the next.

10 new checks; ten mutations in fresh copies, all caught in the end. 330
pass.

---

## 2026-09-26 (after midnight UTC) — Problems by topic, and the first React component

The author moved per-topic recommendations out of v1.5 and into v0.8,
changing the spec first, as §5 requires (ADR 0025). The design had three
decisions. The author chose against the recommendation on all three: fill a
small topic to five, a target per topic, and React now rather than plain
links. Each alternative is recorded in the ADR, and the build holds to the
choices.

### What was built

- **Server.** `?topic=` on the results page, validated against the topics
  the pool can hold. A `topic_targets` table. Presses carry their topic and
  move only that topic's target, while hiding stays global. A small topic's
  empty places are filled from problems that did not pass the guard rail,
  marked row by row. `recommendations.topic` records which list a problem
  was first shown in. And a data route,
  `/results/<handle>/recommendations?topic=`, which calls the same view the
  page does, so the two cannot disagree.
- **Page.** Every topic in the table is a link that works without script,
  and topics never practised sit on a line of their own.
- **Component.** The first npm packages: eight, into `frontend/` only, with
  the author's consent for the list. A React component takes over the
  recommendations and the topic table. Choosing a topic swaps the five in
  place, the address follows, the back button works, and focus moves to the
  new heading. If the fetch fails, it goes where the link goes. The bundle is
  229 KB, 72 KB compressed, and loads after the page is drawn.
- **ADR 0011, kept.** The staleness hash (Vite writes it, Python recomputes
  it, line endings normalised) and Vitest arrived with the first component,
  as that decision was amended to require.

### What only the browser found

Clicking through a real page found three things no check had asked about,
and each now has one:

- **A hard version on a topic's list, its easy version unsolved.** 1249C2 is
  tagged meet-in-the-middle and 1249C1 is not, so on that list the easy
  version was not in the pool and the rule found nothing to wait for. It now
  looks in everything the visitor has not solved.
- **`choose()` ignored the target outside the band.** With too few problems
  within ±2.5 points it widened the band, up to everything, then picked by
  topic and contest alone: 15% and 73% were chosen at a target of 50% over
  nearer problems. The fix was made because topic lists hit it all the time,
  but it lives in the shared chooser, so it also changes the overall five
  for very strong visitors. It changes no prediction.
- **Five scattered around the target, unexplained.** 30%, 31%, 63% on a
  50% list straddle the target, so neither wall applied and the page said
  nothing. Now it says the topic has few problems near the target.

One check was wrong rather than the code. An "ordinary page" check asserted
the new scattered note was absent. The fixture it used really does have
only two problems near 50% for its visitor, so the note was true of it. The
assertion went, with a note saying why, and the rule is checked directly.

### How it was checked

18 server checks for topics, 11 component tests, 6 bundle checks. Twenty
mutations, each in a fresh copy of the repository. For the component ones,
the copy is linked to the real `node_modules` rather than copying 78 MB each
time, and the real folder was confirmed intact before and after. All
twenty were caught. 368 pass; the dataset tier 372.

---

## 2026-09-27 — Practice plans, and a handle the site remembers

The author compared the incumbent's Training Lab and named two things this
site lacked: the five it gave you were not kept anywhere, and a returning
visitor typed their handle again. The spec came first. §5 kept "no
accounts" for v1.0 on a separate argument: remembering who you are needs no
account, and proving a handle is yours is v1.5 (§11). Then ADR 0026.

### What the author decided

The five on a page are a plan, made automatically the first time a list is
shown. Each problem in it is settled once: solved (read from the synced
history), or too hard, or too easy. A press moves the target for the next
plan and leaves this one's five alone. A plan ends only when the visitor
asks, by "next five" or "swap the five", and ended plans are listed. On the
landing page, "Continue as <handle>" is one press back to the page this
browser last looked up.

### What the build decided, and why

- **One plan per list**, the overall five and each topic's, as each already
  has its own target. A partial unique index (a uniqueness rule that
  applies only to rows matching a condition, here `state = 'active'`)
  stops two tabs from making two plans at once.
- **Solved is derived.** An accepted submission between the plan's start
  and end, under the canonical id, read from `submissions`. Nothing to keep
  in step with a rejudge.
- **A plan keeps what it was made with:** each chance, the target, the
  guard rail's notes, and the two ratings the chances were worked out at.

### What the checks found

- **"Swap the five" gave back the same five.** Nothing about them had
  changed, so they were still the nearest to the target. Now what a list's
  plans held in the last week sits out that list. Only the last plan would
  alternate between two sets on repeated swaps, and for good would be
  hiding without a way back. The week is a first choice.
- **A press hid a problem everywhere but marked it in one plan only.** In
  the other plan it stayed "to do", with buttons that did nothing, because
  the same answer twice is ignored. A press now settles it in every running
  plan.
- **The notes read today's rating while the chances used the plan's.** A
  contest mid-plan would have left "these chances use 1250" beside chances
  worked out at another number. The plan now stores both ratings.
- **A double-click on "swap" would end two plans:** the first press ends
  one and the page makes the next, then the second press ends that. The
  form now names the plan it ends.
- **Two mutations survived at first**, and both showed a check asking the
  wrong question. Choosing again on every view looked identical, because
  the unique index refused each new plan and handed back the old one. It
  was not identical: the chooser ran on every view, and a plan vanished
  when its pool was hidden away. There are now checks for both. And a check
  for "forgetting the handle hides the continue box" looked for an id the
  page mentions in two places. It now looks for the line that hides it.

### What only the browser found

With a remembered handle, the landing page had two bright buttons doing one
thing: "Continue as imnothackr" at the top, and the form below filled in
with the same name. The form is now left empty while the continue box is
shown, and the box has its own "Use another handle".

### How it was checked

28 plan checks and 5 new component tests; four older check files changed
from "the five change on a press" to "the plan keeps its five, the next one
moves". Twenty-nine mutations, each in a fresh copy: all caught in the end.
Clicked through in the browser at desktop and 375px: a plan across a
sync, a press, a swap, a topic's plan through the component, the history,
the continue box. 401 pass; the dataset tier 405.

---

## 2026-09-28 — The plans did not survive the night

The author came back to the live site and the Past plans were gone, along
with the plan, the targets and the hidden problems. No bug: the free Render
instance spun down after 15 idle minutes, and a free instance keeps its
files only while it runs. The live site no longer knew the handle at all
and started a fresh sync.

ADR 0017 predicted exactly this and deferred the paid disk until launch,
because until then every row on the server would be the author's own test
data. Practice plans (ADR 0026) break that reason. The author now uses the
site to practise, and a plan's whole point is that it stays. So the
question is open again, a month early.

The price was checked again rather than quoted: Starter $7 a month plus a
1 GB disk at $0.25, the same $7.25 as on 2026-09-22. Three options were set
out: pay now; keep the free instance until launch and practise on a local
copy; or a free hosted database, which ADR 0017 already turned down. The
author has not decided yet.

Until then, every push also wipes the live database, since a deploy starts
a new instance.

---

## 2026-09-28 — How far off is the model, per person?

The author noticed that "too easy" moves the target but teaches the model
nothing. A problem called too easy at 50% was really easier than 50% for
them, yet the next plan's chances are on the same uncorrected scale. The
discussion that followed designed an adaptive staircase for the target: one
step per plan, growing ×1.5 while the evidence keeps pointing the same way,
and first-try results voting alongside the buttons. The size of the first
step depends on how wrong the model usually is about one person, so that
was measured first rather than guessed.

**Method.** Round three, fitted on train only (35 sweeps, 839 s), predicting
validation (2025-07 to 2025-12) with the monthly fold-in, which reproduces
the recorded 0.6010. For each user with at least 20 validation attempts,
one number δ is fitted: a shift in log-odds that makes the model best fit
their outcomes. A user's δ from a few dozen attempts wobbles by luck, so the
real spread between people is separated from that noise the way a
meta-analysis does it (DerSimonian–Laird). Results are in percentage points
at 50%. dataset.db was opened read-only.

| | topic model | rating-only baseline |
|---|---|---|
| users | 2,088 | 2,088 |
| overall bias | +0.8 | +1.5 |
| real spread between people (sd) | **4.1** | 9.4 |
| off by more than 5 points | 24% | 60% |
| off by more than 7.5 | 7% | 43% |
| off by more than 10 | 2% | 29% |

Restricted to attempts the model put at 30–70%, the spread is the same, 4.1.
By rating band it is 3.4 to 4.9, and the bias grows from +0.1 at 1000–1199
to +1.6 at 1800–1999: stronger users are slightly underestimated.

**Persistence.** For 1,342 users with at least 15 attempts in each half, the
covariance of their Q3 and Q4 estimates is the part of the offset that
lasts: 3.2 points, 58% of the spread. The rest changes from one quarter to
the next.

### What it says

- **The model is rarely far off about a person.** The fold-in, which reads
  their own history, already removes most of what the baseline gets wrong
  (9.4 → 4.1). So the author's intuition behind the smaller ×1.5 growth was
  right, and more so than assumed: a first step of 5 points is already
  larger than the typical real offset.
- **One plan's first-try results cannot see a typical offset.** Five
  attempts at 50% with the model exactly right are 5/5 or 0/5 by luck 6% of
  the time, and at 4 or more, or 1 or fewer, 38% of the time. With the
  person off by 4 points those become 7% and 38%: no difference. Even off by
  15 points, 5/5 happens only 12% of the time. A staircase that steps on one
  plan's results would mostly follow luck.
- **So a "too easy" is usually not the model being wrong.** For three
  people in four the model is within 5 points. A press is more often a
  preference, or a judgement made by reading, than a correction.

The caveat that applies to every number from this dataset: these attempts
were chosen by the users themselves, and the site chooses for them
(ADR 0023). Offsets on site-chosen problems may be larger. The
recommendations record (ADR 0024) is where that can be checked, once the
disk keeps it.

The design questions this reopens are with the author.

---

## 2026-09-28, later — The staircase, and the measurement checked against itself

### The measurement had a flaw

The spread above was put into `evaluate.py offsets`, and a check for it was
written the only way such a number can be checked: made-up people with a
known spread, outcomes drawn from them, and the method asked to find it.
It did not. With a true spread of 0.166 log-odds it found 0.073 when people
had 20 attempts each, 0.139 at 40, and only came right at 100.

The cause: each person's offset was fitted exactly, and its variance taken
at that fit. A person whose luck made them look extreme also got a large
variance, so the method discounted exactly the people carrying the signal,
and subtracted too much "noise". This is a known weakness of the method on
small binary samples.

The replacement is one Newton step from zero: solves minus expected solves,
over the information in the attempts. Its variance comes from the model's
probabilities alone, whatever the person did. On the same made-up people it
finds 0.148 at 20 attempts, 0.155 at 40 and 0.164 at 100.

Re-measured with it, the answer barely moved, because the median person in
validation has 94 attempts:

| | before | after |
|---|---|---|
| real spread, topic model | 4.1 points | **4.2** |
| off by more than 5 / 7.5 / 10 | 24% / 7% / 2% | 25% / 8% / 2% |
| rating-only baseline | 9.4 | 9.6 |
| the part that lasts a quarter | 3.2 (58%) | 3.2 (51%) |

People with at least 100 attempts alone: 3.9. `evaluate.py offsets`
reproduces the new column, and `tests/check_offsets.py` holds the method to
the made-up people, including the case the first version failed.

The conclusion did not change, but the first number was only right by luck
of the data, and it was not safe to assume it would be.

### What was built (ADR 0027)

- **A press no longer moves the target.** It hides the problem and marks it
  in its plan, as before.
- **When a plan ends, its presses are counted together.** The majority's
  direction moves the target one step, in the same transaction that ends
  the plan. A tie, or no presses, leaves it where it is.
- **The step adapts.** 2.5 points first, ×1.5 each time it goes the same
  way, halved when it turns round, between 1 and 10 points. Each list keeps
  its own staircase: `users.target_step` and `target_direction`, and the same
  on `topic_targets`, added by migration.
- **Solves do not vote.** One plan's first attempts cannot see a typical
  error; the model learns from solves through the history.
- **The page shows the model's chance**, and says so under the table when
  the next plan will aim somewhere else: "The buttons move where the next
  five aim, not the chances: those come from your own history, and change
  as your solves arrive." That sentence answers the question that started
  this.
- **`/privacy` now mentions practice plans.** It should have from the day
  they were built; it did not.

In the browser, on a local copy: two "too easy" and one "too hard" on one
plan said the next five would aim at 52% (55 − 2.5). The swap stored 0.525,
a step of 0.025, heading harder, and the new plan aimed there.

### How it was checked

New staircase checks (direction, growth, turning, limits, range), and the
plan's end driving it end to end: a plan's presses move the target once and
by their balance, a plan of solves moves nothing, steps grow and turn across
plans, the page's preview is the move, each list has its own staircase, a
failed write leaves the plan running, and a double-click on swap moves the
target once. The per-press checks written for ADR 0021 were rewritten for
the new rule, not deleted. 417 pass.

Twenty mutations: nineteen caught. The survivor removed the test in
`db.end_plan` that stops a request which did not end the plan from writing
the move. On inspection it is equivalent. A late second click names a plan
that has already ended and is turned away earlier. Two clicks at the same
instant both work out their move from the same plan before either writes,
so both would write the same numbers. The test stays, and its docstring now
says what it does and does not do, as `record_feedback`'s did after the
same kind of survivor on 2026-09-26.

---

## 2026-09-28, evening — A review of the site, and what it found

The author asked for a check of the whole site: bugs, and anything
unfriendly. It was done by clicking through the pages at desktop and phone
width, reading the log, and measuring what could be measured. The author
chose what to fix now: everything below except the paid disk, which waits.

### Found, and fixed

- **The continue button was scrolled off the screen on a phone.** The
  handle field had `autofocus`, so the landing page opened 409 pixels down,
  at the field, with "Continue as …" above the top of the screen. That broke
  the feature built the day before to save a returning visitor from
  retyping. The field is now focused by script, and only when there is no
  offer to continue above it.
- **A sentence made false by the staircase.** A topic's page said pressing
  the buttons would give the topic a target of its own. Since ADR 0027 that
  happens when the plan ends.
- **A 404 in the log for every page view.** No icon, so every browser asked
  for `/favicon.ico` and got a 404, logged as one, in the log that exists to
  say how often anything fails (ADR 0022). There is an icon now: the
  header's "$" in the accent. The old address redirects to it.
- **No robots.txt.** Opening a results page makes a plan and records what it
  showed. One public link, followed by a crawler through thirty-odd topic
  links, would have made thirty plans and a hundred-odd "showings" in the
  calibration record. `/results/` and `/progress/` are now closed to
  crawlers; the landing page, `/how` and `/privacy` stay open.
- **The most common error read like an API response.** A typo gave
  "Codeforces rejected the request: handle: User with handle … not found",
  and a button suggesting Codeforces was having a bad minute. It now says
  "Codeforces has no user called …. Check the spelling.", and the button
  offers to look again in case the account was made or renamed a moment ago.
- **The buttons were 16 pixels tall.** Measured at phone width, including
  the words that now steer the difficulty. They are 24 pixels for a mouse,
  with the layout unchanged, and 44 on a touch screen, where the rows grow a
  little. A topic's link covers its whole row.
- **Times were printed as the database stores them.** "last synced
  2026-09-27T17:51:51Z" is now "last synced 16 minutes ago". The same goes
  for the plan, the history and the progress page. The words are made by
  the server, so the component says the same, and the exact time is kept in
  each `<time>` element for machines and on hover.
- **The README still described v0.7.**

### Built, by the author's choice (ADR 0028)

- **Skip**, a third word under each problem. It hides the problem without a
  vote on the target: not wanting a problem is not a judgement of its
  difficulty.
- **Undo on each marked row**, for one answer. Until now a slip could only
  be taken back with "put back", all at once, clearing every other answer in
  the running plans with it.

Skip needed the first migration that rebuilds a table. The answers are
listed in a `CHECK`, and SQLite cannot change one, so `dismissals` and
`plan_problems` are made again to the new definition, their rows copied in,
in one explicit transaction. One thing learned writing it: Python's sqlite3
opens a transaction by itself only before INSERT, UPDATE or DELETE, so under
a plain `with conn:` the CREATE would have committed alone. A failure after
it would have left a half-made table to break the next start. A check
builds the old tables with rows in them, migrates twice, and holds the
result to the new rules.

### How it was checked

New checks for every item above, and a CSS check that the touch-screen rule
covers every button. 434 pass, and the dataset tier 438, with dataset.db
untouched. Twenty-three mutations, each in a fresh copy: twenty-two caught
at first. The survivor removed the undo button but left its form, and the
check looked only for the form. The check now looks for the button, and
catches it.

---

## 2026-09-28, night — A design review, and what could not wait for it

v0.8 is design polish and unhandled states. Before changing anything the
author asked for a review of the two surfaces spec §7.1 judges differently,
the landing page and the results page, at desktop width (1280 × 800) and at
375px, with every problem ranked by severity for the author to choose from.
Each page was scored against the ten usual usability heuristics; two of
them do not apply to a landing page. Results page 25 of 40, landing page 19
of 32.

### What the review found

- **On the live site, every first visit saw an empty "Continue as" button**
  at the top of the landing page, the brightest thing on it. It pointed at
  `/results/__HANDLE__`. Pressing it queued a sync for a user called
  `__HANDLE__` and ended on "Codeforces has no user called __HANDLE__".
  The box has the `hidden` attribute, but `hidden` works only through the
  browser's own stylesheet (`display: none`), and `.continue { display:
  flex }` in ours outranked it. It had been live since 09-27. The browser
  checks that day and the review before this one both missed it, because
  every browser they used already remembered a handle; the check read the
  HTML, which does say `hidden`.
- **The results page is too full, as the author suspected.** The first of
  the five sat 570 pixels down on a 800-pixel desktop screen, 700 on a
  topic's page, and 701 of 812 on a phone, where only the first problem's
  name showed. Above the table: four to six paragraphs, all in the same
  small grey type, running at two different widths.
- **Every button came back to the top of the page**, 700 to 1,200 pixels
  from the row pressed on a phone. The 09-26 audit had listed this and it
  was still true.
- **The landing page's handle field is below the first screen** at both
  widths, and focusing it scrolls the page down on load.
- Smaller: a topic page saying "Aiming at 55%" and "the same as your
  overall target" when that target is 52% (the plan was made when it was
  55); "undo" and "put back" both offered for one skipped problem; buttons
  whose spoken names do not say which problem; an input box whose edge has
  a contrast of about 1.3 to 1 against the page, where 3 to 1 is the
  accessibility minimum; no sign that a topic's five are loading; the Past
  plans column headed "Ended" holding outcomes.
- **On the landing page's look:** clean, but it is the most common look
  for a developer tool's landing page, dark with one neon colour and a mono
  face, and nothing on it belongs to Codeforces. That is what spec §12's
  open question is for.

### What the author chose now

The hidden box, landing where the press was made, which handle is
remembered, and no reset for the target (ADR 0027, amended). The rest of the
list waits for the author.

### How each was done, and what broke on the way

- **`[hidden] { display: none !important; }`**, at the top of the
  stylesheet. The one use of `!important` in the file: the rule exists to
  outrank any class that sets a display, so every hidden box now rests on
  it, not only this one.
- **A press comes back to its row.** Every button's redirect names a
  fragment (the part of an address after `#`, which the browser keeps to
  itself and scrolls to): `#p-<problem>` after a press on a row, `#next`
  after "put back" or "swap the five". The rows and the section carry those
  ids, in the template and in the component. Two things broke:
  - *The component undid it.* The browser scrolled to the row as the page
    arrived; then the React component replaced the rows it had scrolled to,
    and the place was lost. Measured: the row landed 32 pixels from the top,
    then the page stood 970 pixels away from it. The component now scrolls
    back to the row the address names, once, before its first paint.
    Without JavaScript nothing is replaced and the browser's own scroll
    stands.
  - *A fragment stops the progress page.* Found while trying one to mark a
    typed handle: Chromium treats a meta refresh to an address with a
    fragment as a jump within the page, and never reloads. A visitor would
    wait on "Reading …'s submissions" for ever. The same can happen to
    `#next`: a results page whose data was wiped by a restart sends the
    visitor to `/progress`, and the fragment goes with them. The progress
    page's refresh now names its own address, without one.
- **Only a typed handle is remembered** (ADR 0026, amended). The fragment
  was the first way tried, and the paragraph above is why it went. What
  shipped is a note in `sessionStorage`, this tab only, left by the form and
  taken by the next results page.

### How it was checked

Two new plan checks and three new component tests; older checks in four
files changed where a redirect now carries a fragment, the progress page's
refresh names its address, and the results page saves only a typed handle.
439 pass, and the dataset tier 443, with dataset.db untouched.

Twenty mutations, each in a fresh copy of the repository, all caught in
the end. Four looked like survivors at first and were not: the component
tests had caught them, but `check_components` crashed printing Vitest's
report, because on Windows a pipe defaults to an old code page that cannot
write one of its characters, and the runner said BROKEN instead of naming
the test. `tests/run.py` now runs every check in UTF-8. Three copies at
once also made `check_visits` fail against itself, since it starts a real
server on a fixed port; run alone, the copy passes.

Clicked through at 375px and 1280px: a first visit; a handle typed, and one
pasted as a profile address, through the progress page; a link that must
not be remembered; a note that does not match; `#next` into the progress
page; and skip, undo and put back, each landing where it should.

---

## 2026-09-28, later still — The results page trimmed, and the field under the headline

The author took three more things from the review's list: the results page
made quieter, the accessibility items, and the landing page's handle field.
The rest of the landing page waits for the design direction (spec §12).

### The results page

The rule now: **one line above the five, everything that explains them
under the table.** The line is the target and how far the plan has got,
"Aiming at 52% · 0 of 5 done, 0 solved · plan started 6 hours ago", in ink
rather than grey because it is the sentence read on every visit. Under the
table, in one group: what the two columns are, then whatever bends the
numbers (outside the model's range, no rating yet, a topic with few
problems), then where the next plan will aim, then "swap the five".

Measured before and after, first problem's top edge:

| Page | Before | After |
|---|---|---|
| All topics, phone (375 × 812) | 701 px, no row whole on screen | 485 px, three rows |
| A topic's list, desktop (1280 × 800) | about 700 px | 481 px |
| A visitor outside the model's range, desktop | about 690 px | 464 px, four rows |

Smaller things from the same list:

- **The two columns are defined where the eye lands after them:** "Rating
  is Codeforces' own, the same for everybody. Chance is yours: …". That is
  also the answer to the 09-26 audit's question of why a 1000 and a 2300
  can both say 49%.
- **"The same as your overall target" was false** on a topic whose plan was
  made before the overall target moved. It now says the topic *follows* the
  overall target.
- **"Put back" is offered only for hidden problems that have no row on
  screen**, and says "you" where it said "I". One skip used to offer it
  beside the row's own undo.
- **Three folds**, using the browser's own `<details>`: why the Solved
  column adds up to more than the total; the topics not practised yet
  (open when the topic on screen is one of them); and the past plans, whose
  last column is now headed "Outcome", not "Ended".
- **"A problem you solve is ticked the next time this page updates"** moved
  from above the five to the note beside "Update from Codeforces", which is
  what does it.

One thing only the browser found: the notes were two widths again. The
measure is in `ch`, the width of a character in the element's *own* font,
so the group at body size was 595 pixels wide and the small notes inside it
484. The group now has the notes' size.

### Accessibility

- **The sync line is announced when it changes, and only then.** A live
  region (a part of the page a screen reader reads out whenever it changes)
  round the line itself would read its countdown out every second. A
  hidden one beside it is filled in by the script when the sync's state
  changes: in the browser it stayed empty while the sync ran and said
  "Fresh numbers are ready — show them" once.
- **Every button names its problem to a screen reader** ("too hard: Huge
  Pile"), the words shown first so that somebody who speaks to their
  computer can still say what they see.
- **The handle field's edge** was about 1.3 to 1 against the page, where 3
  to 1 is the minimum for a control's boundary. It is now the muted grey,
  about 5 to 1.
- **A topic's five dim while they load.** No motion: the tool's pages carry
  none that is not information (§7.1).

### The landing page's field

Directly under the headline, before the two paragraphs, which are the
argument for whoever wants one. Its top edge on a first visit: 941 → 346
pixels on a phone, 831 → 475 on a 1280 × 800 laptop, and the page no longer
scrolls itself when the field is focused. The lede lost "Enter your
handle.", an instruction for a field that is now above it.

### How it was checked

Six new plan checks and five new component tests; older checks in five
files changed with the wording, or gained an assertion. 450 pass, and the dataset tier 454, with
dataset.db untouched.

Thirty-two mutations, each in a fresh copy, all caught in the end. One
survived first: taking the summaries out of the touch-screen rule that
gives 44 pixels. The check looked for the selectors anywhere in that
block, and the same block has a second rule naming them. It now reads the
selector list of the rule that holds the 44 pixels. Its first version was
itself wrong, and matched from the `@media` rule's own brace; running it
before trusting it found that.

Measured in the browser at 375px and 1280px: every number in the table
above, the three folds and their 44-pixel height on a touch screen, the
notes at one width, a topic's five dimming while they load, and the
announcement, which stayed empty while a sync ran and spoke once when it
finished.

## 2026-09-29 — The card table

The v0.8 design question (spec §12), answered: the site is a card table now
(ADR 0029, which replaces the terminal look of ADR 0006).

### What was tried

Five landing directions were drawn side by side the day before, at desktop
and phone width: a ladder of rank colours, five balloons, balloons in rank
colours, the plan as a one-row contest scoreboard, and a weather forecast
graded on calibration. The author's verdict on all of them: not creative,
and nobody would be drawn in at first look.

So the question was turned round: what does this audience already play
with? Codeforces rank colours are a rarity scale, the way colours are on
game cards, and a plan is five problems dealt at once. A problem became a
card framed in its rating's rank colour, a plan a pack of five, and the
landing page a card table that deals one. A working prototype, with the
site's own copy and a real plan, was the author's favourite. A black table
was "too dim, too serious". Six table colours were tried on the same page,
each with its text checked at 4.5 to 1, and navy was kept.

### What was built

- **The landing page** deals a sample pack: five cards from a real
  1491-rated history's first plan, drawn by the server so they are there
  without JavaScript. The handle is not shown. The caption says "Sample
  pack". A card leans toward a mouse and its foil catches the light.
  Sending the form packs the five away and tears the pack, about 1.5
  seconds, and then the form goes as it always did. No card comes out: the
  visitor's own five are on the next page. "Continue as" opens no pack.
- **Three sections** after it. How a pack is made. The calibration, drawn
  as ten dots. The seven rarity bands. Every number is computed from the
  constants the rest of the site uses. The step that shows the aim draws
  the sample's own aim and five chances.
- **The tokens:** Unbounded for display, Onest for reading, IBM Plex Mono
  kept for data; a navy table and cream cards; gold for acting and the
  chance; a lighter green for accepted; the seven rank colours, each with a
  darker version for text on a card. The other pages took the tokens and
  kept their layout.
- **Two new font families**, served from this site with their licences:
  about 100 KB on a first visit, preloaded.

### What broke on the way

- **Every animation on a desktop silently did nothing.** A card's width
  on a wide screen is written `clamp(150px, 14.4vw, 184px)`, and a CSS
  custom property (a named value in the stylesheet, `--cw` here) reaches
  script as the text it was written with, not the number it works out to.
  `parseFloat` of that text is NaN, so every keyframe was invalid, and the
  browser ignores an invalid keyframe without an error. The phone width
  is a plain `118px`, so the phone would have worked and hidden it. The
  script now measures a card instead. Found by reading the code again
  before the checks, not by a check. There is one now.
- **The form could wait forever.** The browser window used for checking
  was not on screen, and a browser pauses animations in a page nobody is
  looking at. The pack never tore, so the form was never sent. The same
  happens to a visitor who presses Enter and switches tab. The form now
  goes when the pack tears, or after two seconds, whichever comes first.
- **The Back button could send the form again.** A page kept by the
  browser for going back keeps its timers too. Coming back 0.5 seconds
  before the two-second timer ran out would have sent the form a second
  time. The timer is cleared when the page is shown again.
- **The focus ring changed the shape of the button it was on.** It set a
  corner radius as well as an outline, so the gold button's corners
  jumped from 10 pixels to 4 when it was reached with the keyboard.
- **Headless Chrome will not draw a window narrower than 500 pixels**, so
  its phone screenshots were a 500-pixel page cut to 375. The phone
  measurements were taken in a 375-pixel frame, and in a browser window
  set to that size.

### How it was checked

Measured at 375 × 812: the field's top at 335 pixels, the button's bottom
at 458 (602 with "Continue as" above), and the whole hand on the first
screen, ending at 781. At 1280 × 800 the field and the hand sit side by
side, both above 480, and nothing scrolls sideways. The results, /how,
progress and error pages were looked at on the new tokens at both widths.

In the browser: a pasted profile address is read as the handle on the pack,
the form is sent and lands on the results page, and Back restores the page
without sending it again.

`tests/check_landing.py` is new, with 13 checks. The sample is the real plan
and says it is a sample. Every number is the code's. The form is never held
and never sent twice. Every text colour is at least 4.5 to 1 on every
surface it is drawn on. Each font has its licence. Four older checks changed
with the design: the accent rule is now two rules, gold and green, and the
field's edge is now checked as a computed contrast instead of a named
border. Everything passes: 463 checks, and 467 with the dataset tier, with
dataset.db untouched.

Thirty-one mutations, each in a fresh copy of the repository, all caught the
first time. Each one breaks a single thing: a rank band's edge moved by one,
the fallback timer taken out, the timer left running after Back, the width
read from `--cw` again, a caption that calls the sample "Your pack", the
muted grey darkened below 4.5 to 1, a solved mark drawn in gold, a font
file's licence deleted.

## 2026-09-29, later — A press without a reload

Found using the site: every "too hard", "too easy", "skip" and "undo"
reloaded the whole results page. That was by design. Each button was a
plain form, and the server answered with a redirect back to the row, which
is what works with scripting off (spec §7.1, layer 1). Five presses a plan
made five flashes of the whole page. The author chose to fix it on the
server as well as in the page (ADR 0030).

### What was built

- **One route, two answers.** `feedback`, `undo` and `restore` record the
  press as before, then read the request's `Accept` header, which says what
  kind of answer the sender wants. A browser's form asks for HTML and still
  gets the redirect. The page's script asks for JSON and gets the list's
  five, from the same code the topic chart already used.
- **The island sends the form itself** and redraws only the five. The
  keyboard lands on the control that took the pressed one's place, and a
  hidden status line tells a screen reader what changed. Anything but the
  five coming back, and the form is sent the ordinary way, which is
  harmless twice: the same answer counts once.
- "Swap the five" and "next five" still reload. They change the target and
  the history too.

### What broke on the way

- **A press whose answer equalled the screen moved no focus.** The focus
  step ran when the five changed, and in the test for "put back" the server
  answered with the same list, so React saw no change and never ran it. The
  real server sends new objects every time, so the site would have worked.
  But that was luck, not design. It now follows a count of presses drawn,
  not the five themselves.
- **`form.submit()` leaves out the button that was pressed**, and a
  verdict is the button's own value, so the ordinary way sent a press with
  no verdict: a 400. The button's name and value go into the form as a
  hidden field first. `requestSubmit()` would carry it, but it fires the
  submit event again, straight back into the island.

### How it was checked

In the browser, on the local server: "skip" and then "undo" on a row. Each
was one POST, answered 200 with JSON. The page was never reloaded, which a
marker left on it before the press showed. The plan's line went to "1 of 5
done" and back. Focus moved to "undo", then to "too hard", and the status
line said "skipped", then "back in the plan".

Nine new component tests and six new plan checks: 478 checks pass.
Sixteen mutations, each in a fresh copy, all caught the first time: among
them the data never sent, a browser sent data instead of the redirect, the
verdict left out of the press, a double press sent twice, and a failed
press left silent instead of sent the ordinary way.

## 2026-09-30 — The card table is current, not decided

A correction to the entry of 09-29, which called spec §12's design question
answered. The card table is live and is the site's design system, but the
author has not decided it is the final look. §12's question is open again,
and ADR 0029 says "current". What the theme has not been tried on is the
tool itself: the results page, read in a hurry on a phone. A mock-up of
that page is the next test of it.

## 2026-09-30, later — What a good page is

The author judged the second mock-up of the results page in the card table
"cheap": too much text, and buttons ("too hard", "too easy", "skip") that
did not say what they were. Before redrawing it, "cheap" was defined, so that
the next page is checked against something instead of argued about again.
Spec §7.1 now has the checklist, 14 rules: six for every page, five for the
landing page, three for the tool pages. It replaces the older list of what
causes the amateur read, which is kept inside it.

The definition: a cheap page shows that nobody decided. Things were added
one at a time, and noise, repetition and decoration stand in for the
decisions. The landing page's five rules had been worked out on 09-28, when
the direction was chosen, and lived only in a conversation until now.

What the second mock-up broke, rule by rule:

- **One lead (1):** on a phone, 430 pixels of heading, sync details, a
  button and its explanation came before the five.
- **Say it once (2):** a sentence beside the update button, a paragraph
  defining Rating and Chance, a sentence beside "swap the five", and "first
  try accepted" printed on all five cards.
- **One thing largest (3):** six text styles on a 190-pixel card.
- **Decoration (4):** five thick saturated frames side by side, plus tag
  chips, dashed rules and shadows.
- **Controls (5):** the buttons were grey underlined words, which read as
  links, and none of them said what it does to the next pack.
- **One design (6):** the top of the page was still the old tool page with
  cards pasted under it; a text ✓ stood in for an icon.

The third mock-up follows the checklist. The whole card is the link to the
problem, since that is the page's one job. The card shows three things, the
rating, the name and the chance, with the rarity small. Under it are the
three answers, each with its effect on the next pack ("Too hard · next pack
easier"). A card put down turns face down, like a discarded card. The
heading is one line, the explanation is one line, and topics and history sit
below, the history folded. On a 375 × 812 phone the first card starts at
about 295 pixels, in the top half as rule 13 asks. It is a mock-up only;
nothing on the site has changed yet.

A version with one button, "Not this one", in front of the three answers
was tried first. The author: too complicated. The answers are straight
under the card, one press each, and rule 5 now says so: an action taken on
every plan is never behind a menu.

## 2026-09-30, last — The results-page cards, set aside

Two more mock-ups followed the checklist. The first put the three answers
straight under each card, each with its effect on the next pack. The
author: ugly. Five boxes of three lines under five cards put back the text
the checklist had taken out, the same three sentences repeated five times.
The second printed the cards: a face tinted toward the rank, a fine edge, the
problem's letter in its contest as the picture, the three answers as a strip
along the card's bottom edge, and the effect said once above the five. The
author did not like that either, and intends to replace the whole theme
later instead.

Nothing on the site changed. What is kept from the round: the checklist in
spec §7.1, which does not depend on the theme, and rule 5's line that an
action taken on every plan is one press, never behind a menu.

What the round taught about the process, for the next theme: five
redraws, each answered with a word ("cheap", "ugly"), cost more than they
had to. The checklist makes a verdict specific after the fact. Choosing a
few real sites the author likes, before drawing anything, would make it
specific before the fact.

## 2026-10-01 — Every unusual state, looked at

v0.8's other half: the states a visitor can arrive in that are not the
ordinary one. Each was rendered with no network, on a copy of the real
problemset, and read as a visitor would read it: a new account with no
rating and no submissions, a rated account with none, five attempts and no
solve, submissions with missing fields, markup, a 200-character name and a
Russian one, a rating of 3650 and one of 310, every rated problem solved
(11,128 of them), every dp problem solved, topics that do not exist, seven
kinds of junk typed into the box, and thirteen addresses that should not
work.

The large states were already handled, from v0.7 (ADR 0022) and the queue
(ADR 0018). Codeforces down, a handle that does not exist, a sync cut off, an
unknown address and a rating outside the model's range each have a page that
says what happened. Markup in a problem's name is escaped. Nothing produced a
traceback.

### What it found, and what changed

Seven small things, each one a sentence that was false or unfinished:

- **Junk typed into the box left the landing page.** A space, another
  alphabet, a 40-character string or a pasted contest link was sent on to a
  results address, which answered with the error page. The contest link got
  "There is nothing at this address", which is not what the visitor did. The
  box now refuses what cannot be a handle where it was typed, says what a
  handle looks like, and keeps the text in the field. Shape only: whether a
  handle exists is still Codeforces's to say.
- **"Why Solved adds up to more than 0."** The fold under the topic chart
  was drawn with nothing solved. It also said the column "adds to more than
  the total" when it did not: one solve under one tag adds to exactly one.
  It now appears only when something is solved, and says "more than" only
  when the column is more.
- **"1 submissions", "the 1 problems solved", "1 problem ... appear".**
- **An empty history was introduced as "What you have practised."** It now
  says "Nothing practised yet."
- **Verdicts were Codeforces's constants**: `WRONG_ANSWER`,
  `TIME_LIMIT_EXCEEDED`, `TESTING`. They are words now, as on Codeforces's
  own pages: "Wrong answer", "Accepted", "Being judged". Written as a rule,
  not a table, so a verdict added tomorrow reads properly too.
- **"11111 submissions"** has its comma.
- **`/how/` was a 404**, for one trailing slash.

### A check that had been guarding a false sentence

`check_chart` asserted that the fold says "adds to more than the 170
problems solved". Every problem in its fixture has one tag, so the column
adds to exactly 170. The check had been holding the page to a sentence that
was false for its own data since the day it was written. It now asserts the
opposite. The lesson is the one mutation testing keeps teaching: a check
written from the page's output proves the page says what it says, not that
what it says is true.

### How it was checked

Six new checks in `check_web_flow`, four new component tests, and two older
checks corrected: 488 pass.
Eighteen mutations, each in a fresh copy, all caught the first
time.

The header's version label, still v0.7, now says v0.8.

## 2026-10-01, later — The first monthly refresh, a few days early

The dataset was last collected on 09-15 and the model fitted on it on 09-19.
The refresh was due in early October; the author asked for it now.

### What was done

1. **`dataset.db` copied first** (681 MB, checksum compared). It is the one
   file with no other copy, and the first refresh also runs the schema's
   migrations on it.
2. **`collect.py refresh --older-than-days 15`.** Run plain, the refresh
   did nothing: it only fetches users last fetched more than 25 days ago, a
   guard against running it twice in a month, and every user was 16 days old.
   The flag is the tool's own way to say "earlier than that". 4,000 users in
   about four and a half hours. Codeforces timed out or answered 503 or 521
   seven times; each was retried by the client and none stopped the run.
3. **`model.py fit-baseline` and `model.py fit-topic`**, 38 minutes for the
   second.

### What came back

| | before | after |
|---|---|---|
| submissions | 3,875,775 | 3,948,438 |
| problems seen | 30,082 | 30,366 |
| rating changes | 160,633 | 163,187 |
| first attempts the model learns from | 1,578,181 | 1,623,766 |
| problems with a difficulty estimate | 10,996 | 11,050 |

### Is the new model the old one, a little wiser?

Checked before shipping, by comparing the two files. Same configuration,
same 39 topics, no problem dropped. Every weight moved in its third decimal
place. A problem's difficulty moved by 0.016 on average (in log-odds, the
model's own unit), and by at most 0.35, on problems released just before the
last fit, which had few attempts then and have more now. That is what a
refit on two more weeks of the same world should look like. A weight that
changed sign, or a thousand problems moving, would have been a reason to
stop.

### One thing the refit would have made false

The landing page and `/how` both said the model learned from "1.58 million
first attempts", written into the templates. The number is now 1.62
million. Both pages read it from the fitted model's own file now
(`web.trained_on`), so the next refit moves it without anybody remembering
to.

### How it was checked

All 493 checks, the dataset tier included, with `dataset.db` untouched by
them. `check_model` refits the baseline from the data and compares it with
`baseline.json`, which is why the baseline had to be refitted too: a
refreshed dataset with last month's baseline fails that check, as it should.

The next refresh is due in early November. Attempts made after 09-15 are now
in the dataset, and under ADR 0013 they are the next test set: the model
that shipped on 09-19 never saw them.

## 2026-10-03 — Did the predictions come true? The forward test

Section 9's number, 0.5934, was measured on a test set that has been looked
at twice. The refresh of 10-01 brought in something better: first attempts
made after the shipped model's data ended, which the model could not have
seen and which nobody had tuned anything on.

### The method, before the run

`evaluate.py forward --shipped <revision>` reads `topic_model.json` and
`baseline.json` out of git as they were at that revision and scores them on
first attempts made since. Nothing is refitted. Each user is folded in once,
from their history before the window. The method, the command and eight
checks were committed and pushed (`7b44277`) before the command was run on
the real window, and ADR 0013 says what would be reported whatever came out.

Three things in the code are there because this kind of test fails silently:

- **The file is read from git, not from disk**, so the model scored is the
  one that shipped and not whatever copy is lying around.
- **A file that has seen the window is refused.** The model file records how
  recent its newest attempt was. Pointing the command at today's model,
  which was fitted on these very attempts, would otherwise print a
  wonderful number and no error.
- **The interval draws people, not attempts.** One person's attempts rise
  and fall together. Treating 31,064 attempts as independent would make the
  "could this be luck?" interval far too narrow.

The checks prove on made-up data that flipping every result in the second
half of a window moves no prediction in the first half, that an attempt's
own result is not an input to it, and, so that those two are not passing
for the wrong reason, that reversing a person's history before the window
does move their predictions.

### The result

31,064 first attempts by 2,537 people, 09-16 to 10-02. The rating-only
baseline scored 0.6199 and the shipped model 0.5650, 8.8% lower, in every
stratum. The gap is 0.0548, and between 0.0501 and 0.0598 with other people
sampled.

### What was learned that the first test could not say

- **The model was pessimistic by about four points around 50%.** It said
  45% and 50% happened; it said 55% and 59% happened. On the 2026 test the
  same gap was about two points, and `/how` says two. The calibration gap
  overall was 2.8 points against the test's 1.5.
- **46% of the window's first attempts were on problems released after the
  fit.** On those the model has no difficulty for the problem, and its lead
  over the baseline halves (0.034 against 0.072). The validation runs had
  put the value of a monthly refit at 0.003 over a whole year of attempts;
  in the two weeks after a fit, on the newest problems, it is ten times
  that. Recommendations are almost always older problems, so the site's own
  five sit in the better half. But a visitor's history is full of new
  contest problems, and until the next refit the model reads those with no
  idea how hard they were.

Nothing was changed because of it. That is the rule the test was run under,
and the reason the number can be trusted. What it does suggest, for a
decision made separately and on validation: whether `/how` should say four
points where it says two, and whether refitting more often than monthly is
worth four and a half hours of fetching.

## 2026-10-03, later — /how says both

The author's decision on the forward test's result: `/how` shows both
measurements, the 2026 test and the two weeks after the model shipped. The
page said the model is "about two points pessimistic" around 50%. That is
what the test year showed. The two weeks after showed about four, and a
page that keeps the kinder of two numbers is choosing.

What changed on the page:

- **A second table under the first**, the same columns: the model that was
  live from 19 September on the 31,064 first attempts that followed. One
  paragraph says what it shows, that the gap is more than chance, that the
  two tables are not on one scale, and that 46% of those attempts were on
  problems released after the fit, which is why the model is refitted
  monthly.
- **The calibration table has a third column**, so "model said 45%" reads
  48% for 2026 and 50% after launch, side by side. The note under it says
  52% and 54% for what was called 50%, and that the first row of the new
  column rests on 18 attempts.
- The numbers come from one place in the code, `web.FORWARD`, and a check
  holds them to spec §9's table, as it does for the first measurement. The
  same check works the "52%" and "54%" out from the two rows either side
  of 50%, so the sentence cannot drift from the table.

One thing broke. The three-column table was 428 pixels wide on a 343-pixel
phone, and the whole page scrolled sideways: 64 pixels between columns, and
a header of sixteen characters that does not wrap. The columns close up on a
phone now, the header is "After launch", and the table can no longer be
wider than the page whatever goes into it.

### How it was checked

Seventeen mutations across the forward test and the page. Sixteen were
caught the first time. One survived: replacing each user's fold-in with
"nobody is different from anybody". The check meant to catch that reversed a
person's history and asserted their predictions moved. They did move, but
through the columns that describe recent practice, which are built from the
same history, so the check passed for a predictor that never fitted the
user at all. It proved something moved, not which thing. The new check
works a user's predictions out a second time, by hand, and requires the same
numbers to the last bit, then requires that without the user's own numbers
they differ. The forward test's result does not change: the code it ran had
the fold-in. What changed is that the code could not have lost it unnoticed.

499 checks pass. The page was measured at 375 pixels after the fix: no
sideways scroll, the widest table 322 pixels.

## 2026-10-04 — Two small things from the list

- **The gap before "skip" on a phone.** Left over from the review of
  09-28: on a touch screen the three answers under a problem sat 16 pixels
  apart, except "skip", which had 26 before it. A button is at least 44
  pixels wide there so a finger can land on it, "skip" is 24 pixels of
  word, and a button centres its words, so the extra 20 went half to each
  side. The words now start at the button's left edge and the extra room is
  on the right. Measured after: 16 and 16, each button still 44 by 44. The
  same for "undo".
- **The README's count of checks**, which said about 370 in 23 scripts.
  About 500 in 26.

## 2026-10-04, later — The theme first, and a brief before any drawing

Asked whether to release with the card table or change the theme first, the
author chose the theme. The reference is gsap.com, and the wish list is
short: creative, more interaction, the main thing standing out, and clear at
first sight what the site does. The author also asked for the brief to be
written before anything is drawn, which is the lesson of the last round
turned into a step: five redraws were judged one word at a time because
nothing had said beforehand what "good" was.

gsap.com was looked at rather than remembered. Its background is near-black,
its text cream, its headline two words about 200 pixels tall, its buttons
one outline and one fill, and every saturated colour is on a shape that
moves. The page is 9,000 pixels long with one object per screen.

The useful finding is what does not transfer. GSAP sells motion, so a page
that moves is its demonstration. NextCF sells a prediction. Floating shapes
here would be decoration, which the checklist forbids. What transfers is
the principle under it: show the product working, and let the visitor play
with it before asking for anything. For this site that is a page that makes
predictions in front of the visitor, with controls that change the inputs.
One candidate needs nothing new: the rating-only curve is two numbers and
can run in the browser, so a visitor can drag a rating and watch five real
problems re-pick themselves.

`docs/design-brief.md` is the result: the product in a sentence, who
arrives, each page's one job, 26 characteristics written so they can be
checked, what a design has to survive (no script, no CDN, a phone), what it
is not, and the order of work with a one-week limit. Three decisions are
left for the author before any drawing: the canvas (near-black was rejected
on 09-29 and is what the reference uses), whether to take GSAP as a
dependency, and whether the card stays.

### A correction the same day: the showcase, not gsap.com

The reference was misread. The author meant the sites in GSAP's showcase,
the studio and portfolio sites built with it, not GSAP's own home page. Four
were opened and read (Unseen Studio, Huy Phan, Revelatio Studio, Ravi
Klaassens), with the gallery of about forty. They are a different kind of
page: black and white, one grotesque typeface at two sizes, a WebGL canvas
as the first screen's one object, words that arrive letter by letter, smooth
scrolling, a loader, and small exact details in the corners.

The brief's second version is built on them. The useful part was again what
does not transfer, and this time it is the author's own two wishes pulling
apart. Those sites exist to impress another designer, and making a visitor
wait or decode is part of how they do it. The author also asked that a
stranger understands the site at once. So the brief says both, in one line:
showcase craft, tool clarity. Taken: the near-monochrome page, type as the
picture, one living object, words that arrive, scenes tied to scrolling,
finished corners. Not taken: the loader, taking over the scroll, replacing
the cursor, being cryptic, video and 3D weight. And a plain statement of
cost, which spec §7.1 already made: those sites are weeks of professional
work, and what one week buys is the first five of those, done exactly.

Four decisions are the author's before anything is drawn: the canvas (black
is the showcase's colour and was rejected here on 09-29), GSAP as a
dependency, how far the living object goes (elements and SVG, or real 3D),
and whether a problem is still a card.

### The four answers

The canvas is not pure black, and "be more creative": the showcase's
black-and-white is not copied, only its discipline of two neutrals with
colour that means something. GSAP is in, for the two things the author
named, lines that arrive and scenes tied to scrolling. The first screen's
living object is real 3D, which brings spec §7.1's three layers into force
for the first time. And the cards probably go. The brief records all four;
what comes next is two directions as working pages.

## 2026-10-04, evening — Two directions, as working pages

The brief's §9, step one. Each direction is two pages: a landing first
screen with its 3D object and one control that really works, and the first
screen of the results page, at 1440 and at 375 pixels wide. They are kept
outside the repository as throwaway pages. Nothing here is the theme yet.

- **A, "Ridge".** The ground is yellow and the type is ink, in one condensed
  face. The lower half of the first screen is a field: every rated problem
  that can be recommended (10,781) as a dot, across by rating, back by
  contest, newest in front. A ridge rises where rating alone puts a 50%
  chance, and five poles hold the sample's five.
- **B, "Stair".** The ground is ultramarine and the type is bone. One white
  flight of 28 steps, 800 to 3500, a hundred points a step, each edge in its
  rank's colour. The five stand on the steps their ratings are.

Both are driven by the same real thing: the rating-only curve in
`baseline.json`, two numbers, worked out in the browser. Move a rating and
the five re-pick themselves.

What making them showed:

- **Rating alone picks five problems of one rating.** `recommend()` ranks by
  distance from the target, and the curve knows nothing but the rating, so
  the five nearest 50% are the five newest problems at one hundred, about
  200 points above the visitor, all with the same chance. The sample, from
  the full model, runs from 800 to 1700. On both pages moving the rating
  shows that without a sentence: five flags spread over nine hundred points
  close up onto one pole, or one step. It is spec §3's argument as
  something to hold.
- **The curve is flat.** From 700 points easier to 2,000 harder, the
  rating-only chance goes only from about 75% to 10%: three points a
  hundred. A surface as tall as the chance would be a gentle ramp. What
  moves when the rating moves is *where* 50% is, so both objects are built
  on position, not height.
- **Eight times the body text does not fit a phone.** The brief's rule 6
  asks for it. At 375 pixels, two lines of five words come to 4.5 times in
  A's condensed face and 3.8 in B's. At 1440 both pass, at 11 and 9.
- **A phone's first screen holds the object or the whole list, not both
  with room to spare.** A's five rows end on the last pixel of 812; B's
  fifth row starts 12 below it. The flags on the object carry every id and
  chance, so the answer is on the screen either way.
- **Rank colours on yellow.** As a swatch against A's ground, orange is 1.5
  to 1 and cyan 1.9. An ink edge keeps the shape, but the colour is hard to
  tell. That is A's weakness, and B does not have it: there a rank colour
  always sits on bone.

Measured: no text under 6.0 to 1 on either ground; the results page's first
problem starts at 227 and 223 pixels of 812; nothing scrolls sideways at
375.

Not built, on purpose, until a direction is chosen: the still image a
device gets when it cannot run the 3D (layer 2 of spec §7.1), the
frame-rate check that steps down, fonts and libraries served from this
site (the throwaway pages load them from elsewhere, and none has been
downloaded), the progress page, and any error state.

Next the author chooses, and the five-second test follows on the one
preferred.

## 2026-10-11 — A is preferred, and two things in it were wrong

The author prefers A, the yellow field, and named two faults.

**The mark for the visitor's rating was "ugly and cheap".** Asked which
black rectangle, with four of them on the page to choose from, the answer
was one: the slider's thumb on the rank bar. It was a plain black block, 14
by 26 pixels, and next to it a second black block said "your rating 1491".
Two shapes for one thing, and neither drawn. The five problems already had
a vocabulary, a pole and a flag, so the visitor's mark now uses it: a
hairline through the bar that carries on up the field as the line at their
rating, and one flag hanging under the axis, which is the thing to hold.
The browser's own slider is still there, invisible and exactly as wide as
the flag, so a keyboard and a screen reader get a real control and a press
anywhere on the flag drags it.

**The headline was hard to read**, "because it is big and uppercase". That
is right, and for a reason that can be said: capitals are all one height,
so a word loses its outline, and in a heavy, very narrow face at 180 pixels
with the lines almost touching, the letters close up into a wall. Three
treatments are in the prototype behind a switch, because the choice is the
author's: sentence case in the same face, the capitals made lighter with
room between letters and lines, and sentence case in the family's wider
cut. Each has letters of a different width, so the size that fills the
column is measured in the page rather than fixed, and never exceeds what
the capitals had.

What it cost elsewhere: lowercase needs more room between its lines, so on
a 375 by 812 phone the fifth of the five rows now ends 8 pixels below the
first screen, where the capitals ended on its last pixel.

The lesson from the last theme held. One word was not redrawn from: one
question with the page's own parts as the answers, and the answer came back
at once.

## 2026-10-11, later — The ridge is chosen, and two questions it raised

The author chose A, with the headline in sentence case. The week the brief
allows runs to 10-18. ADR 0031 is the decision; this is what happened on
the way to it.

**"Do you like the yellow?"** On the landing page, yes: black on yellow is
12 to 1, a yellow screenshot in a Codeforces blog post cannot be mistaken
for Codeforces, and yellow is the one hue no rank uses. On the results page
there were three doubts, and they were said. It is the page somebody comes
back to daily, often at night, and a full yellow screen is the opposite of
the calm spec §7.1 asks of it. Rank colours are weakest on it, and so is
green, which will mean "accepted". And black on yellow reads to some people
as a warning sign or a price tag, which nobody can settle by looking at
their own page.

So the results page was built both ways behind a switch. In the second the
two colours swap jobs: the ground is a pale tint of the yellow, and yellow
becomes the accent, on the top bar, the main button and a highlighter's
stroke under each chance. The author chose that. It also closes a gap the
first self-check had found, that neither direction had an accent colour at
all.

**"There is no button for 'I solved it'."** There is not, on purpose: ADR
0026 reads solved from the history and stores nothing. But the question
was right about what a visitor meets. `FRESH_FOR_SECONDS` is 600, so a
problem solved in eight minutes is not ticked on return, and the one
control that fixes it sat at the foot of the page under the name "Update
from Codeforces", which says what the system does and not what the visitor
wants. It becomes "Check what I solved", directly under the five. The
better half of the answer is the page asking by itself when its tab is
looked at again; that changes when a sync starts, so it is written into
spec §12 as the first thing after the theme, not squeezed into this week.

One more thing the question showed: the author did not recognise "too
hard" as the button for "I couldn't solve it". That goes into the
five-second test as a question of its own.

**The test was skipped.** The brief put it before the choice. The author
chose first. It is owed this week, on the prototype.

**What was downloaded**, with the author's yes to a list of names, sources
and sizes: GSAP's three files and three.js into `static/vendor/`, five
Sofia Sans files into `static/fonts/`. Two things were learned doing it.
A variable font file, which holds every weight, was 40 KB for the display
face; the single weight the page actually uses is 16. And the list asked
for JetBrains Mono, which ADR 0029 had already turned down for a reason
that still holds, so it was left out and IBM Plex Mono stays. Every
visitor's share comes to about 132 KB against the brief's 150. Each
library file was compared with the fingerprint cdnjs publishes for it
before it was committed, and `static/vendor/SOURCES.txt` says where each
came from.

Nothing on the live site has changed yet. Next: the stylesheet's tokens,
then the templates, then the checks.

## 2026-10-11, night — Three faults of arrangement, and a decision taken back

The author looked at the prototype again and did not like it. Three things
were named, and a fourth could not be: the results page, "I don't like it,
I can't tell why", and "boring". And one instruction: learn how a good
website is built first.

The three that were named turned out to be one fault. Everything had been
laid out in columns, and nothing next to what it belongs to.

- **The first screen.** Headline on the left; sentence, handle field and
  the five in a narrow column at the far right; the field along the
  bottom. Three islands. The handle field, the one job of the page, was
  its smallest part. It now reads down one left edge: headline, then the
  field at 64 pixels tall with its sentence beside it, then the five as
  five columns across the page, then the dots. Each column's rule carries
  on down as a line to its problem's dot. Moving the rating swings all
  five lines onto one dot, which is the page's argument made visible more
  plainly than the five flags on one pole were.
- **The three steps.** Titles down the left, sentences far to the right,
  no numbers. Now a number, a title and a sentence together, three
  columns in order, on one rule that the scroll draws left to right.
- **The results page.** Asked which of four things was wrong, the author
  picked two at once: nothing leads and it is empty; and the pale ground
  itself. Asked what such a page should be like: the showcase again,
  different from other sites of its kind, something that catches, and
  clear. So it is redrawn as loudly as the landing page: the handle as
  large as the headline, each of the five one large line with its chance
  first, and the landing page's rating line under them.

**The pale ground lasted half a day.** It was recommended at midday for
reasons that are still true (a page used daily, rank colours weak on
yellow), chosen with both versions side by side, and rejected in the
evening when the whole page was looked at rather than its ground. The
lesson is about how the choice was offered: two grounds under the same dull
table were compared, when the table was the problem. A quiet page was
never going to be judged fairly while it had nothing on it.

**On learning first.** One of the reference sites was opened and read
again rather than remembered, and one thing in it was enough to explain
the first fault: every block on its first screen, the navigation, the
statement, the one link, sits on the same few column lines, and nothing
stands alone at an edge. The others showed only their loading screens to
a browser nobody was looking at, so that is one site, not a study.

What is measured: at 1440 by 900 the first screen ends on the axis; on a
375 by 812 phone the results page's first problem starts at 159 pixels and
all five begin on the first screen, and the landing page's list runs 23
pixels past it. Two parts were checked by their positions and not by eye,
because the screenshots stopped: the three steps, and the rating line
under the results.

ADR 0031 has the amendment, and spec §7.1 no longer says the tool pages
are pale.

## 2026-10-11, late — "Even worse", and one change at a time

The redraw of that night was shown, and the author's answer was one word
and a long vowel: worse. Asked which parts, all four. Asked in what way,
all four again: too full and loud, too messy, like a table, and the
typeface itself ugly.

What went wrong is plain in hindsight. The complaints had been "isolated",
"not steps" and "empty, boring", and the redraw answered each by turning it
up: the five became five big bordered columns with lines drawn to the
dots, the steps got numerals 135 pixels tall, the results page became five
lines of type at 130 pixels. Empty was answered with full. And one narrow,
heavy face, chosen for a headline, was set on names, numerals and titles
all at once, where its weight has nothing lighter to stand against. Three
faults were fixed and four made.

It was also written into ADR 0031 as an amendment before the author had
seen it, and the spec was changed to match. Both now say what is true:
those questions are open. A redraw is an attempt until it has a verdict.

The author chose how to go on: back to the version before, small changes,
one at a time, each one looked at before the next. The first is the one
asked for first: the sentence, the handle field and the five, the same
blocks at the same sizes, moved from the far-right column to directly
under the headline. Nothing else. The five-redraw afternoon of 09-30 and
tonight teach the same thing from two sides: guessing at one word wastes
a redraw, and so does answering three complaints in one.

## 2026-10-12 — Everything back

The one small change was shown: the right-hand blocks moved under the
headline. "No, change everything back." The prototype is the version of
the screenshots again, down to the column the author had called isolated.

Three attempts in one night, and each started from a guess about what the
complaint asked for. The complaints were true and the answers were wrong,
which says the next step is not a fourth attempt. Nothing changes until
the author says what should, in their own words or by pointing at a page
they like.

## 2026-10-12, later — Placed by hand

After "everything back" the author pointed at one block, the sentence, the
handle field and the five, and named one change: a little left and bigger.
Then a bit more. Then a bit smaller. Then the whole page was handed over to
be measured and placed, and the block came back level with the headline's
first line: "move this down." Moved down: "way too down."

Five rounds of words for one position. "A bit" has no size, and a guess at
its size costs a round whether it is right or wrong. So the prototype got a
small editor: every block can be dragged and scaled on the page itself, and
what is saved is numbers, each block's rectangle before and after and the
size of the window it was set in.

What came back, for a window 2178 by 1149: three blocks moved and none
scaled. The sentence 17 right and 56 up, the handle field 17 right and 68
up, the five 17 right and 90 up. So the block sits a little higher and its
three parts sit closer together. Nothing on the results page was moved.

The editor moves a block with a transform, which shifts the picture of a
box and leaves the box where it was: the page still keeps the old place
free, and the offset is in pixels, so it is right at one window size only.
The positions were therefore turned back into rules tied to things that
change with the window: the block starts 0.6 of the headline's type size
below the top of the headline row, and the gaps inside it are 0.32 and 0.39
of the block's own size unit. Measured at the author's window, the sentence
and the handle field land on the saved rectangles exactly and the five
within three pixels; the headline, the field, the axis and the three steps
measure the same as before. The author has not yet looked at it.

Two things the numbers corrected. The window had been taken for about 1750
wide, measured off a screenshot; it is 2178. A screenshot is in the
screen's pixels and the page is laid out in its own, and on this screen one
of the page's is 1.75 of the screen's, so a size read off an image is not a
size on the page. And the last guess was not far off: 17 pixels sideways,
under a hundred up, and tighter gaps. Close, and still a round lost.

The results page: the author does not want yellow as its ground. That is a
verdict on yellow there, not yet a choice of what replaces it. The
prototype shows white, with yellow kept for the top bar, the mark behind
each chance and the one button, and light grey and dark beside it on a
switch.

## 2026-10-12, last — The landing page, as real code

The author looked at the hand-placed prototype, said the right-hand block is
good, and gave the order of work again: tokens, templates, checks. The
landing page is now the ridge in the repository, built in that order. It is
not live.

**Tokens.** The stylesheet's tokens keep their names and get a second set of
values, in one block that a page asks for with a class on `<html>`. A
stylesheet of its own for the landing page would have been quicker to start
and two files to keep in step ever after. Only the landing page asks for the
ridge; the tool pages keep the card table's values, since their ground is
not decided, and the day it is the block moves up and the class goes. The
old landing section, 570 lines of cards, fan and pack, came out whole:
before deleting it every class in it was searched for in every other
template and in the React source, and none was used anywhere else.

**Where the dots come from.** The prototype had 10,781 contest ids pasted
into the page. The real page cannot ask the server's database for them,
because that database is empty after every restart, which is when a first
visitor arrives. So `collect.py` writes `static/field.json` from the
dataset's problemset, and the monthly refresh does it by itself. The file
is the recommender's pool before a person is subtracted from it, in the
order `model.recommend()` breaks ties. Its first run came out identical to
the prototype's data, which says the prototype had been drawing the real
pool all along.

**Layer 2.** The spec asks for a still image of anything heavy. It was built
as a still drawn in the browser: the same dots through the same camera sums,
on a 2D canvas, with no 3D library fetched. A picture file would have been
last month's problemset after every refresh, and the axis under the field
has to line up with it at any width. Measured, the five's flags land within
half a pixel of where the 3D layer puts them. The frame-rate step was tried
by slowing the page's clock to ten frames a second: it drew less, measured
again, and became the still.

**What other windows found.** Everything so far had been judged in two
windows, the author's and one at 1440 by 900. At 1366 by 768, the commonest
laptop size, the last of the five sat on the far edge of the field with 42
pixels of dots under a problem's name. And a rating dragged to the top of
the slider stood five flags on one pole under the list and drew them across
it. Both had been in the prototype the whole time. Now the ground takes
only the room under the list, poles that stand under the list end below it,
and the list has the page's colour behind it. In the author's window all
three do nothing that can be seen, and the sentence and the field are on
the rectangles the author dragged them to, to the pixel, the list within
three. One case is still wrong: in a window
768 tall, a rating at the top of the slider leaves most of the five flags
hidden behind the list. The other answer is a taller first screen on short
windows, with the axis under the fold. That one is a choice, not a fix.

The lesson is a cheap one. A layout is checked at the sizes people have,
not at the size it was drawn in.

**Small things that broke.**

- "Continue astourist". The button was made a flex box to hold its arrow,
  which made "Continue as" and the handle two flex items, and the space
  between two flex items is not kept. One `<span>` around the words.
- The arrow was a character the display face does not have, so it came from
  whatever font the system fell back to. Drawn now, like the two on the
  rating flag.
- A check counted the paragraphs above the field by looking for `<p`, and
  counted the arrow's `<path>`.
- One check wrote a `field.json` into the scratch folder, and the next
  check used the same folder as "a folder with no field file". The second
  could never have passed after the first. It has a folder of its own.
- The sample five need a contest id and an index to link to their problems,
  and the schema forbids cutting an id back into them. They are written
  out beside each id.

25 checks hold the landing page where 14 held the card table's, 510 pass in
all. A visitor to the page downloads 140 KB compressed against the brief's
150; a device that draws the 3D field adds 167.

Still owed: the five-second test; the results page's ground; whether the
landing page goes live before the tool pages are redrawn; the short-window
case above.

## 2026-10-12, live — The landing page is deployed

The author's word was "do some check and push it". What was checked first:

- Every check, with the tier that reads the dataset: 514 pass, none skipped.
- The class names the new page introduced, searched for in every other
  template and in the React components: none is used anywhere else, so no
  rule written for the landing page can reach another page. The other pages
  were then opened and measured: still navy, still the card table's faces,
  the error page's button still "Open pack".
- The landing page at 320, 375, 768, 861, 900, 1366, 1440, 1920 and 2178
  wide: no sideways scroll at any of them, and beside each other the
  headline and the block are never closer than 75 pixels (at 1366; 313 in
  the author's window). At 900 by 700 the block is tight: a problem's
  name has 122 pixels and wraps to three lines. It reads, and the narrow
  layout starting a little wider would read better.
- The slider from the keyboard: the arrow keys move the rating in tens and
  the five follow. That found one thing. The slider moves in tens and the
  sample's rating is 1491, so a screen reader was told 1490 under a flag
  that says 1491. It is told the flag's number now.
- How the live server sends static files: `no-cache` with a fingerprint, so
  a browser asks every time whether its copy is still good. That mattered
  more than usual today: a new page drawn with last week's stylesheet would
  have been the old layout's rules on the new page's markup.

Then the push, and the same questions put to the live site a minute later:
the page asks for the ridge; the stylesheet, the script, the field file,
the libraries and the fonts are byte for byte the committed ones; the form
still sends a handle on to its results page and still refuses a bad one
with its sentence; `/how` and `/privacy` are unchanged. In a browser the
live page loads with nothing in the console, draws the field in WebGL, and
ends its arrival with everything in place.

The push emptied the live database again, as every deploy does until there
is a disk.

Not checked, and worth an hour: Firefox and Safari, a real phone in the
hand, a slow machine, and the arrival watched at its own speed rather than
read off the page when it had finished.

## 2026-10-14 — The page narrows later, and "Check what I solved"

Two small changes, both asked for by name.

**The landing page goes to one column at 960 pixels, not 860.** Between the
two, the block beside the headline had about 330 pixels and a problem's
name 122 of them, and "Mukhammadali and the Smooth Array" took three lines.
At 961 the name has 146 and takes two. The number is written twice, once in
the stylesheet's media query and once in the script, which draws the field
differently for a narrow page, and they have to agree: a page between two
different numbers would have a one-column layout and a field drawn for two.
The script now asks the browser the stylesheet's own question
(`matchMedia("(max-width: 960px)")`) instead of measuring the canvas, which
was never quite the same thing, since a media query counts the scrollbar and
a canvas does not. A check reads both numbers and fails if they part. The
phone is unchanged, to the pixel.

**"Update from Codeforces" is "Check what I solved", directly under the
five** (ADR 0031). The interesting part was where "under the five" is. The
five are inside the part of the results page that the React component draws,
and the component does not add to what the template wrote there: it
replaces it. A button added only to the template would have been on the
page for exactly as long as it took the script to load, and then gone. So
it is drawn twice, by the template for a page without script and by the
component for every other, in the same two places (under the table, or under
the sentence that says why there is no list), and hidden in both while a
sync is running. Under the five it can be one topic's five, so it now carries
the topic, and the page comes back to the same list; a name that is not a
topic is refused before anything is queued.

What was checked: every check (514), the component tests (41, two new), and
in a browser the button React draws, right after the table, sixteen pixels
from it, carrying "dp" once the dp list was chosen.

## 2026-10-15 — The page checks by itself

The question the author asked on 10-11, where to press "solved", has its
last answer. A results page whose tab is returned to asks Codeforces again
by itself, waits for the sync, and redraws the five where they are, so a
problem solved in the other tab is ticked without a press and without a
reload. The author turned the reload down in one line: it does not look
good. The rest of the design was taken as offered: ask only while a problem
on screen is still unsolved, and at most once a minute.

How it is built. The browser announces a tab coming back into view
(`visibilitychange`). The React component listens, and sends the request
"Check what I solved" sends, asking for an answer as data; the server starts
the sync and answers with where to watch it; the component asks there every
few seconds, as often as the server says; when the sync is done it fetches
the five again and draws them. Every part already existed except two small
answers in JSON.

**The minute is kept twice, as one number.** The browser waits a minute
between checks, and the server refuses to start one for a handle that had a
sync begun in the last minute, in any state. The browser's limit alone would
not hold: ten tabs on one handle, or a page with a bug, would each take two
requests from a queue every visitor shares. A failed sync counts, so that
with Codeforces down, flicking between tabs does not queue a failing sync
every time. The number lives on the server and the page is handed it.

**What broke while writing it.** The first version cancelled itself. The
component's injectable network and clock -- there so the tests can stand in
for them -- are new functions on every render, and the effect listening for
the tab listed them as what it depends on. So every render took the listener
down and set it up again, and the render that the "checking" note itself
caused marked the check in progress as abandoned: it would ask, wait, and
then quietly draw nothing. Caught reading the code before the first test
ran, and the reason the network and clock are now read through a ref. A
test also failed for a reason of its own: its second page got a new clock
and the test moved the old one.

What was checked: 523 checks; 47 component tests, six of them new (it asks
on a return and ticks in place; not within the minute; not when everything
is ticked; not while a sync was already running; nothing changes when the
server holds it back or the sync fails; the note says "checking" while it
is). And on the real page, locally: a return within the minute after a sync
was asked and refused, with the page untouched; a return after it started a
sync, watched it twice, fetched the five, and was done in five seconds, on
the same page, saying nothing because nothing new had been solved.

Not checked: a real problem solved in another tab and ticked. That needs a
submission on Codeforces, and is the first thing to try on the live site.

## 2026-10-17 — Three more directions, and "boring"

The white tool pages were chosen and, minutes later, paused: the author
wanted to see more different designs for the whole site first, with
animation, interaction, a real aesthetic, and still clear. Asked to narrow
it down: the whole site including the landing page; directions completely
different from the ridge in colour, type, feel and motion; GSAP's showcase
for craft and tool products such as Linear and Raycast for clarity; and the
tool pages still moving only to show a change.

Three were built as working prototypes, landing page and results page each,
on real data, outside the repository:

- **Curve.** Ink on white, the page drawn as the chart the product computes:
  your chance of a first accept across every problem rating, with the five
  on it, and a switch between the model's chance and rating alone.
- **Console.** A dark, keyboard-first command box: type a handle, or a
  rating to see what rating alone picks; the problemset's contest ids in
  columns behind it.
- **Balloons.** The author's idea from 09-13: every problem a 3D balloon in
  its rank colour, floating at your chance of solving it, the five at eye
  level, small balloons behind drawing the curve.

The verdict: all three bad. Boring, not creative, the animation bad. Asked
which parts: the main visual idea, too little and too small motion, and a
conventional layout. Asked what kind of motion: all four kinds offered -- a
3D scene to play with, scroll-driven storytelling, something answering
every gesture, and transitions between pages.

What it says about the method more than the designs: three guesses, made
well or badly, are still guesses at somebody else's taste. The next round
starts from sites the author picks himself, with a sentence each on what he
likes in them, and nothing is drawn before those arrive.

## 2026-11-02 — Keycaps, and a story that plays by itself

The reference round never happened: seven references were too many, and
one direction was picked and built instead, landing page and results page,
on real data, outside the repository.

**Keycaps.** Every problem is a 3D key with its real id on the face and its
rank colour on the sides. About 160 of them fall into a pile, as many at
each rating as the problemset really has, and can be grabbed, thrown, and
tapped to turn over (the back says the chance). The sample's five are the
dark keys at the front, the Enter and Esc of the board. Scrolling tells the
story: the pile sorts into one column per rating, in order of your chance;
the aim appears; five keys leave their columns and line up over it. The
results page keeps the idea still: each of the five is a key, every button
is a key that goes down, and a solved problem's key presses in and turns
green.

**What broke: the scroll.** The first version tied the story to the scroll
position, frame for frame. Crossing a threshold froze the physics wherever
the pile happened to be, keys hanging in mid-air, and from there every key
slid and shrank into its column as fast as the page was scrolled. The
author found it awkward and, on first use, confusing: the freeze read as
the page breaking, and the shrinking as squeezing.

The rebuild separates the two. The scroll only says which way to go; the
story then plays on its own clock, about five seconds, and the page glides
to one of two resting points (the pile, or the finished chart), never
halfway. Every key jumps out of the pile in an arc and lands in its column
with a small squash, in a wave from the hardest column to the easiest. The
keys keep their size and the camera pulls back instead. The column that
rating alone would pick from nods and is named; then the five hop out of
five different columns and cross to the aim, each leaving a dotted thread
back to where it came from, in the same left-to-right order as their
columns so no two threads cross. Scrolling back up plays it all backwards,
faster, and the pile is exactly where it was.

What it taught: tying motion to scroll position suits motion that *is* a
position -- a progress bar, a parallax layer. It does not suit a story
with physical causes in it. A key frozen in mid-air is not a pause, it is
a bug, and nothing on the page says otherwise.

## 2026-11-04 — Keys that shook when nobody touched them

The author reported the keycaps shaking while he did nothing. The guess was
the landing squash; it was not. Measured first: the pile was settled, then
stepped for 600 frames the way the page steps it, counting keys that moved
more than a tenth of a physics pixel in one frame.

| How the physics was stepped | Keys moving | Worst move in a frame |
|---|---|---|
| Fixed steps of 1/60 s | 0 of 155 | 0.08 px |
| The page, on a 60 Hz screen | 155 of 155 | 1.7 px, 3 degrees |
| The page, on a 144 Hz screen | 154 of 155 | 0.96 px |

The cause was a change made two days earlier to silence a warning from the
physics library about steps longer than 1/60 s: a long frame was split into
two shorter steps. On a 60 Hz screen frames last almost exactly 1/60 s, a
hair over or under, so every frame was one step of 16.7 ms or two of 8.3 ms,
flipping back and forth. The solver that pushes overlapping keys apart is
tuned to the step size; with the size jumping, stacked keys were pushed a
little too far, then not far enough, every frame.

The fix is the standard one, a fixed timestep: real time goes into an
accumulator, the physics advances only in steps of exactly 1/60 s, and each
key is drawn between its last two positions by how far the clock is towards
the next step, so motion stays smooth on any screen. A test runs the page's
own stepping function with 60 Hz and 144 Hz frame times; it failed with
154 moving keys before the fix and passes with none after.

That left a few keys wobbling by fractions of a pixel: a box resting at an
odd angle on others gets nudged by the solver forever. Sleeping removes it:
a key that has not moved for a second stops being simulated until something
hits it or it is picked up. Picking up, throwing, and the story handing the
keys back to the pile all wake them explicitly.

Checking that turned up one more: a test that started the story before the
page had drawn a frame sent dozens of keys through the floor and falling
forever. The story read each key's starting place from the drawn object,
which was still at the origin, so every key came back to the same spot
inside the floor. A real page draws long before anyone scrolls, but the
story now reads positions from the physics, which always has them, and the
floor is ten keys deep, so nothing moves fast enough to pass through it in
one step. The five dark keys' gentle float went too: with everything else
still, a two-pixel bob reads as a shake.

Learned: a warning silenced without understanding what it protects can
cost more than the warning. And measure before guessing -- the first guess
here was wrong.

## 2026-11-04, later — The form moves under the five

"The position of the handle bar is weird." Asked which way: the form sat
in the bottom-left corner, the five sample keys centre-right, and the note
explaining them in the bottom-right -- three parts of one idea in three
corners. The form now stands directly under the five, centred on them,
with the note beneath it, so it reads in order: a sample's five, then your
handle, then yours. The five are 3D and the form is ordinary page content,
so a script projects the floor line under the five onto the screen and
places the form there; on a screen too short for both, the camera looks a
little lower so the whole scene rises. A phone already stacked them this
way and is unchanged.

## 2026-11-07 — Back to the ridge

After the handle form was moved under the five, the author decided to keep
the ridge: the landing page that has been live since 10-12 stays, and
Keycaps goes no further. Recorded in ADR 0031's amendment of today; the
tool pages are next, on the white ground chosen on 10-17, the day the
exploration began.

What the three weeks bought: the ridge is now kept against four real
alternatives, not chosen by default, and two pieces of engineering came
out of the prototypes that hold anywhere -- a story that plays on its own
clock instead of following the scroll, and a fixed physics timestep.
What they cost: the tool pages, the five-second test with real Codeforces
users, and the first real users all waited three weeks. The site's
definition of done is real users and measured use; a design round with no
deadline pushes that further away every time it ends in "not this one".

## 2026-11-07, evening — The results page in the ridge

Built from the prototype the author approved: white ground, one yellow band
across the top, and over the five a still of the landing page's field --
every rated problem a dot, the ridge where rating alone gives this visitor
their aim, and their own five as flags standing on their own dots. A solved
problem's flag turns green. Each of the five now shows its rank's square
and its id, the way the flags name it.

The page is drawn twice, once by the template and once by the React island
after a topic is chosen, so every change to a row went into both, and the
bundle was rebuilt. The strip sits outside the island, which would draw
over it; the island tells it when the five change with an event on the
window, and the strip redraws.

What broke on the way:

- **A class name already in use.** The page first asked for the white
  values with `class="ridge tool"`. `.tool` was already the class of the
  page's content box, with 64 pixels of padding on top -- and now `<html>`
  had that padding too, so the yellow band sat under a white strip. Renamed
  `quiet`, the spec's own word for this surface.
- **Four checks failed, each for a reason worth keeping.** `100.0` in the
  strip's data tripped the check that keeps floats out of the page (the
  2800.0 bug); the scale is a whole number of rating points, so it is sent
  as one. A hover that turned a button's text yellow, and a hovered solved
  flag with green text, each gave a colour a second meaning, which the
  colour check exists to stop; both now use ink. A second phone section in
  the stylesheet hid the /how check's rule behind a new one; the stylesheet
  has one phone section, so the new rules moved into it. And a check that
  read problem names out of the rows needed the rows' new markup.
- **Buttons squeezed under their own words on a phone.** Beside the rating
  and the chance, a problem's column is about 200 pixels, and its three
  buttons want 230; the browser shrank them until "too hard" was cut off.
  They now keep their width and wrap.

Checked: 525 checks and 47 component tests pass; the page was run locally
on a copy of the data, at desktop and phone width, with a topic chosen, a
row pointed at, and a solve shown.

## 2026-11-08 — The November refresh, overnight

The second monthly refresh, run overnight on the author's word, after the
results page in the ridge was pushed.

### What was done

1. **`dataset.db` copied first** (`dataset-backup-2026-11-08.db`, its
   integrity check passed).
2. **`collect.py refresh`**, plain this time: every user was last fetched
   on 10-01 or 10-02, past the 25-day guard. 4,000 users in about four and
   a half hours, with no stop. The run kept the computer awake by asking
   Windows not to idle-sleep for as long as it ran, which changes no
   setting; in September a laptop asleep in the middle of a long fit had
   frozen it for three and a half hours.
3. **`model.py fit-baseline` and `model.py fit-topic`.** The refresh also
   rewrote `static/field.json` from the new problemset, so the landing
   page's dots and the results page's field gain this month's problems.

### What came back

| | before | after |
|---|---|---|
| submissions | 3,948,438 | 4,103,299 |
| problems seen | 30,366 | 30,957 |
| rating changes | 163,187 | 169,418 |
| first attempts the model learns from | 1,623,766 | 1,679,573 |
| problems with a difficulty estimate | 11,050 | 11,097 |
| the baseline's curve | +0.2606 + 0.1217 · gap | +0.2637 + 0.1202 · gap |

### Is the new model the old one, a little wiser?

The same test as October's, by comparing the two files, with the same rule
for stopping: a weight that changes sign, or a thousand problems moving.
Same configuration, same 39 topics, no problem dropped, 47 new. A problem's
difficulty moved by 0.026 on average, against 0.016 last time over a
shorter gap; the two files' difficulties correlate at 0.997. Eight problems
moved by more than 0.35, the most by 0.78: five of them from contests 2262
and 2268, the newest when the last model was fitted, with few attempts then
and more now -- October's pattern exactly. One topic's weight changed sign,
"dfs and similar", from -0.020 to +0.003: zero both times, in effect. None
of the user or attempt weights changed sign.

The new model's training loss (0.5611) is not comparable with the old one's
(0.5605): each is measured on its own data, and the new data has a month
more in it. Whether the old model's predictions for October came true is
the forward test's question (ADR 0013), and it is the author's to run: a
window is scored once, and the protocol writes the window down first.

### How it was checked

All 529 checks, the dataset tier included, on the refitted files.

## 2026-11-08, later — The second forward window

The author asked for it, so it was run the way the first was: the window
written into ADR 0013 and committed (`ad6068a`) before the command, then
scored once. The files that were live from the October refit to the
November one, on the 49,846 first attempts made in the five weeks after
their data ended.

Overall the same story as October: 0.6565 for the rating alone, 0.6063 for
the model, lower in every stratum, and not the luck of the sample. Around
50%, where the site aims, it was well calibrated this time.

The finding is the split. On problems the model knew it was 0.080 better
than the rating alone. On problems released after it was fitted -- 36% of
the window -- it was worse: 0.6730 against 0.6620, and ten points off in
calibration. In the first window, two and a half weeks long, its lead on new
problems had shrunk to half; over five weeks it reversed. A problem the
model does not know is given the average difficulty, and then the model's
confidence about the person is applied to that guess.

Nothing was changed on account of it, as the protocol says. The obvious
idea -- fall back to the rating alone for a problem the model has never
seen, until the next refit -- is a model change: chosen on validation,
then scored on a window that has not been looked at.

## 2026-11-08, later — Every page in the ridge

The progress page, the error page, `/how` and `/privacy` moved to the
ridge's quiet surface, the white the results page is drawn on. The class
that picks it became `base.html`'s default, so a page is quiet unless it
asks to be the poster, which only the landing page does.

Most of it was free: those pages' rules draw everything from the tokens,
and the tokens changed. What was not:

- **The handle field on the error page collapsed** into a thin strip with a
  tiny button. It is the landing page's field, and the landing page counts
  its sizes in its own unit, set from the poster's width; on a page without
  the poster the unit was undefined and every size with it. The quiet
  surface fixes the unit at 14 pixels, and the field is the landing page's
  at a smaller scale.
- **Its button still said "Open pack"**, the card table's words. The note
  beside it had said so: until the tool pages are redrawn. Now "Find my
  five" on every page.
- **A server restart marks unfinished syncs as failed.** Found while making
  a waiting sync to look at the progress page, which kept showing the error
  page instead: the waiting job was made before the server started. That is
  the behaviour ADR 0018 asks for, and it was a reminder of why.
- **Two checks still described the old state** -- that only the landing
  page was the ridge, and that `/how` preloads the card table's faces. They
  now check the new one. One of them had been checking less than it seemed:
  the error page's button text was asserted against a page that never
  contained the button.

The card table's tokens and fonts are now drawn by no page. Removing them
is next.

## 2026-11-08, later — One set of values

The card table is out of the stylesheet. Since the morning no page had
drawn in it, but its tokens were still `:root`, every page then asked for
the ridge's values with a class, and most of the tool pages' rules were
written twice: the card table's, and the ridge's under `.ridge.quiet`
overriding them. Now `:root` holds the white surface's values, the landing
page alone asks for the poster's with `class="poster"`, and each rule is
written once. Its two fonts and their licences went too: 109 KB nobody
downloaded.

**How it was checked.** A refactor should change nothing on screen, and
"looks the same" is not a test. A throwaway script loaded each page --
the landing page, the results page in three states, /how, /privacy,
progress, two kinds of error -- at 1366, 800 and 375 pixels wide and once
more as a touch screen, and recorded every computed CSS property of every
element; then again with every `:hover` and `:focus` rule forced on. The
same after the change, and the two compared property by property. The
first comparisons were useless -- thousands of differences -- for two
reasons that had nothing to do with the stylesheet: the browser's zoom
changed between runs, which snaps every border to a different fraction of
a pixel, and the results page's test data had gone stale, so it showed a
sync in progress instead of the state recorded. The baseline was recorded
again at the same zoom, differences under half a pixel were allowed for
borders, and the data reset just before each run.

**What specificity hid.** Removing `.ridge.quiet` from a selector lowers it
by two classes, so a rule that used to win by being more specific can now
lose to one that comes later. That was expected, and the comparison found
the places. It also found that three rules had never been doing what they
said, because something more specific beat them:

- /how's table headings were right-aligned but kept the results page's
  padding, so they stood 48 pixels right of their numbers;
- the progress page asked for figures of one width, and a font shorthand
  written later reset it;
- the reduced-motion rule for the results page's buttons was less specific
  than the buttons' own rules, and did nothing.

All three now work as written. A fourth, meant to keep the five's heading
free of the rule over each section, was dead the same way and was removed;
the heading keeps the rule it has always shown.

**What the checks found.** Several checks read the stylesheet's structure
-- the `.ridge` block, the class names, the card's colours -- and were
rewritten to hold the same facts about the new structure. One of them
caught a real bug while being rewritten: the contrast check had tested the
card table's values and the poster's, never the white pages', and on white
a hovered link was yellow text, 1.5 to 1, and the focus ring yellow too.
Both are ink now. On the poster nothing changed: its accent was ink
already.

## 2026-11-08, later still — A fold's words in the middle of its 44 pixels

The cleanup's comparison left one rule it had found dead and not touched:
on a touch screen a fold's summary ("Not practised yet", "1 ended plan")
is 44 pixels tall, and the padding meant to centre its words in them never
applied. It sat in the touch-screen block, which comes before the folds'
own rule; both have the same specificity, so the later one won, and the
words sat 4 pixels from the top with 22 empty pixels under them. A finger
aiming at the words hit the top edge of the target.

The touch-screen padding now comes after the folds' rule, and is worked out
rather than typed: `calc((44px - 1lh) / 2)`, where `1lh` is the height of
one line of that text. 12 pixels, the old value, would have left the words
2 pixels high; this splits the room exactly, 12.9 above and below, and
stays centred if the size or the leading changes. Measured at 375 pixels as
a touch screen; with a mouse the summary is unchanged, 26 pixels tall. A
check now fails if the touch-screen padding is moved back before the rule
it overrides -- the order is the whole bug.

## 2026-11-15 — Six contests, not 17,929 attempts

Last week's forward window was recorded as finding that on problems
released after the fit the model was worse than the rating alone: 0.6730
against 0.6620. The idea that followed was obvious -- score a problem the
model has never seen by its rating alone until the next refit. Before
building that, the question was where the loss came from.

It came from one contest. The new-problem attempts were 17,929, but they
were on the problems of six contests, and one of them, 2261, held more than
all of the model's excess loss: the model said 70% there on average, the
rating 67%, and 47% of the attempts were accepted. Without it the model was
ahead.

The mistake was in how the number was read, not in the number. The window's
interval draws people, because one person's attempts rise and fall
together. So do the attempts on one contest's problems -- same day, same
problemsetters, ratings set the same way -- and over the whole window that
hardly matters, since the attempts are spread over nearly two thousand
contests. On the new problems it is everything. Drawn by people, the gap
would fall between -0.016 and -0.006: "real". Drawn by contest, between
-0.042 and +0.018: six contests cannot tell the two apart. The split had
been printed with no interval at all, and a conclusion was written from
two numbers.

What changed:

- `evaluate.py forward` gives each part of the split its gap and both
  intervals, says how many contests it rests on, and warns when that is
  fewer than ten contests' worth. "Worth", because ten contests where four
  hold one attempt each are about 4.5 contests of evidence: the count is
  n^2 / sum of each contest's size squared, the number of equal-sized
  contests that would be as lumpy. Two checks cover it, including that
  one contest gives an interval of a single point -- a bootstrap can only
  redraw the lumps it has.
- ADR 0013 and spec section 9 are corrected. What survives is smaller and
  different: both the model and the rating were about ten points too
  optimistic about a new contest's problems.
- And that matters less than it sounds. The support rule (ADR 0023) does
  not offer a problem until people near the visitor's rating have tried it
  in the data the model was fitted on, and a problem released after the fit
  has nobody. The five almost never come from the part where the model lost
  ground.

The fall-back is not built. Nothing in the data says it would help.

**Phone buttons.** At 375 pixels the problem's column is about 210 pixels
wide and its three buttons want about 230, so "skip" sat on a line of its
own under "too hard" and "too easy". The rating and the chance stand at the
top of the row and the buttons at its bottom, so the space under the two
numbers is empty; the buttons now run on into it, on one line, at 375, 360
and 320 pixels. Letting them overflow the cell would normally make the table
widen the column to fit them and push the page sideways. `contain:
inline-size` stops that: it tells the browser to size the form as if it
had no contents when it works out the columns. A browser without it wraps,
as before.

## 2026-11-15, later — The difference, in single attempts

The author's question after the correction above: is the model actually
much better than the rating? 0.6063 against 0.6565 looks like a rounding
difference. It is not, but log loss cannot show that to anyone who has not
worked with it, and /how is written for exactly that reader.

Two things make the difference visible.

**The scale.** Zero log loss is not a reachable score -- whether a first
submission is accepted is partly a typo or a misread line -- so the right
zero point is knowing nothing: guessing the usual success rate every time.
/how already said this for the 2026 test (the model gets about four times as
far below that as the rating). On the second forward window, counted by
attempt, it is the same: 0.668 knowing nothing, 0.654 the rating, 0.609 the model -- and on problems
the model knew, about eight times as far.

**Single attempts.** Two measures, now printed by `evaluate.py forward` and
shown on /how in a new section, "What the difference means":

- Take an accepted attempt and one that was not. Rating alone gives the
  accepted one the higher chance 63% of the time, where a coin gets 50%;
  the model, 74%. Counting every pair this way would be 30,000 times 20,000
  comparisons; sorted once, it is the Mann-Whitney count, and a check
  compares it with the slow way on data full of ties.
- Take the 16,622 attempts the rating called a coin toss, 40% to 60%. The
  model split them, and the split held: what it put under 30% was accepted
  27% of the time, what it put over 70%, 82%. Five problems chosen as even
  chances by rating alone would include 1.6 of those on average.

Both are counted on the problems the model already knew, because those are
what the five are chosen from; the page says so, and gives the pair measure
over every problem too (62% and 70%), so the choice of part hides nothing.
The numbers live in `web.PLAIN` and in spec section 9, and a check holds the
page, the constant and the spec to the same values.

## 2026-12-02 — A heading over its own figures

On a phone a cell's right padding drops from 16 pixels to 8, so that the
rating and the chance fit beside a problem's name. The column headings kept
16. A right-aligned heading ends where its padding begins, so every heading
over a column of numbers stood 8 pixels left of its own figures: "Rating"
and "Chance" over the five, "Solved" and "Avg rating" in the topics,
"Solved" in past plans, and "Rating only" and "This model" in the first two
tables on /how. It was found on 2026-11-15 while the phone buttons were
being measured, and left for a change of its own. The other two tables on
/how were never off: on a phone their cells and headings already share one
rule.

The heading now steps down with its cells, in the same rule. Measured at
375 and 320 pixels on the results page and /how: each heading's last letter
ends on the same pixel as the figures under it, and nothing scrolls
sideways. The chance's yellow highlight has 3 pixels of padding each side,
so "Chance" lines up with the yellow and the digits sit just inside it, at
every width; that is how it was drawn, and it stays. A check reads the
phone block of the stylesheet and fails if a heading's padding differs from
a cell's. Run against the stylesheet from before the change, it fails.

The README's status table still listed "the results page drawn as cards"
as next, three weeks after the card table left the stylesheet. It now
lists what stands before v1.0: the five-second test and the paid disk. The
v1.0 target of mid-November is marked as missed, with no new date yet.

## 2026-12-06 — Which post brought them

The launch is planned as more than one post -- a Codeforces blog, Reddit,
maybe a Chinese forum -- and the visits table could not tell them apart. On
purpose: ADR 0017 keeps no referrer, so /privacy can stay short. The
question "which post worked" still matters, so the links carry the answer
instead of the browser: each post links to the site with its own tag,
`/?from=cf`, `/?from=reddit`, and the visit keeps the tag in a new column.

A few things were decided along the way (ADR 0017's amendment of today has
the reasons):

- A person is counted under the tag on their **first** visit. Somebody who
  was already here and clicked a post later was not brought by that post.
  Finding "first" needs a window function -- `row_number() OVER (PARTITION
  BY visitor_id ORDER BY visited_at, id)` numbers each visitor's rows in time
  order without merging them the way GROUP BY would -- with the row id to
  break a tie between two visits in the same second.
- A link is text anybody can edit, so only a short lowercase word is kept,
  and everything else is dropped before it reaches the database. A check
  sends a name, an email address, markup, Chinese characters, a 25-letter
  word and an empty tag, and expects none of them stored. Removing the
  pattern makes it fail on the first one.
- The rule lives in web.py, not in a CHECK in the table: changing a CHECK in
  SQLite means rebuilding the table, and what a tag may look like is likely
  to change.
- The column comes last in schema.sql because ALTER TABLE ADD COLUMN puts it
  last in an older file. A new database and a migrated one now have the same
  columns in the same order, and a check migrates an old table twice to show
  it.
- The visit-counting WHERE clause ("not the author") moved into one helper
  that both the totals and the per-tag breakdown use, and a check holds the
  groups to add up to the totals.

/privacy says the tag is kept, naming the parameter from the code, and a
check fails if it stops saying so.

## 2026-12-06, later — The five in a frame

After a while with the results page, the five did not stand out. Under the
field, the "Next" section had the same 2px rule and the same heading as
Topics and Submissions after it, so the eye had three equal sections to
choose from and nothing said which one was the job. Checklist rule 3, one
thing is largest, was failing at the scale of the whole page.

Tried as a one-off page first, with the real page underneath and one extra
stylesheet over it, and kept: the whole plan -- its status line, the five,
"Check what I solved" and "Swap the five" -- now sits in a 2px ink frame,
and its heading is the frame's top band in yellow. Yellow already meant "act
here" (the main buttons, the highlighter under a chance), and this is the
region where the visitor acts, so the band is a fourth user of the same
meaning, not a new one. The check that holds yellow to one meaning names it.

Two things broke on the way, both caught by existing checks:

- The phone rules went into a second `@media (max-width: 640px)` block, and
  two checks read only the first such block, so they lost the rules they
  look for. One block per width, as before.
- The band only wins over `.tool h2` (the rule every heading has) because it
  comes later in the file at the same specificity -- the same trap as the
  fold padding on 2026-11-08. A new check holds the order.

Found while measuring, not caused by the frame: checklist rule 13 fails on
the live site. On a 375 × 812 phone the first of the five starts at 712
pixels, not in the top half (406). The field over the five takes 313 pixels
on a phone, and nobody measured the rule again after it went in on 11-07.
With the frame it is 691. To be fixed as its own change.

## 2026-12-06, later still — The column in the middle

The tool pages' column was left-aligned on purpose, so that its left edge
was the head's. On a 2000-pixel window that left about 800 empty pixels on
the right and none on the left, and the page read as parked in a corner.

Now the column (1180 pixels inside the gutters, a new token, `--column`) is
centred with `margin-inline: auto`, and the head's contents follow it with
one padding: `max(gutter, (100% - column) / 2)` on each side. The yellow
band still runs the full width; only what is in it moves. On a window
narrower than the column the max() picks the gutter, so phones and laptops
are unchanged. The landing page has no column and keeps its gutter.

Measured at 2000 wide on the results page, /how and /privacy: the name in
the head, the page's title and the frame round the five all start at 402
pixels, and the head's links end where the frame ends. At 1280 and 375 the
same three line up at the gutter, with no sideways scroll. /how and
/privacy keep their text at the reading measure, so on a wide window their
text sits in the left part of the centred column, under rules that run its
whole width.

## 2026-12-06, late — A row and its flag

The results page already tied each row of the five to its flag on the field:
a pointer on a row turned its flag white. Nobody noticed, the author
included, and a flag did nothing when pointed at.

Now either end lights both. A pointer (or the keyboard) on a row tints the
row; its flag stays solid and stands 6 pixels higher, the other four fade
to 30%, and the pole is drawn three pixels thick with a dot where it meets
the problem's own place in the field. A pointer on a flag does the same
from the other end, and a press on it brings its row into view, smoothly
unless the system asks for reduced motion. All of it is an answer to a
pointer, which is the one kind of motion the tool pages allow.

What broke while building it: the light went out as soon as it came on.
Lighting a flag now redraws the field (for the heavier pole), and the
redraw sets every flag's class afresh, which wiped the "lit" class it had
just been given. The lit problem's id is kept in a variable and the redraw
reads it. A check holds both that and the two-way listeners.

Inverting the lit flag to white, as before, was also wrong once the other
four fade: it became the faintest of the five. It stays ink.


## 2026-12-06, late — Colour on the topic bars

Every bar in the Topics table was the same pale grey, so the table read as
one block. The first idea was green for the topics with many solves and red
for the few. That would say "strong here, weak there", which is exactly
what ADR 0014 measured and found not to be there: knowing a person's topic
gaps improved the prediction by 0.0002. It would also give green and red a
second meaning on a page where green already means "solved".

What the bars carry instead is the colour the site already uses for a
rating everywhere else: the rank colour of the topic's average solved
rating. A light tint of it fills the bar so the words on it stay readable,
and the full colour is a 3-pixel edge where the bar ends. Length is still
how many; colour is now how hard. The rank is read from the rounded
average, the number printed beside the bar, so a topic averaging 1199.6 is
shown as 1200 and coloured pupil rather than newbie. A topic with nothing
rated solved has no rank and keeps the grey bar, as does a browser too old
for color-mix().

What it looks like in practice: a newer account's table is mostly grey,
because most of its averages sit under 1200. That is the honest picture,
not a fault. On a short bar the edge can cross the topic's name; left as
it is for now.

The template and the React chart both set the class, and a check holds the
two together with the rule in the stylesheet.

## 2026-12-07 — The December refresh, overnight

The third monthly refresh, run overnight on the author's word, with the
refit and the checks chained after it and the computer shut down at the end.

### What was done

1. **`dataset.db` copied first** (`dataset-backup-2026-12-06.db`).
2. **`collect.py refresh`**, plain: every user was last fetched on 11-08,
   past the 25-day guard. 4,000 users from 21:05 to 01:32, about four and a
   half hours; one read timed out and its retry succeeded. The computer was
   kept awake the same way as in November.
3. **`model.py fit-baseline` and `model.py fit-topic`**, then
   **`tests/run.py --dataset`**, started by a small script that waited for
   the refresh to end and shut the computer down when they finished. The fits
   took half a minute and 44 minutes, the checks four. Nothing was committed
   overnight. The refresh rewrote `static/field.json` from the new
   problemset, as before.

### What came back

| | before | after |
|---|---|---|
| submissions | 4,103,299 | 4,183,522 |
| problems seen | 30,957 | 31,226 |
| rating changes | 169,418 | 171,610 |
| first attempts the model learns from | 1,679,573 | 1,719,531 |
| problems with a difficulty estimate | 11,097 | 11,155 |
| the baseline's curve | +0.2637 + 0.1202 · gap | +0.2648 + 0.1192 · gap |

### Is the new model the old one, a little wiser?

The same comparison of the two files, with the same rule for stopping: a
weight that changes sign, or a thousand problems moving. Same
configuration, same 39 topics, no problem dropped, 58 new. A problem's
difficulty moved by 0.020 on average (0.026 in November); the two files'
difficulties correlate at 0.998. Six problems moved by more than 0.35, the
most by 0.42. Unlike October and November these were not the newest
contests' problems but old ones rated 2700 to 3300 -- 1519E, 722F, 1129E,
2271G, 1783G, 526G -- each tried by only 6 to 14 people in the data, two to
four of them new this month. Small samples move, and none of these is near
the 800–2100 the site offers. "dfs and similar" changed sign again, +0.003
to -0.010: zero both times, in effect. No user or attempt weight changed
sign.

One weight is worth writing down although it did not change sign: the
column for problems whose index is not a letter sits at -22.3, now -22.7.
In this data those are only contest 921's numbered problems, rated 3200,
scored by points, and never accepted on a first try. The column is not
penalised, so with no success to stop it, it slides a little further every
refit. It changes no prediction the site makes, because those problems are
never offered, and it is left as it is.

### What the dates showed

Seven of the eight recent contests the November model had no difficulty for
(2272 to 2284) were held in the two weeks *before* its data was fetched.
Codeforces had not yet rated their problems then, and the fit learns only
from rated problems, so the model went a month without them. Every refresh
will do the same to the contests of its last two weeks or so. Noted, not
acted on.

### How it was checked

All 546 checks, the dataset tier included, on the refitted files.

## 2026-12-08 — The third forward window

Run the way the first two were: the window written into ADR 0013 and
committed (`37da061`) before the command, then scored once. The November
files, on the 22,262 first attempts made in the four weeks after their data
ended.

The rating alone scored 0.6541 and the model 0.5906: lower in every
stratum, by the widest margin of the three windows, and not the luck of the
sample. It was also the best calibrated of the three, 2.3 points, still a
few points pessimistic around 50%.

On the problems the files had no difficulty for, the model was ahead of the
rating this time (0.6276 against 0.6551), where in the second window it had
been behind. Neither settles anything: this window's 3,758 attempts there
are about 2.4 contests' worth, and the command says so. The fall-back idea
stays where 2026-11-15 left it, open and unasked for.

The first attempt at running it failed before it started: the wrapper that
keeps the computer awake was given `.venv/Scripts/python.exe` with forward
slashes as a relative path, and Windows could not find it. Nothing was
scored, so the one look was not spent; the run that counted used the full
path.

Nothing was changed on account of the result. `/how` still shows the first
two windows.

## 2026-12-08, evening — A goat on the progress page

The fifth step of the redesign. The progress page's only moving thing was
a blinking square, and it was the part of the waiting that read as boring.

The first try, the evening before, was a pixel figure climbing a zigzag
rating line through bands of the rank colours and falling back at the top.
It was rejected in full: the idea, the background, the figure and the
rhythm. A line on a progress page looks like a chart that means something,
and falling back looks like failing. The direction chosen instead was the
landing page's own field, with something walking its ridge.

Three rounds on one-off pages before anything went into the site:

1. **A goat walks the ridge** in from the left, up the front slope and
   back along the crest, then fades and starts again from the left. The
   look was liked; the loop was not: "not smooth, too harsh".
2. **The loop without a seam.** Four separate causes. The fade and the
   jump back to the start were one; the walk now goes there and back and
   the goat turns round at the ends. Starting and stopping dead were
   another; each move now ramps its speed up and down over 0.45 s. The legs
   stepped on a clock, so a slowing goat slid; they now step with distance
   walked. And every pixel of the sprite was rounded on its own, so the
   shape flickered a pixel wider and narrower as it moved; now the corner
   is rounded once and every cell is a whole number of screen pixels from
   it. Checked frame by frame over a whole loop: no step bigger than a few
   pixels.
3. **A goat that reads as a goat.** "Could be deer, dog." The first sprite
   had no feature only a goat has. The second has horns curving back
   (deer antlers branch, dogs have none), a beard, an ear out sideways and
   a shorter body. Grazing, the same head moves down and forward, so it is
   still recognisable with its head lowered.

Built into the site with the decisions in ADR 0032. The ridge is the
landing page's sample rating, because the page does not know the
visitor's yet. The walk survives the page's own reloads through a start
time in session storage. A phone draws fewer dots, as the results page's
field does. No script, no field or a field that fails to load all leave
the square as it was.

One thing it broke on the way: the checks read the stylesheet's first
phone block to test the table's padding, and the goat's own phone rule,
put in a block of its own further up, became the first. It went into the
existing phone block instead, where everything else for phones is.

Also fixed: "about 1 seconds". Both the progress page and the results
page's re-sync line now say "1 second", and both counting scripts change
the word as they count.

### How it was checked

All 546 checks, four of them new: the page sends the sample's rating and
the aim, no field file means no script and the square stays, the sprite's
rows are all one width, and one second is singular. Looked at in a
browser at 1020 and 375 pixels wide, with no sideways scroll.

## 2026-12-08, night — Rank squares on the submissions table

The last round of the results-page redesign: each rating in the
submissions table gets its rank's square before it, the same mark the
five already have. The number stays grey; the colour is only on the mark.
An unrated problem keeps an empty slot so the numbers still start at one
x.

Seen in a one-off page first, and it showed a clash: the verdict column
already had squares, green for accepted and red for everything else, and
Pupil's green (#008000) is almost the same as accepted's (#0a7a32). Two
columns of green squares side by side, one meaning "this hard" and one
meaning "solved". Four ways were tried on the same page:

- A: keep the verdict's square. The clash stays.
- B: make the verdict's mark a round dot, so a square always means a
  rating and a dot always means a verdict.
- C: no colour in the verdict, a tick or a cross in ink.
- D: no mark at all, "Accepted" in bold ink and everything else grey.

That raised a second question: every verdict that is not accepted was the
same red, including ones where the code was never judged as a solution.
A compilation error never ran a test (Codeforces does not even penalise
it), a skipped submission was not judged, and one still waiting has no
answer yet. Calling those red says "your solution was wrong", which is
not what happened. Counted in the local database's 59,000 submissions:
compilation errors are 1.6%, skipped 0.5%.

Chose B with a third group: green dot for accepted, red dot for a wrong
solution (wrong answer, time limit, runtime error, memory limit, partial,
hacked ...), and a hollow dot with a grey word for the never-judged ones.
The list of never-judged verdicts is one set in `web.py`, `UNJUDGED`,
next to the function that words them, and it includes `TESTING`, which
Codeforces sends while the tests are running. Not a colour per verdict:
a dozen colours would collide with the seven rank colours, and the words
already say which error it was.

The dot's ink edge is a shadow, not an outline: an outline follows a
rounded corner only in newer browsers.

### How it was checked

All 548 checks, two of them new: four never-judged verdicts (compilation
error, skipped, no verdict, testing) are hollow while a wrong answer and
an accepted keep theirs, and a 1500 is drawn with Specialist's square
while an unrated problem keeps the empty slot. Looked at in a browser at
1020 and 375 pixels wide, with no sideways scroll.

## 2026-12-08, night — Rule 13 on a phone: the field after the five

Found on 12-06 and left for its own change: on a 375 × 812 phone the first
of the five started at 712 pixels (737 with the re-sync line), and rule 13
says the top half, 406. The field over the five is 313 pixels tall on its
own, so nothing short of moving it could pass: even with everything else
above the five removed, the field would still push the first row past the
line.

On a phone the field now comes after the five, before the topics. It reads
as a picture of the table above it, which is what it is. On anything wider
than 640 pixels nothing changed.

How: the field is outside the React island and the five are inside it, so
they cannot be reordered in the template without moving the island's
edges. On a phone the page's column becomes a flex column, the island's
wrapper steps out of the layout with `display: contents`, and `order` puts
the field between the island's two sections. The field is hidden from
screen readers already, so the reading order is the same as before. A
browser without `:has()` keeps the old order.

One thing it changed by accident: in a flex column margins stop collapsing
into each other, and the topics' last line (32 pixels below it) now added
to the next heading's 64 instead of folding into it. Every section's top
was measured before and after; that was the only gap that moved, and it
is put back.

### How it was checked

Measured at 375 × 812: the first row starts at 360 pixels, with the re-sync
line showing; every heading below the five is where it was; no sideways
scroll. At 1020 pixels the page is unchanged. All 549 checks; the new one
reads the phone rules out of the stylesheet, and fails on the stylesheet
from before the change.

## 2026-12-28 — A page that gives the five-second test by itself

The sheet from 11-16 assumed somebody sitting next to the person. Nobody
who uses Codeforces is within reach in person, so the testers will come from
posts online, and a stranger will press a link sooner than join a call. The
page, `static/five/`, does what the person holding the sheet would have
done: shows the landing page for five seconds, hides it, asks, and the same
for a results page. It was put off on 12-06 until the redesign was finished,
because it shows pictures, and pictures of a design about to change test
the wrong thing.

What was decided while building it:

- **It keeps nothing.** The answers are text on the last screen, which the
  person copies and sends back. A form that saved them would need a table, a
  line on `/privacy` and storage that survives, for three to five people.
- **It lives in `static/` and is not a page of the site.** So it sets no
  cookie and is never counted as a visit, and after the test one folder is
  deleted.
- **One question at a time, no going back.** "What did the percentage next
  to each problem mean?" gives away the answer to the question before it.
- **None of the site's yellow.** One question asks what they remember
  seeing; it should not be the test.
- **Both pictures are loaded and unpacked before either can be shown.** On
  a slow connection the five seconds would otherwise go on a blank screen,
  and the misses would look like the page's fault. How long each picture was
  really up, and whether the person switched away meanwhile, comes back with
  the answers.
- **T1 is timed from when the page appears, not from the question.** The
  buttons in the picture are real, invisible buttons laid over it. Where
  they go is measured in the browser when the pictures are taken and written
  to `spots.json` beside them, so the two cannot disagree.

**What broke.** The first version passed every check and a scripted run from
start to finish, and was still wrong in three ways that showed only in the
screenshots: the picture on a computer stood 78 pixels off centre with its
right side against the edge, the one on a phone began 16 pixels down, and
the last link was set one character to a line. One cause: two of its class
names, `five` and `stage`, are also the landing page's, so the landing
page's rules applied to it as well. Renamed, and a check now fails if the
page and the site's stylesheet share a class name.

Not live yet. It goes up with the next push, and the paid disk comes before
the first post, as the sheet says.

### How it was checked

All 564 checks, the dataset tier included; eleven are new. They hold the
page to the sheet's wording in both languages, the pictures to the sizes
they were measured at, and the button names in them to the results page's,
so renaming a button fails until the pictures are taken again. The whole
test was also taken twice by script in a real browser, at 1366 × 680 in
English and 390 × 700 in Chinese: each picture up for 5.0 seconds, the
press on "too hard" recorded as that, nothing stored, and nothing asked of
any other server. No real person has taken it yet.

## 2026-12-29 — The paid instance and its disk

Bought before the first tester, as ADR 0017 said: the free server emptied
the database every time it slept, and took half a minute to wake. The landing
page took 31 seconds to answer yesterday after a quiet spell; today, 0.2.

No code changed. ADR 0017 had put the database's path in a setting, so moving
it was typing `/var/data/nextcf.db` into the host's page. Two things were
different from what was written down in September: the plan has a new name
(`0.5c-512mb`, not Starter), and it is chosen on a page called Compute.

`python db.py`, run on the server, shows the file on the disk with one visit
in it and nobody counted, because the one visit is the author's and the
settings that exclude the author work.

Left to prove was that the file is there after a deploy, and the next push was
the test. It is: a new instance, and the same user, 39 submissions and plan of
five as before it.

A mistake in checking it. The pages were fetched with a script after the push,
and a request that brings no cookie is a new person each time, so four of the
"people" in the live count are the check itself. A sixth visit is not
explained yet. The rows go before the first post does, and from now on a check
of the live site asks for headers only (HEAD, which is not counted) or for
files under `static/`.

Listed one by one, the sixth came 48 seconds after the push and before the
check began, so it looked like the host's own request to a new instance, which
would have meant a false person with every deploy. The next deploy, the same
evening, added no row, so it is not that, and who it was stays unknown. The
five rows are deleted.

## 2026-12-29 — The test page shows the whole results page and keeps the answers

The author looked at the test page as a tester would, and found two things
wrong with it.

**The second picture showed too little.** It was the first screen of the
results page, because the sheet says "show its top". On a computer that
screen is mostly the header: one problem of the five was on it, and half the
questions after it are about the five. The picture is now the whole page, and
it can be scrolled during its five seconds, as the real one is. The page
writes down how many of the five were reached.

**Copying the answers and posting them back was too much to ask.** Each
answer is now sent to the server as it is given, in a table of its own (ADR
0033). The copy button stays. Storing nothing had been the right choice while
the database was emptied several times a day; the disk
removed the reason, and the page had not been thought about again.

The page asks for no comment now, for a second reason: a comment with the
answers in it would be read by the next tester before the test.

### How it was checked

Seven new checks, 571 in all: what is not an answer is refused, an answer
cannot be written over, a full table refuses, sending one is not a visit and
sets no cookie, and `/privacy` says what is kept. An older one caught a mistake: the
first screen's Chinese had used the character for "problem". The whole test
was taken twice by script in a real browser, on both sizes. On the phone's,
the connection was cut before the fourth question and came back on the last
screen: the page said some answers had not arrived, sent them, and then said
they had. No real person has taken it yet.

Live the same evening. The first answers kept on the server are the author's
own click through it on a computer: twelve rows, all where they should be, and
no visit recorded. They are not a result and are deleted.

Then the author took it on a phone, and did not understand the last question,
"How does the site find out?" It asked a visitor to explain the inside of the
site. It now asks what they would do on the page after solving the problem.
What counts as right was rewritten with it, before any stranger was asked.

The first post asking for testers went up on Codeforces the same evening,
tagged `?from=cf`. A second, on Reddit's r/codeforces, tagged `?from=reddit`,
was removed by Reddit's own filter within minutes; it looked published to the
author, and only a window that was not signed in showed that nobody else could
see it. By the sheet's rule answers are taken for seven days, until
2027-01-05. Nothing is deployed in that week unless something is broken: with
a disk attached a deploy takes the site down for a moment, and somebody could
be half way through.

## 2026-12-30 — The five-second test after one night: every question fails

The worry the evening before was that nobody would notice the Codeforces post.
It brought 47 runs in four hours. Matched by
window size and time, which is a guess, they are about 38 people: several
closed the page and started again. 22 runs reached the end. Two of those said
they had seen the test before and are counted apart, which leaves **20
people, one of them on a phone**. The sheet asked for three to five.

Marked by the rules in `docs/five-second-test.md`, as they stood before
anybody was asked:

| | Right, of 20 | The rest |
|---|---|---|
| L1 what the site does | 5 | 7 half: something about ratings or profiles; 8 no idea |
| L2 first step: type a handle | 7 | mostly no idea |
| R1 what the results page shows | 1 | 12 took it for their own statistics, a rating graph or problems already done |
| R2 what the percentage means | 2 | nearly all no idea; one took it for the problem's own solve rate |
| T1 "too hard" within five seconds | 6 | 8 more pressed it, in 8 to 32 seconds; 6 pressed something else |
| T2 what to do after solving it | 3 | 4 named "too easy", others "skip" or no idea |

A question passes when everybody is right. None does, and answers still to
come cannot change that. The week stays open until 2027-01-05 as written, but
there is no reason to post anywhere else.

### What the pages did wrong

**The results page looks like a profile.** Its order is the handle in the
largest letters, "200 submissions", a rating graph, and only then a panel
whose heading is the single word "Next". Below that is a long table of topics
and another of old submissions. People answered "my stats", "the problems
that i did..?", "Dashboard". The page's one job is to hand over five problems,
and nothing at its top says so.

**On the landing page the loudest name is somebody else's.** Eight of the 20
wrote down "tourist", the example in the handle field. Several others
remembered the graph. Both say "a rating site".

**The chance is explained only under the list**, in the smallest text of the
panel, after all five numbers.

**The buttons have no place for "solved it".** "Too easy" is the nearest thing
to it on each row, so that is what people reach for.

Two people also said the pages looked generated. The question was never
asked, so it is not a count, but §7.1 of the spec is about exactly that.

### What the test itself did wrong

- Five seconds for a page four and a half screens long is little. Several
  answers to R2 are "too fast" or "did not see". R2 therefore says that the
  number is not noticed, more than that it is misunderstood. R1 does not have
  that excuse: people were sure of what they saw, and wrong.
- 15 of the 47 runs end right after the first picture, before a word was
  typed, though seven of those look like people who then started again.
- 20 people came from one post on one site, on one night.

## 2026-12-30, night — Changing the pages for what the test found

Seven changes, one for each thing people missed; the reasons are in the
amendments to ADR 0031 and ADR 0026. They are inferred from the answers, not
proven: only new people can say whether they were the right reasons.

On the landing page the handle field's example is "your handle", and the
sentence above it starts with what to do. On the results page the five come
before the field, under "Five problems to solve next"; the handle is smaller;
the chance is explained above the numbers; and every row has "solved".

**The fix for the worst answer already existed.** On a phone the five had
come first since 2026-12-08, because rule 13 is measured on a phone. The
brief's rule 25 says "the five come first" and only then gives the phone as
the measurement. The rule was read as its measurement, and the computer,
where 19 of the 20 took the test, kept the old order.

**"solved" first looked like a small button and was not.** The page has a
check of its own that starts when the visitor comes back to the tab, which is
exactly when they would press it. So a press has to join a check that is
already running, start its own if that one was held back by the
once-a-minute limit, and say something when nothing is found. Each of those
is a test.

### How it was checked

577 checks passed, and four were skipped that need the full dataset. In a
browser at 2000, 1366, 390, 375, 360 and 320 pixels nothing scrolls sideways,
and on a 375 by 812 phone the first problem starts at 341, inside the top
half. Three things were found by looking and
fixed: the new sentence ran to a fourth line, "Your chance" squeezed the
problems' names on a phone, and the four buttons ran off a 320-pixel screen.
One list is over the line: with a long topic name the first problem starts at
414 on a phone, and half of an 812-pixel screen is 406. "solved" was pressed in the browser for the case where nothing is found;
the tick is covered by tests only.

Not deployed. The first round is open until 2027-01-05, and its pictures, in
`static/five/`, stay the old pages until then.

## 2026-12-30 — The first strangers to use the site itself

The test page's last screen links to the real site. `python db.py` on the
server, about 08:00 UTC, the author excluded:

| | |
|---|---|
| people, by cookie | 38 |
| of them, looked a handle up | 19 |
| handles looked up | 17 |
| came back on another day | 0 |
| came from the test's link | 24, of whom 17 looked a handle up |
| came with no tag | 14, of whom 2 did |
| problems shown | 150, in 30 lists of five |
| of those, tried afterwards | 4: two accepted first time, two not |

What it says and what it does not:

- **People who reach the site use it.** 17 of 24 typed a handle, on the old
  pages, straight after a test that showed those pages explain themselves
  badly. Getting people to start is not the weak point.
- **One person pressed nearly all the buttons.** 30 lists for 17 handles and
  52 answers on record first read here as "people press buttons more than they
  solve". The split, asked for an hour later, says otherwise: 50 "too hard"
  from one handle, 2 "too easy" from another, no "skip". All 13 lists that
  were finished belong to one handle, and the other 19 are still on their
  first five. 50 is also the most answers kept for a handle (ADR 0021), so
  the real number is probably higher; 13 lists hold 65 problems. **Most
  people looked at five problems and pressed nothing.** Totals without the
  number of people behind them were the mistake.
- **"Too hard" thirteen times runs out of road at the fourth.** By the
  staircase (ADR 0027) an all-"too hard" list moves the target from 50% to
  52.5, 56.3, 61.9 and then 65, where it stops. The stored lists show exactly
  that: 50, 52.5, 56.3, 61.9, then nine at 65.
- **It was clicking, not difficulty.** The first list was open for eleven
  minutes; the next twelve went by in under three, 9 to 20 seconds each,
  which is about the time it takes to press six buttons and not enough to
  read one problem. The handle is rated 3160, far outside the 1000 to 1999
  the model learned from, and may not even be the visitor's own. Nothing is
  changed because of it.
- **Nobody came back, and it is too early to say so.** A return means another
  UTC day, and nearly everybody here arrived within the last one. The same
  goes for the four tried: a history is fetched again after 20 hours or on
  a return, so a problem solved this morning is not in the count yet.
- **The chances cannot be judged on four attempts.** Two of four is what
  "about 50%" would give, and so is almost anything else.
- The 14 without a tag are not explained. Two looked a handle up; the rest may
  be people, link previews or crawlers, and the record cannot tell them apart.

Against section 9: 19 of the 50 who have used it, 0 of the 20 who returned.

## 2026-12-30, evening — Twice as many people, the same answers

63 more runs of the test since the count above, 111 in all; by window size and
time the new ones are about 50 people, which is a guess. 23 of them reached the
end, none had seen it before, three on a phone. Marked by the same rules:

| | First 20 | Next 23 | All 43 |
|---|---|---|---|
| L1 what the site does | 5 | 5 | 10 (23%) |
| L2 first step: type a handle | 7 | 4 | 11 (26%) |
| R1 what the results page shows | 1 | 2 | 3 (7%) |
| R2 what the percentage means | 2 | 1 | 3 (7%) |
| T1 "too hard" within five seconds | 6 | 5 | 11 (26%) |
| T2 what to do after solving it | 3 | 9 | 12 (28%) |

- **The findings hold.** Two groups who never saw each other's answers fail the
  same questions by about the same amount. The one that moved, T2, moved
  because more people named "Check what I solved" or went on to the next one.
- **Three of the 23 asked for what has been built since.** "I would look for
  something like 'mark as solved'", "I would mark it as done", "a tick or some
  indication of a solve". That is the "solved" button and its tick.
- 12 of the 23 remembered "tourist" (20 of 43 in all), 10 the yellow.
- 21 of the 63 stopped after the first picture without typing a word, 38 of
  111 over both. The test asks for typing too early; to fix before round two.

The site itself, author excluded, against the morning's count: 65 people (38),
35 looked a handle up (19), 34 handles (17), 9 recommended problems tried (4),
three of the nine accepted first time. Five lists were asked for by topic,
the first ones. **"0 came back" could hardly have been anything else:** a return
is another UTC day, and every run of the test so far was on 12-30 UTC.

One visitor wrote to say they like the site. Asked whether they had tried any
of the five: not yet, because they already follow another roadmap, one they
had a chatbot write for them. One person, but it is the first reason anybody
has given for liking the page and not solving the problems: the five compete
with a plan people already have, not with having none. What a chatbot cannot
know is their history and how such predictions have turned out; the page does
not say that anywhere near the five. Noted, not acted on.

**The changed pages went live the same day, about 19:46 UTC**, instead of
after the test ends. New visitors were still being sent to the old pages, and
the test's own pictures are separate files that did not change, so the rest of
round one stays comparable. Anything counted on the site from here on is about
the new pages.

**How many answers were negative.** 65 of the 111 runs typed something. Ten of
those say something bad about the site:

- Four say it confused them: "exit immediately geez this is confusing as hell
  bye", "I understood nothing literally", "im confused", "very stimulating and
  bright and confusing".
- Three would not use or return to it: "I will not", "i wouldn't use it
  probably", "I would not come back to this page" (translated).
- Three are hostile or call it machine-made: "ai slop", "Close it", "some ai
  generated thing".

Four more complain about the test (five seconds is too short), not the site.
Nobody was asked for an opinion, so 10 of 65 is not a rate of dislike. The
larger number is still the quiet one: 33 of the 43 who finished could not say
what the site does.

**The tick works with a real account.** The author solved 2278A from their own
five and the live page shows it as solved, "1 of 5 done, 1 solved". The plan
was 23 hours old, so it also survived the deploy.

The same page shows a list that is hard to believe: problems rated 800, 1700,
800, 1500 and 2200, all between 48% and 52%, for somebody computed at 1383.
What people did on them, from the dataset, with a shown rating of 1183 to 1583
at their first attempt:

| Problem | Rating | People | First try accepted | Ever solved | First tried in practice |
|---|---|---|---|---|---|
| 2278A | 800 | 432 | 60% | 97% | 17% |
| 2227C | 800 | 495 | 64% | 99% | 30% |
| 2195E | 1500 | 373 | 53% | 99% | 45% |
| 2277D1 | 1700 | 116 | 61% | 93% | 50% |
| 1156E | 2200 | 28 | 68% | 100% | 100% |

- **The two 800s are real.** About four in ten people at this level get the
  first submission wrong and then solve it. First-try chance and rating measure
  different things.
- **The 2200 is the known weakness, ADR 0023's last fifth.** Few people near
  this rating tried it, none of them during a contest: they picked it, and
  people pick what they can do. Their 68% says little about somebody who was
  handed it.

Nothing changed. The page gives a visitor no way to tell these two cases
apart, which may be one reason people look at the five and leave. That is a
guess from one list, to be checked against what visitors do.

**A problem now opens in a tab of its own.** The author's first complaint from
using the live site: a problem's link replaced the list, and coming back meant
the back button. Solving takes an hour and the list is what a person comes back
to, so every link to a problem, on both pages, opens a new tab and says so to a
screen reader. Links inside the site still open in place. None of the 111 test
runs could have shown this: they looked at pictures.

**"48%" on a problem the author could not have solved.** 2277D1, rated 1700,
for a computed 1383. The author read a solution and could not fully follow it.
The model was not wrong about the people it learned from. It learned from the
wrong people. Those who entered that round with a shown rating of 1183 to 1583:

| | People |
|---|---|
| Entered the round | 208 |
| Submitted D1 at all | 53 (25%) |
| Solved it | 20% |
| First try accepted, of those who submitted | 60% |
| First try accepted, of those who entered | **15%** |

Somebody who has no idea does not submit, and somebody who does not submit is
in no row the model reads. It is not one problem. Every 2026 round in the
dataset, 86 of them, people rated 1000 to 1999 with more than six rounds
behind them:

| Problem minus person | Submitted | First try, of submitters | First try, of entrants | Solved, of entrants |
|---|---|---|---|---|
| -400 | 97% | 72% | 70% | 95% |
| -200 | 93% | 64% | 59% | 87% |
| 0 | 77% | 53% | 41% | 66% |
| +200 | 49% | 45% | 22% | 35% |
| +400 | 22% | 37% | 8% | 13% |
| +600 | 8% | 29% | 2% | 3% |

- **Easy problems are nearly right, hard ones are far too hopeful**, and the
  gap grows with every hundred points. A target of 50% on the first column of
  chances picks problems about 100 points above a person. On the honest column
  it would pick problems about 100 below.
- **ADR 0023 said data made of choices cannot show this. That was too strong.**
  Practice cannot. A round can: `rating_changes` lists everybody who entered,
  including those who sent nothing for a problem.
- **The entrants' column is a low estimate.** A round ends after two or three
  hours, and some never reached the problem. Practice has no clock. The truth
  is between the two columns.
- "The % is your chance of solving it on the first try", put on the page this
  week, promises more than the number means.

Not acted on yet. The candidate is a second factor: the chance of getting as
far as submitting, fitted on rounds, times the chance the model gives now.

## 2026-12-31 — A second factor: the chance of getting as far as submitting

A trial, on the author's machine only. Nothing on the site has changed.

    chance = P(submits at all) x P(first try accepted, given a submission)

The second factor is the model as it is. The first is the same kind of model
(gap, level, experience, position, topic, problem, person) fitted on one row
per person who entered a round and problem in it: 752,889 rows, 191 rounds
since January 2025, label "sent something during the round".

Scored on one question: of everybody who entered, whose first submission was
accepted? The model tested is the one committed on 2026-09-18, fitted on
nothing after 09-15. Log loss, lower is better:

| | New rounds, 09-16 to 12-06 | People the first factor never saw, July to 09-15 |
|---|---|---|
| Rating only, fitted on this question | 0.3576 | 0.3394 |
| Today's chance | 0.5495 | 0.5059 |
| Two factors | **0.3561** | **0.3229** |
| One model fitted on this question directly | 0.3569 | 0.3220 |

By how much harder the problem is than the person, new rounds:

| | Today says | Two factors say | Happened |
|---|---|---|---|
| -200 | 62% | 57% | 56% |
| 0 | 55% | 42% | 39% |
| +200 | 48% | 24% | 19% |
| +400 | 41% | 9% | 6% |

- **What the site calls 50% happened 22% of the time** among those entrants,
  32% in the second test. What two factors call 50% happened 48% and 56%.
- **On new problems it only just beats rating alone** (95% interval for the gap
  0.0001 to 0.0027). On problems with a record it is clearly better (0.013 to
  0.020), and the site offers mostly those.
- **A problem's own term made new rounds worse** (0.2451 to 0.2491 on July to
  September, submitting alone). A curve fitted alongside it is steeper than the
  truth for a problem whose term is unknown. The new-round column was therefore
  scored without it, the other with it.
- **One direct model does as well.** The two factors are kept because the
  second still learns from practice, which is most of the data.

2277D1 for the author goes from 55% to 9%, 1156E from 52% to 1%, and the two
800s stay at 58% and 51%. (Refitted today, so not the exact figures the page
showed.) The fives for 60 people drawn from the dataset:

| | Median, against their rating | 500 or more above | Median spread of the five |
|---|---|---|---|
| Today, target 50% | +48 | 16% | 1000 |
| Two factors, target 50% | -168 | 0% | 500 |
| Two factors, target 40% | -35 | 0% | 500 |

ADR 0023's last fifth, picks far above the person, is gone without a rule
about rating.

**What it cannot say.** A round has a clock and practice has none, so for
practice the first factor is too low by an unknown amount. Some of the test
rounds were also in the summary table of 12-30 that suggested this. The July
to September half of the second test was in the older model's own data, for
both sides alike. What visitors do with the problems they are given is the
only full test.

Open: whether to build it, and the target. 50% would now mean easier problems
than before.

## 2026-12-31 — Built: the chance has two factors, and the aim is 40%

Decided and built the same day (ADR 0034).

**How many years of rounds to learn from.** Log loss for "submitted something",
people the fit never saw, problems within 400 points of the person:

| Rounds since | Problems of 2026 | Problems of 2023 | Problems on offer with a term of their own |
|---|---|---|---|
| 2025 | 0.4353 | 0.4441 | 1,269 |
| 2022 | 0.4401 | 0.4222 | 3,549 |
| 2015 | 0.4403 | 0.4225 | 7,734 |

2015: a small loss on this year's problems, and a record for most of the rest.
A trend by year changed nothing (0.4405).

**The check, on the version that ships** (spec section 9): of what it calls
about 40%, 39% was solved first try on new rounds and 42% by new people. What
the site called 40% before: 6% and 15%.

- **A term of the person's own is left out.** It was worth 0.003 on new rounds
  and nothing on people the fit has not seen.
- **The drawn curve needed its own fit.** A straight line over 600 points either
  side said 31% for a problem level with the person, where 36% happened. Over
  200 points it says 35%.
- **The ridge became a wall one dot thick**, because the new curve is almost
  four times steeper and the ridge was drawn 2.5 points of chance wide. Its
  width is now fixed in rating points, at what it was.
- **Two flags covered each other** once three of the five shared a rating. The
  heights allowed for poles side by side, not one behind another. Measured on
  the screen now: none overlap at seven ratings from 900 to 3000.
- **A database from before could have broken the update**: one table can have
  the new column and the other not. An older test of the migrations caught it.

The five for the same 60 people as before: median 57 points below their rating,
one pick of 300 at 500 or more above (it was 16% of them), median spread 500
(it was 1000).

An 800 can still be offered at 42%: nearly everybody gets as far as submitting,
and the first submission is then wrong more often than not. That is what the
second factor is for, and a five may still look uneven because of it.

## 2027-01-01 — 79 people with 35 handles: the count is wrong somewhere

`python db.py` on the server, the author excluded, against the evening of
12-30:

| | 12-30 evening | 01-01 |
|---|---|---|
| people, by cookie | 65 | 123 |
| of them, looked a handle up | 35 | 79 |
| handles looked up | 34 | 35 |
| came back on another day, by cookie | 0 | 3 |
| handles opened on another day | | 4 |
| recommended problems tried | 9 | 17 |

**The 79 is not 79 people.** 44 more "people" looked a handle up and only one
more handle appeared. 47 of the 79 came with no tag on their link. The likely
cause, not yet proven, is a program following the topic links on somebody's
results page: it keeps no cookie, so each page it opens gets a new id and
counts as a new person. The problems shown in topic lists point the same way:
five lists on 12-30, 168 problems by now, which is about 34 lists. None of
them was tried. The comment above `ROBOTS` in `web.py` describes exactly this;
robots.txt is a request, and a program may ignore it.

Until that is settled, **35, the number of handles, is the figure to use**
against section 9's 50. The topic half of the calibration table may hold
showings nobody saw. The query that decides it: cookies per handle, with the
first and last time.

**Three people came back**, all from the test's link, the first ever. A return
is another UTC day, so a visit on both sides of midnight would count too;
their times have to be read before this is called a return.

**17 problems tried, 8 accepted on the first submission.** Where the site said
48%, 3 of 9; 52%, 4 of 7; 87%, 1 of 1. Too few to judge anything. None of it is
filed near 40%, so it says nothing yet about the chance shown since 12-31.

**The five-second test has stopped by itself.** Two runs since the last count,
one on 12-30 and one today, neither finished. The result stays at 43 people
and every question failed. The printout was longer than the terminal keeps:
the first runs, before 03:10 UTC on 12-30, were cut off, so a full copy still
has to be saved before the table is dropped.

## 2027-01-01, later — The 44 came from a link this site made itself

Cookies per handle, on the server: **`__Handle__`, 44 cookies, 44 pages**, from
12-31 20:20 to 01-01 17:41 UTC. Nobody else has more than four. One cookie per
page is a program that keeps none.

It was given the address here. The landing page's "Continue as" link is hidden
until a script fills in the handle this browser remembers, and until then it
pointed at `/results/__HANDLE__`. A crawler reads the page without running the
script and follows hidden links like any other. `__Handle__` happens to be a
real Codeforces account, registered in 2019, so the site fetched its history,
made it a page, and the crawler went on through that page's topic links.
robots.txt asks it not to.

This is the second time that link has done harm. In September it was shown to
every first visit (the `hidden` attribute lost to a CSS rule). That fix hid the
placeholder and left it in the page. **A made-up value inside a real address is
still a real address**; the link now has none until there is a handle to put in
it, and a check reads the landing page for any results address at all.

What the count says without those 44:

| | 12-30 evening | 01-01 |
|---|---|---|
| looked a handle up, by cookie | 35 | **35** |
| handles looked up | 34 | **34** |
| came back on another day | 0 | **3** |

- **Nobody new has looked a handle up since 12-30.** The post has run out of
  readers; the numbers will not grow by waiting.
- **The three returns are real**: 24 hours and 49 minutes, 25 hours and 19
  minutes, and a little over two days between first and last visit, so none is
  a visit across midnight. One of them has opened 22 pages.
- Most of the topic lists on record were shown to the crawler. They were never
  tried, so the calibration figures above do not change, but the rows should go.

Still to do on the server, after the corrected page is live: delete the rows
for `__Handle__`, then look again in a few days. The crawler already knows the
addresses, so it may come back to them.
