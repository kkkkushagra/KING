import { ExternalLink, Play } from 'lucide-react'
import { filmDate, movie, youtubeSearch, youtubeWatch } from '@/lib/movie'
import type { Update, Video } from '@/lib/movie'
import { VideoThumbnail } from '@/components/video-thumbnail'

export function Watch({ videos }: { videos: Video[] }) {
  return (
    <section className="watch section" id="watch" aria-labelledby="watch-title">
      <div className="frame">
        <div className="section-header">
          <h2 id="watch-title" data-reveal>Watch<span>.</span></h2>
          <a className="text-link" href={youtubeSearch(movie.searchQuery)} target="_blank" rel="noopener noreferrer">
            Search on YouTube <ExternalLink size={14} aria-hidden />
          </a>
        </div>
        <div className="video-grid">
          {videos.map((video, index) => {
            const major = index < 2
            const date = filmDate(video.date)
            const info = (
              <>
                <div className={'video-visual' + (video.id ? ' video-published' : ' video-upcoming')}>
                  <span className="video-placeholder" aria-hidden="true">{movie.title}</span>
                  {video.id ? (
                    <>
                      <VideoThumbnail key={video.id} id={video.id} sizes={major ? '(max-width: 680px) 92vw, 48vw' : '(max-width: 680px) 92vw, 25vw'} />
                      <span className="video-play"><Play size={19} fill="currentColor" aria-hidden /></span>
                    </>
                  ) : <div className="coming-soon micro">Coming soon</div>}
                  <span className="video-type micro">{video.type}</span>
                </div>
                <div className="video-details">
                  <div><h3>{video.title}</h3>{(video.credits || video.channel) && <p>{video.credits || video.channel}</p>}</div>
                  <time dateTime={video.date}>{date}</time>
                </div>
              </>
            )
            return (
              <article className={'video-card' + (major ? ' video-featured' : '')} key={video.id || video.title}>
                {video.id ? (
                  <a href={youtubeWatch(video.id)} target="_blank" rel="noopener noreferrer">
                    {info}<span className="sr-only"> Opens on YouTube in a new tab.</span>
                  </a>
                ) : info}
              </article>
            )
          })}
        </div>
      </div>
    </section>
  )
}

export function Film() {
  return (
    <section className="film section" id="film" aria-labelledby="film-title">
      <div className="frame">
        <div className="section-header">
          <h2 id="film-title" data-reveal>The film<span>.</span></h2>
          <a className="text-link" href={movie.officialUrl} target="_blank" rel="noopener noreferrer">Studio page <ExternalLink size={14} aria-hidden /></a>
        </div>
        <div className="film-grid">
          <div className="film-synopsis">
            <div className="micro section-kicker"><span /> {movie.synopsis.reported ? 'Reported synopsis' : 'Synopsis'}</div>
            <p>{movie.synopsis.text}</p>
            <a className="text-link" href={movie.synopsis.source} target="_blank" rel="noopener noreferrer">Synopsis source <ExternalLink size={13} aria-hidden /></a>
          </div>
          <dl className="film-facts">
            {movie.facts.map(({ label, value, reported, source }) => (
              <div key={label}>
                <dt className="micro">{label}</dt>
                <dd>{source ? <a href={source} target="_blank" rel="noopener noreferrer">{value}</a> : value}{reported && <small>Reported</small>}</dd>
              </div>
            ))}
          </dl>
        </div>
        <div className="cast">
          <div className="cast-heading"><h3>Cast</h3><div className="cast-sources">{movie.castSources.map(({ label, url }) => <a key={url} className="text-link" href={url} target="_blank" rel="noopener noreferrer">{label} <ExternalLink size={13} aria-hidden /></a>)}</div></div>
          <ul>
            {movie.cast.map(({ name, role, reported }) => (
              <li key={name}><span>{name}</span>{role && <small>{role}</small>}{reported && <small>Reported</small>}</li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  )
}

export function Updates({ updates }: { updates: Update[] }) {
  return (
    <section className="updates section" id="updates" aria-labelledby="updates-title">
      <div className="frame updates-grid">
        <div className="section-header"><h2 id="updates-title" data-reveal>Updates<span>.</span></h2></div>
        <ol className="timeline">
          {updates.map(({ date, title, summary, source, url }) => (
            <li key={url}>
              <time className="micro" dateTime={date}>{filmDate(date)}</time>
              <div>
                <h3>{title}</h3>
                {summary && <p>{summary}</p>}
                <a className="text-link" href={url} target="_blank" rel="noopener noreferrer">{source} <ExternalLink size={13} aria-hidden /></a>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}
