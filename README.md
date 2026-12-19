<a href="https://quaestor.live"><img src="public/og.png" alt="Quaestor. Ask about Stock Tokens on Robinhood Chain." width="100%"></a>

# Quaestor

An AI agent for tokenized stocks on Robinhood Chain. It reads the live figures first. Then it answers.

**[quaestor.live](https://quaestor.live)** &nbsp;·&nbsp; **[Docs](https://quaestor.live/docs)** &nbsp;·&nbsp; **[Whitepaper](https://quaestor.live/whitepaper)** &nbsp;·&nbsp; **[X](https://x.com/quaestor_agent)**

## What it does

Ask about any Stock Token on Robinhood Chain in plain words. Before a word is written Quaestor reads what the question needs: the share's live quote, the onchain price, supply, dividends and splits, and the chain itself. The answer may only use those figures. They sit beside it so you can check every number.

- **Ask AI** — one token, a few side by side or the whole chain
- **Stock Tokens** — every token with its price, spread, supply and listing exchange
- **Wallet** — connect to ask about what you hold. Nothing to approve and nothing to send.
- **Data API** — the same live figures as plain JSON with no key

## How an answer is made

1. The question is matched to the Stock Tokens it names.
2. The server reads their live figures into one reading.
3. The reading reaches the page first.
4. The agent answers from that reading alone and says so when a figure is missing.

## Built with

Next.js 16 · React 19 · Tailwind CSS 4 · shadcn/ui · viem · Cloudflare Workers and Durable Objects · OpenRouter

## Run it

```bash
npm install
cp .env.example .env.local   # fill in OPENROUTER_API_KEY and AI_MODEL
npm run dev
```

Then open http://localhost:3000. Without a key everything works except the written answer. The figures are still read and shown.

## Project layout

| Path | What it holds |
| --- | --- |
| `app/(site)` | The pages: home, Ask AI, Stock Tokens, How it works, Safety, Whitepaper and $QUA |
| `app/docs` | The Docs |
| `app/api` | The live data and the agent |
| `lib/data.ts` | Reads prices, supply, price feeds, dividends and chain activity |
| `lib/reading.ts` | Picks the figures one question needs |
| `lib/prompt.ts` | The rules the agent answers by |
| `lib/qua.ts` | What holding $QUA opens up. The address comes from `QUA_ADDRESS`. `on: false` turns the holder features off |
| `lib/watch-round.ts` | Decides every five minutes what a holder is told, and makes the morning brief |
| `lib/push.ts` | Seals the messages and hands them to the browser's own service |
| `components` | The interface and the moving art |
| `worker.mjs` | Runs the API on Cloudflare, shares replies between visitors, counts questions and keeps the alerts |

## Data API

```bash
curl https://quaestor.live/api/tokens        # every Stock Token
curl https://quaestor.live/api/tokens/NVDA   # one token in full
curl https://quaestor.live/api/pulse         # the chain right now
```

No key and no sign-up. More on the [Builders](https://quaestor.live/builders) page. Where each figure comes from is in [Data sources](https://quaestor.live/docs/data-sources).

## Deploy

The pages are plain files that stay open even when the API is busy. Only `/api/` runs on a Worker. `bash scripts/deploy.sh` builds both and publishes them. Keys are stored at Cloudflare as secrets and never go into the build.

## Safety

Quaestor never asks you to approve a token, send a transaction or share a seed phrase.

Our token is $QUA on Robinhood Chain. Its contract address is not listed here right now. Ask on [X](https://x.com/quaestor_agent) before you trust an address sold as $QUA.

## Logos

Company logos are trademarks of their owners and are used only to identify each company.

---

Not financial advice. An independent project, not affiliated with Robinhood.

© 2026 Quaestor. All rights reserved.
