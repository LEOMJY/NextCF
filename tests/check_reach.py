"""Check the first factor of the chance -- getting as far as submitting
(reach.py, ADR 0034) -- and what the site does with it.

The two that matter most:

  * SOMEBODY WHO SENT NOTHING IS IN THE TABLE. They are the whole reason it
    exists, and they are the easiest thing to lose: any join on submissions
    drops them, with no error and a hopeful number.
  * THE NUMBER SHOWN IS THE PRODUCT, and what it is later checked against is
    not. A first submission can only be compared with the chance given a
    submission; comparing it with the product would call an honest model
    pessimistic for ever.

No network. A small database built here; the dataset tier compares the
committed file with dataset.db.
"""

import json
import os
import shutil
import sqlite3
import sys
import tempfile
from pathlib import Path

SCRATCH = Path(tempfile.mkdtemp(prefix="reach-"))
os.environ["NEXTCF_DB"] = str(SCRATCH / "test.db")
ROOT = Path(__file__).resolve().parents[1]
os.chdir(ROOT)
sys.path.insert(0, str(ROOT))

import db  # noqa: E402
import model  # noqa: E402
import reach  # noqa: E402

passed = failed = 0


def check(label, fn):
    global passed, failed
    try:
        fn()
    except AssertionError as exc:
        print(f"  FAIL  {label}: {exc}")
        failed += 1
    except Exception as exc:
        print(f"  FAIL  {label}: crashed with {type(exc).__name__}: {exc}")
        failed += 1
    else:
        print(f"  ok    {label}")
        passed += 1


# Two rounds, three people. ann entered both; bob both, and sent nothing for
# 200B; cat's first round is 200, so she has no rating going in.
def a_database():
    path = SCRATCH / "rounds.db"
    path.unlink(missing_ok=True)
    db.init_db(path)
    conn = db.connect(path)
    with conn:
        for handle in ("ann", "bob", "cat"):
            conn.execute("INSERT INTO users (handle, cf_rating, first_seen) VALUES (?, 1500, '2019-01-01T00:00:00Z')",
                         (handle,))
        for contest, index, rating, listed in ((100, "A", 800, 1), (200, "A", 900, 1), (200, "B", 1600, 1),
                                               (200, "C", None, 1), (201, "A", 1600, 0)):
            conn.execute("INSERT INTO problems (id, contest_id, problem_index, name, rating, in_problemset) "
                         "VALUES (?, ?, ?, 'x', ?, ?)", (f"{contest}{index}", contest, index, rating, listed))
        conn.execute("INSERT INTO problem_aliases VALUES ('201A', '200B')")
        # Rated before 2020, so shown and computed ratings are the same.
        for handle, contest, old, new, at in (
                ("ann", 100, 1500, 1520, "2019-02-01T12:00:00Z"), ("ann", 200, 1520, 1540, "2019-03-01T12:00:00Z"),
                ("bob", 100, 1500, 1400, "2019-02-01T12:00:00Z"), ("bob", 200, 1400, 1380, "2019-03-01T12:00:00Z"),
                ("cat", 200, 1500, 1510, "2019-03-01T12:00:00Z")):
            conn.execute("INSERT INTO rating_changes VALUES (?, ?, 1, ?, ?, ?)", (handle, contest, old, new, at))
        sent = [("ann", "200A", "OK", "CONTESTANT", "2019-03-01T10:05:00Z"),
                ("ann", "200B", "WRONG_ANSWER", "CONTESTANT", "2019-03-01T10:30:00Z"),
                ("ann", "200B", "OK", "CONTESTANT", "2019-03-01T10:40:00Z"),
                ("bob", "200A", "OK", "CONTESTANT", "2019-03-01T10:09:00Z"),
                # After the round, with the editorial out: not "got there".
                ("bob", "200B", "OK", "PRACTICE", "2019-03-02T10:00:00Z"),
                ("cat", "200A", "OK", "CONTESTANT", "2019-03-01T10:20:00Z")]
        for n, (handle, pid, verdict, kind, at) in enumerate(sent, 1):
            conn.execute("INSERT INTO submissions (id, handle, problem_id, verdict, participant_type, submitted_at) "
                         "VALUES (?, ?, ?, ?, ?, ?)", (n, handle, pid, verdict, kind, at))
    return conn


def table():
    conn = a_database()
    try:
        rows = reach.entrants(conn)
    finally:
        conn.close()
    return rows, {(rows.handles[rows.u[i]], rows.problems[rows.p[i]]): i for i in range(len(rows))}


def somebody_who_sent_nothing_is_in_the_table():
    rows, at = table()
    assert ("bob", "200B") in at, "bob entered the round and has no row for the problem he did not send"
    i = at["bob", "200B"]
    assert (rows.y[i], rows.first[i], rows.solved[i]) == (0, 0, 0), \
        "a problem solved after the round counts as sent during it"


