
// ---------------------------------------------------------------------------
// Event taxonomy.
//
// Rules this file enforces, so they cannot drift:
//   1. Every event name is `object_action`, snake_case, past tense.
//   2. Every event is declared here with its property shape. There is no
//      `capture(someString)` anywhere else in the codebase.
//   3. Property names are snake_case and stable. Renaming one is a breaking
//      change to the queries in the `mentor-analytics` repo.
//   4. No personally identifying information. `distinct_id` is a random v4
//      UUID minted on first open; the learner's name never leaves the device.
//
// The companion repo `mentor-analytics` reads this file as the source of truth
// for its funnel and retention SQL.
// ---------------------------------------------------------------------------

export type AnalyticsEvent =
  // --- acquisition & activation
  | { name: 'app_opened'; props: { is_first_open: boolean; days_since_signup: number } }
  | { name: 'onboarding_started'; props: Record<string, never> }
  | { name: 'onboarding_step_completed'; props: { step: string; step_index: number; ms_on_step: number } }
  | { name: 'onboarding_abandoned'; props: { last_step: string; step_index: number } }
  | {
      name: 'onboarding_completed'
      props: { attempt_year: number; daily_minutes: number; stage: string; weak_paper_count: number }
    }
  // --- core loop
  | { name: 'plan_generated'; props: { date: string; task_count: number; est_minutes: number } }
  | { name: 'task_started'; props: { task_id: string; kind: string; topic_id: string } }
  | { name: 'task_completed'; props: { task_id: string; kind: string; topic_id: string; ms_spent: number } }
  | {
      name: 'mcq_attempted'
      props: {
        mcq_id: string
        topic_id: string
        paper: string
        difficulty: string
        is_correct: boolean
        ms_spent: number
        is_revision: boolean
      }
    }
  | { name: 'mcq_set_completed'; props: { attempted: number; correct: number; accuracy: number } }
  | { name: 'mcq_explanation_expanded'; props: { mcq_id: string; was_correct: boolean } }
  // --- the flagship surface: Mains answer evaluation
  | { name: 'mains_answer_started'; props: { question_id: string; paper: string; marks: number } }
  | {
      name: 'mains_answer_abandoned'
      props: { question_id: string; word_count: number; ms_spent: number }
    }
  | {
      name: 'mains_answer_submitted'
      props: { question_id: string; paper: string; word_count: number; ms_spent: number; within_word_limit: boolean }
    }
  | {
      name: 'mains_evaluation_received'
      props: {
        question_id: string
        paper: string
        total_awarded: number
        total_max: number
        percentage: number
        engine: string
        latency_ms: number
      }
    }
  | { name: 'model_answer_viewed'; props: { question_id: string; after_submission: boolean } }
  // --- consistency & retention
  | { name: 'day_completed'; props: { date: string; tasks_completed: number; tasks_total: number } }
  | { name: 'streak_extended'; props: { streak_length: number } }
  | { name: 'streak_broken'; props: { previous_length: number; days_missed: number } }
  | { name: 'revision_due_shown'; props: { due_count: number } }
  | { name: 'revision_session_completed'; props: { item_count: number; recalled: number } }
  // --- monetisation
  | { name: 'paywall_viewed'; props: { trigger: string; day_index: number } }
  | { name: 'plan_upgrade_clicked'; props: { plan: string; trigger: string } }
  // --- navigation and demo
  | { name: 'screen_viewed'; props: { screen: string; arg: string } }
  | { name: 'persona_loaded'; props: { persona_id: string } }
  | { name: 'persona_cleared'; props: Record<string, never> }
  // --- the mentor (spec §26)
  | {
      name: 'mentor_message_sent'
      props: { conversation_id: string; intent: string; topic_id: string; grounded: boolean; chars: number }
    }
  | { name: 'mentor_action_taken'; props: { action_kind: string; topic_id: string; intent: string } }
  | { name: 'mentor_ungrounded'; props: { chars: number } }
  | { name: 'explanation_level_changed'; props: { level: string } }
  // --- study plan
  | { name: 'study_plan_task_completed'; props: { task_id: string; kind: string; topic_id: string; est_minutes: number } }
  | {
      name: 'study_plan_task_rescheduled'
      props: { task_id: string; kind: string; from_date: string; to_date: string }
    }
  | { name: 'study_plan_shrunk'; props: { date: string; dropped: number } }
  // --- learning and library
  | { name: 'topic_opened'; props: { topic_id: string; subject: string; stage: string } }
  | { name: 'library_item_saved'; props: { kind: string; topic_id: string } }
  | { name: 'revision_scheduled'; props: { topic_id: string } }
  | { name: 'practice_started'; props: { mode: string; topic_id: string; count: number } }
  // --- diagnostic and mocks
  | { name: 'diagnostic_started'; props: { question_count: number } }
  | { name: 'diagnostic_completed'; props: { score: number; of: number; duration_ms: number } }
  | { name: 'mock_started'; props: { mock_id: string; question_count: number; minutes: number } }
  | { name: 'mock_completed'; props: { mock_id: string; score: number; of: number; duration_ms: number } }
  // --- experiment exposure (PostHog feature-flag convention)
  | { name: '$feature_flag_called'; props: { $feature_flag: string; $feature_flag_response: string } }

