import { Link } from '@tanstack/react-router'
import type { ReactNode } from 'react'
import type { ToolPage } from './tool-pages'

/** Typed link to /admin/tools/<slug>/<segment>. */
export function ToolPageLink({
  slug,
  segment,
  className,
  activeClassName,
  onClick,
  children,
}: {
  slug: string
  segment: ToolPage['segment']
  className?: string
  activeClassName?: string
  onClick?: () => void
  children: ReactNode
}) {
  const common = { params: { tool: slug }, className, onClick, activeProps: activeClassName ? { className: activeClassName } : undefined }
  switch (segment) {
    case 'usage':
      return (
        <Link to="/admin/tools/$tool/usage" {...common}>
          {children}
        </Link>
      )
    case 'lookups':
      return (
        <Link to="/admin/tools/$tool/lookups" {...common}>
          {children}
        </Link>
      )
    case 'domains':
      return (
        <Link to="/admin/tools/$tool/domains" {...common} activeOptions={{ exact: false }}>
          {children}
        </Link>
      )
  }
}
