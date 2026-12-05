/**
 * Ingreso para reporteros (sesión de Django, ver ADR 0002).
 *
 * Hoy sólo existe la interfaz: el envío está desconectado.
 * TODO(Fase 4): pedir /api/auth/csrf/, hacer POST /api/auth/login/ con
 * useMutation, guardar al usuario (GET /api/auth/me/) y redirigir a /reportar.
 */
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Info } from 'lucide-react'
import { USING_MOCK_DATA } from '@/api/client'
import { Button } from '@/components/ui/Button'
import { cardClass } from '@/components/ui/Card'
import { Field, Input } from '@/components/ui/Field'

interface LoginValues {
  username: string
  password: string
}

export function LoginPage() {
  const [notConnected, setNotConnected] = useState(false)
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginValues>({ defaultValues: { username: '', password: '' } })

  return (
    <div className="mx-auto flex max-w-sm flex-col gap-8 py-4 sm:py-10">
      <div>
        <h1 className="text-2xl sm:text-3xl">Ingresar</h1>
        <p className="mt-2 text-tinta-2">
          Para reportar torneos necesitas una cuenta de reportero. Las crea el equipo de moderación.
        </p>
      </div>

      <form
        noValidate
        className={`flex flex-col gap-5 p-5 sm:p-6 ${cardClass}`}
        onSubmit={handleSubmit(() => setNotConnected(USING_MOCK_DATA))}
      >
        <Field label="Usuario" htmlFor="username" error={errors.username?.message}>
          <Input
            id="username"
            autoComplete="username"
            aria-invalid={!!errors.username}
            aria-describedby={errors.username ? 'username-error' : undefined}
            {...register('username', { required: 'Escribe tu usuario.' })}
          />
        </Field>
        <Field label="Contraseña" htmlFor="password" error={errors.password?.message}>
          <Input
            id="password"
            type="password"
            autoComplete="current-password"
            aria-invalid={!!errors.password}
            aria-describedby={errors.password ? 'password-error' : undefined}
            {...register('password', { required: 'Escribe tu contraseña.' })}
          />
        </Field>
        <Button type="submit" className="mt-1 w-full">
          Ingresar
        </Button>
        {notConnected && (
          <p role="status" className="flex gap-2 rounded-md border border-linea-2 px-3 py-2.5 text-sm text-tinta-2">
            <Info aria-hidden className="mt-0.5 size-4 shrink-0 text-tinta-3" />
            Modo demo: el ingreso todavía no está conectado a un servidor.
          </p>
        )}
      </form>
    </div>
  )
}
