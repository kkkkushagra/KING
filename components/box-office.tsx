'use client'

import { useEffect, useState } from 'react'
import { ExternalLink } from 'lucide-react'
import { ReportTable } from '@/components/advance-booking'
import type { CollectionReport } from '@/lib/box-office'
import { boxOfficeUrl, collectionDayUrl, filmDate, movie, releaseAt, worldwideUrl } from '@/lib/movie'

const timestamp = (date: string) => filmDate(date, { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' }) + ' IST'
const reportDayHref = (label: string) => {
  const day = label.match(/^Day (\d+)\b/i)?.[1]
  return day ? collectionDayUrl(Number(day)) : undefined
}

function Metrics({ metrics }: { metrics: CollectionReport['metrics'] }) {
  return <div className="booking-metrics">
    {metrics.map(({ label, value, note }) => <div key={label} className="booking-metric"><span>{label}</span><strong>{value}</strong>{note && <small>{note}</small>}</div>)}
  </div>
}

function ReportHeading({ report }: { report: CollectionReport }) {
  return <div className="booking-report-heading">
    <div><h3>{report.title}</h3><p>{report.status && `${report.status} · `}Data as of <time dateTime={report.updatedAt}>{timestamp(report.updatedAt)}</time></p></div>
    <a className="text-link" href={report.sourceUrl} target="_blank" rel="noopener noreferrer">Sacnilk report <ExternalLink size={14} aria-hidden /></a>
  </div>
}

function DailyDetails({ report }: { report: CollectionReport }) {
  const [selectedRegion, setSelectedRegion] = useState('')
  const regions = report.tables.filter(({ title }) => /Occupancy in Major Regions/i.test(title))
  const selected = regions.find(({ title }) => title === selectedRegion) ?? regions[0]
  return <div className="collection-daily">
    <ReportHeading report={report} />
    <Metrics metrics={report.metrics} />
    {report.tables.filter(({ title }) => !/Occupancy in Major Regions/i.test(title)).map((table) => <ReportTable table={table} key={table.title} />)}
    {selected && <div className="collection-regions">
      <div className="booking-report-heading"><div><h3>City-wise occupancy</h3><p>Day {report.day} · select language and format</p></div>
        <div className="booking-country-select"><label htmlFor="collection-regions">Language and format</label><select id="collection-regions" value={selected.title} onChange={(event) => setSelectedRegion(event.target.value)}>{regions.map(({ title }) => <option key={title} value={title}>{title.replace(/ - Day \d+ Occupancy in Major Regions$/i, '')}</option>)}</select></div>
      </div>
      <ReportTable table={selected} />
    </div>}
    {report.checkedAt && <p className="booking-note">Last successful daily source check <time dateTime={report.checkedAt}>{timestamp(report.checkedAt)}</time>.</p>}
  </div>
}

export function BoxOffice({ collection }: { collection: { summary: CollectionReport | null; daily: CollectionReport | null } }) {
  const [released, setReleased] = useState(false)
  useEffect(() => {
    function checkRelease() { setReleased(Date.now() >= releaseAt) }
    checkRelease()
    const timer = setInterval(checkRelease, 60000)
    return () => clearInterval(timer)
  }, [])
  const { summary, daily } = collection
  const hasData = !!(summary || daily)
  return <section className="booking box-office section" id="box-office" aria-labelledby="box-office-title">
    <div className="frame">
      <div className="section-header booking-header">
        <h2 id="box-office-title" data-reveal>Box office<span>.</span></h2>
        <div className="booking-header-actions">
          <div className="booking-live"><span className={'booking-live-dot' + (!released && !hasData ? ' collection-waiting-dot' : '')} /><span className="micro">{released || hasData ? 'Auto-updating collection' : 'Starts on release day'}</span><small>{released || hasData ? 'Sources checked every 15 min' : filmDate(movie.release, { day: 'numeric', month: 'long', year: 'numeric' })}</small></div>
          <a className="text-link" href={boxOfficeUrl} target="_blank" rel="noopener noreferrer">Source: Sacnilk <ExternalLink size={14} aria-hidden /></a>
        </div>
      </div>
      {!hasData && <div className="collection-pending">
        <h3>{released ? 'Awaiting the first collection report' : 'Collection tracking begins on release day'}</h3>
        <p>{released ? 'Figures will appear automatically when Sacnilk publishes its first collection update.' : `India and worldwide collections, daily earnings and occupancy will appear here as soon as Sacnilk publishes the figures from ${filmDate(movie.release, { day: 'numeric', month: 'long' })}.`}</p>
        <Metrics metrics={['India net', 'India gross', 'Overseas gross', 'Worldwide gross'].map((label) => ({ label, value: '—' }))} />
        {movie.ticketUrl && <a className="button button-primary" href={movie.ticketUrl} target="_blank" rel="noopener noreferrer">Book tickets on BookMyShow <ExternalLink size={14} aria-hidden /></a>}
      </div>}
      {summary && <div className="collection-summary">
        <ReportHeading report={summary} />
        <Metrics metrics={summary.metrics} />
        {summary.overseasUpdatedAt && <p className="booking-note collection-overseas-time">Overseas and worldwide totals as of <time dateTime={summary.overseasUpdatedAt}>{timestamp(summary.overseasUpdatedAt)}</time>.</p>}
        {summary.tables.map((table) => <ReportTable key={table.title} table={table} rowHref={reportDayHref} />)}
        {summary.checkedAt && <p className="booking-note">Last successful collection source check <time dateTime={summary.checkedAt}>{timestamp(summary.checkedAt)}</time>.</p>}
      </div>}
      {daily && <DailyDetails report={daily} />}
      <div className="booking-source-note collection-source-note">
        <p>Box office data and occupancy estimates credited to Sacnilk. India net excludes tax. Gross includes tax. Overseas figures can be published later and all estimates may be revised. Advance bookings are listed in the separate Advance Booking section.</p>
        <p><a href={boxOfficeUrl} target="_blank" rel="noopener noreferrer">Sacnilk live hub <ExternalLink size={12} aria-hidden /></a> · <a href={worldwideUrl} target="_blank" rel="noopener noreferrer">Worldwide day-wise report <ExternalLink size={12} aria-hidden /></a></p>
      </div>
    </div>
  </section>
}
