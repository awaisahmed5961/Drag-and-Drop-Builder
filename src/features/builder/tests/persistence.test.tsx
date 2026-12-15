import { afterEach, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Provider } from 'react-redux'
import { createAppStore } from '../../../app/store'
import { LayoutFiles } from '../components/LayoutFiles'
import { deserializeLayout, readLayoutFile } from '../serialization/deserialize'
import { serializeLayout } from '../serialization/serialize'
import { saveLayout, loadLayout } from '../serialization/storage'
import { replaceLayout } from '../store/layoutSlice'
import { selectLayout } from '../store/selectors'
import { MAX_BLOCKS } from '../validation/layout'
import { LayoutError, validateLayout } from '../validation/validate'

const text = { type: 'text', id: 'title', parentId: 'group', props: { text: '<b>Title</b>', fontSize: 26 } }
const group = { type: 'container', id: 'group', parentId: null, props: { direction: 'column', padding: 0 } }
const layout = validateLayout({ version: 1, blocks: [group, text] })

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  localStorage.clear()
})

it('exports only the versioned document and preserves order, text and nesting', () => {
  const withUi = { ...layout, selectedBlockId: 'title', secret: 'private' }
  const json = serializeLayout(withUi)
  expect(JSON.parse(json)).toEqual(layout)
  expect(deserializeLayout(json)).toEqual(layout)
  saveLayout(layout)
  expect(loadLayout()).toEqual(layout)
})

it.each([
  '{',
  'null',
  '{"version":1,"blocks":[],"__proto__":{}}',
  '{"version":1,"blocks":{}}',
  '{"version":2,"blocks":[]}',
  '{"version":1,"blocks":[],"selectedBlockId":null}',
])('rejects malformed or unexpected input %s', json => {
  expect(() => deserializeLayout(json)).toThrow(LayoutError)
})

it.each([
  { ...text, type: 'unknown' },
  { ...text, id: 'group' },
  { ...text, props: { ...text.props, hidden: true } },
  { ...text, extra: true },
  { ...text, props: { text: 'x'.repeat(3001) } },
  { ...text, props: { text: 'ok', color: 'red' } },
  { ...text, type: 'button', props: { href: 'javascript:alert(1)', label: 'go' } },
  { ...text, type: 'image', props: { src: 'data:text/html,unsafe', alt: '' } },
  { ...text, type: 'image', props: { src: 'https://user:pass@example.org', alt: '' } },
  { ...text, type: 'image', props: { src: '/photo', alt: '', width: 4097 } },
])('rejects an invalid block %#', block => {
  expect(() => deserializeLayout(JSON.stringify({ version: 1, blocks: [group, block] }))).toThrow(LayoutError)
})

it('checks byte and block limits before processing', async () => {
  const file = new File(['x'.repeat(2 ** 21 + 1)], 'large.json')
  await expect(readLayoutFile(file)).rejects.toThrow(/2 MiB/)
  expect(() => deserializeLayout('😀'.repeat(600000))).toThrow(/2 MiB/)
  const blocks = Array.from({ length: MAX_BLOCKS + 1 }, (_, id) => ({ ...group, id: String(id) }))
  expect(() => validateLayout({ version: 1, blocks })).toThrow(/at most/)
})

it('handles missing, corrupted and inaccessible storage', () => {
  expect(() => loadLayout()).toThrow(/No layout/)
  vi.spyOn(Storage.prototype, 'getItem').mockReturnValueOnce('broken')
  expect(() => loadLayout()).toThrow(/Invalid JSON/)
  vi.spyOn(window, 'localStorage', 'get').mockImplementation(() => { throw new Error('denied') })
  expect(() => loadLayout()).toThrow(/unavailable/)
  expect(() => saveLayout(layout)).toThrow(/unavailable/)
})

it('shows failures without changing the current document and confirms replacement', async () => {
  const user = userEvent.setup()
  const store = createAppStore()
  store.dispatch(replaceLayout(layout))
  render(<Provider store={store}><LayoutFiles /></Provider>)
  await user.click(screen.getByRole('button', { name: 'File' }))
  vi.spyOn(Storage.prototype, 'setItem').mockImplementationOnce(() => { throw new Error('quota') })
  await user.click(screen.getByText('Save locally'))
  expect(screen.getByText(/Save failed/)).toBeVisible()
  vi.spyOn(Storage.prototype, 'getItem').mockReturnValueOnce('bad')
  await user.click(screen.getByText('Load local save'))
  expect(screen.getByText(/Load failed/)).toBeVisible()
  saveLayout({ version: 1, blocks: [] })
  await user.click(screen.getByText('Load local save'))
  expect(selectLayout(store.getState())).toEqual(layout)
  await user.click(screen.getByText('Replace canvas'))
  expect(selectLayout(store.getState()).blocks).toEqual([])
})

