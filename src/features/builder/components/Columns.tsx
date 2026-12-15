import { BlockBoundary } from './Recovery'
import { memo } from 'react'
import { shallowEqual } from 'react-redux'
import { useDroppable } from '@dnd-kit/core'
import { Plus } from 'lucide-react'
import { useAppDispatch, useAppSelector } from '../../../app/hooks'
import { addBlock } from '../store/layoutSlice'
import { selectBlock } from '../store/selectionSlice'
import { selectBlockById, selectBlocks, selectSiblings } from '../store/selectors'
import { createBlock } from '../utils/createBlock'
import { MAX_BLOCKS } from '../validation/layout'
import { columnZone } from '../utils/dropZones'
import { Block } from './Block'
import { BlockRenderer } from './BlockRenderer'

const choices = ['heading', 'paragraph', 'image', 'button', 'text', 'divider', 'spacer'] as const

interface ColumnProps {
  parentId: string
  column: number
  intro: string
  preview: boolean
}

function ColumnEditor({ parentId, column, intro, ids }: Omit<ColumnProps, 'preview'> & { ids: readonly string[] }) {
  const dispatch = useAppDispatch()
  const full = useAppSelector(state => selectBlocks(state).length >= MAX_BLOCKS)
  const zone = columnZone(parentId, column)
  const { setNodeRef, isOver } = useDroppable({ id: zone })
  return (
    <section className="column-slot" ref={setNodeRef} data-over={isOver} aria-label={'Column ' + column}>
      <div className="slot-heading">
        <span>Column {column}</span>
        {!full && <label className="slot-add">
          <Plus size={15} />Add
          <select aria-label={'Add block to column ' + column} value=""
            onChange={event => {
              const type = choices.find(choice => choice === event.target.value)
              if (!type) return
              const block = { ...createBlock(type), parentId, column }
              dispatch(addBlock(block))
              dispatch(selectBlock(block.id))
              requestAnimationFrame(() => document.getElementById('block-' + block.id)?.focus())
            }}>
            <option value="" disabled>Choose a block</option>
            {choices.map(choice => <option key={choice} value={choice}>{choice[0].toUpperCase() + choice.slice(1)}</option>)}
          </select>
        </label>}
      </div>
      {intro && <span className="column-intro">{intro}</span>}
      {ids.map(id => <BlockBoundary key={id} id={id}><Block id={id} zone={zone} /></BlockBoundary>)}
      {!ids.length && !intro && <span className="slot-empty">Drop a block here</span>}
      {isOver && <div className="end-marker" />}
    </section>
  )
}

function Column({ parentId, column, intro, preview }: ColumnProps) {
  const ids = useAppSelector(state => selectSiblings(state, parentId, column), shallowEqual)
  if (!preview) return <ColumnEditor {...{ parentId, column, intro, ids }} />
  return (
    <span className="column-preview">
      {intro && <span className="column-intro">{intro}</span>}
      {ids.map(id => <BlockBoundary key={id} id={id} preview><BlockRenderer id={id} preview /></BlockBoundary>)}
    </span>
  )
}

export const Columns = memo(function Columns({ id, preview = false }: { id: string; preview?: boolean }) {
  const layout = useAppSelector(state => selectBlockById(state, id))
  if (layout?.type !== 'columns') return null
  const { count, gap, first, second, third } = layout.props
  const Tag = preview ? 'span' : 'div'
  return (
    <Tag className="columns-content" style={{ gap }}>
      {[first, second, third].slice(0, Number(count)).map((intro, i) =>
        <Column key={i + 1} parentId={id} column={i + 1} intro={intro} preview={preview} />)}
    </Tag>
  )
})
