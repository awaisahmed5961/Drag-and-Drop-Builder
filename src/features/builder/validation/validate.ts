import type { Layout } from '../types'
import { layoutSchema, MAX_BLOCKS } from './layout'

export class LayoutError extends Error {}

export function checkSize(bytes: number) {
  if (bytes > 2 * 1024 * 1024) throw new LayoutError('Layouts must be 2 MiB or smaller.')
}

export function validateLayout(input: unknown): Layout {
  // Reject oversized arrays before Zod evaluates each entry.
  if (input && typeof input === 'object' && 'blocks' in input &&
      Array.isArray(input.blocks) && input.blocks.length > MAX_BLOCKS) {
    throw new LayoutError(`A layout can contain at most ${MAX_BLOCKS} blocks.`)
  }
  const result = layoutSchema.safeParse(input)
  if (result.success) return result.data
  const issue = result.error.issues[0]
  if (issue.path[0] === 'version') throw new LayoutError('Expected layout version 1.')
  if (issue.code === 'custom' && !issue.path.length) throw new LayoutError(issue.message)
  if (issue.path[2] === 'type' && typeof issue.path[1] === 'number') {
    throw new LayoutError(`Block ${issue.path[1] + 1} has an unsupported or missing type.`)
  }
  const location = issue.path.join('.') || 'layout'
  const reason = issue.code === 'unrecognized_keys' ? 'Unexpected properties' : 'Invalid or missing value'
  throw new LayoutError(`${reason} at ${location}.`)
}
