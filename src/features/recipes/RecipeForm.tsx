import { useMemo, useState, type FormEvent } from 'react'
import type { Group, Ingredient, RecipeIngredient, Tag } from '../../lib/collections'
import { groupByPantryGroup } from '../../lib/groupByPantryGroup'
import { cancelButton, pillButton, primaryButton } from '../../components/buttonStyles'
import SegmentedToggle from '../../components/SegmentedToggle'
import SearchInput from '../../components/SearchInput'
import { matchesSearch } from '../../lib/search'
import { sortTags } from '../../lib/tags'
import { parseRecipeLink, parseRecipeTime } from '../../lib/recipeExtras'
import RecipeExtrasFields from './RecipeExtrasFields'
import { inputBase, inputCompact, inputField } from '../../components/inputStyles'

interface SelectedIngredient {
  quantity: string
  unit: string
  optional: boolean
}

export interface RecipeFormValues {
  title: string
  instructions: string
  ingredients: RecipeIngredient[]
  tagIds: string[]
  /** tiempo estimado en minutos (opcional) */
  minutes?: number
  /** enlace a la receta original (opcional) */
  link?: string
}

/** Crear o editar una receta. Solo ofrece ingredientes de grupos de comida (y los que ya tenga); descarta los que
 *  ya no existen. `onSubmit` recibe los valores ya recortados. */
