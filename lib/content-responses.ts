import { timingSafeEqual } from 'node:crypto'
import type { Artwork } from '@/lib/library'

export const uncached = { 'Cache-Control': 'no-store' }

export function canRefresh(request: Request, secret?: string) {
  const authorization = request.headers.get('authorization')
  if (!secret || !authorization) return false
  const expected = Buffer.from('Bearer ' + secret)
  const received = Buffer.from(authorization)
  return expected.length === received.length && timingSafeEqual(expected, received)
}

export async function downloadStudioArtwork(studio: Artwork[], id: string) {
  const item = studio.find((artwork) => artwork.id === id)
  if (!item?.full) return new Response('Artwork not found', { status: 404 })

  try {
    const source = await fetch(item.full, {
      cache: 'no-store', redirect: 'manual', signal: AbortSignal.timeout(8000),
      headers: { Accept: 'image/avif,image/webp,image/png,image/jpeg' },
    })
    const mime = source.headers.get('content-type')?.split(';')[0]?.toLowerCase()
    if (!source.ok || !source.body || !mime || !/^image\/(jpeg|png|webp|avif)$/.test(mime)) {
      await source.body?.cancel()
      console.warn('KING studio download returned an unexpected response:', source.status, mime)
      return new Response('Studio download unavailable', { status: 502 })
    }
    return new Response(source.body, {
      headers: {
        'Content-Type': mime,
        'Content-Disposition': 'attachment; filename="' + item.downloadName + '"',
        'Cache-Control': 'public, max-age=3600',
        'X-Content-Type-Options': 'nosniff',
      },
    })
  } catch (error) {
    console.warn('KING studio download failed:', error instanceof Error ? error.message : error)
    return new Response('Studio download unavailable', { status: 502 })
  }
}
