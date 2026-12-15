import { ChevronDown } from 'lucide-react'
import type { ReactNode } from 'react'

export function PropertyGroup({ title, children }: { title: string; children: ReactNode }) {
  return (
    <details className="property-group" open>
      <summary>{title}<ChevronDown size={16} aria-hidden="true" /></summary>
      <div className="property-fields">{children}</div>
    </details>
  )
}
