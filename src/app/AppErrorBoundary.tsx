import type { ReactNode } from 'react'
import { ErrorBoundary } from '../shared/components/ErrorBoundary'
import { ExportLink } from '../features/builder/components/ExportLink'
import { selectLayout } from '../features/builder/store/selectors'
import { useAppSelector } from './hooks'

function Recovery({ retry }: { retry: () => void }) {
  const layout = useAppSelector(selectLayout)
  return (
    <main className="recovery-page">
      <section className="recovery">
        <h1 role="alert">The editor ran into a problem</h1>
        <p>{layout.blocks.length
          ? 'Your layout is still in memory. Retry the editor or export a copy before reloading.'
          : 'Retry the editor. If it still won’t open, check your connection and reload the page.'}</p>
        <div>
          <button autoFocus onClick={retry}>Retry editor</button>
          {layout.blocks.length > 0
            ? <ExportLink layout={layout} />
            : <button onClick={() => window.location.reload()}>Reload page</button>}
        </div>
      </section>
    </main>
  )
}

export function AppErrorBoundary({ children }: { children: ReactNode }) {
  return (
    <ErrorBoundary fallback={retry => <Recovery retry={retry} />}>
      {children}
    </ErrorBoundary>
  )
}
