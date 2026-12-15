import { useAppDispatch, useAppStore } from '../../../app/hooks'
import { deleteBlock, reorderBlock } from '../store/layoutSlice'
import { selectBlockById, selectSiblings } from '../store/selectors'
import type { BlockId } from '../types'

export const focusBlock = (id?: BlockId) => {
  const target = id && document.getElementById('block-' + id)
  if (target) target.focus()
  else document.getElementById('canvas')?.focus()
}

export function useBlockActions(id: BlockId) {
  const store = useAppStore()
  const dispatch = useAppDispatch()

  function remove() {
    const state = store.getState()
    const block = selectBlockById(state, id)
    if (!block) return
    const ids = selectSiblings(state, block.parentId, block.column)
    const index = ids.indexOf(id)
    dispatch(deleteBlock(id))
    focusBlock(ids[index + 1] ?? ids[index - 1] ?? block.parentId ?? undefined)
  }

  function move(delta: number) {
    const state = store.getState()
    const block = selectBlockById(state, id)
    if (!block) return
    const { parentId, column } = block
    const index = selectSiblings(state, parentId, column).indexOf(id) + delta
    dispatch(reorderBlock({ id, parentId, column, index }))
    requestAnimationFrame(() => document.getElementById('block-' + id)?.scrollIntoView?.({ block: 'nearest' }))
  }

  return { remove, move }
}
