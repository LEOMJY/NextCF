// The recommendations section: the five, and every sentence around them.
//
// The same section templates/results.html draws, in the same words and with
// the same classes, from the same data (web.recommendation_view). ADR 0025
// accepts that there are two renderings -- the template's, which every
// visitor gets first, and this one, after a topic is chosen -- so this file
// follows the template branch for branch, and the tests check the sentences
// that carry meaning. When one changes, the other has to.
//
// The order since the review of 2026-09-28, as in the template: one status
// line, the table, "Check what I solved" (since 2026-10-14), then everything
// that explains the numbers in one group under it, then the plan's button.

const nbsp = ' '

// How a pressed row says what was pressed -- the template's words.
const MARKED = { too_hard: 'marked too hard', too_easy: 'marked too easy', skip: 'skipped' }

// What came of pressing "solved" on a row, as the row says it: 'checking' while
// Codeforces is asked, 'none' when it has no accepted submission, 'failed'
// when it could not be asked, null otherwise. A solve that is found needs no
// words: the row is ticked.
const ASKED = {
  checking: 'checking Codeforces…',
  none: 'no accepted submission on Codeforces yet',
  failed: 'could not check Codeforces just now; try again',
}

// One problem's row: the link, the "less evidence" note on a filled row,
// then either how it was settled in the plan (ADR 0026) or the verdict
// buttons as a real form, the rating and the chance.
function ProblemRow({ problem, topic, urls, onPress, asked }) {
  const settled = problem.solved || problem.outcome
  return (
    // The id is where a press on this row comes back to (web.row_anchor),
    // the same as the template's.
    <tr id={`p-${problem.id}`} className={settled ? 'settled' : undefined}>
      <td><div className="prob">
        {/* The rank as a square and the id, as in the template and on the
            problem's flag in the field under the five. */}
        <span className={problem.rank ? `sw rank-${problem.rank}` : 'sw'} aria-hidden="true" />
        <span className="pid">{problem.id}</span>
        {/* In a tab of its own, as in the template: the list has to still be
            there when the problem is done. Said aloud, because a screen
            reader's user cannot see that a tab opened. */}
        <a href={problem.url} target="_blank" rel="noopener">
          {problem.name}<span className="sr-only"> (opens in a new tab)</span>
        </a>
        {problem.thin && (
          <span className="thin-note">
            few people near your rating have tried this one, so its chance rests on less evidence
          </span>
        )}
        {/* Solved wins over a press, as in the template; a pressed row keeps
            one button, "undo", for that answer alone (ADR 0028). Every button
            names its problem to a screen reader, words shown first, as the
            template's do. */}
        {problem.solved ? (
          <span className="plan-mark solved">✓ solved</span>
        ) : problem.outcome ? (
          <form className="plan-mark" method="post" action={urls.undo} onSubmit={onPress}>
            {MARKED[problem.outcome]}{' '}
            <input type="hidden" name="problem" value={problem.id} />
            {topic && <input type="hidden" name="topic" value={topic} />}
            <button type="submit" aria-label={`undo: ${problem.name}`}>undo</button>
          </form>
        ) : (
          // A form and a POST, exactly as the template's. With the island
          // running, onPress sends it without a reload and draws the answer
          // (ADR 0030); without, pressing reloads the page on the same list.
          <form className="verdict-form" method="post" action={urls.feedback} onSubmit={onPress}>
            <input type="hidden" name="problem" value={problem.id} />
            {topic && <input type="hidden" name="topic" value={topic} />}
            {/* Not a verdict: it asks Codeforces, as "Check what I solved"
                does (the template's note). */}
            <button type="submit" name="asked" value="solved" formAction={urls.resync} aria-label={`solved: ${problem.name}`}>solved</button>
            <button type="submit" name="verdict" value="too_hard" aria-label={`too hard: ${problem.name}`}>too hard</button>
            <button type="submit" name="verdict" value="too_easy" aria-label={`too easy: ${problem.name}`}>too easy</button>
            <button type="submit" name="verdict" value="skip" aria-label={`skip: ${problem.name}`}>skip</button>
          </form>
        )}
        {!settled && asked && <span className="thin-note">{ASKED[asked]}</span>}
      </div></td>
      <td className="num rating">{problem.rating}</td>
      <td className="num chance"><span>{problem.percent}%</span></td>
    </tr>
  )
}

// "Check what I solved" (ADR 0031): asks Codeforces again, so a problem just
// solved is ticked. The template's form, in the template's two places --
// under the table, or under the sentence that says why there is none -- and
// not drawn while a sync is running, when the line at the top of the page
// says so already. A plain form: the browser sends it and follows the
// redirect, exactly as without this component.
//
// While the page is checking by itself (TopicIsland, "THE PAGE'S OWN
// CHECK"), the note beside the button says so, so a tick that appears a few
// seconds after coming back has a visible reason.
function Resync({ topic, urls, syncing, checking }) {
  if (syncing) return null
  return (
    <form className="resync" method="post" action={urls.resync}>
      {topic && <input type="hidden" name="topic" value={topic} />}
      <button type="submit">Check what I solved</button>
      <span className="meta">
        {checking ? 'checking Codeforces for what you have solved…' : 'ticks off what you have solved since; takes a few seconds'}
      </span>
    </form>
  )
}

