import { createFileRoute, redirect } from '@tanstack/react-router'

/** /admin/tools/<slug> → the tool's Usage page. */
export const Route = createFileRoute('/admin/tools/$tool/')({
  beforeLoad: ({ params }) => {
    throw redirect({ to: '/admin/tools/$tool/usage', params })
  },
})
