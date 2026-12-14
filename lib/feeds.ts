import Parser from 'rss-parser'
import { unstable_cache } from 'next/cache'
import { day, movie, trailerAt, youtubeId, youtubeWatch, type Update, type Video, type VideoType } from '@/lib/movie'

export const feedTag = 'king-content'
const feedRevalidate = 720
const maxUpdates = 12
const parser = new Parser<Record<string, unknown>, { videoId?: string; source?: string | { _?: string } }>({
  customFields: { item: [['yt:videoId', 'videoId'], 'source'] },
})
type Snapshot<T> = { items: T[]; checkedAt: string }

function cachedFeed<T>(key: string, read: () => Promise<T[]>, revalidate = feedRevalidate) {
  let lastGood: Snapshot<T> | undefined
  const readCached = unstable_cache(async () => ({
    items: await read(), checkedAt: new Date().toISOString(),
  }), [feedTag, key], { revalidate, tags: [feedTag] })

  return async () => {
    try {
      lastGood = await readCached()
      return lastGood
    } catch (error) {
      console.warn('KING feed unavailable (' + key + '): ' + (error instanceof Error ? error.message : String(error)))
      return lastGood
    }
  }
}

async function response(url: string) {
  const result = await fetch(url, { cache: 'no-store', signal: AbortSignal.timeout(4500) })
  if (!result.ok) throw new Error('HTTP ' + result.status)
  return result
}

function normalize(title: string) {
  return title.normalize('NFKD').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()
}

function isExcludedVideo(title: string, id?: string) {
  return (id !== undefined && movie.excludedVideoIds.includes(id))
    || /\btoo cool to scroll (past|fast)\b/.test(normalize(title))
}

function category(title: string): VideoType | undefined {
  if (!/\bking\b/.test(title)) return
  if (/\b(shorts|song out now)\b/.test(title)) return
  if (/\b(making|behind the scenes|bts)\b/.test(title)) return 'Making'
  if (/\b(trailer|teaser) (reaction|review|breakdown|announcement|tomorrow|date|countdown|update|promo)\b|\b(reaction|glimpse of the trailer|countdown to the trailer|teaser of the trailer)\b/.test(title)) return
  if (/\btrailer\b/.test(title)) return 'Trailer'
  if (/\b(teaser|title reveal|date announcement)\b/.test(title)) return 'Teaser'
  if (/\b(song|lyrical|music video|theme)\b/.test(title)) return 'Song'
}

function classifyVideo(id: string | undefined, title: string | undefined, date: string | undefined, channel: string): Video | undefined {
  if (!id || !/^[\w-]{11}$/.test(id) || !title || !date || isExcludedVideo(title, id)) return
  const normalized = normalize(title)
  const type = category(normalized)
  const instant = Date.parse(date)
  if (!type || !Number.isFinite(instant) || instant < Date.parse(movie.announcement) - day) return
  if (type === 'Trailer' && !/\b(shah rukh khan|srk|siddharth anand|suhana khan)\b/.test(normalized) && !/^king (official )?trailer\b/.test(normalized)) return
  if (type === 'Song' && !/\b(shah rukh khan|srk|siddharth anand|suhana khan|king version|tu mil jaaye|they call him king)\b/.test(normalized)) return
  return { id, title, date, type, channel }
}

const youtubeFeeds = movie.channels.map(({ id, name }) => cachedFeed(id, async () => {
  const feed = await parser.parseString(await (await response('https://www.youtube.com/feeds/videos.xml?channel_id=' + id)).text())
  return feed.items.flatMap((item) => {
    const video = classifyVideo(item.videoId || youtubeId(item.link || ''), item.title, item.isoDate || item.pubDate, name)
    return video ? [video] : []
  })
}))

type SearchResult = {
  items?: {
    id?: { videoId?: string }
    snippet?: { title: string; publishedAt: string; channelTitle: string; liveBroadcastContent: string }
  }[]
}
const youtubeSearchFeeds = movie.channels.map(({ id }) => cachedFeed(id + '-search', async () => {
  const key = process.env.YOUTUBE_API_KEY
  if (!key) return []
  const url = new URL('https://www.googleapis.com/youtube/v3/search')
  for (const [name, value] of Object.entries({
    key, channelId: id, q: 'King', part: 'snippet', type: 'video', order: 'date', maxResults: '25',
    publishedAfter: new Date(movie.announcement).toISOString(),
  })) url.searchParams.set(name, value)
  const result = await (await response(url.href)).json() as SearchResult
  return (result.items ?? []).flatMap(({ id: entry, snippet }) => {
    if (!snippet || snippet.liveBroadcastContent === 'upcoming') return []
    const video = classifyVideo(entry?.videoId, snippet.title, snippet.publishedAt, snippet.channelTitle)
    return video ? [video] : []
  })
}, 3600))