def what_was_sent_is_read_right():
    rows, at = table()
    got = lambda who, pid: (rows.y[at[who, pid]], rows.first[at[who, pid]], rows.solved[at[who, pid]])
    assert got("ann", "200A") == (1, 1, 1), got("ann", "200A")
    assert got("ann", "200B") == (1, 0, 1), "a wrong answer and then an accepted one is not a first try"


def the_rating_is_the_one_going_in():
    rows, at = table()
    assert abs(rows.g[at["ann", "200A"]] - (1520 - 900) / 100) < 1e-9, "the rating after the round was used"


def who_and_what_is_left_out():
    """No rating going in, no row; a problem that cannot be offered, no row."""
    rows, at = table()
    assert not any(who == "cat" for who, _ in at), "a first round has no rating going in"
    assert set(pid for _, pid in at) == {"200A", "200B"}, at


def a_shared_problem_is_one_problem():
    """Contest 201's A is 200's B under another id (ADR 0010)."""
    conn = a_database()
    with conn:
        conn.execute("INSERT INTO rating_changes VALUES ('ann', 201, 1, 1540, 1550, '2019-04-01T12:00:00Z')")
        conn.execute("INSERT INTO submissions (id, handle, problem_id, verdict, participant_type, submitted_at) "
                     "VALUES (90, 'ann', '201A', 'OK', 'CONTESTANT', '2019-04-01T10:00:00Z')")
    rows = reach.entrants(conn)
    conn.close()
    found = [rows.problems[rows.p[i]] for i in range(len(rows)) if rows.round[i] == 201]
    assert found == ["200B"], found


# ------------------------------------------------------------ on the site
FITTED = {"fitted_at": "two", "extras": [], "groups": ["problem"], "lam": {"problem": 3.0, "user": 30.0,
          "tag": 10.0, "user_topic": 30.0}, "gamma": [0.4] * 4, "beta": 0.0, "w": [], "tau": {}, "d": {}}
REACH = dict(FITTED, fitted_at="one", gamma=[-0.2] * 4, beta=0.3)


def the_chance_is_the_two_multiplied():
    conn = a_database()
    pool = conn.execute("SELECT * FROM problems WHERE in_problemset = 1 AND rating IS NOT NULL").fetchall()
    picks = model.topic_recommend(conn, "ann", 1500, pool, 0.4, fitted=FITTED, reach=REACH)
    alone = model.topic_recommend(conn, "ann", 1500, pool, 0.4, fitted=FITTED)
    conn.close()
    assert picks, "nothing was picked"
    for pick in picks:
        there = model.sigmoid(-0.2 + 0.3 * (1500 - pick["rating"]) / 100)
        given = model.sigmoid(0.4)
        assert abs(pick["probability"] - there * given) < 1e-9, pick
        assert abs(pick["if_sent"] - given) < 1e-9, pick
    assert all(p["if_sent"] is None and abs(p["probability"] - model.sigmoid(0.4)) < 1e-9 for p in alone), \
        "one factor alone is not said to be one factor"


def a_harder_problem_loses_more():
    """The point of the whole thing, on the committed files: against the
    second factor alone, a problem far above somebody falls by more than one
    below them."""
    fitted = model.current_reach_model()
    scorer = model.PracticeScorer(fitted, [("easy", 1200, "B", ()), ("level", 1500, "C", ()), ("hard", 2100, "E", ())])
    there = scorer.scores(1500, 5.0, 0.0, 0.0, {})
    assert there["easy"] > 0.85 > there["level"] > there["hard"], there
    assert there["hard"] < 0.25, f"600 points above, and {there['hard']:.0%} get as far as submitting"


def the_curve_is_for_the_number_shown():
    """The drawn field's curve, and the one yardstick it must not replace."""
    curve, baseline = model.site_curve(), model.current_baseline()
    assert curve["slope"] > 2 * baseline["slope"], "the site's curve is still the one out of those who submitted"
    level = model.baseline_probability(1500, 1500, curve)
    assert 0.3 < level < 0.5, level


