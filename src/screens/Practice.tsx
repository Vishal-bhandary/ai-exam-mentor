import { useMemo, useRef, useState } from 'react'
import type { ScreenProps } from '../App'
import { TOPIC_BY_ID, TOPICS } from '../data/curriculum'
import { QUESTIONS, QUESTION_BY_ID, questionsForTopic, type Question } from '../data/questions'
import { MAINS } from '../data/mains'
import { track } from '../lib/analytics'
import { attemptFrom } from '../lib/reducer'
import { topicAccuracy } from '../lib/session'
import { Annotation, Gauge, Region, Tag } from '../components/ui'
import { WriteAnswer } from './WriteAnswer'
import type { Attempt } from '../types'

const LETTERS = ['A', 'B', 'C', 'D'] as const

type Mode = { id: string; label: string; note: string; count: number; timed?: boolean; weakOnly?: boolean }
const MODES: Mode[] = [
  { id: 'quick', label: 'Quick set', note: 'Five questions, no timer', count: 5 },
  { id: 'topic', label: 'Topic set', note: 'Ten questions on one topic', count: 10 },
  { id: 'mixed', label: 'Mixed set', note: 'Twenty questions across subjects', count: 20 },
  { id: 'weak', label: 'Weak areas', note: 'Drawn from what you have got wrong', count: 10, weakOnly: true },
  { id: 'timed', label: 'Timed set', note: 'Ten questions, 72 seconds each', count: 10, timed: true },
]

export function Practice({ state, dispatch, nav }: ScreenProps) {
  const arg = nav.arg
  const [running, setRunning] = useState<{ ids: string[]; timed: boolean } | null>(null)
  const [topic, setTopic] = useState<string | null>(arg && TOPIC_BY_ID[arg] ? arg : null)

  // A mains task routes here as `mains:TOPICID`.
  if (arg?.startsWith('mains:')) {
    const t = arg.slice(6)
    const q = MAINS.find((m) => m.topicId.startsWith(t.slice(0, 3).toLowerCase())) ?? MAINS[0]!
    return <WriteAnswer questionId={q.id} state={state} dispatch={dispatch} nav={nav} />
  }

  if (running) {
    return (
      <Runner
        ids={running.ids}
        timed={running.timed}
        onDone={() => { setRunning(null); nav.go('practice') }}
        state={state}
        dispatch={dispatch}
        nav={nav}
      />
    )
  }

  const acc = topicAccuracy(state.attempts)
  const wrongIds = [...new Set(state.attempts.filter((a) => !a.correct).map((a) => a.questionId))]

  function start(mode: Mode) {
    let pool: Question[]
    if (mode.weakOnly) {
      pool = wrongIds.map((id) => QUESTION_BY_ID[id]).filter(Boolean) as Question[]
      if (pool.length === 0) pool = QUESTIONS
    } else if (topic) {
      pool = questionsForTopic(topic)
    } else {
      // Weakest-first ordering, so a mixed set is not a random set.
      pool = [...QUESTIONS].sort((a, b) => (acc[a.topicId]?.acc ?? 0.5) - (acc[b.topicId]?.acc ?? 0.5))
    }
    const ids = pool.slice(0, mode.count).map((q) => q.id)
    if (ids.length === 0) return
    track({ name: 'practice_started', props: { mode: mode.id, topic_id: topic ?? '', count: ids.length } })
    setRunning({ ids, timed: Boolean(mode.timed) })
  }

  return (
    <>
      <div className="page-head">
        <h1>Practice</h1>
        <p>
          {QUESTIONS.length} questions across {TOPICS.length} topics. Every one was authored for
          this product — none has been verified against a real past paper, and the product says so
          on each question rather than in a footnote.
        </p>
      </div>

      <Region title="Pick a topic" note={topic ? undefined : 'Or leave it open and I will weight the set toward what you are weakest at.'}>
        <div className="choices" style={{ marginTop: 14 }}>
          <button className="choice" aria-pressed={topic === null} onClick={() => setTopic(null)}>Any topic</button>
          {TOPICS.map((t) => (
            <button key={t.id} className="choice" aria-pressed={topic === t.id} onClick={() => setTopic(t.id)}>
              {t.name}
            </button>
          ))}
        </div>
      </Region>

      <Region title="How many, and how">
        <div className="mode-grid">
          {MODES.map((m) => {
            const available = m.weakOnly ? wrongIds.length : topic ? questionsForTopic(topic).length : QUESTIONS.length
            const n = Math.min(m.count, available)
            return (
              <button key={m.id} className="pick" disabled={available === 0} onClick={() => start(m)}>
                <span>
                  <span className="pick-title">{m.label}</span>
                  <span className="pick-sub">
                    {m.weakOnly && wrongIds.length === 0 ? 'Nothing wrong on record yet' : `${m.note} · ${n} available`}
                  </span>
                </span>
                <span className="tag">{n}</span>
              </button>
            )
          })}
        </div>
      </Region>
    </>
  )
}

