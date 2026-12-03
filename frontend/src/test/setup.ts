// Se ejecuta antes de cada archivo de test (ver vite.config.ts → test.setupFiles).
// Agrega matchers como toBeInTheDocument() a expect().
import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterEach } from 'vitest'

// Desmonta lo que renderizó cada test para que no se mezclen entre sí.
afterEach(() => cleanup())