def what_happened_is_checked_against_the_second_factor():
    path = SCRATCH / "report.db"
    path.unlink(missing_ok=True)
    db.init_db(path)
    conn = db.connect(path)
    with conn:
        conn.execute("INSERT INTO users (handle, first_seen) VALUES ('ann', '2026-01-01T00:00:00Z')")
        conn.execute("INSERT INTO problems (id, contest_id, problem_index, name) VALUES ('1A', 1, 'A', 'x')")
    db.record_recommendations(conn, "ann", [{"id": "1A", "probability": 0.41, "if_sent": 0.72}],
                              0.4, "topic", "m", True)
    with conn:
        conn.execute("INSERT INTO submissions (id, handle, problem_id, verdict, submitted_at) "
                     "VALUES (1, 'ann', '1A', 'OK', '2099-01-01T00:00:00Z')")
    row = conn.execute("SELECT probability, if_sent FROM recommendations").fetchone()
    report = db.recommendation_calibration(conn)
    conn.close()
    assert tuple(row) == (0.41, 0.72), tuple(row)
    assert [(n, round(said, 2)) for _, n, said, _ in report["bins"]] == [(1, 0.72)], report


def an_old_database_moves_once():
    """What the deploy does to a database from before: targets somebody moved
    keep their distance from the default, untouched ones stay untouched, a
    running plan ends -- and none of it happens a second time."""
    path = SCRATCH / "old.db"
    path.unlink(missing_ok=True)
    db.init_db(path)
    conn = sqlite3.connect(path)
    conn.executescript("""
        ALTER TABLE plan_problems DROP COLUMN if_sent;
        ALTER TABLE recommendations DROP COLUMN if_sent;
        INSERT INTO users (handle, first_seen, target_prob, target_chosen_at) VALUES
            ('moved', 'x', 0.525, 'x'), ('hard', 'x', 0.30, 'x'), ('never', 'x', 0.70, NULL);
        INSERT INTO topic_targets VALUES ('moved', 'dp', 0.475, 'x', 0.025, 'harder');
        INSERT INTO plans (handle, started_at, target, source, rating) VALUES ('moved', 'x', 0.5, 'topic', 1500);
    """)
    conn.commit()
    conn.close()
    for _ in range(2):
        db.init_db(path)
        conn = db.connect(path)
        targets = {r[0]: r[1] for r in conn.execute("SELECT handle, target_prob FROM users")}
        topic = conn.execute("SELECT target_prob, step, direction FROM topic_targets").fetchone()
        plan = conn.execute("SELECT state, ended_at FROM plans").fetchone()
        conn.close()
        assert targets == {"moved": 0.425, "hard": 0.20, "never": 0.70}, targets
        assert tuple(topic) == (0.375, 0.025, "harder"), tuple(topic)
        assert plan[0] == "swapped" and plan[1], tuple(plan)


# --------------------------------------------------------- the committed file
def the_file_fits_the_problems():
    fitted, topic = model.current_reach_model(), model.current_topic_model()
    assert fitted is not None, "reach_model.json is missing: run reach.py fit"
    assert set(fitted["rating_only"]) == {"intercept", "slope"}, fitted["rating_only"]
    assert model.model_version() == f"{topic['fitted_at']} x {fitted['fitted_at']}", model.model_version()
    assert len(fitted["d"]) > 5000, "hardly any problem has a term of its own"


def the_file_is_what_the_data_says():
    """Refitted data with an old file is the failure this catches, as for
    baseline.json: the monthly refresh has one more step now."""
    if not os.environ.get("NEXTCF_TESTS_DATASET") or not Path("dataset.db").exists():
        print("        (dataset tier not asked for, or no dataset.db -- skipped)")
        return
    conn = db.connect(Path("dataset.db"))
    try:
        rows = reach.entrants(conn)
    finally:
        conn.close()
    fitted = model.current_reach_model()
    a, b = reach.rating_only(rows, range(len(rows)))
    assert len(rows) == fitted["attempts"], f"{len(rows):,} rows in the data, {fitted['attempts']:,} in the file -- refit"
    assert {"intercept": round(a, 4), "slope": round(b, 4)} == fitted["rating_only"], (a, b, fitted["rating_only"])


print("\nwho is in the table")
check("somebody who sent nothing is in the table", somebody_who_sent_nothing_is_in_the_table)
check("what was sent is read right", what_was_sent_is_read_right)
check("the rating is the one going in", the_rating_is_the_one_going_in)
check("who and what is left out", who_and_what_is_left_out)
check("a shared problem is one problem", a_shared_problem_is_one_problem)
print("\nwhat the site does with it")
check("the chance is the two multiplied", the_chance_is_the_two_multiplied)
check("a harder problem loses more", a_harder_problem_loses_more)
check("the curve is for the number shown", the_curve_is_for_the_number_shown)
check("what happened is checked against the second factor", what_happened_is_checked_against_the_second_factor)
check("an old database moves once", an_old_database_moves_once)
print("\nthe committed file")
check("reach_model.json fits the problems", the_file_fits_the_problems)
check("reach_model.json is what dataset.db says today", the_file_is_what_the_data_says)

shutil.rmtree(SCRATCH, ignore_errors=True)
print(f"\n{passed} passed, {failed} failed")
sys.exit(1 if failed else 0)
