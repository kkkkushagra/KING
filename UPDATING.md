# How KING stays up to date

The site checks official Red Chillies Entertainment and T-Series YouTube feeds, a Google News feed about the film, and the [official KING artwork gallery](https://www.redchillies.com/movies/king). On Cloudflare, each source is checked every 15 minutes even when the site has no visitors. Successful results go into Workers KV, and the browser loads live content after the page appears. Studio posters and stills appear under **Library → Studio** when the studio publishes them to its KING gallery or banner. News stories link to their sources, and the footer shows the latest successful news or video feed check.

## The trailer and tickets

- The trailer button switches to the official video once the site discovers it. If you want to supply the trailer yourself, paste the published YouTube URL into `trailerUrl` in `content/movie.json`.
- Set `ticketUrl` to the active ticketing URL. When it is present, the hero and Advance Booking section display a BookMyShow booking button, including before release. Visitors choose their region on BookMyShow.
- Update `release`, `trailerDate` and any matching entries in `videos` or `milestones` if the schedule changes. Keep the `+05:30` offset. The cinema release is an all-day calendar event.

## Advance booking reports

The Advance Booking section reads public [India](https://filmsdiscourse.com/advance-booking/?f=king) and [overseas](https://filmsdiscourse.com/advance-booking/king-overseas/) reports every 15 minutes. It shows their original data timestamps in IST and retains the last successful report if a source is unavailable. The browser checks for changes every two minutes. Figures come from tracked and estimated sales, with blocked seats labelled separately where reported. The committed `content/advance-booking.json` is the initial saved snapshot.

## Box office collections

The Box Office section automatically activates on the release date in `content/movie.json`. Two scheduled feeds read the [Sacnilk KING hub](https://www.sacnilk.com/big-release/King_2026) and the public daily collection page, whose day number is calculated from the film’s Indian release date. The dashboard shows published India net and gross, overseas and worldwide collections, day-wise and language-wise breakdowns, footfalls, shows and public occupancy or state figures as available. Source links and timestamps appear with the reports. Until Sacnilk publishes a figure, it stays pending. The latest successful source snapshot remains available during outages.

## Pin an update

Add an entry to the `updates` list in `content/movie.json`. The site places it by date and keeps it when older automatic headlines roll off.

```json
{
  "date": "2026-12-15T12:15:00+05:30",
  "title": "The official KING trailer is out",
  "summary": "The studio published the trailer on its official channel.",
  "source": "Red Chillies Entertainment",
  "url": "https://www.youtube.com/@RedChilliesEntertainment",
  "event": "trailer release"
}
```

`summary` and `event` are optional. An event label helps the site deduplicate headlines. To add a video, use the `videos` list and copy a nearby entry. Its `id` is the 11-character code in its YouTube URL. Leave the ID out for a coming-soon card.

## Add art or give credit

Save the photo in `Library/`, or use a subfolder as a category. In development, save the file and reload the page. On Cloudflare, commit and push the file for a Git deployment or run the CLI deploy command again. The download comes from the original file.

To give a caption or credit, put a `credits.json` file in `Library/` using this format:

```json
{
  "posters/king-red-chair.jpg": {
    "caption": "Red chair poster",
    "credit": "Artist name or credited account"
  }
}
```

## Ask the deployed site to refresh

Set `REFRESH_SECRET` under your Cloudflare Worker’s Secrets settings, then make a POST request with that value in an Authorization header. The Worker refreshes the sources and writes successful updates to KV. The new content appears after the edge cache refreshes and KV updates propagate.

```powershell
Invoke-RestMethod -Method Post -Uri 'https://your-domain.example/api/refresh' -Headers @{
  Authorization = "Bearer $env:REFRESH_SECRET"
}
```
