import type { SRSCard } from '../types'

// ---------------------------------------------------------------------------
// SM-2 spaced repetition.
//
// Implements the algorithm described in Wozniak & Gorzelanczyk (1994), the
// scheduler behind SuperMemo 2 and, in modified form, Anki. Chosen over a
// fixed Leitner ladder because ease factor adapts per item per learner, which
// matters when question difficulty in the bank is uneven.
//
// Grade scale (0-5 in the original) is collapsed to the three buttons a
// learner will actually use. Mapping is documented per branch.
// ---------------------------------------------------------------------------

export type Recall = 'forgot' | 'hard' | 'easy'

/** Original SM-2 quality scores for the three-button mapping. */
const QUALITY: Record<Recall, number> = {
  forgot: 2, // < 3 ⇒ reset repetitions, relearn
  hard: 3,
  easy: 5,
}

export const MIN_EASE = 1.3

export function newCard(itemId: string, kind: SRSCard['kind'], today: string): SRSCard {
  return {
    itemId,
    kind,
    easeFactor: 2.5,
    intervalDays: 0,
    repetitions: 0,
    dueOn: today,
    lapses: 0,
  }
}

export function review(card: SRSCard, recall: Recall, today: Date): SRSCard {
  const q = QUALITY[recall]
  let { easeFactor, intervalDays, repetitions, lapses } = card

  // EF' = EF + (0.1 - (5-q) * (0.08 + (5-q) * 0.02)), floored at 1.3
  easeFactor = Math.max(MIN_EASE, easeFactor + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02)))

  if (q < 3) {
    // Lapse: the item returns to the start of the ladder and is seen tomorrow.
    repetitions = 0
    intervalDays = 1
    lapses += 1
  } else {
    repetitions += 1
    if (repetitions === 1) intervalDays = 1
    else if (repetitions === 2) intervalDays = 6
    else intervalDays = Math.round(intervalDays * easeFactor)
  }

  const due = new Date(today)
  due.setDate(due.getDate() + intervalDays)

  return { ...card, easeFactor, intervalDays, repetitions, lapses, dueOn: isoDate(due) }
}

export function isDue(card: SRSCard, today: string): boolean {
  return card.dueOn <= today
}

export function dueCards(srs: Record<string, SRSCard>, today: string): SRSCard[] {
  return Object.values(srs)
    .filter((c) => isDue(c, today))
    // Most-lapsed first: the items the learner keeps losing are the ones worth
    // the scarce minutes in a revision block.
    .sort((a, b) => b.lapses - a.lapses || a.dueOn.localeCompare(b.dueOn))
}

export function isoDate(d: Date = new Date()): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

export function daysBetween(a: string, b: string): number {
  const ms = new Date(`${b}T00:00:00`).getTime() - new Date(`${a}T00:00:00`).getTime()
  return Math.round(ms / 86_400_000)
}
