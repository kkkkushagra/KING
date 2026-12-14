# How KING stays up to date

The site checks official Red Chillies Entertainment and T-Series YouTube feeds, a Google News feed about the film, and the [official KING artwork gallery](https://www.redchillies.com/movies/king). On Cloudflare, each source is checked every 15 minutes even when the site has no visitors. Successful results go into Workers KV, and the browser loads live content after the page appears. Studio posters and stills appear under **Library → Studio** when the studio publishes them to its KING gallery or banner. News stories link to their sources, and the footer shows the latest successful news or video feed check.

## The trailer and tickets

- The trailer button switches to the official video once the site discovers it. If you want to supply the trailer yourself, paste the published YouTube URL into `trailerUrl` in `content/movie.json`.
- Paste the ticketing URL into `ticketUrl` when booking opens. On the day after release in India, the hero switches to **Now showing** and uses that link.
- Update `release`, `trailerDate` and any matching entries in `videos` or `milestones` if the schedule changes. Keep the `+05:30` offset. The cinema release is an all-day calendar event.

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
