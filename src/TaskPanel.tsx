import { useEffect, useState } from 'react'
import * as Dialog from '@radix-ui/react-dialog'
import { Trash2, X } from 'lucide-react'
import clsx from 'clsx'
import { COLUMNS, type Priority, type Status, type Task } from './kanban'
import { Button, PriorityMark, relativeDate } from './ui'

interface Props {
  task: Task | null
  onClose: () => void
  onChange: (patch: Partial<Pick<Task, 'title' | 'description' | 'priority' | 'status'>>) => void
  onDelete: () => void
}

/** Side panel for viewing and editing a task. Text fields save when they lose focus. */
export function TaskPanel({ task, onClose, onChange, onDelete }: Props) {
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [confirming, setConfirming] = useState(false)

  useEffect(() => {
    setTitle(task?.title ?? '')
    setDescription(task?.description ?? '')
    setConfirming(false)
  }, [task?.id]) // eslint-disable-line react-hooks/exhaustive-deps

  function commitText() {
    if (!task) return
    const t = title.trim()
    const patch: Parameters<typeof onChange>[0] = {}
    if (t && t !== task.title) patch.title = t
    if (description.trim() !== task.description) patch.description = description.trim()
    if (Object.keys(patch).length) onChange(patch)
    if (!t) setTitle(task.title)
  }

  return (
    <Dialog.Root open={!!task} onOpenChange={(o) => !o && (commitText(), onClose())}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-ink/25 backdrop-blur-[1px]" />
        <Dialog.Content
          aria-describedby={undefined}
          className="panel-in fixed inset-y-0 right-0 z-50 flex w-full max-w-[460px] flex-col border-l border-ink bg-sheet shadow-2xl outline-none"
        >
          {task && (
            <>
              <div className="flex items-center justify-between border-b border-rule px-6 py-3">
                <span className="font-mono text-[11px] tracking-[0.12em] text-mute">
                  TASK · CREATED {relativeDate(task.created_at).toUpperCase()}
                </span>
                <Dialog.Close asChild>
                  <Button variant="quiet" className="h-8 w-8 px-0" aria-label="Close">
                    <X size={16} />
                  </Button>
                </Dialog.Close>
              </div>

              <div className="flex-1 space-y-7 overflow-y-auto px-6 py-6">
                <Dialog.Title asChild>
                  <textarea
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    onBlur={commitText}
                    rows={2}
                    maxLength={200}
                    aria-label="Title"
                    className="w-full resize-none bg-transparent font-display text-[32px] leading-[1.1] outline-none"
                  />
                </Dialog.Title>

                <Field label="Status">
                  <div className="grid grid-cols-3 border border-rule">
                    {COLUMNS.map((c) => (
                      <button
                        key={c.id}
                        onClick={() => onChange({ status: c.id as Status })}
                        className={clsx(
                          'h-9 border-r border-rule text-[12.5px] last:border-r-0 transition-colors',
                          task.status === c.id ? 'bg-ink text-sheet' : 'text-ink-2 hover:bg-rule-2',
                        )}
                      >
                        {c.title}
                      </button>
                    ))}
                  </div>
                </Field>

                <Field label="Priority">
                  <div className="flex gap-2">
                    {(['low', 'medium', 'high'] as Priority[]).map((p) => (
                      <button
                        key={p}
                        onClick={() => onChange({ priority: p })}
                        className={clsx(
                          'flex h-9 flex-1 items-center justify-center rounded-md border transition-colors',
                          task.priority === p ? 'border-ink bg-paper' : 'border-rule hover:border-ink-2',
                        )}
                      >
                        <PriorityMark value={p} withLabel />
                      </button>
                    ))}
                  </div>
                </Field>

                <Field label="Notes">
                  <textarea
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    onBlur={commitText}
                    rows={7}
                    maxLength={2000}
                    placeholder="Add context, links or acceptance criteria…"
                    className="w-full resize-y rounded-md border border-rule bg-paper/50 p-3 text-[14px] leading-relaxed outline-none placeholder:text-mute focus:border-ink-2"
                  />
                </Field>
              </div>

              <div className="flex items-center justify-between border-t border-rule px-6 py-3">
                {confirming ? (
                  <div className="flex items-center gap-2 text-[13px]">
                    Delete this task?
                    <Button variant="danger" onClick={onDelete}>
                      Delete
                    </Button>
                    <Button variant="quiet" onClick={() => setConfirming(false)}>
                      Keep
                    </Button>
                  </div>
                ) : (
                  <Button variant="danger" onClick={() => setConfirming(true)}>
                    <Trash2 size={15} /> Delete
                  </Button>
                )}
                <span className="font-mono text-[10.5px] text-mute">changes save automatically</span>
              </div>
            </>
          )}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <div className="mb-2 font-mono text-[10.5px] tracking-[0.14em] text-mute">{label.toUpperCase()}</div>
      {children}
    </div>
  )
}
