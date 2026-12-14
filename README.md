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

The OpenNext configuration uses Workers Static Assets, the Images binding, R2 for its cache and Durable Objects for revalidation. Enable R2 on your Cloudflare account and create the cache bucket once.

```powershell
npx wrangler login
npx wrangler r2 bucket create king-fan-site-cache
```

For a **Git deployment**, push the project, including `Library/`, `content/` and the lockfile. Connect the repository to a Worker in the Cloudflare dashboard and use these settings.

| Setting | Value |
| --- | --- |
| Root directory | Repository root |
| Build command | `npm run build:cloudflare` |
| Deploy command | `npx opennextjs-cloudflare deploy` |
| Build and runtime variable | `SITE_URL` set to your public production origin |

For a **CLI deployment**, set `SITE_URL` in `.env.production.local` for the build, then run `npm run deploy:cloudflare`. Add the same `SITE_URL` under the Worker’s runtime variables. If your Workers subdomain is assigned on the first deploy, set the final URL and redeploy to update the canonical links. If you rename the Worker, update the `WORKER_SELF_REFERENCE` service name in `wrangler.jsonc` too.

Run `npm run preview:cloudflare` to test the Worker locally. Use Cloudflare’s Linux build environment or WSL if OpenNext encounters a Windows build issue. Optional secrets `REFRESH_SECRET` and `YOUTUBE_API_KEY` can be set in the Worker’s Secrets settings or with `npx wrangler secret put <NAME>`. The public feeds work without a YouTube API key.

Local `Library/` additions reach Cloudflare on the next deploy. Studio images and the YouTube and news feeds refresh independently. Check your account’s R2 and Images allowances when enabling those products. [Cloudflare OpenNext guide](https://developers.cloudflare.com/workers/framework-guides/web-apps/opennext/) · [Images pricing](https://developers.cloudflare.com/images/pricing/)

The previous Vite prototype is preserved locally in `.king-legacy/`.
