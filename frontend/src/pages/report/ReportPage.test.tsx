/**
 * Test de interfaz: renderiza el formulario como lo vería un usuario y lo
 * usa con el teclado y el mouse (user-event), sin mirar detalles internos.
 */
import { QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { RouterProvider, createMemoryRouter } from 'react-router'
import { describe, expect, it } from 'vitest'
import { createQueryClient } from '@/app/queryClient'
import { ReportPage } from './ReportPage'

function renderPage() {
  const router = createMemoryRouter([{ path: '/', element: <ReportPage /> }])
  render(
    <QueryClientProvider client={createQueryClient()}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  )
  return userEvent.setup()
}

describe('ReportPage', () => {
  it('muestra los errores al enviar vacío', async () => {
    const user = renderPage()
    await user.click(await screen.findByRole('button', { name: 'Enviar reporte' }))
    expect(await screen.findByText('Elige la tienda que organizó el torneo.')).toBeInTheDocument()
    expect(screen.getByText('Indica la fecha del torneo.')).toBeInTheDocument()
    expect(screen.getAllByText('Elige el arquetipo, o márcalo como rogue.')).toHaveLength(4)
  })

  it('agrega o quita puestos al cambiar el tamaño del top', async () => {
    const user = renderPage()
    expect(await screen.findAllByLabelText('Es un deck rogue')).toHaveLength(4)
    await user.click(screen.getByLabelText('Top 8'))
    expect(screen.getAllByLabelText('Es un deck rogue')).toHaveLength(8)
    await user.click(screen.getByLabelText('Top 4'))
    expect(screen.getAllByLabelText('Es un deck rogue')).toHaveLength(4)
  })

  it('al marcar rogue cambia la lista de arquetipos por un campo de texto', async () => {
    const user = renderPage()
    const [firstRogue] = await screen.findAllByLabelText('Es un deck rogue')
    expect(screen.getByLabelText('Mazo del 1° lugar').tagName).toBe('SELECT')
    await user.click(firstRogue)
    expect(screen.getByLabelText('Mazo del 1° lugar').tagName).toBe('INPUT')
  })
})
