export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const q = searchParams.get("q");
  if (!q) return Response.json({ error: "Missing q" }, { status: 400 });
  const apiKey = process.env.FINNHUB_API_KEY;
  if (!apiKey) return Response.json({ error: "FINNHUB_API_KEY not set" }, { status: 500 });
  try {
    const res = await fetch(`https://finnhub.io/api/v1/search?q=${encodeURIComponent(q)}&token=${apiKey}`);
    const data = await res.json();
    const results = (data.result || []).slice(0, 8).map(r => ({ symbol: r.displaySymbol || r.symbol, name: r.description, type: r.type }));
    return Response.json({ results });
  } catch (e) { return Response.json({ error: e.message }, { status: 500 }); }
}
