import { describe, expect, it } from 'vitest'
import { column, positionFor, type Task } from './kanban'

const t = (id: string, status: Task['status'], position: number): Task => ({
  id,
  status,
  position,
  title: id,
  description: '',
  priority: 'medium',
  created_at: '',
})

const tasks = [t('a', 'todo', 1000), t('b', 'todo', 2000), t('c', 'todo', 3000), t('d', 'done', 1000)]

describe('column', () => {
  it('returns tasks of one status ordered by position', () => {
    expect(column([tasks[2], tasks[0], tasks[3]], 'todo').map((x) => x.id)).toEqual(['a', 'c'])
  })
})

describe('positionFor', () => {
  it('appends to the end of a column', () => {
    expect(positionFor(tasks, 'd', 'todo', null)).toBe(4000)
  })
  it('inserts between two tasks', () => {
    expect(positionFor(tasks, 'd', 'todo', 'b')).toBe(1500)
  })
  it('inserts before the first task', () => {
    expect(positionFor(tasks, 'd', 'todo', 'a')).toBe(0)
  })
  it('ignores the moving task itself when reordering within a column', () => {
    // move c before a
    expect(positionFor(tasks, 'c', 'todo', 'a')).toBe(0)
    // move a to the end
    expect(positionFor(tasks, 'a', 'todo', null)).toBe(4000)
  })
  it('handles an empty column', () => {
    expect(positionFor(tasks, 'a', 'doing', null)).toBe(1000)
  })
})
