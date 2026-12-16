/**
 * Filtros que leen y escriben la URL. Cada control cambia un parámetro
 * (?tipo=, ?tienda=...) y la página vuelve a pedir datos porque cambia
 * la queryKey. No hay estado duplicado: la URL es la única fuente de verdad.
 */
import { useQuery } from '@tanstack/react-query'
import { X } from 'lucide-react'
import { useId } from 'react'
import type { ReactNode } from 'react'
import { useSearchParams } from 'react-router'
import { queries } from '@/api/queries'
import type { Edition } from '@/api/types'
import { Button } from '@/components/ui/Button'
import { Select } from '@/components/ui/Field'
import { formatMonthYear } from '@/lib/dates'
import { ALL_EDITIONS } from '@/lib/editions'
import { countActive, withParam } from '@/lib/filters'
import { EVENT_TYPES, EVENT_TYPE_LABELS } from '@/lib/labels'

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

/**
 * Selector de edición. `released` va de la más antigua a la más nueva;
 * en la lista se muestran al revés (la vigente primero).
 */
export function EditionFilter({
  released,
  selected,
  label = 'Edición',
}: {
  released: Edition[]
  selected: Edition | null
  label?: string
}) {
  const id = useId()
  const [, setParams] = useSearchParams()
  return (
    <LabeledControl label={label} id={id}>
      <Select
        id={id}
        value={selected?.slug ?? ALL_EDITIONS}
        onChange={(e) =>
          setParams(
            (current) => {
              const next = withParam(current, 'edicion', e.target.value)
              // Los meses dependen de la edición: al cambiarla, se suelta el mes.
              next.delete('mes')
              return next
            },
            { replace: true },
          )
        }
      >
        {[...released].reverse().map((edition) => (
          <option key={edition.slug} value={edition.slug}>
            {edition.code} {edition.name}
          </option>
        ))}
        <option value={ALL_EDITIONS}>Todas</option>
      </Select>
    </LabeledControl>
  )
}

/**
 * Mes dentro de la edición elegida (o de todas). `months` va del más
 * reciente al más antiguo; un ?mes= que no esté en la lista se ignora.
 */
export function MonthFilter({ months, allLabel }: { months: string[]; allLabel: string }) {
  const id = useId()
  const [value, setValue] = useParam('mes')
  return (
    <LabeledControl label="Mes" id={id}>
      <Select
        id={id}
        value={months.includes(value) ? value : ''}
        onChange={(e) => setValue(e.target.value || undefined)}
      >
        <option value="">{allLabel}</option>
        {months.map((month) => (
          <option key={month} value={month}>
            {capitalize(formatMonthYear(month))}
          </option>
        ))}
      </Select>
    </LabeledControl>
  )
}

function capitalize(text: string) {
  return text.charAt(0).toUpperCase() + text.slice(1)
}

/** Tipo de torneo (Store Tournament, Evo-Cup...). En la API se llama `event_type`. */
export function EventTypeFilter() {
  const id = useId()
  const [value, setValue] = useParam('tipo')
  return (
    <LabeledControl label="Tipo de torneo" id={id}>
      <Select id={id} value={value} onChange={(e) => setValue(e.target.value || undefined)}>
        <option value="">Todos</option>
        {EVENT_TYPES.map((f) => (
          <option key={f} value={f}>
            {EVENT_TYPE_LABELS[f]}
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
