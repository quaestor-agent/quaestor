# Security

Please report privately, not in a public issue: send a DM to [@quaestor_agent](https://x.com/quaestor_agent) on X and ask for a private channel. Do not put the details in the first message.

**In scope**

- Reading a Worker secret, such as the OpenRouter key.
- Getting around the question limit at scale.
- Passing as a $QUA holder without the wallet, once holder features are on.
- Sending alerts to someone else's browser, or reading theirs.
- Making the site show a figure it did not read, or an answer built on figures it did not read.

**Out of scope:** the outside services the site reads, rate limits on the public read endpoints, and scanner output with no working proof.

## Audit status

No third party has audited this code. What there is: a typecheck, the linter and CodeQL on every push, and the limits described here.

## Trust model

**Wallets.** Connecting shares the wallet's address and nothing else. Balances are read from Base. The site never asks a wallet to approve a token or send a transaction, and holds no keys.

**Holder sign-in** ([`lib/sign-in.ts`](lib/sign-in.ts), [`lib/pass.ts`](lib/pass.ts)). A wallet signs a text that names the site, the wallet and the time. It lasts seven days, moves nothing, and the $QUA balance is read from the chain each time. Anyone who gets hold of a signed pass can use that holder's limits until it runs out. Off until $QUA launches on Base.

**Answers** ([`lib/prompt.ts`](lib/prompt.ts)). The model is sent the question, the figures just read, up to eight earlier questions, and the wallet's Tokenized Stocks when one is connected. It is told to use only those figures and to say "not read" when one is missing. It can still misread a figure, which is why the figures are shown beside every answer.

**Alerts** ([`lib/push.ts`](lib/push.ts), [`lib/watch-book.ts`](lib/watch-book.ts)). They are signed with a key the Worker makes for itself and keeps in its own storage. A browser's address and keys are kept for its alerts, and go when the holder deletes them on the Alerts and brief page.

**Keys the Worker holds.** All are Worker secrets, never in this repository.

| Secret | What it could do if it leaked |
|---|---|
| `OPENROUTER_API_KEY` | Spend OpenRouter credit, up to the credit limit set on the key |
