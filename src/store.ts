import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import type { Task } from './kanban'

export type NewTask = Pick<Task, 'title' | 'description' | 'status' | 'priority' | 'position'>
export type TaskPatch = Partial<NewTask>

/** Storage backend. The UI only talks to this interface. */
export interface TaskStore {
  list(): Promise<Task[]>
  create(task: NewTask): Promise<Task>
  update(id: string, patch: TaskPatch): Promise<void>
  remove(id: string): Promise<void>
}

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

/** Null when no Supabase keys are configured (local demo mode). */
export const supabase: SupabaseClient | null = url && key ? createClient(url, key) : null

const COLUMNS = 'id,title,description,status,priority,position,created_at'

export const supabaseStore = (db: SupabaseClient): TaskStore => ({
  async list() {
    const { data, error } = await db.from('tasks').select(COLUMNS).order('position')
    if (error) throw error
    return data as Task[]
  },
  async create(task) {
    const { data, error } = await db.from('tasks').insert(task).select(COLUMNS).single()
    if (error) throw error
    return data as Task
  },
  async update(id, patch) {
    const { error } = await db.from('tasks').update(patch).eq('id', id)
    if (error) throw error
  },
  async remove(id) {
    const { error } = await db.from('tasks').delete().eq('id', id)
    if (error) throw error
  },
})

const LOCAL_KEY = 'kanban:local'

export function starterTasks(): Task[] {
  const now = new Date().toISOString()
  const make = (title: string, description: string, status: Task['status'], priority: Task['priority'], position: number): Task => ({
    id: crypto.randomUUID(),
    title,
    description,
    status,
    priority,
    position,
    created_at: now,
  })
  return [
    make('Drag me to "In progress"', 'Cards can be dragged between columns and reordered.', 'todo', 'high', 1000),
    make('Click a card to edit it', 'Change the title, description or priority.', 'todo', 'medium', 2000),
    make('Add your own task', 'Use the + button at the bottom of any column.', 'todo', 'low', 3000),
    make('Design the database schema', 'Tasks table with Row Level Security.', 'doing', 'high', 1000),
    make('Set up the project', 'Vite, React, TypeScript, Supabase.', 'done', 'medium', 1000),
  ]
}

export const localStore = (): TaskStore => {
  const read = (): Task[] => {
    const raw = localStorage.getItem(LOCAL_KEY)
    if (raw === null) {
      const seed = starterTasks()
      localStorage.setItem(LOCAL_KEY, JSON.stringify(seed))
      return seed
    }
    return JSON.parse(raw) as Task[]
  }
  const write = (tasks: Task[]) => localStorage.setItem(LOCAL_KEY, JSON.stringify(tasks))
  return {
    async list() {
      return read()
    },
    async create(task) {
      const created: Task = { ...task, id: crypto.randomUUID(), created_at: new Date().toISOString() }
      write([...read(), created])
      return created
    },
    async update(id, patch) {
      write(read().map((t) => (t.id === id ? { ...t, ...patch } : t)))
    },
    async remove(id) {
      write(read().filter((t) => t.id !== id))
    },
  }
}
