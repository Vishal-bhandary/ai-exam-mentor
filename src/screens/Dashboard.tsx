import type { ScreenProps } from '../App'
import { IconChart, IconRefresh, IconSpark, IconTarget } from '../components/icons'
import { TOPIC_BY_ID } from '../data/curriculum'
import { recommendationsFor, topicAccuracy, vitals } from '../lib/session'
import { isoDate } from '../lib/srs'
import { Annotation, Gauge, Region, Ring, Vital } from '../components/ui'

const GLYPH: Record<string, string> = {
  revision: '🔁', concept: '📘', practice: '🎯', mains: '📝', mock: '⏱️',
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
      <section className="sec in">
        <div className="hero">
          <div className="row-b wrap">
            <div>
              <h1>{greeting}, {name} 👋</h1>
              <p>
                {total === 0
                  ? 'Nothing scheduled yet.'
                  : done === total
                    ? `Today's plan is clear. That is ${state.streak.current} day${state.streak.current === 1 ? '' : 's'} running.`
                    : `${total - done} of ${total} tasks left, about ${minutesLeft} minutes.`}
              </p>
            </div>
            <button className="btn btn-lg" onClick={() => nav.go('mentor')}>Ask your mentor →</button>
          </div>
        </div>
      </section>

      <section className="sec in">
        <div className="grid-4">
          <Vital
            icon="🔥" tone="amber"
            n={state.streak.current} label="Day streak"
            note={state.streak.longest > state.streak.current ? `best ${state.streak.longest}` : undefined}
          />
          <Vital
            icon={<IconChart />} tone={v.accuracy >= 0.6 ? 'green' : 'blue'}
            n={v.attempted === 0 ? '—' : `${Math.round(v.accuracy * 100)}%`}
            label="Accuracy" note={`${v.attempted} attempted`}
          />
          <Vital icon={<IconTarget />} n={v.topicsTouched} label="Topics touched" note="of 20" />
          <Vital
            icon={<IconRefresh />} tone={v.revisionDue > 0 ? 'red' : 'green'}
            n={v.revisionDue} label="Revision due"
            note={v.revisionDue > 0 ? 'waiting' : 'nothing today'}
          />
        </div>
      </section>

      <div className="dash-split">
        <div>
          <Region
            title="Today's plan"
            note="Revision debt first, then your weakest measured topic, then syllabus yield."
            aside={<span className="tag tag-p num">{done}/{total}</span>}
            bare
          >
            {plan && plan.tasks.length > 0 ? (
              <div className="list">
                {plan.tasks.map((t) => (
                  <button
                    key={t.id} className="item" data-done={t.done} disabled={t.done}
                    onClick={() => {
                      if (t.kind === 'revision') nav.go('revision')
                      else if (t.kind === 'practice') nav.go('practice', t.topicId)
                      else if (t.kind === 'mains') nav.go('practice', `mains:${t.topicId}`)
                      else if (t.kind === 'mock') nav.go('mock')
                      else nav.go('learn', t.topicId)
                    }}
                  >
                    <span className="item-ico" aria-hidden="true">{t.done ? '✓' : GLYPH[t.kind] ?? '·'}</span>
                    <span className="grow">
                      <span className="item-t">{t.title}</span>
                      <span className="item-s">{t.movedFrom ? `Moved from ${t.movedFrom}. ${t.subtitle}` : t.subtitle}</span>
                    </span>
                    <span className="item-m">{t.done ? 'done' : `${t.estMinutes} min`}</span>
                  </button>
                ))}
              </div>
            ) : (
              <div className="card"><p className="muted sm" style={{ margin: 0 }}>No plan for today yet.</p></div>
            )}

            {plan && total - done > 1 && (
              <button className="btn btn-sm" style={{ marginTop: 14 }} onClick={() => dispatch({ type: 'shrinkPlan', date: today })}>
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
                <div className="row wrap" style={{ marginTop: 16, gap: 8 }}>
                  <button className="btn btn-primary" onClick={() => nav.go('learn', weakest[0])}>
                    Read {TOPIC_BY_ID[weakest[0]]?.name}
                  </button>
                  <button className="btn" onClick={() => nav.go('practice', weakest[0])}>Practise it</button>
                  <button className="btn btn-ghost" onClick={() => nav.go('mentor')}>Ask the mentor why</button>
                </div>
              </>
            ) : (
              <>
                <Annotation>
                  <strong>I have nothing measured about you yet.</strong> Everything here is computed
                  from attempts, and you have {v.attempted === 0 ? 'none' : `only ${v.attempted}`} on
                  record. Rather than invent a recommendation, here is the honest version: attempt a set
                  and I will have something real to say.
                </Annotation>
                {seeded.length > 0 && (
                  <p className="sm muted" style={{ marginTop: 14 }}>
                    The seeded persona carries {seeded.length} recommendation{seeded.length === 1 ? '' : 's'} from
                    the demo dataset — {seeded.map((r) => r.action.toLowerCase()).join(', ')} — which is
                    data, not a derivation.
                  </p>
                )}
                <button className="btn btn-primary" style={{ marginTop: 16 }} onClick={() => nav.go('practice')}>
                  Start a practice set
                </button>
              </>
            )}
          </Region>
        </div>

        <aside className="rail">
          <div className="rail-card" style={{ textAlign: 'center' }}>
            <Ring
              value={v.accuracy}
              label={v.attempted === 0 ? 'no data' : 'accuracy'}
              tone={v.accuracy >= 0.6 ? 'green' : v.accuracy >= 0.4 ? 'amber' : 'red'}
            />
            <p className="xs faint" style={{ marginTop: 12, marginBottom: 0 }}>
              {v.attempted === 0
                ? 'Stays at zero until you attempt something. It is measured, not predicted.'
                : `Across ${v.attempted} attempts. Not a prediction of your rank.`}
            </p>
          </div>

          <div className="rail-card">
            <div className="row" style={{ gap: 9, marginBottom: 12 }}>
              <span className="stat-ico" aria-hidden="true"><IconSpark /></span>
              <h3>Jump back in</h3>
            </div>
            <div className="stack">
              <button className="btn btn-block" onClick={() => nav.go('revision')}>
                Revision {v.revisionDue > 0 ? `· ${v.revisionDue} due` : '· nothing due'}
              </button>
              <button className="btn btn-block" onClick={() => nav.go('practice')}>Practice set</button>
              <button className="btn btn-block" onClick={() => nav.go('mock')}>Sectional test</button>
            </div>
          </div>

          <div className="rail-card quote">
            <div className="quote-t">
              “Success is the sum of small efforts, repeated day in and day out.”
            </div>
            <div className="quote-a">— Robert Collier</div>
          </div>
        </aside>
      </div>

      {!v.activated && (
        <Region title="Two things, then this product can prove something to you">
          <p className="muted" style={{ maxWidth: '62ch' }}>
            Five questions, and one written answer put through the marker. Learners who do both
            inside two days return at roughly twice the rate of learners who only do the quiz. That
            is the bet this whole product is built on.
          </p>
          <div className="grid-2" style={{ marginTop: 20 }}>
            <div>
              <div className="row-b" style={{ marginBottom: 7 }}>
                <span className="sm" style={{ fontWeight: 600 }}>Questions attempted</span>
                <span className="sm num faint">{Math.min(v.attempted, 5)} of 5</span>
              </div>
              <Gauge value={Math.min(v.attempted, 5)} max={5} tone={v.attempted >= 5 ? 'green' : 'red'} />
            </div>
            <div>
              <div className="row-b" style={{ marginBottom: 7 }}>
                <span className="sm" style={{ fontWeight: 600 }}>Answer marked</span>
                <span className="sm num faint">{Math.min(v.mainsSubmitted, 1)} of 1</span>
              </div>
              <Gauge value={Math.min(v.mainsSubmitted, 1)} max={1} tone={v.mainsSubmitted >= 1 ? 'green' : 'red'} />
            </div>
          </div>
        </Region>
      )}

      <p className="xs faint" style={{ textAlign: 'center', marginTop: 34 }}>
        Built on grounded retrieval · every number here is computed from your own attempts
      </p>
    </>
  )
}
