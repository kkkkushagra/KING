import { parse } from 'node-html-parser'

export const bookingUrls = {
  india: 'https://filmsdiscourse.com/advance-booking/?f=king',
  overseas: 'https://filmsdiscourse.com/advance-booking/king-overseas/',
}

export type BookingMarket = keyof typeof bookingUrls
type Metric = { label: string; value: string; note?: string }
export type BookingTable = { title: string; columns: string[]; rows: string[][] }
type Country = { name: string; gross: string; tickets: string; shows: string; cinemas: string; city: string; tables: BookingTable[]; updated?: string }

export type BookingReport = {
  market: BookingMarket
  updatedAt: string
  checkedAt?: string
  metrics: Metric[]
  days: BookingTable
  tables: BookingTable[]
  countries: Country[]
}

// Extract only the small, known report elements. Parsing the full page (including
// share controls and seat maps) exceeds the production Worker's CPU budget.
function plain(html = '') {
  const text = html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()
  return text.includes('&') ? parse(text).text : text
}

function blocks(html: string, tag: string, className?: string) {
  const attributes = className ? `[^>]*\\bclass="(?:[^" ]+ )*${className}(?: [^"]*)?"[^>]*` : '[^>]*'
  return Array.from(html.matchAll(new RegExp(`<${tag}\\b${attributes}>([\\s\\S]*?)<\\/${tag}>`, 'gi')), (match) => match[1])
}

function field(html: string, tag: string, className?: string) {
  return plain(blocks(html, tag, className)[0])
}

function tableRows(html: string) {
  return blocks(html, 'tr').map((row) => Array.from(row.matchAll(/<(th|td)\b[^>]*>([\s\S]*?)<\/\1>/gi), (match) => plain(match[2])))
}

function rankedTables(html: string, market: BookingMarket): BookingTable[] {
  return Array.from(html.matchAll(/<h3\b[^>]*>([\s\S]*?)<\/h3>[\s\S]*?<ol\b[^>]*class="ab-bars"[^>]*>([\s\S]*?)<\/ol>/gi)).flatMap(([, title, list]) => {
    const rows = blocks(list, 'li').flatMap((row) => {
      const fields = row.match(/<span class="n">([\s\S]*?)<\/span>\s*<span class="v num">([\s\S]*?)<\/span>[\s\S]*?<span class="d">([\s\S]*?)<\/span>/i)
      if (!fields) return []
      const name = plain(fields[1])
      const tickets = plain(fields[2]).replace(/\s+tickets$/i, '')
      const detail = plain(fields[3])
      if (!name || !/^\d[\d,]*$/.test(tickets)) return []
      return [market === 'india'
        ? [name, tickets, ...detail.split(' · ').map((part) => part.replace(/ (shows|full)$/, ''))]
        : [name, tickets, detail]]
    })
    const columns = market === 'india' ? ['Market', 'Tickets', 'Gross', 'Shows', 'Occupancy'] : ['Market', 'Tickets', 'Details']
    return rows.length ? [{ title: plain(title), columns, rows: rows.map((row) => columns.map((_, i) => row[i] || '—')) }] : []
  })
}

