'use client'

import { useState } from 'react'
import { ExternalLink, Globe2, Ticket } from 'lucide-react'
import type { BookingMarket, BookingReport, BookingTable } from '@/lib/advance-booking'
import { filmDate, movie } from '@/lib/movie'

const sourceLinks = {
  india: 'https://filmsdiscourse.com/advance-booking/?f=king',
  overseas: 'https://filmsdiscourse.com/advance-booking/king-overseas/',
}

const sourceTime = (date: string) => filmDate(date, { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }) + ' IST'

export function ReportTable({ table, rowHref }: { table: BookingTable; rowHref?: (label: string) => string | undefined }) {
  return (
    <div className="booking-table-card">
      <h4>{table.title}</h4>
      <div className="booking-table-scroll" tabIndex={0} role="region" aria-label={table.title}>
        <table>
          <thead><tr>{table.columns.map((column) => <th key={column} scope="col">{column}</th>)}</tr></thead>
          <tbody>{table.rows.map((row, index) => {
            const href = rowHref?.(row[0])
            return <tr key={`${row[0]}-${index}`} className={/^(all days|total|week \d+)\b/i.test(row[0]) ? 'booking-total-row' : undefined}>
              <th scope="row">{href ? <a href={href} target="_blank" rel="noopener noreferrer">{row[0]}</a> : row[0]}</th>
              {row.slice(1).map((cell, i) => <td key={i}>{cell || '—'}</td>)}
            </tr>
          })}</tbody>
        </table>
      </div>
    </div>
  )
}

export function AdvanceBooking({ booking }: { booking: Record<BookingMarket, BookingReport> }) {
  const [market, setMarket] = useState<BookingMarket>('india')
  const [countryName, setCountryName] = useState('USA')
  const report = booking[market]
  const country = booking.overseas.countries.find(({ name }) => name === countryName) ?? booking.overseas.countries[0]
  const countries: BookingTable = {
    title: 'Country-wise advance booking',
    columns: ['Country', 'Gross (USD)', 'Tickets', 'Shows', 'Cinemas', 'Top city'],
    rows: booking.overseas.countries.map(({ name, gross, tickets, shows, cinemas, city }) => [name, gross, tickets, shows, cinemas, city]),
  }

  return (
    <section className="booking section" id="booking" aria-labelledby="booking-title">
      <div className="frame">
        <div className="section-header booking-header">
          <h2 id="booking-title" data-reveal>Advance booking<span>.</span></h2>
          <div className="booking-header-actions">
            <div className="booking-live"><span className="booking-live-dot" /> <span className="micro">Auto-updating</span><small>Sources checked every 15 min</small></div>
            {movie.ticketUrl && <a className="button button-primary" href={movie.ticketUrl} target="_blank" rel="noopener noreferrer"><Ticket size={17} aria-hidden /> Book tickets on BookMyShow <ExternalLink size={14} aria-hidden /></a>}
          </div>
        </div>
        <div className="booking-overview">
          {(['india', 'overseas'] as const).map((region) => {
            const data = booking[region]
            const domestic = region === 'india'
            const Icon = domestic ? Ticket : Globe2
            return (
              <button key={region} className="booking-market" aria-pressed={market === region} aria-controls="booking-report" onClick={() => setMarket(region)}>
                <span className="booking-market-heading"><Icon size={19} aria-hidden="true" /><strong>{domestic ? 'India' : 'Overseas'}</strong><span className="micro">All dates on sale</span></span>
                <span className="booking-market-gross">{data.metrics[0]?.value || '—'}</span>
                <span className="booking-market-caption">{domestic ? 'Gross excluding blocked seats' : 'Estimated overseas gross · USD'}</span>
                <span className="booking-market-stats"><span><b>{data.metrics.find(({ label }) => label === 'Tickets sold')?.value || '—'}</b> tickets</span><span><b>{data.metrics.find(({ label }) => label === 'Shows')?.value || '—'}</b> shows</span></span>
                <span className="booking-market-time">Data as of <time dateTime={data.updatedAt}>{sourceTime(data.updatedAt)}</time></span>
              </button>
            )
          })}
        </div>
        <div className="booking-report" id="booking-report">
          <div className="booking-report-heading">
            <div><h3>{market === 'india' ? 'India report' : 'Overseas report'}</h3><p>All dates currently on sale · <time dateTime={report.updatedAt}>{sourceTime(report.updatedAt)}</time></p></div>
            <a className="text-link" href={sourceLinks[market]} target="_blank" rel="noopener noreferrer">Films Discourse <ExternalLink size={14} aria-hidden /></a>
          </div>
          <div className="booking-metrics">
            {report.metrics.map(({ label, value, note }) => (
              <div className="booking-metric" key={label}><span>{label}</span><strong>{value}</strong>{note && <small>{note}</small>}</div>
            ))}
          </div>
          <ReportTable table={report.days} />
          {market === 'india' ? (
            <div className="booking-breakdowns">{report.tables.map((table) => <ReportTable key={table.title} table={table} />)}</div>
          ) : (
            <>
              <ReportTable table={countries} />
              {country && <div className="booking-country">
                <div className="booking-report-heading">
                  <div><h3>Market details</h3>{country.updated && <p>{country.name} · Last source update {country.updated}</p>}</div>
                  <div className="booking-country-select"><label htmlFor="booking-country">Country</label><select id="booking-country" value={country.name} onChange={(event) => setCountryName(event.target.value)}>{booking.overseas.countries.map(({ name }) => <option key={name}>{name}</option>)}</select></div>
                </div>
                {country.tables.length > 0 ? <div className="booking-breakdowns">{country.tables.map((table) => <ReportTable key={table.title} table={table} />)}</div> : <p className="booking-note">Detailed city and cinema-chain figures are currently unavailable for this market.</p>}
              </div>}
            </>
          )}
          <div className="booking-source-note">
            <p>{market === 'india' ? 'Figures cover cinemas tracked by Films Discourse. Gross, tickets and occupancy exclude blocked seats unless otherwise labelled. Nett excludes tax.' : 'Overseas grosses are approximate USD estimates based on tracked and estimated ticket sales. Country and day totals can differ because of reporting coverage.'} Figures reflect advance sales only.</p>
            <p>{report.checkedAt ? <>Last successful source check <time dateTime={report.checkedAt}>{sourceTime(report.checkedAt)}</time>.</> : 'Showing a saved report until the next successful source check.'} <a href={market === 'india' ? 'https://www.sacnilk.com/quicknews/King_2026_Overall_Advance_Booking_Report' : 'https://www.sacnilk.com/quicknews/King_2026_USA_Advance_Booking'} target="_blank" rel="noopener noreferrer">{market === 'india' ? 'Sacnilk India tracker' : 'Sacnilk USA tracker'} <ExternalLink size={12} aria-hidden /></a></p>
          </div>
        </div>
      </div>
    </section>
  )
}
