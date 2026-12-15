import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Provider } from 'react-redux'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { AppErrorBoundary } from '../../../app/AppErrorBoundary'
import { createAppStore } from '../../../app/store'
import { BuilderLayout } from '../components/BuilderLayout'
import { LayoutFiles } from '../components/LayoutFiles'
import { addBlock } from '../store/layoutSlice'
import { selectLayout } from '../store/selectors'
import { createBlock } from '../utils/createBlock'

const faults = vi.hoisted(() => ({ block: '', canvas: false }))

vi.mock('../components/Canvas', async importOriginal => {
  const { Canvas } = await importOriginal<typeof import('../components/Canvas')>()
  return { Canvas: (props: React.ComponentProps<typeof Canvas>) => {
    if (faults.canvas) throw new Error('Canvas test error')
    return <Canvas {...props} />
  } }
})

vi.mock('../components/BlockRenderer', async importOriginal => {
  const { BlockRenderer } = await importOriginal<typeof import('../components/BlockRenderer')>()
  return { BlockRenderer: (props: React.ComponentProps<typeof BlockRenderer>) => {
    if (props.id === faults.block) throw new Error('Block test error')
    return <BlockRenderer {...props} />
  } }
})

beforeEach(() => {
  vi.spyOn(console, 'error').mockImplementation(() => {})
})
afterEach(() => {
  faults.block = ''
  faults.canvas = false
  vi.restoreAllMocks()
})

const button = (name: string) => screen.getByRole('button', { name })

function setup() {
  const store = createAppStore()
  const text = createBlock('text')
  store.dispatch(addBlock(text))
  store.dispatch(addBlock(createBlock('button')))
  return { store, text, user: userEvent.setup() }
}

it('isolates a broken block, keeps other blocks editable and retries without losing changes', async () => {
  const { store, text, user } = setup()
  faults.block = text.id
  render(<Provider store={store}><BuilderLayout /></Provider>)
  expect(screen.getByRole('alert')).toHaveTextContent(/block couldn’t be displayed/)
  await user.click(button('button block'))
  await user.type(screen.getByLabelText('Button label'), '!')
  const before = store.getState()
  faults.block = ''
  await user.click(button('Retry block'))
  expect(button('text block')).toBeVisible()
  expect(screen.getByText('Click me!', { selector: 'span' })).toBeVisible()
  expect(store.getState()).toBe(before)
})

it('deletes a failed block and supports undo', async () => {
  const { store, text, user } = setup()
  faults.block = text.id
  render(<Provider store={store}><BuilderLayout /></Provider>)
  await user.click(button('Delete block'))
  expect(selectLayout(store.getState()).blocks).toHaveLength(1)
  faults.block = ''
  await user.click(button('Undo'))
  expect(button('text block')).toBeVisible()
})

it('keeps file controls available when the canvas fails', async () => {
  const { store, user } = setup()
  const before = store.getState()
  faults.canvas = true
  render(<Provider store={store}><BuilderLayout /></Provider>)
  expect(button('File')).toBeEnabled()
  expect(button('Add Text')).toBeVisible()
  faults.canvas = false
  await user.click(button('Retry canvas'))
  expect(button('text block')).toBeVisible()
  expect(store.getState()).toBe(before)
})

it('remounts the application with the original Redux store after a crash', async () => {
  const { store, user } = setup()
  const before = store.getState()
  let failed = true
  function Editor() {
    if (failed) throw new Error('Private diagnostics')
    return <BuilderLayout />
  }
  render(<Provider store={store}><AppErrorBoundary><Editor /></AppErrorBoundary></Provider>)
  expect(screen.queryByText(/Private diagnostics/)).toBeNull()
  failed = false
  await user.click(button('Retry editor'))
  expect(button('text block')).toBeVisible()
  expect(store.getState()).toBe(before)
})

async function delayedImport() {
  const user = userEvent.setup()
  const store = createAppStore()
  render(<Provider store={store}><LayoutFiles /></Provider>)
  await user.click(button('File'))
  const file = new File(['{}'], 'layout.json', { type: 'application/json' })
  let resolve!: (buffer: ArrayBuffer) => void
  const read = new Promise<ArrayBuffer>(done => { resolve = done })
  Object.defineProperty(file, 'arrayBuffer', { value: () => read })
  await user.upload(screen.getByLabelText('Import JSON'), file)
  expect(screen.getByText('Checking layout…')).toBeVisible()
  expect(button('Load local save')).toBeDisabled()
  async function finish() {
    await act(async () => {
      resolve(new TextEncoder().encode(JSON.stringify({ version: 1, blocks: [createBlock('image')] })).buffer)
      await read
    })
  }
  return { store, finish, user }
}

it('ignores an import that completes after the file panel closes', async () => {
  const { store, finish, user } = await delayedImport()
  await user.click(button('Close files'))
  await finish()
  expect(selectLayout(store.getState()).blocks).toHaveLength(0)
})

it('protects edits made while a file is being read', async () => {
  const { store, finish } = await delayedImport()
  const text = createBlock('text')
  act(() => { store.dispatch(addBlock(text)) })
  await finish()
  expect(screen.getByText(/canvas changed/)).toBeVisible()
  expect(selectLayout(store.getState()).blocks).toEqual([text])
})

it('rechecks the document when a user confirms replacement', async () => {
  const { store, user } = setup()
  render(<Provider store={store}><LayoutFiles /></Provider>)
  await user.click(button('File'))
  await user.click(button('Save locally'))
  await user.click(button('Load local save'))
  act(() => { store.dispatch(addBlock(createBlock('heading'))) })
  const before = store.getState()
  await user.click(button('Replace canvas'))
  expect(screen.getByText(/canvas changed/)).toBeVisible()
  expect(store.getState()).toBe(before)
  localStorage.clear()
})

it('limits preview failures to the affected block and keeps destructive actions out of preview', async () => {
  const { store, text, user } = setup()
  render(<Provider store={store}><BuilderLayout /></Provider>)
  faults.block = text.id
  await user.click(button('Preview'))
  expect(button('Retry block')).toBeVisible()
  expect(screen.queryByRole('button', { name: 'Delete block' })).toBeNull()
  expect(screen.getByText('Click me')).toBeVisible()
})
