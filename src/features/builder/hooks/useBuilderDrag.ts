import { useCallback, useRef } from 'react'
import {
  KeyboardSensor, PointerSensor, useSensor, useSensors,
  type Announcements, type DragEndEvent,
} from '@dnd-kit/core'
import { useAppDispatch, useAppStore } from '../../../app/hooks'
import { addBlock, reorderBlock } from '../store/layoutSlice'
import { blockSchema } from '../validation/layout'
import { detectDrop, keyboardCoordinates } from '../utils/dragGeometry'
import { canvasId, placement, rowId, zoneOf } from '../utils/dropZones'
import { selectSiblings, selectSelectedBlock, selectSelectedBlockId } from '../store/selectors'
import { selectBlock } from '../store/selectionSlice'
import type { BlockId, BlockType } from '../types'
import { createBlock } from '../utils/createBlock'

function position(ids: readonly BlockId[], movingId: string | undefined, target: string) {
  const siblings = movingId ? ids.filter(id => id !== movingId) : ids
  const zone = zoneOf(target)
  return target === zone ? siblings.length : siblings.findIndex(id => rowId(id, zone) === target)
}

function describe(index: number, count: number, column?: number) {
  const prefix = column ? 'column ' + column + ', ' : ''
  return prefix + 'position ' + (index + 1) + ' of ' + count
}

export function useBuilderDrag() {
  const dispatch = useAppDispatch()
  const store = useAppStore()
  const dragging = useRef(false)
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: keyboardCoordinates,
      keyboardCodes: { start: ['Space'], end: ['Space', 'Enter'], cancel: ['Escape', 'Tab'] },
    }),
  )

  const insert = useCallback((type: BlockType, index?: number, destination = placement(canvasId)) => {
    const block = { ...createBlock(type), ...destination }
    dispatch(addBlock(block, index))
    dispatch(selectBlock(block.id))
  }, [dispatch])

  const announcements: Announcements = {
    onDragStart: ({ active }) => 'Picked up ' + active.data.current?.type + ' block. Use arrow keys to move.',
    onDragOver: ({ active, over }) => {
      if (!over) return 'Outside canvas. Dropping here cancels the drag.'
      const target = String(over.id)
      const { parentId, column } = placement(zoneOf(target))
      const ids = selectSiblings(store.getState(), parentId, column)
      const id: string | undefined = active.data.current?.id
      const count = ids.length + (id && ids.includes(id) ? 0 : 1)
      return 'Over canvas, ' + describe(position(ids, id, target), count, column) + '.'
    },
    onDragEnd: ({ over }) => {
      // dnd-kit notifies monitors after the drop handler has committed to Redux.
      const state = store.getState()
      const block = selectSelectedBlock(state)
      if (!over || !block) return 'Drop canceled. Canvas unchanged.'
      const ids = selectSiblings(state, block.parentId, block.column)
      return 'Dropped ' + block.type + ' block at ' + describe(ids.indexOf(block.id), ids.length, block.column) + '.'
    },
    onDragCancel: () => 'Drag canceled. Canvas unchanged.',
  }

  function reset() {
    dragging.current = false
  }

  function onDragEnd({ over, active }: DragEndEvent) {
    reset()
    if (!over) return
    const data = active.data.current
    if (!data) return
    const type = blockSchema.options.find(option => option.shape.type.value === data.type)?.shape.type.value
    if (!type) return
    const id = typeof data.id === 'string' ? data.id : undefined
    const target = String(over.id)
    const destination = placement(zoneOf(target))
    const items = selectSiblings(store.getState(), destination.parentId, destination.column)
    const index = position(items, id, target)
    if (index < 0) return
    if (!id) return insert(type, index, destination)
    if (items[index] !== id) dispatch(reorderBlock({ id, ...destination, index }))
    if (selectSelectedBlockId(store.getState()) !== id) dispatch(selectBlock(id))
  }

  return {
    dragging, insert, announcements,
    context: {
      sensors, collisionDetection: detectDrop,
      onDragStart: () => { dragging.current = true },
      onDragCancel: reset, onDragEnd,
    },
  }
}
