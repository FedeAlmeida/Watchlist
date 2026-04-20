import { useState, useEffect, useCallback } from 'react';
import WatchlistTable from './components/WatchlistTable.jsx';
import SearchModal from './components/SearchModal.jsx';
import { API_BASE } from './config.js';

const STORAGE_KEY = 'watchlist_symbols_v1';
const REFRESH_MS = 60_000;

function loadSymbols() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
  } catch {
    return [];
  }
}

function saveSymbols(symbols) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(symbols));
}

export default function App() {
  const [symbols, setSymbols] = useState(loadSymbols);
  const [stockData, setStockData] = useState({});
  const [loading, setLoading] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [lastUpdated, setLastUpdated] = useState(null);

  const fetchData = useCallback(async (symbolList) => {
    if (!symbolList.length) {
      setStockData({});
      return;
    }
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/api/stocks?symbols=${symbolList.join(',')}`);
      const data = await res.json();
      const map = {};
      (Array.isArray(data) ? data : []).forEach(item => {
        map[item.symbol] = item;
      });
      setStockData(map);
      setLastUpdated(new Date());
    } catch (err) {
      console.error('Error al cargar datos:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData(symbols);
    const interval = setInterval(() => fetchData(symbols), REFRESH_MS);
    return () => clearInterval(interval);
  }, [symbols, fetchData]);

  const addSymbol = useCallback((symbol) => {
    setSymbols(prev => {
      if (prev.includes(symbol)) return prev;
      const next = [...prev, symbol];
      saveSymbols(next);
      return next;
    });
    setSearchOpen(false);
  }, []);

  const removeSymbol = useCallback((symbol) => {
    setSymbols(prev => {
      const next = prev.filter(s => s !== symbol);
      saveSymbols(next);
      return next;
    });
    setStockData(prev => {
      const next = { ...prev };
      delete next[symbol];
      return next;
    });
  }, []);

  const handleRefresh = () => fetchData(symbols);

  const timeStr = lastUpdated
    ? lastUpdated.toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit', second: '2-digit' })
    : null;

  return (
    <div className="app">
      <header className="app-header">
        <div className="header-left">
          <h1>Watchlist</h1>
          {timeStr && <span className="last-updated">Actualizado {timeStr}</span>}
        </div>
        <div className="header-right">
          <button
            className="btn btn-secondary"
            onClick={handleRefresh}
            disabled={loading || symbols.length === 0}
          >
            {loading ? <span className="spinner" /> : '↻'}
            Actualizar
          </button>
          <button className="btn btn-primary" onClick={() => setSearchOpen(true)}>
            + Agregar
          </button>
        </div>
      </header>

      {loading && symbols.length > 0 && <div className="loading-bar" />}

      {symbols.length === 0 ? (
        <div className="empty-state">
          <p>Tu watchlist está vacía.</p>
          <button className="btn btn-primary btn-large" onClick={() => setSearchOpen(true)}>
            + Agregar primera acción
          </button>
        </div>
      ) : (
        <WatchlistTable
          symbols={symbols}
          stockData={stockData}
          loading={loading}
          onRemove={removeSymbol}
        />
      )}

      {searchOpen && (
        <SearchModal
          onAdd={addSymbol}
          onClose={() => setSearchOpen(false)}
          existingSymbols={symbols}
        />
      )}
    </div>
  );
}
