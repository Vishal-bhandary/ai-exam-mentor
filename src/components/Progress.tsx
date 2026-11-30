import { MAINS_BY_ID } from '../data/mains'
import { TOPIC_BY_ID } from '../data/syllabus'
import { topicAccuracy } from '../lib/planner'
import { vitals } from '../lib/store'
import type { LearnerState } from '../types'
import { Empty, Gauge, Heatmap, RankedAccuracy, Region, Vital } from './ui'

export function Progress({ state }: { state: LearnerState }) {
  const v = vitals(state)
  const acc = topicAccuracy(state.mcqAttempts)

  const ranked = Object.entries(acc)
    .filter(([, a]) => a.n >= 2)
    .sort((a, b) => a[1].acc - b[1].acc)
    .slice(0, 6)
    .map(([id, a]) => ({ label: TOPIC_BY_ID[id]?.name ?? id, value: a.acc, n: a.n }))

  if (state.mcqAttempts.length === 0 && state.mainsAttempts.length === 0) {
    return (
      <Empty
        title="Nothing recorded yet"
        body="Finish anything on today's sheet and your accuracy by topic, your answer marks and the days you worked will be kept here."
      />
    )
  }

  return (
    <>
      <div className="page-head">
        <h1>Progress</h1>
        <p>Everything here is computed from what you have actually done, not from what you planned.</p>
      </div>

      <section className="region">
        <div className="vitals">
          <Vital n={v.mcqAttempted} label="Questions attempted" />
          <Vital n={`${Math.round(v.mcqAccuracy * 100)}%`} label="Overall accuracy" />
          <Vital n={v.mainsSubmitted} label="Answers marked" />
          <Vital n={state.streak.activeDates.length} label="Days worked" note={`longest run ${state.streak.longest}`} />
        </div>
      </section>

      <Region title="Days worked" note="The last sixteen weeks. One mark for each day you finished something.">
        <div style={{ overflowX: 'auto', padding: '18px 0 4px' }}>
          <Heatmap dates={state.streak.activeDates} />
        </div>
      </Region>

      {ranked.length > 0 && (
        <Region
          title="Weakest topics"
          note="Minimum two attempts. These decide what tomorrow's sheet opens with."
        >
          <div style={{ marginTop: 6 }}>
            <RankedAccuracy rows={ranked} />
          </div>
        </Region>
      )}

      {state.mainsAttempts.length > 0 && (
        <Region title="Answer writing">
          <div style={{ marginTop: 6 }}>
            {[...state.mainsAttempts].reverse().slice(0, 8).map((a, i) => {
              const q = MAINS_BY_ID[a.questionId]
              const frac = a.totalAwarded / a.totalMax
              const tone = frac >= 0.7 ? 'green' : frac >= 0.45 ? 'amber' : 'red'
              return (
                <div key={`${a.questionId}-${i}`} style={{ padding: '14px 0', borderBottom: '1px solid var(--rule)' }}>
                  <div className="between" style={{ marginBottom: 7 }}>
                    <span className="small" style={{ maxWidth: '70%' }}>
                      {q ? `${q.text.slice(0, 72)}…` : a.questionId}
                    </span>
                    <span className="num" style={{ fontSize: 14, fontWeight: 500, color: `var(--${tone}-pen)` }}>
                      {a.totalAwarded} of {a.totalMax}
                    </span>
                  </div>
                  <Gauge value={a.totalAwarded} max={a.totalMax} tone={tone} />
                  <div className="xsmall faint" style={{ marginTop: 5 }}>
                    {new Date(a.at).toLocaleDateString()}, {a.wordCount} words, marked by{' '}
                    {a.engine === 'claude-live' ? 'Claude' : 'the offline scorer'}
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
