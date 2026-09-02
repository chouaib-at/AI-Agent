import { useState } from "react";
import "./App.css";

const API_BASE = import.meta.env.VITE_API_BASE || "http://localhost:4000";

export default function App() {
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [data, setData] = useState(null);

  async function runScan(e) {
    e.preventDefault();
    if (!query.trim()) return;
    setLoading(true);
    setError(null);
    setData(null);
    try {
      const res = await fetch(`${API_BASE}/api/scan?query=${encodeURIComponent(query)}`);
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Scan failed");
      setData(json);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="app">
      <header>
        <h1>Vinted Flip Scanner</h1>
        <p className="subtitle">
          Search a product, scan Vinted listings, and see estimated profit if resold via Marktplaats.
        </p>
      </header>

      <form className="search-bar" onSubmit={runScan}>
        <input
          type="text"
          placeholder="e.g. iPad Air, Samsung Galaxy Tab..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <button type="submit" disabled={loading}>
          {loading ? "Scanning..." : "Scan"}
        </button>
      </form>

      {error && <div className="error">{error}</div>}

      {data && (
        <>
          <div className="summary">
            {data.count} listing{data.count === 1 ? "" : "s"} found for "{data.query}"
            {data.resaleSource?.unavailable && (
              <span className="warn"> — resale estimate unavailable: {data.resaleSource.reason}</span>
            )}
          </div>

          <table>
            <thead>
              <tr>
                <th>Item</th>
                <th>Buy price</th>
                <th>Buyer fee</th>
                <th>Shipping</th>
                <th>Total cost</th>
                <th>Resale (median)</th>
                <th>Profit</th>
                <th>Margin</th>
              </tr>
            </thead>
            <tbody>
              {data.results.map((item) => (
                <tr key={item.id} className={item.profit > 0 ? "profitable" : item.profit < 0 ? "loss" : ""}>
                  <td>
                    <a href={item.url} target="_blank" rel="noreferrer">
                      {item.title}
                    </a>
                  </td>
                  <td>€{item.cost.itemPrice.toFixed(2)}</td>
                  <td>€{item.cost.buyerFee.toFixed(2)}</td>
                  <td>€{item.cost.shipping.toFixed(2)}</td>
                  <td>€{item.cost.totalCost.toFixed(2)}</td>
                  <td>{item.resaleEstimate ? `€${item.resaleEstimate.median.toFixed(2)}` : "—"}</td>
                  <td>{item.profit !== null ? `€${item.profit.toFixed(2)}` : "—"}</td>
                  <td>{item.marginPct !== null ? `${item.marginPct.toFixed(0)}%` : "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}
    </div>
  );
}
