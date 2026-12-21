# Pobach frontend

Pobach is a social network SPA. The npm package is named `zmest`. This repository
contains the React 18 client, built with Create React App (`react-scripts` 5)
and strict TypeScript 4.9. The Express API lives in the separate
[be_zmest repository](https://github.com/YauhenMurachou/be_zmest).

## Engineering principles

- **DRY** — Keep each rule in one place. Reuse the API client, query keys, form
  validators and shared components. Extract a helper when the same behavior
  needs to change in multiple places.
- **KISS** — Prefer the simplest solution that handles the supported inputs,
  loading states and failures. A small function is often enough.
- **YAGNI** — Build for the current requirement. Add a dependency, abstraction or
  compatibility path only when a concrete use case needs it.
- Inspect the working tree and trace the affected flow before editing. Preserve
  unrelated work, including in-progress API changes. Keep refactors and
  formatting focused on the files and behavior involved.
- Keep logic close to its owner. Extract reusable behavior into hooks, pure
  calculations into utilities and independently meaningful UI into components.
  Promote feature code to a shared location when another feature needs it.

## Local development

Run commands from the repository root with npm and the committed `package-lock.json`.

| Command | Purpose |
| --- | --- |
| `npm ci` | Install the locked dependencies in a fresh checkout |
| `PORT=3001 npm start` | Start the development server when the local backend uses port 3000 |
| `npm test` | Run Jest in watch mode during local development |
| `CI=true npm test -- --watchAll=false --runInBand` | Run the full suite once |
| `CI=true npm test -- --runInBand src/utils/users.test.ts` | Run a focused test |
| `npx tsc --noEmit` | Check types, unused declarations and switch fallthrough |
| `npm run lint` | Run the repository ESLint checks |
| `npm run build` | Create the production bundle in `build/` |

Set `REACT_APP_API_URL` to the backend origin without a trailing slash or API
prefix. Use `.env.local` for machine-specific overrides. Restart the dev server
after changing environment values. The client bundles `REACT_APP_*` values,
so keep secrets out of them. Set an HTTPS origin **at build time** for production.
The shared client requires both the page and the API to use HTTPS in production.

## Architecture and navigation

- [src/index.tsx](./src/index.tsx) initializes i18n and mounts the app with
  React Router v5 `HashRouter`, the Redux `Provider` and `QueryProvider`.
  [src/App.tsx](./src/App.tsx) supplies the Material UI theme, initializes the
  session, manages chat subscriptions and renders the route switch.
- Add a screen under `src/components/<feature>/`. Follow the existing lazy
  imports and default exports. Add layout routes to `appRoutes`. Keep login
  outside `AppLayout` and the fallback route last. Put specific routes before
  broad matches and use `exact` where necessary.
- Use React Router links and redirects to preserve hash navigation and the
  deployment subpath. Check direct navigation, refresh and signed-out access.
  Follow the feature's `withAuthRedirect` or Redux auth check. The server
  enforces authorization.
- For visible navigation, update [useTranslateData](./src/hooks/useTranslateData.tsx)
  and [Navbar](./src/components/navbar/Navbar.tsx) together. The navbar currently
  uses the first two positions for the profile link and dialog cleanup.
- Reuse `src/components/common/atoms`, `molecules` and `organisms` for shared UI.
  Keep feature-specific components and their `*.module.css` files together.
  Shared hooks belong in `src/hooks`, pure helpers in `src/utils` and shared
  application types in `src/types.ts`.

## State and data flow

Choose the existing owner of the data. Keep transient UI state such as a draft
or an open dialog local to its component. Avoid copying query results into Redux
or local state just to render them.

| Area | Where to follow the flow |
| --- | --- |
| Initialization and session | `src/redux/appReducer.ts`, `src/redux/authReducer.ts`, `src/components/login/Login.tsx` |
| Authentication and posts | TanStack Query v5 hooks in `src/lib/react-query/hooks` and domain clients in `src/api` |
| Profiles, settings, users and follows | Redux reducers and thunks in `src/redux`, including the connected profile and user containers |
| Dialogs and friends | Reducers plus watchers and workers in `src/redux/sagas/sagas.ts` |
| Live chat | `src/api/chatApi.ts`, `src/redux/chatReducer.ts` and the effects in `src/App.tsx` |

### TanStack Query

- Reuse the client in [queryClient.ts](./src/lib/react-query/queryClient.ts).
  Use `useQueryClient()` in hooks. Group related hooks by domain and export
  them from `src/lib/react-query/hooks/index.ts`.
- Build keys in [queryKeys.ts](./src/lib/react-query/queryKeys.ts). Include
  every input that changes the result, such as author, pagination and filters.
  Gate queries on required IDs or session state with `enabled`.
- After a mutation, update or invalidate the affected lists, filtered views
  and details. Remove deleted entries. Check the retry settings before adding
  a write that could run twice. The shared client retries mutations once.
- Distinguish initial loading, a successful empty result and an error. Keep
  submitted data available for correction when a request fails.

### Redux and subscriptions

- [redux-store.ts](./src/redux/redux-store.ts) configures Redux Toolkit with
  thunk and saga middleware. Use `RootState` for selectors and the existing
  `CommonThunkType` and `CommonActionTypes` conventions where applicable.
- Keep reducers pure. Put async work in the feature's thunk, saga or query hook.
  Follow an action through its watcher, worker and reducer before changing
  its payload. Avoid starting a second fetch for the same action.
- Pair subscriptions and timers with cleanup. Check remounts and route changes
  for duplicate chat listeners, reconnects and stale messages. Live chat uses
  a WebSocket and private dialogs use the REST client.

## Backend integration

- Start with [src/api/api.ts](./src/api/api.ts) and the relevant
  `src/api/*Api.ts` module. Use the shared Axios client for backend requests.
  It supplies the `/api` prefix and bearer token. In development
  [src/setupProxy.js](./src/setupProxy.js) forwards only `/api` to the
  configured origin. The proxy allows HTTP only for loopback targets.
- When the backend changes, check its `src/app.ts` mounts, `src/routes` and
  controller responses on the target branch. Verify method, path, parameters,
  authentication, status codes and payloads. Keep endpoint definitions in the
  client modules. Treat older integration examples as secondary to the code.
- For a retired operation, trace callers through hooks, thunks, sagas and UI.
  Migrate consumers to a confirmed replacement, remove obsolete wrappers and
  proxy rules, and update regression tests and docs. The chat client uses
  an independent service. Never send it the backend token.
- Model wire types at the API boundary. Some responses use `ApiResponse<T>`
  with `resultCode`, `messages` and `data`. Others return a profile, a list or
  plain text directly. Check the actual shape and handle transport errors and
  unsuccessful result codes. Normalize values in the domain client.
- Login and registration use Query mutations. `Login.tsx` also dispatches
  `setUserDataThunkCreator` for Redux consumers. Account creation alone does
  not guarantee a session. Check token handling, the current-user query and
  Redux identity together on login, refresh, expiry and logout.
- Keep credentials, authorization headers and raw request bodies out of logs
  and screenshots. Use synthetic data in tests. Never persist passwords or
  commit secrets. Preserve HTTPS checks and certificate verification.

## TypeScript and readability

- Use descriptive names, PascalCase for components and types, camelCase for
  functions and values, and `useX` for hooks. Group related components by
  subject, as in `ProfileInfo` and `ProfilePosts`.
- Prefer `type` aliases and inference. Avoid `any`, unchecked `as` assertions
  and non-null assertions. Narrow `unknown` at boundaries. Use optional
  parameters for omitted values and preserve explicit `null` where meaningful.
- Use braces, guard clauses and early returns. Prefer separate returns for
  major rendering states over nested JSX ternaries. Use a bare `return` for
  a void exit. Call hooks unconditionally before conditional returns.
- Prefer `async/await` and handle or propagate errors. Use `for...of` for
  sequential work and `map` or `flatMap` for transformations. Use stable IDs
  as React keys. Name repeated domain values and explain non-obvious decisions
  in comments.
- Use `src/...` for cross-feature imports via `tsconfig.json` and relative
  paths for nearby files. Follow `.eslintrc.js` and `.prettierrc` for single
  quotes, grouped imports and sorted specifiers. Avoid unrelated file churn.

## Forms, styling and translations

- Follow the Formik, Yup and `formik-mui` patterns in `src/components/login`
  and the settings form. Reuse [validationForms.ts](./src/utils/validationForms.ts).
  Check shared constraints across registration, login and profile editing.
  Map field errors to the right inputs and prevent duplicate submissions.
- Reuse Material UI v5 controls, the theme in `src/providers/MaterialProvider.tsx`
  and CSS variables from `src/index.css`. Keep labels accessible, set explicit
  button types and preserve keyboard navigation and visible focus.
- Use `useTranslation()` and stable keys for user-facing text, including
  validation, loading, empty and error states. Update both
  [English](./src/locales/en/translationEN.json) and
  [Belarusian](./src/locales/by/translationBY.json). The app uses `by` for
  Belarusian and falls back to `en`. Test language changes, especially when
  validation messages are created at module load.

## Verification

- Add or update a focused regression test for behavior changes. Put Jest
  tests beside their subject, as in `src/utils/users.test.ts`. Use React
  Testing Library for UI interactions and mock external requests and sockets.
  Isolate query caches and session state between tests.
- Run the relevant tests, type check and lint. Check a production build when
  changing imports, routing, configuration or bundling. The
  [pull request workflow](./.github/workflows/main.yml) runs Jest on PRs to
  `main`. Keep local checks and assertions intact.
- Exercise the affected flow on success and failure. For auth, include a
  signed-out visit, login, a protected read, refresh and logout. For list
  changes, check empty results, pagination and updates after a mutation.
  Report what passed, what failed and any unverified behavior.
