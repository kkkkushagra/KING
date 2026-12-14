import { day, filmDate, movie, releaseAt } from '@/lib/movie'
import { siteUrl } from '@/lib/site'

function calendarDate(instant: number) {
  return filmDate(instant, { year: 'numeric', month: '2-digit', day: '2-digit' })
    .split('/').reverse().join('')
}

function escapeCalendar(text: string) {
  return text.replace(/\\/g, '\\\\').replace(/\r?\n/g, '\\n').replace(/[,;]/g, '\\$&')
}

export function GET() {
  const calendar = [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//KING Fan Site//Release//EN', 'CALSCALE:GREGORIAN',
    'BEGIN:VEVENT',
    'UID:king-' + calendarDate(releaseAt) + '@' + new URL(siteUrl).hostname,
    'DTSTAMP:' + new Date(movie.announcement).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, ''),
    'DTSTART;VALUE=DATE:' + calendarDate(releaseAt),
    'DTEND;VALUE=DATE:' + calendarDate(releaseAt + day),
    'SUMMARY:' + escapeCalendar(movie.title + ' — In cinemas'),
    'DESCRIPTION:' + escapeCalendar(movie.tagline + ' Theatrical release in India.'),
    'URL:' + siteUrl,
    'END:VEVENT', 'END:VCALENDAR', '',
  ].join('\r\n')
  return new Response(calendar, {
    headers: {
      'Content-Type': 'text/calendar; charset=utf-8',
      'Content-Disposition': 'attachment; filename="king-release.ics"',
    },
  })
}