export type EventName = AnalyticsEvent['name']

const KEY = import.meta.env.VITE_POSTHOG_KEY as string | undefined
const HOST = (import.meta.env.VITE_POSTHOG_HOST as string | undefined) ?? 'https://us.i.posthog.com'

let ready = false
/** Events captured before init, replayed once PostHog is live. */
const buffer: AnalyticsEvent[] = []
/** Mirror of every event, for the in-app Event Inspector. */
const log: Array<AnalyticsEvent & { at: string }> = []

/**
 * posthog-js is ~150 kB and nothing on the first screen needs it, so it is
 * loaded on demand. Events fired before it arrives go into `buffer` and are
 * replayed, which is what makes this safe — the alternative is dropping the
 * first few events of every session, which is exactly the window that
 * activation analysis depends on.
 */
type PostHog = {
  init: (key: string, opts: Record<string, unknown>) => void
  identify: (id: string) => void
  capture: (name: string, props: Record<string, unknown>) => void
  setPersonProperties: (props: Record<string, unknown>) => void
}
let posthog: PostHog | null = null

export function initAnalytics(distinctId: string): void {
  if (!KEY) {
    // No key configured — the app still runs, and the Event Inspector still
    // shows what *would* have been sent. This is what makes the public demo
    // link work for anyone without handing out a project key.
    console.info('[analytics] no VITE_POSTHOG_KEY — running in local-only mode')
    ready = false
    return
  }
  void import('posthog-js').then((mod) => {
    posthog = mod.default as unknown as PostHog
    posthog.init(KEY, {
      api_host: HOST,
      person_profiles: 'identified_only',
      capture_pageview: false,
      autocapture: false,
      persistence: 'localStorage',
      bootstrap: { distinctID: distinctId },
    })
    posthog.identify(distinctId)
    ready = true
    while (buffer.length) {
      const e = buffer.shift()
      if (e) posthog.capture(e.name, e.props)
    }
  }).catch((err) => {
    console.warn('[analytics] posthog failed to load; continuing without it', err)
  })
}

export function track<E extends AnalyticsEvent>(event: E): void {
  log.push({ ...event, at: new Date().toISOString() })
  if (log.length > 500) log.shift()
  if (!ready || !posthog) {
    buffer.push(event)
    return
  }
  posthog.capture(event.name, event.props)
}

/** Person-level properties. Set once at onboarding, updated on plan change. */
export function setPersonProps(props: Record<string, string | number | boolean>): void {
  if (!ready || !posthog) return
  posthog.setPersonProperties(props)
}

/**
 * Deterministic client-side bucketing.
 *
 * In production this is PostHog's `getFeatureFlag`. For a static demo with no
 * project key we hash the distinct id so that assignment is stable per learner
 * and reproducible in the analysis — the same property a real flag gives you.
 */
export function assignVariant(flag: string, variants: string[]): string {
  const id = getDistinctId()
  let h = 2166136261
  for (const ch of `${flag}:${id}`) {
    h ^= ch.charCodeAt(0)
    h = Math.imul(h, 16777619)
  }
  const idx = Math.abs(h) % variants.length
  const chosen = variants[idx] ?? variants[0]!
  track({ name: '$feature_flag_called', props: { $feature_flag: flag, $feature_flag_response: chosen } })
  return chosen
}

const DISTINCT_ID_KEY = 'mentor.distinct_id'

export function getDistinctId(): string {
  let id = localStorage.getItem(DISTINCT_ID_KEY)
  if (!id) {
    id = crypto.randomUUID()
    localStorage.setItem(DISTINCT_ID_KEY, id)
  }
  return id
}

export function getEventLog(): ReadonlyArray<AnalyticsEvent & { at: string }> {
  return log
}

export function isLiveAnalytics(): boolean {
  return ready
}