// Under the table: what the numbers are, then whatever bends them, then
// where the next five will aim -- one group, as in the template's div.notes.
function Notes({ recs, urls }) {
  const where = recs.topic ? `in ${recs.topic}` : 'on Codeforces'
  return (
    <div className="notes">
      {recs.source === 'topic' ? (
        <>
          <p className="meta">
            Rating is Codeforces’ own, the same for everybody. Chance is yours: how likely you
            are to work it out and have your first submission accepted. It comes from your own
            history, how 4,000 other users did on each problem, and how many people near your
            rating got as far as submitting in a contest.{' '}
            <a href={urls.how}>How this works</a>
          </p>
          {recs.topic && (
            <p className="footnote">
              {recs.own_target
                ? <>This is {recs.topic}’s own target: “too hard” and “too easy” here move it, and nothing else.</>
                : <>{recs.topic} follows your overall target until a plan here ends with “too hard” or “too easy” pressed; then it keeps a target of its own.</>}
            </p>
          )}
          {recs.extrapolated && !recs.looked_up_at && (
            <p className="footnote">
              Your rating is outside the range the model learned from, so these
              chances are an extrapolation and less reliable than they look.
            </p>
          )}
          {recs.unrated && (
            <p className="footnote">
              You have no rating yet, so these chances start from {recs.computed}{nbsp}— the
              starting point that predicted best for people who had not yet entered a rated
              contest{nbsp}— and move with how your own practice has gone. They are less
              certain than a rated account’s.
            </p>
          )}
          {recs.hidden && (
            <p className="footnote">
              Codeforces shows you {recs.shown} but computes with {recs.computed}: for a new
              account’s first six rated contests it holds part of the rating back and returns
              it contest by contest. These chances use {recs.computed}.
            </p>
          )}
        </>
      ) : (
        <p className="meta">
          Problems rated around {recs.centre}, where{' '}
          {recs.event === 'first_try'
            ? <>somebody at your rating solves them on the first try about {recs.target}% of the time.</>
            : <>somebody at your rating solves them in the end about {recs.target}% of the time.</>}{' '}
          Rating only, so everybody at your rating is shown these five.
        </p>
      )}

      {recs.looked_up_at && (
        <p className="footnote">
          Your rating is outside what the 4,000 users behind these numbers were rated, so
          problems are chosen from ones people rated around {recs.looked_up_at} have actually
          tried{recs.extrapolated ? ', and the chances are an extrapolation, less reliable than they look' : ''}.
        </p>
      )}
      {recs.unguarded && (
        <p className="footnote">
          You have solved most of what people near your rating have tried, so these include
          problems few of them attempted. The chances on those rest on less evidence.
        </p>
      )}

      {recs.reach === 'easiest' ? (
        <p className="footnote">
          Nothing left {where} is as easy as {recs.target}% for you: these are the easiest
          problems there are, so “too hard” can hide one but cannot find anything easier.
        </p>
      ) : recs.reach === 'hardest' ? (
        <p className="footnote">
          Nothing left {where} is as hard as {recs.target}% for you: these are the hardest
          problems there are, so “too easy” can hide one but cannot find anything harder.
        </p>
      ) : recs.at_end === 'easiest' ? (
        <p className="footnote">
          {recs.target}% is as easy as the target goes. “Too hard” still hides a problem, and
          no longer moves the target.
        </p>
      ) : recs.at_end === 'hardest' ? (
        <p className="footnote">
          {recs.target}% is as hard as the target goes. “Too easy” still hides a problem, and
          no longer moves the target.
        </p>
      ) : null}
      {recs.scattered && (
        <p className="footnote">
          Few problems {recs.topic ? `in ${recs.topic}` : 'left'} come near {recs.target}% for
          you, so some of these are well off it: the chance on each says how far.
        </p>
      )}

      {recs.next_target !== recs.target && (
        <p className="footnote">
          Your next five will aim at {recs.next_target}%. The buttons move where the next
          five aim, not the chances: those come from your own history, and change as your
          solves arrive.
        </p>
      )}
    </div>
  )
}

