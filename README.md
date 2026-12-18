# KING fan site

A one-page fan site for Siddharth Anand’s **KING**, built with Next.js App Router, TypeScript and Tailwind CSS. The live release countdown uses Asia/Kolkata time. The hero pairs a custom wordmark with the portrait in Library/main2.png. The social sharing image is generated from typography and code.

## Run locally

Use Node.js 22.19 or later. On Windows, open PowerShell in `D:\KING` and run these commands.

```powershell
npm ci
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). The public feeds work without API credentials. Use the following commands to check the production build locally.

```powershell
npm run lint
npm run build
npm start
```

Run `npm run library` before standalone typechecking on a fresh checkout.

## Add an image or an update

- Put the image in `Library/`. Use a descriptive filename or put it in a folder such as `Library/posters/`. Development watches the folder and the production build rescans it. The site keeps the original for downloads and generates a WebP preview and blur placeholder.
- For optional captions and credits, add a `Library/credits.json` keyed by file name or its relative path. Existing descriptive captions for the supplied images are stored in `content/library.json`.
- **Studio** pulls images from the official Red Chillies Entertainment KING gallery and banner. A deployed Worker checks for new assets every 15 minutes. If the studio site is temporarily unavailable, the local gallery still loads.
- Edit `content/movie.json` to pin an update, add a confirmed video or change the linked creator credit. See [UPDATING.md](UPDATING.md) for examples.

## Deploy on Cloudflare Workers

Use the **Workers Free** plan with the existing Worker named `king-fan-site`. The production configuration uses the built-in Static Assets binding and one free Workers KV namespace bound as `KING_CONTENT`. Wrangler can provision the namespace automatically on the first deploy. If automatic provisioning is unavailable in your account, create a KV namespace in the dashboard and add its ID to the `KING_CONTENT` entry in `wrangler.jsonc`. Keep the Worker and its self-reference service names in sync. [Wrangler binding provisioning](https://developers.cloudflare.com/workers/wrangler/configuration/#automatic-provisioning)

```powershell
npx wrangler login
```

For a **Git deployment**, push the project, including `Library/`, `content/` and the lockfile. Connect the repository to a Worker in the Cloudflare dashboard and use these settings.

| Setting | Value |
| --- | --- |
| Root directory | Repository root |
| Worker name | `king-fan-site` |
| Build command | `npm run build:cloudflare` |
| Deploy command | `npx opennextjs-cloudflare deploy` |
| Build and runtime variable | `SITE_URL` set to your public production origin |

For a **CLI deployment**, set `SITE_URL` in `.env.production.local` for the build, then run `npm run deploy:cloudflare`. Add the same `SITE_URL` under the Worker’s runtime variables. If your Workers subdomain is assigned on the first deploy, set the final URL and redeploy to update the canonical links. If you rename the Worker, update the `WORKER_SELF_REFERENCE` service name in `wrangler.jsonc` too.

Run `npm run preview:cloudflare` to test the Worker locally. Use Cloudflare’s Linux build environment or WSL if OpenNext encounters a Windows build issue. Optional secrets `REFRESH_SECRET` and `YOUTUBE_API_KEY` can be set in the Worker’s Secrets settings or with `npx wrangler secret put <NAME>`. The public feeds work without a YouTube API key.

### How production caching works

- The homepage is pre-rendered at build time from the committed content and gallery manifests. Workers Static Assets serves the site files, pre-generated responsive hero WebPs, gallery previews and full-resolution downloads. The homepage does not wait for an external feed.
- Cron refreshes one source at a time. News, the official Studio gallery, each YouTube RSS channel, and the India and overseas advance-booking reports from Films Discourse are checked every 15 minutes. Starting on the Indian release date, the same schedule also reads Sacnilk's public KING box office hub and the current day’s collection report. The optional YouTube Data API searches run hourly. Each successful fetch writes one compact KV record. A failed fetch leaves that source’s previous record in place.
- After the page renders, `/api/content` reads the live records and updates Watch, the trailer button, the Studio gallery, advance booking, box office and the news timeline. The browser checks for updates every two minutes while visible. The Worker caches the combined response at each edge location for 60 seconds. KV propagation and the response cache can delay visibility of a new record briefly.
- `/api/refresh` can refresh all sources immediately with the configured bearer secret. Subrequests through the Worker’s self-reference keep the individual parsing jobs separate. Local `Library/` additions still go live on the next deployment.

This deployment leaves Durable Object migration state alone. The old `v1` definition remains in Git history and the Worker still exports both of its classes using the installed OpenNext adapter. The deploy sends no migration, so a fresh Worker creates no Durable Objects and an older Worker’s namespaces are left intact. This Worker does not use those classes or require R2 or Cloudflare Images. [Cloudflare OpenNext guide](https://developers.cloudflare.com/workers/framework-guides/web-apps/opennext/) · [KV Free limits](https://developers.cloudflare.com/kv/platform/limits/)

The previous Vite prototype is preserved locally in `.king-legacy/`.
