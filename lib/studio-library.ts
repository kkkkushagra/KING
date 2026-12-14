import { createHash } from 'node:crypto'
import { unstable_cache } from 'next/cache'
import { parse } from 'node-html-parser'
import { feedTag } from '@/lib/feeds'
import type { Artwork } from '@/lib/library'
import { movie } from '@/lib/movie'

function studioImageUrl(value: string | undefined) {
  if (!value) return
  try {
    const url = new URL(value, movie.officialUrl)
    if (url.origin !== 'https://staticassets.redchillies.com' || url.username || url.password
      || !/^\/wp-content\/uploads\/\d{4}\/(?:0[1-9]|1[0-2])\/[^/]+\.(?:jpe?g|png|webp|avif)$/i.test(url.pathname)) return
    url.search = ''
    url.hash = ''
    return url
  } catch {
    return
  }
}

export function readStudioGallery(html: string): Artwork[] {
  const page = parse(html)
  const movieSection = page.querySelector('.movies-inner')
  if (movieSection?.querySelector('h1')?.text.trim().toUpperCase() !== movie.title) {
    throw new Error('Could not find the KING movie section on the studio site')
  }
  const gallery = movieSection.querySelector('#gallery')
  const links = gallery?.querySelectorAll('figure a[href]') ?? []
  const slides = movieSection.querySelectorAll('#myCarousel .carousel-inner img[src]')
  if (!gallery && !slides.length) throw new Error('Could not find the studio gallery or banner')

  const candidates = [
    ...links.map((link) => ({
      url: link.getAttribute('href'),
      width: Number(link.getAttribute('data-width')),
      height: Number(link.getAttribute('data-height')),
      caption: link.parentNode?.querySelector('figcaption')?.text.trim(),
      kind: 'artwork',
    })),
    ...slides.map((slide) => ({
      url: slide.getAttribute('src'),
      width: Number(slide.getAttribute('width')),
      height: Number(slide.getAttribute('height')),
      caption: undefined,
      kind: 'banner',
    })),
  ]
  const images = new Map<string, { date: string; artwork: Artwork }>()
  for (const candidate of candidates) {
    const url = studioImageUrl(candidate.url)
    if (!url || images.has(url.href)) continue
    const dimensions = url.pathname.match(/(\d{3,5})[\s_-]*[x×][\s_-]*(\d{3,5})/i)
    const width = Number(dimensions?.[1]) || candidate.width || 1600
    const height = Number(dimensions?.[2]) || candidate.height || 900
    const id = 'studio-' + createHash('sha256').update(url.href).digest('hex').slice(0, 16)
    const date = url.pathname.slice('/wp-content/uploads/'.length, '/wp-content/uploads/'.length + 7)
    const month = new Intl.DateTimeFormat('en-IN', { month: 'short', year: 'numeric', timeZone: 'UTC' })
      .format(new Date(date.replace('/', '-') + '-01T00:00:00Z'))
    const number = images.size + 1
    images.set(url.href, {
      date,
      artwork: {
        id, width, height,
        caption: candidate.caption?.slice(0, 120) || ('KING studio ' + candidate.kind + ' · ' + month),
        category: 'Studio',
        credit: 'Red Chillies Entertainment',
        src: url.href,
        full: url.href,
        original: '/api/library/download/' + id,
        downloadName: 'king-studio-' + candidate.kind + '-' + date.replace('/', '-') + '-' + number + url.pathname.slice(url.pathname.lastIndexOf('.')).toLowerCase(),
      },
    })
  }
  if (candidates.length && !images.size) throw new Error('Studio assets did not match the expected image URLs')
  return [...images.values()].reverse().sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 40).map(({ artwork }) => artwork)
}

const readCachedGallery = unstable_cache(async () => {
  const result = await fetch(movie.officialUrl, { cache: 'no-store', signal: AbortSignal.timeout(4500) })
  if (!result.ok) throw new Error('Studio gallery returned HTTP ' + result.status)
  return readStudioGallery(await result.text())
}, ['king-studio-gallery'], { revalidate: 720, tags: [feedTag] })

let lastGallery: Artwork[] = []

export async function getStudioGallery() {
  try {
    lastGallery = await readCachedGallery()
  } catch (error) {
    console.warn('KING studio gallery unavailable:', error instanceof Error ? error.message : error)
  }
  return lastGallery
}
