import type { ScreenProps } from '../App'
import { TOPIC_BY_ID } from '../data/curriculum'
import { recommendationsFor, topicAccuracy, vitals } from '../lib/session'
import { isoDate } from '../lib/srs'
import { Annotation, Gauge, Region, Vital } from '../components/ui'

const GLYPH: Record<string, string> = {
  revision: '↻', concept: '§', practice: '?', mains: '¶', mock: '⏱',
}

export function Dashboard({ state, dispatch, nav }: ScreenProps) {
  const today = isoDate()
  const plan = state.plans[today]
  const v = vitals(state)
  const acc = topicAccuracy(state.attempts)
  const name = state.profile?.name.split(' ')[0] ?? 'there'
  const hour = new Date().getHours()
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening'

  const done = plan ? plan.tasks.filter((t) => t.done).length : 0
  const total = plan ? plan.tasks.length : 0
  const minutesLeft = plan ? plan.tasks.filter((t) => !t.done).reduce((a, t) => a + t.estMinutes, 0) : 0

  // The recommendation must come from the record or say it is a starting
  // assumption. Spec §5: never display invented personal performance data.
  const ranked = Object.entries(acc).filter(([, a]) => a.n >= 2).sort((a, b) => a[1].acc - b[1].acc)
  const weakest = ranked[0]
  const seeded = recommendationsFor(state).filter((r) => r.priority === 'High')

  return (
    <>
      <div className="page-head">
        <h1>{greeting}, {name}.</h1>
        <p>
          {total === 0
            ? 'Nothing scheduled yet.'
            : done === total
              ? `Today's sheet is clear. That is ${state.streak.current} day${state.streak.current === 1 ? '' : 's'} running.`
              : `${total - done} of ${total} left, about ${minutesLeft} minutes.`}
        </p>
      </div>

      <section className="region">
        <div className="vitals">
          <Vital n={state.streak.current} label="Day streak" note={state.streak.longest > state.streak.current ? `best ${state.streak.longest}` : undefined} />
          <Vital n={v.attempted === 0 ? '—' : `${Math.round(v.accuracy * 100)}%`} label="Accuracy" note={`${v.attempted} attempted`} />
          <Vital n={v.topicsTouched} label="Topics touched" note={`of 20`} />
          <Vital n={v.revisionDue} label="Revision due" note={v.revisionDue > 0 ? 'waiting' : 'nothing today'} />
        </div>
      </section>

      <Region
        title="Today"
        note="Revision debt first, then your weakest measured topic, then syllabus yield."
        aside={<span className="num faint" style={{ fontSize: 13 }}>{done}/{total}</span>}
      >
        {plan && plan.tasks.length > 0 ? (
          <div className="row-list">
            {plan.tasks.map((t) => (
              <button
                key={t.id} className="entry" data-done={t.done} disabled={t.done}
                onClick={() => {
                  if (t.kind === 'revision') nav.go('revision')
                  else if (t.kind === 'practice') nav.go('practice', t.topicId)
                  else if (t.kind === 'mains') nav.go('practice', `mains:${t.topicId}`)
                  else if (t.kind === 'mock') nav.go('mock')
                  else nav.go('learn', t.topicId)
                }}
              >
                <span className="entry-glyph" aria-hidden="true">{t.done ? '✓' : GLYPH[t.kind] ?? '·'}</span>
                <span>
                  <span className="entry-title">{t.title}</span>
                  <span className="entry-sub">{t.movedFrom ? `Moved from ${t.movedFrom}. ${t.subtitle}` : t.subtitle}</span>
                </span>
                <span className="entry-meta">{t.done ? 'done' : `${t.estMinutes} min`}</span>
              </button>
            ))}
          </div>
        ) : (
          <p className="dim small" style={{ marginTop: 14 }}>No plan for today yet.</p>
        )}

        {plan && total - done > 1 && (
          <button className="btn btn-sm" style={{ marginTop: 18 }} onClick={() => dispatch({ type: 'shrinkPlan', date: today })}>
            Too much today? Keep only the first task
          </button>
        )}
      </Region>

      <Region title="What I would do next">
        {weakest ? (
          <>
            <Annotation>
              <strong>{TOPIC_BY_ID[weakest[0]]?.name}</strong> is your weakest topic on the record,
              at {Math.round(weakest[1].acc * 100)}% across {weakest[1].n} attempt
              {weakest[1].n === 1 ? '' : 's'}.{' '}
              {ranked[1] && (
                <>Next after that is {TOPIC_BY_ID[ranked[1][0]]?.name} at {Math.round(ranked[1][1].acc * 100)}%.</>
              )}{' '}
              Twenty minutes on the concept, then five questions, is usually enough to move a topic
              out of this list.
            </Annotation>
            <div className="inline" style={{ marginTop: 16, gap: 8, flexWrap: 'wrap' }}>
              <button className="btn" onClick={() => nav.go('learn', weakest[0])}>Read {TOPIC_BY_ID[weakest[0]]?.name}</button>
              <button className="btn" onClick={() => nav.go('practice', weakest[0])}>Practise it</button>
              <button className="btn btn-quiet" onClick={() => nav.go('mentor')}>Ask the mentor why</button>
            </div>
          </>
        ) : (
          <>
            <Annotation>
              <strong>I have nothing measured about you yet.</strong> Everything below the fold is
              computed from attempts, and you have {v.attempted === 0 ? 'none' : `only ${v.attempted}`} on
              record. Rather than invent a recommendation, here is the honest version: attempt a set
              and I will have something real to say.
            </Annotation>
            {seeded.length > 0 && (
              <p className="small dim" style={{ marginTop: 14 }}>
                The seeded persona carries {seeded.length} recommendation{seeded.length === 1 ? '' : 's'} from
                the demo dataset — {seeded.map((r) => r.action.toLowerCase()).join(', ')} — which is
                data, not a derivation.
              </p>
            )}
            <button className="btn btn-ink" style={{ marginTop: 16 }} onClick={() => nav.go('practice')}>
              Start a practice set
            </button>
          </>
        )}
      </Region>

      {!v.activated && (
        <Region title="Two things, then this product can prove something to you">
          <p className="prose-sm dim" style={{ marginTop: 12, maxWidth: '62ch' }}>
            Five questions, and one written answer put through the marker. Learners who do both
            inside two days return at roughly twice the rate of learners who only do the quiz. That
            is the bet this whole product is built on.
          </p>
          <div className="cols-2" style={{ marginTop: 20 }}>
            <div>
              <div className="between" style={{ marginBottom: 7 }}>
                <span className="small">Questions attempted</span>
                <span className="small num faint">{Math.min(v.attempted, 5)} of 5</span>
              </div>
              <Gauge value={Math.min(v.attempted, 5)} max={5} tone={v.attempted >= 5 ? 'green' : 'red'} />
            </div>
            <div>
              <div className="between" style={{ marginBottom: 7 }}>
                <span className="small">Answer marked</span>
                <span className="small num faint">{Math.min(v.mainsSubmitted, 1)} of 1</span>
              </div>
              <Gauge value={Math.min(v.mainsSubmitted, 1)} max={1} tone={v.mainsSubmitted >= 1 ? 'green' : 'red'} />
            </div>
          </div>
        </Region>
      )}
    </>
  )
}
