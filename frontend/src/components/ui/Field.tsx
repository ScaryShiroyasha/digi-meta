/**
 * Piezas de formulario: etiqueta, control (input/select) y mensaje de error.
 * Los controles usan forwardRef implícito de React 19 (ref como prop), así
 * funcionan directo con register() de react-hook-form.
 */
import type { InputHTMLAttributes, ReactNode, Ref, SelectHTMLAttributes } from 'react'
import { CircleAlert, TriangleAlert } from 'lucide-react'

export const controlClass =
  'h-10 w-full rounded-md border border-linea-2 bg-noche px-3 text-sm text-tinta placeholder:text-tinta-3 transition-colors hover:border-tinta-3 focus-visible:border-acento aria-[invalid=true]:border-peligro disabled:opacity-60'

interface FieldProps {
  label: string
  htmlFor: string
  hint?: string
  /** Aviso que NO impide enviar el formulario (a diferencia de `error`). */
  warning?: string | null
  error?: string
  className?: string
  children: ReactNode
}

/**
 * Etiqueta + control + un mensaje debajo. Prioridad: error > aviso > pista.
 * Los tres usan el mismo id que espera aria-describedby del control.
 */
export function Field({ label, htmlFor, hint, warning, error, className = '', children }: FieldProps) {
  return (
    <div className={`flex flex-col gap-1.5 ${className}`}>
      <label htmlFor={htmlFor} className="text-sm font-medium text-tinta">
        {label}
      </label>
      {children}
      {error ? (
        <FieldError id={`${htmlFor}-error`}>{error}</FieldError>
      ) : warning ? (
        <p id={`${htmlFor}-hint`} role="status" className="flex items-start gap-1.5 text-xs text-tinta-2">
          <TriangleAlert aria-hidden className="mt-px size-3.5 shrink-0 text-acento" />
          {warning}
        </p>
      ) : hint ? (
        <p id={`${htmlFor}-hint`} className="text-xs text-tinta-3">
          {hint}
        </p>
      ) : null}
    </div>
  )
}

export function FieldError({ id, children }: { id?: string; children: ReactNode }) {
  return (
    <p id={id} role="alert" className="flex items-start gap-1.5 text-xs text-peligro">
      <CircleAlert aria-hidden className="mt-px size-3.5 shrink-0" />
      {children}
    </p>
  )
}

export function Input({
  className = '',
  ref,
  ...rest
}: InputHTMLAttributes<HTMLInputElement> & { ref?: Ref<HTMLInputElement> }) {
  return <input ref={ref} className={`${controlClass} ${className}`} {...rest} />
}

export function Select({
  className = '',
  ref,
  children,
  ...rest
}: SelectHTMLAttributes<HTMLSelectElement> & { ref?: Ref<HTMLSelectElement> }) {
  return (
    <select ref={ref} className={`${controlClass} pr-8 ${className}`} {...rest}>
      {children}
    </select>
  )
}
