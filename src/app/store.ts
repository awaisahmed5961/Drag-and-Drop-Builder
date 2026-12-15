import { configureStore } from '@reduxjs/toolkit'
import { builderReducer } from '../features/builder/store/reducer'

export function createAppStore() {
  return configureStore({ reducer: { builder: builderReducer } })
}

export const store = createAppStore()
export type RootState = ReturnType<typeof store.getState>
export type AppDispatch = typeof store.dispatch
