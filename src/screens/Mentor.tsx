import { useEffect, useRef, useState } from 'react'
import type { ScreenProps } from '../App'
import { TOPIC_BY_ID } from '../data/curriculum'
import { QUESTION_BY_ID } from '../data/questions'
import { track } from '../lib/analytics'
import {
  SUGGESTED_PROMPTS, respond, type Action as MentorAction, type Block, type MentorReply,
} from '../lib/mentor'
import { hasLiveEngine } from '../lib/evaluator'
import { makeLibraryItem } from '../lib/reducer'
import { mentorContext } from '../lib/session'
import { Annotation, Region, Tag } from '../components/ui'
import type { ChatTurn, Conversation, ExplanationLevel } from '../types'

// ---------------------------------------------------------------------------
// The AI Mentor (spec §6).
//
// Deliberately not a bare chat window. Every reply carries: what it retrieved,
// the sources behind it, and the next actions that make sense given the
// intent. The trace line under each answer is not a debugging artefact — it is
// the product telling a student where the answer came from, which is the only
// basis on which a student should trust it.
// ---------------------------------------------------------------------------

export function Mentor({ state, dispatch, nav }: ScreenProps) {
  const [draft, setDraft] = useState('')
  const [turns, setTurns] = useState<ChatTurn[]>([])
  const [convId] = useState(() => `c-${Date.now()}`)
  const [level, setLevel] = useState<ExplanationLevel>(state.profile?.explanationLevel ?? 'standard')
  const endRef = useRef<HTMLDivElement>(null)

  useEffect(() => { endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' }) }, [turns.length])

  const ctx = mentorContext(state)

  function ask(text: string, levelOverride?: ExplanationLevel) {
    const q = text.trim()
    if (!q) return
    const reply = respond(q, ctx, levelOverride ?? level)
    track({
      name: 'mentor_message_sent',
      props: {
        conversation_id: convId,
        intent: reply.intent,
        topic_id: reply.topicId ?? '',
        grounded: reply.grounded,
        chars: q.length,
      },
    })
    if (!reply.grounded) track({ name: 'mentor_ungrounded', props: { chars: q.length } })

    const next: ChatTurn[] = [
      ...turns,
      { role: 'student', text: q, at: new Date().toISOString() },
      { role: 'mentor', text: '', replyJson: JSON.stringify(reply), at: new Date().toISOString() },
    ]
    setTurns(next)
    setDraft('')

    const conversation: Conversation = {
      id: convId,
      title: next.find((t) => t.role === 'student')?.text.slice(0, 60) ?? 'Conversation',
      turns: next,
      startedAt: next[0]?.at ?? new Date().toISOString(),
    }
    dispatch({ type: 'upsertConversation', conversation })
  }

  function runAction(a: MentorAction, reply: MentorReply) {
    track({ name: 'mentor_action_taken', props: { action_kind: a.kind, topic_id: a.topicId ?? '', intent: reply.intent } })
    switch (a.kind) {
      case 'ask':
        if (a.payload) ask(a.payload)
        break
      case 'explain-level':
        if (a.level) { setLevel(a.level); if (a.topicId) ask(`Explain ${TOPIC_BY_ID[a.topicId]?.name}`, a.level) }
        break
      case 'practice':
        nav.go('practice', a.topicId)
        break
      case 'schedule-revision':
        if (a.topicId) dispatch({ type: 'scheduleRevision', topicId: a.topicId })
        break
      case 'save-note': {
        if (!a.topicId) break
        const t = TOPIC_BY_ID[a.topicId]
        const text = reply.blocks.filter((b) => b.kind === 'text').map((b) => (b as { text: string }).text).join('\n\n')
        dispatch({
          type: 'saveToLibrary',
          item: makeLibraryItem('note', a.topicId, t?.name ?? a.topicId, text, [t?.subject ?? '']),
        })
        break
      }
      case 'open-topic':
        if (a.payload === 'plan') nav.go('plan')
        else if (a.payload === 'revision') nav.go('revision')
        else if (a.topicId) nav.go('learn', a.topicId)
        break
    }
  }

  return (
    <div className="chat">
      <div className="page-head">
        <h1>Your mentor</h1>
        <p>
          It answers from twenty topics written up in this product and cites what it used. Ask it
          something outside that and it will tell you it does not know rather than improvise — on
          articles, dates and figures a confident guess is worse than an admitted gap.
        </p>
      </div>

      <div className="region chat-scroll">
        {turns.length === 0 && (
          <>
            <div className="chips">
              {SUGGESTED_PROMPTS.map((p) => (
                <button key={p} className="chip-btn" onClick={() => ask(p)}>{p}</button>
              ))}
            </div>
            {state.conversations.length > 0 && (
              <div style={{ marginTop: 26 }}>
                <h3>Earlier</h3>
                <div className="row-list" style={{ marginTop: 8 }}>
                  {state.conversations.slice(0, 6).map((c) => (
                    <button key={c.id} className="entry" onClick={() => setTurns(c.turns)}>
                      <span className="entry-glyph" aria-hidden="true">¶</span>
                      <span>
                        <span className="entry-title">{c.title}</span>
                        <span className="entry-sub">{new Date(c.startedAt).toLocaleString()}</span>
                      </span>
                      <span className="entry-meta">{c.turns.filter((t) => t.role === 'student').length} asked</span>
                    </button>
                  ))}
                </div>
              </div>
            )}
            <Annotation pen="blue">
              <strong>Why this is not a chat box with a model behind it.</strong> Each answer is
              assembled from a retrieved entry in the knowledge base, so the mentor cannot state a
              constitutional article that is not in it. The trade is that it only knows twenty
              topics. That is the right trade for an exam product.
              {hasLiveEngine() && ' A live engine is configured, and the same retrieval feeds it.'}
            </Annotation>
          </>
        )}

        {turns.map((t, i) => (
          <div key={i} className={`turn turn-${t.role}`}>
            <div className="turn-who">{t.role === 'student' ? 'You' : 'Mentor'}</div>
            <div className="turn-body">
              {t.role === 'student' ? t.text : <MentorTurn json={t.replyJson!} onAction={runAction} nav={nav} />}
            </div>
          </div>
        ))}
        <div ref={endRef} />
      </div>

      <div className="region composer">
        <div className="composer-row">
          <textarea
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); ask(draft) } }}
            placeholder="Ask about a topic, or say what you are stuck on"
            aria-label="Ask your mentor"
          />
          <button className="btn btn-ink" disabled={!draft.trim()} onClick={() => ask(draft)}>Ask</button>
        </div>
        <div className="between" style={{ marginTop: 10 }}>
          <div className="choices">
            {(['beginner', 'standard', 'advanced'] as const).map((l) => (
              <button
                key={l} className="choice" aria-pressed={level === l}
                onClick={() => { setLevel(l); dispatch({ type: 'setExplanationLevel', level: l }) }}
              >
                {l === 'beginner' ? 'Simply' : l === 'standard' ? 'Standard' : 'In depth'}
              </button>
            ))}
          </div>
          {turns.length > 0 && (
            <button className="btn btn-quiet btn-sm" onClick={() => setTurns([])}>New conversation</button>
          )}
        </div>
      </div>
    </div>
  )
}

