/**
 * Listado de torneos con filtros en la URL y paginación.
 * Ej.: /torneos?edicion=bt-26&tipo=evo_cup&tienda=2&pagina=3
 */
import { useQuery } from '@tanstack/react-query'
import { useSearchParams } from 'react-router'
import { queries } from '@/api/queries'
import { PAGE_SIZE } from '@/api/constants'
import {
  ArchetypeFilter,
  ClearFilters,
  EditionFilter,
  EventTypeFilter,
  StoreFilter,
} from '@/components/filters/Filters'
import { useEditionScope } from '@/components/filters/useEditionScope'
import {
  TournamentTable,
  TournamentTableSkeleton,
} from '@/components/tournaments/TournamentTable'
import { toolbarBoxClass } from '@/components/ui/Card'
import { PageHeader } from '@/components/ui/PageHeader'
import { Pagination } from '@/components/ui/Pagination'
import { EmptyState, ErrorState } from '@/components/ui/States'
import { readTournamentFilters, withParam } from '@/lib/filters'
import { plural } from '@/lib/labels'

const FILTER_KEYS = ['edicion', 'tipo', 'tienda', 'arquetipo']

export function TournamentsPage() {
  const [params, setParams] = useSearchParams()
  const filters = readTournamentFilters(params)
  const page = filters.page ?? 1
  const list = useQuery(queries.tournaments(filters))
  // En el listado, sin ?edicion= se muestran todas las ediciones.
  const scope = useEditionScope('all')

  return (
    <>
      <PageHeader
        title="Torneos"
        description="Cada torneo aprobado con su top. Filtra por edición, tipo de torneo, tienda o por un mazo que haya llegado al top."
      />

      <div
        role="search"
        aria-label="Filtrar torneos"
        className={`mb-6 grid grid-cols-2 gap-3 lg:grid-cols-[repeat(4,minmax(0,1fr))_auto] ${toolbarBoxClass}`}
      >
        {scope.ready ? (
          <EditionFilter released={scope.released} selected={scope.selected} />
        ) : (
          <div />
        )}
        <EventTypeFilter />
        <StoreFilter />
        <ArchetypeFilter />
        <ClearFilters keys={FILTER_KEYS} />
      </div>

      {list.data && (
        <p className="mb-3 text-sm text-tinta-2" aria-live="polite">
          {plural(list.data.count, 'torneo')}
        </p>
      )}

      {list.isError ? (
        <ErrorState error={list.error} onRetry={() => list.refetch()} />
      ) : list.isPending ? (
        <TournamentTableSkeleton rows={8} />
      ) : list.data.count === 0 ? (
        <EmptyState title="Ningún torneo coincide con estos filtros.">
          Prueba con otra edición o quita algún filtro.
        </EmptyState>
      ) : (
        <>
          <TournamentTable
            caption="Torneos aprobados"
            tournaments={list.data.results}
            stale={list.isPlaceholderData}
          />
          <Pagination
            page={page}
            pageSize={PAGE_SIZE}
            count={list.data.count}
            hasNext={list.data.next !== null}
            hasPrevious={list.data.previous !== null}
            onChange={(next) => {
              setParams((current) => withParam(current, 'pagina', String(next)))
              window.scrollTo({ top: 0 })
            }}
          />
        </>
      )}
    </>
  )
}
