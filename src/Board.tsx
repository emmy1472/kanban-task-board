import { useEffect, useMemo, useState } from 'react'
import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  closestCorners,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
} from '@dnd-kit/core'
import { COLUMNS, column, positionFor, type Priority, type Status, type Task } from './kanban'
import type { TaskStore } from './store'
import { TaskDialog } from './TaskDialog'

interface Props {
  store: TaskStore
  userLabel: string
  onSignOut: (() => void) | null
}

export function Board({ store, userLabel, onSignOut }: Props) {
  const [tasks, setTasks] = useState<Task[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [activeId, setActiveId] = useState<string | null>(null)
  const [editing, setEditing] = useState<Task | null>(null)
  const [adding, setAdding] = useState<Status | null>(null)
  const [query, setQuery] = useState('')

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }), useSensor(KeyboardSensor))

  useEffect(() => {
    store
      .list()
      .then(setTasks)
      .catch((e: Error) => setError(e.message))
      .finally(() => setLoading(false))
  }, [store])

  /** Apply a change locally right away, then persist it; roll back if saving fails. */
  async function mutate(next: Task[], persist: () => Promise<unknown>) {
    const prev = tasks
    setTasks(next)
    try {
      await persist()
    } catch (e) {
      setTasks(prev)
      setError((e as Error).message)
    }
  }

  function onDragStart(e: DragStartEvent) {
    setActiveId(String(e.active.id))
  }

  function onDragEnd(e: DragEndEvent) {
    setActiveId(null)
    if (!e.over) return
    const id = String(e.active.id)
    const overId = String(e.over.id)
    const task = tasks.find((t) => t.id === id)
    if (!task || overId === id) return

    const overTask = tasks.find((t) => t.id === overId)
    const status = (overTask ? overTask.status : overId) as Status
    const position = positionFor(tasks, id, status, overTask ? overTask.id : null)
    if (status === task.status && position === task.position) return

    void mutate(
      tasks.map((t) => (t.id === id ? { ...t, status, position } : t)),
      () => store.update(id, { status, position }),
    )
  }

  async function save(data: { title: string; description: string; priority: Priority }) {
    if (editing) {
      const id = editing.id
      setEditing(null)
      await mutate(
        tasks.map((t) => (t.id === id ? { ...t, ...data } : t)),
        () => store.update(id, data),
      )
    } else if (adding) {
      const status = adding
      setAdding(null)
      try {
        const created = await store.create({ ...data, status, position: positionFor(tasks, '', status, null) })
        setTasks((prev) => [...prev, created])
      } catch (e) {
        setError((e as Error).message)
      }
    }
  }

  async function remove(id: string) {
    setEditing(null)
    await mutate(
      tasks.filter((t) => t.id !== id),
      () => store.remove(id),
    )
  }

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return q ? tasks.filter((t) => (t.title + ' ' + t.description).toLowerCase().includes(q)) : tasks
  }, [tasks, query])

  const active = tasks.find((t) => t.id === activeId) ?? null
  const done = tasks.filter((t) => t.status === 'done').length

  return (
    <div className="page">
      <header className="topbar">
        <div className="brand">
          <span className="logo-sm">📋</span>
          <div>
            <h1>My board</h1>
            <span className="muted small">
              {tasks.length} tasks · {done} done
            </span>
          </div>
        </div>
        <div className="top-actions">
          <input type="search" placeholder="Filter tasks…" value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Filter tasks" />
          <span className="pill" title={userLabel}>
            {userLabel}
          </span>
          {onSignOut && (
            <button className="secondary" onClick={onSignOut}>
              Sign out
            </button>
          )}
        </div>
      </header>

      {error && (
        <div className="banner" role="alert">
          {error}
          <button className="link" onClick={() => setError('')}>
            Dismiss
          </button>
        </div>
      )}

      {loading ? (
        <div className="center muted">Loading your board…</div>
      ) : (
        <DndContext sensors={sensors} collisionDetection={closestCorners} onDragStart={onDragStart} onDragEnd={onDragEnd} onDragCancel={() => setActiveId(null)}>
          <main className="columns">
            {COLUMNS.map((c) => (
              <Column key={c.id} id={c.id} title={c.title} tasks={column(filtered, c.id)} onOpen={setEditing} onAdd={() => setAdding(c.id)} />
            ))}
          </main>
          <DragOverlay>{active && <Card task={active} overlay />}</DragOverlay>
        </DndContext>
      )}

      {(editing || adding) && (
        <TaskDialog
          task={editing}
          onSave={save}
          onDelete={editing ? () => remove(editing.id) : undefined}
          onClose={() => {
            setEditing(null)
            setAdding(null)
          }}
        />
      )}
    </div>
  )
}

function Column({ id, title, tasks, onOpen, onAdd }: { id: Status; title: string; tasks: Task[]; onOpen: (t: Task) => void; onAdd: () => void }) {
  const { setNodeRef, isOver } = useDroppable({ id })
  return (
    <section className={`column ${isOver ? 'over' : ''}`} aria-label={title}>
      <header className="column-head">
        <span className={`status-dot ${id}`} />
        <h2>{title}</h2>
        <span className="count">{tasks.length}</span>
      </header>
      <div ref={setNodeRef} className="column-body">
        {tasks.map((t) => (
          <DraggableCard key={t.id} task={t} onOpen={() => onOpen(t)} />
        ))}
        {tasks.length === 0 && <div className="empty">Drop tasks here</div>}
      </div>
      <button className="add" onClick={onAdd}>
        + Add task
      </button>
    </section>
  )
}

function DraggableCard({ task, onOpen }: { task: Task; onOpen: () => void }) {
  const drag = useDraggable({ id: task.id })
  const drop = useDroppable({ id: task.id })
  return (
    <div
      ref={(node) => {
        drag.setNodeRef(node)
        drop.setNodeRef(node)
      }}
      {...drag.listeners}
      {...drag.attributes}
      onClick={onOpen}
      onKeyDown={(e) => {
        if (e.key === 'Enter') onOpen()
        else drag.listeners?.onKeyDown?.(e)
      }}
      className={`card-wrap ${drag.isDragging ? 'ghost' : ''} ${drop.isOver && !drag.isDragging ? 'drop-before' : ''}`}
    >
      <Card task={task} />
    </div>
  )
}

function Card({ task, overlay = false }: { task: Task; overlay?: boolean }) {
  return (
    <article className={`card ${overlay ? 'lifted' : ''}`}>
      <span className={`prio ${task.priority}`}>{task.priority}</span>
      <h3>{task.title}</h3>
      {task.description && <p className="muted small">{task.description}</p>}
    </article>
  )
}