function MentorTurn({
  json, onAction, nav,
}: {
  json: string
  onAction: (a: MentorAction, r: MentorReply) => void
  nav: ScreenProps['nav']
}) {
  const reply = JSON.parse(json) as MentorReply
  return (
    <div className="written">
      {reply.blocks.map((b, i) => <BlockView key={i} block={b} nav={nav} />)}

      {reply.actions.length > 0 && (
        <div className="actions">
          {reply.actions.map((a) => (
            <button key={a.label} className="action" onClick={() => onAction(a, reply)}>{a.label}</button>
          ))}
        </div>
      )}

      <div className="trace">
        <span className="trace-label">{reply.grounded ? 'Answered from' : 'Not answered'}</span>
        {' · '}
        {reply.retrieved.join(' · ')}
        {' · intent '}{reply.intent}
      </div>
    </div>
  )
}

function BlockView({ block, nav }: { block: Block; nav: ScreenProps['nav'] }) {
  switch (block.kind) {
    case 'text':
      return <p className="prose-sm" style={{ color: 'var(--ink-soft)', marginBottom: 12 }}>{block.text}</p>

    case 'groups':
      return (
        <div className="mentor-groups">
          {block.groups.map((g) => (
            <div className="mentor-group" key={g.heading}>
              <h4>{g.heading}</h4>
              <ul>{g.items.map((i) => <li key={i}>{i}</li>)}</ul>
            </div>
          ))}
        </div>
      )

    case 'compare':
      return (
        <table className="compare-table">
          <thead><tr><th>{block.left}</th><th>{block.right}</th></tr></thead>
          <tbody>{block.rows.map((r, i) => <tr key={i}><td>{r[0]}</td><td>{r[1]}</td></tr>)}</tbody>
        </table>
      )

    case 'list':
      return (
        <div className="mentor-group" style={{ margin: '14px 0' }}>
          <h4>{block.title}</h4>
          <ul>{block.items.map((i) => <li key={i}>{i}</li>)}</ul>
        </div>
      )

    case 'questions':
      return (
        <div style={{ margin: '14px 0' }}>
          <div className="row-list">
            {block.questionIds.map((id) => {
              const q = QUESTION_BY_ID[id]
              if (!q) return null
              return (
                <div key={id} style={{ padding: '10px 0', borderBottom: '1px solid var(--rule)' }}>
                  <div className="prose-sm" style={{ color: 'var(--ink)' }}>{q.stem.split('\n')[0]}</div>
                  <div className="xsmall faint" style={{ marginTop: 3 }}>{q.difficulty}</div>
                </div>
              )
            })}
          </div>
          <p className="xsmall faint" style={{ marginTop: 8 }}>{block.note}</p>
          <button className="btn btn-sm" style={{ marginTop: 10 }} onClick={() => nav.go('practice', QUESTION_BY_ID[block.questionIds[0]!]?.topicId)}>
            Attempt these
          </button>
        </div>
      )

    case 'caution':
      return <Annotation>{block.text}</Annotation>

    case 'sources':
      return (
        <div className="sources">
          <div className="sources-label">Answered from, and worth verifying against</div>
          {block.sources.map((s) => <div className="source-item" key={s.title}>{s.title}</div>)}
        </div>
      )
  }
}

export { Region, Tag }
