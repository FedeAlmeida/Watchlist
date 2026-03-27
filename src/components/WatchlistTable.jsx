function fmtPrice(price, currency) {
  if (price == null || isNaN(price)) return '—';
  const symbol = currency === 'USD' ? '$' : currency === 'EUR' ? '€' : `${currency} `;
  return symbol + price.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function PctCell({ value }) {
  if (value == null || isNaN(value)) {
    return <td className="cell-neutral">—</td>;
  }
  const cls = value >= 0 ? 'cell-pos' : 'cell-neg';
  const sign = value >= 0 ? '+' : '';
  return <td className={cls}>{sign}{value.toFixed(2)}%</td>;
}

const COLUMNS = [
  { key: 'symbol',         label: 'Ticker',         align: 'left'  },
  { key: 'name',           label: 'Nombre',         align: 'left'  },
  { key: 'currentPrice',   label: 'Precio',         align: 'right' },
  { key: 'todayReturnPct', label: 'Hoy',            align: 'right', title: 'Rendimiento del día vs. cierre anterior' },
  { key: 'pctFromHigh',    label: 'Desde Máx',      align: 'right', title: '% de caída desde el máximo de los últimos 5 años' },
  { key: 'monthsSinceHigh',label: 'Meses Máx',      align: 'right', title: 'Meses transcurridos desde el máximo de los últimos 5 años' },
  { key: 'weekReturn',     label: '1 Semana',        align: 'right', title: 'Rendimiento de la última semana (~5 ruedas)' },
  { key: 'monthReturn',    label: '1 Mes',           align: 'right', title: 'Rendimiento del último mes (~21 ruedas)' },
  { key: 'yearReturn',     label: '1 Año',           align: 'right', title: 'Rendimiento del último año (~252 ruedas)' },
  { key: 'pctFromMa200',   label: 'vs MA200',        align: 'right', title: '% de distancia respecto a la media de 200 ruedas diarias' },
];

export default function WatchlistTable({ symbols, stockData, loading, onRemove }) {
  return (
    <div className="table-wrapper">
      <table className="watchlist-table">
        <thead>
          <tr>
            {COLUMNS.map(col => (
              <th
                key={col.key}
                className={col.align === 'left' ? 'align-left' : ''}
                title={col.title || ''}
              >
                {col.label}
              </th>
            ))}
            <th className="col-action" />
          </tr>
        </thead>
        <tbody>
          {symbols.map(symbol => {
            const d = stockData[symbol];

            if (!d) {
              return (
                <tr key={symbol}>
                  <td className="cell-symbol">{symbol}</td>
                  <td colSpan={COLUMNS.length - 1} className="cell-loading">
                    {loading ? 'Cargando…' : '—'}
                  </td>
                  <td className="col-action">
                    <button className="btn-remove" onClick={() => onRemove(symbol)} title="Quitar">×</button>
                  </td>
                </tr>
              );
            }

            if (d.error) {
              return (
                <tr key={symbol}>
                  <td className="cell-symbol">{symbol}</td>
                  <td colSpan={COLUMNS.length - 1} className="cell-error">
                    Error: {d.error}
                  </td>
                  <td className="col-action">
                    <button className="btn-remove" onClick={() => onRemove(symbol)} title="Quitar">×</button>
                  </td>
                </tr>
              );
            }

            return (
              <tr key={symbol}>
                <td className="cell-symbol">{symbol}</td>
                <td className="cell-name" title={d.name}>{d.name}</td>
                <td className="cell-price">{fmtPrice(d.currentPrice, d.currency)}</td>
                <PctCell value={d.todayReturnPct} />
                <PctCell value={d.pctFromHigh} />
                <td className="cell-neutral">
                  {d.monthsSinceHigh != null ? d.monthsSinceHigh : '—'}
                </td>
                <PctCell value={d.weekReturn} />
                <PctCell value={d.monthReturn} />
                <PctCell value={d.yearReturn} />
                <PctCell value={d.pctFromMa200} />
                <td className="col-action">
                  <button className="btn-remove" onClick={() => onRemove(symbol)} title="Quitar">×</button>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
