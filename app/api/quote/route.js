export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const symbol = searchParams.get("symbol");
  if (!symbol) return Response.json({ error: "Missing symbol" }, { status: 400 });
  const apiKey = process.env.FINNHUB_API_KEY;
  if (!apiKey) return Response.json({ error: "FINNHUB_API_KEY not set" }, { status: 500 });
  try {
    const res = await fetch(`https://finnhub.io/api/v1/quote?symbol=${encodeURIComponent(symbol)}&token=${apiKey}`);
    const data = await res.json();
    if (data.error) return Response.json({ error: data.error }, { status: 400 });
    return Response.json({ symbol, price: data.c, change: data.d, changePct: data.dp, high: data.h, low: data.l, open: data.o, prevClose: data.pc, t: Date.now() });
  } catch (e) { return Response.json({ error: e.message }, { status: 500 }); }
}
