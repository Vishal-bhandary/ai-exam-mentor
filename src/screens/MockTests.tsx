import type { ScreenProps } from '../App'
import { SUBJECTS, TOPICS } from '../data/curriculum'
import { QUESTIONS } from '../data/questions'
import { Annotation, Region } from '../components/ui'

export function MockTests({ state, nav }: ScreenProps) {
  const attemptedMock = state.attempts.filter((a) => a.mode === 'mock')
  const bySubject = SUBJECTS.map((s) => ({
    subject: s,
    n: QUESTIONS.filter((q) => TOPICS.find((t) => t.id === q.topicId)?.subject === s.id).length,
  })).filter((x) => x.n >= 5)

  return (
    <>
      <div className="page-head">
        <h1>Mock tests</h1>
        <p>Timed sets under examination conditions, with no answers shown until you finish.</p>
      </div>

      <Region title="Sectional tests">
        <div className="row-list">
          {bySubject.map(({ subject, n }) => (
            <button key={subject.id} className="entry" onClick={() => nav.go('practice', TOPICS.find((t) => t.subject === subject.id)?.id)}>
              <span className="entry-glyph" aria-hidden="true">⏱</span>
              <span>
                <span className="entry-title">{subject.name}</span>
                <span className="entry-sub">{Math.min(n, 10)} questions, 72 seconds each</span>
              </span>
              <span className="entry-meta">{Math.min(n, 10) * 72 / 60 | 0} min</span>
            </button>
          ))}
        </div>
      </Region>

      <Region title="What is not here, and why">
        <Annotation>
          <strong>There is no full-length prelims mock.</strong> A real one is 100 questions drawn
          across the whole syllabus in a fixed difficulty distribution, and this build has{' '}
          {QUESTIONS.length} authored questions across {TOPICS.length} topics. Assembling a
          100-question paper from that would mean repeating questions and misrepresenting the
          coverage — a mock that does not reflect the real paper teaches the wrong pacing, which is
          worse than not offering one.
        </Annotation>
        <p className="prose-sm dim" style={{ marginTop: 16, maxWidth: '62ch' }}>
          The sectional tests above are honest: they use the timing of the real paper on the
          questions that genuinely exist. Timed attempts are recorded separately from untimed
          practice, so your accuracy under time pressure is visible on the Performance screen
          rather than averaged away.
        </p>
        {attemptedMock.length > 0 && (
          <p className="small dim" style={{ marginTop: 14 }}>
            You have {attemptedMock.length} timed attempt{attemptedMock.length === 1 ? '' : 's'} on
            record, at {Math.round((attemptedMock.filter((a) => a.correct).length / attemptedMock.length) * 100)}%
            against {Math.round((state.attempts.filter((a) => a.mode === 'practice' && a.correct).length / Math.max(1, state.attempts.filter((a) => a.mode === 'practice').length)) * 100)}% untimed.
          </p>
        )}
      </Region>
    </>
  )
}
