/**
 * Formulario para reportar un torneo con su top (4, 8 o 16 puestos).
 *
 * Piezas clave:
 *  - react-hook-form guarda el estado del formulario sin re-renderizar todo
 *    en cada tecla;
 *  - useFieldArray maneja la lista dinámica de puestos (crece o se achica
 *    al cambiar el tamaño del top);
 *  - las reglas viven en reportRules.ts (funciones puras, testeadas).
 */
import { useMutation, useQuery } from '@tanstack/react-query'
import { CircleCheck } from 'lucide-react'
import { useFieldArray, useForm, useWatch } from 'react-hook-form'
import type { FieldErrors, UseFormRegister } from 'react-hook-form'
import { api } from '@/api/client'
import { queries } from '@/api/queries'
import type { Archetype, TournamentCreate } from '@/api/types'
import { RankNumeral } from '@/components/deck/RankNumeral'
import { Button, ButtonLink } from '@/components/ui/Button'
import { cardClass } from '@/components/ui/Card'
import { Field, FieldError, Input, Select } from '@/components/ui/Field'
import { PageHeader } from '@/components/ui/PageHeader'
import { Segmented } from '@/components/ui/Segmented'
import { addDays, formatDay, todayISO } from '@/lib/dates'
import { editionInForce, releasedEditions } from '@/lib/editions'
import { EVENT_TYPES, EVENT_TYPE_LABELS, REGIONS, REGION_LABELS } from '@/lib/labels'
import {
  EDITION_EARLY_LIMIT_DAYS,
  MIN_PARTICIPANTS,
  TOP_SIZES,
  defaultValues,
  editionWarning,
  emptyPlacement,
  toPayload,
  validateDate,
  validateDeck,
  validateDecklistUrl,
  validateEdition,
  validateParticipants,
} from './reportRules'
import type { ReportFormValues, TopSize } from './reportRules'

