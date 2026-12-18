'use client'

import { CalendarDays, Play, Ticket } from 'lucide-react'
import { useEffect, useState } from 'react'
import portrait from '@/generated/hero.json'
import {
  day, filmDate, hour, movie, releaseAt, releaseProgress, releaseState, trailerAt, youtubeSearch,
} from '@/lib/movie'

const releaseLabel = filmDate(movie.release, { day: 'numeric', month: 'long', year: 'numeric' })
const trailerLabel = filmDate(movie.trailerDate, { day: 'numeric', month: 'short' })
const trailerTime = filmDate(movie.trailerDate, { hour: 'numeric', minute: '2-digit', hour12: true })
const compact = new Intl.NumberFormat('en-IN', { minimumIntegerDigits: 2 })
const roadmapDateFormat = { day: 'numeric', month: 'short', year: '2-digit' } as const
const roadmapStart = filmDate(movie.announcement, roadmapDateFormat)
const roadmapEnd = filmDate(movie.release, roadmapDateFormat)
const milestones = movie.milestones.map(({ label, date }) => ({
  label,
  date: filmDate(date),
  progress: releaseProgress(Date.parse(date)),
}))

function trailerStatus(now: number) {
  const remaining = trailerAt - now
  if (remaining <= 0) return { label: 'Find the trailer on YouTube', href: youtubeSearch(movie.searchQuery + ' official trailer') }
  if (remaining <= hour) return { label: 'Trailer lands in ' + Math.ceil(remaining / 60000) + ' min', href: '#watch' }
  if (remaining <= day) return { label: 'Trailer lands in ' + Math.ceil(remaining / hour) + ' hr', href: '#watch' }
  return { label: 'Trailer lands in ' + Math.ceil(remaining / day) + ' days', href: '#watch' }
}

function remainingTime(now: number) {
  const seconds = Math.max(0, Math.ceil((releaseAt - now) / 1000))
  return {
    days: Math.floor(seconds / (day / 1000)),
    hours: Math.floor(seconds / (hour / 1000)) % 24,
    minutes: Math.floor(seconds / 60) % 60,
    seconds: seconds % 60,
  }
}

