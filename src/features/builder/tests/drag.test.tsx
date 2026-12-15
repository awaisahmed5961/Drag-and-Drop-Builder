import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Provider } from 'react-redux'
import { afterEach, expect, it, vi } from 'vitest'
import { createAppStore } from '../../../app/store'
import { BuilderLayout } from '../components/BuilderLayout'

afterEach(() => vi.restoreAllMocks())

// jsdom has no layout engine. Supply geometry only, keeping the actual dnd-kit sensors.
function setup(scrollOffset = 0) {
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
    const scrollTop = this.closest('.workspace')?.scrollTop ?? 0
    if (this.matches('.canvas')) return new DOMRect(200, -scrollTop, 500, 600 + scrollOffset)
    if (this.matches('.workspace')) return new DOMRect(200, 0, 500, 600)
    if (this.matches('.ghost')) return this.parentElement!.getBoundingClientRect()
    if (this.style.position === 'fixed') {
      const { left, top, width, height } = this.style
      return new DOMRect(parseFloat(left), parseFloat(top), parseFloat(width), parseFloat(height))
    }
    if (this.matches('.column-slot')) {
      const first = this.getAttribute('aria-label') === 'Column 1'
      return new DOMRect(first ? 240 : 450, 80, 190, 160)
    }
    const row = this.closest('.row')
    if (row) return new DOMRect(220, 20 - scrollTop + Array.from(document.querySelectorAll('.row')).indexOf(row) * 80, 460, 60)
    return new DOMRect(0, 0, 100, 60)
  })
  const store = createAppStore()
  render(<Provider store={store}><BuilderLayout /></Provider>)
  const workspace = screen.getByRole('region', { name: 'Builder canvas' })
  workspace.style.overflow = 'auto'
  workspace.scrollTop = scrollOffset
  return { workspace, user: userEvent.setup(), state: () => store.getState().builder }
}
const button = (name: string) => screen.getByRole('button', { name })

it('moves a palette item into the canvas via keyboard and commits one undo step', async () => {
  const { user, state } = setup()
  await user.click(button('Add Text'))
  const before = state()
  button('Add Image').focus()
  await user.keyboard('[Space]')
  await user.keyboard('{ArrowRight}')
  await waitFor(() => expect(document.querySelector('.row')).toHaveAttribute('data-before', 'true'))
  expect(state()).toBe(before)
  await user.keyboard('[Space]')
  expect(state().layout.blocks.map(b => b.type)).toEqual(['image', 'text'])
  expect(state().past).toHaveLength(2)
  await user.click(button('Undo'))
  expect(state().layout).toBe(before.layout)
})

it('reorders on drop and announces the destination', async () => {
  const { user, state } = setup()
  await user.click(button('Add Text'))
  await user.click(button('Add Button'))
  const before = state()
  button('text block').focus()
  await user.keyboard('[Space]')
  await waitFor(() => expect(document.querySelectorAll(".row")[1]).toHaveAttribute("data-before", "true"))
  await user.keyboard('{ArrowDown}')
  expect(state()).toBe(before)
  await user.keyboard('[Space]')
  expect(state().layout.blocks.map(b => b.type)).toEqual(['button', 'text'])
  expect(await screen.findByText(/Dropped text block at position 2 of 2/)).toBeInTheDocument()
  expect(state().past).toHaveLength(3)
})

it('leaves the entire document unchanged when released outside', async () => {
  const { user, state } = setup()
  const before = state()
  const target = button('Add Text')
  await user.pointer([
    { keys: '[MouseLeft>]', target, coords: { x: 10, y: 10 } },
    { target, coords: { x: 40, y: 30 } },
    { target, coords: { x: 130, y: 70 } },
  ])
  expect(document.querySelector('.ghost')).toBeInTheDocument()
  await user.pointer('[/MouseLeft]')
  expect(state()).toBe(before)
  expect(document.querySelector('.ghost')).not.toBeInTheDocument()
})

