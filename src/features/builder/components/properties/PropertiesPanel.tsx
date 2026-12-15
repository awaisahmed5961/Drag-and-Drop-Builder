import { nanoid } from '@reduxjs/toolkit'
import { useRef, useState } from 'react'
import { ArrowDown, ArrowUp, ChevronDown, MousePointerClick, SlidersHorizontal, Trash2 } from 'lucide-react'
import { useAppDispatch, useAppSelector } from '../../../../app/hooks'
import { useSelectedBlock } from '../../hooks/useSelectedBlock'
import { useBlockActions } from '../../hooks/useBlockActions'
import { selectSiblings } from '../../store/selectors'
import { selectBlock } from '../../store/selectionSlice'
import { updateBlock } from '../../store/layoutSlice'
import type { Block } from '../../types'
import { BlockLabel } from '../Palette'
import { ParagraphEditor, HeadingEditor, ColumnsEditor, DividerEditor, SpacerEditor, ButtonEditor, ContainerEditor, ImageEditor, TextEditor } from './Editors'
import './properties.css'

function BlockEditor({ block, group }: { block: Block; group: React.RefObject<string | undefined> }) {
  const dispatch = useAppDispatch()
  const { id, type, props } = block
  const thirdOccupied = useAppSelector(state => type === 'columns' && selectSiblings(state, id, 3).length > 0)
  switch (type) {
    case 'paragraph':
      return <ParagraphEditor value={props} change={changes => dispatch(updateBlock({ id, type, changes }, group.current))} />
    case 'heading':
      return <HeadingEditor value={props} change={changes => dispatch(updateBlock({ id, type, changes }, group.current))} />
    case 'columns':
      return <ColumnsEditor thirdOccupied={thirdOccupied} value={props} change={changes => dispatch(updateBlock({ id, type, changes }, group.current))} />
    case 'divider':
      return <DividerEditor value={props} change={changes => dispatch(updateBlock({ id, type, changes }, group.current))} />
    case 'spacer':
      return <SpacerEditor value={props} change={changes => dispatch(updateBlock({ id, type, changes }, group.current))} />
    case 'text':
      return <TextEditor value={props} change={changes => dispatch(updateBlock({ id, type, changes }, group.current))} />
    case 'button':
      return <ButtonEditor value={props} change={changes => dispatch(updateBlock({ id, type, changes }, group.current))} />
    case 'image':
      return <ImageEditor value={props} change={changes => dispatch(updateBlock({ id, type, changes }, group.current))} />
    case 'container':
      return <ContainerEditor value={props} change={changes => dispatch(updateBlock({ id, type, changes }, group.current))} />
  }
}

function SelectedProperties({ block }: { block: Block }) {
  const dispatch = useAppDispatch()
  const group = useRef<string | undefined>(undefined)
  const [collapsed, setCollapsed] = useState(false)
  const index = useAppSelector(state => selectSiblings(state, block.parentId, block.column).indexOf(block.id))
  const count = useAppSelector(state => selectSiblings(state, block.parentId, block.column).length)
  const { move, remove } = useBlockActions(block.id)
  return (
    <>
      {block.column && <button className="parent-link" onClick={() => dispatch(selectBlock(block.parentId))}>
        ← Columns · Column {block.column}
      </button>}
      <div className="selection">
        <button className="toggle-editor" aria-expanded={!collapsed} aria-controls="editor"
          onClick={() => setCollapsed(!collapsed)}>
          <BlockLabel type={block.type} /><ChevronDown size={16} />
        </button>
        <button aria-label="Delete selected block" title="Delete selected block" onClick={remove}>
          <Trash2 size={17} />
        </button>
      </div>
      <div id="editor" hidden={collapsed}>
        <div className="position">
          <span role="status" aria-atomic="true">Block {index + 1} of {count}</span>
          <button aria-label="Move up" title="Move up" disabled={index <= 0} onClick={() => move(-1)}>
            <ArrowUp size={17} />
          </button>
          <button aria-label="Move down" title="Move down" disabled={index >= count - 1} onClick={() => move(1)}>
            <ArrowDown size={17} />
          </button>
        </div>
        <div className="editor"
          onFocusCapture={event => {
            if (event.target.matches('input, textarea')) group.current = nanoid()
          }}
          onBlurCapture={() => { group.current = undefined }}>
          <BlockEditor block={block} group={group} />
        </div>
      </div>
    </>
  )
}

export function PropertiesPanel() {
  const selected = useSelectedBlock()
  return (
    <aside id="properties" tabIndex={-1} className="properties" aria-label="Properties">
      <h2><SlidersHorizontal />Properties</h2>
      {selected ? <SelectedProperties key={selected.id} block={selected} /> : (
        <div className="hint">
          <MousePointerClick size={25} />
          <h3>No block selected</h3>
          <p>Select a block on the canvas to edit its properties.</p>
        </div>
      )}
    </aside>
  )
}
