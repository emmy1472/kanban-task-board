import { useEffect, useRef, useState, type FormEvent } from 'react'
import type { Priority, Task } from './kanban'

interface Props {
  task: Task | null
  onSave: (data: { title: string; description: string; priority: Priority }) => void
  onDelete?: () => void
  onClose: () => void
}

export function TaskDialog({ task, onSave, onDelete, onClose }: Props) {
  const [title, setTitle] = useState(task?.title ?? '')
  const [description, setDescription] = useState(task?.description ?? '')
  const [priority, setPriority] = useState<Priority>(task?.priority ?? 'medium')
  const ref = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    ref.current?.showModal()
  }, [])

  function submit(e: FormEvent) {
    e.preventDefault()
    if (!title.trim()) return
    onSave({ title: title.trim(), description: description.trim(), priority })
  }

  return (
    <dialog ref={ref} className="dialog" onClose={onClose} onClick={(e) => e.target === ref.current && onClose()}>
      <form onSubmit={submit} className="stack">
        <h2>{task ? 'Edit task' : 'New task'}</h2>
        <label>
          <span>Title</span>
          <input autoFocus required maxLength={200} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="What needs doing?" />
        </label>
        <label>
          <span>Description</span>
          <textarea rows={4} maxLength={2000} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Optional details" />
        </label>
        <label>
          <span>Priority</span>
          <div className="seg">
            {(['low', 'medium', 'high'] as const).map((p) => (
              <button type="button" key={p} className={priority === p ? 'on' : ''} onClick={() => setPriority(p)}>
                {p}
              </button>
            ))}
          </div>
        </label>
        <div className="dialog-actions">
          {onDelete && (
            <button type="button" className="danger" onClick={() => confirm('Delete this task?') && onDelete()}>
              Delete
            </button>
          )}
          <span className="spacer" />
          <button type="button" className="secondary" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="primary">
            {task ? 'Save' : 'Add task'}
          </button>
        </div>
      </form>
    </dialog>
  )
}
