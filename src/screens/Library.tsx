import { useState } from 'react'
import type { ScreenProps } from '../App'
import { TOPIC_BY_ID } from '../data/curriculum'
import { Empty, Region, Tag } from '../components/ui'
import type { LibraryKind } from '../types'

const KINDS: Array<{ id: LibraryKind | 'all'; label: string }> = [
  { id: 'all', label: 'Everything' },
  { id: 'note', label: 'Notes from the mentor' },
  { id: 'summary', label: 'Topic summaries' },
  { id: 'answer', label: 'My answers' },
  { id: 'bookmark', label: 'Bookmarks' },
]

export function Library({ state, dispatch, nav }: ScreenProps) {
  const [kind, setKind] = useState<LibraryKind | 'all'>('all')
  const [open, setOpen] = useState<string | null>(null)
  const items = state.library.filter((i) => kind === 'all' || i.kind === kind)

  if (state.library.length === 0) {
    return (
      <>
        <div className="page-head">
          <h1>My library</h1>
          <p>Anything you save from the mentor, a topic or an answer is kept here.</p>
        </div>
        <Empty
          title="Nothing saved yet"
          body="Ask the mentor something and save the answer, or open a topic and save its summary. Saved items keep their topic, so revision can pull from them later."
          action={<button className="btn btn-primary" onClick={() => nav.go('mentor')}>Ask the mentor something</button>}
        />
      </>
    )
  }

  return (
    <>
      <div className="page-head">
        <h1>My library</h1>
        <p>{state.library.length} saved item{state.library.length === 1 ? '' : 's'}.</p>
      </div>

      <Region title="Saved">
        <div className="chips" style={{ marginTop: 14, marginBottom: 6 }}>
          {KINDS.map((k) => (
            <button key={k.id} className="chip" aria-pressed={kind === k.id} onClick={() => setKind(k.id)}>
              {k.label}
            </button>
          ))}
        </div>

        <div className="list">
          {items.map((item) => {
            const topic = TOPIC_BY_ID[item.topicId]
            const isOpen = open === item.id
            return (
              <div key={item.id} style={{ borderBottom: '1px solid var(--line)', padding: '14px 0' }}>
                <div className="row-b">
                  <button
                    style={{ border: 0, background: 'none', padding: 0, textAlign: 'left', flex: 1 }}
                    onClick={() => setOpen(isOpen ? null : item.id)}
                  >
                    <span className="item-t">{item.title}</span>
                    <span className="item-s">
                      {topic?.name ?? item.topicId} · saved {new Date(item.savedAt).toLocaleDateString()}
                    </span>
                  </button>
                  <span className="row" style={{ gap: 8 }}>
                    <Tag>{item.kind}</Tag>
                    <button className="btn btn-ghost btn-sm" onClick={() => dispatch({ type: 'removeFromLibrary', id: item.id })}>
                      Remove
                    </button>
                  </span>
                </div>
                {isOpen && (
                  <div className="" style={{ marginTop: 14 }}>
                    <div className="muted" style={{ whiteSpace: 'pre-line' }}>{item.body}</div>
                    {topic && (
                      <div className="row" style={{ marginTop: 14, gap: 8 }}>
                        <button className="btn btn-sm" onClick={() => nav.go('learn', topic.id)}>Open the topic</button>
                        <button className="btn btn-sm btn-ghost" onClick={() => dispatch({ type: 'scheduleRevision', topicId: topic.id })}>
                          Schedule for revision
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      </Region>

      <Region title="What this does not do">
        <p className="muted" style={{ marginTop: 12, maxWidth: '62ch' }}>
          There is no PDF upload. Accepting a file means parsing it, storing it and answering
          questions about content nobody has verified, which is the opposite of what the mentor is
          built to do. Until there is a review path for uploaded material, the honest version of
          this feature is not to ship it.
        </p>
      </Region>
    </>
  )
}
