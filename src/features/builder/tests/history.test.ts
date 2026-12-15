import { assert, expect, it } from 'vitest'
import { createAppStore } from '../../../app/store'
import { HISTORY_LIMIT, redo, undo } from '../store/history'
import { addBlock, deleteBlock, reorderBlock, replaceLayout, updateBlock } from '../store/layoutSlice'
import { selectBlock } from '../store/selectionSlice'
import { createBlock } from '../utils/createBlock'

it('undoes and redoes each layout operation with shared snapshots', () => {
  const { dispatch, getState } = createAppStore()
  const read = () => getState().builder
  const text = createBlock('text')
  const image = createBlock('image')
  const snapshots = [read().layout]
  for (const action of [
    addBlock(text), addBlock(image, 0),
    updateBlock({ id: text.id, type: 'text', changes: { text: 'Changed' } }),
    reorderBlock({ id: text.id, index: 0, parentId: null }),
    deleteBlock(text.id),
  ]) {
    dispatch(action)
    snapshots.push(read().layout)
  }
  expect(snapshots[2].blocks.map(b => b.id)).toEqual([image.id, text.id])
  expect(read().past).toHaveLength(5)
  for (const previous of snapshots.slice(0, -1).reverse()) {
    dispatch(undo())
    expect(read().layout).toBe(previous)
  }
  for (const next of snapshots.slice(1)) {
    dispatch(redo())
    expect(read().layout).toBe(next)
  }
})

it('keeps selection and no-ops out of history and discards redo on a new change', () => {
  const { dispatch, getState } = createAppStore()
  const block = createBlock('text')
  const id = block.id
  dispatch(addBlock(block))
  dispatch(selectBlock(id))
  dispatch(addBlock(block))
  dispatch(updateBlock({ id, type: 'text', changes: { text: 'Add your text here' } }))
  dispatch(deleteBlock('missing'))
  dispatch(reorderBlock({ id, index: 0, parentId: null }))
  expect(getState().builder.past).toHaveLength(1)
  dispatch(undo())
  expect(getState().builder.selectedBlockId).toBeNull()
  dispatch(selectBlock(null))
  expect(getState().builder.future).toHaveLength(1)
  dispatch(addBlock(createBlock('button')))
  expect(getState().builder.future).toHaveLength(0)
  dispatch(redo())
  expect(getState().builder.layout.blocks.map(b => b.type)).toEqual(['button'])
})

it('bounds history and treats imported documents as a fresh editing session', () => {
  const { dispatch, getState } = createAppStore()
  const text = createBlock('text')
  dispatch(addBlock(text))
  for (let i = 0; i < HISTORY_LIMIT + 5; i++) {
    dispatch(updateBlock({ id: text.id, type: 'text', changes: { text: String(i) } }))
  }
  expect(getState().builder.past).toHaveLength(HISTORY_LIMIT)
  dispatch(undo())
  dispatch(replaceLayout({ version: 1, blocks: [] }))
  expect(getState().builder).toMatchObject({ past: [], future: [], editGroup: null })
})

it('restores a deleted container and children together', () => {
  const { dispatch, getState } = createAppStore()
  const parent = createBlock('container')
  const child = { ...createBlock('paragraph'), parentId: parent.id }
  dispatch(addBlock(parent))
  dispatch(addBlock(child))
  dispatch(deleteBlock(parent.id))
  dispatch(undo())
  expect(getState().builder.layout.blocks).toEqual([parent, child])
})

it('removes the undo step when a field is restored during the same edit', () => {
  const { dispatch, getState } = createAppStore()
  const block = createBlock('text')
  dispatch(addBlock(block))
  const original = getState().builder.layout
  const edit = (text: string) =>
    dispatch(updateBlock({ id: block.id, type: 'text', changes: { text } }, 'field'))
  edit('Temporary')
  edit('Changed again')
  expect(getState().builder.past).toHaveLength(2)
  assert(block.type === 'text')
  edit(block.props.text)
  expect(getState().builder.layout).toBe(original)
  dispatch(undo())
  expect(getState().builder.layout.blocks).toHaveLength(0)
  dispatch(redo())
  expect(getState().builder.layout).toBe(original)
})
