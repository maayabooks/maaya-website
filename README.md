# Maaya Stores website

The website and content are independent Git repositories in a shared workspace:

```text
Maaya Stores/                 # workspace, not a Git repository
  website/                    # maaya-website: app, schemas, build
  content/                    # maaya-content: content/*.json and book-covers/
  .legacy/                    # preserved history and migration backups; not published
```

## Set up

Clone `Stephenpaul-03/maaya-website` into `website` and `Stephenpaul-03/maaya-content` into its sibling `content` directory. In `website`, run `npm ci`, copy `.env.example` to `.env`, and set the production `SITE_URL` before deployment. The default `CONTENT_REPO_DIR=../content` can point to another directory **outside** the website repository. Use the actual credential-free origin URL in `CONTENT_REPO_URL`; locally the `github-personal` SSH alias is supported.

```sh
cd website
npm run dev          # visitor site
npm test
npm run build
npm run build:pages  # GitHub Pages static export
```

The commands prepare content automatically. `npm run content:prepare` validates the sibling repository and copies its storefront artwork and logos from `assets/` to `public/assets/`, its cached covers to `public/book-covers/`, and its JSON to `.cache/content/`. Edit the source in the content repository. Schemas and rendering code stay in the website repository.

## Editing and publishing

Run `npm run studio` from the website directory and open [Maaya Studio](http://127.0.0.1:3012/studio). Studio opens in Journal. Use the header to switch workspaces and themes. When leaving with unsaved edits, Studio asks whether to save, discard, or keep editing. Studio saves to the local content repository.

Use **Save, commit & push** in the Studio header to save the current form and publish the content repo using `CONTENT_REPO_URL` and your local Git credentials. Closing the Studio tab requests publication of content already saved to disk. Stopping Studio normally from the terminal also attempts publication and reports the result there. Save any open book or category dialog before closing.

In Books, use **New book**, **New category**, or **Edit** to open the corresponding dialog. Book covers can be uploaded as JPEG, PNG, or WebP (up to 2 MB). Set `GOOGLE_BOOKS_API_KEY` in the website's `.env` to also search for and import covers inside Studio. Selected covers are saved in the content repo under `studio-book-covers/`.

- **Books** has an **Organize** view for category and book order on Our Collection and a **Create** view for adding a book or category.
- **Journal** creates and edits articles alongside a live preview. Upload a JPEG, PNG, or WebP up to 2 MB and provide alt text. The featured article’s image is also used on the homepage. Existing article URLs stay the same.
- **Hero** opens on the slide library. Open a slide to edit its content, upload artwork, or choose an accent colour beside the live preview. Use **Edit order** to drag slides into homepage order. The selected category opens the matching Bestsellers shelf.

Edit the source JSON in `../content/content/`. Run `npm run content:prepare` afterward to validate the content and refresh the website snapshot, or restart the dev server. `npm run covers:sync` writes downloaded covers into the content repo and refreshes generated assets.

- `npm run content:pull`: pull the actual content repo and regenerate; refuses to overwrite uncommitted content edits.
- `npm run content:publish`: validate, commit bundle files and push the actual content repo. Unrelated staged files and remote divergence are rejected.
- `npm run content:export`: export a reviewed bundle without pushing.
- Website code is committed/pushed separately from `website/` with ordinary Git commands.

There is no nested `.cache/content-repo`, sync-state pairing, or `--accept-remote` overwrite mode. Ordinary Git history in each repository is the source of truth. Do not add credentials to JSON, remote URLs or `NEXT_PUBLIC_*` variables. `.env`, backups and generated files are ignored.

For offline work, leave `CONTENT_FETCH_ON_BUILD=0`. CI sets it to `1`, clones/fetches the configured content repo and requires a clean fast-forward before generating the website. The repositories are connected to maaya-website and maaya-content; private content needs appropriate CI authentication.

See [content field reference](src/content/README.md), [publishing](docs/content-publishing.md) and [GitHub Pages deployment](docs/github-pages.md).
