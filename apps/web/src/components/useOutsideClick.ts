import { useEffect, type RefObject } from 'react'

/** Call `onOutside` when the user presses anywhere outside `ref` (e.g. to close a dropdown). */
export function useOutsideClick(ref: RefObject<HTMLElement | null>, onOutside: () => void, active = true) {
  useEffect(() => {
    if (!active) return
    const onPointerDown = (e: PointerEvent) => {
      if (e.target instanceof Node && ref.current && !ref.current.contains(e.target)) onOutside()
    }
    document.addEventListener('pointerdown', onPointerDown)
    return () => document.removeEventListener('pointerdown', onPointerDown)
  }, [ref, onOutside, active])
}
