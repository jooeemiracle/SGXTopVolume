# SGX Volume Board

A responsive dashboard showing the top 20 SGX-listed stocks by trading volume. Data is sourced from SGX and refreshed in the browser every five minutes.

## Deploy

The project is ready for [Vercel](https://vercel.com): import this repository and deploy with the default settings. The serverless function in `api/volume.js` proxies SGX data so no API key or browser CORS workaround is needed.

## Local development

Install the Vercel CLI, then run:

```bash
vercel dev
```

Open `http://localhost:3000`. A plain static server can render the interface, but the live `/api/volume` endpoint requires the Vercel runtime.

## Data notes

- Refresh interval: 5 minutes
- Ranking: cumulative traded volume, descending
- Volume returned by SGX is normalised from thousands to shares
- Market data may be delayed and is provided for informational purposes only
