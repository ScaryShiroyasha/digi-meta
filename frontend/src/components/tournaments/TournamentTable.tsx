/**
 * Tabla de torneos (Inicio y listado). En móvil se ocultan columnas y la
 * fecha baja a la segunda línea, así la tabla nunca necesita scroll lateral.
 */
import { Link } from 'react-router'
import type { TournamentListItem } from '@/api/types'
import { DeckName } from '@/components/deck/DeckName'
import { EditionTag } from '@/components/deck/EditionTag'
import { cardClass } from '@/components/ui/Card'
import { Skeleton } from '@/components/ui/States'
import { formatDay } from '@/lib/dates'
import { EVENT_TYPE_LABELS, formatInt } from '@/lib/labels'

interface TournamentTableProps {
  tournaments: TournamentListItem[]
  caption: string
  /** Atenúa la tabla mientras llega la página siguiente (sin saltos de layout). */
  stale?: boolean
}

const th = 'px-3 py-2.5 text-left text-xs font-semibold text-tinta-2 first:pl-4 last:pr-4'
const td = 'px-3 py-3 align-middle first:pl-4 last:pr-4'

export function TournamentTable({ tournaments, caption, stale = false }: TournamentTableProps) {
  return (
    <div
      className={`overflow-hidden transition-opacity ${cardClass} ${
        stale ? 'opacity-60' : ''
      }`}
    >
      <table className="w-full table-fixed text-sm">
        <caption className="sr-only">{caption}</caption>
        <thead className="border-b border-linea bg-panel-2">
          <tr>
            <th scope="col" className={`${th} hidden w-32 sm:table-cell`}>
              Fecha
            </th>
            <th scope="col" className={th}>
              Torneo
            </th>
            <th scope="col" className={`${th} hidden w-24 lg:table-cell`}>
              Edición
            </th>
            <th scope="col" className={`${th} hidden w-24 text-right md:table-cell`}>
              Jugadores
            </th>
            <th scope="col" className={`${th} w-[42%] sm:w-[34%]`}>
              Ganador
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-linea">
          {tournaments.map((t) => (
            <tr key={t.id} className="transition-colors hover:bg-panel-2/60">
              <td className={`${td} hidden whitespace-nowrap text-tinta-2 sm:table-cell`}>
                <time dateTime={t.date}>{formatDay(t.date)}</time>
              </td>
              <td className={td}>
                <Link to={`/torneos/${t.id}`} className="link block truncate font-medium">
                  {t.store.name}
                </Link>
                <p className="mt-0.5 truncate text-xs text-tinta-3">
                  <span className="sm:hidden">
                    <time dateTime={t.date}>{formatDay(t.date)}</time>,{' '}
                  </span>
                  <span className="lg:hidden">{t.edition.code}, </span>
                  {EVENT_TYPE_LABELS[t.event_type]}, top {t.top_size}
                  <span className="md:hidden">, {formatInt(t.participants)} jugadores</span>
                </p>
              </td>
              <td className={`${td} hidden lg:table-cell`}>
                <EditionTag edition={t.edition} />
              </td>
              <td className={`${td} hidden text-right text-tinta-2 md:table-cell`}>
                {formatInt(t.participants)}
              </td>
              <td className={td}>
                <DeckName deck={t.top4[0]} size="sm" art className="max-w-full" />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export function TournamentTableSkeleton({ rows = 6 }: { rows?: number }) {
  return (
    <div className={cardClass} aria-busy aria-label="Cargando torneos">
      <div className="border-b border-linea px-4 py-3">
        <Skeleton className="h-3 w-40" />
      </div>
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="flex items-center gap-6 border-b border-linea px-4 py-4 last:border-0">
          <Skeleton className="hidden h-3 w-20 sm:block" />
          <Skeleton className="h-3 flex-1" />
          <Skeleton className="h-3 w-1/3" />
        </div>
      ))}
    </div>
  )
}
