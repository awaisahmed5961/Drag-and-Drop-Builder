import type { ReactNode } from 'react'
import type { LucideIcon } from 'lucide-react'
import styles from './PageMessage.module.css'

interface PageMessageProps {
  icon: LucideIcon
  title: string
  children: ReactNode
}

export function PageMessage({ icon: Icon, title, children }: PageMessageProps) {
  return (
    <section className={styles.page}>
      <Icon aria-hidden="true" size={40} />
      <h1>{title}</h1>
      {children}
    </section>
  )
}
