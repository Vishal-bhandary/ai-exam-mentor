import { useEffect, useRef, useState } from 'react'
import type { ScreenProps } from '../App'
import { IconClip, IconSend, IconSpark } from '../components/icons'
import { TOPIC_BY_ID } from '../data/curriculum'
import { QUESTION_BY_ID } from '../data/questions'
import { track } from '../lib/analytics'
import {
  SUGGESTED_PROMPTS, respond, type Action as MentorAction, type Block, type MentorReply,
} from '../lib/mentor'
import { hasLiveEngine } from '../lib/evaluator'
import { makeLibraryItem } from '../lib/reducer'
import { mentorContext, vitals } from '../lib/session'
import { Annotation, Region, Ring, Tag } from '../components/ui'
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

const PROMPT_ICON = ['📘', '⚖️', '🧭', '📝', '🎯', '💡', '🔁', '📊']

export function Mentor({ state, dispatch, nav }: ScreenProps) {
  const [draft, setDraft] = useState('')
  const [turns, setTurns] = useState<ChatTurn[]>([])
  const [convId, setConvId] = useState(() => `c-${Date.now()}`)
  const [level, setLevel] = useState<ExplanationLevel>(state.profile?.explanationLevel ?? 'standard')
  const endRef = useRef<HTMLDivElement>(null)

  useEffect(() => { endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' }) }, [turns.length])

  const ctx = mentorContext(state)
  const v = vitals(state)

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

  // Spec §5: a "next focus" is only shown once there is enough of a record to
  // justify one. Three attempts is the floor — below that a single unlucky
  // guess would name the topic, and the rail would be asserting, not measuring.
  const weakest = Object.entries(ctx.topicAccuracy)
    .filter(([, a]) => a.n >= 3)
    .sort((a, b) => a[1].acc - b[1].acc)[0]
  const weakestTopic = weakest ? TOPIC_BY_ID[weakest[0]] : undefined

  return (
    <div className="mentor-grid">
      {/* ------------------------------------------------ conversation list */}
      <aside className="history-col">
        <div className="card" style={{ padding: 12 }}>
          <div className="sec-head" style={{ padding: '4px 6px 8px', marginBottom: 0 }}>
            <h3>Your mentor history</h3>
          </div>
          {state.conversations.length === 0 ? (
            <p className="xs faint" style={{ padding: '0 6px 6px' }}>
              Nothing saved yet. Ask something and it will appear here.
            </p>
          ) : (
            state.conversations.slice(0, 12).map((c) => (
              <button
                key={c.id}
                className="history-item"
                aria-current={c.id === convId ? 'true' : undefined}
                onClick={() => { setTurns(c.turns); setConvId(c.id) }}
              >
                <span className="history-ico" aria-hidden="true">💬</span>
                <span className="grow">
                  <span className="history-t">{c.title}</span>
                  <span className="history-s">
                    {new Date(c.startedAt).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })}
                    {' · '}
                    {c.turns.filter((t) => t.role === 'student').length} asked
                  </span>
                </span>
              </button>
            ))
          )}
          {turns.length > 0 && (
            <button
              className="btn btn-sm btn-block"
              style={{ marginTop: 10 }}
              onClick={() => { setTurns([]); setConvId(`c-${Date.now()}`) }}
            >
              New conversation
            </button>
          )}
        </div>
      </aside>

      {/* ------------------------------------------------------------- chat */}
      <div className="chat-col">
        <div className="chat-card">
          <div className="chat-head">
            <div className="bot-ava" aria-hidden="true">🤖</div>
            <div className="grow">
              <h2>AI Mentor</h2>
              <div className="chat-sub">Grounded in 20 topics · cites what it used</div>
            </div>
            <div className="chips">
              {(['beginner', 'standard', 'advanced'] as const).map((l) => (
                <button
                  key={l} className="chip btn-sm" aria-pressed={level === l}
                  onClick={() => { setLevel(l); dispatch({ type: 'setExplanationLevel', level: l }) }}
                >
                  {l === 'beginner' ? 'Simply' : l === 'standard' ? 'Standard' : 'In depth'}
                </button>
              ))}
            </div>
          </div>

          <div className="chat-body">
            {turns.length === 0 && (
              <div className="in">
                <div className="msg">
                  <div className="msg-ava msg-ava-bot" aria-hidden="true">🤖</div>
                  <div className="bubble bubble-bot">
                    <p>
                      Hello{state.profile ? `, ${state.profile.name.split(' ')[0]}` : ''}. I answer
                      from twenty topics written up in this product, and I show you the sources
                      behind every answer.
                    </p>
                    <p style={{ marginBottom: 0 }}>
                      Ask me something outside those twenty and I will say I do not know rather
                      than improvise. On articles, dates and figures a confident guess is worse
                      than an admitted gap.
                    </p>
                  </div>
                </div>

                <div className="chips chips-indent" style={{ marginBottom: 22 }}>
                  {SUGGESTED_PROMPTS.map((p, i) => (
                    <button key={p} className="chip" onClick={() => ask(p)}>
                      <span aria-hidden="true">{PROMPT_ICON[i % PROMPT_ICON.length]}</span>
                      {p}
                    </button>
                  ))}
                </div>

                <div className="chips-indent">
                  <Annotation pen="blue">
                    <strong>Why this is not a chat box with a model behind it.</strong> Each answer
                    is assembled from a retrieved entry in the knowledge base, so the mentor cannot
                    state a constitutional article that is not in it. The trade is that it only
                    knows twenty topics. For an exam product that is the right trade.
                    {hasLiveEngine() && ' A live engine is configured, and the same retrieval feeds it.'}
                  </Annotation>
                </div>
              </div>
            )}

            {turns.map((t, i) =>
              t.role === 'student' ? (
                <div className="msg msg-user" key={i}>
                  <div className="msg-ava msg-ava-user" aria-hidden="true">
                    {state.profile?.name.slice(0, 1).toUpperCase() ?? 'Y'}
                  </div>
                  <div className="bubble bubble-user">{t.text}</div>
                </div>
              ) : (
                <div className="msg" key={i}>
                  <div className="msg-ava msg-ava-bot" aria-hidden="true">🤖</div>
                  <div className="bubble bubble-bot grow">
                    <MentorTurn json={t.replyJson!} onAction={runAction} nav={nav} />
                  </div>
                </div>
              ),
            )}
            <div ref={endRef} />
          </div>

          <div className="chat-foot">
            <div className="composer">
              <button className="icon-btn" style={{ border: 0, boxShadow: 'none', width: 32, height: 32 }} aria-label="Attach a file (not available in this build)" disabled>
                <IconClip />
              </button>
              <textarea
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); ask(draft) } }}
                placeholder="Ask about a topic, or say what you are stuck on…"
                aria-label="Ask your mentor"
                rows={1}
              />
              <button className="send" disabled={!draft.trim()} onClick={() => ask(draft)} aria-label="Send">
                <IconSend />
              </button>
            </div>
            <p className="xs faint" style={{ textAlign: 'center', marginTop: 10, marginBottom: 0 }}>
              Grounded retrieval over 20 topics · every answer cites its sources
            </p>
          </div>
        </div>
      </div>

      {/* -------------------------------------------------------- right rail */}
      <aside className="rail-col">
        <div className="rail">
          <div className="rail-card rail-hero">
            <div className="rail-emoji" aria-hidden="true">{v.attempted >= 20 ? '🎉' : '🌱'}</div>
            <div className="rail-t">
              {v.attempted === 0 ? 'Nothing measured yet' : v.accuracy >= 0.6 ? "You're on track" : 'Room to climb'}
            </div>
            <div className="rail-s">
              {v.attempted === 0
                ? 'Attempt a few questions and this fills in.'
                : `${v.attempted} questions attempted, ${state.streak.current}-day streak.`}
            </div>
          </div>

          <div className="rail-card" style={{ textAlign: 'center' }}>
            <Ring
              value={v.accuracy}
              label={v.attempted === 0 ? 'no data' : 'accuracy'}
              tone={v.accuracy >= 0.6 ? 'green' : v.accuracy >= 0.4 ? 'amber' : 'red'}
            />
            <p className="xs faint" style={{ marginTop: 12, marginBottom: 0 }}>
              {v.attempted === 0
                ? 'Computed from attempts, so it stays at zero until you make some.'
                : `Across ${v.attempted} attempts. Not a prediction of your rank.`}
            </p>
          </div>

          <div className="rail-card">
            <div className="row" style={{ gap: 9, marginBottom: 10 }}>
              <span className="stat-ico a" aria-hidden="true"><IconSpark /></span>
              <h3>Next focus</h3>
            </div>
            {weakestTopic ? (
              <>
                <div className="item-t">{weakestTopic.name}</div>
                <div className="item-s" style={{ marginBottom: 10 }}>
                  {Math.round(weakest![1].acc * 100)}% over {weakest![1].n} attempts
                </div>
                <button className="btn btn-primary btn-sm btn-block" onClick={() => ask(`Explain ${weakestTopic.name}`)}>
                  Ask about it
                </button>
              </>
            ) : (
              <p className="xs faint" style={{ marginBottom: 0 }}>
                Attempt at least three questions in a topic and the weakest one appears here. No
                guesses before then.
              </p>
            )}
          </div>

          <div className="rail-card quote">
            <div className="quote-t">“The expert in anything was once a beginner.”</div>
            <div className="quote-a">— Helen Hayes</div>
          </div>
        </div>
      </aside>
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
    <div>
      {reply.blocks.map((b, i) => <BlockView key={i} block={b} nav={nav} />)}

      {reply.actions.length > 0 && (
        <div className="acts">
          {reply.actions.map((a) => (
            <button key={a.label} className="chip" onClick={() => onAction(a, reply)}>{a.label}</button>
          ))}
        </div>
      )}

      <div className="trace">
        {reply.grounded ? 'answered from' : 'not answered'}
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
      return <p>{block.text}</p>

    case 'groups':
      return (
        <>
          {block.groups.map((g, gi) => (
            <div className="inset" key={g.heading}>
              <div className="inset-head">
                <span className="inset-ico" aria-hidden="true">📌</span>
                <span className="inset-t">{g.heading}</span>
                {/* One badge, on the first group only — repeating it on every
                    group turns a signal into wallpaper. */}
                {gi === 0 && <Tag tone="primary">Quick overview</Tag>}
              </div>
              <ul>{g.items.map((i) => <li key={i}>{i}</li>)}</ul>
            </div>
          ))}
        </>
      )

    case 'compare':
      return (
        <table className="cmp">
          <thead><tr><th>{block.left}</th><th>{block.right}</th></tr></thead>
          <tbody>{block.rows.map((r, i) => <tr key={i}><td>{r[0]}</td><td>{r[1]}</td></tr>)}</tbody>
        </table>
      )

    case 'list':
      return (
        <div className="inset">
          <div className="inset-head">
            <span className="inset-ico" aria-hidden="true">🧭</span>
            <span className="inset-t">{block.title}</span>
          </div>
          <ul>{block.items.map((i) => <li key={i}>{i}</li>)}</ul>
        </div>
      )

    case 'questions':
      return (
        <div className="inset">
          <div className="inset-head">
            <span className="inset-ico" aria-hidden="true">🎯</span>
            <span className="inset-t">Try these</span>
          </div>
          {block.questionIds.map((id) => {
            const q = QUESTION_BY_ID[id]
            if (!q) return null
            return (
              <div key={id} style={{ padding: '8px 0', borderBottom: '1px solid var(--line)' }}>
                <div style={{ fontSize: 13.5, lineHeight: 1.55 }}>{q.stem.split('\n')[0]}</div>
                <div className="xs faint" style={{ marginTop: 3 }}>{q.difficulty}</div>
              </div>
            )
          })}
          <p className="xs faint" style={{ marginTop: 9 }}>{block.note}</p>
          <button
            className="btn btn-primary btn-sm"
            onClick={() => nav.go('practice', QUESTION_BY_ID[block.questionIds[0]!]?.topicId)}
          >
            Attempt these
          </button>
        </div>
      )

    case 'caution':
      return <Annotation>{block.text}</Annotation>

    case 'sources':
      return (
        <div className="srcs">
          <div className="srcs-l">ANSWERED FROM, AND WORTH VERIFYING AGAINST</div>
          {block.sources.map((s) => <div className="src" key={s.title}>· {s.title}</div>)}
        </div>
      )
  }
}

export { Region, Tag }
