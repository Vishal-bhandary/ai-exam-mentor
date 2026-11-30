import type { ScreenProps } from '../App'
import { PERSONAS } from '../data/personas'
import { SUBJECTS } from '../data/curriculum'
import { QUESTIONS } from '../data/questions'
import { ENTRIES } from '../data/knowledge'
import { isLiveAnalytics } from '../lib/analytics'
import { hasLiveEngine } from '../lib/evaluator'
import { vitals } from '../lib/session'
import { Annotation, Region, Tag } from '../components/ui'

export function Profile({ state, dispatch }: ScreenProps) {
  const p = state.profile
  if (!p) return null
  const v = vitals(state)

  return (
    <>
      <div className="page-head">
        <h1>{p.name}</h1>
        <p>Civil Services {p.examYear} · {p.level} · {p.dailyHours} hours a day</p>
      </div>

      <Region title="Your preparation">
        <div className="criterion">
          <div>
            <div className="criterion-name">How explanations are pitched</div>
            <div className="criterion-desc">The mentor and every topic page follow this.</div>
            <div className="choices" style={{ marginTop: 12 }}>
              {(['beginner', 'standard', 'advanced'] as const).map((l) => (
                <button key={l} className="choice" aria-pressed={p.explanationLevel === l} onClick={() => dispatch({ type: 'setExplanationLevel', level: l })}>
                  {l === 'beginner' ? 'Simply' : l === 'standard' ? 'Standard' : 'In depth'}
                </button>
              ))}
            </div>
          </div>
          <div />
        </div>

        <div className="criterion">
          <div>
            <div className="criterion-name">Daily commitment</div>
            <div className="criterion-desc">Your plan is sized to this. Changing it resizes tomorrow, not today.</div>
            <div className="choices" style={{ marginTop: 12 }}>
              {[3, 4, 5, 6, 7, 8].map((h) => (
                <button key={h} className="choice" aria-pressed={p.dailyHours === h} onClick={() => dispatch({ type: 'updateProfile', patch: { dailyHours: h } })}>
                  {h}h
                </button>
              ))}
            </div>
          </div>
          <div />
        </div>

        <div className="criterion">
          <div>
            <div className="criterion-name">Subjects</div>
            <div className="criterion-desc">Only seeds the first week. After that your accuracy decides.</div>
            <div className="tags" style={{ marginTop: 12 }}>
              {p.strong.map((s) => <Tag key={s} tone="green">{SUBJECTS.find((x) => x.id === s)?.short} — comfortable</Tag>)}
              {p.weak.map((s) => <Tag key={s} tone="red">{SUBJECTS.find((x) => x.id === s)?.short} — difficult</Tag>)}
              {p.strong.length === 0 && p.weak.length === 0 && <span className="small faint">None flagged</span>}
            </div>
          </div>
          <div />
        </div>
      </Region>

      <Region title="What this build actually contains">
        <div className="vitals" style={{ marginTop: 10 }}>
          <div className="vital"><div className="vital-n">{ENTRIES.length}</div><div className="vital-label">Topics written up</div></div>
          <div className="vital"><div className="vital-n">{QUESTIONS.length}</div><div className="vital-label">Practice questions</div></div>
          <div className="vital"><div className="vital-n">{v.attempted}</div><div className="vital-label">Your attempts</div></div>
          <div className="vital"><div className="vital-n">{state.library.length}</div><div className="vital-label">Saved items</div></div>
        </div>
        <Annotation>
          <strong>Read these honestly.</strong> The content was written by a language model against
          the syllabus and spot-checked by hand. It has not been reviewed by a subject expert, no
          question here has been verified against a real past paper, and the offline marker scores
          concept coverage rather than reading your argument. It is enough to exercise the product.
          It is not enough to prepare from.
        </Annotation>
      </Region>

      <Region title="How this is wired">
        <div className="criterion">
          <div>
            <div className="criterion-name">Analytics</div>
            <div className="criterion-desc">
              {isLiveAnalytics()
                ? 'Sending to PostHog. The event stream is in the sidebar.'
                : 'No PostHog key configured, so events are recorded locally only. Open the event stream from the sidebar to read exactly what would be sent.'}
            </div>
          </div>
          <div className="criterion-mark" style={{ fontSize: '0.9rem', color: 'var(--ink-faint)' }}>
            {isLiveAnalytics() ? 'live' : 'local'}
          </div>
        </div>
        <div className="criterion">
          <div>
            <div className="criterion-name">Answer marking</div>
            <div className="criterion-desc">
              {hasLiveEngine()
                ? 'Routed through the Worker in /server, which holds the key server-side.'
                : 'The offline rubric scorer. No Anthropic key reaches the browser, by design.'}
            </div>
          </div>
          <div className="criterion-mark" style={{ fontSize: '0.9rem', color: 'var(--ink-faint)' }}>
            {hasLiveEngine() ? 'Claude' : 'offline'}
          </div>
        </div>
        <div className="criterion">
          <div>
            <div className="criterion-name">Where your data is</div>
            <div className="criterion-desc">
              This browser, and nowhere else. No account, no sync, no server. Clearing site data
              deletes everything, including your attempts and your library.
            </div>
          </div>
          <div />
        </div>
      </Region>

      <Region title="Load someone else's data">
        <p className="prose-sm dim" style={{ marginTop: 12, maxWidth: '62ch' }}>
          Three worked examples. Loading one replaces your state with their seeded attempts and
          study history, and every figure the product shows is then computed from those records.
          The banner says whose data you are looking at for as long as it is loaded.
        </p>
        <div className="stack-s" style={{ marginTop: 16 }}>
          {PERSONAS.filter((x) => x.featured).map((persona) => (
            <button
              key={persona.id} className="pick" aria-pressed={state.personaId === persona.id}
              onClick={() => dispatch({ type: 'loadPersona', personaId: persona.id })}
            >
              <span>
                <span className="pick-title">{persona.name}</span>
                <span className="pick-sub">{persona.challenge}</span>
              </span>
              <span className="tag">{persona.level}</span>
            </button>
          ))}
        </div>
        <button className="btn btn-quiet" style={{ marginTop: 16 }} onClick={() => dispatch({ type: 'reset' })}>
          Clear everything and start empty
        </button>
      </Region>
    </>
  )
}
