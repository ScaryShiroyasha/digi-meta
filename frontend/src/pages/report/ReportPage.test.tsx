/**
 * Test de interfaz: renderiza el formulario como lo vería un usuario y lo
 * usa con el teclado y el mouse (user-event), sin mirar detalles internos.
 */
import { QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen } from '@testing-library/react'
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

  it('propone la edición vigente según la fecha, sin pisar una elección manual', async () => {
    const user = renderPage()
    const edition = (await screen.findByLabelText('Edición')) as HTMLSelectElement
    const date = screen.getByLabelText('Fecha')
    // Espera a que carguen las ediciones (el select se habilita).
    await screen.findByRole('option', { name: 'BT-25 Dual Revolution' })

    // Los <input type="date"> se cambian de una vez (así los entrega el navegador).
    fireEvent.change(date, { target: { value: '2026-08-15' } })
    expect(edition.selectedOptions[0].textContent).toBe('BT-25 Dual Revolution')

    fireEvent.change(date, { target: { value: '2026-10-01' } })
    expect(edition.selectedOptions[0].textContent).toBe('BT-26 Timeless Bonds')

    // Si la persona elige otra a mano, cambiar la fecha ya no la pisa.
    await user.selectOptions(edition, 'BT-24 Time Stranger')
    fireEvent.change(date, { target: { value: '2026-06-01' } })
    expect(edition.selectedOptions[0].textContent).toBe('BT-24 Time Stranger')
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
