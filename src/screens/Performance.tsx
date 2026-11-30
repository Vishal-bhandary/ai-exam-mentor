import type { ScreenProps } from '../App'
import { SUBJECTS, TOPIC_BY_ID } from '../data/curriculum'
import { subjectAccuracy, topicAccuracy, vitals } from '../lib/session'
import { Annotation, Empty, Gauge, Heatmap, RankedAccuracy, Region, Vital } from '../components/ui'

export function Performance({ state, nav }: ScreenProps) {
  const v = vitals(state)
  const acc = topicAccuracy(state.attempts)
  const subjects = subjectAccuracy(state.attempts)

  if (state.attempts.length === 0 && state.mainsAttempts.length === 0) {
    return (
      <Empty
        title="Nothing measured yet"
        body="Every figure on this screen is computed from attempts you have made. There are none on record, and inventing some to fill the page would make the screen worse than empty."
        action={<button className="btn btn-ink" onClick={() => nav.go('practice')}>Attempt a set</button>}
      />
    )
  }

  const ranked = Object.entries(acc)
    .filter(([, a]) => a.n >= 2)
    .sort((a, b) => a[1].acc - b[1].acc)
    .slice(0, 6)
    .map(([id, a]) => ({ label: TOPIC_BY_ID[id]?.name ?? id, value: a.acc, n: a.n }))

  // Accuracy over time, in blocks of attempts rather than days, because a
  // learner with four active days has no meaningful daily series.
  const chunk = Math.max(5, Math.ceil(state.attempts.length / 6))
  const trend: Array<{ label: string; acc: number; n: number }> = []
  for (let i = 0; i < state.attempts.length; i += chunk) {
    const slice = state.attempts.slice(i, i + chunk)
    if (slice.length < 3) continue
    trend.push({
      label: `${i + 1}–${i + slice.length}`,
      acc: slice.filter((a) => a.correct).length / slice.length,
      n: slice.length,
    })
  }
  const improving = trend.length >= 2 && trend[trend.length - 1]!.acc > trend[0]!.acc

  return (
    <>
      <div className="page-head">
        <h1>Performance</h1>
        <p>Everything here is computed from what you have actually attempted. Nothing is projected or assumed.</p>
      </div>

      <section className="region">
        <div className="vitals">
          <Vital n={v.attempted} label="Questions attempted" />
          <Vital n={`${Math.round(v.accuracy * 100)}%`} label="Overall accuracy" />
          <Vital n={v.mainsSubmitted} label="Answers marked" note={v.mainsSubmitted ? `${Math.round(v.mainsAverage * 100)}% of rubric` : undefined} />
          <Vital n={Math.round(v.studyMinutes)} label="Minutes recorded" note="measured, not self-reported" />
        </div>
      </section>

      {trend.length >= 2 && (
        <Region title="Accuracy as you have gone on" note="In blocks of attempts. A daily series would be mostly gaps at this volume.">
          <div className="row-list" style={{ marginTop: 10 }}>
            {trend.map((t) => (
              <div key={t.label} style={{ padding: '11px 0', borderBottom: '1px solid var(--rule)' }}>
                <div className="between" style={{ marginBottom: 6 }}>
                  <span className="small faint num">Attempts {t.label}</span>
                  <span className="small num" style={{ fontWeight: 500, color: t.acc >= 0.6 ? 'var(--green-pen)' : t.acc >= 0.4 ? 'var(--amber-pen)' : 'var(--red-pen)' }}>
                    {Math.round(t.acc * 100)}%
                  </span>
                </div>
                <Gauge value={t.acc} max={1} tone={t.acc >= 0.6 ? 'green' : t.acc >= 0.4 ? 'amber' : 'red'} />
              </div>
            ))}
          </div>
          <Annotation>
            {improving
              ? `Your accuracy has moved from ${Math.round(trend[0]!.acc * 100)}% in your first block to ${Math.round(trend[trend.length - 1]!.acc * 100)}% in your most recent. On ${state.attempts.length} attempts that is a direction, not a result — it needs more volume before it means much.`
              : `Across ${state.attempts.length} attempts there is no clear trend yet. That is the honest reading; a product that called this improvement would be selling you something.`}
          </Annotation>
        </Region>
      )}

      {subjects.length > 0 && (
        <Region title="By subject">
          <div className="row-list" style={{ marginTop: 8 }}>
            {subjects.map((s) => {
              const name = SUBJECTS.find((x) => x.id === s.subject)?.name ?? s.subject
              const status = s.n < 4 ? 'Too few attempts to judge' : s.acc >= 0.7 ? 'Strong' : s.acc >= 0.5 ? 'Moderate' : 'Needs attention'
              return (
                <div key={s.subject} style={{ padding: '13px 0', borderBottom: '1px solid var(--rule)' }}>
                  <div className="between" style={{ marginBottom: 6 }}>
                    <span style={{ fontSize: 14.5 }}>{name}</span>
                    <span className="small num" style={{ color: s.n < 4 ? 'var(--ink-faint)' : s.acc >= 0.6 ? 'var(--green-pen)' : 'var(--red-pen)' }}>
                      {Math.round(s.acc * 100)}%
                    </span>
                  </div>
                  <Gauge value={s.acc} max={1} tone={s.n < 4 ? undefined : s.acc >= 0.6 ? 'green' : s.acc >= 0.4 ? 'amber' : 'red'} />
                  <div className="xsmall faint" style={{ marginTop: 5 }}>{s.n} attempted. {status}.</div>
                </div>
              )
            })}
          </div>
        </Region>
      )}

      {ranked.length > 0 && (
        <Region title="Topic accuracy, weakest first" note="Minimum two attempts. The top of this list decides what tomorrow's plan opens with.">
          <div style={{ marginTop: 6 }}><RankedAccuracy rows={ranked} /></div>
        </Region>
      )}

      <Region title="Days worked" note="One mark for each day you finished something.">
        <div style={{ overflowX: 'auto', padding: '16px 0 4px' }}>
          <Heatmap dates={state.streak.activeDates} />
        </div>
      </Region>

      {state.mainsAttempts.length > 0 && (
        <Region title="Answer writing">
          <div style={{ marginTop: 6 }}>
            {[...state.mainsAttempts].reverse().slice(0, 8).map((a, i) => {
              const frac = a.totalAwarded / a.totalMax
              const tone = frac >= 0.7 ? 'green' : frac >= 0.45 ? 'amber' : 'red'
              return (
                <div key={`${a.questionId}-${i}`} style={{ padding: '14px 0', borderBottom: '1px solid var(--rule)' }}>
                  <div className="between" style={{ marginBottom: 7 }}>
                    <span className="small">{a.questionId}</span>
                    <span className="num" style={{ fontSize: 14, fontWeight: 500, color: `var(--${tone}-pen)` }}>
                      {a.totalAwarded} of {a.totalMax}
                    </span>
                  </div>
                  <Gauge value={a.totalAwarded} max={a.totalMax} tone={tone} />
                  <div className="xsmall faint" style={{ marginTop: 5 }}>
                    {new Date(a.at).toLocaleDateString()}, {a.wordCount} words, marked by {a.engine === 'claude-live' ? 'Claude' : 'the offline scorer'}
                  </div>
                </div>
              )
            })}
          </div>
        </Region>
      )}
    </>
  )
}
