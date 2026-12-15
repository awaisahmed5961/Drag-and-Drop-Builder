import { memo, useMemo } from 'react'
import { useDraggable, useDroppable } from '@dnd-kit/core'
import { useCombinedRefs } from '@dnd-kit/utilities'
import { GripVertical, Trash2 } from 'lucide-react'
import { useAppDispatch, useAppSelector } from '../../../app/hooks'
import { useBlockActions } from '../hooks/useBlockActions'
import { selectBlock } from '../store/selectionSlice'
import { selectBlockById, selectSelectedBlockId } from '../store/selectors'
import { rowId } from '../utils/dropZones'
import { Columns } from './Columns'
import type { BlockId, BlockType } from '../types'
import { BlockRenderer } from './BlockRenderer'

type Controls = Pick<ReturnType<typeof useDraggable>, 'attributes' | 'listeners' | 'setActivatorNodeRef'>

const BlockControls = memo(function BlockControls({
  id, type, attributes, listeners, setActivatorNodeRef,
}: Controls & { id: BlockId; type: BlockType }) {
  const dispatch = useAppDispatch()
  const { remove } = useBlockActions(id)
  const selected = useAppSelector(state => selectSelectedBlockId(state) === id)
  return (
    <>
      <button type="button" id={'block-' + id} className="block-face" ref={setActivatorNodeRef}
        {...attributes} {...listeners} aria-label={type + ' block'}
        aria-describedby={[attributes['aria-describedby'], 'content-' + id].join(' ')}
        aria-keyshortcuts="Delete" aria-pressed={selected}
        onPointerDown={event => {
          if (event.pointerType !== 'touch' || (event.target as Element).closest('.grip')) {
            listeners?.onPointerDown?.(event)
          }
        }} onClick={() => dispatch(selectBlock(id))}
        onKeyDown={event => {
          if (event.key === 'Delete' && !attributes['aria-pressed']) remove()
          else listeners?.onKeyDown?.(event)
        }}>
        <span className="grip" aria-hidden="true"><GripVertical size={18} /></span>
        <span id={'content-' + id} className="render-area">{type === 'columns' ? 'Columns' : <BlockRenderer id={id} />}</span>
      </button>
      <button className="remove" aria-label={'Delete ' + type + ' block'}
        onClick={remove}><Trash2 size={16} /></button>
    </>
  )
})

// Sorting uses an insertion marker and overlay, so no per-row transforms or
// useSortable's per-item array slices are needed.
export const Block = memo(function Block({ id, zone }: { id: BlockId; zone?: string }) {
  const type = useAppSelector(state => selectBlockById(state, id)?.type)
  const data = useMemo(() => ({ id, type }), [id, type])
  const key = rowId(id, zone)
  const drag = useDraggable({ id: key, data })
  const drop = useDroppable({ id: key })
  const ref = useCombinedRefs(drag.setNodeRef, drop.setNodeRef)
  if (!type) return null
  return (
    <div ref={ref} className="row" data-type={type} data-before={drop.isOver} data-dragging={drag.isDragging}>
      <BlockControls id={id} type={type} attributes={drag.attributes}
        listeners={drag.listeners} setActivatorNodeRef={drag.setActivatorNodeRef} />
      {type === 'columns' && <Columns id={id} />}
    </div>
  )
})
