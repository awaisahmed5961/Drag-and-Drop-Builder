import { fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Provider } from 'react-redux'
import { expect, it } from 'vitest'
import { createAppStore } from '../../../app/store'
import { BuilderLayout } from '../components/BuilderLayout'
import { deserializeLayout } from '../serialization/deserialize'
import { serializeLayout } from '../serialization/serialize'
import { addBlock, deleteBlock, reorderBlock, updateBlock } from '../store/layoutSlice'
import { selectSiblings } from '../store/selectors'
import { undo, redo } from '../store/history'
import { createBlock } from '../utils/createBlock'

it('edits heading and paragraph beside an image and renders both columns in preview', async () => {
  const user = userEvent.setup()
  const store = createAppStore()
  render(<Provider store={store}><BuilderLayout /></Provider>)
  await user.click(screen.getByRole('button', { name: 'Add Columns' }))
  const add = (column: number, type: string) =>
    user.selectOptions(screen.getByLabelText('Add block to column ' + column), type)
  await add(1, 'heading')
  fireEvent.change(screen.getByLabelText('Text content'), { target: { value: 'About us' } })
  await add(1, 'paragraph')
  fireEvent.change(screen.getByLabelText('Text content'), { target: { value: 'Our team' } })
  await add(2, 'image')
  fireEvent.change(screen.getByLabelText('Image URL'), { target: { value: '/photo.jpg' } })
  fireEvent.change(screen.getByLabelText('Alternative text'), { target: { value: 'Team photo' } })
  const layout = store.getState().builder.layout
  expect(deserializeLayout(serializeLayout(layout))).toEqual(layout)
  expect(layout.blocks.map(b => b.column)).toEqual([undefined, 1, 1, 2])
  await user.click(screen.getByRole('button', { name: 'Preview' }))
  const canvas = within(screen.getByRole('region', { name: 'Builder canvas' }))
  const heading = canvas.getByRole('heading', { name: 'About us' })
  const image = canvas.getByAltText('Team photo')
  fireEvent.load(image)
  expect(image).toHaveAttribute('src', '/photo.jpg')
  expect(heading.parentElement).toContainElement(canvas.getByText('Our team'))
  expect(heading.parentElement).not.toContainElement(image)
  expect(canvas.queryByRole('combobox')).toBeNull()
})

it('moves across columns and the root, and deletes the whole subtree in one operation', () => {
  const { dispatch, getState } = createAppStore()
  const layout = createBlock('columns')
  const parentId = layout.id
  const first = { ...createBlock('heading'), parentId, column: 1 }
  const last = { ...createBlock('image'), parentId, column: 2 }
  for (const block of [layout, first, last]) dispatch(addBlock(block))
  dispatch(reorderBlock({ id: first.id, parentId, column: 2, index: 0 }))
  expect(selectSiblings(getState(), parentId, 2)).toEqual([first.id, last.id])
  dispatch(undo())
  expect(selectSiblings(getState(), parentId, 1)).toEqual([first.id])
  dispatch(redo())
  dispatch(reorderBlock({ id: first.id, parentId: null, index: 0 }))
  dispatch(deleteBlock(parentId))
  expect(getState().builder.layout.blocks).toEqual([{ ...createBlock('heading'), id: first.id }])
  dispatch(undo())
  expect(getState().builder.layout.blocks).toHaveLength(3)
})

it('rejects invalid slots and prevents hiding a populated third column', () => {
  const { dispatch, getState } = createAppStore()
  const parent = createBlock('columns')
  const id = parent.id
  const child = { ...createBlock('button'), parentId: id, column: 3 }
  dispatch(addBlock(parent))
  dispatch(addBlock(child))
  expect(getState().builder.layout.blocks).toHaveLength(1)
  expect(() => deserializeLayout(JSON.stringify({ version: 1, blocks: [parent, child] }))).toThrow()
  dispatch(updateBlock({ id, type: 'columns', changes: { count: '3' } }))
  dispatch(addBlock(child))
  const before = getState()
  dispatch(updateBlock({ id, type: 'columns', changes: { count: '2' } }))
  dispatch(addBlock({ ...createBlock('columns'), parentId: id, column: 1 }))
  dispatch(addBlock({ ...createBlock('text'), column: 1 }))
  expect(getState()).toBe(before)
})

it('keeps the column editor open when the last introductory text is cleared', async () => {
  const user = userEvent.setup()
  render(<Provider store={createAppStore()}><BuilderLayout /></Provider>)
  await user.click(screen.getByRole('button', { name: 'Add Columns' }))
  await user.click(screen.getByText('Optional introductory text'))
  const field = screen.getByLabelText('First column')
  await user.type(field, 'Title')
  await user.clear(field)
  expect(field.closest('details')).toHaveAttribute('open')
  expect(field).toHaveFocus()
})