export default function RecipeForm({
  ingredients,
  groups,
  tags: allTags = [],
  initial,
  submitLabel = 'Guardar receta',
  title: externalTitle,
  onTitleChange,
  onTagsChange,
  onSubmit,
  onDone,
}: {
  ingredients: Ingredient[]
  groups: Group[]
  /** etiquetas que existen (se crean desde «Etiquetas» en el Recetario) */
  tags?: Tag[]
  initial?: RecipeFormValues
  submitLabel?: string
  /** si se pasan `title` y `onTitleChange`, el título se edita fuera (en la cabecera de la tarjeta) y el formulario no pinta su campo */
  title?: string
  onTitleChange?: (title: string) => void
  /** avisa de las etiquetas elegidas en cada cambio (para verlas en directo arriba) */
  onTagsChange?: (tagIds: string[]) => void
  onSubmit: (values: RecipeFormValues) => Promise<void>
  onDone: () => void
}) {
  const [ownTitle, setTitle] = useState(initial?.title ?? '')
  const title = onTitleChange ? (externalTitle ?? '') : ownTitle
  const [instructions, setInstructions] = useState(initial?.instructions ?? '')
  const [selected, setSelected] = useState<Record<string, SelectedIngredient>>(() => {
    const initialSelected: Record<string, SelectedIngredient> = {}
    // Se descartan las referencias a ingredientes que ya no existen: no se ven en el formulario
    // y, si se conservaran, seguirían colgando de la receta sin poder quitarlas.
    const existing = new Set(ingredients.map((i) => i.id))
    for (const ri of initial?.ingredients ?? []) {
      if (existing.size > 0 && !existing.has(ri.ingredientId)) continue
      initialSelected[ri.ingredientId] = { quantity: ri.quantity, unit: ri.unit, optional: ri.optional ?? false }
    }
    return initialSelected
  })
  const [tagIds, setTagIds] = useState<string[]>(initial?.tagIds ?? [])
  const [hours, setHours] = useState(initial?.minutes ? String(Math.floor(initial.minutes / 60) || '') : '')
  const [mins, setMins] = useState(initial?.minutes ? String(initial.minutes % 60 || '') : '')
  const [link, setLink] = useState(initial?.link ?? '')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [search, setSearch] = useState('')
  // al editar una receta con ingredientes solo se ven los suyos (cantidades y unidades a mano); «Todos» permite añadir más
  const [view, setView] = useState<'recipe' | 'all'>(Object.keys(selected).length > 0 ? 'recipe' : 'all')

  const tagOptions = useMemo(() => sortTags(allTags), [allTags])

  function toggleTag(id: string) {
    const next = tagIds.includes(id) ? tagIds.filter((t) => t !== id) : [...tagIds, id]
    setTagIds(next)
    onTagsChange?.(next)
  }

  function toggleIngredient(id: string) {
    // al pulsar un ingrediente, la búsqueda se reinicia y vuelve a verse toda la lista
    setSearch('')
    setSelected((prev) => {
      const next = { ...prev }
      if (id in next) {
        delete next[id]
      } else {
        next[id] = { quantity: '', unit: '', optional: false }
      }
      return next
    })
  }

  function updateSelected(id: string, field: 'quantity' | 'unit', value: string) {
    setSelected((prev) => ({ ...prev, [id]: { ...prev[id], [field]: value } }))
  }

  function toggleOptional(id: string) {
    setSelected((prev) => ({ ...prev, [id]: { ...prev[id], optional: !prev[id].optional } }))
  }

  const foodGroupIds = useMemo(
    () => new Set(groups.filter((g) => g.isFood !== false).map((g) => g.id)),
    [groups],
  )
  const availableIngredients = useMemo(
    () => ingredients.filter((ing) => !ing.groupId || foodGroupIds.has(ing.groupId) || ing.id in selected),
    [ingredients, foodGroupIds, selected],
  )
  const ingredientsById = useMemo(() => new Map(ingredients.map((i) => [i.id, i])), [ingredients])
  // con búsqueda solo salen los que coinciden, estén marcados o no
  const visibleIngredients = useMemo(() => {
    if (!search.trim()) return availableIngredients
    return availableIngredients.filter((i) => matchesSearch(i.name, search))
  }, [availableIngredients, search])
  const shownIngredients = useMemo(
    () => (view === 'recipe' ? visibleIngredients.filter((i) => i.id in selected) : visibleIngredients),
    [view, visibleIngredients, selected],
  )
  const selectedCount = Object.keys(selected).length
  const sections = useMemo(
    () => groupByPantryGroup(shownIngredients, (i) => i.id, ingredientsById, groups),
    [shownIngredients, ingredientsById, groups],
  )

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setError(null)
    if (!title.trim()) return
    if (Object.keys(selected).length === 0) return setError('Marca al menos un ingrediente de la receta.')
    // un tiempo o enlace no válido no se guarda (ni borra el que ya hubiera): se avisa
    const time = parseRecipeTime(hours, mins)
    if (!time.ok) return setError(time.error)
    const url = parseRecipeLink(link)
    if (!url.ok) return setError(url.error)
    setSubmitting(true)
    try {
      const recipeIngredients: RecipeIngredient[] = Object.entries(selected).map(
        ([ingredientId, { quantity, unit, optional }]) => ({
          ingredientId,
          quantity: quantity.trim(),
          unit: unit.trim(),
          optional,
        }),
      )
      await onSubmit({
        title: title.trim(),
        instructions: instructions.trim(),
        ingredients: recipeIngredients,
        tagIds,
        minutes: time.value,
        link: url.value,
      })
      onDone()
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="mb-6 rounded-lg border border-gray-200 bg-white p-4 dark:border-moss-700 dark:bg-moss-900">
      {!onTitleChange && (
        <>
          <label className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300" htmlFor="recipe-title">
            Título
          </label>
          <input autoComplete="off"
            id="recipe-title"
            autoFocus
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Nombre de la receta"
            className={inputField + ' mb-4 w-full'}
          />
        </>
      )}

      <p className="mb-1 text-sm font-medium text-gray-700 dark:text-gray-300">Etiquetas</p>
      {tagOptions.length === 0 ? (
        <p className="mb-4 text-sm text-gray-500 dark:text-gray-400">
          Aún no hay etiquetas. Créalas con el botón «Etiquetas» del Recetario.
        </p>
      ) : (
        <div role="group" aria-label="Etiquetas de la receta" className="mb-4 flex flex-wrap gap-2">
          {tagOptions.map((tag) => {
            const on = tagIds.includes(tag.id)
            return (
              <button
                key={tag.id}
                type="button"
                aria-pressed={on}
                onClick={() => toggleTag(tag.id)}
                className={pillButton(on)}
              >
                {tag.name}
              </button>
            )
          })}
        </div>
      )}

      <RecipeExtrasFields
        hours={hours}
        minutes={mins}
        link={link}
        onHours={setHours}
        onMinutes={setMins}
        onLink={setLink}
      />

      <p className="mb-1 text-sm font-medium text-gray-700 dark:text-gray-300">Ingredientes</p>
      {availableIngredients.length > 0 && (
        <div className="kb-static sticky top-[calc(var(--head-h)+var(--card-h,0px))] z-10 -mx-4 space-y-2 bg-white px-4 pb-3 pt-2 dark:bg-moss-900">
          <SegmentedToggle
            value={view}
            onChange={setView}
            label="Qué ingredientes ver"
            options={[
              ['recipe', `De la receta (${selectedCount})`],
              ['all', 'Todos'],
            ]}
          />
          <SearchInput value={search} onChange={setSearch} className="" />
        </div>
      )}
      {availableIngredients.length === 0 && (
        <p className="mb-4 text-sm text-gray-500 dark:text-gray-400">Añade ingredientes de comida en la Despensa primero.</p>
      )}
      {view === 'recipe' && selectedCount === 0 && !search.trim() && (
        <p className="mb-4 text-sm text-gray-500 dark:text-gray-400">
          Aún no hay ingredientes en la receta. Pulsa «Todos» para elegirlos.
        </p>
      )}
      {search.trim() && sections.length === 0 && (
        <p className="mb-4 text-sm text-gray-500 dark:text-gray-400">No hay ingredientes que coincidan con «{search.trim()}».</p>
      )}
      <div className="mb-4 space-y-3">
        {sections.map((section) => (
          <div key={section.id}>
            <p className="mb-1 px-1 text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">
              {section.name}
            </p>
            <ul className="divide-y divide-gray-100 rounded-md border border-gray-200 dark:divide-moss-800 dark:border-moss-700">
              {section.items.map((ing) => {
                const isSelected = ing.id in selected
                return (
                  <li key={ing.id} className="flex flex-col gap-2 px-3 py-2">
                    <label className="flex items-center gap-2 text-sm text-gray-900 dark:text-gray-100">
                      <input autoComplete="off"
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => toggleIngredient(ing.id)}
                        className="cb h-4 w-4 shrink-0"
                      />
                      {ing.name}
                    </label>
                    {isSelected && (
                      <div className="flex flex-wrap items-center gap-2 pl-6">
                        <input autoComplete="off"
                          value={selected[ing.id].quantity}
                          onChange={(e) => updateSelected(ing.id, 'quantity', e.target.value)}
                          placeholder="Cantidad"
                          className={inputCompact + ' w-24'}
                        />
                        <input autoComplete="off"
                          value={selected[ing.id].unit}
                          onChange={(e) => updateSelected(ing.id, 'unit', e.target.value)}
                          placeholder="Unidad"
                          className={inputCompact + ' w-24'}
                        />
                        <label className="flex items-center gap-1.5 text-sm text-gray-600 dark:text-gray-300">
                          <input autoComplete="off"
                            type="checkbox"
                            checked={selected[ing.id].optional}
                            onChange={() => toggleOptional(ing.id)}
                            className="cb h-4 w-4 shrink-0"
                          />
                          Opcional
                        </label>
                      </div>
                    )}
                  </li>
                )
              })}
            </ul>
          </div>
        ))}
      </div>

      <hr className="mb-4 border-t-2 border-gray-200 dark:border-moss-700" />

      <label className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300" htmlFor="recipe-instructions">
        Preparación
      </label>
      <textarea
        id="recipe-instructions"
        value={instructions}
        onChange={(e) => setInstructions(e.target.value)}
        rows={6}
        placeholder="Pasos a seguir…"
        autoComplete="off"
        className={inputBase + ' mb-4 max-h-[60vh] min-h-36 w-full [field-sizing:content] px-3 py-2 text-sm'}
      />

      {/* Pie fijo: Guardar y Cancelar siguen a la vista en formularios largos */}
      <div className="kb-static sticky -bottom-4 z-10 -mx-4 -mb-4 flex gap-2 rounded-b-lg border-t border-gray-100 bg-white px-4 py-3 md:-bottom-8 dark:border-moss-800 dark:bg-moss-900">
        <button
          type="submit"
          disabled={submitting}
          className={primaryButton}
        >
          {submitting ? 'Guardando…' : submitLabel}
        </button>
        <button type="button" onClick={onDone} className={cancelButton}>
          Cancelar
        </button>
        {error && <p role="alert" className="self-center text-sm text-red-600 dark:text-red-400">{error}</p>}
      </div>
    </form>
  )
}
