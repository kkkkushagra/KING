import studioSeed from '@/content/studio.json'
import { getContent, readNews, readYouTube, readYouTubeSearch } from '@/lib/feeds'
import type { Artwork } from '@/lib/library'
import { movie, type Update, type Video } from '@/lib/movie'
import { fetchStudioGallery } from '@/lib/studio-library'

type FeedItems = { videos?: Video[]; news?: Update[]; studio?: Artwork[] }
export type FeedRecord = FeedItems & { checkedAt: string }
export type FeedSource = { key: string; read: () => Promise<FeedItems> }

const regularSources: FeedSource[] = [
  { key: 'news', read: async () => ({ news: await readNews() }) },
  { key: 'studio', read: async () => ({ studio: await fetchStudioGallery() }) },
  ...movie.channels.map((channel) => ({
    key: 'youtube:' + channel.id,
    read: async () => ({ videos: await readYouTube(channel) }),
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
  }
}

export function storedStudio(record?: FeedRecord | null): Artwork[] {
  return record?.studio ?? studioSeed
}

export type LiveContent = ReturnType<typeof buildLiveContent>
