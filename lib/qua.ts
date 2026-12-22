/*
 * What holding $QUA opens up. The address is shown on the $QUA page. With `on` true as well, the wallet menu offers
 * a sign-in, the agent follows the levels below, and the pages that speak about signing say so.
 */

/** What one visitor may ask. */
export type Limits = {
  /** Every ten minutes. */
  questions: number;
  /** Tokenized Stocks in one question. */
  tokens: number;
  /** Earlier questions the agent is told about. */
  remembers: number;
};

export const FREE: Limits = { questions: 10, tokens: 6, remembers: 8 };

export const qua: {
  on: boolean;
  address: `0x${string}` | null;
  /** From the smallest balance to the largest. */
  levels: (Limits & { hold: number })[];
} = {
  on: true,
  // Without an address the holder features stay off: the pages say they open at launch.
  // Kept out of the repository: QUA_ADDRESS in .env. The $QUA page and its docs show it.
  address: (process.env.QUA_ADDRESS as `0x${string}` | undefined) || null,
  // About 0.01%, 0.05% and 0.2% of the supply.
  levels: [
    { hold: 100_000, questions: 20, tokens: 40, remembers: 16 },
    { hold: 500_000, questions: 35, tokens: 40, remembers: 16 },
    { hold: 2_000_000, questions: 50, tokens: 40, remembers: 16 },
  ],
};

export const MOST: Limits = {
  questions: Math.max(FREE.questions, ...qua.levels.map((level) => level.questions)),
  tokens: Math.max(FREE.tokens, ...qua.levels.map((level) => level.tokens)),
  remembers: Math.max(FREE.remembers, ...qua.levels.map((level) => level.remembers)),
};

/** The place in `levels` a balance reaches, or null below the first. */
export function levelOf(balance: number): number | null {
  const reached = qua.levels.filter((level) => balance >= level.hold).length;
  return reached ? reached - 1 : null;
}

/** A message only the owner of a wallet can have signed. Sent along with every question. */
export type Pass = { message: string; signature: `0x${string}` };
export const PASS_DAYS = 7;

/** What the server found for a pass. */
export type Holder = { balance: number; level: number | null };
