<p align="center"><img src="assets/quaestor-banner.png" alt="Quaestor: ask about tokenized stocks on Base." width="100%"></p>

# Quaestor

[![ci](https://github.com/quaestor-agent/quaestor/actions/workflows/ci.yml/badge.svg)](https://github.com/quaestor-agent/quaestor/actions/workflows/ci.yml) [![codeql](https://github.com/quaestor-agent/quaestor/actions/workflows/codeql.yml/badge.svg)](https://github.com/quaestor-agent/quaestor/actions/workflows/codeql.yml)

An AI agent for tokenized stocks on Base. Ask about any of the Tokenized Stocks that Coinbase issues on Base in plain words, and Quaestor first reads what the question needs: the token price and its 24-hour move, the multiplier, the onchain price feed, the token's DEX pools, supply, dividends and splits, and the chain itself. Only then does an AI model write the answer, from those figures alone, and the figures stay beside it with the time each one was read. It does not trade, holds no keys and never asks a wallet to sign a transaction.

- Site: https://quaestor.live
- Ask: https://quaestor.live/ask
- Tokenized Stocks: https://quaestor.live/tokens
- Docs: https://quaestor.live/docs
- Data API: https://quaestor.live/builders
- Token: $QUA on Base. Not out yet. Its address will only be posted on X, on quaestor.live and here
- X: [@quaestor_agent](https://x.com/quaestor_agent)

This repository is the code behind quaestor.live: a Next.js site whose pages are published as plain files, and an API that runs as a Cloudflare Worker with four Durable Objects. The answers are written by a model reached through OpenRouter. Its key is a Worker secret and is never in this repository.

Not financial advice. An independent project, not affiliated with Coinbase or Base.

## How an answer is made

1. The question is matched to the Tokenized Stocks it names, by ticker (`NVDA` or `NVDAc`) or by company, up to six (`lib/match.ts`, `lib/reading.ts`).
2. The reading is gathered: the token list, multipliers, dividends and splits, prices and 24-hour moves, the onchain feeds, DEX pools, supply and the latest block (`lib/data.ts`). With no token named it reads the most traded ones and four rankings of the whole list.
3. The question and the reading go to the model with short standing instructions: use only these figures, say "not read" when one is missing, never predict (`lib/prompt.ts`, `app/api/ask/route.ts`).
4. The answer streams back with the reading beside it (`components/ask`).

A figure that cannot be read reuses its last reading for a short while and then shows as "not read" (`shared` in `lib/data.ts`). Every five minutes the Worker's cron makes the main replies again, so no visitor waits on a cold read (`worker.mjs`, `scheduled`).

## Interfaces

| Path | What it is |
|---|---|
| `/api/tokens` | Every Tokenized Stock: price, 24-hour move, multiplier, DEX pool, supply and listing exchange |
| `/api/tokens/{symbol}` | One token in full, with its onchain feed and any dividend or split on the way |
| `/api/tokens/{symbol}/history` | Its price about every hour for up to three days |
| `/api/pulse` | Latest block, gas, value locked and DEX volume on Base |
| `/api/live` | Tokens, chain and upcoming dividends and splits in one reply, for the pages |
| `/api/ask` | Ask the agent: ten questions every ten minutes per visitor (`lib/rate-limit.ts`) |
| `/api/holdings` | The Tokenized Stocks in a connected wallet |
| `/api/pass`, `/api/watch` | Holder sign-in, alerts and the morning brief. Off until $QUA launches on Base (`lib/qua.ts`) |

The read endpoints need no key. `{symbol}` takes `NVDAc`, `nvdac` or `NVDA` alike.

## Run it

Requires Node 24.

```sh
npm ci
cp .env.example .env.local      # add OPENROUTER_API_KEY, AI_MODEL and AI_FALLBACK_MODEL
npm run dev                     # pages and API together on localhost:3000
npm run check                   # typecheck and lint
```

To publish on Cloudflare, sign wrangler in to your account and run `bash scripts/deploy.sh`. It builds the pages and the API apart, keeps the key file out of the build and stops if a key turns up in it.

| Variable | Used for |
|---|---|
| `OPENROUTER_API_KEY` | Answers. A Worker secret on Cloudflare |
| `AI_MODEL`, `AI_FALLBACK_MODEL` | The model that answers, and the one that steps in when it is busy |
| `BASE_RPC_URL` | A private Base RPC instead of the public one |
| `QUA_ADDRESS` | The $QUA contract on Base. Without it the holder features stay off |

## Checks

There are no automated tests yet. Every push runs the typecheck, the linter and a build of the pages (`.github/workflows/ci.yml`), and CodeQL (`.github/workflows/codeql.yml`). The figures are checked by hand against their sources after each change to `lib/data.ts`.

## More

- [How it fits together](docs/ARCHITECTURE.md)
- [Security and trust model](SECURITY.md)
- [Contributing, and how changes land here](CONTRIBUTING.md)

## License

All rights reserved. No license is granted yet to copy or reuse this code.
