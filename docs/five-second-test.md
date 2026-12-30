# The five-second test

**Status:** written 2026-11-16, before it is run. The design brief (§5, rule
1) defines the test: a Codeforces user who has never heard of the site looks
at the first screen for five seconds, then says what it does and what they
would do next, and both answers have to be right. This file fixes everything
else -- who is asked, what is said to them, the questions, and what counts as
right -- before anyone is asked. Written down afterwards, the result could
be read as generously as the author liked. That is the same rule as the
forward test in ADR 0013.

## What it checks

| Page | Its one job (brief §3) | Asked |
|---|---|---|
| `/` | A stranger understands what the site does and types their handle | L1, L2 |
| `/results` | Pick one of five problems and go and solve it | R1, R2, T1 |

Two more questions come from things that went wrong in use:

- the author did not recognise "too hard" as the button for "I couldn't
  solve it" (devlog, 2026-10-11) -- T1;
- he looked for a "solved" button and found none, though a solve is read
  from the history (ADR 0026) -- T2.

## Who

- **Two or three Codeforces users who have never seen the site**, rated
  about 1000–1999 if possible: the people it is for.
- Not the author, and not anybody who has seen a prototype or read this
  repository. The friend who compared the live design with an earlier
  prototype in November has seen both, so does not count.
- **At least one on a phone and one on a computer.** About half the
  visitors are expected on a phone.
- Each person once. Someone who has heard the questions is no longer a
  stranger.

## Before

- **Wake the server up.** Open https://nextcf.onrender.com a minute before.
  The free instance goes to sleep, and its first load can take most of a
  minute: the five seconds would be spent on a blank screen. Then reload,
  and leave the landing page at its top.
- Know the person's Codeforces handle, for part B. The site reads only what
  Codeforces shows publicly.
- Have this sheet and something to write with. **Write down what they say,
  in their words**, not what you think they meant.

## What to say first

> I'm going to show you a web page for five seconds, then hide it and ask
> you a couple of questions. There are no wrong answers -- I'm testing the
> page, not you.
>
> 我会给你看一个网页五秒钟，然后挡住，问你几个问题。没有错误答案——测的是网页，不是你。

Say nothing about what the site does. If you can, do not say that you made
it: people are kinder to a friend's work. If they know, note it on the
sheet.

While they answer: do not explain, do not nod at a right answer, do not ask
"do you mean...?". Silence is fine. "Anything else?" is the only prompt.

## Part A -- the landing page, five seconds

Show `/` for five seconds -- count, or use a timer -- then turn the screen
away.

**L1.** "What does this site do?" / 这个网站是做什么的？

- *Right:* it picks Codeforces problems for **them** to solve next. Any
  words will do: recommends, suggests, problems at my level, what to
  practise.
- *Half:* something about Codeforces problems or ratings, but not that it
  picks for them.
- *Wrong:* anything else, or no idea.

**L2.** "What would you do first on it?" / 你在上面第一步会做什么？

- *Right:* type their handle, enter their Codeforces username.
- *Wrong:* anything else.

**L3.** "What do you remember seeing?" / 你记得看到了什么？

- Not scored. Write it down: it says what the first screen spends its five
  seconds on.

## Part B -- using it

Give them the page: "Go ahead and use it." / 你用一下试试。 Nothing more.

Note what they do first, anything they stop at, and roughly how long until
their results appear. Not scored -- unless they cannot reach their results
without help. Then write down where they stopped; that is a finding on its
own.

## Part C -- their results, five seconds

The moment their results page has loaded, take the screen back -- "one more
five seconds" -- show its top for five seconds, then hide it.

**R1.** "What was that page showing you?" / 刚才那个页面在给你看什么？

- *Right:* problems picked for them to try, or to do next.
- *Wrong:* their submission history, a ranking, a list of hard problems,
  no idea.

**R2.** "What did the percentage next to each problem mean?" /
每道题旁边的百分比是什么意思？

- *Right:* the chance that **they** solve it, or get it accepted. "On the
  first try" is better still, but not needed.
- *Wrong:* something about the problem itself: how many people solved it,
  its acceptance rate, its difficulty. This is the misreading that matters
  most. The number is about the person, not the problem.

## Part D -- with the page in front of them

Give the screen back. There is no time limit, but note how long they take.

**T1.** Point at one of the five: "Say you opened this one, tried it, and
couldn't solve it. What would you press?" /
假设你打开了这道题，做了但没做出来，你会按什么？

- *Right:* "too hard", within about five seconds.
- *Wrong:* "skip", nothing, hunting for something else, or longer than
  five seconds.

**T2.** "Now say you did solve it, on Codeforces. Back on this page, what would you do?" /
再假设你在 Codeforces 上做出来了这道题。回到这个页面，你会做什么？

- *Right:* press "Check what I solved"; or nothing, go on to the next one,
  because the page finds out by itself.
- *Wrong:* they look for a "solved" button, press "too easy", "skip" or
  "Swap the five" to say it is done, or have no idea.
- *Reworded 2026-12-29, before any stranger was asked.* It was "How does the
  site find out?", and the author, taking the test, did not understand it: it
  asks how the site works inside, which no visitor has a reason to think
  about. What matters is whether somebody who has solved one knows what to
  do, so it asks that.

