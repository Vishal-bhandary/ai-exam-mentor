import { useState } from 'react'
import type { ScreenProps } from '../App'
import { SUBJECTS, TOPIC_BY_ID, topicsBySubject, type SubjectId } from '../data/curriculum'
import { ENTRY_BY_TOPIC } from '../data/knowledge'
import { questionsForTopic } from '../data/questions'
import { track } from '../lib/analytics'
import { makeLibraryItem } from '../lib/reducer'
import { topicAccuracy } from '../lib/session'
import { Annotation, Gauge, Region, Tag } from '../components/ui'
import type { ExplanationLevel } from '../types'

type Stage = 'understand' | 'explore' | 'practise' | 'review'
const STAGES: Array<{ id: Stage; label: string }> = [
  { id: 'understand', label: 'Understand' },
  { id: 'explore', label: 'Explore' },
  { id: 'practise', label: 'Practise' },
  { id: 'review', label: 'Review' },
]

export function Learn({ state, dispatch, nav }: ScreenProps) {
  const [subject, setSubject] = useState<SubjectId | null>(null)
  const openTopicId = nav.arg && TOPIC_BY_ID[nav.arg] ? nav.arg : null

  if (openTopicId) return <TopicPage topicId={openTopicId} state={state} dispatch={dispatch} nav={nav} />

  const acc = topicAccuracy(state.attempts)

  if (subject) {
    const topics = topicsBySubject(subject)
    const s = SUBJECTS.find((x) => x.id === subject)!
    return (
      <>
        <div className="page-head">
          <button className="btn btn-quiet btn-sm" style={{ marginBottom: 10 }} onClick={() => setSubject(null)}>
            All subjects
          </button>
          <h1>{s.name}</h1>
          <p>{topics.length} topics written up here, of {s.topicCount} in the full syllabus.</p>
        </div>
        <Region title="Topics">
          <div className="row-list">
            {topics.map((t) => {
              const a = acc[t.id]
              return (
                <button key={t.id} className="entry" onClick={() => nav.go('learn', t.id)}>
                  <span className="entry-glyph" aria-hidden="true">§</span>
                  <span>
                    <span className="entry-title">{t.name}</span>
                    <span className="entry-sub">
                      {t.difficulty}, {questionsForTopic(t.id).length} questions
                      {a ? `, ${Math.round(a.acc * 100)}% over ${a.n} attempts` : ', not attempted yet'}
                    </span>
                  </span>
                  <span className="entry-meta">{a ? `${Math.round(a.acc * 100)}%` : '—'}</span>
                </button>
              )
            })}
          </div>
        </Region>
      </>
    )
  }

  return (
    <>
      <div className="page-head">
        <h1>Learn</h1>
        <p>Twenty topics are written up in full across seven subjects. Each one has an explanation at three depths, the groups an examiner looks for, and its sources.</p>
      </div>
      <Region title="Subjects">
        <div className="row-list">
          {SUBJECTS.map((s) => {
            const topics = topicsBySubject(s.id)
            const attempted = topics.filter((t) => acc[t.id]).length
            return (
              <button key={s.id} className="subject-row" onClick={() => setSubject(s.id)} disabled={topics.length === 0}>
                <span>
                  <span className="subject-name">{s.name}</span>
                  <span className="subject-meta">
                    {topics.length === 0 ? 'No topics written up yet' : `${topics.length} topics written up, of ${s.topicCount} in the syllabus`}
                  </span>
                </span>
                <span className="small num faint">{topics.length ? `${attempted}/${topics.length}` : '—'}</span>
                <Gauge value={attempted} max={Math.max(1, topics.length)} tone={attempted === topics.length && topics.length > 0 ? 'green' : undefined} />
              </button>
            )
          })}
        </div>
        <p className="xsmall faint" style={{ marginTop: 16, maxWidth: '62ch' }}>
          The syllabus counts are the real shape of the examination. The written-up counts are what
          exists in this build. Showing both is more useful than showing a progress bar against
          content that is not there.
        </p>
      </Region>
    </>
  )
}

