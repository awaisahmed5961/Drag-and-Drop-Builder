import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Provider } from 'react-redux'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, expect, it, vi } from 'vitest'
import { App } from '../App'
import { AppErrorBoundary } from './AppErrorBoundary'
import { createAppStore } from './store'

afterEach(() => {
  vi.doUnmock('../features/builder/components/BuilderLayout')
  vi.restoreAllMocks()
})

it('shows the real route loading state and retries a failed bundle without a page refresh', async () => {
  vi.spyOn(console, 'error').mockImplementation(() => {})
  vi.doMock('../features/builder/components/BuilderLayout', () => {
    throw new Error('Simulated network failure')
  })
  const user = userEvent.setup()
  render(
    <Provider store={createAppStore()}>
      <AppErrorBoundary>
        <MemoryRouter initialEntries={['/builder']}><App /></MemoryRouter>
      </AppErrorBoundary>
    </Provider>,
  )
  expect(screen.getByRole('status')).toHaveTextContent('Loading editor')
  const retry = await screen.findByRole('button', { name: 'Retry editor' })
  vi.doUnmock('../features/builder/components/BuilderLayout')
  await user.click(retry)
  expect(await screen.findByRole('heading', { name: 'Drag-and-Drop Builder' })).toBeVisible()
})
