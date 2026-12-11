# Optional GitHub Pages setup

Maaya's content workflow now targets Cloudflare Workers. See [Cloudflare publishing](content-publishing.md#cloudflare-workers) for production.

Repositories:

- Website: `maayabooks/maaya-website` (`website/`).
- Content: `maayabooks/maaya-content` (`content/`).

Both use the local `github-personal` SSH alias. Push content first, then website:

```sh
git -C content push -u origin main
git -C website push -u origin main
```

The local website `.env` points to the sibling content directory and its SSH origin. `.env` is not committed.

## Website repository settings

In maaya-website → Settings → Secrets and variables → Actions → Variables, set:

- `CONTENT_REPO_URL`: `https://github.com/maayabooks/maaya-content.git`
- `SITE_URL`: `https://maayabooks.github.io` (optional; this is also derived automatically)
- `NEXT_PUBLIC_BASE_PATH`: `/maaya-website` (optional; also derived automatically)

The build is skipped until CONTENT_REPO_URL is set. The workflow currently fetches content without credentials, so make maaya-content public for this setup. A private content repo needs a separate read-access credential and authenticated checkout configuration before deployment.

In Settings → Pages, select **GitHub Actions** as Source. Run **Deploy visitor site to GitHub Pages** after setting variables. Expected URL: `https://maayabooks.github.io/maaya-website/`. Run this workflow manually after content-only changes if you maintain a GitHub Pages deployment.

`npm run build:pages` requires SITE_URL and uses NEXT_PUBLIC_BASE_PATH when provided. It generates out/ with sitemap.xml and robots.txt.
