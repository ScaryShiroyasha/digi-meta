/**
 * Caja: agrupa una sección en una superficie más clara que la página.
 *
 * Por qué cajas: el borde hace el trabajo de agrupar (principio de región
 * común), y en modo oscuro "más arriba = más claro" ayuda a leer la
 * jerarquía. Regla: una sola caja por sección; adentro, los elementos que
 * necesiten destacar usan panel-2, no otra caja con borde.
 */
import type { ReactNode } from 'react'

interface CardProps {
  /** Título de la sección (h2). Si no hay, la caja no tiene encabezado. */
  title?: ReactNode
  /** id del título, para aria-labelledby. */
  titleId?: string
  description?: ReactNode
  /** Acciones a la derecha del título (botones, links). */
  actions?: ReactNode
  /** flush: el contenido va a ras (tablas y listas con sus propias filas). */
  padding?: 'normal' | 'flush'
  as?: 'section' | 'div' | 'article' | 'aside'
  className?: string
  children: ReactNode
}

export const cardClass = 'rounded-xl border border-linea bg-panel shadow-caja'

/** Caja baja para barras de filtros, sin decidir cómo se ordena el contenido. */
export const toolbarBoxClass = 'rounded-xl border border-linea bg-panel px-4 py-4 shadow-caja sm:px-5'

/** Barra de filtros: una caja baja, siempre arriba del contenido que filtra. */
export const toolbarClass = `flex flex-wrap items-end gap-x-4 gap-y-3 ${toolbarBoxClass}`

export function Card({
  title,
  titleId,
  description,
  actions,
  padding = 'normal',
  as: Tag = 'section',
  className = '',
  children,
}: CardProps) {
  return (
    <Tag aria-labelledby={title ? titleId : undefined} className={`${cardClass} ${className}`}>
      {title && (
        <header
          className={`flex flex-col gap-3 px-5 pt-5 sm:flex-row sm:items-start sm:justify-between sm:px-6 sm:pt-6 ${
            padding === 'flush' ? 'pb-4' : ''
          }`}
        >
          <div className="min-w-0 max-w-prose">
            <h2 id={titleId} className="text-xl">
              {title}
            </h2>
            {description && <p className="mt-1.5 text-sm text-tinta-2">{description}</p>}
          </div>
          {actions && <div className="flex shrink-0 flex-wrap gap-2">{actions}</div>}
        </header>
      )}
      <div className={padding === 'flush' ? '' : title ? 'px-5 pt-5 pb-5 sm:px-6 sm:pb-6' : 'p-5 sm:p-6'}>
        {children}
      </div>
    </Tag>
  )
}
