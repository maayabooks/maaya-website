# Two independent repositories

- Website: https://github.com/maayabooks/maaya-website — local `website/`.
- Content: https://github.com/maayabooks/maaya-content — local sibling `content/`.

`CONTENT_REPO_DIR=../content` in `website/.env` points at the real content repository. It contains editable JSON in `content/`, storefront artwork and logos in `assets/`, cached covers in `book-covers/`, and Studio uploads in `journal-images/`, `hero-images/`, and `studio-book-covers/`. A build copies JSON into `.cache/content/` and copies the image directories into `public/`.

Edit JSON in the sibling content repository. From `website/`, run `npm run content:prepare` to validate the changes and refresh the website snapshot.

To publish content, use `npm run content:publish`. It validates the content repo, fetches its origin, rejects remote divergence, rejects unrelated staged files, stages only bundle files, commits, and pushes without force. Other unstaged files stay local. To pull updates, first commit/publish your content edits, then run `npm run content:pull`. Resolve Git conflicts in the content repo directly; no automatic overwrite option exists.

Website code is pushed separately from `website/`. Build/development/test commands prepare the local content first. CI sets `CONTENT_FETCH_ON_BUILD=1` and `CONTENT_REPO_URL` to clone/fetch a clean content checkout beside the website.

## Cloudflare Workers

Cloudflare's GitHub App needs access to `maayabooks/maaya-website`. In the Worker's production build settings, run `npm run build:pages` and deploy the `out` static assets directory. Set `CONTENT_REPO_URL=https://github.com/maayabooks/maaya-content.git`, `CONTENT_REPO_BRANCH=main`, and `CONTENT_FETCH_ON_BUILD=1`. Set `SITE_URL` to the public HTTPS origin and leave `NEXT_PUBLIC_BASE_PATH` unset.

For a private content repository, create a GitHub fine-grained token with **Contents: Read-only** scoped to `maaya-content`. Store it in Cloudflare **Builds → Variables and secrets** as `CONTENT_REPO_READ_TOKEN`. Git uses it for the HTTPS clone and fetch without storing it in the remote URL.

Create a production Deploy Hook for `main` in the Worker's **Builds → Deploy Hooks**. Store its URL as the `CLOUDFLARE_DEPLOY_HOOK_URL` Actions secret in `maayabooks/maaya-content`. The content workflow calls the hook for changes to content and images. Use its manual run to verify the hook once, then check the result in Cloudflare Builds.

The initial ad hoc monorepo history and migration snapshots are preserved in the workspace's `.legacy/` directory. They are outside both actual repos and are not deployment inputs.
