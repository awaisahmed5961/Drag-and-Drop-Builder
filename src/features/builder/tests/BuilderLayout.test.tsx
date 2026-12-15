import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Provider } from 'react-redux'
import { expect, it } from 'vitest'
import { createAppStore } from '../../../app/store'
import { BuilderLayout } from '../components/BuilderLayout'
import { selectBlocks, selectSelectedBlock } from '../store/selectors'

function setup() {
  const store = createAppStore()
  render(<Provider store={store}><BuilderLayout /></Provider>)
  return {
    user: userEvent.setup(),
    blocks: () => selectBlocks(store.getState()),
    selected: () => selectSelectedBlock(store.getState()),
  }
}

const button = (name: string) => screen.getByRole('button', { name })

it('creates unique blocks, selects one and deletes it through the properties panel', async () => {
  const { user, blocks, selected } = setup()
  expect(screen.getByText('Start building')).toBeVisible()
  for (const name of ['Text', 'Image', 'Button', 'Container', 'Text']) {
    await user.click(button('Add ' + name))
  }
  expect(new Set(blocks().map(block => block.id)).size).toBe(5)
  await user.click(button('image block'))
  expect(selected()?.type).toBe('image')
  expect(button('image block')).toHaveAttribute('aria-pressed', 'true')
  await user.click(button('Delete selected block'))
  expect(selected()).toBeNull()
  expect(blocks().map(block => block.type)).toEqual(['text', 'button', 'container', 'text'])
})

it('supports Enter and Delete without a pointer', async () => {
  const { user, blocks } = setup()
  button('Add Text').focus()
  await user.keyboard('{Enter}')
  button('text block').focus()
  await user.keyboard('{Delete}')
  expect(blocks()).toHaveLength(0)
  expect(screen.getByText('Start building')).toBeVisible()
})

it('keeps drag state out of Redux and discards a canceled keyboard drag', async () => {
  const { user, blocks } = setup()
  const initial = blocks()
  button('Add Text').focus()
  await user.keyboard('[Space]')
  expect(document.querySelector('.ghost')).toBeInTheDocument()
  expect(blocks()).toBe(initial)
  await user.keyboard('{Escape}')
  expect(blocks()).toBe(initial)
  expect(document.querySelector('.ghost')).not.toBeInTheDocument()
})

it('supports reordering without dragging and recovers focus after deletion', async () => {
  const { user, blocks } = setup()
  await user.click(button('Add Text'))
  await user.click(button('Add Image'))
  expect(button('Move down')).toBeDisabled()
  await user.click(button('Move up'))
  expect(blocks().map(block => block.type)).toEqual(['image', 'text'])
  expect(button('Move up')).toBeDisabled()
  await user.click(button('Delete selected block'))
  expect(button('text block')).toHaveFocus()
  await user.keyboard('{Delete}')
  expect(screen.getByRole('region', { name: 'Builder canvas' })).toHaveFocus()
  expect(screen.getByText('No block selected')).toBeVisible()
})

it('restores file trigger focus and keeps the selected block on Escape', async () => {
  const { user, selected } = setup()
  await user.click(button('Add Text'))
  await user.click(button('File'))
  expect(button('Close files')).toHaveFocus()
  await user.keyboard('{Escape}')
  expect(button('File')).toHaveFocus()
  expect(selected()?.type).toBe('text')
})

it('can collapse the editor without losing values', async () => {
  const { user } = setup()
  await user.click(button('Add Text'))
  await user.clear(screen.getByLabelText('Text content'))
  await user.type(screen.getByLabelText('Text content'), 'Keep me')
  await user.click(button('Text'))
  expect(screen.getByLabelText('Text content')).not.toBeVisible()
  await user.click(button('Text'))
  expect(screen.getByLabelText('Text content')).toHaveValue('Keep me')
})
