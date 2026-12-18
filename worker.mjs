import next from './.open-next/worker.js'
import { canRefresh, downloadStudioArtwork, uncached } from './lib/content-responses.ts'
import { buildLiveContent, isOlderReport, isSourceActive, liveSources, refreshSource, scheduledSource, storedStudio } from './lib/live-content.ts'

// Preserve the legacy v1 class exports for any older deployed version.
export { DOQueueHandler, DOShardedTagCache } from './.open-next/worker.js'

const cacheKey = (request) => new Request(new URL('/api/content', request.url))

const saveIn = (env) => async (key, record) => {
  if (record.booking || record.collection) {
    const previous = await env.KING_CONTENT.get(key, 'json')
    if (isOlderReport(previous, record)) return
  }
  await env.KING_CONTENT.put(key, JSON.stringify(record))
}

async function serveContent(request, env, context) {
  const key = cacheKey(request)
  const cached = await caches.default.match(key).catch(() => undefined)
  if (cached) return cached

  try {
    const sources = liveSources(env.YOUTUBE_API_KEY)
    const records = await env.KING_CONTENT.get(sources.map(({ key }) => key), { type: 'json', cacheTtl: 30 })
    const response = Response.json(buildLiveContent([...records.values()].filter(Boolean)), {
      headers: { 'Cache-Control': 'public, max-age=60' },
    })
    context.waitUntil(caches.default.put(key, response.clone()).catch(() => {}))
    return response
  } catch (error) {
    console.warn('KING KV feed read failed:', error)
    return Response.json({ error: 'Live content temporarily unavailable' }, { status: 503, headers: uncached })
  }
}

async function serveDownload(id, env) {
  try {
    return downloadStudioArtwork(storedStudio(await env.KING_CONTENT.get('studio', 'json')), id)
  } catch (error) {
    console.warn('KING KV studio read failed:', error)
    return downloadStudioArtwork(storedStudio(), id)
  }
}

async function manualRefresh(request, env, url) {
  if (!canRefresh(request, env.REFRESH_SECRET)) {
    return Response.json({ error: 'Unauthorized' }, { status: 401, headers: uncached })
  }
  const sources = liveSources(env.YOUTUBE_API_KEY).filter((source) => isSourceActive(source))
  const name = url.searchParams.get('source')
  if (name !== null) {
    const source = sources.find(({ key }) => key === name)
    if (!source) return Response.json({ error: 'Unknown source' }, { status: 404, headers: uncached })
    const revalidated = await refreshSource(source, saveIn(env))
    return Response.json({ revalidated }, { status: revalidated ? 200 : 502, headers: uncached })
  }

  const results = await Promise.allSettled(sources.map(async ({ key }) => {
    const sourceUrl = new URL('/api/refresh', url)
    sourceUrl.searchParams.set('source', key)
    const response = await env.WORKER_SELF_REFERENCE.fetch(sourceUrl.href, {
      method: 'POST',
      headers: { Authorization: request.headers.get('authorization') },
    })
    await response.body?.cancel()
    return response.ok
  }))
  const revalidated = results.some((result) => result.status === 'fulfilled' && result.value)
  if (revalidated) await caches.default.delete(cacheKey(request)).catch(() => false)
  return Response.json({ revalidated }, { status: revalidated ? 200 : 502, headers: uncached })
}

const worker = {
  fetch(request, env, context) {
    const url = new URL(request.url)
    if (request.method === 'GET' && url.pathname === '/api/content') return serveContent(request, env, context)
    if (request.method === 'POST' && url.pathname === '/api/refresh') return manualRefresh(request, env, url)
    if (request.method === 'GET' && url.pathname.startsWith('/api/library/download/')) {
      const id = url.pathname.split('/').at(-1)
      return /^studio-[a-f0-9]{16}$/.test(id) ? serveDownload(id, env) : new Response('Artwork not found', { status: 404 })
    }
    return next.fetch(request, env, context)
  },
  async scheduled(event, env) {
    const source = scheduledSource(event.scheduledTime, env.YOUTUBE_API_KEY)
    if (source && !await refreshSource(source, saveIn(env))) {
      throw new Error('Scheduled KING refresh failed for ' + source.key)
    }
  },
}

export default worker
