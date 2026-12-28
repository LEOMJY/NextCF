"""Check the five-second test's own page: static/five/, and the sheet it follows.

No network. The page is taken alone by strangers, so nobody is there to notice
if it is wrong. What these hold it to:

  * IT ASKS WHAT THE SHEET FIXED. Every question in docs/five-second-test.md is
    on the page in both languages, in the sheet's order: the wording was
    written down before the test so it cannot drift towards a kinder answer.
  * IT GIVES NOTHING AWAY. Before the first picture the page neither names the
    site nor says what it does.
  * ITS PICTURES ARE THE SITE'S. The sizes are the ones spots.json was measured
    on, every spot is inside its picture, and every button in the pictures
    still has that name on the results page. Renaming a button fails here,
    and the answer is to take the pictures again.
  * IT KEEPS ITS PROMISE. "Nothing you type is sent or saved": no storage, no
    cookie, no visit recorded, nothing asked of another server.
"""

import json
import os
import re
import shutil
import sys
import tempfile
from pathlib import Path

SCRATCH = Path(tempfile.mkdtemp(prefix="five-"))

# Must be set before db is imported: db.py reads it at import time.
os.environ["NEXTCF_DB"] = str(SCRATCH / "test.db")
ROOT = Path(__file__).resolve().parents[1]
os.chdir(ROOT)
sys.path.insert(0, str(ROOT))

import db  # noqa: E402
import web  # noqa: E402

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


db.init_db()
client = web.app.test_client()
FIVE = Path("static/five")
PAGE = re.sub(r"<!--.*?-->", "", (FIVE / "index.html").read_text(encoding="utf-8"), flags=re.S)
CSS = re.sub(r"/\*.*?\*/", "", (FIVE / "five.css").read_text(encoding="utf-8"), flags=re.S)
SCRIPT = re.sub(r"/\*.*?\*/|(?<!:)//[^\n]*", "", (FIVE / "five.js").read_text(encoding="utf-8"), flags=re.S)
SPOTS = json.loads((FIVE / "spots.json").read_text(encoding="utf-8"))
SHEET = Path("docs/five-second-test.md").read_text(encoding="utf-8")


def words(text):
    """Text with its line breaks and indentation folded to single spaces."""
    return " ".join(text.split())


def step(key):
    """One question's part of the page."""
    return re.search(rf'<form [^>]*data-key="{key}".*?</form>', PAGE, re.S).group(0)


def webp_size(path):
    """A lossy WebP's width and height, from its header: a "VP8 " chunk holds
    each as 14 bits after a three-byte start code, a "VP8X" one as 24 bits,
    less one."""
    data = path.read_bytes()
    assert data[:4] == b"RIFF" and data[8:12] == b"WEBP", f"{path.name} is not a WebP"
    if data[12:16] == b"VP8X":
        return int.from_bytes(data[24:27], "little") + 1, int.from_bytes(data[27:30], "little") + 1
    assert data[12:16] == b"VP8 " and data[23:26] == b"\x9d\x01\x2a", f"{path.name}: an unexpected kind of WebP"
    return int.from_bytes(data[26:28], "little") & 0x3FFF, int.from_bytes(data[28:30], "little") & 0x3FFF


def the_questions_are_the_sheets():
    asked = re.findall(r'data-key="(\w+)"', PAGE)
    assert asked == ["L1", "L2", "L3", "R1", "R2", "T1", "T2"], asked
    sheet = words(SHEET)
    for key in asked:
        # The sheet's line: **L1.** "What does this site do?" / 这个网站是做什么的？
        # T1's in-person words point at a row; the online section has its own.
        if key == "T1":
            line = re.search(r'\*\*T1 is a press\.\*\*.*?"(.+?)" / (.+?？)', sheet)
        else:
            line = re.search(rf'\*\*{key}\.\*\* "(.+?)" / (.+?？)', sheet)
        assert line, f"no {key} in the sheet"
        here = words(re.sub(r'<q class="first-problem"></q>', "[its name]", step(key)))
        for wording in line.groups():
            assert wording in here, f"{key}: the page does not ask {wording!r}"


def nothing_is_given_away_before_the_first_picture():
    before = PAGE.split('data-key="L1"', 1)[0]
    text = re.sub(r"<[^>]+>", " ", before).lower()
    for word in ("nextcf", "problem", "recommend", "suggest", "practi", "题", "推荐", "练习"):
        # "seven short questions" is 七个小问题, which is not a 题 to solve.
        assert word not in text.replace("问题", ""), f"{word!r} is on the page before the first picture"


def every_sentence_is_in_both_languages():
    english, chinese = PAGE.count('<span lang="en">'), PAGE.count('<span lang="zh">')
    assert english == chinese > 20, f"{english} in English, {chinese} in Chinese"


