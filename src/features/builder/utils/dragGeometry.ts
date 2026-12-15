import type { CollisionDetection, KeyboardCoordinateGetter, ClientRect } from '@dnd-kit/core'
import { canvasId, zoneOf } from './dropZones'

function isColumn(id: string | number): id is string {
  return typeof id === 'string' && id.startsWith('column:') && !id.includes('/')
}

function acceptsColumns(type: unknown) {
  return type !== 'columns' && type !== 'container'
}

// A row target means "insert before". The canvas itself means append.
export const detectDrop: CollisionDetection = ({
  pointerCoordinates, collisionRect, droppableRects, active, droppableContainers,
}) => {
  const canvas = droppableRects.get(canvasId)
  if (!canvas) return []
  const { x, y } = pointerCoordinates ?? {
    x: collisionRect.left + collisionRect.width / 2,
    y: collisionRect.top + collisionRect.height / 2,
  }
  const viewport = droppableContainers.find(c => c.id === canvasId)?.node.current
    ?.closest('.workspace')?.getBoundingClientRect()
  if ([canvas, viewport].some(rect => rect && (
    x < rect.left || x > rect.right || y < rect.top || y > rect.bottom
  ))) return []

  let zone = canvasId
  if (acceptsColumns(active.data.current?.type)) {
    for (const [id, rect] of droppableRects) {
      if (!isColumn(id)) continue
      if (x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom) {
        zone = id
        break
      }
    }
  }
  let next = zone
  let nearest = Infinity
  for (const [id, rect] of droppableRects) {
    if (id === active.id || typeof id !== 'string' || !id.startsWith(zone + '/')) continue
    const middle = rect.top + rect.height / 2
    if (middle > y && middle < nearest) {
      nearest = middle
      next = String(id)
    }
  }
  return [{ id: next }]
}

export const keyboardCoordinates: KeyboardCoordinateGetter = (event, { active, context }) => {
  if (!['ArrowUp', 'ArrowDown', 'ArrowRight', 'ArrowLeft'].includes(event.code)) return
  event.preventDefault()
  const { droppableRects, collisionRect, over } = context
  const canvas = droppableRects.get(canvasId)
  if (!canvas || !collisionRect) return
  const zones = [canvasId]
  if (acceptsColumns(context.active?.data.current?.type)) {
    for (const id of droppableRects.keys()) {
      if (isColumn(id)) zones.push(id)
    }
  }
  const currentZone = zoneOf(String(over?.id ?? canvasId))
  const horizontal = event.code === 'ArrowRight' || event.code === 'ArrowLeft'
  const switching = horizontal && over && zones.length > 1
  const zone = switching
    ? zones[(zones.indexOf(currentZone) + (event.code === 'ArrowRight' ? 1 : -1) + zones.length) % zones.length]
    : currentZone
  const area = droppableRects.get(zone) ?? canvas
  const viewport = context.droppableContainers.getNodeFor(canvasId)?.closest('.workspace')
  const bounds = viewport?.getBoundingClientRect()
  const entryTop = Math.max(area.top, bounds?.top ?? area.top)
  const forward = event.code === 'ArrowDown' || event.code === 'ArrowRight'
  let y = !over || switching
    ? (switching ? area.top : entryTop) + 8
    : adjacentPosition(droppableRects, zone, active, over.id, forward, area)
  // Palette drags start outside the scrollable workspace, so the keyboard
  // sensor cannot scroll it for us. Keep the marker inside its visible bounds.
  if (viewport && bounds) {
    const before = viewport.scrollTop
    const visibleY = Math.max(bounds.top + 16, Math.min(y, bounds.bottom - 16))
    viewport.scrollTop += y - visibleY
    y -= viewport.scrollTop - before
  }
  return {
    x: zone === canvasId && zones.length > 1
      ? canvas.left + 6 - collisionRect.width / 2
      : area.left + (area.width - collisionRect.width) / 2,
    y: y - collisionRect.height / 2,
  }
}

// Registration order can differ from visual order after a move. Find the
// adjacent row by geometry without copying and sorting every measured rect.
function adjacentPosition(
  rects: ReadonlyMap<string | number, ClientRect>,
  zone: string,
  active: string | number,
  over: string | number,
  forward: boolean,
  area: ClientRect,
) {
  const current = over === zone ? undefined : rects.get(over)
  const top = current?.top ?? Infinity
  let nearest: ClientRect | undefined
  let end = area.top + 8
  for (const [id, rect] of rects) {
    if (id === active || typeof id !== 'string' || !id.startsWith(zone + '/')) continue
    end = Math.max(end, rect.bottom)
    if (forward && rect.top > top && rect.top < (nearest?.top ?? Infinity)) nearest = rect
    if (!forward && rect.top < top && rect.top > (nearest?.top ?? -Infinity)) nearest = rect
  }
  const target = nearest ?? (forward ? undefined : current)
  return target ? target.top + Math.min(8, target.height / 4) : end
}
