import config from '@/content/movie.json'

export type VideoType = 'Teaser' | 'Trailer' | 'Song' | 'Making'
export type Video = {
  type: VideoType
  title: string
  date: string
  id?: string
  credits?: string
  channel?: string
}
export type Update = {
  date: string
  title: string
  source: string
  url: string
  summary?: string
  event?: string
}
type Fact = { label: string; value: string; reported?: boolean; source?: string }
type Cast = { name: string; role?: string; reported?: boolean }
type Movie = {
  title: string
  creator: { handle: string; url: string }
  release: string
  announcement: string
  trailerDate: string
  timezone: string
  tagline: string
  star: string
  director: string
  genre: string
  language: string
  synopsis: { text: string; reported: boolean; source: string }
  ticketUrl: string
  trailerUrl: string
  excludedVideoIds: string[]
  officialUrl: string
  searchQuery: string
  newsQuery: string
  channels: { name: string; id: string; url: string }[]
  milestones: { label: string; date: string }[]
  marquee: string[]
  facts: Fact[]
  cast: Cast[]
  castSources: { label: string; url: string }[]
  credits: { label: string; url: string }[]
  videos: Video[]
  updates: Update[]
}

export const movie = config as Movie
export const boxOfficeUrl = 'https://www.sacnilk.com/big-release/King_2026'
export const worldwideUrl = 'https://www.sacnilk.com/news/King_2026_Box_Office_Collection_Day_Wise_Worldwide'
export const collectionDayUrl = (day: number) => 'https://www.sacnilk.com/quicknews/King_2026_Box_Office_Collection_Day_' + day
export const youtubeWatch = (id: string) => `https://www.youtube.com/watch?v=${id}`
export const youtubeSearch = (query: string) =>
  `https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`

export function youtubeId(url: string) {
  try {
    const { hostname, pathname, searchParams } = new URL(url)
    const hosts = ['youtube.com', 'www.youtube.com', 'm.youtube.com']
    const id = hostname === 'youtu.be'
      ? pathname.split('/')[1]
      : hosts.includes(hostname)
        ? searchParams.get('v') || pathname.match(/^\/(?:live|shorts|embed)\/([^/]+)/)?.[1]
        : null
    return id && /^[\w-]{11}$/.test(id) ? id : undefined
  } catch {
    return undefined
  }
}

export function filmDate(value: string | number, options: Intl.DateTimeFormatOptions = {
  day: 'numeric', month: 'short', year: 'numeric',
}) {
  return new Intl.DateTimeFormat('en-IN', { ...options, timeZone: movie.timezone })
    .format(new Date(value))
}

export const hour = 60 * 60 * 1000
export const day = 24 * hour
export const releaseAt = Date.parse(movie.release)
export const announcementAt = Date.parse(movie.announcement)
export const trailerAt = Date.parse(movie.trailerDate)
const releaseDayFormat = new Intl.DateTimeFormat('en-IN', {
  day: 'numeric', month: 'numeric', year: 'numeric', timeZone: movie.timezone,
})
const releaseDay = releaseDayFormat.format(releaseAt)

export function releaseState(now: number) {
  const remaining = releaseAt - now
  if (releaseDayFormat.format(now) === releaseDay) return 'today'
  if (remaining <= 0) return 'showing'
  if (remaining <= 7 * day) return 'week'
  return 'countdown'
}

export function releaseProgress(instant: number) {
  return Math.min(100, Math.max(0, (instant - announcementAt) / (releaseAt - announcementAt) * 100))
}
