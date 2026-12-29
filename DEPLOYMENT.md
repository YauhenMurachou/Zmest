# Deploy Zmest

The frontend lives at [yauhenmurachou.github.io/Zmest/](https://yauhenmurachou.github.io/Zmest/).
The Pages project path is case sensitive. React Router keeps routes after
`#`, so refreshing a link like `/Zmest/#/Chat` loads the same entry point.

## First release

1. Merge the API changes to `be_zmest/main` and follow the
   [backend quick start](https://github.com/YauhenMurachou/be_zmest/blob/main/QUICK_DEPLOY.md)
   to create the Neon database and Render Blueprint. Confirm the
   service responds to `/health`. The backend expects the browser origin
   `https://yauhenmurachou.github.io`, without the project path.
2. Open **Zmest → Settings → Secrets and variables → Actions → Variables**
   and create a repository variable named `REACT_APP_API_URL`. Paste the
   actual Render HTTPS origin. For example, use `https://example.onrender.com`
   without a trailing slash, path or query. Everything in the frontend bundle
   is public. Keep the database URL and JWT secret exclusively in Render.
3. In **Settings → Pages → Build and deployment**, set **Source** to
   **GitHub Actions**. This switches publishing away from the old `gh-pages`
   branch. See [GitHub's Pages workflow guide](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages).
4. Merge the frontend changes into `main`. The [Pages workflow](./.github/workflows/pages.yml)
   runs the tests, builds the site and publishes the build directory.
   If the code is already on `main`, open **Actions → Deploy Zmest to GitHub
   Pages → Run workflow** and select `main`. Repeat this after changing the
   API variable. The address is compiled into the bundle.
5. Visit the site and create a test account. Log in with Remember me,
   refresh a private route, send a chat message and log out. Check that
   refreshing while signed out returns to login.

## Local verification

Run the following from the frontend root with Node 22. Replace the example
origin with your service. This builds the site without publishing it.

```sh
npm ci
CI=true npm test -- --watchAll=false --runInBand
REACT_APP_API_URL=https://example.onrender.com npm run build:pages
```

The development server still uses its existing local proxy. For deployed
builds the API client adds `/api` and derives the secure chat endpoint
`wss://<host>/api/chat` from the same origin.

## Slow starts

The production client checks the public `/health` endpoint before submitting
credentials or restoring a remembered session. On a slow start the form
remains editable and displays a translated status. Only the health check
retries automatically. If it stays unavailable, check the Render logs,
the configured browser origin and the API URL, then use **Retry**.
