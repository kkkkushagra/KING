import studioSeed from '@/content/studio.json'
import bookingSeed from '@/content/advance-booking.json'
import { fetchBookingReport, type BookingReport, type BookingMarket } from '@/lib/advance-booking'
import { getContent, readNews, readYouTube, readYouTubeSearch } from '@/lib/feeds'
import type { Artwork } from '@/lib/library'
import { movie, type Update, type Video } from '@/lib/movie'
import { fetchStudioGallery } from '@/lib/studio-library'

type FeedItems = { videos?: Video[]; news?: Update[]; studio?: Artwork[]; booking?: BookingReport }
export type FeedRecord = FeedItems & { checkedAt: string }
export type FeedSource = { key: string; read: () => Promise<FeedItems> }

const regularSources: FeedSource[] = [
  { key: 'news', read: async () => ({ news: await readNews() }) },
  { key: 'studio', read: async () => ({ studio: await fetchStudioGallery() }) },
  ...movie.channels.map((channel) => ({
    key: 'youtube:' + channel.id,
    read: async () => ({ videos: await readYouTube(channel) }),
  })),
  ...(['india', 'overseas'] as const).map((market) => ({
    key: 'booking:' + market,
    read: async () => ({ booking: await fetchBookingReport(market) }),
  })),
]

function searchSources(apiKey?: string): FeedSource[] {
  if (!apiKey) return []
  return movie.channels.map(({ id }) => ({
    key: 'youtube-search:' + id,
    read: async () => ({ videos: await readYouTubeSearch(id, apiKey) }),
  }))
}

export function liveSources(apiKey?: string) {
  return [...regularSources, ...searchSources(apiKey)]
}

export function scheduledSource(scheduledTime: number, apiKey?: string) {
  const minute = new Date(scheduledTime).getUTCMinutes()
  return regularSources[minute % 15] ?? searchSources(apiKey)[minute - regularSources.length]
}

export async function refreshSource(source: FeedSource, save: (key: string, record: FeedRecord) => Promise<void>) {
  try {
    const items = await source.read()
    await save(source.key, { ...items, checkedAt: new Date().toISOString() })
    return true
  } catch (error) {
    console.warn('KING feed unavailable (' + source.key + '):', error instanceof Error ? error.message : error)
    return false
  }
}

export function buildLiveContent(records: FeedRecord[] = []) {
  const content = getContent(records.flatMap((record) => record.videos ?? []), records.flatMap((record) => record.news ?? []))
  const checkedAt = records.flatMap((record) => record.videos || record.news ? [record.checkedAt] : []).sort().at(-1)
  return {
    ...content,
    checkedAt,
    studio: storedStudio(records.find((record) => record.studio)),
    booking: {
      india: storedBooking('india', records),
      overseas: storedBooking('overseas', records),
    },
  }
}

function storedBooking(market: BookingMarket, records: FeedRecord[]): BookingReport {
  const seed: BookingReport = { ...bookingSeed[market], market }
  const record = records.find((entry) => entry.booking?.market === market)
  if (!record?.booking || Date.parse(record.booking.updatedAt) < Date.parse(seed.updatedAt)) return seed
  return { ...record.booking, checkedAt: record.checkedAt }
}

export function storedStudio(record?: FeedRecord | null): Artwork[] {
  return record?.studio ?? studioSeed
}

export type LiveContent = ReturnType<typeof buildLiveContent>
