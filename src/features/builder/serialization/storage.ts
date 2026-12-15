import type { Layout } from '../types'
import { LayoutError } from '../validation/validate'
import { deserializeLayout } from './deserialize'
import { serializeLayout } from './serialize'

const key = 'drag-and-drop-builder.layout'

export function saveLayout(layout: Layout) {
  const json = serializeLayout(layout)
  try {
    window.localStorage.setItem(key, json)
  } catch {
    throw new LayoutError('Browser storage is full or unavailable. Export JSON instead.')
  }
}

export function loadLayout(): Layout {
  let json: string | null
  try {
    json = window.localStorage.getItem(key)
  } catch {
    throw new LayoutError('Browser storage is unavailable. Check site permissions.')
  }
  if (json === null) throw new LayoutError('No layout has been saved in this browser.')
  return deserializeLayout(json)
}
