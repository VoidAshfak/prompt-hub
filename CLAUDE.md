# CLAUDE.md

Guidance for Claude Code when working in this repository.

## Project

Prompt Hub: a platform for discovering, creating and sharing AI prompts. Users sign in with Google, post prompts with a tag, search the feed, copy prompts, and edit/delete their own posts from their profile.

## Stack

- Node.js 24 (`engines` + `.nvmrc`)
- Next.js 16 (App Router, Turbopack for dev and build), React 19, plain JavaScript (`.js`/`.jsx`, no TypeScript)
- MongoDB via Mongoose 9 (database name `prompthub`). Mongoose 9: `pre()` hooks must be `async`/return a promise; `next()` is gone.
- NextAuth v4, Google provider only, JWT sessions (24h `maxAge`)
- Tailwind CSS v4 via `@tailwindcss/postcss` (`@import "tailwindcss"`, no `tailwind.config.js`)
- ESLint 10 flat config (`eslint.config.mjs`) spreading `eslint-config-next/core-web-vitals`. Its React Compiler rules forbid synchronous `setState` in effects: derive state instead.
- No test framework is set up.

## Commands

```bash
npm run dev     # next dev (Turbopack is the default)
npm run build   # production build
npm run start   # serve production build
npm run lint    # eslint . (`next lint` was removed in Next 16)
npm run search:setup  # idempotent: backfills + recounts, creates/updates both Atlas Search indexes
npm run seed:demo     # replace demo data: 18 users, 484 prompts, stars, saves (all `demo: true`)
npm run seed:demo -- --reset  # remove only the demo data
npm run seed:demo -- --collections  # replace only the demo collections (+ their stars/saves)
```

Run `npm run build` before `npm run start`: `next dev` writes Turbopack output into `.next`, which `next start` can't serve (500 on every page).

## Environment

`.env.local` (git-ignored) must define:

- `DB_CONNECTION_STRING` - MongoDB URI
- `GOOGLE_ID`, `GOOGLE_CLIENT_SECRET` - Google OAuth credentials
- `NEXTAUTH_URL`, `NEXTAUTH_URL_INTERNAL`, `NEXTAUTH_SECRET`

Never commit `.env*` files or print their values.

## Layout

Path alias: `@/*` maps to `src/*` (`jsconfig.json`).

```
src/
  app/
    layout.jsx                 root layout: background gradient, <Provider>, <Navbar>
    page.jsx                   home: hero + <Feed>
    create-prompt/page.jsx     client page, POST /api/prompt/new
    update-prompt/page.jsx     client page, reads ?id=, PATCH /api/prompt/[id]
    profile/page.jsx           signed-in user's posts with edit/delete
    profile/[profileId]/page.jsx  another user's posts (read-only)
    api/
      auth/[...nextauth]/route.js   NextAuth config + signIn/session callbacks
      prompt/route.js               GET ?q=&cursor=&limit= -> { items, nextCursor } (feed + search, paginated)
      prompt/new/route.js           POST create prompt { prompt, tag } (auth required)
      prompt/[id]/route.js          GET / PATCH { prompt, tag } / DELETE (PATCH/DELETE: owner only)
      users/[id]/posts/route.js     GET prompts by creator id
  components/                  Feed, Form, Navbar, Profile, PromptCard, PromptCardList, Provider (SessionProvider)
  models/                      prompt.model.js (creator ref User, prompt, tag, creatorUsername, timestamps), user.model.js (email, username, image)
  utils/search.js              Atlas Search index definition + $search query builder + regex fallback
  utils/db.js                  connectToDB(): cached mongoose connection
  utils/auth.js                authOptions + auth() server session helper
public/assets/                 icons and images (logo.png used in Navbar)
scripts/setup-search.mjs       run via `npm run search:setup`
```

## Conventions

- Route handlers export named `GET`/`POST`/`PATCH`/`DELETE`, call `await connectToDB()` first, and return `new Response(JSON.stringify(data), { status })`.
- Next 15: dynamic route `params` is a Promise. Use `const { id } = await params` in route handlers and `React.use(params)` in client pages.
- Models use the `models.X || model("X", Schema)` pattern to survive hot reload. Keep it.
- Pages and components that use hooks or `next-auth/react` start with `"use client"`. Data fetching is client-side via `fetch("/api/...")`.
- Shared styling lives as utility classes in `src/app/globals.css` using `@apply` (`black_btn`, `outline_btn`, `head_text`, `orange_gradient`, `blue_gradient`, `green_gradient`, `desc`, `search_input`, `copy_btn`, `glassmorphism`, `prompt_card`, `form_textarea`, `form_input`, `dropdown`, `flex-center`, `flex-between`, ...). Reuse these before adding new ones.
- `next.config.mjs` allows remote images from any hostname (needed for Google avatars).
- Indentation: 4 spaces in most files.

