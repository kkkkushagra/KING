import { LastUpdated, LiveContentProvider, LiveHero, LiveSections } from '@/components/live-content'
import { Film } from '@/components/film-sections'
import { Motion } from '@/components/motion'
import { ShareButton } from '@/components/share'
import { artwork } from '@/lib/library'
import { buildLiveContent } from '@/lib/live-content'
import { movie } from '@/lib/movie'
import { siteUrl } from '@/lib/site'

export default function Home() {
  const schema = {
    '@context': 'https://schema.org',
    '@type': 'Movie',
    name: movie.title,
    url: new URL('/', siteUrl).href,
    datePublished: movie.release.slice(0, 10),
    inLanguage: 'hi',
    genre: ['Action', 'Thriller'],
    director: { '@type': 'Person', name: movie.director },
    actor: movie.cast.filter(({ reported }) => !reported).map(({ name }) => ({ '@type': 'Person', name })),
    sameAs: movie.officialUrl,
    image: new URL('/opengraph-image', siteUrl).href,
  }
  return (
    <LiveContentProvider initial={buildLiveContent()}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, '\\u003c') }} />
      <a href="#main" className="skip-link">Skip to content</a>
      <header className="site-header" id="top">
        <div className="frame nav-layout">
          <a className="brand" href="#top" aria-label={movie.title + ' home'}>{movie.title}<i /></a>
          <nav aria-label="Main navigation">
            <a href="#watch">Watch</a><a href="#booking">Advance Booking</a><a href="#box-office">Box Office</a><a href="#film">The Film</a><a href="#library">Library</a><a href="#updates">Updates</a>
          </nav>
          <ShareButton />
        </div>
      </header>
      <main id="main">
        <LiveHero />
        <div className="marquee" aria-hidden="true">
          {[0, 1].map((group) => <div className="marquee-segment" key={group}>{[...movie.marquee, ...movie.marquee].map((line, index) => <span key={index}>{line}<i /></span>)}</div>)}
        </div>
        <LiveSections artwork={artwork}><Film /></LiveSections>
      </main>
      <footer className="site-footer">
        <div className="frame">
          <div className="footer-meta">
            <div className="footer-note">
              <p>Fan-made site. Not affiliated with the film’s makers or studios. Images belong to their respective owners; fan edits are credited where marked.</p>
              <ul aria-label="Credits">
                <li><a href={movie.creator.url} target="_blank" rel="noopener noreferrer">{movie.creator.handle} · Site creator</a></li>
                {movie.credits.map(({ label, url }) => <li key={url}><a href={url} target="_blank" rel="noopener noreferrer">{label}</a></li>)}
              </ul>
            </div>
            <ShareButton label="Share site" />
          </div>
          <div className="footer-wordmark" aria-hidden="true">{movie.title}</div>
          <div className="footer-bottom micro">
            <LastUpdated />
            <a href="#top">Back to top</a>
          </div>
        </div>
      </footer>
      <Motion />
    </LiveContentProvider>
  )
}
