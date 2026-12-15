import { Navigate, Route, Routes } from 'react-router-dom'
import { lazy, Suspense, useState } from 'react'
import { NotFound } from './pages/NotFound'

function BuilderRoute() {
  // Remounting after a failed import creates a fresh lazy loader for the retry.
  const [Builder] = useState(() => lazy(async () => {
    const module = await import('./features/builder/components/BuilderLayout')
    return { default: module.BuilderLayout }
  }))
  return (
    <Suspense fallback={<section className="recovery-page" role="status">Loading editor…</section>}>
      <Builder />
    </Suspense>
  )
}

export function App() {
  return (
    <main>
      <Routes>
        <Route path="/" element={<Navigate to="/builder" replace />} />
        <Route path="/builder" element={<BuilderRoute />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </main>
  )
}
