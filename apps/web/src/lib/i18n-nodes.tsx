import { Fragment, type ReactNode } from 'react'

/**
 * A translated sentence with elements in it ("Catalogs from {iptv}, {radio} and {podcasts}."): pass the
 * text with its placeholders left as they are (`t(key, { iptv: '{iptv}' })`) and the element for
 * each name. The words around them come from the language, so each language puts the links where
 * its grammar wants them.
 */
export function fillNodes(text: string, nodes: Record<string, ReactNode>): ReactNode[] {
  return text.split(/\{(\w+)\}/).map((part, index) => (
    // Odd positions are the placeholder names, even ones the text between them.
    <Fragment key={index}>{index % 2 === 1 ? (nodes[part] ?? `{${part}}`) : part}</Fragment>
  ))
}
