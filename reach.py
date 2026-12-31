"""The chance of getting as far as submitting -- the first of two factors.

ADR 0034. The number beside a problem is

    P(solved on the first try)  =  P(you get as far as submitting)
                                 x P(the first submission is accepted,
                                     given that you submitted)

model.py's topic model is the second factor. It learns from submissions, so
it has never seen anybody who read a problem, had no idea, and closed it:
such a person leaves no row. On problems 200 points above them it said 48%
where 19% of the people who entered the round got it right first time.

This file fits the first factor. A ROUND is the one place where giving up
leaves a trace: rating_changes lists everybody who entered it, so an entrant
with no submission on problem D is somebody who did not get there.

    one row     one person who entered a round x one problem of that round
    y = 1       they submitted something on it during the round

The fit itself is model.TopicModel, unchanged, on those rows: the rating gap,
the person's level and experience, the problem's place in the round, its
topics, the problem itself, and the person. What comes out has the same shape
as topic_model.json, so the website scores it with the same PracticeScorer.

WHAT IT CANNOT KNOW. A round has a clock and practice has none. Some entrants
would have got there with another hour, so for practice this factor is too low
by an amount nothing in this data can say. ADR 0034 has what was decided about
that.

Usage, on the author's machine where dataset.db lives:
    .venv\\Scripts\\python.exe reach.py fit        write reach_model.json
    .venv\\Scripts\\python.exe reach.py compare    ADR 0034's table, again
"""

import argparse
import bisect
import json
import math
import sys
import time
from array import array
from collections import defaultdict
from pathlib import Path

import db
import model

# How hard each kind of number is pulled towards zero (model.TopicModel, "L2
# REGULARISATION"). The person's is weaker than the topic model's 30: a round
# gives six or seven rows about somebody, not hundreds.
LAM = {"tag": 10.0, "problem": 3.0, "user": 10.0, "user_topic": 30.0}
GROUPS = ("tag", "problem", "user")
EXTRAS = ("shape", "level", "experience", "position")

# Rounds from this day on are learned from. Nearly all of them, because a
# problem has a term of its own only if its round is in here: from 2015 that is
# 7,734 of the 11,244 problems the site can offer, from 2025 it is 1,269.
# Measured 2026-12-31 on people the fit never saw: old rounds cost a little on
# problems from 2026 (0.4353 -> 0.4403 within 400 points) and gain four times
# that on problems from 2023 (0.4441 -> 0.4225).
SINCE = "2015-01-01T00:00:00Z"

# The rating-only curve below is a straight line in log-odds, and the truth
# bends: far below a person everything is solved, far above nothing is. So the
# line is fitted where the five are chosen from. Over 600 points either side
# it said 31% for a problem level with the person, where 36% happened; over
# 200 it says 35%.
CURVE_WITHIN = 200


