import { BlockBoundary } from './Recovery'
import { useDroppable } from '@dnd-kit/core'
import { useEffect, useMemo, useRef } from 'react'
import { File, MousePointer2, Plus } from 'lucide-react'
import { useAppDispatch } from '../../../app/hooks'
import { canvasId } from '../utils/dropZones'
import { selectBlock } from '../store/selectionSlice'
import type { BlockId } from '../types'
import { Block } from './Block'
import { BlockRenderer } from './BlockRenderer'
import type { Device } from './Toolbar'

function EmptyCanvas() {
  return (
    <div className="empty">
      <div className="illustration" aria-hidden="true">
        <span><Plus size={30} /></span><MousePointer2 size={36} />
      </div>
      <h2>Start building</h2>
      <p>Drag a block here or choose one from the palette to add it.</p>
    </div>
  )
}

interface Props {
  ids: readonly BlockId[]
  preview: boolean
  device: Device
}

export function Canvas({ ids, preview, device }: Props) {
  const { setNodeRef, isOver } = useDroppable({ id: canvasId, disabled: preview })
  const rows = useMemo(() => ids.map(id => preview
    ? <BlockBoundary key={id} id={id} preview><BlockRenderer id={id} preview /></BlockBoundary>
    : <BlockBoundary key={id} id={id}><Block id={id} /></BlockBoundary>), [ids, preview])
  const dispatch = useAppDispatch()
  const previous = useRef(ids)
  useEffect(() => {
    if (ids.length === previous.current.length + 1) {
      const old = new Set(previous.current)
      const added = ids.find(id => !old.has(id))
      if (added) document.getElementById('block-' + added)?.scrollIntoView?.({ block: 'nearest' })
    }
    previous.current = ids
  }, [ids])
  return (
    <section id="canvas" tabIndex={-1} className="workspace" aria-label="Builder canvas"
      onClick={event => {
        if (!preview && !(event.target as Element).closest('.row, .block-error')) dispatch(selectBlock(null))
      }}>
      <div className="sheet" data-device={device}>
        <div className="caption"><File size={15} /><h2>{preview ? 'Preview' : 'Canvas'}</h2>
          <span role="status" aria-atomic="true">{ids.length} {ids.length === 1 ? 'block' : 'blocks'}</span>
        </div>
        <div className="canvas" ref={setNodeRef} data-over={isOver}>
          {!ids.length && (preview ? <p>Empty canvas</p> : <EmptyCanvas />)}
          {rows}
          {isOver && ids.length > 0 && <div className="end-marker" />}
        </div>
      </div>
    </section>
  )
}