const readNews = cachedFeed('news', async () => {
  const newsUrl = new URL('https://news.google.com/rss/search')
  for (const [key, value] of Object.entries({ q: movie.newsQuery, hl: 'en-IN', gl: 'IN', ceid: 'IN:en' })) {
    newsUrl.searchParams.set(key, value)
  }
  const feed = await parser.parseString(await (await response(newsUrl.href)).text())
  return feed.items.flatMap((item) => {
    const date = item.isoDate || item.pubDate
    const url = item.link
    const source = typeof item.source === 'string' ? item.source : item.source?._ || 'Google News'
    const suffix = ' - ' + source
    const title = item.title?.endsWith(suffix) ? item.title.slice(0, -suffix.length).trim() : item.title?.trim()
    const normalized = normalize(title || '')
    if (!title || !date || !url?.startsWith('https://') || /(?:\.\.\.|…)$/u.test(title)
      || /^(x|twitter|facebook|instagram|reddit|youtube)$/i.test(source) || !/\bking\b/.test(normalized)
      || !/\b(shah rukh khan|srk|siddharth anand|suhana khan)\b/.test(normalized)) return []
    return [{ date, title, source, url }]
  })
})

function timelineEvent(title: string) {
  const text = normalize(title)
  if (/\b(daddy cool|tu mil jaaye|title reveal|release date)\b/.test(text)) {
    return text.match(/\b(daddy cool|tu mil jaaye|title reveal|release date)\b/)?.[0]
  }
  if (/\b(date announcement)\b/.test(text)) return 'release date'
  if (/\badvance booking[s]?\b/.test(text)) return 'advance booking'
  if (/\btrailer\b/.test(text)) {
    if (/\b(scheduled|premiere|delay|delayed|time|tomorrow|launch|postponed|new date|release|readies|drops today)\b/.test(text)) return 'trailer schedule'
    if (/\b(5|five) things\b/.test(text)) return 'trailer preview'
  }
}

function mergeUpdates(news: Update[], videos: Video[], now: number) {
  const official = videos.flatMap((video): Update[] => {
    if (!video.id || !video.channel) return []
    return [{
      title: video.type === 'Trailer' ? 'The official KING trailer is out' : video.title,
      date: video.date, source: video.channel, url: youtubeWatch(video.id),
      event: video.type === 'Trailer' ? 'trailer release' : timelineEvent(video.title),
    }]
  })
  const latestFirst = (a: Update, b: Update) => Date.parse(b.date) - Date.parse(a.date)
  const cutoff = now - 60 * day
  const recent = [...official, ...news].filter(({ date }) => {
    const instant = Date.parse(date)
    return instant >= cutoff && instant <= now
  }).sort(latestFirst)
  const seen = new Set<string>()
  return [...movie.updates, ...recent].filter((item) => {
    if (isExcludedVideo(item.title, youtubeId(item.url))) return false
    const keys = [item.url, normalize(item.title), item.event || timelineEvent(item.title)].filter(Boolean) as string[]
    if (keys.some((key) => seen.has(key))) return false
    for (const key of keys) seen.add(key)
    return true
  }).slice(0, Math.max(maxUpdates, movie.updates.length)).sort(latestFirst)
}

export async function getContent(now = Date.now()) {
  const [news, ...official] = await Promise.all([
    readNews(),
    ...youtubeFeeds.map((read) => read()),
    ...(process.env.YOUTUBE_API_KEY ? youtubeSearchFeeds.map((read) => read()) : []),
  ])
  const trailerOverride = youtubeId(movie.trailerUrl)
  const pinned = movie.videos
    .map((video) => video.type === 'Trailer' && !video.id && trailerOverride
      ? { ...video, id: trailerOverride, channel: movie.channels[0]?.name }
      : video)
    .filter((video) => !isExcludedVideo(video.title, video.id))
  const discovered = official.flatMap((snapshot) => snapshot?.items ?? []).filter((video) =>
    !isExcludedVideo(video.title, video.id) && Date.parse(video.date) <= now
      && (video.type !== 'Trailer' || now >= trailerAt))
  const byId = new Map<string, Video>()
  for (const video of [...discovered, ...pinned]) {
    if (video.id) byId.set(video.id, { ...byId.get(video.id), ...video })
  }
  const published = [...byId.values()].filter((video) => Date.parse(video.date) <= now)
  const trailer = published.filter(({ type }) => type === 'Trailer')
    .sort((a, b) => Date.parse(b.date) - Date.parse(a.date))[0]
  const latest = published.sort((a, b) => Date.parse(b.date) - Date.parse(a.date))
  const teaser = latest.find((video) => video.type === 'Teaser')
  const upcoming = pinned.filter((video) => !video.id || Date.parse(video.date) > now)
    .map((video) => ({ ...video, id: undefined }))
  const featured = trailer ?? upcoming.find((video) => video.type === 'Trailer')
  const videos = [featured, teaser, ...latest, ...upcoming]
    .filter((video): video is Video => !!video)
    .filter((video, index, all) => all.findIndex((other) => video.id ? other.id === video.id : other.title === video.title) === index)
    .filter((video) => !trailer || video.type !== 'Trailer' || !!video.id)
  const checkedAt = [news, ...official].flatMap((result) => result ? [result.checkedAt] : []).sort().at(-1)

  return {
    videos,
    updates: mergeUpdates(news?.items ?? [], published, now),
    trailerUrl: trailer?.id ? youtubeWatch(trailer.id) : undefined,
    checkedAt,
  }
}
