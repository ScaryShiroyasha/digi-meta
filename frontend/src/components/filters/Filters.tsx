/**
 * Filtros que leen y escriben la URL. Cada control cambia un parámetro
 * (?formato=, ?tienda=...) y la página vuelve a pedir datos porque cambia
 * la queryKey. No hay estado duplicado: la URL es la única fuente de verdad.
 */
import { useQuery } from '@tanstack/react-query'
import { X } from 'lucide-react'
import { useId } from 'react'
import type { ReactNode } from 'react'
import { useSearchParams } from 'react-router'
import { queries } from '@/api/queries'
import { Button } from '@/components/ui/Button'
import { Input, Select } from '@/components/ui/Field'
import { Segmented } from '@/components/ui/Segmented'
import { PERIODS, countActive, readPeriod, withParam } from '@/lib/filters'
import type { PeriodKey } from '@/lib/filters'
import { FORMATS, FORMAT_LABELS } from '@/lib/labels'

/** Hook pequeño: lee un parámetro y devuelve una función para cambiarlo. */
function useParam(key: string) {
  const [params, setParams] = useSearchParams()
  const set = (value: string | undefined) =>
    // replace: true evita llenar el historial con un paso por cada filtro.
    setParams((current) => withParam(current, key, value), { replace: true })
  return [params.get(key) ?? '', set] as const
}

function LabeledControl({
  label,
  children,
  id,
}: {
  label: string
  id: string
  children: ReactNode
}) {
  return (
    <div className="flex min-w-0 flex-col gap-1">
      <label htmlFor={id} className="text-xs text-tinta-3">
        {label}
      </label>
      {children}
    </div>
  )
}

export function PeriodFilter() {
  const [params, setParams] = useSearchParams()
  return (
    <Segmented<PeriodKey>
      name="periodo"
      label="Período"
      value={readPeriod(params)}
      options={PERIODS.map((p) => ({ value: p.key, label: p.label }))}
      onChange={(value) =>
        setParams((current) => withParam(current, 'periodo', value), { replace: true })
      }
    />
  )
}

export function FormatFilter() {
  const id = useId()
  const [value, setValue] = useParam('formato')
  return (
    <LabeledControl label="Formato" id={id}>
      <Select id={id} value={value} onChange={(e) => setValue(e.target.value || undefined)}>
        <option value="">Todos</option>
        {FORMATS.map((f) => (
          <option key={f} value={f}>
            {FORMAT_LABELS[f]}
          </option>
        ))}
      </Select>
    </LabeledControl>
  )
}

export function StoreFilter() {
  const id = useId()
  const [value, setValue] = useParam('tienda')
  const stores = useQuery(queries.stores())
  return (
    <LabeledControl label="Tienda" id={id}>
      <Select
        id={id}
        value={value}
        onChange={(e) => setValue(e.target.value || undefined)}
        disabled={stores.isPending}
      >
        <option value="">Todas</option>
        {stores.data?.map((s) => (
          <option key={s.id} value={s.id}>
            {s.name} ({s.city})
          </option>
        ))}
      </Select>
    </LabeledControl>
  )
}

export function ArchetypeFilter() {
  const id = useId()
  const [value, setValue] = useParam('arquetipo')
  const archetypes = useQuery(queries.archetypes())
  return (
    <LabeledControl label="Arquetipo en el top" id={id}>
      <Select
        id={id}
        value={value}
        onChange={(e) => setValue(e.target.value || undefined)}
        disabled={archetypes.isPending}
      >
        <option value="">Cualquiera</option>
        {archetypes.data?.map((a) => (
          <option key={a.slug} value={a.slug}>
            {a.name}
          </option>
        ))}
      </Select>
    </LabeledControl>
  )
}

export function DateFilter({ param, label }: { param: 'desde' | 'hasta'; label: string }) {
  const id = useId()
  const [value, setValue] = useParam(param)
  return (
    <LabeledControl label={label} id={id}>
      <Input
        id={id}
        type="date"
        value={value}
        onChange={(e) => setValue(e.target.value || undefined)}
      />
    </LabeledControl>
  )
}

/** Botón para limpiar filtros; sólo aparece si hay alguno activo. */
export function ClearFilters({ keys }: { keys: string[] }) {
  const [params, setParams] = useSearchParams()
  const active = countActive(params, keys)
  if (active === 0) return null
  return (
    <Button
      variant="ghost"
      size="sm"
      className="self-end"
      icon={<X aria-hidden className="size-3.5" />}
      onClick={() =>
        setParams(
          (current) => {
            const next = new URLSearchParams(current)
            for (const key of [...keys, 'pagina']) next.delete(key)
            return next
          },
          { replace: true },
        )
      }
    >
      Limpiar filtros ({active})
    </Button>
  )
}
