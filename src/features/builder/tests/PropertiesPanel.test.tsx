import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Provider } from 'react-redux'
import { expect, it } from 'vitest'
import { createAppStore } from '../../../app/store'
import { BuilderLayout } from '../components/BuilderLayout'
import { addBlock, updateBlock } from '../store/layoutSlice'
import { selectSelectedBlock } from '../store/selectors'
import { selectBlock } from '../store/selectionSlice'
import type { BlockType } from '../types'
import { createBlock } from '../utils/createBlock'

function setup(type: BlockType) {
  const store = createAppStore()
  const block = createBlock(type)
  store.dispatch(addBlock(block))
  store.dispatch(selectBlock(block.id))
  render(<Provider store={store}><BuilderLayout /></Provider>)
  return {
    user: userEvent.setup(),
    props: () => selectSelectedBlock(store.getState())?.props,
  }
}

function edit(label: string, value: string) {
  fireEvent.change(screen.getByLabelText(label), { target: { value } })
}

it('renders text literally and keeps the last valid size during edits', async () => {
  const { user, props } = setup('text')
  edit('Text content', '<b>Hello</b>')
  edit('Font size (px)', '32')
  edit('Text color', '#123456')
  edit('Text alignment', 'center')
  expect(screen.getByText('<b>Hello</b>', { selector: 'span' })).toHaveStyle({
    fontSize: '32px', color: '#123456', textAlign: 'center',
  })
  const size = screen.getByLabelText('Font size (px)')
  await user.clear(size)
  await user.type(size, '-2')
  expect(size).toBeInvalid()
  expect(props()).toMatchObject({ fontSize: 32 })
  await user.tab()
  expect(size).toHaveValue('32')
})

it('updates image dimensions, fit and alt text and recovers from load errors', () => {
  setup('image')
  edit('Image URL', '/photo.jpg')
  edit('Alternative text', 'A mountain')
  edit('Width (px)', '200')
  edit('Height (px)', '150')
  edit('Object fit', 'contain')
  const image = screen.getByAltText('A mountain')
  expect(image).toHaveStyle({ width: '200px', height: '150px', objectFit: 'contain' })
  fireEvent.error(image)
  expect(screen.getByText(/Image unavailable/)).toBeVisible()
  edit('Image URL', '/new.jpg')
  expect(screen.getByAltText('A mountain')).toHaveAttribute('src', '/new.jpg')
})

it('keeps links inactive during editing and rejects unsafe addresses', async () => {
  const { user, props } = setup('button')
  edit('Button label', 'Learn more')
  edit('Background color', '#123456')
  edit('Text color', '#abcdef')
  edit('Button alignment', 'right')
  edit('URL', '/learn')
  edit('URL', 'javascript:alert(1)')
  expect(screen.getByLabelText('URL')).toBeInvalid()
  expect(props()).toMatchObject({ href: '/learn' })
  expect(screen.queryByRole('link', { name: 'Learn more' })).toBeNull()
  const button = screen.getByText('Learn more')
  expect(button).toHaveStyle({ backgroundColor: '#123456', color: '#abcdef' })
  expect(button.parentElement).toHaveStyle({ textAlign: 'right' })
  await user.click(screen.getByRole('button', { name: 'Preview' }))
  expect(screen.getByRole('link', { name: 'Learn more' })).toHaveAttribute('href', '/learn')
})

it('supports container styling, automatic sizing and switching selections', async () => {
  const { user } = setup('container')
  edit('Background color picker', '#dddddd')
  edit('Padding (px)', '0')
  edit('Width (px)', '220')
  edit('Height (px)', '180')
  const container = screen.getByText('Empty container')
  expect(container).toHaveStyle({ padding: '0px', width: '220px', height: '180px', backgroundColor: '#dddddd' })
  edit('Height (px)', '')
  expect(container).toHaveStyle({ height: 'auto' })
  await user.click(screen.getByRole('button', { name: 'Add Text' }))
  expect(screen.queryByLabelText('Padding (px)')).toBeNull()
  await user.click(container)
  expect(screen.getByLabelText('Width (px)')).toHaveValue('220')
})

it('rejects invalid patches dispatched outside the form', () => {
  const store = createAppStore()
  const block = createBlock('button')
  store.dispatch(addBlock(block))
  store.dispatch(updateBlock({ id: block.id, type: 'button', changes: { href: '//other.host' } }))
  store.dispatch(updateBlock({ id: block.id, type: 'button', changes: { color: 'invalid' } }))
  expect(store.getState().builder.layout.blocks[0]).toEqual(block)
})

