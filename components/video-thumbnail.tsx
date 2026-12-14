'use client'

import Image from 'next/image'
import { useState } from 'react'

export function VideoThumbnail({ id, sizes }: { id: string; sizes: string }) {
  const [quality, setQuality] = useState<'maxresdefault' | 'hqdefault' | null>('maxresdefault')
  if (!quality) return null
  return (
    <Image
      src={'https://i.ytimg.com/vi/' + id + '/' + quality + '.jpg'}
      alt=""
      fill
      sizes={sizes}
      onError={() => setQuality(quality === 'maxresdefault' ? 'hqdefault' : null)}
    />
  )
}
