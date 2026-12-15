import type { ReactNode } from 'react'
import { ErrorBoundary } from '../../../shared/components/ErrorBoundary'
import { useBlockActions } from '../hooks/useBlockActions'

export function CanvasBoundary({ children }: { children: ReactNode }) {
  return (
    <ErrorBoundary fallback={retry => (
      <section id="canvas" tabIndex={-1} className="recovery canvas-error">
        <h2 role="alert">The canvas couldn’t be displayed</h2>
        <p>Your layout is still in memory. Retry or use the toolbar to undo the last change.</p>
        <button onClick={retry}>Retry canvas</button>
      </section>
    )}>
      {children}
    </ErrorBoundary>
  )
}

function BlockFailure({ id, retry, preview }: { id: string; retry: () => void; preview: boolean }) {
  const { remove } = useBlockActions(id)
  return (
    <span className="recovery block-error" id={'block-' + id} tabIndex={-1}>
      <strong role="alert">This block couldn’t be displayed</strong>
      <span>
        <button onClick={retry}>Retry block</button>
        {!preview && <button onClick={remove}>Delete block</button>}
      </span>
    </span>
  )
}

export function BlockBoundary({ id, children, preview = false }: {
  id: string
  children: ReactNode
  preview?: boolean
}) {
  return (
    <ErrorBoundary fallback={retry => <BlockFailure id={id} retry={retry} preview={preview} />}>
      {children}
    </ErrorBoundary>
  )
}
