import type { ReactNode } from 'react'

/**
 * A titled region of the sheet. The rule beneath the title is the structural
 * device that replaces a card border — it separates without boxing, which is
 * what ruled paper does.
 */
export function Region({
  title,
  note,
  aside,
  children,
}: {
  title: string
  note?: string
  aside?: ReactNode
  children: ReactNode
}) {
  return (
    <section className="region">
      <div className="region-head">
        <div>
          <h2>{title}</h2>
          {note && <p>{note}</p>}
        </div>
        {aside}
      </div>
      {children}
    </section>
  )
}

export function Tag({
  children,
  tone,
}: {
  children: ReactNode
  tone?: 'red' | 'green' | 'amber' | 'blue'
}) {
  return <span className={`tag ${tone ? `tag-${tone}` : ''}`.trim()}>{children}</span>
}

export function Gauge({ value, max, tone }: { value: number; max: number; tone?: 'red' | 'green' | 'amber' }) {
  const pct = max === 0 ? 0 : Math.max(0, Math.min(100, (value / max) * 100))
  return (
    <div
      className={`gauge ${tone ? `gauge-${tone}` : ''}`.trim()}
      role="progressbar"
      aria-valuenow={Math.round(pct)}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <span style={{ width: `${pct}%` }} />
    </div>
  )
}

export function Vital({ n, label, note }: { n: ReactNode; label: string; note?: string }) {
  return (
    <div className="vital">
      <div className="vital-n">{n}</div>
      <div className="vital-label">{label}</div>
      {note && <div className="vital-note">{note}</div>}
    </div>
  )
}

/** An examiner's note: set against a red rule, in the reading face. */
export function Annotation({ children, pen = 'red' }: { children: ReactNode; pen?: 'red' | 'blue' }) {
  return <div className={`annotation ${pen === 'blue' ? 'annotation-blue' : ''}`.trim()}>{children}</div>
}

export function Empty({ title, body, action }: { title: string; body: string; action?: ReactNode }) {
  return (
    <div className="empty">
      <h2>{title}</h2>
      <p>{body}</p>
      {action && <div style={{ marginTop: 18 }}>{action}</div>}
    </div>
  )
}

/** Days worked, as a sheet of marks. */
export function Heatmap({ dates, weeks = 16 }: { dates: string[]; weeks?: number }) {
  const set = new Set(dates)
  const cells: Array<{ date: string; on: boolean }> = []
  const today = new Date()
  const start = new Date(today)
  start.setDate(start.getDate() - (weeks * 7 - 1))
  start.setDate(start.getDate() - start.getDay())
  for (const d = new Date(start); d <= today; d.setDate(d.getDate() + 1)) {
    const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
    cells.push({ date: iso, on: set.has(iso) })
  }
  return (
    <div className="heatmap" role="img" aria-label={`Worked on ${dates.length} days in the last ${weeks} weeks`}>
      {cells.map((c) => (
        <div key={c.date} className="heat-cell" data-on={c.on} title={c.on ? `${c.date} — worked` : c.date} />
      ))}
    </div>
  )
}

/**
 * Accuracy by topic, drawn as a ranked list rather than bars.
 *
 * A bar chart of six values is decoration; the learner's question is "which
 * topic is worst and by how much", and an ordered list with the figure set
 * against a hairline answers it in less space and more precisely.
 */
export function RankedAccuracy({ rows }: { rows: Array<{ label: string; value: number; n: number }> }) {
  return (
    <div className="row-list">
      {rows.map((r) => {
        const pct = Math.round(r.value * 100)
        const tone = r.value >= 0.6 ? 'green' : r.value >= 0.4 ? 'amber' : 'red'
        return (
          <div key={r.label} style={{ padding: '13px 0', borderBottom: '1px solid var(--rule)' }}>
            <div className="between" style={{ marginBottom: 6 }}>
              <span style={{ fontSize: 14.5 }}>{r.label}</span>
              <span
                className="num"
                style={{ fontSize: 14.5, fontWeight: 500, color: `var(--${tone}-pen)` }}
              >
                {pct}%
              </span>
            </div>
            <Gauge value={r.value} max={1} tone={tone} />
            <div className="xsmall faint" style={{ marginTop: 5 }}>
              {r.n} attempted
            </div>
          </div>
        )
      })}
    </div>
  )
}
