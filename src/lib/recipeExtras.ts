/** Tope del tiempo estimado de una receta (7 días), igual en el formulario y en el importador. */
export const MAX_RECIPE_MINUTES = 60 * 24 * 7

/** Tiempo estimado en el formato de la app: «45min», «1h 30min» o «2h» (sin «0min»). Vacío si no es un número
 *  entero positivo dentro del tope (p. ej. una copia de seguridad editada a mano): así la tarjeta no pinta nada. */
export function formatRecipeTime(minutes: number | undefined): string {
  if (!Number.isInteger(minutes) || minutes! <= 0 || minutes! > MAX_RECIPE_MINUTES) return ''
  const h = Math.floor(minutes! / 60)
  const m = minutes! % 60
  if (h === 0) return `${m}min`
  return m === 0 ? `${h}h` : `${h}h ${m}min`
}

/** Resultado de validar un campo opcional del formulario: valor (ausente = vacío, se borra) o error que impide guardar. */
export type FieldResult<T> = { ok: true; value?: T } | { ok: false; error: string }

/** Minutos totales a partir de los campos «horas» y «minutos» del formulario (admite decimales: «1.5» h = 90).
 *  Vacíos o 0 = sin tiempo; negativos, texto o más del tope = error (para no borrar en silencio el tiempo guardado). */
export function parseRecipeTime(hours: string, minutes: string): FieldResult<number> {
  const h = Number(hours.trim().replace(',', '.') || 0)
  const m = Number(minutes.trim().replace(',', '.') || 0)
  if (!Number.isFinite(h) || !Number.isFinite(m) || h < 0 || m < 0) {
    return { ok: false, error: 'El tiempo debe ser un número positivo.' }
  }
  const total = Math.round(h * 60 + m)
  if (total > MAX_RECIPE_MINUTES) return { ok: false, error: 'El tiempo no puede pasar de 7 días.' }
  return total > 0 ? { ok: true, value: total } : { ok: true }
}

/** Enlace a la receta: sin esquema se le pone https («youtu.be/x» → «https://youtu.be/x»); con un esquema que no
 *  sea http(s) es error (no se podría abrir). Vacío = sin enlace. */
export function parseRecipeLink(link: string): FieldResult<string> {
  const t = link.trim()
  if (!t) return { ok: true }
  if (/^https?:\/\//i.test(t)) return { ok: true, value: t }
  if (/^[a-z][a-z0-9+.-]*:/i.test(t) && !/^[^:]+:\d/.test(t)) {
    return { ok: false, error: 'El enlace debe ser una web (http o https).' }
  }
  return { ok: true, value: `https://${t}` }
}

/** Enlace seguro para abrir o compartir: solo http(s) (un `javascript:` guardado a mano no se ejecuta ni se comparte). */
export function safeRecipeLink(link: string | undefined): string | undefined {
  return link && /^https?:\/\//i.test(link) ? link : undefined
}
