import type { Metadata, Viewport } from 'next'
import localFont from 'next/font/local'
import { filmDate, movie } from '@/lib/movie'
import { siteUrl } from '@/lib/site'
import 'lenis/dist/lenis.css'
import './globals.css'

const anton = localFont({
  src: '../node_modules/@fontsource/anton/files/anton-latin-400-normal.woff2',
  variable: '--font-anton',
  display: 'swap',
})
const archivo = localFont({
  src: '../node_modules/@fontsource-variable/archivo/files/archivo-latin-wght-normal.woff2',
  variable: '--font-archivo',
  weight: '100 900',
  display: 'swap',
})

const release = filmDate(movie.release, { day: 'numeric', month: 'long', year: 'numeric' })
const title = movie.title + ' | ' + release + ' | Unofficial Fan Site'
const description = 'Count down to ' + movie.title + ', ' + movie.director + '’s ' + movie.language +
  ' action thriller starring ' + movie.star + '. Watch official videos, explore the image library and follow the latest updates.'

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title, description,
  alternates: { canonical: '/' },
  openGraph: { title, description, url: '/', type: 'website', siteName: movie.title, locale: 'en_IN' },
  twitter: { card: 'summary_large_image', title, description, images: ['/opengraph-image'] },
}

export const viewport: Viewport = { themeColor: '#0d0203' }

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en-IN" className={anton.variable + ' ' + archivo.variable}>
      <body>{children}</body>
    </html>
  )
}
