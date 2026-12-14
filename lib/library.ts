import data from '@/generated/library.json'

export type Artwork = {
  id: string
  caption: string
  category: string
  width: number
  height: number
  downloadName: string
  credit: string
  src: string
  original: string
  blur?: string
  full?: string
}

export const artwork: Artwork[] = data
