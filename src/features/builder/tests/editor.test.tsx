import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Provider } from 'react-redux'
import { expect, it } from 'vitest'
import { createAppStore } from '../../../app/store'
import { BuilderLayout } from '../components/BuilderLayout'
import { deserializeLayout } from '../serialization/deserialize'
import { serializeLayout } from '../serialization/serialize'
import { createBlock } from '../utils/createBlock'
import { webAddress } from '../validation/properties'
import type { BlockType } from '../types'

function setup() {
  const store = createAppStore()
  render(<Provider store={store}><BuilderLayout /></Provider>)
  return { user: userEvent.setup(), state: () => store.getState().builder }
}
const button = (name: string) => screen.getByRole('button', { name })
const edit = (label: string, value: string) => fireEvent.change(screen.getByLabelText(label), { target: { value } })

const types: BlockType[] = ['text', 'heading', 'paragraph', 'button', 'image', 'columns', 'container', 'divider', 'spacer']
it.each(types)('creates distinct valid %s blocks and round-trips their defaults', type => {
  const blocks = [createBlock(type), createBlock(type)]
  expect(blocks[0].id).not.toBe(blocks[1].id)
  expect(blocks[0]).toMatchObject({ type, parentId: null })
  expect(deserializeLayout(serializeLayout({ version: 1, blocks })).blocks).toEqual(blocks)
})

it('edits the new blocks and preserves settings in JSON and semantic preview', async () => {
  const { user, state } = setup()
  await user.click(button('Add Heading'))
  edit('Heading level', 'h3')
  edit('Text content', 'Our services')
  await user.click(button('Add Paragraph'))
  edit('Line height', '2')
  edit('Text content', 'Start here')
  await user.click(button('Add Columns'))
  edit('Column count', '3')
  edit('Third column', 'Design')
  await user.click(button('Add Divider'))
  edit('Thickness (px)', '4')
  await user.click(button('Add Spacer'))
  edit('Height (px)', '64')
  const saved = deserializeLayout(serializeLayout(state().layout))
  expect(saved).toEqual(state().layout)
  expect(saved.blocks[4].props).toEqual({ height: 64 })
  await user.click(button('Preview'))
  expect(screen.getByRole('heading', { name: 'Our services', level: 3 })).toBeVisible()
  expect(screen.getByText('Start here', { selector: 'p' })).toHaveProperty('style.lineHeight', '2')
  expect(screen.getByText('Design')).toBeVisible()
  expect(screen.getByRole('separator')).toHaveStyle({ height: '4px' })
})

it('groups typing by field focus and supports keyboard and toolbar history', async () => {
  const { user, state } = setup()
  expect(button('Undo')).toBeDisabled()
  await user.click(button('Add Paragraph'))
  const field = screen.getByLabelText('Text content')
  const original = (field as HTMLTextAreaElement).value
  await user.clear(field)
  await user.type(field, 'A single edit')
  expect(state().past).toHaveLength(2)
  await user.click(button('Undo'))
  expect(field).toHaveValue(original)
  await user.click(button('Redo'))
  expect(field).toHaveValue('A single edit')
  await user.keyboard('{Control>}z{/Control}')
  expect(field).toHaveValue(original)
  await user.keyboard('{Control>}{Shift>}Z{/Shift}{/Control}')
  expect(field).toHaveValue('A single edit')
})

it.each(['javascript:alert(1)', 'data:text/html,test', 'file:///etc', 'blob:https://example.org',
  '//example.org', '/\\example.org', 'https://u:p@example.org', 'https://', 'https://a\nb'])(
  'blocks invalid or unsafe URL %s', address => expect(webAddress.safeParse(address).success).toBe(false),
)
it.each(['', '/logo.png', 'http://example.org', 'https://example.org/a?q=b'])(
  'allows supported URL %s', address => expect(webAddress.safeParse(address).success).toBe(true),
)

it.each([
  ['heading', { text: 'Hi', level: 'script' }],
  ['paragraph', { text: 'Hi', lineHeight: '100' }],
  ['columns', { first: '', second: '', gap: -1 }],
  ['divider', { thickness: 0 }],
  ['spacer', { height: 9999 }],
])('rejects invalid %s properties on import', (type, props) => {
  const json = JSON.stringify({ version: 1, blocks: [{ id: 'a', type, parentId: null, props }] })
  expect(() => deserializeLayout(json)).toThrow()
})
