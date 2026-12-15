import { FileQuestionMark } from 'lucide-react'
import { Link } from 'react-router-dom'
import { PageMessage } from '../shared/components/PageMessage'

export function NotFound() {
  return (
    <PageMessage icon={FileQuestionMark} title="404 — Page not found">
      <Link to="/builder">Go to builder</Link>
    </PageMessage>
  )
}