def entrants(conn, since=SINCE):
    """One row per (person who entered a round, problem of that round).

    Returned as a model.Attempts, so TopicModel can be fitted on it as it is.
    Three columns are added beside the usual ones, one value per row:

        first[i]   1 if their first submission was accepted: the event the
                   two factors together predict
        solved[i]  1 if any submission during the round was
        round[i]   the contest id
    """
    # Everybody's rating GOING IN: the one Codeforces computed with after
    # their previous round. A person's first round has none, and is left out,
    # as the topic model leaves out attempts made before a first rating.
    changes = defaultdict(list)
    for handle, contest, rating, at in conn.execute(
            "SELECT handle, contest_id, new_rating, rated_at FROM rating_changes ORDER BY rated_at"):
        changes[handle.lower()].append((at, rating, contest))
    entered, first_rated = defaultdict(list), {}
    for handle, rounds in changes.items():
        first_rated[handle] = rounds[0][0]
        computed = model.computed_ratings([(at, rating) for at, rating, _ in rounds])
        for i in range(1, len(rounds)):
            if rounds[i][0] >= since:
                entered[rounds[i][2]].append((handle, computed[i - 1][1], rounds[i - 1][1]))

    # The problems of each round, under the canonical id (ADR 0010): a Div. 2
    # round's copy of a Div. 1 problem is the same problem. Only what can be
    # recommended: in the problemset, and rated.
    canonical = dict(conn.execute("SELECT alias_id, canonical_id FROM problem_aliases"))
    known = {row[0]: tuple(row) for row in conn.execute(
        "SELECT id, contest_id, problem_index, rating, in_problemset FROM problems")}
    problems_of = defaultdict(list)
    for pid, contest, index, _, _ in known.values():
        target = known[canonical.get(pid, pid)]
        if contest in entered and target[4] == 1 and target[3] is not None:
            problems_of[contest].append((pid, target[0], index, target[3]))

    # What each entrant sent DURING the round, and when the round began: one
    # second before anybody in the data submitted. Problems solved afterwards
    # in practice do not count -- by then there is an editorial to read.
    sent, began = {}, {}
    for handle, pid, verdict, at, contest in conn.execute(
            """
            SELECT s.handle, s.problem_id, s.verdict, s.submitted_at, p.contest_id
              FROM submissions s JOIN problems p ON p.id = s.problem_id
             WHERE s.participant_type = 'CONTESTANT' AND s.submitted_at >= date(?, '-1 day')
             ORDER BY s.submitted_at, s.id
            """, (since,)):
        if contest not in entered:
            continue
        began.setdefault(contest, at)
        key = (handle.lower(), pid)
        if key not in sent:
            sent[key] = [verdict == "OK", verdict == "OK"]
        elif verdict == "OK":
            sent[key][1] = True

    # Experience: how many problems they had tried by then, counted from their
    # first rated round, exactly as the topic model counts it.
    tried = defaultdict(list)
    for row in conn.execute(model.FIRST_ATTEMPTS_SQL.format(where="")):
        handle = row[0].lower()
        if handle in first_rated and row[2] >= first_rated[handle]:
            tried[handle].append(row[2])
    for moments in tried.values():
        moments.sort()

    rows = model.Attempts()
    rows.first, rows.solved, rows.round = [], [], []
    tags_of = model.tags_by_problem(conn)
    users, problem_index, tag_index = {}, {}, {}
    for contest in sorted((c for c in entered if c in began and problems_of[c]),
                          key=lambda c: (began[c], c)):
        t = model._stamp(began[contest]) - 1
        for handle, rating, shown in entered[contest]:
            if handle not in users:
                users[handle] = len(rows.handles)
                rows.handles.append(handle)
            experience = math.log1p(bisect.bisect_left(tried[handle], began[contest]))
            for pid, target, index, difficulty in problems_of[contest]:
                got = sent.get((handle, pid))
                rows.u.append(users[handle])
                rows.p.append(model._register(rows, problem_index, tag_index, tags_of, target, index))
                # One context: PracticeScorer reads the PRACTICE intercept.
                rows.c.append(model.CONTEXTS.index("PRACTICE"))
                rows.g.append((rating - difficulty) / model.SCALE)
                rows.g_shown.append((shown - difficulty) / model.SCALE)
                rows.r.append((rating - 1500) / model.SCALE)
                rows.n.append(experience)
                rows.t.append(t)
                rows.s.append(None)
                rows.month.append(began[contest][:7])
                rows.y.append(int(got is not None))
                rows.first.append(int(got is not None and got[0]))
                rows.solved.append(int(got is not None and got[1]))
                rows.round.append(contest)
    return rows


def fit_rows(rows, idx, groups=GROUPS, extras=EXTRAS, log=None):
    """The model fitted on rows `idx`. Twenty sweeps: on validation the score
    stops moving in the fourth decimal well before that."""
    return model.TopicModel(groups, LAM, extras=extras).fit(
        rows, idx, max_sweeps=20, tol=1e-6, log=log)


