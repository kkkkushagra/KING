import { buildLiveContent, liveSources, refreshSource, type FeedRecord } from '@/lib/live-content'

type LocalCache = { records: Map<string, FeedRecord>; pending?: Promise<boolean>; nextRefresh: number }
const state = globalThis as typeof globalThis & { kingLocalFeeds?: LocalCache }
const local: LocalCache = state.kingLocalFeeds ??= { records: new Map(), nextRefresh: 0 }

export async function refreshLocalContent() {
  local.pending ??= Promise.all(liveSources(process.env.YOUTUBE_API_KEY).map((source) =>
    refreshSource(source, async (key, record) => {
      const previous = local.records.get(key)?.booking
      if (previous && record.booking && Date.parse(previous.updatedAt) > Date.parse(record.booking.updatedAt)) return
      local.records.set(key, record)
    })
  )).then((results) => results.some(Boolean)).finally(() => {
    local.pending = undefined
    local.nextRefresh = Date.now() + 15 * 60 * 1000
  })
  return local.pending
}

export async function getLocalContent() {
  if (Date.now() >= local.nextRefresh) await refreshLocalContent()
  return buildLiveContent([...local.records.values()])
}