export function Hero({ trailerUrl }: { trailerUrl?: string }) {
  const [now, setNow] = useState<number | null>(null)
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>
    function tick() {
      const time = Date.now()
      setNow(time)
      const interval = time < releaseAt ? 1000 : 15000
      timer = setTimeout(tick, interval - (time % interval))
    }
    tick()
    return () => clearTimeout(timer)
  }, [])

  const state = now === null ? 'countdown' : releaseState(now)
  const remaining = now === null ? null : remainingTime(now)
  const days = remaining?.days ?? null
  const headline = state === 'showing' ? 'Now showing' : state === 'today' ? 'Today.' : null
  const units = [
    { label: 'Hours', value: remaining?.hours },
    { label: 'Minutes', value: remaining?.minutes },
    { label: 'Seconds', value: remaining?.seconds },
  ]
  const trailer = trailerUrl
    ? { label: 'Watch the trailer', href: trailerUrl }
    : now === null ? { label: 'Trailer · ' + trailerLabel, href: '#watch' } : trailerStatus(now)
  const external = trailer.href.startsWith('https://')
  const progress = now === null ? 0 : releaseProgress(now)

  return (
    <section className="hero" aria-labelledby="hero-title">
      <div className="hero-grid frame">
        <div className="hero-scene">
          <div className="scene-atmosphere" aria-hidden>
            <div className="hero-portrait">
              <picture>
                <img
                  src={portrait.src}
                  srcSet={portrait.srcSet}
                  sizes="(max-width: 680px) 95vw, (max-width: 900px) 50vw, (max-width: 1500px) 57vw, 860px"
                  alt=""
                  fetchPriority="high"
                />
              </picture>
            </div>
          </div>
          <div className="hero-billing micro">
            <span>{movie.star}</span>
            <span>A film by {movie.director}</span>
          </div>
          <div className="wordmark-wrap">
            <h1 id="hero-title" className="sr-only">{movie.title}</h1>
            <svg viewBox="0 0 840 400" className="wordmark-art" aria-hidden="true" focusable="false">
              <defs>
                <linearGradient id="king-ink" x2="0%" y2="100%">
                  <stop stopColor="#fff1dc" />
                  <stop offset="1" stopColor="#d6ad95" />
                </linearGradient>
                <filter id="king-print" x="-4%" y="-5%" width="108%" height="110%" colorInterpolationFilters="sRGB">
                  <feTurbulence type="fractalNoise" baseFrequency=".67" numOctaves="3" seed="19" result="noise" />
                  <feColorMatrix in="noise" type="matrix" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 8 -4.65" />
                  <feComposite in="SourceGraphic" operator="out" />
                </filter>
              </defs>
              <text className="wordmark-type wordmark-reflect" x="420" y="320" textAnchor="middle" textLength="790" lengthAdjust="spacingAndGlyphs" transform="translate(0 513) scale(1 -.56)">
                {movie.title}
              </text>
              <text className="wordmark-type" x="420" y="320" textAnchor="middle" textLength="790" lengthAdjust="spacingAndGlyphs" fill="url(#king-ink)" filter="url(#king-print)">
                {movie.title}
              </text>
            </svg>
          </div>
          <div className="scene-caption micro">
            <span>{movie.language} <i /> {movie.genre}</span>
            <a className="creator-watermark" href={movie.creator.url} target="_blank" rel="noopener noreferrer"
              aria-label={movie.creator.handle + ' on Instagram'}>{movie.creator.handle}</a>
          </div>
        </div>
        <div className="hero-countdown">
          <div className="countdown-date micro"><span className="date-dot" /><span>{releaseLabel}</span><span className="date-divider">/</span><span>In cinemas</span></div>
          <div className="countdown-group">
            <div className="sr-only" aria-live="polite">
              {state === 'today' ? 'Today. In cinemas.' : state === 'showing' ? 'Now showing.' : ''}
            </div>
            {headline ? (
              <div className="countdown-display" aria-hidden="true">
                <div className="countdown-headline">{headline}</div>
                {state === 'today' && <div className="countdown-caption">In cinemas.</div>}
              </div>
            ) : (
              <div role="timer" aria-label="Time until the King arrives">
                <div className="countdown-display">
                  <div className="countdown-number"><span key={days ?? 'waiting'} className={days === null ? '' : 'rolling'}>{days === null ? '—' : compact.format(days)}</span></div>
                  <div className="countdown-caption">
                    {state === 'week' ? <>Days left<span className="countdown-week">This week.</span></> : 'Days until the King arrives'}
                  </div>
                </div>
                <div className="countdown-units">
                  {units.map(({ label, value }) => (
                    <div className="countdown-unit" key={label}>
                      <span className="countdown-unit-value">{value === undefined ? '—' : compact.format(value)}</span>
                      <span className="micro">{label}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
            {state !== 'showing' && (
              <div className="roadmap">
                <div className="roadmap-track" aria-hidden="true">
                  <div className="roadmap-fill" style={{ width: progress + '%' }} />
                  {milestones.map((milestone) => (
                    <span key={milestone.label} className="roadmap-tick" style={{ left: milestone.progress + '%' }} />
                  ))}
                  <span className="roadmap-marker" style={{ left: progress + '%' }} />
                </div>
                <div className="roadmap-labels micro"><span>{roadmapStart}</span><span>{roadmapEnd}</span></div>
                <ul className="roadmap-milestones micro" aria-label="Release milestones">
                  {milestones.map(({ label, date }) => <li key={label} title={date}><span aria-hidden />{label}</li>)}
                </ul>
              </div>
            )}
          </div>
          <div className="hero-actions">
            {movie.ticketUrl ? (
              <a className="button button-primary" href={movie.ticketUrl} target="_blank" rel="noopener noreferrer" data-magnetic><Ticket size={17} aria-hidden /> Book tickets on BookMyShow</a>
            ) : state === 'showing' && (
              <>
                <button className="button button-outline ticket-status" type="button" disabled aria-describedby="ticket-status"><Ticket size={17} aria-hidden /> Book tickets</button>
                <div className="hero-trailer-time" id="ticket-status">Ticket link pending</div>
              </>
            )}
            {state !== 'showing' && (
              <a className={'button ' + (movie.ticketUrl ? 'button-outline' : 'button-primary')} href={trailer.href} target={external ? '_blank' : undefined} rel={external ? 'noopener noreferrer' : undefined} data-magnetic>
                <Play size={15} fill="currentColor" aria-hidden /> {trailer.label}
              </a>
            )}
            <div className="hero-secondaries">
              <a href="#watch">Watch videos</a>
              <a href="/release.ics" download="king-release.ics"><CalendarDays size={15} aria-hidden /> Add to calendar</a>
            </div>
            {state !== 'showing' && !trailerUrl && <div className="hero-trailer-time">Trailer · {trailerLabel} · {trailerTime} IST</div>}
          </div>
        </div>
      </div>
    </section>
  )
}
