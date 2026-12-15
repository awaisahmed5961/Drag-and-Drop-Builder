import { useLayoutEffect, useRef, useState } from 'react'
import { ChevronDown, FolderOpen, Save, Upload, X } from 'lucide-react'
import { useAppDispatch, useAppSelector, useAppStore } from '../../../app/hooks'
import { readLayoutFile } from '../serialization/deserialize'
import { ExportLink } from './ExportLink'
import { loadLayout, saveLayout } from '../serialization/storage'
import { replaceLayout } from '../store/layoutSlice'
import { selectLayout } from '../store/selectors'
import type { Layout } from '../types'
import { LayoutError } from '../validation/validate'

function message(error: unknown) {
  return error instanceof LayoutError ? error.message : 'The layout could not be processed.'
}

function FileActions() {
  const layout = useAppSelector(selectLayout)
  const dispatch = useAppDispatch()
  const store = useAppStore()
  const request = useRef(0)
  // A file read can finish after the panel closes or another request starts.
  useLayoutEffect(() => () => { request.current++ }, [])
  const [pending, setPending] = useState<{ next: Layout; original: Layout } | null>(null)
  const [busy, setBusy] = useState(false)
  const [status, setStatus] = useState('')
  const [error, setError] = useState('')
  const [inputKey, setInputKey] = useState(0)

  function restore(next: Layout, original: Layout, confirmed = false) {
    if (selectLayout(store.getState()) !== original) {
      setPending(null)
      setError('The canvas changed. Load or import again to replace it.')
      return
    }
    if (original.blocks.length && !confirmed) {
      setPending({ next, original })
      return
    }
    dispatch(replaceLayout(next))
    setPending(null)
    setStatus('Layout restored.')
  }

  function save() {
    setError('')
    setStatus('')
    try {
      saveLayout(layout)
      setStatus('Saved in this browser.')
    } catch (cause) {
      setError('Save failed. ' + message(cause))
    }
  }

  async function read(file?: File) {
    setError('')
    setStatus('')
    const ticket = ++request.current
    setBusy(true)
    try {
      const next = file ? await readLayoutFile(file) : loadLayout()
      if (request.current !== ticket) return
      restore(next, layout)
    } catch (cause) {
      if (request.current !== ticket) return
      setError((file ? 'Import failed. ' : 'Load failed. ') + message(cause))
    } finally {
      if (request.current === ticket) {
        setBusy(false)
        setInputKey(key => key + 1)
      }
    }
  }

  if (pending) return (
    <>
      <p role="alert">Replace the current canvas with {pending.next.blocks.length} {pending.next.blocks.length === 1 ? 'block' : 'blocks'}? Unsaved edits will be lost.</p>
      <button onClick={() => restore(pending.next, pending.original, true)}>Replace canvas</button>
      <button autoFocus onClick={() => setPending(null)}>Cancel</button>
    </>
  )

  return (
    <>
      <button disabled={busy} onClick={save}><Save />Save locally</button>
      <button disabled={busy} onClick={() => read()}><FolderOpen />Load local save</button>
      <hr />
      <ExportLink layout={layout} />
      <label>
        <Upload />Import JSON
        <input aria-label="Import JSON" key={inputKey} type="file" accept=".json,application/json" disabled={busy}
          onChange={event => {
            const file = event.target.files?.[0]
            if (file) void read(file)
          }} />
      </label>
      {error && <p role="alert">{error}</p>}
      <p role="status">{busy ? 'Checking layout…' : status || 'One local save per browser. JSON files can be moved between devices.'}</p>
    </>
  )
}

export function LayoutFiles() {
  const trigger = useRef<HTMLButtonElement>(null)
  function close() {
    setOpen(false)
    trigger.current?.focus()
  }
  const [open, setOpen] = useState(false)
  return (
    <div className="layout-files"
      onBlur={event => {
        if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) setOpen(false)
      }}
      onKeyDown={event => {
      if (open && event.key === 'Escape') {
        event.stopPropagation()
        close()
      }
    }}>
      <button ref={trigger} className="file-toggle" aria-controls={open ? "file-actions" : undefined} aria-expanded={open} onClick={() => setOpen(!open)}>
        File <ChevronDown size={15} />
      </button>
      {open && <>
        <div className="file-backdrop" onClick={close} />
        <section id="file-actions" aria-label="Layout files" className="file-actions">
          <div>Layout files<button autoFocus aria-label="Close files" onClick={close}><X /></button></div>
          <FileActions />
        </section>
      </>}
    </div>
  )
}
