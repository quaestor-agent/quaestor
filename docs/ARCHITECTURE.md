# How it fits together

## Two parts

Quaestor is one Next.js app published in two parts (`scripts/deploy.sh`, `next.config.ts`):

- **The pages**, built as plain files (`BUILD_PART=pages`, `output: "export"`). Cloudflare serves them as static assets, so they stay up however busy the site gets. Live figures are fetched by the page after it loads.
- **The API**, built with OpenNext (`BUILD_PART=api`) and run as a Cloudflare Worker (`worker.mjs`). Pages are `.tsx` and API routes `.ts`, which is how each build picks its half.

`npm run dev` runs both together.

## The Worker

`worker.mjs` sits in front of the API:

| Part | What it does |
|---|---|
| `Maker` | Visitors who ask for the same reply at the same moment wait for one and the same. The main replies are kept, so a busy minute reads each source once |
| `Stock` | Shared storage for readings (`shared` in `lib/data.ts`). A reading has a time it stays fresh and a time it may still serve when its source fails |
| `AskCounter` | Counts questions per visitor across every copy of the Worker (`lib/rate-limit.ts`) |
| `Watch` | Holders' alerts and morning brief settings, and the keys alerts are signed with (`lib/watch-store.ts`, `lib/watch-book.ts`) |

A cron runs every five minutes (`scheduled` in `worker.mjs`). It makes the main replies again and then runs one round of alerts (`lib/watch-round.ts`).

On the Free plan a Worker request may make 50 outside calls. A full reading of every token makes about 35, so prices are read in two batches and dividend details a few at a time (`lib/data.ts`).

## A reading

`lib/data.ts` reads, for every Tokenized Stock on Base:

- the token list, multipliers, paused transfers, dividends and splits, and which tokens have a price feed, from the issuer;
- the token price and its move over 24 hours;
- the onchain feed price, for tokens that have one;
- the largest DEX pool of each token, and its trading over a day;
- tokens in existence, the latest block and gas, from the Base RPC.

`lib/site.ts` lists each source and how fresh each figure is. The Docs page "Data sources" shows the same list.

## A question

`app/api/ask/route.ts` checks the visitor's limit, gathers a reading (`lib/reading.ts`), and sends it with the question to the model through OpenRouter. The standing instructions are in `lib/prompt.ts`. The answer streams back to the page, and the reading goes with it.

## $QUA

`lib/qua.ts` holds the holder levels. Without `QUA_ADDRESS` the holder routes answer 404 and the pages say the features open when $QUA launches on Base.
