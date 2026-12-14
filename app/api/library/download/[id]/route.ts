import { downloadStudioArtwork } from '@/lib/content-responses'
import { getLocalContent } from '@/lib/local-content'

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  if (!/^studio-[a-f0-9]{16}$/.test(id)) return new Response('Artwork not found', { status: 404 })
  return downloadStudioArtwork((await getLocalContent()).studio, id)
}
