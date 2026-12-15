import type { UnknownAction } from '@reduxjs/toolkit'
import { reduceDocument } from './history'
import { selectionReducer } from './selectionSlice'

export type BuilderState = ReturnType<typeof reduceDocument> & {
  selectedBlockId: ReturnType<typeof selectionReducer>
}

export function builderReducer(state: BuilderState | undefined, action: UnknownAction): BuilderState {
  const document = reduceDocument(state, action)
  const selected = selectionReducer(state?.selectedBlockId, action)
  if (document === state && selected === state.selectedBlockId) return state
  const selectedBlockId = selected !== null && document.layout.blocks.some(block => block.id === selected)
    ? selected : null
  return { ...document, selectedBlockId }
}
