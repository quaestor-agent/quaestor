/**
 * Which kind of business each Tokenized Stock follows, for the filter on the Tokenized Stocks page.
 * Written by hand on December 18, 2026, and for Coinbase's Tokenized Stocks on Base on December 21, 2026.
 * A token listed later shows under "Other" until it is added here.
 */
const groups = {
  Semiconductors:
    "NVDA INTC SNDK MU AVGO MRVL AMD UMC SKHY TSM CBRS LRCX QCOM CRDO KLAC ON NVTS AMAT AXTI ALAB TER AMKR TSEM MXL AMBA AEHR ONTO ASML MTSI MPWR SIMO POET ADI WOLF ARM",
  Software:
    "ANT ORCL MSFT SHOP PLTR NOW PATH SOUN CRM FIG CRWD IBM CTSH PANW NAVN DDOG ZETA ADBE SNOW NET FTNT APP INTU DOCN WDAY ZM TEAM MDB ZS INOD FICO TTD BB OKTA AI U GTLB SAP INFY IT",
  "Hardware and networking": "AAPL CSCO SMCI HPE ANET GLW DELL LITE CIEN COHR AAOI WDC P PENG JBL CLS OUST VICR AEIS HPQ NOK ZBRA HSAI",
  "AI cloud": "CRWV NBIS APLD WYFI IREN",
  "Internet and media": "GOOGL META NFLX SNAP AMC DIS RBLX DJT RDDT SPOT TTWO CMCSA SE PDD BILI BIDU DUOL RUM",
  Consumer:
    "AMZN TSLA F RIVN CCL CMG UBER DASH KO PEP MNST CELH COST ELF SBUX MCD DPZ LULU KSS GME CVNA HAS SONY DKNG BABA FUN PLNT SMPL ANF STZ CAVA BROS HOG BOOT CROX WEN ULTA DNUT YUM AEO YETI PZZA EAT UAA WW PTON CHWY SG WOOF GAP TGT TAP FIZZ CAKE VVV BUD UL PM NIO LI LYFT AAL LUV W SWBI HTZ WRD",
  Financials: "NU SOFI JPM V PYPL FISV FUTU BULL RKT SAN BRK.B HOOD UPST AFRM BAC FIGR COMP OPEN",
  Crypto: "BMNR MSTR COIN GLXY CRCL CLSK WULF CORZ IBIT SBET PURR CIFR HUT MARA RIOT",
  Health: "PFE MRNA JNJ LLY UNH HIMS CLOV IBRX SLS ABCL TEM MRK ISRG AMGN RXRX NTLA REGN BIIB NVO SRPT VKTX GILD NVAX VRTX",
  "Energy and power": "TE XOM PR SMR OKLO NNE BE FLNC RUN VST CEG GEV ENPH FSLR PLUG COP QS PUMP",
  "Space and defense": "SPCX RKLB ASTS SATS VSAT PL LUNR RDW FLY KTOS AVAV LMT LHX HII BA RCAT AXON JOBY HWM VOYG KRMN ACHR RTX",
  Industrials: "UPS GE VRT PWR FIX POWL MOD USAR AUR QXO ROK MP NEM TKR NDSN BALL CLF EMR KODK HYMC VALE",
  Quantum: "IONQ RGTI QBTS QUBT XNDU INFQ QNT",
  Funds: "SPY QQQ SOXX SGOV SCHD GDX EWY SLV XLK SMH BND INDA EWT GLD SHY VTI USO SPMO TTEQ IEFA IAU IQQ ARTY TLT IEMG IVV",
} as const;

export type Sector = keyof typeof groups | "Other";

export const SECTORS = [...(Object.keys(groups) as (keyof typeof groups)[]), "Other"] as Sector[];

const bySymbol = new Map<string, Sector>(
  Object.entries(groups).flatMap(([sector, symbols]) => symbols.split(" ").map((symbol) => [symbol, sector as Sector])),
);

export function sectorOf(symbol: string): Sector {
  return bySymbol.get(symbol.replace(/c$/, "")) ?? "Other";
}
