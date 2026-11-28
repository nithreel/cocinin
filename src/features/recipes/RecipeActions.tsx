import type { Ref } from 'react'
import { CartIcon, LinkIcon, PantryIcon, PencilIcon, ShareIcon } from '../../components/icons'
import RemoveButton from '../../components/RemoveButton'
import IconsReveal from '../../components/IconsReveal'
import { rowIconButton } from '../../components/buttonStyles'
import { safeRecipeLink } from '../../lib/recipeExtras'

/** Fila de acciones de una receta abierta, sobre «Ingredientes» y fija bajo el nombre al bajar: a la izquierda
 *  despensa (muestra los interruptores para agotar mientras cocinas) y añadir lo que falta a la lista; a la derecha
 *  enlace (si lo hay), compartir, editar y eliminar. Así el título y las etiquetas usan todo el ancho de la cabecera. */
export default function RecipeActions({
  ref,
  title,
  link,
  missingCount,
  adding,
  confirmingDelete,
  pantryMode,
  onTogglePantry,
  onAddMissing,
  onShare,
  onEdit,
  onDelete,
}: {
  /** la tarjeta mide su alto (`--actions-h`) para pegar las cabeceras de sección debajo */
  ref: Ref<HTMLDivElement>
  title: string
  link?: string
  /** cuántos ingredientes se añadirían (o se están añadiendo) a la lista */
  missingCount: number
  /** animación del carrito en curso (verde con ✓) */
  adding: boolean
  confirmingDelete: boolean
  /** interruptores de despensa visibles en los ingredientes */
  pantryMode: boolean
  onTogglePantry: () => void
  onAddMissing: () => void
  onShare: () => void
  onEdit: () => void
  onDelete: () => void
}) {
  const href = safeRecipeLink(link)
  return (
    <div
      ref={ref}
      className="kb-static sticky top-[calc(var(--head-h)+var(--card-h,0px))] z-[15] -mx-4 flex items-center justify-between bg-white px-4 pb-2 dark:bg-moss-900"
    >
      <div className="flex items-center gap-4">
        <button
          type="button"
          onClick={onTogglePantry}
          aria-pressed={pantryMode}
          aria-label={pantryMode ? 'Ocultar los interruptores de despensa' : 'Mostrar los interruptores de despensa'}
          title={pantryMode ? 'Ocultar los interruptores de despensa' : 'Agotar ingredientes (interruptores de despensa)'}
          className={rowIconButton + (pantryMode ? ' !text-emerald-600 dark:!text-emerald-400' : '')}
        >
          <PantryIcon className="h-5 w-5" />
        </button>
        {(missingCount > 0 || adding) && (
          <button
            type="button"
            onClick={onAddMissing}
            aria-label={`Añadir a la lista de la compra lo que falta (${missingCount})`}
            title={`Añadir a la lista lo que falta (${missingCount})`}
            className={
              "cart-btn ripple relative flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-gray-500 hover:bg-gray-100 hover:text-emerald-700 after:absolute after:-inset-2 after:content-[''] dark:text-gray-400 dark:hover:bg-moss-800 dark:hover:text-emerald-400" +
              (adding ? ' cart-done' : '')
            }
          >
            <span className="cart-ico">
              <CartIcon className="h-5 w-5" />
            </span>
            <svg viewBox="0 0 24 24" className="add-check absolute h-4 w-4" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M5 12.5l4.5 4.5L19 7" />
            </svg>
          </button>
        )}
      </div>
      <IconsReveal show={!confirmingDelete} className="flex items-center gap-4">
        {href && (
          <a
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`Abrir el enlace de «${title}»`}
            title="Ver la receta original"
            className={rowIconButton}
          >
            <LinkIcon />
          </a>
        )}
        <button type="button" onClick={onShare} aria-label={`Compartir «${title}»`} title="Compartir la receta (WhatsApp)" className={rowIconButton}>
          <ShareIcon />
        </button>
        <button type="button" onClick={onEdit} aria-label={`Editar «${title}»`} title="Editar la receta" className={rowIconButton}>
          <PencilIcon />
        </button>
        <RemoveButton trash row={false} onRemove={onDelete} label={`Eliminar «${title}»`} title="Eliminar la receta" />
      </IconsReveal>
    </div>
  )
}
