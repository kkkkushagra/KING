import { uncached } from '@/lib/content-responses'
import { getLocalContent } from '@/lib/local-content'

export const dynamic = 'force-dynamic'

export async function GET() {
  return Response.json(await getLocalContent(), { headers: uncached })
}
