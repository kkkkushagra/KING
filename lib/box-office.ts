import { blocks, field, plain, tableRows } from './report-html'
import type { BookingTable } from './advance-booking'
import { boxOfficeUrl, collectionDayUrl } from './movie'

type Metric = { label: string; value: string; note?: string }
export type CollectionReport = {
  kind: 'summary' | 'daily'
  title: string
  sourceUrl: string
  updatedAt: string
  checkedAt?: string
  metrics: Metric[]
  tables: BookingTable[]
  day?: number
  status?: string
  overseasUpdatedAt?: string
}

function readTable(html: string, title: string): BookingTable | undefined {
  // Ignore duplicate values rendered for the smaller layout of the source page.
  const clean = html.replace(/<span class="(?:m-in sub|m-in|ds-ww-msub)"[^>]*>[\s\S]*?<\/span>(?:<\/span>)?/g, '')
  const columns = tableRows(blocks(clean, 'thead')[0] || '')[0]
  const rows = [...tableRows(blocks(clean, 'tbody')[0] || ''), ...tableRows(blocks(clean, 'tfoot')[0] || '')]
  if (!columns?.length || !rows.length || rows.some((row) => row.length !== columns.length)) return
  return { title, columns, rows }
}

function sourceDate(text: string) {
  const parts = text.match(/(\d{1,2})\s+([A-Za-z]{3})\s+(\d{4}),?\s+(\d{1,2}):(\d{2})\s*(AM|PM)\s*IST/i)
  if (!parts) return
  const [, date, month, year, hour, minute, meridiem] = parts
  const monthIndex = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'].indexOf(month.toLowerCase())
  if (monthIndex < 0) return
  const hours = Number(hour) % 12 + (meridiem.toUpperCase() === 'PM' ? 12 : 0)
  const time = Date.UTC(Number(year), monthIndex, Number(date), hours, Number(minute)) - 330 * 60000
  return new Date(time).toISOString()
}

function articleDate(html: string) {
  const value = html.match(/<meta\s+property="article:modified_time"\s+content="([^"]+)"/i)?.[1]
  return value && Number.isFinite(Date.parse(value)) ? new Date(value).toISOString() : undefined
}

function money(value: string | undefined): value is string {
  return !!value && /^₹\s*[\d,.]+\s*(?:Cr|L|Lac|Lakh|K)?(?:\s|$)/i.test(value)
}

function section(html: string, type: string) {
  return html.match(new RegExp(`<section\\b[^>]*data-br-type="${type}"[^>]*>([\\s\\S]*?)<\\/section>`, 'i'))?.[1] || ''
}

function readTiles(html: string, itemClass: 'br-tile' | 'ds-stat'): Metric[] {
  // These cards contain only a label and a value; the individual fields can
  // be extracted directly without including the source's decorative markup.
  if (itemClass === 'br-tile') {
    return blocks(html, 'div', itemClass).map((tile) => ({ label: field(tile, 'span'), value: field(tile, 'b') }))
      .filter(({ label, value }) => label && value)
  }
  return Array.from(html.matchAll(/<div class="ds-stat">\s*<div class="ds-stat__k">([\s\S]*?)<\/div>\s*<div class="ds-stat__v[^\"]*">([\s\S]*?)<\/div>/g), ([, label, value]) => ({ label: plain(label), value: plain(value) }))
    .filter(({ label, value }) => label && value)
}

export function readCollectionSummary(html: string, expectedTitle = 'King', sourceUrl = boxOfficeUrl): CollectionReport | undefined {
  const start = html.indexOf('<h1 class="br-title"')
  const page = start < 0 ? html : html.slice(start)
  if (field(page, 'h1').toLowerCase() !== expectedTitle.toLowerCase()) throw new Error('Unexpected Sacnilk film page')
  const daywise = section(page, 'daywise')
  const days = readTable(blocks(daywise, 'table', 'br-dw')[0] || '', 'Day-wise collections · all languages')
  const updatedAt = sourceDate(field(daywise, 'p', 'br-stamp'))
  const netColumn = days?.columns.indexOf('India net') ?? -1
  const total = days?.rows.find((row) => /^Total\b/i.test(row[0]))
  if (!days || !updatedAt || !total || netColumn < 0 || !money(total[netColumn])) return
  const metrics: Metric[] = [{ label: 'India net', value: total[netColumn] }]
  const gross = total[days.columns.indexOf('Gross')]
  if (money(gross)) metrics.push({ label: 'India gross', value: gross })
  const footfalls = total[days.columns.indexOf('Footfalls')]
  if (footfalls && /\d/.test(footfalls)) metrics.push({ label: 'Footfalls', value: footfalls })

  const overseas = section(page, 'overseas')
  const international = readTiles(overseas, 'br-tile')
  const overseasUpdatedAt = sourceDate(field(overseas, 'p', 'br-stamp'))
  const overseasGross = international.find(({ label }) => /overseas gross/i.test(label))?.value
  const worldwideGross = international.find(({ label }) => /worldwide gross/i.test(label))?.value
  metrics.splice(2, 0,
    { label: 'Overseas gross', value: money(overseasGross) ? overseasGross : '—', note: money(overseasGross) ? 'Latest published overseas total' : 'Awaiting overseas figures' },
    { label: 'Worldwide gross', value: money(overseasGross) && money(worldwideGross) ? worldwideGross : '—', note: money(overseasGross) && money(worldwideGross) ? 'Published worldwide total' : 'Awaiting worldwide figures' },
  )
  const overseasDays = readTable(blocks(overseas, 'table')[0] || '', 'Overseas collection by day')
  const live = section(page, 'live')
  const liveMetrics = readTiles(live, 'br-tile')
  const lastDay = days.rows.filter((row) => /^Day \d+\b/i.test(row[0])).at(-1)
  const day = lastDay ? Number(lastDay[0].match(/^Day (\d+)/)?.[1]) : undefined
  if (day && lastDay && money(lastDay[netColumn])) metrics.push({ label: `Day ${day} India net`, value: lastDay[netColumn], note: /live estimate/i.test(lastDay[0]) ? 'Live estimate' : 'Latest published day' })
  metrics.push(...liveMetrics.filter(({ value }) => /\d/.test(value)))
  return {
    kind: 'summary', title: 'India & worldwide collection', sourceUrl, updatedAt, overseasUpdatedAt,
    day,
    status: /live estimate/i.test(lastDay?.[0] ?? '') ? 'Includes today’s live estimate' : 'Latest published collections',
    metrics, tables: [days, ...(overseasDays ? [overseasDays] : [])],
  }
}

