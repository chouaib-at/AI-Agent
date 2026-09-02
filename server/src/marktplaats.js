const axios = require("axios");

/**
 * Estimates resale value on Marktplaats for a given search query by fetching
 * the public search results page and averaging the visible listing prices.
 * Marktplaats has no official public product-search API, so this uses their
 * search API used by the website (best-effort; may need updates if their
 * frontend changes).
 */
async function estimateResaleValue(query) {
  const url = "https://www.marktplaats.nl/lrp/api/search";
  const res = await axios.get(url, {
    params: {
      query,
      limit: 30,
      offset: 0,
      sortBy: "SORT_INDEX",
      sortOrder: "DECREASING",
    },
    headers: {
      "User-Agent":
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
      Accept: "application/json",
    },
    validateStatus: () => true,
  });

  if (res.status !== 200 || !res.data || !Array.isArray(res.data.listings)) {
    return { available: false, reason: `Marktplaats lookup failed (status ${res.status})`, samples: [] };
  }

  const prices = res.data.listings
    .map((l) => l.priceInfo && l.priceInfo.priceCents)
    .filter((c) => typeof c === "number" && c > 0)
    .map((c) => c / 100);

  if (prices.length === 0) {
    return { available: false, reason: "No priced listings found", samples: [] };
  }

  prices.sort((a, b) => a - b);
  const median = prices[Math.floor(prices.length / 2)];
  const average = prices.reduce((a, b) => a + b, 0) / prices.length;

  return {
    available: true,
    median: round2(median),
    average: round2(average),
    sampleSize: prices.length,
    samples: prices.slice(0, 10),
  };
}

function round2(n) {
  return Math.round(n * 100) / 100;
}

module.exports = { estimateResaleValue };
