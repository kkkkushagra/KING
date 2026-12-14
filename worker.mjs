import next from './.open-next/worker.js'

export { DOQueueHandler, DOShardedTagCache } from './.open-next/worker.js'

const worker = {
  fetch: next.fetch,
  async scheduled(_event, env) {
    // Visiting a stale page lets the regular ISR queue refresh its feeds.
    const url = new URL('/', env.SITE_URL || 'https://king.internal')
    const response = await env.WORKER_SELF_REFERENCE.fetch(url.href)
    await response.body?.cancel()
    if (!response.ok) throw new Error('Scheduled KING refresh returned HTTP ' + response.status)
  },
}

export default worker
