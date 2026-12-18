'use client'

import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { Updates, Watch } from '@/components/film-sections'
import { Gallery } from '@/components/gallery'
import { Hero } from '@/components/hero'
import { AdvanceBooking } from '@/components/advance-booking'
import type { Artwork } from '@/lib/library'
import type { LiveContent } from '@/lib/live-content'
import { filmDate, movie } from '@/lib/movie'

const ContentContext = createContext<LiveContent | null>(null)

export function LiveContentProvider({ initial, children }: { initial: LiveContent; children: ReactNode }) {
  const [content, setContent] = useState(initial)

  useEffect(() => {
    const controller = new AbortController()
    let lastRequest = 0

    async function update() {
      if (document.hidden || Date.now() - lastRequest < 60000) return
      lastRequest = Date.now()
      try {
        const response = await fetch('/api/content', { signal: controller.signal })
        if (response.ok) {
          const next = await response.json() as LiveContent
          setContent((previous) => ({
            ...next,
            booking: {
              india: next.booking?.india && Date.parse(next.booking.india.updatedAt) >= Date.parse(previous.booking.india.updatedAt) ? next.booking.india : previous.booking.india,
              overseas: next.booking?.overseas && Date.parse(next.booking.overseas.updatedAt) >= Date.parse(previous.booking.overseas.updatedAt) ? next.booking.overseas : previous.booking.overseas,
            },
          }))
        }
      } catch {
        // Keep the last content on screen during a network failure.
      }
    }

    void update()
    const interval = setInterval(update, 2 * 60 * 1000)
    document.addEventListener('visibilitychange', update)
    return () => {
      controller.abort()
      clearInterval(interval)
      document.removeEventListener('visibilitychange', update)
    }
  }, [])

  return <ContentContext.Provider value={content}>{children}</ContentContext.Provider>
}

function useContent() {
  const content = useContext(ContentContext)
  if (!content) throw new Error('Missing live content provider')
  return content
}

export function LiveHero() {
  return <Hero trailerUrl={useContent().trailerUrl} />
}

export function LiveSections({ artwork, children }: { artwork: Artwork[]; children: ReactNode }) {
  const { videos, updates, studio, booking } = useContent()
  return (
    <>
      <Watch videos={videos} />
      <AdvanceBooking booking={booking} />
      {children}
      <Gallery images={[...artwork, ...studio]} />
      <Updates updates={updates} />
    </>
  )
}

export function LastUpdated() {
  const { checkedAt, updates } = useContent()
  const latest = checkedAt || updates[0]?.date || movie.announcement
  return <span>Last updated <time dateTime={latest}>{checkedAt
    ? filmDate(latest, { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' }) + ' IST'
    : filmDate(latest)}</time></span>
}
