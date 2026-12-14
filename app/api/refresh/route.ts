import { canRefresh, uncached } from '@/lib/content-responses'
import { refreshLocalContent } from '@/lib/local-content'

export async function POST(request: Request) {
  if (!canRefresh(request, process.env.REFRESH_SECRET)) {
    return Response.json({ error: 'Unauthorized' }, { status: 401, headers: uncached })
  }
  const revalidated = await refreshLocalContent()
  return Response.json({ revalidated }, { status: revalidated ? 200 : 502, headers: uncached })
}
