const SGX_URL = "https://api.sgx.com/securities/v1.1/advancers/stocks/20/vl?params=nc%2Cn%2Ctype%2Clt%2Cc%2Cp%2Cv%2Cvl%2Ctrading_time";

export default async function handler(request, response) {
  if (request.method !== "GET") {
    response.setHeader("Allow", "GET");
    return response.status(405).json({ error: "Method not allowed" });
  }

  try {
    const sgxResponse = await fetch(SGX_URL, {
      headers: {
        Accept: "application/json, text/plain, */*",
        Origin: "https://www.sgx.com",
        Referer: "https://www.sgx.com/",
        "User-Agent": "Mozilla/5.0 (compatible; SGXVolumeBoard/1.0)",
      },
    });

    if (!sgxResponse.ok) throw new Error(`SGX returned ${sgxResponse.status}`);
    const payload = await sgxResponse.json();
    const prices = payload?.data?.prices;
    if (!Array.isArray(prices)) throw new Error("Unexpected SGX response");

    const stocks = prices
      .map((item) => ({
        code: item.nc,
        name: item.n,
        last: Number(item.lt) || 0,
        change: Number(item.c) || 0,
        changePercent: Number(item.p) || 0,
        volume: Math.round((Number(item.vl) || 0) * 1000),
        value: Number(item.v) || 0,
        tradingTime: item.trading_time,
      }))
      .sort((a, b) => b.volume - a.volume)
      .slice(0, 20);

    response.setHeader("Cache-Control", "s-maxage=240, stale-while-revalidate=60");
    return response.status(200).json({ stocks, updatedAt: new Date().toISOString() });
  } catch (error) {
    console.error("SGX market data request failed", error);
    return response.status(502).json({ error: "Unable to retrieve SGX market data." });
  }
}