it('downloads only layout JSON, rejects a bad file, and restores a valid upload', async () => {
  const user = userEvent.setup()
  const store = createAppStore()
  store.dispatch(replaceLayout(layout))
  const create = vi.fn(() => 'blob:test-layout')
  const revoke = vi.fn()
  const nativeURL = URL
  class TestURL extends nativeURL {
    static createObjectURL = create
    static revokeObjectURL = revoke
  }
  vi.stubGlobal('URL', TestURL)
  const view = render(<Provider store={store}><LayoutFiles /></Provider>)
  await user.click(screen.getByRole('button', { name: 'File' }))
  const link = await screen.findByRole('link', { name: 'Export JSON' })
  expect(link).toHaveAttribute('download', 'builder-layout.json')
  expect(link).toHaveAttribute('href', 'blob:test-layout')
  expect(create).toHaveBeenCalledWith(expect.objectContaining({ type: 'application/json', size: serializeLayout(layout).length }))
  async function upload(json: string) {
    const file = new File([json], 'layout.json', { type: 'application/json' })
    Object.defineProperty(file, 'arrayBuffer', { value: async () => new TextEncoder().encode(json).buffer })
    await user.upload(screen.getByLabelText('Import JSON'), file)
  }
  await upload('{')
  expect(await screen.findByRole('alert')).toHaveTextContent(/Invalid JSON/)
  await upload(JSON.stringify({ version: 1, blocks: [{ ...group, type: 'unknown' }] }))
  expect(await screen.findByRole('alert')).toHaveTextContent(/unsupported/)
  await upload(JSON.stringify({ version: 1, blocks: [group, group] }))
  expect(await screen.findByRole('alert')).toHaveTextContent(/unique/)
  expect(selectLayout(store.getState())).toEqual(layout)
  await upload(serializeLayout({ version: 1, blocks: [] }))
  await user.click(await screen.findByRole('button', { name: 'Replace canvas' }))
  expect(selectLayout(store.getState()).blocks).toHaveLength(0)
  view.unmount()
  expect(revoke).toHaveBeenCalledWith('blob:test-layout')
})

it('preserves original styling defaults for version 1 documents and round-trips custom styles', () => {
  const restored = deserializeLayout(JSON.stringify({ version: 1, blocks: [
    { id: 'button', type: 'button', parentId: null, props: { label: 'Go', href: '' } },
    { id: 'photo', type: 'image', parentId: null, props: { src: '/photo', alt: '' } },
    group,
    { id: 'rounded', type: 'image', parentId: null, props: {
      src: '/rounded', alt: '', borderRadius: 22, shadow: 'strong', objectPosition: 'left',
    } },
  ] }))
  expect(restored.blocks[0].props).toMatchObject({ borderRadius: 8, paddingX: 16, paddingY: 9, fontWeight: 'semibold' })
  expect(restored.blocks[1].props).toMatchObject({ borderRadius: 0, shadow: 'none' })
  expect(restored.blocks[2].props).toMatchObject({ borderWidth: 1, borderStyle: 'dashed' })
  expect(deserializeLayout(serializeLayout(restored))).toEqual(restored)
})

it.each([
  { borderRadius: [0, 0, 0, -1] }, { borderWidth: [1, 2, 3] }, { paddingX: [12, 257] },
  { borderWidth: 25 }, { borderRadius: -2 }, { borderStyle: 'inherit' }, { borderColor: 'var(--unsafe)' },
  { shadow: 'url(https://example.org)' }, { paddingX: 257 }, { fontWeight: 'other' },
])('rejects invalid button styling %#', patch => {
  expect(() => validateLayout({ version: 1, blocks: [
    { id: 'cta', type: 'button', parentId: null, props: { label: 'Go', href: '', ...patch } },
  ] })).toThrow(LayoutError)
})

it('round trips independent corners, borders and padding', () => {
  const layout = validateLayout({ version: 1, blocks: [{
    id: 'custom', parentId: null, type: 'button',
    props: { label: 'Go', href: '', borderRadius: [8, 12, 0, 6], borderWidth: [0, 1, 2, 3], paddingX: [8, 24] },
  }] })
  expect(deserializeLayout(serializeLayout(layout))).toEqual(layout)
})