export function ReportPage() {
  const today = todayISO()
  const stores = useQuery(queries.stores())
  const archetypes = useQuery(queries.archetypes())
  const countries = useQuery(queries.countries())
  const editionsQuery = useQuery(queries.editions())
  const editions = editionsQuery.data ?? []
  // Se puede elegir una edición que sale dentro de los próximos 90 días:
  // un prerelease se juega antes del lanzamiento oficial.
  const selectableEditions = releasedEditions(editions, addDays(today, EDITION_EARLY_LIMIT_DAYS))

  const {
    register,
    control,
    handleSubmit,
    setValue,
    getValues,
    trigger,
    reset,
    getFieldState,
    formState: { errors, isSubmitted },
  } = useForm<ReportFormValues>({ defaultValues: defaultValues(), mode: 'onTouched' })

  const { fields, append, remove } = useFieldArray({ control, name: 'placements' })
  // useWatch re-renderiza sólo cuando cambian estos valores.
  const topSize = useWatch({ control, name: 'top_size' })
  const placements = useWatch({ control, name: 'placements' })
  const [editionValue, dateValue] = useWatch({ control, name: ['edition', 'date'] })
  const editionNotice = editionWarning(editionValue, dateValue, editions)

  // TODO(Fase 4): cuando exista la API, mapear los errores 400 del serializer
  // a cada campo con setError() (ver docs/frontend-rediseno.md).
  const mutation = useMutation({
    mutationFn: (body: TournamentCreate) => api.createTournament(body),
    // La confirmación reemplaza al formulario: llévala a la vista.
    onSuccess: () => window.scrollTo({ top: 0 }),
  })

  /**
   * Al cambiar la fecha, propone la edición vigente ese día. Si la persona
   * ya eligió una edición a mano (campo "dirty"), no se la pisamos.
   */
  function suggestEdition(date: string) {
    const inForce = editionInForce(editions, date)
    if (inForce && !getFieldState('edition').isDirty) {
      setValue('edition', String(inForce.id))
    }
    if (getValues('edition')) void trigger('edition')
  }

  function changeTopSize(size: TopSize) {
    setValue('top_size', size)
    if (size > fields.length) {
      const start = fields.length + 1
      append(Array.from({ length: size - fields.length }, (_, i) => emptyPlacement(start + i)), {
        shouldFocus: false,
      })
    } else if (size < fields.length) {
      remove(Array.from({ length: fields.length - size }, (_, i) => size + i))
    }
    // El top cambió: vuelve a revisar si los participantes alcanzan.
    if (getValues('participants')) void trigger('participants')
  }

  if (mutation.isSuccess) {
    return (
      <ReportSent
        onAnother={() => {
          mutation.reset()
          reset(defaultValues())
        }}
      />
    )
  }

  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader
        title="Reportar un torneo"
        description="El reporte queda pendiente hasta que un moderador lo apruebe. Completa el top en orden, desde el 1° lugar."
      />

      <form
        noValidate
        onSubmit={handleSubmit((values) => mutation.mutate(toPayload(values)))}
        className="flex flex-col gap-8"
      >
        <section aria-labelledby="datos" className={`flex flex-col gap-5 p-5 sm:p-6 ${cardClass}`}>
          <h2 id="datos" className="text-xl">
            El torneo
          </h2>
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Tienda" htmlFor="store" error={errors.store?.message}>
              <Select
                id="store"
                aria-invalid={!!errors.store}
                aria-describedby={errors.store ? 'store-error' : undefined}
                disabled={stores.isPending}
                {...register('store', { required: 'Elige la tienda que organizó el torneo.' })}
              >
                <option value="">{stores.isPending ? 'Cargando tiendas…' : 'Elige una tienda'}</option>
                {stores.data?.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.city})
                  </option>
                ))}
              </Select>
            </Field>

            <Field
              label="País"
              htmlFor="country"
              hint="Dónde se jugó. La región se deduce del país."
              error={errors.country?.message}
            >
              {/*
               * El select se registra recién cuando llegan los países: así
               * react-hook-form puede marcar Chile, que viene en los valores
               * iniciales. Si se registrara antes, Chile todavía no sería una opción.
               */}
              {countries.data ? (
                <Select
                  id="country"
                  aria-invalid={!!errors.country}
                  aria-describedby={errors.country ? 'country-error' : 'country-hint'}
                  {...register('country', { required: 'Elige el país donde se jugó.' })}
                >
                  {REGIONS.map((region) => {
                    const inRegion = countries.data.filter((c) => c.region === region)
                    return inRegion.length === 0 ? null : (
                      <optgroup key={region} label={REGION_LABELS[region]}>
                        {inRegion.map((c) => (
                          <option key={c.code} value={c.code}>
                            {c.name}
                          </option>
                        ))}
                      </optgroup>
                    )
                  })}
                </Select>
              ) : (
                <Select id="country" disabled aria-describedby="country-hint">
                  <option>{countries.isError ? 'No se pudieron cargar los países' : 'Cargando países…'}</option>
                </Select>
              )}
            </Field>

            <Field label="Fecha" htmlFor="date" error={errors.date?.message}>
              <Input
                id="date"
                type="date"
                max={today}
                aria-invalid={!!errors.date}
                aria-describedby={errors.date ? 'date-error' : undefined}
                {...register('date', {
                  validate: (v) => validateDate(v, today),
                  onChange: (e) => suggestEdition(e.target.value),
                })}
              />
            </Field>

            <Field
              label="Edición"
              htmlFor="edition"
              hint="El formato que se jugó. Se propone según la fecha."
              warning={editionNotice}
              error={errors.edition?.message}
            >
              <Select
                id="edition"
                aria-invalid={!!errors.edition}
                aria-describedby={errors.edition ? 'edition-error' : 'edition-hint'}
                disabled={editionsQuery.isPending}
                {...register('edition', {
                  validate: (v, form) => validateEdition(v, form.date, editions),
                })}
              >
                <option value="">Elige una edición</option>
                {[...selectableEditions].reverse().map((e) => (
                  <option key={e.id} value={e.id}>
                    {e.code} {e.name}
                    {e.release_date > today ? ` (sale el ${formatDay(e.release_date)})` : ''}
                  </option>
                ))}
              </Select>
            </Field>

            <Field label="Tipo de torneo" htmlFor="event_type" error={errors.event_type?.message}>
              <Select
                id="event_type"
                aria-invalid={!!errors.event_type}
                aria-describedby={errors.event_type ? 'event_type-error' : undefined}
                {...register('event_type', { required: 'Elige el tipo de torneo.' })}
              >
                <option value="">Elige un tipo</option>
                {EVENT_TYPES.map((f) => (
                  <option key={f} value={f}>
                    {EVENT_TYPE_LABELS[f]}
                  </option>
                ))}
              </Select>
            </Field>

            <Field
              label="Jugadores"
              htmlFor="participants"
              hint={`Total de inscritos, mínimo ${MIN_PARTICIPANTS}.`}
              error={errors.participants?.message}
            >
              <Input
                id="participants"
                type="number"
                inputMode="numeric"
                min={MIN_PARTICIPANTS}
                aria-invalid={!!errors.participants}
                aria-describedby={errors.participants ? 'participants-error' : 'participants-hint'}
                {...register('participants', {
                  validate: (v, form) => validateParticipants(v, form.top_size),
                })}
              />
            </Field>

            <div className="flex flex-col gap-1.5">
              <span className="text-sm font-medium text-tinta-2" aria-hidden>
                Tamaño del top
              </span>
              <Segmented<string>
                name="top_size"
                label="Tamaño del top"
                value={String(topSize)}
                options={TOP_SIZES.map((size) => ({ value: String(size), label: `Top ${size}` }))}
                onChange={(value) => changeTopSize(Number(value) as TopSize)}
              />
            </div>
          </div>
        </section>

        <section aria-labelledby="top" className={`flex flex-col gap-3 p-5 sm:p-6 ${cardClass}`}>
          <div>
            <h2 id="top" className="text-xl">
              El top
            </h2>
            <p className="mt-1 text-sm text-tinta-2">
              Si un mazo no está en la lista, márcalo como rogue y escribe su nombre. El jugador y la
              decklist son opcionales.
            </p>
          </div>

          <div
            aria-hidden
            className="hidden grid-cols-[2.75rem_minmax(0,1.3fr)_minmax(0,1fr)_minmax(0,1fr)] gap-4 border-b border-linea pb-2 text-xs text-tinta-3 md:grid"
          >
            <span>Puesto</span>
            <span>Mazo</span>
            <span>Jugador</span>
            <span>Decklist</span>
          </div>

          <ol className="flex flex-col divide-y divide-linea">
            {fields.map((field, index) => (
              <PlacementRow
                key={field.id}
                index={index}
                position={field.position}
                isRogue={placements?.[index]?.is_rogue ?? false}
                archetypes={archetypes.data ?? []}
                register={register}
                errors={errors}
              />
            ))}
          </ol>
        </section>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-tinta-3" role="status">
            {isSubmitted && Object.keys(errors).length > 0
              ? 'Hay campos por corregir. Están marcados en rojo.'
              : 'Revisa el top antes de enviar: una vez aprobado, sólo un moderador puede editarlo.'}
          </p>
          <Button type="submit" disabled={mutation.isPending} className="sm:min-w-40">
            {mutation.isPending ? 'Enviando…' : 'Enviar reporte'}
          </Button>
        </div>
        {mutation.isError && (
          <FieldError>No se pudo enviar el reporte. Revisa tu conexión e inténtalo de nuevo.</FieldError>
        )}
      </form>
    </div>
  )
}

