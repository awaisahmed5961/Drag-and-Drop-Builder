import { createAction, type UnknownAction } from '@reduxjs/toolkit'
import { shallowEqual } from 'react-redux'
import type { Layout } from '../types'
import { layoutReducer, replaceLayout, updateBlock } from './layoutSlice'

export const undo = createAction('builder/undo')
export const redo = createAction('builder/redo')
export const HISTORY_LIMIT = 50

interface DocumentState {
  layout: Layout
  past: Layout[]
  future: Layout[]
  editGroup: string | null
}

function start(layout: Layout): DocumentState {
  return { layout, past: [], future: [], editGroup: null }
}

// Snapshots share unchanged blocks through Immer. Selection never enters history.
export function reduceDocument(state: DocumentState | undefined, action: UnknownAction): DocumentState {
  if (!state || replaceLayout.match(action)) return start(layoutReducer(state?.layout, action))
  const { past, layout, future } = state
  if (undo.match(action)) {
    if (!past.length) return state
    return {
      past: past.slice(0, -1), layout: past[past.length - 1],
      future: [...future, layout], editGroup: null,
    }
  }
  if (redo.match(action)) {
    if (!future.length) return state
    return {
      past: [...past, layout], layout: future[future.length - 1],
      future: future.slice(0, -1), editGroup: null,
    }
  }
  const next = layoutReducer(layout, action)
  if (next === layout) return state
  const editGroup = updateBlock.match(action) ? action.meta?.group ?? null : null
  const continuing = editGroup !== null && editGroup === state.editGroup
  // A user can edit a field and restore its original value before blur.
  // Only property updates can share an edit group, so block order is stable.
  const original = past.at(-1)
  if (continuing && original && original.blocks.every((block, index) =>
    block === next.blocks[index] || Object.entries(block.props).every(([key, value]) =>
      shallowEqual(value, Reflect.get(next.blocks[index].props, key))
    )
  )) {
    return { layout: original, past: past.slice(0, -1), future: [], editGroup: null }
  }
  return {
    layout: next,
    past: continuing ? past : [...past.slice(1 - HISTORY_LIMIT), layout],
    future: [],
    editGroup,
  }
}