// Why there is no list, in the state's own words.
function Empty({ recs, dismissed, urls, onChoose, handle }) {
  if (recs.state === 'unrated') {
    return (
      <p className="meta">
        Codeforces has no rating for {handle} yet, and the rating-only recommender in use right
        now needs one, so there is nothing to base a recommendation on until one exists.
      </p>
    )
  }
  if (recs.state === 'not_ready') {
    return <p className="meta">The problem list is still loading. Reload in a few seconds.</p>
  }
  if (recs.topic) {
    return (
      <p className="meta">
        Nothing left to recommend in {recs.topic}: every rated problem tagged it is one you have
        solved{dismissed ? ' or hidden' : ''}.{' '}
        <a href={urls.results} onClick={(event) => onChoose(event, null)}>All topics</a>
      </p>
    )
  }
  if (dismissed) {
    return (
      <p className="meta">
        Every rated problem left for you is one you have hidden. Put some back to see
        recommendations again.
      </p>
    )
  }
  return (
    <p className="meta">
      You have solved every rated problem on Codeforces. There is nothing left to recommend.
    </p>
  )
}

export default function Recommendations({ handle, recs, dismissed, dismissalsKept, urls, busy, heading, onChoose, onPress, said = '', syncing = false, checking = false, asking = null }) {
  // The rows pressed in this list. "Put back" is offered only for hidden
  // problems beyond these, as in the template -- one skip used to offer
  // both it and the row's own undo. A pressed row since solved counts too:
  // a solved problem is never offered again, hidden or not.
  const answered = recs.state === 'ok'
    ? recs.problems.filter((problem) => problem.outcome).length
    : 0
  return (
    // aria-busy tells assistive technology the section is being replaced, so
    // it waits for the new list rather than reading a half-changed one; the
    // stylesheet dims it meanwhile. id="next" is where "put back" and "swap
    // the five" come back to (web.LIST_ANCHOR), as in the template.
    <section className="recs" id="next" aria-busy={busy}>
      {/* The same words as the template's: "five" only over five. */}
      <h2 ref={heading} tabIndex={-1}>{recs.state === 'ok' && recs.problems.length === 5 ? 'Five problems' : 'Problems'} to solve next{recs.topic ? ` in ${recs.topic}` : ''}</h2>
      {/* What the last press did, read out by a screen reader (ADR 0030).
          The template draws it empty. */}
      <p className="sr-only" role="status">{said}</p>

      {recs.topic && (
        <p className="meta topic-scope">
          Only problems tagged <strong>{recs.topic}</strong>.{' '}
          <a href={urls.results} onClick={(event) => onChoose(event, null)}>All topics</a>
        </p>
      )}

      {recs.state === 'ok' ? (
        <>
          {/* What the big number is, before the numbers, as in the template. */}
          {recs.source === 'topic' && (
            <p className="meta recs-means">The % is your chance of solving it on the first try.</p>
          )}
          <p className="meta recs-status">
            Aiming at {recs.target}% · {recs.plan.settled} of {recs.plan.size} done,{' '}
            {recs.plan.solved} solved · plan started{' '}
            <time dateTime={recs.plan.started_at} title={recs.plan.started_at}>{recs.plan.started_ago}</time>
          </p>
          <table className="rec-table">
            <thead>
              <tr>
                <th>Problem</th>
                <th className="num">Rating</th>
                <th className="num">{recs.source === 'topic' ? 'Your chance' : 'Chance'}</th>
              </tr>
            </thead>
            <tbody>
              {recs.problems.map((problem) => (
                <ProblemRow key={problem.id} problem={problem} topic={recs.topic} urls={urls} onPress={onPress}
                            asked={asking && asking.id === problem.id ? asking.state : null} />
              ))}
            </tbody>
          </table>
          <Resync topic={recs.topic} urls={urls} syncing={syncing} checking={checking} />
          <Notes recs={recs} urls={urls} />
          {/* The end of a plan, by asking only (ADR 0026) -- the template's
              form, naming the plan it ends. */}
          <form className="plan-next" method="post" action={urls.plan}>
            <input type="hidden" name="plan" value={recs.plan.id} />
            {recs.topic && <input type="hidden" name="topic" value={recs.topic} />}
            {recs.plan.complete ? (
              <>
                <button type="submit" className="primary">Next five</button>
                <span className="meta">All five done.</span>
              </>
            ) : (
              <>
                <button type="submit">Swap the five</button>
                <span className="meta">ends this plan unfinished; it stays in your history</span>
              </>
            )}
          </form>
        </>
      ) : (
        <>
          <Empty recs={recs} dismissed={dismissed} urls={urls} onChoose={onChoose} handle={handle} />
          <Resync topic={recs.topic} urls={urls} syncing={syncing} checking={checking} />
        </>
      )}

      {dismissed > answered && (
        <>
          <form className="restore" method="post" action={urls.restore} onSubmit={onPress}>
            {recs.topic && <input type="hidden" name="topic" value={recs.topic} />}
            <button type="submit">
              {dismissed === 1 ? 'Put back the problem you hid' : `Put back all ${dismissed} problems you hid`}
            </button>
          </form>
          {dismissed >= dismissalsKept && (
            <p className="footnote">
              Only the latest {dismissalsKept} stay hidden: hiding another brings back the one
              you hid longest ago.
            </p>
          )}
        </>
      )}
    </section>
  )
}