interface PlacementRowProps {
  index: number
  position: number
  isRogue: boolean
  archetypes: Archetype[]
  register: UseFormRegister<ReportFormValues>
  errors: FieldErrors<ReportFormValues>
}

function PlacementRow({ index, position, isRogue, archetypes, register, errors }: PlacementRowProps) {
  const rowErrors = errors.placements?.[index]
  const deckError = isRogue ? rowErrors?.rogue_name?.message : rowErrors?.archetype?.message
  const urlError = rowErrors?.decklist_url?.message
  const id = (field: string) => `p${position}-${field}`
  const labelClass = 'text-xs text-tinta-3 md:sr-only'

  return (
    <li className="grid grid-cols-[2.75rem_minmax(0,1fr)] gap-x-4 gap-y-3 py-4 md:grid-cols-[2.75rem_minmax(0,1.3fr)_minmax(0,1fr)_minmax(0,1fr)] md:items-start">
      <RankNumeral position={position} className="pt-1.5" />

      <div className="flex flex-col gap-1.5">
        <label htmlFor={id(isRogue ? 'rogue' : 'deck')} className={labelClass}>
          Mazo del {position}° lugar
        </label>
        {isRogue ? (
          <Input
            id={id('rogue')}
            placeholder="Nombre del deck rogue"
            aria-invalid={!!deckError}
            aria-describedby={deckError ? id('deck-error') : undefined}
            {...register(`placements.${index}.rogue_name`, {
              validate: (_, form) => validateDeck(form.placements[index]),
            })}
          />
        ) : (
          <Select
            id={id('deck')}
            aria-invalid={!!deckError}
            aria-describedby={deckError ? id('deck-error') : undefined}
            {...register(`placements.${index}.archetype`, {
              validate: (_, form) => validateDeck(form.placements[index]),
            })}
          >
            <option value="">Elige un arquetipo</option>
            {archetypes.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
              </option>
            ))}
          </Select>
        )}
        <label className="inline-flex w-fit cursor-pointer items-center gap-2 text-xs text-tinta-2">
          <input
            type="checkbox"
            className="size-3.5 accent-[var(--color-tinta)]"
            {...register(`placements.${index}.is_rogue`)}
          />
          Es un deck rogue
        </label>
        {deckError && <FieldError id={id('deck-error')}>{deckError}</FieldError>}
      </div>

      <div className="col-start-2 flex flex-col gap-1.5 md:col-start-auto">
        <label htmlFor={id('player')} className={labelClass}>
          Jugador del {position}° lugar (opcional)
        </label>
        <Input
          id={id('player')}
          autoComplete="off"
          placeholder="Opcional"
          {...register(`placements.${index}.player_name`)}
        />
      </div>

      <div className="col-start-2 flex flex-col gap-1.5 md:col-start-auto">
        <label htmlFor={id('url')} className={labelClass}>
          Link a la decklist del {position}° lugar (opcional)
        </label>
        <Input
          id={id('url')}
          type="url"
          inputMode="url"
          placeholder="https://"
          aria-invalid={!!urlError}
          aria-describedby={urlError ? id('url-error') : undefined}
          {...register(`placements.${index}.decklist_url`, { validate: validateDecklistUrl })}
        />
        {urlError && <FieldError id={id('url-error')}>{urlError}</FieldError>}
      </div>
    </li>
  )
}

function ReportSent({ onAnother }: { onAnother: () => void }) {
  return (
    <div className="mx-auto flex max-w-xl flex-col items-start gap-4 py-10">
      <CircleCheck aria-hidden className="size-7 text-ok" />
      <h1 className="text-2xl sm:text-3xl">Reporte enviado</h1>
      <p className="text-tinta-2">
        Quedó pendiente de aprobación. Cuando un moderador lo apruebe, aparecerá en Torneos y
        contará para el Meta.
      </p>
      <div className="mt-2 flex flex-wrap gap-3">
        <Button onClick={onAnother}>Reportar otro torneo</Button>
        <ButtonLink to="/torneos" variant="secondary">
          Ver torneos
        </ButtonLink>
      </div>
    </div>
  )
}