## Counting

- **A question passes when every person gets it right.** Half is not right.
- **One miss is enough to act on.** With two or three people, a question
  one of them gets wrong is one a real share of visitors will get wrong.
  Change the page, then ask that question again, of one new person.
- L3 and part B are not scored. They are where the misses are explained.
- **The result goes in the devlog, whatever it is**: each person's answers
  as they said them (initials only), their rating band and device, and what
  was changed because of them. Then the "still owed" line in spec §12 is
  updated.

## Online, without a call -- added 2026-12-06, before it is run

*Settled on 2026-12-28, when the page was built, still before anybody has
taken it: how T1 works, and the two unscored questions. Changed on
2026-12-29, again before anybody had taken it: the second picture is the whole
page, and the answers are kept as they are given.*

The author knows nobody who uses Codeforces in person, so the people come
from posts online -- Reddit, a Codeforces blog, chat groups -- and strangers
online rarely join a video call. So the test is taken alone, on a page that
does the showing and the hiding itself: `static/five/index.html`, served at
https://nextcf.onrender.com/static/five/index.html. What changes from the
sheet above:

- **Who.** At least three Codeforces users, five if they come, and at least
  one on a phone: the page shows a phone-width picture on a phone. It asks
  for a rating band, and answers from somebody with no Codeforces account
  are kept but counted apart. The request to take part says that it is a
  two-minute test of a web page and that it is for people who use
  Codeforces -- never what the site does.
- **The pictures are fixed.** Parts A and C show screenshots rather than
  the live site, so everybody sees the same thing for exactly five seconds,
  timed by the page. Part C's results page is a sample history under the
  placeholder handle "your_handle", not the person's own.
- **Part C's picture is the whole page, and it scrolls.** In person only its
  top is shown. On a computer that holds one problem of the five, so R1 and
  R2 would have tested a part of the page that nobody stops at. Still five
  seconds, and the person is told beforehand that it scrolls. How many of the
  five they had scrolled far enough to see is written down with the answers;
  it is not scored, but a miss from somebody who saw one problem means
  something different from a miss by somebody who saw all five.
- **Part B is dropped.** Nobody watches them use it. Its place is taken by
  the launch numbers: for each link's tag, how many people came and how
  many of them looked a handle up (ADR 0017, amendment of 2026-12-06). At
  the end the page offers the real site under `?from=test`, unscored, so
  those visits can be told apart from everybody else's.
- **T1 is a press.** The page is given back as a picture, from the panel
  with the five downwards, after the question has been read, so the seconds
  counted are not spent reading. The question names the first problem
  instead of pointing at it: "Say you opened the first problem on the list,
  [its name], tried it, and couldn't solve it. What would you press?" /
  假设你打开了列表里的第一道题 [its name]，做了但没做出来，你会按什么？
  The first press on anything that can be pressed is the answer, recorded
  with the seconds it took and any presses on nothing before it. Right is
  still "too hard", within about five seconds.
- **What led to part C is said.** In person they get to their results by
  using the site. Here one sentence stands in for it: they typed their
  handle, pressed the button, and this is the page they got.
- **Two questions more, unscored:** the rating band before the first
  picture, and at the very end whether they had seen the site, or taken the
  test, before. Somebody who had is counted apart.
- **Each answer is kept as it is given** (ADR 0033), so somebody who stops
  half way still says where. `python db.py five` on the server lists them.
  They are marked by the rules above exactly as if they had been written down
  by hand. Somebody who stopped half way counts for the questions they
  answered. At the end the person can also copy their answers; a copy
  carries the same test number as the kept ones, so nobody is counted twice.
- **One week.** Answers are taken for seven days from the first post.
  Whatever has come by then is counted by the rules above, and the devlog
  says how many people it rested on.
- **Until the instance is paid for**, the page itself can take a minute to
  load after a quiet spell, like the rest of the site. The paid instance
  comes first.

The rules for counting do not change: a question passes when every person
gets it right, and one miss is enough to change the page and ask that
question again of somebody new.

## The second round -- added 2026-12-30, before it is run

The first round (devlog, 2026-12-30) failed every question, so both pages
were changed, and the changed pages are put to **new** people: nobody from
the first round, for whom the last question, "have you seen this before", is
the check. It starts after the first round has closed on 2027-01-05, with
pictures of the changed pages. The questions, the five seconds and the
counting stay as they are. One rule has to follow the page:

- **T2** is right also when they press "solved" on the problem's row. The
  button did not exist in the first round.

The first round's shares are what the second is compared with: L1 25%, L2
35%, R1 5%, R2 10%, T1 30%, T2 15%, of 20 people.

## Answer sheet

Mark each scored answer R (right), H (half) or W (wrong), next to their own
words.

| | Person 1 | Person 2 | Person 3 |
|---|---|---|---|
| Initials, rating band | | | |
| Phone or computer | | | |
| Knew who made it? | | | |
| **L1** what it does | | | |
| **L2** first step | | | |
| L3 what they remember | | | |
| B where they stopped, time to results | | | |
| **R1** what the page shows | | | |
| **R2** what the percentage means | | | |
| **T1** couldn't solve it: pressed what, how many seconds | | | |
| **T2** solved it: would do what | | | |
