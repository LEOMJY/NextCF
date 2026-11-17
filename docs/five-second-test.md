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

**T2.** "Now say you solved one. How does the site find out?" /
如果你做出来了一道，网站怎么知道？

- *Right:* it checks Codeforces by itself, or they point at "Check what I
  solved".
- *Wrong:* they look for a "solved" button, or have no idea.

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
| **T2** how a solve is found | | | |
