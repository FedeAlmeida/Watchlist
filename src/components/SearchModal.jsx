import { useState, useEffect, useRef } from 'react';
import { API_BASE } from '../config.js';

export default function SearchModal({ onAdd, onClose, existingSymbols }) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [status, setStatus] = useState('idle'); // idle | searching | empty | error
  const inputRef = useRef(null);
  const debounceRef = useRef(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  useEffect(() => {
    clearTimeout(debounceRef.current);
    const q = query.trim();
    if (!q) {
      setResults([]);
      setStatus('idle');
      return;
    }
    setStatus('searching');
    debounceRef.current = setTimeout(async () => {
      try {
        const res = await fetch(`${API_BASE}/api/search?q=${encodeURIComponent(q)}`);
        const data = await res.json();
        setResults(Array.isArray(data) ? data : []);
        setStatus(data.length === 0 ? 'empty' : 'idle');
      } catch {
        setStatus('error');
      }
    }, 300);

    return () => clearTimeout(debounceRef.current);
  }, [query]);

  const handleOverlayClick = (e) => {
    if (e.target === e.currentTarget) onClose();
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Escape') onClose();
  };

  return (
    <div className="modal-overlay" onClick={handleOverlayClick} onKeyDown={handleKeyDown}>
      <div className="modal" role="dialog" aria-modal="true" aria-label="Buscar acción">
        <div className="modal-header">
          <h2>Buscar acción</h2>
          <button className="btn-modal-close" onClick={onClose} aria-label="Cerrar">×</button>
        </div>

        <div className="modal-body">
          <input
            ref={inputRef}
            className="search-input"
            type="text"
            placeholder="Ticker o nombre (ej: AAPL, Apple, MELI…)"
            value={query}
            onChange={e => setQuery(e.target.value)}
            autoComplete="off"
            spellCheck={false}
          />

          <div className="search-results">
            {status === 'searching' && (
              <div className="search-status">Buscando…</div>
            )}
            {status === 'empty' && (
              <div className="search-status">Sin resultados para "{query}"</div>
            )}
            {status === 'error' && (
              <div className="search-status" style={{ color: 'var(--red)' }}>
                Error al buscar. Reintentá.
              </div>
            )}

            {results.map(r => {
              const isAdded = existingSymbols.includes(r.symbol);
              return (
                <div
                  key={r.symbol}
                  className={`search-result${isAdded ? ' already-added' : ''}`}
                  onClick={() => !isAdded && onAdd(r.symbol)}
                  role="button"
                  tabIndex={isAdded ? -1 : 0}
                  onKeyDown={e => e.key === 'Enter' && !isAdded && onAdd(r.symbol)}
                >
                  <div className="result-left">
                    <span className="result-symbol">{r.symbol}</span>
                    <span className="result-name">{r.name}</span>
                  </div>
                  <div className="result-right">
                    {r.exchange && <span className="result-exchange">{r.exchange}</span>}
                    {isAdded && <span className="result-badge">Ya agregada</span>}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
