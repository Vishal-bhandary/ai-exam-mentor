import { useMemo, useRef, useState } from 'react'
import { MCQ_BY_ID } from '../data/mcqs'
import { PAPER_LABEL, TOPIC_BY_ID } from '../data/syllabus'
import { track } from '../lib/analytics'
import type { MCQAttempt } from '../types'
import type { Recall } from '../lib/srs'
import { Badge, Card, Eyebrow, Meter } from './ui'

const KEYS = ['A', 'B', 'C', 'D'] as const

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
  const [expanded, setExpanded] = useState(false)
  const shown = useRef(Date.now())

  const q = questions[i]
  if (!q) {
    return (
      <Card>
        <p className="dim">No questions in this set.</p>
      </Card>
    )
  }

  const answered = chosen !== null
  const isCorrect = chosen === q.answer
  const topic = TOPIC_BY_ID[q.topicId]

  function choose(idx: number) {
    if (answered) return
    const ms = Date.now() - shown.current
    const correct = idx === q!.answer
    setChosen(idx)
    if (correct) setCorrectCount((c) => c + 1)

    const attempt: MCQAttempt = {
      mcqId: q!.id,
      topicId: q!.topicId,
      chosen: idx as 0 | 1 | 2 | 3,
      correct,
      msSpent: ms,
      at: new Date().toISOString(),
    }
    track({
      name: 'mcq_attempted',
      props: {
        mcq_id: q!.id,
        topic_id: q!.topicId,
        paper: q!.paper,
        difficulty: q!.difficulty,
        is_correct: correct,
        ms_spent: ms,
        is_revision: isRevision,
      },
    })

    // Recall grade for SM-2. A correct answer under 25 seconds is "easy";
    // correct but slow means the knowledge is not yet fluent, which is exactly
    // the item worth scheduling again sooner.
    const recall: Recall = !correct ? 'forgot' : ms < 25_000 ? 'easy' : 'hard'
    onAttempt(attempt, recall)
  }

  function next() {
    if (i + 1 >= questions.length) {
      const summary = { attempted: questions.length, correct: correctCount }
      track({
        name: 'mcq_set_completed',
        props: { ...summary, accuracy: summary.correct / summary.attempted },
      })
      onFinish(summary)
      return
    }
    setI((n) => n + 1)
    setChosen(null)
    setExpanded(false)
    shown.current = Date.now()
  }

  return (
    <div className="stack fade-in">
      <div className="row-between">
        <div className="row" style={{ gap: 8 }}>
          <Badge tone="accent">{PAPER_LABEL[q.paper] ?? q.paper}</Badge>
          <Badge tone={q.difficulty === 'hard' ? 'bad' : q.difficulty === 'moderate' ? 'warn' : 'ok'}>
            {q.difficulty}
          </Badge>
          {isRevision && <Badge tone="muted">revision</Badge>}
        </div>
        <span className="small faint num">
          {i + 1} / {questions.length}
        </span>
      </div>
      <Meter value={i + (answered ? 1 : 0)} max={questions.length} />

      <Card>
        {topic && <Eyebrow>{topic.name}</Eyebrow>}
        <p className="stem" style={{ marginTop: 8 }}>
          {q.stem}
        </p>

        <div className="stack" style={{ marginTop: 18, gap: 9 }}>
          {q.options.map((opt, idx) => {
            const state = !answered
              ? undefined
              : idx === q.answer
                ? 'correct'
                : idx === chosen
                  ? 'wrong'
                  : 'muted'
            return (
              <button
                key={idx}
                className="option"
                data-state={state}
                disabled={answered}
                onClick={() => choose(idx)}
              >
                <span className="option-key">{KEYS[idx]}</span>
                <span className="grow">{opt}</span>
              </button>
            )
          })}
        </div>
      </Card>

      {answered && (
        <Card className="fade-in">
          <div className="row-between" style={{ marginBottom: 10 }}>
            <h3 style={{ color: isCorrect ? 'var(--ok)' : 'var(--bad)' }}>
              {isCorrect ? 'Correct' : 'Not quite'}
            </h3>
            <span className="xsmall faint num">
              {((Date.now() - shown.current) / 1000).toFixed(0)}s
            </span>
          </div>
          <p className="small dim">{q.explanation}</p>

          {!isCorrect && q.distractors[chosen!] && (
            <div className="callout callout-warn" style={{ marginTop: 12 }}>
              <strong>Why {KEYS[chosen!]} attracted you: </strong>
              {q.distractors[chosen!]}
            </div>
          )}

          {!expanded ? (
            <button
              className="btn btn-ghost btn-sm"
              style={{ marginTop: 12 }}
              onClick={() => {
                setExpanded(true)
                track({ name: 'mcq_explanation_expanded', props: { mcq_id: q.id, was_correct: isCorrect } })
              }}
            >
              Why the other options are wrong ↓
            </button>
          ) : (
            <div className="stack fade-in" style={{ marginTop: 12, gap: 8 }}>
              {q.distractors.map((d, idx) =>
                d && idx !== chosen ? (
                  <div key={idx} className="small dim">
                    <strong style={{ color: 'var(--text)' }}>{KEYS[idx]}.</strong> {d}
                  </div>
                ) : null,
              )}
            </div>
          )}

          <button className="btn btn-primary btn-block" style={{ marginTop: 16 }} onClick={next}>
            {i + 1 >= questions.length ? 'Finish set' : 'Next question'}
          </button>
        </Card>
      )}
    </div>
  )
}