def rating_only(rows, idx):
    """(intercept, slope) of a rating-only curve for the WHOLE event: solved on
    the first try, out of everybody who entered. baseline.json's curve is out
    of everybody who submitted, which is the number ADR 0034 stopped showing.

    Used where the site has only a rating to go on: the drawn field, whose
    ridge has to stand where the five are really aimed, and the list itself
    if the fitted models are missing."""
    counts = defaultdict(lambda: [0, 0])
    for i in idx:
        gap = round(rows.g[i] * model.SCALE)
        if abs(gap) <= CURVE_WITHIN:
            counts[gap][0] += 1
            counts[gap][1] += rows.first[i]
    a, b, _ = model.fit_logistic(dict(counts))
    return a, b


def fit(path):
    started = time.time()
    conn = db.connect(path)
    try:
        rows = entrants(conn)
    finally:
        conn.close()
    everything = range(len(rows))
    print(f"{len(rows):,} rows from {len(set(rows.round)):,} rounds, "
          f"{sum(rows.y) / len(rows):.1%} submitted ({time.time() - started:.0f}s)", flush=True)
    m = fit_rows(rows, list(everything), log=lambda line: print(line, flush=True))
    result = model.export_fitted(m, rows, None)
    a, b = rating_only(rows, everything)
    result["rating_only"] = {"intercept": round(a, 4), "slope": round(b, 4)}
    result["rounds"] = len(set(rows.round))
    result["since"] = SINCE
    model.REACH_PATH.write_text(json.dumps(result, indent=1) + "\n", encoding="utf-8")
    print(f"wrote {model.REACH_PATH.name}: {len(result['d']):,} problems, rating only "
          f"{a:+.4f} {b:+.4f} per 100 ({time.time() - started:.0f}s)")


# ------------------------------------------------ does it come true? (ADR 0034)

# The topic model scored in `compare`: the file committed on 2026-09-18, which
# learned from nothing after 2026-09-15 (ADR 0013's second look).
TOPIC_REVISION = "186779b"
NEW_FROM = "2026-09-16"          # rounds neither factor has seen
PEOPLE_FROM = "2026-07-01"       # rounds the unseen people are scored on


def second_factor(data, rows, idx, fitted, cutoff):
    """Today's chance for rows `idx`: the topic model's, for a round entered by
    somebody whose history is known up to the round and whose own numbers were
    fitted at `cutoff`. Fills rows.h for those rows on the way.

    Asked for EVERY problem of the round, sent or not, as the website asks
    before anybody has tried anything."""
    ours = {handle.lower(): u for u, handle in enumerate(data.handles)}
    wanted, history = defaultdict(list), defaultdict(list)
    for i in idx:
        wanted[ours[rows.handles[rows.u[i]]]].append(i)
    for i in range(len(data)):
        if data.u[i] in wanted:
            history[data.u[i]].append(i)
    m = model.fitted_model(fitted, {pid: p for p, pid in enumerate(data.problems)},
                           {name: k for k, name in enumerate(data.tag_names)})
    # The same model with its keys counted the way `rows` counts them.
    on_rows = model.fitted_model(fitted, {pid: p for p, pid in enumerate(rows.problems)},
                                 {name: k for k, name in enumerate(rows.tag_names)})
    rename = {k: data.tag_names.index(name) if name in data.tag_names else None
              for k, name in enumerate(rows.tag_names)}
    rename[model.NO_TAG] = model.NO_TAG
    rows.h = [array("d", bytes(8 * len(rows))) for _ in model.HISTORY_COLUMNS]
    contest_context = model.CONTEXTS.index("CONTESTANT")
    chance, decay = {}, fitted["halflife"] * 86400.0
    for u, mine in wanted.items():
        past = [i for i in history[u] if data.t[i] < cutoff]
        b, s = m.fold_in(data, past, [0.5 ** ((cutoff - data.t[i]) / decay) for i in past])
        s = {k: (s or {}).get(rename[k], 0.0) for k in rename}
        state, done = model.HistoryState(), 0
        for i in sorted(mine, key=lambda i: rows.t[i]):
            while done < len(history[u]) and data.t[history[u][done]] < rows.t[i]:
                j = history[u][done]
                state.add(data.t[j], data.y[j], model._tags(data, data.p[j]))
                done += 1
            tags = tuple(rename[k] for k in model._tags(rows, rows.p[i]))
            for c, value in enumerate(state.features(rows.t[i], tags)):
                rows.h[c][i] = value
            context, rows.c[i] = rows.c[i], contest_context
            chance[i] = on_rows.predict(rows, i, (b, s))
            rows.c[i] = context
    return [chance[i] for i in idx]


