import { useMemo, useRef, useState } from 'react'
import { MCQ_BY_ID } from '../data/mcqs'
import { PAPER_LABEL, TOPIC_BY_ID } from '../data/syllabus'
import { track } from '../lib/analytics'
import type { MCQAttempt } from '../types'
import type { Recall } from '../lib/srs'
import { Annotation, Gauge, Region, Tag } from './ui'

const LETTERS = ['A', 'B', 'C', 'D'] as const

export function PracticeMCQ({
  ids,
  isRevision = false,
  onAttempt,
  onFinish,
}: {
  ids: string[]
  isRevision?: boolean
  onAttempt: (a: MCQAttempt, recall: Recall) => void
  onFinish: (summary: { attempted: number; correct: number }) => void
}) {
  const questions = useMemo(() => ids.map((id) => MCQ_BY_ID[id]).filter(Boolean), [ids])
  const [i, setI] = useState(0)
  const [chosen, setChosen] = useState<number | null>(null)
  const [correctCount, setCorrectCount] = useState(0)
  const [openDistractors, setOpenDistractors] = useState(false)
  const shownAt = useRef(Date.now())

  const q = questions[i]
  if (!q) return <p className="dim">No questions in this set.</p>

  const answered = chosen !== null
  const isCorrect = chosen === q.answer
  const topic = TOPIC_BY_ID[q.topicId]

  function choose(idx: number) {
    if (answered) return
    const ms = Date.now() - shownAt.current
    const correct = idx === q!.answer
    setChosen(idx)
    if (correct) setCorrectCount((c) => c + 1)

    const attempt: MCQAttempt = {
      mcqId: q!.id, topicId: q!.topicId, chosen: idx as 0 | 1 | 2 | 3,
      correct, msSpent: ms, at: new Date().toISOString(),
    }
    track({
      name: 'mcq_attempted',
      props: {
        mcq_id: q!.id, topic_id: q!.topicId, paper: q!.paper, difficulty: q!.difficulty,
        is_correct: correct, ms_spent: ms, is_revision: isRevision,
      },
    })
    // Correct but slow means the knowledge is not fluent yet, which is exactly
    // the item worth scheduling again sooner.
    onAttempt(attempt, !correct ? 'forgot' : ms < 25_000 ? 'easy' : 'hard')
  }

  function next() {
    if (i + 1 >= questions.length) {
      const summary = { attempted: questions.length, correct: correctCount }
      track({ name: 'mcq_set_completed', props: { ...summary, accuracy: summary.correct / summary.attempted } })
      onFinish(summary)
      return
    }
    setI((n) => n + 1)
    setChosen(null)
    setOpenDistractors(false)
    shownAt.current = Date.now()
  }

  return (
    <Region
      title={topic?.name ?? 'Prelims'}
      note={`${PAPER_LABEL[q.paper] ?? q.paper}, ${q.difficulty}${isRevision ? ', revision' : ''}`}
      aside={
        <span className="num faint" style={{ fontSize: 13 }}>
          {i + 1}/{questions.length}
        </span>
      }
    >
      <div style={{ margin: '16px 0 24px' }}>
        <Gauge value={i + (answered ? 1 : 0)} max={questions.length} />
      </div>

      <p className="stem">{q.stem}</p>

      <div className="options">
        {q.options.map((opt, idx) => {
          const state = !answered
            ? undefined
            : idx === q.answer
              ? 'correct'
              : idx === chosen
                ? 'wrong'
                : 'muted'
          return (
            <button key={idx} className="option" data-state={state} disabled={answered} onClick={() => choose(idx)}>
              <span className="option-letter">{LETTERS[idx]}</span>
              <span className="option-text">{opt}</span>
            </button>
          )
        })}
      </div>

      {answered && (
        <div className="written" style={{ marginTop: 28 }}>
          <div className="between">
            <h3 style={{ color: isCorrect ? 'var(--green-pen)' : 'var(--red-pen)' }}>
              {isCorrect ? 'Right' : `You picked ${LETTERS[chosen!]}. The answer is ${LETTERS[q.answer]}.`}
            </h3>
            <span className="xsmall faint num">{((Date.now() - shownAt.current) / 1000).toFixed(0)}s</span>
          </div>

          <p className="prose-sm dim" style={{ marginTop: 10 }}>
            {q.explanation}
          </p>

          {!isCorrect && q.distractors[chosen!] && (
            <Annotation>
              <strong>Why {LETTERS[chosen!]} pulled you in.</strong> {q.distractors[chosen!]}
            </Annotation>
          )}

          {!openDistractors ? (
            <button
              className="btn btn-quiet btn-sm"
              style={{ marginTop: 10 }}
              onClick={() => {
                setOpenDistractors(true)
                track({ name: 'mcq_explanation_expanded', props: { mcq_id: q.id, was_correct: isCorrect } })
              }}
            >
              Why the others are wrong
            </button>
          ) : (
            <div className="stack-s written" style={{ marginTop: 14 }}>
              {q.distractors.map((d, idx) =>
                d && idx !== chosen ? (
                  <p key={idx} className="prose-sm dim" style={{ margin: 0 }}>
                    <strong style={{ color: 'var(--ink)', fontWeight: 600 }}>{LETTERS[idx]}.</strong> {d}
                  </p>
                ) : null,
              )}
            </div>
          )}

          <div className="inline" style={{ marginTop: 26 }}>
            <button className="btn btn-ink btn-lg" onClick={next}>
              {i + 1 >= questions.length ? 'Finish the set' : 'Next question'}
            </button>
            {isCorrect && <Tag tone="green">Scheduled further out</Tag>}
            {!isCorrect && <Tag tone="red">Back in revision tomorrow</Tag>}
          </div>
        </div>
      )}
    </Region>
  )
}
