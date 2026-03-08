export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const symbols = searchParams.get("symbols");
  if (!symbols) return Response.json({ error: "Missing symbols" }, { status: 400 });
  const apiKey = process.env.FINNHUB_API_KEY;
  if (!apiKey) return Response.json({ error: "FINNHUB_API_KEY not set" }, { status: 500 });
  const tickers = symbols.split(",").map(s => s.trim()).filter(Boolean);
  const results = {};
  await Promise.allSettled(tickers.map(async (sym) => {
    try {
      const res = await fetch(`https://finnhub.io/api/v1/quote?symbol=${encodeURIComponent(sym)}&token=${apiKey}`);
      const d = await res.json();
      if (d && typeof d.c === "number" && d.c > 0) { results[sym] = { price: d.c, change: d.d, changePct: d.dp, high: d.h, low: d.l, open: d.o, prevClose: d.pc }; }
      else { results[sym] = { error: "No data" }; }
    } catch (e) { results[sym] = { error: e.message }; }
  }));
  return Response.json({ quotes: results, t: Date.now() });
}