function Runner({
  ids, timed, onDone, dispatch,
}: ScreenProps & { ids: string[]; timed: boolean; onDone: () => void }) {
  const questions = useMemo(() => ids.map((id) => QUESTION_BY_ID[id]).filter(Boolean) as Question[], [ids])
  const [i, setI] = useState(0)
  const [chosen, setChosen] = useState<number | null>(null)
  const [correctCount, setCorrectCount] = useState(0)
  const [openAll, setOpenAll] = useState(false)
  const [remaining, setRemaining] = useState(72)
  const shownAt = useRef(Date.now())

  const q = questions[i]

  // The timer is deliberately simple: it advances the question when it runs
  // out rather than ending the set, because the exam does not stop either.
  useMemo(() => {
    if (!timed) return
    const t = window.setInterval(() => setRemaining((r) => Math.max(0, r - 1)), 1000)
    return () => window.clearInterval(t)
  }, [timed, i])

  if (!q) return <p className="dim">No questions in this set.</p>
  const answered = chosen !== null
  const isCorrect = chosen === q.answer
  const topic = TOPIC_BY_ID[q.topicId]

  function choose(idx: number) {
    if (answered) return
    const ms = Date.now() - shownAt.current
    const attempt = attemptFrom(q!.id, idx as 0 | 1 | 2 | 3, ms, timed ? 'mock' : 'practice')
    if (!attempt) return
    setChosen(idx)
    if (attempt.correct) setCorrectCount((c) => c + 1)
    track({
      name: 'mcq_attempted',
      props: {
        mcq_id: q!.id, topic_id: q!.topicId, paper: topic?.subject ?? '', difficulty: q!.difficulty,
        is_correct: attempt.correct, ms_spent: ms, is_revision: false,
      },
    })
    dispatch({ type: 'recordAttempt', attempt, recall: !attempt.correct ? 'forgot' : ms < 25_000 ? 'easy' : 'hard' })
  }

  function next() {
    if (i + 1 >= questions.length) {
      track({
        name: 'mcq_set_completed',
        props: { attempted: questions.length, correct: correctCount, accuracy: correctCount / questions.length },
      })
      onDone()
      return
    }
    setI(i + 1); setChosen(null); setOpenAll(false); setRemaining(72); shownAt.current = Date.now()
  }

  return (
    <Region
      title={topic?.name ?? 'Practice'}
      note={`${q.difficulty} · authored for this product, not a verified past paper`}
      aside={
        <span className="inline" style={{ gap: 14 }}>
          {timed && <span className="timer" data-low={remaining <= 15}>{remaining}s</span>}
          <span className="num faint" style={{ fontSize: 13 }}>{i + 1}/{questions.length}</span>
        </span>
      }
    >
      <div style={{ margin: '16px 0 24px' }}>
        <Gauge value={i + (answered ? 1 : 0)} max={questions.length} />
      </div>

      <p className="stem">{q.stem}</p>

      <div className="options">
        {q.options.map((opt, idx) => (
          <button
            key={idx} className="option" disabled={answered}
            data-state={!answered ? undefined : idx === q.answer ? 'correct' : idx === chosen ? 'wrong' : 'muted'}
            onClick={() => choose(idx)}
          >
            <span className="option-letter">{LETTERS[idx]}</span>
            <span className="option-text">{opt}</span>
          </button>
        ))}
      </div>

      {answered && (
        <div className="written" style={{ marginTop: 28 }}>
          <div className="between">
            <h3 style={{ color: isCorrect ? 'var(--green-pen)' : 'var(--red-pen)' }}>
              {isCorrect ? 'Right' : `You picked ${LETTERS[chosen!]}. The answer is ${LETTERS[q.answer]}.`}
            </h3>
            <span className="xsmall faint num">{((Date.now() - shownAt.current) / 1000).toFixed(0)}s</span>
          </div>

          <p className="prose-sm dim" style={{ marginTop: 10 }}>{q.explanation}</p>

          {!isCorrect && q.distractors[chosen!] && (
            <Annotation><strong>Why {LETTERS[chosen!]} pulled you in.</strong> {q.distractors[chosen!]}</Annotation>
          )}

          {!openAll ? (
            <button className="btn btn-quiet btn-sm" style={{ marginTop: 10 }} onClick={() => setOpenAll(true)}>
              Why the others are wrong
            </button>
          ) : (
            <div className="stack-s written" style={{ marginTop: 14 }}>
              {q.distractors.map((d, idx) => d && idx !== chosen ? (
                <p key={idx} className="prose-sm dim" style={{ margin: 0 }}>
                  <strong style={{ color: 'var(--ink)', fontWeight: 600 }}>{LETTERS[idx]}.</strong> {d}
                </p>
              ) : null)}
            </div>
          )}

          <div className="inline" style={{ marginTop: 26, gap: 10, flexWrap: 'wrap' }}>
            <button className="btn btn-ink btn-lg" onClick={next}>
              {i + 1 >= questions.length ? 'Finish the set' : 'Next question'}
            </button>
            {isCorrect ? <Tag tone="green">Scheduled further out</Tag> : <Tag tone="red">Back in revision tomorrow</Tag>}
          </div>
        </div>
      )}
    </Region>
  )
}

export type { Attempt }