it('commits only the final pointer position and undoes the entire insertion', async () => {
  const { user, state } = setup()
  const before = state()
  const target = button('Add Paragraph')
  const canvas = screen.getByRole('region', { name: 'Builder canvas' })
  await user.pointer([
    { keys: '[MouseLeft>]', target, coords: { x: 25, y: 25 } },
    { target, coords: { x: 55, y: 25 } },
    { target: canvas, coords: { x: 250, y: 50 } },
    { target: canvas, coords: { x: 340, y: 110 } },
  ])
  expect(state()).toBe(before)
  await user.pointer('[/MouseLeft]')
  expect(state().layout.blocks.map(block => block.type)).toEqual(['paragraph'])
  expect(state().past).toHaveLength(1)
  await user.click(button('Undo'))
  expect(state().layout).toBe(before.layout)
  await user.click(button('Redo'))
  expect(state().layout.blocks).toHaveLength(1)
})

it('announces the committed count when dropping into an empty column', async () => {
  const { user, state } = setup()
  await user.click(button('Add Columns'))
  button('Add Heading').focus()
  await user.keyboard('[Space]')
  await user.keyboard('{ArrowRight}')
  await waitFor(() => expect(document.querySelector('.row')).toHaveAttribute('data-before', 'true'))
  await user.keyboard('{ArrowRight}')
  await waitFor(() => expect(document.querySelector('.column-slot')).toHaveAttribute('data-over', 'true'))
  await user.keyboard('[Space]')
  expect(state().layout.blocks[1].column).toBe(1)
  expect(await screen.findByText('Dropped heading block at column 1, position 1 of 1.')).toBeInTheDocument()
})

it('enters the visible rows when dragging from the palette into a scrolled canvas', async () => {
  const { user, state } = setup(80)
  await user.click(button('Add Text'))
  await user.click(button('Add Button'))
  button('Add Heading').focus()
  await user.keyboard('[Space]')
  await user.keyboard('{ArrowRight}')
  await waitFor(() => expect(document.querySelectorAll('.row')[1]).toHaveAttribute('data-before', 'true'))
  await user.keyboard('[Space]')
  expect(state().layout.blocks.map(block => block.type)).toEqual(['text', 'heading', 'button'])
})

it('moves back from the end marker to the previous insertion point', async () => {
  const { user, state } = setup()
  await user.click(button('Add Text'))
  await user.click(button('Add Image'))
  button('Add Heading').focus()
  await user.keyboard('[Space]')
  await user.keyboard('{ArrowRight}{ArrowDown}{ArrowDown}')
  await waitFor(() => expect(document.querySelector('.end-marker')).toBeInTheDocument())
  await user.keyboard('{ArrowUp}')
  await waitFor(() => expect(document.querySelectorAll('.row')[1]).toHaveAttribute('data-before', 'true'))
  await user.keyboard('[Space]')
  expect(state().layout.blocks.map(block => block.type)).toEqual(['text', 'heading', 'image'])
})

it('reveals the row above the viewport when moving a palette block up', async () => {
  const { user, workspace, state } = setup(80)
  await user.click(button('Add Text'))
  await user.click(button('Add Button'))
  button('Add Heading').focus()
  await user.keyboard('[Space]')
  await user.keyboard('{ArrowRight}')
  await waitFor(() => expect(document.querySelectorAll('.row')[1]).toHaveAttribute('data-before', 'true'))
  await user.keyboard('{ArrowUp}')
  expect(workspace.scrollTop).toBeLessThan(40)
  // jsdom changes scrollTop without emitting a browser scroll event.
  fireEvent.scroll(workspace)
  await waitFor(() => expect(document.querySelector('.row')).toHaveAttribute('data-before', 'true'))
  await user.keyboard('[Space]')
  expect(state().layout.blocks.map(block => block.type)).toEqual(['heading', 'text', 'button'])
})