def there_is_no_yellow_but_the_pictures():
    assert "--accent" not in CSS.replace("accent-color", "") and "--brand" not in CSS, "the site's yellow is in five.css"


def no_class_is_shared_with_the_site():
    """Found by looking, 2026-12-28: the page's .five and .stage were also the
    landing page's, whose rules pushed the five-second picture off centre."""
    site = re.sub(r"/\*.*?\*/", "", Path("static/style.css").read_text(encoding="utf-8"), flags=re.S)
    selector = r"\.([a-zA-Z][\w-]*)(?=[^{}]*\{)"
    shared = set(re.findall(selector, CSS)) & set(re.findall(selector, site))
    assert not shared, f"in both five.css and style.css: {sorted(shared)}"


def the_pictures_are_the_ones_measured():
    for device, scale in (("desktop", 2), ("phone", 3)):
        size = SPOTS[device]
        for name, height in (("landing", size["screen"]), ("results", size["height"])):
            actual = webp_size(FIVE / f"{name}-{device}.webp")
            assert actual == (size["width"] * scale, height * scale), f"{name}-{device}: {actual}"


def every_spot_is_inside_its_picture():
    for device in ("desktop", "phone"):
        size = SPOTS[device]
        for spot in size["spots"]:
            assert 0 <= spot["x"] and spot["x"] + spot["w"] <= size["width"], (device, spot)
            assert size["panelTop"] <= spot["y"] and spot["y"] + spot["h"] <= size["height"], (device, spot)
        rows = [s["row"] for s in size["spots"] if s["what"] == "too hard"]
        assert rows == [1, 2, 3, 4, 5], f"{device}: 'too hard' on rows {rows}"


def every_button_still_has_its_name():
    results = Path("templates/results.html").read_text(encoding="utf-8")
    for device in ("desktop", "phone"):
        for what in {s["what"] for s in SPOTS[device]["spots"]} - {"problem name"}:
            assert f">{what}</button>" in results, f"no button is called {what!r} now: take the pictures again"


def nothing_is_sent_or_saved():
    for word in ("localStorage", "sessionStorage", "indexedDB", "cookie", "sendBeacon", "XMLHttpRequest", "WebSocket"):
        assert word not in SCRIPT, f"five.js uses {word}"
    assert re.findall(r"fetch\(([^)]*)\)", SCRIPT) == ['"spots.json"'], "five.js fetches something else"
    assert not re.search(r"<form[^>]*\b(action|method)=", PAGE), "a form is sent somewhere"
    for text in (PAGE, CSS, SCRIPT):
        assert not re.search(r"https?://|[\"'(]//", text), "something is asked of another server"


def taking_the_test_is_not_a_visit():
    response = client.get("/static/five/index.html")
    assert response.status_code == 200, response.status_code
    assert "Set-Cookie" not in response.headers, "the page sets a cookie"
    for name in ("five.js", "five.css", "spots.json", "landing-phone.webp", "results-desktop.webp"):
        assert client.get(f"/static/five/{name}").status_code == 200, name
    conn = db.connect()
    try:
        assert conn.execute("SELECT count(*) FROM visits").fetchone()[0] == 0, "a visit was recorded"
    finally:
        conn.close()


def the_way_out_is_tagged():
    links = re.findall(r'<a href="([^"]+)"', PAGE)
    assert links and set(links) == {"/?from=test"}, links
    assert PAGE.index(links[0]) > PAGE.index('data-step="done"'), "the site is linked before the end"


print("what it asks")
check("the seven questions, in the sheet's words and order", the_questions_are_the_sheets)
check("nothing given away before the first picture", nothing_is_given_away_before_the_first_picture)
check("every sentence in both languages", every_sentence_is_in_both_languages)
check("the page itself has none of the site's yellow", there_is_no_yellow_but_the_pictures)
check("no class is shared with the site's stylesheet", no_class_is_shared_with_the_site)

print("\nits pictures")
check("the pictures are the ones measured", the_pictures_are_the_ones_measured)
check("every spot is inside its picture, 'too hard' on all five", every_spot_is_inside_its_picture)
check("every button in them still has its name on the site", every_button_still_has_its_name)

print("\nwhat it promises")
check("nothing is sent or saved", nothing_is_sent_or_saved)
check("taking the test is not a visit, and sets no cookie", taking_the_test_is_not_a_visit)
check("the real site is linked only at the end, tagged", the_way_out_is_tagged)

print(f"\n{passed} passed, {failed} failed")
shutil.rmtree(SCRATCH, ignore_errors=True)
sys.exit(1 if failed else 0)
