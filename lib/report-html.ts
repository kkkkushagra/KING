import { parse } from 'node-html-parser'

// Extract the report's small public elements without parsing full pages with
// advertising, scripts and duplicated mobile markup on the Free Worker.
export function plain(html = '') {
  const text = html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()
  return text.includes('&') ? parse(text).text : text
}

export function blocks(html: string, tag: string, className?: string) {
  const attributes = className ? `[^>]*\\bclass="(?:[^" ]+ )*${className}(?: [^"]*)?"[^>]*` : '[^>]*'
  return Array.from(html.matchAll(new RegExp(`<${tag}\\b${attributes}>([\\s\\S]*?)<\\/${tag}>`, 'gi')), (match) => match[1])
}

export function field(html: string, tag: string, className?: string) {
  return plain(blocks(html, tag, className)[0])
}

export function tableRows(html: string) {
  return blocks(html, 'tr').map((row) => Array.from(row.matchAll(/<(th|td)\b[^>]*>([\s\S]*?)<\/\1>/gi), (match) => plain(match[2])))
}
