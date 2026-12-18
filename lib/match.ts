/**
 * Tickers that are also everyday words in English or Indonesian. These only
 * count when written as a ticker: in capitals, or with a $ in front.
 */
const WORDS = new Set(
  (
    "app be fix net on now pr path team run snow cost dash snap elf bull fig fly te ba bb f v p ge ko nu " +
    "cat mod low all key sats peng ccl on pl amba aur apld dis form open hims tem ter soun smr ms up " +
    "has onto spot shop coin shy poet oust lite"
  ).split(" "),
);

const COMPANY_NOISE =
  /\b(inc|corp|corporation|company|holdings?|group|platforms|technology|technologies|systems|etf|fund|trust|class [a-z]|common stock|pbc|nv|limited|llc|the|american depositary shares|international|entertainment)\b\.?/gi;

/** "Meta Platforms" is found as "meta", "Strategy Inc." as "strategy". */
export function companyKey(name: string): string {
  return name
    .replace(COMPANY_NOISE, " ")
    .replace(/[^\p{L}\p{N}& ]/gu, " ")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

/** Company names that are also ordinary words and would match by accident. */
const COMMON_NAMES = new Set(["strategy", "circle", "block", "snap", "target", "ford motor", "monster", "visa"]);

/** Names people use that differ from the one on the token. */
const ALIASES: Record<string, string> = {
  google: "GOOGL",
  facebook: "META",
  instagram: "META",
  spacex: "SPCX",
  microstrategy: "MSTR",
  nasdaq: "QQQ",
  "s&p 500": "SPY",
};

type Named = { symbol: string; name: string };

/** Symbols named in `text`, in the order they appear. */
export function findSymbols(text: string, tokens: readonly Named[]): string[] {
  const found = new Map<string, number>();
  const add = (symbol: string, index: number) => {
    const before = found.get(symbol);
    if (before === undefined || index < before) found.set(symbol, index);
  };

  const bySymbol = new Set(tokens.map((token) => token.symbol));
  const hasLowercase = /\p{Ll}/u.test(text);
  for (const match of text.matchAll(/(\$?)\b([A-Za-z]{1,6})\b/g)) {
    const [, dollar, word] = match;
    const symbol = word.toUpperCase();
    if (!bySymbol.has(symbol)) continue;
    const written = word === symbol && hasLowercase && word.length > 1;
    const unmistakable = word.length >= 3 && !WORDS.has(word.toLowerCase());
    if (dollar || written || unmistakable) add(symbol, match.index);
  }

  const lower = text.toLowerCase();
  for (const token of tokens) {
    const key = companyKey(token.name);
    if (key.length < 4) continue;
    const index = lower.search(new RegExp(`(?<![\\p{L}\\p{N}])${escapeRegExp(key)}(?![\\p{L}\\p{N}])`, "u"));
    if (index < 0) continue;
    const capitalized = text[index] !== lower[index];
    if (!COMMON_NAMES.has(key) || capitalized) add(token.symbol, index);
  }

  for (const [alias, symbol] of Object.entries(ALIASES)) {
    const index = lower.indexOf(alias);
    if (index >= 0 && bySymbol.has(symbol)) add(symbol, index);
  }

  return [...found].sort((a, b) => a[1] - b[1]).map(([symbol]) => symbol);
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
