/*
 * Where the share behind each Stock Token is listed. Taken from the Nasdaq Trader symbol directory
 * (nasdaqlisted.txt and otherlisted.txt) on December 16, 2026, and compared by company name.
 * EchoStar now trades as ECHO, also on Nasdaq; its Stock Token is still called SATS.
 * A token that is not in here gets no label.
 */
const LISTED = {
  Nasdaq:
    "AAOI AAPL ABCL ADBE AEHR AEIS ALAB AMAT AMBA AMD AMKR AMZN ANT APLD APP ASML ASTS AUR AVAV AVGO AXON " +
    "AXTI BND BULL CBRS CEG CELH CLOV CLSK COIN COST CRDO CRWD CRWV CSCO CTSH DASH DDOG DJT DKNG DPZ FISV " +
    "FLNC FLY FTNT FUTU GLXY GOOGL HAS IBRX INOD INTC INTU IREN KLAC KTOS LITE LRCX LULU LUNR MDB META " +
    "MNST MPWR MRNA MRVL MSFT MSTR MTSI MU MXL NAVN NBIS NFLX NNE NVDA NVTS ON OUST PANW PENG PEP PLTR " +
    "POET POWL PYPL QBTS QCOM QQQ QUBT RCAT RGTI RIVN RKLB RUN SATS SBUX SHOP SHY SIMO SKHY SLS SMCI SMH " +
    "SNDK SOFI SOUN SOXX SPCX TEAM TEM TER TSEM TSLA TTD TTEQ TTWO USAR VICR VSAT WDAY WDC WULF WYFI XNDU " +
    "ZM ZS",
  NYSE:
    "AMC ANET BA BABA BB BE BMNR CCL CIEN CLS CMG COHR CRCL CRM CVNA DELL DIS DOCN ELF F FICO FIG FIX GE " +
    "GEV GLW GME HII HIMS HPE HWM IBM INFQ IONQ JBL JNJ JOBY JPM KO KSS LHX LLY LMT MCD MOD NET NOW NU " +
    "OKLO ONTO ORCL P PATH PFE PL PR PWR RBLX RDDT RDW SGOV SMR SNAP SNOW SONY SPOT TE TSM UBER UMC UNH " +
    "UPS V VRT VST XOM ZETA",
  "NYSE Arca":
    "EWT EWY GDX GLD SCHD SLV SPMO SPY USO VTI XLK",
  "Cboe BZX":
    "INDA",
};

const exchanges = new Map(
  Object.entries(LISTED).flatMap(([exchange, symbols]) => symbols.split(" ").map((symbol) => [symbol, exchange] as const)),
);

/** The exchange the underlying share is listed on, or null if that is not known here. */
export const exchangeOf = (symbol: string) => exchanges.get(symbol) ?? null;