it('applies button shape and spacing to the editor and live link, including undo/redo', async () => {
  const { user } = setup('button')
  edit('URL', '/next')
  edit('Border radius (px)', '28')
  edit('Border width (px)', '3')
  edit('Border color', '#225588')
  edit('Border style', 'dotted')
  edit('Shadow', 'medium')
  edit('Font size (px)', '18')
  edit('Weight', 'bold')
  edit('Horizontal padding (px)', '24')
  edit('Vertical padding (px)', '12')
  const styles = {
    borderRadius: '28px', borderWidth: '3px', borderStyle: 'dotted',
    borderColor: '#225588', fontSize: '18px', fontWeight: '700',
    paddingInline: '24px', paddingBlock: '12px',
  }
  const button = screen.getByText('Click me', { selector: 'span' })
  expect(button).toHaveStyle(styles)
  expect(button.style.boxShadow).toContain('12px')
  await user.click(screen.getByRole('button', { name: 'Undo' }))
  expect(button.style.paddingBlock).toBe('9px')
  await user.click(screen.getByRole('button', { name: 'Redo' }))
  await user.click(screen.getByRole('button', { name: 'Preview' }))
  expect(screen.getByRole('link', { name: 'Click me' })).toHaveStyle(styles)
})

it('styles the actual image and retains the last valid radius', () => {
  const { props } = setup('image')
  edit('Image URL', '/cover.jpg')
  edit('Alternative text', 'Cover')
  edit('Image alignment', 'right')
  edit('Object position', 'top')
  edit('Border radius (px)', '40')
  edit('Border width (px)', '2')
  edit('Border color', '#abcdef')
  edit('Shadow', 'soft')
  const image = screen.getByAltText('Cover')
  fireEvent.load(image)
  expect(getComputedStyle(image).objectPosition).toBe('50% 0%')
  expect(image).toHaveStyle({
    borderRadius: '40px', borderWidth: '2px', borderColor: '#abcdef',
    marginLeft: 'auto',
  })
  edit('Border radius (px)', '-1')
  expect(screen.getByLabelText('Border radius (px)')).toBeInvalid()
  expect(props()).toMatchObject({ borderRadius: 40, shadow: 'soft' })
})

it('supports removing the default container border and changing its radius', () => {
  setup('container')
  edit('Border width (px)', '0')
  edit('Border radius (px)', '20')
  expect(screen.queryByLabelText('Border style')).toBeNull()
  expect(screen.getByText('Empty container')).toHaveStyle({ borderWidth: '0px', borderRadius: '20px' })
})

it('edits image corners independently and restores separate values on undo', async () => {
  const { user, props } = setup('image')
  edit('Image URL', '/photo.png')
  edit('Border radius (px)', '8')
  await user.click(screen.getByRole('button', { name: 'Unlink border radius' }))
  edit('Top right radius (px)', '18')
  edit('Bottom left radius (px)', '28')
  edit('Bottom right radius (px)', '1025')
  expect(props()).toMatchObject({ borderRadius: [8, 18, 8, 28] })
  expect(document.querySelector('.image-frame img')).toHaveStyle({ borderRadius: '8px 18px 8px 28px' })
  await user.click(screen.getByRole('button', { name: 'Link border radius' }))
  expect(props()).toMatchObject({ borderRadius: 8 })
  await user.click(screen.getByRole('button', { name: 'Undo' }))
  expect(screen.getByLabelText('Bottom left radius (px)')).toHaveValue('28')
})

it('preserves button padding on unlink and renders separate sides in preview', async () => {
  const { user, props } = setup('button')
  edit('URL', '/start')
  await user.click(screen.getByRole('button', { name: 'Unlink padding' }))
  expect(props()).toMatchObject({ paddingX: [16, 16], paddingY: [9, 9] })
  edit('Right padding (px)', '32')
  edit('Top padding (px)', '4')
  await user.click(screen.getByRole('button', { name: 'Preview' }))
  expect(screen.getByRole('link', { name: 'Click me' })).toHaveStyle({
    paddingInline: '16px 32px', paddingBlock: '4px 9px',
  })
})

it('collapses sections independently and applies separate container sides', async () => {
  const { user } = setup('container')
  await user.click(screen.getByText('Fill'))
  expect(screen.getByText('Fill').closest('details')).not.toHaveAttribute('open')
  await user.click(screen.getByRole('button', { name: 'Unlink border width' }))
  await user.click(screen.getByRole('button', { name: 'Unlink padding' }))
  edit('Left border width (px)', '5')
  edit('Bottom padding (px)', '12')
  expect(screen.getByText('Empty container')).toHaveStyle({
    borderWidth: '1px 1px 1px 5px', padding: '24px 24px 12px 24px',
  })
})
