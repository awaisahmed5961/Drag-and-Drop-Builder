import { useEffect, useState } from 'react'
import { Download } from 'lucide-react'
import type { Layout } from '../types'
import { serializeLayout } from '../serialization/serialize'
import { LayoutError } from '../validation/validate'

export function ExportLink({ layout }: { layout: Layout }) {
  const [download, setDownload] = useState<{ layout: Layout; url: string }>()
  const [error, setError] = useState('')
  useEffect(() => {
    try {
      const blob = new Blob([serializeLayout(layout)], { type: 'application/json' })
      const url = URL.createObjectURL(blob)
      setDownload({ layout, url })
      setError('')
      return () => URL.revokeObjectURL(url)
    } catch (cause) {
      setError('Export failed. ' + (cause instanceof LayoutError ? cause.message : 'Could not prepare the download.'))
    }
  }, [layout])
  if (error) return <p role="alert">{error}</p>
  if (download?.layout !== layout) return null
  return <a href={download.url} download="builder-layout.json"><Download />Export JSON</a>
}