export function readDailyCollection(html: string, day: number, expectedTitle = 'King', sourceUrl = collectionDayUrl(day)): CollectionReport | undefined {
  const heading = field(html, 'h1')
  if (heading.toLowerCase() !== `${expectedTitle} Box Office Collection Day ${day}`.toLowerCase()) throw new Error('Unexpected Sacnilk daily report')
  const updatedAt = articleDate(html)
  const card = blocks(html, 'section', 'ds-dp-card')[0] || ''
  const net = field(card, 'span', 'ds-hero-fig__v')
  if (!updatedAt || !money(net)) return
  const status = field(card, 'span', 'ds-pill') || 'Published estimate'
  const metrics: Metric[] = [{ label: `Day ${day} India net`, value: net, note: status }]
  metrics.push(...readTiles(card, 'ds-stat'))
  const tables: BookingTable[] = []
  const summary = readTable(blocks(html, 'table', 'ds-dp-t')[0] || '', 'India collection · day and week totals')
  const languages = readTable(blocks(html, 'table', 'ds-dp-lt')[0] || '', `Day ${day} collection by language`)
  if (summary) tables.push(summary)
  if (languages) tables.push(languages)

  // Region tables on the public daily report are ordinary HTML tables. The
  // source also publishes an overall time-of-day breakdown for each format.
  const occupancy: string[][] = []
  const occupancySections = html.matchAll(/<section\b[^>]*>\s*<h2\b[^>]*>([\s\S]*?)<\/h2>([\s\S]*?)<\/section>/gi)
  for (const [, rawHeading, body] of occupancySections) {
    const heading = plain(rawHeading).replace(/^🎭\s*/, '')
    if (heading.endsWith('Overall Occupancy')) {
      const format = heading.replace(/^[\s\S]*? - /, '').replace(/ - Day \d+ Overall Occupancy$/, '')
      const figures = Array.from(body.matchAll(/<span\s+class="occupancy-[^"]*"[^>]*>([\s\S]*?)<\/span>/g), ([, value]) => plain(value)).slice(0, 5)
      if (figures.length === 5) occupancy.push([format, ...figures])
    } else if (heading.endsWith('Occupancy in Major Regions') || heading.endsWith('State Wise Gross Collection Report')) {
      const table = readTable(blocks(body, 'table')[0] || '', heading.replace(/^[\s\S]*? - /, ''))
      if (table) tables.push(table)
    }
  }
  if (occupancy.length) tables.splice(languages && summary ? 2 : Number(!!languages || !!summary), 0, {
    title: `Day ${day} occupancy by language and format`,
    columns: ['Language / format', 'Overall', 'Morning', 'Afternoon', 'Evening', 'Night'], rows: occupancy,
  })
  return { kind: 'daily', title: `Day ${day} detailed report`, sourceUrl, day, updatedAt, status, metrics, tables }
}

async function fetchPage(url: string) {
  const request = () => fetch(url, { cache: 'no-store', signal: AbortSignal.timeout(8000) })
  const response = await request().catch(() => request())
  if (!response.ok) throw new Error('Sacnilk returned HTTP ' + response.status)
  return response.text()
}

export async function fetchCollectionSummary() {
  const report = readCollectionSummary(await fetchPage(boxOfficeUrl))
  if (!report) throw new Error('Sacnilk has not published collection figures yet')
  return report
}

export async function fetchDailyCollection(day: number) {
  const report = readDailyCollection(await fetchPage(collectionDayUrl(day)), day)
  if (!report) throw new Error('Sacnilk has not published this day’s collections yet')
  return report
}
