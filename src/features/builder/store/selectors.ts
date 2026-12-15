import { createSelector } from '@reduxjs/toolkit'
import type { RootState } from '../../../app/store'
import type { Block, BlockId } from '../types'

export const selectLayout = (state: RootState) => state.builder.layout
export const selectBlocks = (state: RootState) => selectLayout(state).blocks
export const selectSelectedBlockId = (state: RootState) => state.builder.selectedBlockId

// Share one pass per changed document across every row and nested container.
const selectIndex = createSelector([selectBlocks], blocks => {
  const byId = new Map<BlockId, Block>()
  const children = new Map<BlockId | null, BlockId[]>()
  const columns = new Map<string, BlockId[]>()
  for (const block of blocks) {
    byId.set(block.id, block)
    if (block.column !== undefined) {
      const key = block.parentId + ':' + block.column
      const ids = columns.get(key)
      if (ids) ids.push(block.id)
      else columns.set(key, [block.id])
    }
    const siblings = children.get(block.parentId)
    if (siblings) siblings.push(block.id)
    else children.set(block.parentId, [block.id])
  }
  return { byId, children, columns }
})

const empty: readonly BlockId[] = []
export const selectChildIds = (state: RootState, parentId: BlockId | null) =>
  selectIndex(state).children.get(parentId) ?? empty

export const selectSiblings = (state: RootState, parentId: BlockId | null, column?: number) =>
  column === undefined ? selectChildIds(state, parentId) :
    selectIndex(state).columns.get(parentId + ':' + column) ?? empty

export const selectRootIds = (state: RootState) => selectChildIds(state, null)

export const selectBlockById = (state: RootState, id: BlockId | null) =>
  id === null ? null : selectIndex(state).byId.get(id) ?? null

export const selectSelectedBlock = (state: RootState) =>
  selectBlockById(state, selectSelectedBlockId(state))

export const selectChildren = createSelector(
  [selectIndex, selectChildIds],
  ({ byId }, ids) => ids.map(id => byId.get(id)!),
)

export const selectCanUndo = (state: RootState) => state.builder.past.length > 0
export const selectCanRedo = (state: RootState) => state.builder.future.length > 0
