import { useEffect, useRef, useState } from 'react'

/**
 * Measure an element's content width so SVG charts render 1:1 (readable text at any size).
 * The measured element must not be sized by its content (use `w-full min-w-0 overflow-hidden`).
 */
export function useWidth<T extends HTMLElement>(fallback = 640) {
  const ref = useRef<T | null>(null)
  const [width, setWidth] = useState(fallback)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const ro = new ResizeObserver(([entry]) => setWidth(Math.max(240, Math.round(entry.contentRect.width))))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  return [ref, width] as const
}