## Search

- Server-side via MongoDB Atlas Search: index `prompts_search` on `prompts` (`prompt`, `tag`, `creatorUsername`) and `collections_search` on `collections` (`title`, `description`, `tag`, `creatorUsername`, `cards.title`, `cards.prompt`). Definitions in `src/utils/search.js`. Text fields are `string` + `autocomplete` (edgeGram 2-15): search-as-you-type, 1-typo fuzzy, tag/title > username > body boosts. Both use the same score function, so results from the two compare.
- `creatorUsername` is denormalized because `$search` can't match populated refs. The Prompt `pre("save")` hook sets it; usernames never change. If they ever can, update prompts too.
- If you change the index definition, re-run `npm run search:setup` (it updates the index in place).
- Home feed: `GET /api/feed?q=&cursor=&limit=` -> `{ items, nextCursor }`, prompts and collections mixed, each item has `type: "prompt" | "collection"`. One aggregation: a prompts branch plus a `$unionWith` collections branch, each taking its next `limit + 1` after the cursor, then merged. No `q`: most starred first, then newest (`{ starCount: -1, _id: -1 }` indexes). With `q`: `$search` on both indexes, relevance x (1 + ln(1 + starCount)). Cursor `"<rank>_<_id>"` (rank = starCount or search score). Creator joined with `$lookup` in the same aggregation. Never return all items.
- `GET /api/prompt` (prompts only, searchSequenceToken paging) still works but the UI no longer uses it.
- Outside Atlas (`$search` unsupported) the API falls back to a case-insensitive regex scan: correct, but slow at scale.
- Tags: `tag` is free text that may hold several hashtags (`#job, #ai`). The Prompt `pre("save")` hook stores `tagKeys` (`["job","ai"]`, via `parseTagKeys` in `src/utils/tags.js`) with a multikey index. `GET /api/tags?q=` returns `[{ tag, count }]` (prefix match, most used first) for `TagInput.jsx`, which autocompletes the hashtag being typed. `search:setup` backfills `tagKeys`.
- Visibility: `Prompt.visibility` is `"public"` (default; missing = public) or `"private"`. Helpers in `src/utils/visibility.js` (`PUBLIC_FILTER`, `visibleTo`, `canView`). Feed, search, tags and other users' profiles return public prompts only. Owners see their own private prompts on their profile. `GET /api/prompt/[id]` answers 404 for someone else's private prompt. Any new read endpoint must apply these filters.
- `Feed.jsx` (via `/api/feed`; `PromptCardList` renders `PromptCard` or `CollectionStack` per item, plus the deck viewer): 250ms debounce, aborts stale requests, 12 per page. A collection's tag chip searches that tag, like a prompt's. No auto infinite scroll: when the end of the list nears, the next page is prefetched and its first card per column peeks out blurred (`PromptCard peek`, `.peek_card` in `globals.css`) under a "Load more" button; clicking it appends the page and the same card elements sharpen in place. Build MasonryGrid children as one flat array: `Children.toArray` prefixes keys per nested array, so a card moving between arrays would remount.

## Stars and Saved