export function readBookingReport(html: string, market: BookingMarket): BookingReport {
  const start = html.indexOf('<section class="ab-hero')
  const end = html.indexOf('id="articles"', start)
  const page = start < 0 ? html : html.slice(start, end < 0 ? undefined : end)
  const heading = field(page, 'h1')
  const updatedAt = page.match(/<time\b[^>]*\bdatetime="([^"]+)"/i)?.[1]
  if (!/^king\s/i.test(heading) || !heading.toLowerCase().includes(market) || !updatedAt || !Number.isFinite(Date.parse(updatedAt))) {
    throw new Error('KING ' + market + ' booking report could not be identified')
  }

  const table = blocks(page, 'table', 'ab-dw-t')[0] || ''
  const headers = tableRows(blocks(table, 'thead')[0] || '')
  const columns = market === 'overseas' ? [...(headers[0] ?? []).slice(0, 6), ...(headers[1] ?? [])] : headers[0]
  const rows = [...tableRows(blocks(table, 'tbody')[0] || ''), ...tableRows(blocks(table, 'tfoot')[0] || '')]
  if (!columns?.length || !rows.length || rows.some((row) => row.length !== columns.length)) {
    throw new Error('Unexpected booking table format')
  }
  const days = { title: 'Advance by show date', columns, rows }
  const metrics: Metric[] = []
  const countries: Country[] = []
  let tables: BookingTable[] = []

  if (market === 'india') {
    const money = blocks(page, 'div', 'abx-m')
    for (const item of money) {
      metrics.push({ label: field(item, 'span', 'k') + ' · ' + field(item, 'span', 'sub'), value: field(item, 'b') })
    }
    const tiles = page.match(/<div class="abx-tiles">([\s\S]*?)<\/div>\s*<\/div>/)?.[1] || ''
    for (const item of blocks(tiles + '</div>', 'div')) {
      metrics.push({ label: field(item, 'span', 'k'), value: field(item, 'b'), note: field(item, 'span', 'x') || undefined })
    }
    const chains = blocks(page, 'div', 'abx-pic-h')[0]
    if (chains) {
      metrics.push({ label: 'PVR · INOX · Cinepolis', value: field(chains, 'b'), note: [field(chains, 'span', 'sub'), field(page, 'p', 'abx-pic-m')].filter(Boolean).join(' · ') })
    }
    tables = rankedTables(page, market)
    if (money.length < 3 || metrics.length < 7 || !tables.length) throw new Error('India advance booking breakdown unavailable')
  } else {
    const total = blocks(page, 'div', 'ovc-total')[0] || ''
    const coverage = field(total, 'p').match(/([\d,]+) countries\s*·\s*([\d,]+) tickets\s*·\s*([\d,]+) shows\s*·\s*([\d,]+) cinemas/i)
    if (!coverage) throw new Error('Overseas totals unavailable')
    metrics.push(
      { label: 'Overseas gross (USD)', value: field(total, 'b'), note: 'Estimated gross · all show dates' },
      { label: 'Tickets sold', value: coverage[2] },
      { label: 'Shows', value: coverage[3] },
      { label: 'Cinemas', value: coverage[4] },
      { label: 'Tracked markets', value: coverage[1] },
    )
    const panels = new Map(blocks(page, 'dialog', 'ovc-panel').map((panel) => [field(panel, 'h2').replace(/^King\s*·\s*/i, ''), panel]))
    for (const card of blocks(page, 'article', 'ovc-card')) {
      const name = field(card, 'h3')
      const facts = new Map(Array.from(card.matchAll(/<dt>([^<]+)<\/dt>\s*<dd\b[^>]*>([\s\S]*?)<\/dd>/g), ([, label, amount]) => [plain(label), plain(amount)]))
      const panel = panels.get(name)
      const updated = panel && blocks(panel, 'div', 'ab-fig').find((figure) => field(figure, 'span').startsWith('Last update'))
      const gross = field(card, 'p', 'ovc-g')
      if (!name || !gross || !facts.get('Tickets')) continue
      countries.push({
        name, gross, tickets: facts.get('Tickets') || '—', shows: facts.get('Shows') || '—', cinemas: facts.get('Cinemas') || '—',
        city: field(blocks(card, 'p', 'ovc-city')[0] || '', 'b') || '—', tables: panel ? rankedTables(panel, market) : [],
        updated: updated ? `${field(updated, 'b')} · ${field(updated, 'span').replace('Last update, ', '')}` : undefined,
      })
    }
    if (!countries.length) throw new Error('Overseas country breakdown unavailable')
  }
  if (metrics.some(({ value }) => !/\d/.test(value))) throw new Error('Invalid booking metrics')
  return { market, updatedAt, metrics, days, tables, countries }
}

export async function fetchBookingReport(market: BookingMarket) {
  const request = () => fetch(bookingUrls[market], { cache: 'no-store', signal: AbortSignal.timeout(8000) })
  // Retry a disconnected request once; HTTP errors remain subject to the regular refresh schedule.
  const response = await request().catch(() => request())
  if (!response.ok) throw new Error('Booking tracker returned HTTP ' + response.status)
  return readBookingReport(await response.text(), market)
}
