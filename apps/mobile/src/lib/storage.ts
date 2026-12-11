import AsyncStorage from '@react-native-async-storage/async-storage'
import { useCallback, useEffect, useState } from 'react'
import * as z from 'zod'

/**
 * Small "recent items" lists kept on this device only (AsyncStorage): recent numbers, checks,
 * videos and links. Newest first, de-duplicated by key, capped. What's read back is checked with
 * `schema`: entries that don't match (an older shape, a damaged file) are dropped.
 */
export function useRecentList<T>(storageKey: string, schema: z.ZodType<T>, keyOf: (item: T) => string, limit = 10) {
  const [items, setItems] = useState<T[]>([])

  useEffect(() => {
    AsyncStorage.getItem(storageKey)
      .then((raw) => {
        const parsed = z.array(z.unknown()).safeParse(raw ? JSON.parse(raw) : [])
        if (!parsed.success) return
        const valid = parsed.data.flatMap((entry) => {
          const item = schema.safeParse(entry)
          return item.success ? [item.data] : []
        })
        setItems(valid.slice(0, limit))
      })
      .catch(() => {})
  }, [storageKey, schema, limit])

  const save = useCallback(
    (next: T[]) => {
      setItems(next)
      AsyncStorage.setItem(storageKey, JSON.stringify(next)).catch(() => {})
    },
    [storageKey],
  )

  const add = useCallback(
    (item: T) =>
      setItems((list) => {
        const next = [item, ...list.filter((i) => keyOf(i) !== keyOf(item))].slice(0, limit)
        AsyncStorage.setItem(storageKey, JSON.stringify(next)).catch(() => {})
        return next
      }),
    [storageKey, keyOf, limit],
  )

  const remove = useCallback((key: string) => save(items.filter((i) => keyOf(i) !== key)), [items, keyOf, save])
  const clear = useCallback(() => save([]), [save])

  return { items, add, remove, clear }
}
