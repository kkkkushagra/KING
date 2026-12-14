import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { ImageResponse } from 'next/og'
import { filmDate, movie } from '@/lib/movie'

export const alt = 'KING — ' + filmDate(movie.release, { day: 'numeric', month: 'long', year: 'numeric' })
export const size = { width: 1200, height: 630 }
export const contentType = 'image/png'

export default async function OpenGraphImage() {
  const anton = await readFile(path.join(process.cwd(), 'node_modules/@fontsource/anton/files/anton-latin-400-normal.woff'))
  return new ImageResponse(
    <div style={{ width: '100%', height: '100%', display: 'flex', position: 'relative', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', backgroundColor: '#100405', color: '#fff1d8' }}>
      <div style={{ position: 'absolute', top: 45, left: 410, width: 380, height: 540, display: 'flex', background: 'linear-gradient(90deg, #980707, #ed1a0e, #980707)', boxShadow: '0 0 110px #a30a04', border: '2px solid #ff5733' }} />
      <div style={{ display: 'flex', fontSize: 24, letterSpacing: 9, textTransform: 'uppercase' }}>{movie.star}</div>
      <div style={{ display: 'flex', fontSize: 310, fontFamily: 'Anton', letterSpacing: -10, lineHeight: 1.1 }}>{movie.title}</div>
      <div style={{ display: 'flex', fontSize: 23, letterSpacing: 6, textTransform: 'uppercase' }}>{filmDate(movie.release, { day: 'numeric', month: 'long', year: 'numeric' })} · In cinemas</div>
    </div>,
    { ...size, fonts: [{ name: 'Anton', data: anton, weight: 400 }] },
  )
}