def compare(path):
    """ADR 0034's table: of everybody who entered, whose first submission was
    accepted? Asked of rounds neither factor has seen, and of people the first
    factor has not seen, on problems it has.

    Everything is scored as the website serves it: the first factor without
    the person's own term, because the site does not work one out."""
    import evaluate

    started = time.time()
    conn = db.connect(path)
    try:
        data, rows = evaluate.load(conn), entrants(conn)
    finally:
        conn.close()
    fitted = evaluate.committed(TOPIC_REVISION, "topic_model.json")
    day = lambda text: model._stamp(text + "T00:00:00Z")
    unseen = lambda i: rows.u[i] % 5 == 0
    everything = range(len(rows))
    parts = {
        "rounds neither factor has seen": (
            [i for i in everything if rows.t[i] < day(NEW_FROM)],
            [i for i in everything if rows.t[i] >= day(NEW_FROM)], day(NEW_FROM)),
        "people the first factor has not seen, on problems it has": (
            [i for i in everything if rows.t[i] < day(NEW_FROM) and not unseen(i)],
            [i for i in everything if day(PEOPLE_FROM) <= rows.t[i] < day(NEW_FROM) and unseen(i)],
            day(PEOPLE_FROM)),
    }
    for name, (train, test, cutoff) in parts.items():
        m = fit_rows(rows, train)
        a, b = rating_only(rows, train)
        there = [m.predict(rows, i) for i in test]
        personal = [m.predict(rows, i, (m.b.get(rows.u[i], 0.0), None)) for i in test]
        given = second_factor(data, rows, test, fitted, cutoff)
        ys = [rows.first[i] for i in test]
        near = [k for k, i in enumerate(test) if abs(rows.g[i]) <= 4]
        columns = {
            "rating only": [model.sigmoid(a + b * rows.g[i]) for i in test],
            "one factor (before)": given,
            "two factors": [p * q for p, q in zip(there, given)],
            "two factors, own term": [p * q for p, q in zip(personal, given)],
        }
        print(f"\n{name}: {len(test):,} rows ({time.time() - started:.0f}s)")
        print(f"{'':<24}{'all':>8}{'within 400':>12}{'called 40%':>13}")
        for label, ps in columns.items():
            called = [y for p, y in zip(ps, ys) if abs(p - 0.40) <= model.BAND]
            print(f"{label:<24}{evaluate.log_loss(ps, ys):>8.4f}"
                  f"{evaluate.log_loss([ps[k] for k in near], [ys[k] for k in near]):>12.4f}"
                  f"{sum(called) / max(1, len(called)):>12.0%}  of {len(called):,}")
        bands = defaultdict(lambda: [0, 0.0, 0.0, 0])
        for k, i in enumerate(test):
            band = bands[max(-600, min(800, -200 * round(rows.g[i] / 2)))]
            band[0] += 1
            band[1] += given[k]
            band[2] += columns["two factors"][k]
            band[3] += ys[k]
        print(f"{'problem - person':>18}{'rows':>8}{'before':>8}{'now':>6}{'happened':>10}")
        for gap, (n, before, now, happened) in sorted(bands.items()):
            print(f"{gap:>+18}{n:>8,}{before / n:>8.0%}{now / n:>6.0%}{happened / n:>10.0%}")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    parser.add_argument("command", choices=("fit", "compare"))
    parser.add_argument("--db", default="dataset.db")
    args = parser.parse_args()
    sys.exit({"fit": fit, "compare": compare}[args.command](Path(args.db)))
