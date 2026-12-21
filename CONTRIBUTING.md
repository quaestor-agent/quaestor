# Contributing

Issues and pull requests are welcome. Security problems go through [SECURITY.md](SECURITY.md) instead.

## Set up

```sh
npm ci
cp .env.example .env.local     # answers need OPENROUTER_API_KEY, AI_MODEL and AI_FALLBACK_MODEL
npm run dev
npm run check                  # typecheck and lint, no network and no secrets
```

Without a key the pages and the read endpoints work; questions do not.

## Before a pull request

- `npm run check` passes and the pages build: `BUILD_PART=pages npx next build`.
- A change to a figure in `lib/data.ts` changes `freshness` in `lib/site.ts` too, and the page that explains it.
- A figure that cannot be read stays "not read". Nothing is filled in with a guess.
- Text on the site is in English, and names its data sources only in the Docs.
- No keys, tokens or `.env` files in commits.

## How changes land here

Quaestor is worked on in a private workspace that holds more than this code: films, posts and launch notes. The open part is copied here once it is live on quaestor.live. So the history here starts on 22 December 2026, and a commit can hold several days of work. CI runs on each push.
