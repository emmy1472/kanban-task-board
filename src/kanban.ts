export type Status = 'todo' | 'doing' | 'done'
export type Priority = 'low' | 'medium' | 'high'

export interface Task {
  id: string
  title: string
  description: string
  status: Status
  priority: Priority
  position: number
  created_at: string
}

export const COLUMNS: { id: Status; title: string }[] = [
  { id: 'todo', title: 'To do' },
  { id: 'doing', title: 'In progress' },
  { id: 'done', title: 'Done' },
]

export const byPosition = (a: Task, b: Task) => a.position - b.position

export function column(tasks: Task[], status: Status) {
  return tasks.filter((t) => t.status === status).sort(byPosition)
}

/**
 * Position for a task dropped into `status`, just before `beforeId`
 * (or at the end when `beforeId` is null). Uses fractional positions so
 * only the moved task needs to be written to the database.
 */
export function positionFor(tasks: Task[], movingId: string, status: Status, beforeId: string | null): number {
  const col = column(tasks, status).filter((t) => t.id !== movingId)
  if (col.length === 0) return 1000
  if (beforeId === null) return col[col.length - 1].position + 1000
  const idx = col.findIndex((t) => t.id === beforeId)
  if (idx === -1) return col[col.length - 1].position + 1000
  const next = col[idx].position
  const prev = idx === 0 ? next - 2000 : col[idx - 1].position
  return (prev + next) / 2
}
