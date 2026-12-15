import { createSlice, type PayloadAction } from '@reduxjs/toolkit'
import type { BlockId } from '../types'
import { replaceLayout } from './layoutSlice'

const selectionSlice = createSlice({
  name: 'builder/selection',
  initialState: null as BlockId | null,
  reducers: {
    selectBlock: (_, action: PayloadAction<BlockId | null>) => action.payload,
  },
  extraReducers: builder => {
    builder.addCase(replaceLayout, () => null)
  },
})

export const { selectBlock } = selectionSlice.actions
export const selectionReducer = selectionSlice.reducer
