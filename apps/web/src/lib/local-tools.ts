import { useMemo } from 'react'
import { CATEGORIES, TOOLS, type Tool } from '@/tools'
import { useI18n } from './i18n'

/**
 * The tools and categories in the page's language: names and descriptions from the shared catalog
 * (the same words as the app). Search keeps working in English too, since the English SEO copy stays in
 * what it matches (@jgb/core/tool-filter).
 */
export function useLocalTools(): Tool[] {
  const { locale, t } = useI18n()
  return useMemo(
    () =>
      locale === 'en'
        ? TOOLS
        : TOOLS.map((tool) => ({ ...tool, name: t(`tools.${tool.id}.name`), description: t(`tools.${tool.id}.description`) })),
    [locale, t],
  )
}

export type LocalCategory = Omit<(typeof CATEGORIES)[number], 'label' | 'short'> & { label: string; short: string }

export function useLocalCategories(): LocalCategory[] {
  const { t } = useI18n()
  return useMemo(() => CATEGORIES.map((c) => ({ ...c, label: t(`categories.${c.id}`), short: t(`site.categoryShort.${c.id}`) })), [t])
}