function TopicPage({ topicId, state, dispatch, nav }: ScreenProps & { topicId: string }) {
  const topic = TOPIC_BY_ID[topicId]!
  const entry = ENTRY_BY_TOPIC[topicId]
  const [stage, setStage] = useState<Stage>('understand')
  const [level, setLevel] = useState<ExplanationLevel>(state.profile?.explanationLevel ?? 'standard')
  const acc = topicAccuracy(state.attempts)[topicId]
  const qs = questionsForTopic(topicId)
  const wrong = state.attempts.filter((a) => a.topicId === topicId && !a.correct)

  if (!entry) return <p className="dim">No material written up for this topic yet.</p>

  const body = level === 'beginner' ? entry.beginner : level === 'advanced' ? entry.advanced : entry.standard

  return (
    <>
      <div className="page-head">
        <button className="btn btn-quiet btn-sm" style={{ marginBottom: 10 }} onClick={() => nav.go('learn')}>
          Back to Learn
        </button>
        <h1>{topic.name}</h1>
        <div className="tags" style={{ marginTop: 12 }}>
          <Tag>{topic.difficulty}</Tag>
          <Tag>{qs.length} questions</Tag>
          {acc && <Tag tone={acc.acc >= 0.6 ? 'green' : 'red'}>{Math.round(acc.acc * 100)}% over {acc.n}</Tag>}
        </div>
      </div>

      <div className="region">
        <div className="stage-nav">
          {STAGES.map((s) => (
            <button key={s.id} aria-current={stage === s.id} onClick={() => { setStage(s.id); track({ name: 'topic_opened', props: { topic_id: topicId, subject: topic.subject, stage: s.id } }) }}>
              {s.label}
            </button>
          ))}
        </div>

        {stage === 'understand' && (
          <div className="written" style={{ marginTop: 22 }}>
            <div className="choices" style={{ marginBottom: 18 }}>
              {(['beginner', 'standard', 'advanced'] as const).map((l) => (
                <button key={l} className="choice" aria-pressed={level === l} onClick={() => setLevel(l)}>
                  {l === 'beginner' ? 'Simply' : l === 'standard' ? 'Standard' : 'In depth'}
                </button>
              ))}
            </div>
            <p className="prose">{body}</p>
            <div className="sources">
              <div className="sources-label">Verify against</div>
              {entry.sources.map((s) => <div className="source-item" key={s.title}>{s.title}</div>)}
            </div>
            {entry.caution && <Annotation>{entry.caution}</Annotation>}
          </div>
        )}

        {stage === 'explore' && (
          <div className="written" style={{ marginTop: 22 }}>
            <h3>What an examiner is looking for</h3>
            <div className="mentor-groups">
              {entry.groups.map((g) => (
                <div className="mentor-group" key={g.heading}>
                  <h4>{g.heading}</h4>
                  <ul>{g.items.map((i) => <li key={i}>{i}</li>)}</ul>
                </div>
              ))}
            </div>
            <h3 style={{ marginTop: 26 }}>What this gets confused with</h3>
            {entry.confusions.map((c) => (
              <Annotation key={c.withTopicId}>
                <strong>{TOPIC_BY_ID[c.withTopicId]?.name}.</strong> {c.note}
              </Annotation>
            ))}
            <h3 style={{ marginTop: 26 }}>Objectives</h3>
            <ul className="prose-sm dim" style={{ marginTop: 10, paddingLeft: 19 }}>
              {topic.objectives.map((o) => <li key={o} style={{ marginBottom: 6 }}>{o}</li>)}
            </ul>
          </div>
        )}

        {stage === 'practise' && (
          <div className="written" style={{ marginTop: 22 }}>
            <p className="prose-sm dim">
              {qs.length} questions on this topic. Every wrong answer comes with the reason the
              option you picked was attractive, which is the part that actually teaches.
            </p>
            <button className="btn btn-ink btn-lg" style={{ marginTop: 18 }} onClick={() => nav.go('practice', topicId)}>
              Start {Math.min(qs.length, 10)} questions
            </button>
          </div>
        )}

        {stage === 'review' && (
          <div className="written" style={{ marginTop: 22 }}>
            {wrong.length === 0 ? (
              <p className="prose-sm dim">Nothing wrong on record for this topic — either you have not attempted it, or you have not missed one yet.</p>
            ) : (
              <>
                <p className="prose-sm dim">You have missed {wrong.length} question{wrong.length === 1 ? '' : 's'} here. They are scheduled back through revision.</p>
                <button className="btn" style={{ marginTop: 16 }} onClick={() => nav.go('revision')}>Open revision</button>
              </>
            )}
            <div className="inline" style={{ marginTop: 20, gap: 8, flexWrap: 'wrap' }}>
              <button
                className="btn btn-quiet btn-sm"
                onClick={() => dispatch({
                  type: 'saveToLibrary',
                  item: makeLibraryItem('summary', topicId, topic.name, entry.groups.map((g) => `${g.heading}\n${g.items.map((i) => `— ${i}`).join('\n')}`).join('\n\n'), [topic.subject]),
                })}
              >
                Save a summary to my library
              </button>
              <button className="btn btn-quiet btn-sm" onClick={() => dispatch({ type: 'scheduleRevision', topicId })}>
                Schedule this for revision
              </button>
            </div>
          </div>
        )}
      </div>
    </>
  )
}
