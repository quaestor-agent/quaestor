/**
 * Which kind of business each Stock Token follows, for the filter on the Stock Tokens page.
 * Written by hand on December 18, 2026. A token listed later shows under "Other" until it is added here.
 */
const groups = {
  Semiconductors:
    "NVDA INTC SNDK MU AVGO MRVL AMD UMC SKHY TSM CBRS LRCX QCOM CRDO KLAC ON NVTS AMAT AXTI ALAB TER AMKR TSEM MXL AMBA AEHR ONTO ASML MTSI MPWR SIMO POET",
  Software:
    "ANT ORCL MSFT SHOP PLTR NOW PATH SOUN CRM FIG CRWD IBM CTSH PANW NAVN DDOG ZETA ADBE SNOW NET FTNT APP INTU DOCN WDAY ZM TEAM MDB ZS INOD FICO TTD BB",
  "Hardware and networking": "AAPL CSCO SMCI HPE ANET GLW DELL LITE CIEN COHR AAOI WDC P PENG JBL CLS OUST VICR AEIS",
  "AI cloud": "CRWV NBIS APLD WYFI IREN",
  "Internet and media": "GOOGL META NFLX SNAP AMC DIS RBLX DJT RDDT SPOT TTWO",
  Consumer:
    "AMZN TSLA F RIVN CCL CMG UBER DASH KO PEP MNST CELH COST ELF SBUX MCD DPZ LULU KSS GME CVNA HAS SONY DKNG BABA",
  Financials: "NU SOFI JPM V PYPL FISV FUTU BULL",
  Crypto: "BMNR MSTR COIN GLXY CRCL CLSK WULF",
  Health: "PFE MRNA JNJ LLY UNH HIMS CLOV IBRX SLS ABCL TEM",
  "Energy and power": "TE XOM PR SMR OKLO NNE BE FLNC RUN VST CEG GEV",
  "Space and defense": "SPCX RKLB ASTS SATS VSAT PL LUNR RDW FLY KTOS AVAV LMT LHX HII BA RCAT AXON JOBY HWM",
  Industrials: "UPS GE VRT PWR FIX POWL MOD USAR AUR",
  Quantum: "IONQ RGTI QBTS QUBT XNDU INFQ",
  Funds: "SPY QQQ SOXX SGOV SCHD GDX EWY SLV XLK SMH BND INDA EWT GLD SHY VTI USO SPMO TTEQ",
} as const;

export type Sector = keyof typeof groups | "Other";

export const SECTORS = [...(Object.keys(groups) as (keyof typeof groups)[]), "Other"] as Sector[];

const bySymbol = new Map<string, Sector>(
  Object.entries(groups).flatMap(([sector, symbols]) => symbols.split(" ").map((symbol) => [symbol, sector as Sector])),
);

export function sectorOf(symbol: string): Sector {
  return bySymbol.get(symbol) ?? "Other";
}
