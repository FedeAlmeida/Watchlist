import express from 'express';
import cors from 'cors';
import yahooFinance from 'yahoo-finance2';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = process.env.PORT || 3001;

// Simple in-memory cache (55s TTL, just under the 60s frontend refresh)
const cache = new Map();
const CACHE_TTL = 55_000;

function getCached(key) {
  const entry = cache.get(key);
  if (!entry) return null;
  if (Date.now() - entry.timestamp > CACHE_TTL) {
    cache.delete(key);
    return null;
  }
  return entry.data;
}

function setCache(key, data) {
  cache.set(key, { data, timestamp: Date.now() });
}

// Allow requests from Vite dev server and Capacitor WebView
app.use(cors({
  origin: [
    'http://localhost:5173',
    'http://localhost',
    'https://localhost',
    'capacitor://localhost',
  ],
}));

// Suppress yahoo-finance2 validation noise
yahooFinance.setGlobalConfig({ validation: { logErrors: false } });

app.get('/api/search', async (req, res) => {
  try {
    const { q } = req.query;
    if (!q || q.trim().length < 1) return res.json([]);

    const cacheKey = `search:${q.trim().toLowerCase()}`;
    const cached = getCached(cacheKey);
    if (cached) return res.json(cached);

    const result = await yahooFinance.search(q.trim(), {
      newsCount: 0,
      quotesCount: 10,
    });

    const quotes = (result.quotes || [])
      .filter(q => ['EQUITY', 'ETF'].includes(q.quoteType))
      .slice(0, 10)
      .map(q => ({
        symbol: q.symbol,
        name: q.shortname || q.longname || q.symbol,
        exchange: q.exchDisp || q.exchange || '',
        type: q.quoteType,
      }));

    setCache(cacheKey, quotes);
    res.json(quotes);
  } catch (err) {
    console.error('Search error:', err.message);
    res.status(500).json({ error: err.message });
  }
});

async function fetchStockMetrics(symbol) {
  const cached = getCached(`stock:${symbol}`);
  if (cached) return cached;

  const fiveYearsAgo = new Date();
  fiveYearsAgo.setFullYear(fiveYearsAgo.getFullYear() - 5);

  const chart = await yahooFinance.chart(symbol, {
    period1: fiveYearsAgo,
    interval: '1d',
  });

  const { meta, quotes } = chart;
  if (!quotes || quotes.length === 0) throw new Error('Sin datos disponibles');

  const validQuotes = quotes.filter(q => q.close != null);
  if (validQuotes.length === 0) throw new Error('Sin datos de cierre');

  const currentPrice = meta.regularMarketPrice;
  const prevClose = meta.chartPreviousClose ?? meta.previousClose;
  const todayReturnPct = prevClose
    ? ((currentPrice - prevClose) / prevClose) * 100
    : null;

  // 5-year high (using daily high candle)
  let maxHighVal = -Infinity;
  let maxDate = null;
  validQuotes.forEach(q => {
    const h = q.high ?? q.close;
    if (h > maxHighVal) {
      maxHighVal = h;
      maxDate = q.date;
    }
  });

  const pctFromHigh = maxHighVal > 0
    ? ((currentPrice - maxHighVal) / maxHighVal) * 100
    : null;

  const monthsSinceHigh = maxDate
    ? Math.floor((Date.now() - new Date(maxDate).getTime()) / (1000 * 60 * 60 * 24 * 30.44))
    : null;

  // Period returns (approximate trading days)
  const n = validQuotes.length;
  const weekReturn = n >= 6
    ? ((currentPrice - validQuotes[n - 6].close) / validQuotes[n - 6].close) * 100
    : null;
  const monthReturn = n >= 22
    ? ((currentPrice - validQuotes[n - 22].close) / validQuotes[n - 22].close) * 100
    : null;
  const yearReturn = n >= 253
    ? ((currentPrice - validQuotes[n - 253].close) / validQuotes[n - 253].close) * 100
    : null;

  // 200-day MA
  let pctFromMa200 = null;
  if (n >= 200) {
    const last200 = validQuotes.slice(-200);
    const ma200 = last200.reduce((sum, q) => sum + q.close, 0) / 200;
    pctFromMa200 = ((currentPrice - ma200) / ma200) * 100;
  }

  const result = {
    symbol,
    name: meta.shortName || meta.longName || symbol,
    currentPrice,
    currency: meta.currency || 'USD',
    todayReturnPct,
    pctFromHigh,
    monthsSinceHigh,
    weekReturn,
    monthReturn,
    yearReturn,
    pctFromMa200,
    updatedAt: Date.now(),
  };

  setCache(`stock:${symbol}`, result);
  return result;
}

app.get('/api/stocks', async (req, res) => {
  try {
    const { symbols } = req.query;
    if (!symbols) return res.json([]);

    const symbolList = symbols.split(',').map(s => s.trim()).filter(Boolean);
    if (symbolList.length === 0) return res.json([]);

    const results = await Promise.all(
      symbolList.map(async (symbol) => {
        try {
          return await fetchStockMetrics(symbol);
        } catch (err) {
          console.error(`Error fetching ${symbol}:`, err.message);
          return { symbol, error: err.message, updatedAt: Date.now() };
        }
      })
    );

    res.json(results);
  } catch (err) {
    console.error('Stocks error:', err.message);
    res.status(500).json({ error: err.message });
  }
});

// Serve static files in production
if (process.env.NODE_ENV === 'production') {
  app.use(express.static(path.join(__dirname, 'dist')));
  app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, 'dist', 'index.html'));
  });
}

app.listen(PORT, () => {
  console.log(`Watchlist server corriendo en http://localhost:${PORT}`);
});
