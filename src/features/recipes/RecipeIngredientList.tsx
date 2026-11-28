import { useToast } from '../../components/Toast'
import { useEffect, useState } from 'react'
import Switch from '../../components/Switch'
import { prefersReducedMotion } from '../../lib/motion'
import { frozenWithWarning, hasWarning } from '../../lib/expiry'
import { isUsable } from '../../lib/recipeStatus'
import type { Ingredient, RecipeIngredient, ShoppingItem } from '../../lib/collections'
import { setIngredientInPantry } from '../pantry/data'
import { addToShoppingList } from '../shopping-list/data'

/** Ingredientes de una receta abierta: lo que falta en rojo (ámbar si es opcional) y, con `showSwitches` (icono de
 *  despensa de la fila de acciones), el mismo interruptor de la Despensa (mismos colores, efecto y aviso) para agotar
 *  lo que gastas mientras cocinas, o reponerlo si te equivocas. */
export default function RecipeIngredientList({
  items,
  ingredientsById,
  shoppingItems,
  flashIds,
  showSwitches,
}: {
  items: RecipeIngredient[]
  ingredientsById: Map<string, Ingredient>
  shoppingItems: ShoppingItem[]
  /** ingredientes que parpadean al añadirlos a la lista */
  flashIds: ReadonlySet<string>
  /** interruptores visibles (ocultos por defecto: la receta se abre para leerla) */
  showSwitches: boolean
}) {
  const toast = useToast()
  // al ocultarlos siguen montados lo que dura su animación de salida (`icon-out`), igual que entran con `icon-in`
  const [rendered, setRendered] = useState(showSwitches)
  if (showSwitches && !rendered) setRendered(true)
  const leaving = rendered && !showSwitches
  useEffect(() => {
    if (!leaving) return
    const t = window.setTimeout(() => setRendered(false), prefersReducedMotion() ? 0 : 220)
    return () => window.clearTimeout(t)
  }, [leaving])

  function toggle(ing: Ingredient) {
    void setIngredientInPantry(ing.id, !ing.inPantry)
    if (!ing.inPantry) return
    const onList = shoppingItems.some((i) => i.ingredientId === ing.id)
    toast(
      onList
        ? { message: `${ing.name} agotado` }
        : { message: `${ing.name} agotado`, actionLabel: 'Añadir a la lista', onAction: () => void addToShoppingList(ing.id) },
    )
  }

  return (
    <ul className="space-y-1 pb-8 text-sm text-gray-600 dark:text-gray-300">
      {items.map((ri) => {
        const ing = ingredientsById.get(ri.ingredientId)
        const expired = !!ing?.inPantry && !isUsable(ing)
        const have = isUsable(ing)
        const missingOptional = !have && ri.optional
        return (
          <li
            key={ri.ingredientId}
            className={
              'flex items-center justify-between gap-3 max-md:min-h-8 ' +
              (flashIds.has(ri.ingredientId) ? 'row-flash ' : '') +
              (have ? '' : missingOptional ? 'text-amber-700 dark:text-amber-400' : 'font-medium text-red-700 dark:text-red-400')
            }
          >
            <span>
              {ing?.name ?? '(ingrediente eliminado: edita la receta para quitarlo)'}
              {ri.quantity && ` — ${ri.quantity}${ri.unit ? ` ${ri.unit}` : ''}`}
              {expired && ' — ⚠ caducado'}
              {ri.optional && ' (opcional)'}
            </span>
            {rendered && ing && (
              <span className={(leaving ? 'icon-out' : 'icon-in') + ' flex'}>
              <Switch
                checked={ing.inPantry}
                onChange={() => toggle(ing)}
                tone={ing.frozen ? 'frost' : hasWarning(ing) ? 'amber' : 'emerald'}
                capTone={frozenWithWarning(ing) ? 'amber' : undefined}
                offTone="red"
                label={
                  ing.inPantry
                    ? `${ing.name}: ${ing.frozen ? 'congelado' : 'disponible'}, pulsa para marcar como agotado`
                    : `${ing.name}: agotado, pulsa para marcar como disponible`
                }
              />
              </span>
            )}
          </li>
        )
      })}
    </ul>
  )
}
