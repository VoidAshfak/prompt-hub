# CLAUDE.md

Guidance for Claude Code when working in this repository.

## Project

Prompt Hub: a platform for discovering, creating and sharing AI prompts. Users sign in with Google, post prompts with a tag, search the feed, copy prompts, and edit/delete their own posts from their profile.

## Stack

- Next.js 15 (App Router, Turbopack in dev), React 19, plain JavaScript (`.js`/`.jsx`, no TypeScript)
- MongoDB via Mongoose 8 (database name `prompthub`)
- NextAuth v4, Google provider only, JWT sessions (24h `maxAge`)
- Tailwind CSS v4 via `@tailwindcss/postcss` (`@import "tailwindcss"`, no `tailwind.config.js`)
- ESLint 9 flat config extending `next/core-web-vitals`
- No test framework is set up.

## Commands

```bash
npm run dev     # next dev --turbopack
npm run build   # production build
npm run start   # serve production build
npm run lint    # next lint
```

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
      prompt/route.js               GET all prompts (creator populated)
      prompt/new/route.js           POST create prompt { prompt, tag } (auth required)
      prompt/[id]/route.js          GET / PATCH { prompt, tag } / DELETE (PATCH/DELETE: owner only)
      users/[id]/posts/route.js     GET prompts by creator id
  components/                  Feed, Form, Navbar, Profile, PromptCard, PromptCardList, Provider (SessionProvider)
  models/                      prompt.model.js (creator ref User, prompt, tag, timestamps), user.model.js (email, username, image)
  utils/db.js                  connectToDB(): cached mongoose connection
  utils/auth.js                authOptions + auth() server session helper
public/assets/                 icons and images (logo.png used in Navbar)
```

## Conventions

- Route handlers export named `GET`/`POST`/`PATCH`/`DELETE`, call `await connectToDB()` first, and return `new Response(JSON.stringify(data), { status })`.
- Next 15: dynamic route `params` is a Promise. Use `const { id } = await params` in route handlers and `React.use(params)` in client pages.
- Models use the `models.X || model("X", Schema)` pattern to survive hot reload. Keep it.
- Pages and components that use hooks or `next-auth/react` start with `"use client"`. Data fetching is client-side via `fetch("/api/...")`.
- Shared styling lives as utility classes in `src/app/globals.css` using `@apply` (`black_btn`, `outline_btn`, `head_text`, `orange_gradient`, `blue_gradient`, `green_gradient`, `desc`, `search_input`, `copy_btn`, `glassmorphism`, `prompt_card`, `form_textarea`, `form_input`, `dropdown`, `flex-center`, `flex-between`, ...). Reuse these before adding new ones.
- `next.config.mjs` allows remote images from any hostname (needed for Google avatars).
- Indentation: 4 spaces in most files.
- Search in `Feed.jsx` is client-side: all prompts are fetched once and filtered by regex on username, tag and prompt text with a 500ms debounce.

## Auth

- NextAuth options live in `src/utils/auth.js` (`authOptions`). `api/auth/[...nextauth]/route.js` only wires `NextAuth(authOptions)` to `GET`/`POST`. Do not export extra names from route files.
- Server code gets the session with `auth()` from `@/utils/auth` (wraps `getServerSession(authOptions)`). `session.user.id` is the Mongo `User._id` string, set in the `session` callback.
- Write endpoints must check the session: return 401 with no session, 403 when `prompt.creator` is not `session.user.id`. Never take the creator/user id from the request body.

## Styling

- Tailwind `--font-sans`/`--font-mono` map to the Geist fonts from `layout.jsx` via `@theme inline` in `globals.css`. There are no custom font utilities (`font-satoshi`, `font-inter` were removed).

## Animation

- Motion (`motion` package). Client components import from `motion/react`; server components (e.g. `app/page.jsx`) use `import * as motion from "motion/react-client"`.
- `Provider.jsx` wraps the app in `<MotionConfig reducedMotion="user">`, so transform animations turn off for users who prefer reduced motion.
- `app/template.jsx` fades each page in on navigation. `PromptCard` animates enter/exit/hover itself; its parents (`PromptCardList`, `Profile`) wrap the list in `AnimatePresence` and pass `index` for the stagger delay.

## Gotchas

- `signIn` builds `username` with `profile.name.replace(" ", "")`, which removes only the first space.
- `GET /api/users/[id]/posts` with a malformed id returns 500 (Mongoose CastError), not 404.
