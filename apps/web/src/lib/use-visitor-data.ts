import { useCallback, useEffect, useState } from 'react'

/**
 * Data for one visitor on a prerendered page (their IP, their recent checks): the static HTML is the
 * same for everyone, so this loads in the browser once the page opens, through a server function.
 * `data` is undefined until then. Failures leave `fallback` (the page works without it).
 */
export function useVisitorData<T>(load: () => Promise<T>, fallback: T) {
  const [data, setData] = useState<T | undefined>(undefined)
  const reload = useCallback(
    () =>
      load()
        .catch(() => fallback)
        .then(setData),
    [load, fallback],
  )
  useEffect(() => {
    void reload()
  }, [reload])
  return { data, setData, reload }
}
