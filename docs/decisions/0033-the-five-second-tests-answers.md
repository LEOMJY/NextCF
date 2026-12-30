# 0033 — The five-second test keeps its answers

**Date:** 2026-12-29
**Status:** accepted

## Context

The five-second test is taken alone, on a page of its own (`static/five/`,
`docs/five-second-test.md`). As built on 2026-12-28 it stored nothing: at the
end the person copied their answers and sent them back in a comment or a
message. The author took one look at that from the tester's side and did not
want it. It asks a stranger for one more step after they are finished, and
somebody who stops half way leaves no trace, though where people stop is a
result too.

The reason for storing nothing was the free server, which emptied its
database every time it slept. Since the paid disk (ADR 0017) that is gone.

## Options

1. **Copy and send back.** Nothing to build or to protect. Loses everybody
   who does not bother.
2. **A form service** (Google Forms and the like). Nothing to build, but it
   cannot show a picture for five seconds, and it would hand the answers to
   another company on a site whose privacy page says it never does that.
3. **This site's own database, sent at the end.** One request. Loses
   everybody who stops half way.
4. **This site's own database, sent after each question.**

## Decision

Option 4, and the copy button stays.

- **One table, `test_answers`**: a test number, the question's name, the
  answer, the time. One row per question.
- **The test number is made up by the page** each time it is opened. It is
  not the visitor cookie, which is neither read nor sent: the cookie leads
  to the handles somebody looked up, and the page promises no name. The
  number is on the last screen, so that a person can ask for their answers to
  be deleted.
- **An answer that does not arrive is kept by the page and sent again** with
  the next one. The first answer to a question stays, so a repeat changes
  nothing. The last screen says whether everything arrived.
- **`POST /five/answers` takes only answers.** Anybody on the internet can
  call it, so: JSON only, 64 KB at most, only the thirteen known names, 1,000
  characters each, control characters removed, and no more once the table
  holds 5,000 rows. There is no page that shows the answers; they are read on
  the server with `python db.py five`.
- **`/privacy` lists what is kept.** The window's size and phone-or-computer
  are details about a device, which the site otherwise never keeps, so the
  page's bold promise now says "outside that test".

## Consequences

- A person who sends false answers cannot be told from a real one, as with
  any open form. With three to five people expected, they are read one by one.
- Somebody could fill the table on purpose, and real answers would then be
  refused. The page would tell those people to send a copy instead, and the
  log says that it happened.
- **Temporary.** When the test is over and its result is in the devlog, the
  table, the route, the section of `/privacy` and `static/five/` are removed.
