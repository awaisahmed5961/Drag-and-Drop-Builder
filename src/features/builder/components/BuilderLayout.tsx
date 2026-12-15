import { CanvasBoundary } from './Recovery'
import { shallowEqual } from 'react-redux'
import { PropertiesPanel } from './properties/PropertiesPanel'
import { useEffect, useState } from 'react'
import { DndContext, DragOverlay, useDndMonitor } from '@dnd-kit/core'
import { useAppDispatch, useAppSelector } from '../../../app/hooks'
import { focusBlock } from '../hooks/useBlockActions'
import { useBuilderDrag } from '../hooks/useBuilderDrag'
import { selectRootIds } from '../store/selectors'
import { redo, undo } from '../store/history'
import { selectBlock } from '../store/selectionSlice'
import { BlockLabel, Palette } from './Palette'
import { Canvas } from './Canvas'
import { Toolbar, type Device } from './Toolbar'
import type { BlockType } from '../types'
import './builder.css'

function DragPreview() {
  const [type, setType] = useState<BlockType | null>(null)
  useDndMonitor({
    onDragStart: ({ active }) => setType(active.data.current?.type),
    onDragEnd: () => setType(null),
    onDragCancel: () => setType(null),
  })
  return (
    <DragOverlay dropAnimation={null}>
      {type && <div className="ghost"><BlockLabel type={type} /></div>}
    </DragOverlay>
  )
}

export function BuilderLayout() {
  const ids = useAppSelector(selectRootIds, shallowEqual)
  const { context, dragging, insert, announcements } = useBuilderDrag()
  const [device, setDevice] = useState<Device>('Desktop')
  const [preview, setPreview] = useState(false)
  const dispatch = useAppDispatch()
  useEffect(() => {
    if (preview) return
    function onKey(event: KeyboardEvent) {
      if (event.defaultPrevented || event.isComposing || event.altKey || dragging.current ||
          !(event.metaKey || event.ctrlKey)) return
      if (event.target instanceof HTMLElement &&
          (event.target.isContentEditable || event.target.matches('input, textarea, select'))) return
      const key = event.key.toLowerCase()
      if (key !== 'z' && key !== 'y') return
      event.preventDefault()
      dispatch(key === 'y' || event.shiftKey ? redo() : undo())
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [dispatch, dragging, preview])
  return (
    <div className="builder" data-preview={preview}
      onKeyDown={event => {
        if (event.key === 'Escape' && !dragging.current) {
          if (preview) setPreview(false)
          else {
            if ((event.target as HTMLElement).closest('#properties')) focusBlock()
            dispatch(selectBlock(null))
          }
        }
      }}>
      <a className="skip" href="#canvas">Skip to canvas</a>
      {!preview && <a className="skip" href="#properties">Skip to properties</a>}
      <Toolbar device={device} setDevice={setDevice} preview={preview}
        togglePreview={() => setPreview(!preview)} />
      <DndContext {...context} accessibility={{ announcements, screenReaderInstructions: {
        draggable: 'Press Space to pick up, up or down to position, left or right to switch columns, Space to drop or Escape to cancel. Enter adds or selects.',
      } }}>
        {!preview && <Palette onInsert={insert} />}
        <CanvasBoundary key={preview ? 'preview' : 'editor'}>
          <Canvas ids={ids} preview={preview} device={device} />
        </CanvasBoundary>
        {!preview && <PropertiesPanel />}
        <DragPreview />
      </DndContext>
    </div>
  )
}
