import { useSyncExternalStore } from 'react'

/**
 * The side menu's open state, shared by the button in every header and the menu itself
 * (src/components/SideMenu.tsx). A tiny store rather than a context: the buttons live in each
 * screen's header, the menu once at the root.
 */
let open = false
const listeners = new Set<() => void>()

function set(next: boolean) {
  if (open === next) return
  open = next
  for (const listener of listeners) listener()
}

export const openMenu = () => set(true)
export const closeMenu = () => set(false)

export function useMenuOpen(): boolean {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    () => open,
  )
}
