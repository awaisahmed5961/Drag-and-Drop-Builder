import { Provider } from 'react-redux'
import { createAppStore } from './app/store'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { expect, it } from 'vitest'
import { App } from './App'

function renderRoute(path: string) {
  render(
    <MemoryRouter initialEntries={[path]}>
      <Provider store={createAppStore()}><App /></Provider>
    </MemoryRouter>,
  )
}

const builderHeading = { name: 'Drag-and-Drop Builder' }

it.each(['/', '/builder'])('shows the builder at %s', async (path) => {
  renderRoute(path)
  expect(await screen.findByRole('heading', builderHeading)).toBeVisible()
})

it('offers a way back to the builder from unknown routes', async () => {
  const user = userEvent.setup()
  renderRoute('/missing')
  expect(screen.getByRole('heading', { name: /404/ })).toBeVisible()
  await user.click(screen.getByRole('link', { name: 'Go to builder' }))
  expect(await screen.findByRole('heading', builderHeading)).toBeVisible()
})
