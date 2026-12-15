import type { Layout } from '../types'
import { checkSize, LayoutError, validateLayout } from '../validation/validate'

export function deserializeLayout(json: string): Layout {
  checkSize(json.length)
  checkSize(new TextEncoder().encode(json).length)
  let data: unknown
  try {
    data = JSON.parse(json)
  } catch {
    throw new LayoutError('Invalid JSON. Choose a complete builder JSON file.')
  }
  return validateLayout(data)
}

export async function readLayoutFile(file: File): Promise<Layout> {
  checkSize(file.size)
  let json: string
  try {
    json = new TextDecoder('utf-8', { fatal: true }).decode(await file.arrayBuffer())
  } catch {
    throw new LayoutError('Could not read this file as UTF-8 text.')
  }
  return deserializeLayout(json)
}
