import type { Layout } from '../types'
import { checkSize, validateLayout } from '../validation/validate'

export function serializeLayout({ version, blocks }: Layout): string {
  const json = JSON.stringify(validateLayout({ version, blocks }), null, 2)
  checkSize(new TextEncoder().encode(json).length)
  return json
}
