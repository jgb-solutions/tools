import { createFileRoute, redirect } from '@tanstack/react-router'
import { TOOLS } from '@/tools'

/** /admin/tools → the first tool. */
export const Route = createFileRoute('/admin/tools/')({
  beforeLoad: () => {
    throw redirect({ to: '/admin/tools/$tool/usage', params: { tool: TOOLS[0].slug } })
  },
})
