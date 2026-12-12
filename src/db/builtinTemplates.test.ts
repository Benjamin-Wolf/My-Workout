import { describe, expect, it } from 'vitest'
import { BUILTIN_TEMPLATES } from './builtinTemplates'
import { SEED_EXERCISES } from './seed'

describe('builtin templates', () => {
  it('only reference seeded exercises', () => {
    const ids = new Set(SEED_EXERCISES.map((e) => e.id))
    for (const t of BUILTIN_TEMPLATES) for (const e of t.exercises) expect(ids.has(e.exerciseId), `${t.name}: ${e.exerciseId}`).toBe(true)
  })
})
