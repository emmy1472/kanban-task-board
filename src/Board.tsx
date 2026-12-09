import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  TouchSensor,
  closestCorners,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core'
import { LogOut, Plus, Search, X } from 'lucide-react'
import clsx from 'clsx'
import { COLUMNS, column, positionFor, type Priority, type Status, type Task } from './kanban'
import type { TaskStore } from './store'
import { TaskPanel } from './TaskPanel'
import { Button, Kbd, PriorityMark, relativeDate } from './ui'

interface Props {
  store: TaskStore
  userLabel: string
  onSignOut: (() => void) | null
}

const today = new Date().toLocaleDateString('en-GB', { weekday: 'short', day: '2-digit', month: 'short' }).toUpperCase()

export function Board({ store, userLabel, onSignOut }: Props) {
  const [tasks, setTasks] = useState<Task[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [activeId, setActiveId] = useState<string | null>(null)
  const [openId, setOpenId] = useState<string | null>(null)
  const [composing, setComposing] = useState<Status | null>(null)
  const [query, setQuery] = useState('')
  const searchRef = useRef<HTMLInputElement>(null)

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 180, tolerance: 6 } }),
    useSensor(KeyboardSensor),
  )

  useEffect(() => {
    store
      .list()
      .then(setTasks)
      .catch((e: Error) => setError(e.message))
      .finally(() => setLoading(false))
  }, [store])

  // Keyboard shortcuts: "/" to search, "n" for a new task.
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const typing = e.target instanceof HTMLElement && e.target.closest('input, textarea, [role=dialog]')
      if (typing || e.metaKey || e.ctrlKey || e.altKey) return
      if (e.key === '/') {
        e.preventDefault()
        searchRef.current?.focus()
      } else if (e.key === 'n') {
        e.preventDefault()
        setComposing('todo')
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  /** Apply locally first, persist, roll back on failure. */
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

  async function create(status: Status, title: string) {
    try {
      const created = await store.create({ title, description: '', priority: 'medium', status, position: positionFor(tasks, '', status, null) })
      setTasks((prev) => [...prev, created])
    } catch (e) {
      setError((e as Error).message)
    }
  }

  function update(id: string, patch: Partial<Pick<Task, 'title' | 'description' | 'priority' | 'status'>>) {
    const current = tasks.find((t) => t.id === id)
    if (!current) return
    const full = { ...patch }
    if (patch.status && patch.status !== current.status) {
      Object.assign(full, { position: positionFor(tasks, id, patch.status, null) })
    }
    void mutate(
      tasks.map((t) => (t.id === id ? { ...t, ...full } : t)),
      () => store.update(id, full),
    )
  }

  function remove(id: string) {
    setOpenId(null)
    void mutate(
      tasks.filter((t) => t.id !== id),
      () => store.remove(id),
    )
  }

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase()
    return q ? tasks.filter((t) => `${t.title} ${t.description}`.toLowerCase().includes(q)) : tasks
  }, [tasks, query])

  const done = tasks.filter((t) => t.status === 'done').length
  const pct = tasks.length ? Math.round((done / tasks.length) * 100) : 0
  const active = tasks.find((t) => t.id === activeId) ?? null
  const open = tasks.find((t) => t.id === openId) ?? null

  return (
    <div className="grain min-h-screen">
      <div className="mx-auto max-w-[1240px] px-5 pb-16 sm:px-8">
        {/* Masthead */}
        <header className="flex flex-wrap items-end justify-between gap-4 border-b border-ink pb-4 pt-8">
          <div>
            <p className="font-mono text-[11px] tracking-[0.14em] text-mute">{today} · WORKSPACE</p>
            <h1 className="font-display text-[44px] leading-none tracking-tight sm:text-[56px]">
              The Board<span className="text-signal">.</span>
            </h1>
          </div>
          <div className="flex items-center gap-2">
            <span className="hidden max-w-[200px] truncate font-mono text-[11px] text-mute sm:inline" title={userLabel}>
              {userLabel}
            </span>
            {onSignOut && (
              <Button variant="quiet" onClick={onSignOut} aria-label="Sign out">
                <LogOut size={15} /> <span className="hidden sm:inline">Sign out</span>
              </Button>
            )}
          </div>
        </header>

        {/* Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-rule py-3">
          <div className="flex items-center gap-5 font-mono text-[11.5px] text-ink-2">
            <span>
              <b className="font-medium text-ink">{tasks.length - done}</b> open
            </span>
            <span>
              <b className="font-medium text-ink">{done}</b> done
            </span>
            <span className="flex items-center gap-2">
              <span className="relative h-[3px] w-20 overflow-hidden bg-rule">
                <span className="absolute inset-y-0 left-0 bg-ink transition-[width] duration-500" style={{ width: `${pct}%` }} />
              </span>
              {pct}%
            </span>
          </div>
          <label className="flex h-9 w-full items-center gap-2 rounded-md border border-rule bg-sheet px-2.5 text-ink-2 focus-within:border-ink-2 sm:w-64">
            <Search size={15} aria-hidden />
            <input
              ref={searchRef}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter tasks"
              aria-label="Filter tasks"
              className="w-full bg-transparent text-[13px] text-ink outline-none placeholder:text-mute"
            />
            {query ? (
              <button onClick={() => setQuery('')} aria-label="Clear filter" className="text-mute hover:text-ink">
                <X size={14} />
              </button>
            ) : (
              <Kbd>/</Kbd>
            )}
          </label>
        </div>

        {error && (
          <div role="alert" className="mt-4 flex items-start justify-between gap-3 border-l-2 border-signal bg-signal-soft px-3 py-2 text-[13px]">
            {error}
            <button onClick={() => setError('')} className="text-ink-2 hover:text-ink" aria-label="Dismiss">
              <X size={14} />
            </button>
          </div>
        )}

        {loading ? (
          <div className="grid gap-6 pt-6 md:grid-cols-3">
            {[0, 1, 2].map((i) => (
              <div key={i} className="h-48 animate-pulse rounded-md bg-rule-2" />
            ))}
          </div>
        ) : (
          <DndContext
            sensors={sensors}
            collisionDetection={closestCorners}
            onDragStart={(e) => setActiveId(String(e.active.id))}
            onDragEnd={onDragEnd}
            onDragCancel={() => setActiveId(null)}
          >
            <main className="grid gap-x-6 gap-y-10 pt-6 md:grid-cols-3">
              {COLUMNS.map((c, i) => (
                <Column
                  key={c.id}
                  index={i + 1}
                  id={c.id}
                  title={c.title}
                  tasks={column(visible, c.id)}
                  composing={composing === c.id}
                  onCompose={() => setComposing(c.id)}
                  onCancelCompose={() => setComposing(null)}
                  onCreate={(title) => create(c.id, title)}
                  onOpen={setOpenId}
                />
              ))}
            </main>
            <DragOverlay dropAnimation={{ duration: 160, easing: 'ease-out' }}>
              {active && <Card task={active} lifted />}
            </DragOverlay>
          </DndContext>
        )}

        <footer className="mt-16 flex flex-wrap items-center justify-between gap-3 border-t border-rule pt-4 font-mono text-[11px] text-mute">
          <span>
            <Kbd>n</Kbd> new task · <Kbd>/</Kbd> filter · drag cards to move them
          </span>
          <a href="https://github.com/emmy1472/kanban-task-board" className="hover:text-ink">
            source on github ↗
          </a>
        </footer>
      </div>

      <TaskPanel
        task={open}
        onClose={() => setOpenId(null)}
        onChange={(patch) => open && update(open.id, patch)}
        onDelete={() => open && remove(open.id)}
      />
    </div>
  )
}

interface ColumnProps {
  index: number
  id: Status
  title: string
  tasks: Task[]
  composing: boolean
  onCompose: () => void
  onCancelCompose: () => void
  onCreate: (title: string) => void
  onOpen: (id: string) => void
}

function Column({ index, id, title, tasks, composing, onCompose, onCancelCompose, onCreate, onOpen }: ColumnProps) {
  const { setNodeRef, isOver } = useDroppable({ id })
  return (
    <section aria-label={title} className="min-w-0">
      <header className="mb-3 flex items-baseline gap-3">
        <span className="font-mono text-[11px] text-mute">0{index}</span>
        <h2 className="font-display text-[26px] leading-none">{title}</h2>
        <span className="ml-auto font-mono text-[11px] text-mute">{String(tasks.length).padStart(2, '0')}</span>
      </header>
      <div
        ref={setNodeRef}
        className={clsx(
          'flex min-h-[120px] flex-col gap-2 rounded-md border border-dashed p-1.5 transition-colors',
          isOver ? 'border-signal bg-signal-soft/40' : 'border-transparent',
        )}
      >
        {tasks.map((t) => (
          <DraggableCard key={t.id} task={t} onOpen={() => onOpen(t.id)} />
        ))}
        {tasks.length === 0 && !composing && (
          <p className="grid flex-1 place-items-center rounded-md border border-dashed border-rule py-8 font-mono text-[11px] text-mute">
            nothing here yet
          </p>
        )}
        {composing ? (
          <Composer onSubmit={onCreate} onCancel={onCancelCompose} />
        ) : (
          <button
            onClick={onCompose}
            className="flex h-9 items-center gap-2 rounded-md px-2 text-left text-[13px] text-mute transition-colors hover:bg-rule-2 hover:text-ink"
          >
            <Plus size={15} /> Add task
          </button>
        )}
      </div>
    </section>
  )
}

function Composer({ onSubmit, onCancel }: { onSubmit: (title: string) => void; onCancel: () => void }) {
  const [title, setTitle] = useState('')
  function submit(e: FormEvent) {
    e.preventDefault()
    const t = title.trim()
    if (!t) return onCancel()
    onSubmit(t)
    setTitle('')
  }
  return (
    <form onSubmit={submit} className="rise rounded-md border border-ink-2 bg-sheet p-2">
      <textarea
        autoFocus
        rows={2}
        maxLength={200}
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && !e.shiftKey) submit(e)
          if (e.key === 'Escape') onCancel()
        }}
        placeholder="What needs doing?"
        className="w-full resize-none bg-transparent text-[14px] leading-snug outline-none placeholder:text-mute"
      />
      <div className="mt-1 flex items-center justify-between">
        <span className="font-mono text-[10.5px] text-mute">enter to add · esc to cancel</span>
        <Button type="submit" variant="ink" className="h-7 px-2.5 text-[12px]">
          Add
        </Button>
      </div>
    </form>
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
      aria-roledescription="draggable task"
      onClick={onOpen}
      onKeyDown={(e) => {
        if (e.key === 'Enter') onOpen()
        else drag.listeners?.onKeyDown?.(e)
      }}
      className={clsx(
        'relative touch-manipulation rounded-md',
        drag.isDragging && 'opacity-30',
        drop.isOver && !drag.isDragging && 'before:absolute before:inset-x-1 before:-top-[5px] before:h-[2px] before:bg-signal',
      )}
    >
      <Card task={task} />
    </div>
  )
}

function Card({ task, lifted = false }: { task: Task; lifted?: boolean }) {
  const isDone = task.status === 'done'
  return (
    <article
      className={clsx(
        'group cursor-grab rounded-md border bg-sheet px-3 py-2.5 transition-[border-color,box-shadow]',
        lifted
          ? 'rotate-[1.5deg] cursor-grabbing border-ink-2 shadow-[0_18px_40px_-12px_rgb(0_0_0/0.35)]'
          : 'border-rule hover:border-ink-2',
      )}
    >
      <h3 className={clsx('text-[14px] font-medium leading-snug', isDone && 'text-mute line-through decoration-rule')}>
        {task.title}
      </h3>
      {task.description && <p className="mt-1 line-clamp-2 text-[12.5px] leading-relaxed text-ink-2">{task.description}</p>}
      <div className="mt-2.5 flex items-center justify-between">
        <PriorityMark value={task.priority as Priority} withLabel />
        <span className="font-mono text-[10.5px] text-mute">{relativeDate(task.created_at)}</span>
      </div>
    </article>
  )
}
