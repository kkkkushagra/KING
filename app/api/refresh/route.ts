import { timingSafeEqual } from 'node:crypto'
import { revalidatePath, revalidateTag } from 'next/cache'
import { feedTag } from '@/lib/feeds'

export function POST(request: Request) {
  const secret = process.env.REFRESH_SECRET
  const authorization = request.headers.get('authorization')
  const headers = { 'Cache-Control': 'no-store' }
  if (!secret || !authorization) return Response.json({ error: 'Unauthorized' }, { status: 401, headers })
  const expected = Buffer.from('Bearer ' + secret)
  const received = Buffer.from(authorization)
  if (expected.length !== received.length || !timingSafeEqual(expected, received)) {
    return Response.json({ error: 'Unauthorized' }, { status: 401, headers })
  }
  revalidateTag(feedTag, { expire: 0 })
  revalidatePath('/')
  return Response.json({ revalidated: true }, { headers })
}
