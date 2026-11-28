import { useSyncExternalStore } from 'react'

/*
 * ¿Hay una versión nueva de la app descargada y esperando a «Actualizar»? La sabe `UpdatePrompt` (service worker);
 * la guarda aquí para que «Acerca de» no diga «Al día» mientras tanto (la consulta a GitHub es diaria y puede ir
 * por detrás del despliegue).
 */
let pending = false
const listeners = new Set<() => void>()

/** Lo llama `UpdatePrompt` cuando cambia el estado del service worker. */
export function setAppUpdatePending(value: boolean) {
  if (pending === value) return
  pending = value
  listeners.forEach((l) => l())
}

/** true si hay una versión nueva de la app lista para instalar con «Actualizar». */
export function useAppUpdatePending(): boolean {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l)
      return () => listeners.delete(l)
    },
    () => pending,
  )
}
