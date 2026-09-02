const express = require("express");
const cors = require("cors");

const { searchVinted } = require("./vinted");
const { calculateLandedCost } = require("./costCalculator");
const { estimateResaleValue } = require("./marktplaats");

const app = express();
app.use(cors());
app.use(express.json());

const PORT = process.env.PORT || 4000;

app.get("/api/health", (_req, res) => res.json({ ok: true }));

/**
 * GET /api/scan?query=tablet
 *
 * Scans Vinted for the given query, and for each listing estimates the
 * landed cost (item + buyer fee + shipping) and compares it against the
 * Marktplaats resale estimate to compute potential profit.
 */
app.get("/api/scan", async (req, res) => {
  const query = (req.query.query || "").trim();
  if (!query) {
    return res.status(400).json({ error: "Missing required query param: query" });
  }

  let listings;
  try {
    listings = await searchVinted(query);
  } catch (err) {
    return res.status(502).json({ error: err.message });
  }

  const resale = await estimateResaleValue(query).catch(() => ({ available: false }));

  const results = listings.map((item) => {
    const cost = calculateLandedCost(item);
    let profit = null;
    let marginPct = null;
    if (resale.available) {
      profit = round2(resale.median - cost.totalCost);
      marginPct = round2((profit / cost.totalCost) * 100);
    }
    return {
      ...item,
      cost,
      resaleEstimate: resale.available
        ? { median: resale.median, average: resale.average, sampleSize: resale.sampleSize }
        : null,
      profit,
      marginPct,
    };
  });

  results.sort((a, b) => (b.profit ?? -Infinity) - (a.profit ?? -Infinity));

  res.json({
    query,
    resaleSource: resale.available
      ? { source: "marktplaats", sampleSize: resale.sampleSize }
      : { source: "marktplaats", unavailable: true, reason: resale.reason },
    count: results.length,
    results,
  });
});

function round2(n) {
  return Math.round(n * 100) / 100;
}

app.listen(PORT, () => {
  console.log(`Vinted scan server listening on http://localhost:${PORT}`);
});
