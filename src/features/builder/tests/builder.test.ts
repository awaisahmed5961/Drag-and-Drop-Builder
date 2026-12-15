import { expect, it } from 'vitest'
import { createAppStore } from '../../../app/store'
import { deserializeLayout } from '../serialization/deserialize'
import { serializeLayout } from '../serialization/serialize'
import { addBlock, deleteBlock, reorderBlock, replaceLayout, updateBlock } from '../store/layoutSlice'
import { selectBlock } from '../store/selectionSlice'
import { selectBlockById, selectChildren, selectLayout, selectSelectedBlock, selectSelectedBlockId } from '../store/selectors'
import { layoutSchema } from '../validation/layout'

const layout = layoutSchema.parse({
  version: 1,
  blocks: [
    { id: 'outer', parentId: null, type: 'container', props: { direction: 'row' } },
    { id: 'inner', parentId: 'outer', type: 'container', props: { direction: 'column' } },
    { id: 'text', parentId: 'inner', type: 'text', props: { text: 'Hello' } },
    { id: 'cta', parentId: null, type: 'button', props: { label: 'Go', href: '/' } },
    { id: 'img', parentId: null, type: 'image', props: { src: '/logo.svg', alt: 'Logo' } },
  ],
})

function setup() {
  const store = createAppStore()
  for (const block of layout.blocks) store.dispatch(addBlock(block))
  return store
}

it('adds blocks once and rejects invalid parents', () => {
  const { dispatch, getState } = setup()
  dispatch(addBlock(layout.blocks[0]))
  dispatch(addBlock({ ...layout.blocks[0], id: 'bad', parentId: 'text' }))
  expect(selectLayout(getState())).toEqual(layout)
})

it('derives selection from the latest matching block', () => {
  const { dispatch, getState } = setup()
  dispatch(selectBlock('img'))
  dispatch(updateBlock({ id: 'img', type: 'image', changes: { alt: 'New' } }))
  dispatch(updateBlock({ id: 'img', type: 'text', changes: { text: 'Wrong type' } }))
  expect(selectSelectedBlock(getState())?.props).toMatchObject({ src: '/logo.svg', alt: 'New' })
  dispatch(selectBlock(null))
  expect(selectSelectedBlock(getState())).toBeNull()
  dispatch(selectBlock('missing'))
  expect(selectSelectedBlockId(getState())).toBeNull()
})

it('moves by final sibling index and supports reparenting', () => {
  const { dispatch, getState } = setup()
  const ids = (parent: string | null) => selectChildren(getState(), parent).map(b => b.id)
  dispatch(reorderBlock({ id: 'outer', parentId: null, index: 1 }))
  expect(ids(null)).toEqual(['cta', 'outer', 'img'])
  dispatch(reorderBlock({ id: 'img', parentId: 'inner', index: 0 }))
  expect(ids('inner')).toEqual(['img', 'text'])
  expect(ids(null)).toEqual(['cta', 'outer'])
})

it('ignores cycles and out-of-range moves', () => {
  const { dispatch, getState } = setup()
  dispatch(reorderBlock({ id: 'outer', parentId: 'inner', index: 0 }))
  dispatch(reorderBlock({ id: 'img', parentId: null, index: 99 }))
  expect(selectLayout(getState())).toEqual(layout)
})

it('clears selection only when its subtree is removed', () => {
  const { dispatch, getState } = setup()
  dispatch(selectBlock('text'))
  dispatch(deleteBlock('img'))
  expect(selectSelectedBlockId(getState())).toBe('text')
  dispatch(deleteBlock('outer'))
  expect(selectSelectedBlockId(getState())).toBeNull()
  expect(selectLayout(getState()).blocks.map(b => b.id)).toEqual(['cta'])
})

it('round-trips only the layout and clears selection on replacement', () => {
  const { dispatch, getState } = setup()
  dispatch(selectBlock('text'))
  const restored = deserializeLayout(serializeLayout(selectLayout(getState())))
  expect(restored).toEqual(layout)
  dispatch(replaceLayout(restored))
  expect(selectSelectedBlockId(getState())).toBeNull()
})

it.each([
  [...layout.blocks, layout.blocks[0]],
  [{ ...layout.blocks[0], parentId: 'outer' }],
  [{ ...layout.blocks[0], parentId: 'unknown' }],
  [{ ...layout.blocks[0], props: { direction: 'invalid' } }],
].map(blocks => ({ blocks })))('rejects invalid layout %#', ({ blocks }) => {
  expect(() => deserializeLayout(JSON.stringify({ version: 1, blocks }))).toThrow()
})

it('preserves unchanged references through nested edits and reordering', () => {
  const { dispatch, getState } = setup()
  const before = getState()
  dispatch(updateBlock({ id: 'text', type: 'text', changes: { text: 'Edited' } }))
  const edited = getState()
  expect(selectBlockById(edited, 'text')).not.toBe(selectBlockById(before, 'text'))
  for (const id of ['inner', 'outer', 'cta', 'img']) {
    expect(selectBlockById(edited, id)).toBe(selectBlockById(before, id))
  }
  dispatch(reorderBlock({ id: 'img', parentId: null, index: 0 }))
  for (const { id } of layout.blocks) {
    expect(selectBlockById(getState(), id)).toBe(selectBlockById(edited, id))
  }
})
