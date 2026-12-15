import { shallowEqual } from 'react-redux'
import { createSlice, type PayloadAction } from '@reduxjs/toolkit'
import type { Block, BlockId, BlockMove, BlockUpdate, Layout } from '../types'
import { canPlace, subtreeIds } from '../utils/hierarchy'
import { blockSchema, layoutSchema, MAX_BLOCKS } from '../validation/layout'

const initialState: Layout = { version: 1, blocks: [] }

const layoutSlice = createSlice({
  name: 'builder/layout',
  initialState,
  reducers: {
    replaceLayout: (_, action: PayloadAction<Layout>) => layoutSchema.parse(action.payload),
    addBlock: {
      prepare: (block: Block, index?: number) => ({ payload: block, meta: { index } }),
      reducer({ blocks }, action: PayloadAction<Block, string, { index: number | undefined }>) {
        if (blocks.length >= MAX_BLOCKS) return
        const block = blockSchema.parse(action.payload)
        if (blocks.some(item => item.id === block.id)) return
        if (!canPlace(blocks, block.type, block.parentId, block.column)) return
        const index = action.meta?.index
        if (index === undefined) {
          blocks.push(block)
          return
        }
        const siblings = blocks.filter(item => item.parentId === block.parentId && item.column === block.column)
        if (!Number.isInteger(index) || index < 0 || index > siblings.length) return
        const next = siblings[index]
        blocks.splice(next ? blocks.indexOf(next) : blocks.length, 0, block)
      },
    },
    updateBlock: {
      prepare: (patch: BlockUpdate, group?: string) => ({ payload: patch, meta: { group } }),
      reducer({ blocks }, { payload }: PayloadAction<BlockUpdate, string, { group: string | undefined }>) {
        const block = blocks.find(item => item.id === payload.id)
        if (!block || block.type !== payload.type) return
        const result = blockSchema.safeParse({
          ...block, props: { ...block.props, ...payload.changes },
        })
        if (result.success && result.data.type === 'columns' && result.data.props.count === '2' &&
            blocks.some(child => child.parentId === block.id && child.column === 3)) return
        if (!result.success) return
        // Zod clones tuples during validation. Keep unchanged values shared.
        for (const [key, value] of Object.entries(result.data.props)) {
          if (!shallowEqual(Reflect.get(block.props, key), value)) Reflect.set(block.props, key, value)
        }
      },
    },
    deleteBlock(state, { payload: id }: PayloadAction<BlockId>) {
      if (!state.blocks.some(block => block.id === id)) return
      const deleted = subtreeIds(state.blocks, id)
      state.blocks = state.blocks.filter(block => !deleted.has(block.id))
    },
    reorderBlock({ blocks }, { payload }: PayloadAction<BlockMove>) {
      const { id, parentId, index, column } = payload
      const from = blocks.findIndex(block => block.id === id)
      if (from < 0 || !Number.isInteger(index) || index < 0) return
      if (!canPlace(blocks, blocks[from].type, parentId, column)) return
      if (parentId !== null && subtreeIds(blocks, id).has(parentId)) return

      // Index is the final position among siblings, excluding the moving block.
      const siblings = blocks.filter(item => item.parentId === parentId && item.column === column)
      if (siblings[index]?.id === id) return
      const current = siblings.indexOf(blocks[from])
      if (current !== -1) siblings.splice(current, 1)
      if (index > siblings.length) return
      const [moving] = blocks.splice(from, 1)
      moving.parentId = parentId
      if (column === undefined) delete moving.column
      else moving.column = column
      const next = siblings[index]
      blocks.splice(next ? blocks.indexOf(next) : blocks.length, 0, moving)
    },
  },
})

export const { addBlock, updateBlock, deleteBlock, reorderBlock, replaceLayout } = layoutSlice.actions
export const layoutReducer = layoutSlice.reducer