- `Star` and `SavedPrompt` models (`src/models/star.model.js`, `saved.model.js`, shared schema in `userPrompt.js`): one doc per (user, prompt), unique index. Separate collections, not arrays on User.
- Stars are public and rank prompts: `Prompt.starCount` is kept in step by `$inc` only when a star is really added/removed (`setMembership` + `updateStarCount` in `src/utils/collections.js`). `npm run search:setup` recounts it exactly.
- Saved is private to the user (renamed from "favourites"; the old `favorites` collection is migrated by `search:setup`).
- API: `PUT`/`DELETE /api/stars/[promptId]` -> `{ starred, starCount }`, `GET /api/stars/ids`; `GET /api/saved?tag=&cursor=`, `/api/saved/tags`, `/api/saved/ids`, `PUT`/`DELETE /api/saved/[promptId]`; `GET /api/users/[id]/stars?tag=&cursor=` and `/api/users/[id]/stars/tags` (a profile's Starred tab). Lists hide deleted prompts and others' private ones; `tag` is a tag key (`#` and case are ignored).
- Deleting a prompt deletes its stars and saves (`DELETE /api/prompt/[id]`).
- Client: `CollectionsProvider` (in `Provider.jsx`) loads star + saved ids once per sign-in; `useStars()` / `useSaved()` give `has`, `toggle` (optimistic, rolls back on failure) and, for stars, the latest `count`. `StarButton` (card footer, with count) and `SaveButton` (bookmark, card header). `CollectedPrompts` + `TagFilter` render the Saved page and the profile Starred tab; the profile Prompts tab filters client-side.

## Collections

- A collection is a deck of 2-20 prompt cards: `kind` `"workflow"` (steps in order) or `"versions"` (variations of one prompt). Model `src/models/collection.model.js`; cards are embedded `{ title, prompt }` copies, not Prompt refs (so versions don't flood the feed and survive prompt edits/deletes). Limits, kind labels and body validation (`parseCollectionInput`) live in `src/utils/collectionInput.js`, shared by API and form.
- API: `GET /api/collections?tag=&cursor=&limit=` (public, most starred first, keyset cursor `"<starCount>_<_id>"` like the prompt feed, full cards + creator), `POST /api/collections`, `GET`/`PATCH`/`DELETE /api/collections/[id]` (owner only; someone else's private one is 404; delete also removes its stars and saves), `GET /api/users/[id]/collections`. Same visibility rules as prompts.
- Stars and saves work like the prompt ones: `CollectionStar` / `SavedCollection` (`userItemSchema("collection", "Collection")` in `src/models/userPrompt.js`), `Collection.starCount` kept in step by `$inc`. `src/utils/collections.js` helpers take `target: PROMPTS | COLLECTIONS`. Routes: `PUT`/`DELETE /api/collections/stars/[collectionId]` -> `{ starred, starCount }`, `/api/collections/stars/ids`; `GET /api/collections/saved?tag=&cursor=`, `/saved/tags`, `/saved/ids`, `PUT`/`DELETE /api/collections/saved/[collectionId]`; `GET /api/users/[id]/stars/collections?tag=` + `/tags`. Client: `useCollectionStars()` / `useSavedCollections()` from `CollectionsProvider`; `StarButton` / `SaveButton` take `target="collection"`. The Saved page (`?tab=collections`) and the profile Starred tab switch between prompts and collections (`ListSwitch`, `CollectedPrompts renderItems`).
- UI: `CollectionStack` (card stack; back layers fan out on hover via CSS `translate`/`rotate`; the "open" button fills the card under its content so the save/star buttons and tag chips can be real buttons), `CollectionViewer` (flashcard dialog: portal to `body`, blurred backdrop, shared `layoutId` so the stack grows into the dialog, swipe/arrow keys/dots, Esc, focus trap, scroll lock), `CollectionGrid` (stacks + viewer in a `LayoutGroup`, used on profile/Saved lists; the home feed mixes stacks into `PromptCardList`), `CollectionForm` (create/edit with `Reorder` cards, "From my prompts" picker, live preview). Pages `/create-collection`, `/update-collection?id=`; profile "Collections" tab.
- Fixed overlays must be portaled: `app/template.jsx` transforms each page, which would make `position: fixed` relative to it.
- Viewer performance (measured, keep these): flip state lives in `Deck`, not the `layoutId` panel (re-rendering a layout node makes Motion re-measure the page); swipe uses pointer events on a motion value, not Motion `drag` (it re-measures layout + scroll on every new front card); the blur is never under moving content (tint only during the morph, then 4 blurred strips around the panel, cards clipped 3px inside it). A full-screen `backdrop-filter` is recomputed on every animation frame and dropped flips to ~45 fps on an iGPU.

## Onboarding

- First visit to the home page: `components/onboarding/Onboarding.jsx` (mounted in `app/page.jsx`, portaled to `body`) shows `WelcomeModal` (the welcome video + feature summary), then `CoachTour` (spotlight + tooltip coach marks). Closing the modal any way starts the tour; "Skip the tour" ends it.
- Stage `"welcome" | "tour" | "done"` is per browser in localStorage `prompthub:onboarding` (`src/utils/onboarding.js`, read with `useSyncExternalStore`; `restartOnboarding()` replays it). Reset by hand: delete that key.
- Tour steps point at `data-tour="..."` attributes (`search`, `prompt-card`, `star`, `save`, `collection`, `create`, `saved`, `sign-in`). Steps whose element is missing are skipped (signed-out users skip create/saved; signed-in skip sign-in). If you rename or move those elements, keep the attributes.
- The video is a Remotion project in `video/` (own `package.json`, ignored by the root ESLint). Edit scenes in `video/src/scenes`, preview with `cd video && npm run dev`, re-render with `cd video && npm run render` (writes `public/tour/welcome.mp4` + `welcome-poster.jpg`). Remotion needs a company license for teams over 3 people.

## Navbar

- Creating starts from the "+" button (`CreateMenu.jsx`, desktop and mobile): a menu with "Single prompt" (`/create-prompt`) and "Collection" (`/create-collection`). Arrow keys, Escape, outside click and navigation close it.

## Auth

- NextAuth options live in `src/utils/auth.js` (`authOptions`). `api/auth/[...nextauth]/route.js` only wires `NextAuth(authOptions)` to `GET`/`POST`. Do not export extra names from route files.
- Server code gets the session with `auth()` from `@/utils/auth` (wraps `getServerSession(authOptions)`). `session.user.id` is the Mongo `User._id` string, set in the `session` callback.
- Write endpoints must check the session: return 401 with no session, 403 when `prompt.creator` is not `session.user.id`. Never take the creator/user id from the request body.

## Styling

- No `backdrop-blur`/`backdrop-filter` on elements repeated in lists (cards, card buttons, chips). Each one re-blurs the page behind it on every scroll frame: with ~40 cards, scrolling dropped from 60 to ~43 fps. Use a more opaque background instead (`.prompt_card` is `bg-white/70`). It's fine on single elements (form panel, dropdown, toasts).
- Tailwind `--font-sans`/`--font-mono` map to the Geist fonts from `layout.jsx` via `@theme inline` in `globals.css`. There are no custom font utilities (`font-satoshi`, `font-inter` were removed).

## Animation

- Motion (`motion` package). Client components import from `motion/react`; server components (e.g. `app/page.jsx`) use `import * as motion from "motion/react-client"`.
- `Provider.jsx` wraps the app in `<MotionConfig reducedMotion="user">`, so transform animations turn off for users who prefer reduced motion.
- `app/template.jsx` fades each page in on navigation. `PromptCard` animates enter/exit with Motion on an outer wrapper; the hover lift is CSS (`group-hover:` + the `translate` property in `.prompt_card`). Don't put `whileHover` transforms on the card: they reuse the staggered entrance transition and jitter at the edge; `PromptCardList` and `Profile` render cards through `MasonryGrid` (wraps each column in `AnimatePresence`) and pass `index` for the stagger delay.

## Toasts

- Every user action should confirm with a toast: `const { toast } = useToast()` from `@/components/ToastProvider` (mounted in `Provider.jsx`, bottom right). Options: `title`, `description`, `variant` (`success`/`error`/`info`), `icon`, `tone`, `action: { label, onClick }`, `id`, `duration`. Usage is documented at the top of the file.
- Reuse an `id` for repeatable actions on the same thing (`star-<promptId>`, `save-<promptId>`, `copy`, `sign-in`), so repeat clicks update one toast instead of stacking.
- Undo buttons must set an explicit state (`stars.set(id, on)` / `saved.set(id, on)`), not `toggle`: the toast outlives the render that created it.

## Demo data

- `scripts/seed-demo.mjs` + `scripts/demo-data.mjs` (fictional users, `@example.com` emails, DiceBear PNG avatars allowed in `next.config.mjs`). Deterministic: same output on every run; `_id` timestamps match `createdAt` so keyset paging orders correctly.
- Every seeded document has `demo: true`. Reset deletes those, plus real users' stars/saves on demo prompts, and recounts `starCount` on any real prompt it touched.

## Gotchas

- `signIn` builds `username` with `profile.name.replace(" ", "")`, which removes only the first space.
- `layout.jsx` sets `suppressHydrationWarning` on `<html>`/`<body>` for attributes injected by browser extensions. It does not hide mismatches deeper in the tree.
- `connectToDB()` has no in-flight promise cache; the first request after a cold start can hit Mongoose's 10s buffering timeout if Atlas is slow to connect.
- `querySrv EBADRESP` when connecting to Atlas means Node's DNS resolver got a bad SRV reply (seen on iPhone hotspot DNS `172.20.10.1`). Network issue, not code: switch network/DNS (e.g. 1.1.1.1).
