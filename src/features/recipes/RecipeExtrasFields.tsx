import { inputCompact } from '../../components/inputStyles'

/** Campos opcionales de la receta: tiempo estimado (horas y minutos) y enlace a la receta original. Vacíos no se
 *  muestran en la receta; la validación la hace el formulario al guardar (`parseRecipeTime`, `parseRecipeLink`). */
export default function RecipeExtrasFields({
  hours,
  minutes,
  link,
  onHours,
  onMinutes,
  onLink,
}: {
  hours: string
  minutes: string
  link: string
  onHours: (value: string) => void
  onMinutes: (value: string) => void
  onLink: (value: string) => void
}) {
  return (
    <div className="mb-4 flex flex-wrap gap-x-4 gap-y-3">
      <div>
        <p className="mb-1 text-sm font-medium text-gray-700 dark:text-gray-300">Tiempo (opcional)</p>
        <div className="flex items-center gap-1.5 text-sm text-gray-600 dark:text-gray-300">
          <input autoComplete="off"
            type="text" inputMode="decimal"
            value={hours}
            onChange={(e) => onHours(e.target.value)}
            aria-label="Horas"
            placeholder="0"
            className={inputCompact + ' w-16'}
          />
          h
          <input autoComplete="off"
            type="text" inputMode="decimal"
            value={minutes}
            onChange={(e) => onMinutes(e.target.value)}
            aria-label="Minutos"
            placeholder="0"
            className={inputCompact + ' ml-2 w-16'}
          />
          min
        </div>
      </div>
      <div className="min-w-48 flex-1">
        <label className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300" htmlFor="recipe-link">
          Enlace (opcional)
        </label>
        <input autoComplete="off"
          id="recipe-link"
          type="text" inputMode="url"
          value={link}
          onChange={(e) => onLink(e.target.value)}
          placeholder="Vídeo o web de la receta"
          className={inputCompact + ' w-full'}
        />
      </div>
    </div>
  )
}
