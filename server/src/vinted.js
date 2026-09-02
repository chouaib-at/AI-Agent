const axios = require("axios");

const VINTED_DOMAIN = process.env.VINTED_DOMAIN || "www.vinted.nl";
const BASE_URL = `https://${VINTED_DOMAIN}`;

let cookieJar = "";

async function primeSession() {
  if (cookieJar) return cookieJar;
  const res = await axios.get(BASE_URL, {
    headers: { "User-Agent": userAgent() },
    validateStatus: () => true,
  });
  const setCookie = res.headers["set-cookie"];
  if (setCookie) {
    cookieJar = setCookie.map((c) => c.split(";")[0]).join("; ");
  }
  return cookieJar;
}

function userAgent() {
  return "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36";
}

/**
 * Search Vinted's public catalog search API for a keyword.
 * Uses the same endpoint the Vinted web app calls client-side.
 * No authentication required for public listing search.
 */
async function searchVinted(query, { perPage = 24, order = "newest_first" } = {}) {
  await primeSession();

  const url = `${BASE_URL}/api/v2/catalog/items`;
  const res = await axios.get(url, {
    params: {
      search_text: query,
      per_page: perPage,
      order,
    },
    headers: {
      "User-Agent": userAgent(),
      Accept: "application/json, text/plain, */*",
      Cookie: cookieJar,
    },
    validateStatus: () => true,
  });

  if (res.status !== 200 || !res.data || !Array.isArray(res.data.items)) {
    const err = new Error(
      `Vinted search failed (status ${res.status}). Vinted may have changed their API or is blocking this request.`
    );
    err.status = res.status;
    err.body = res.data;
    throw err;
  }

  return res.data.items.map(normalizeItem);
}

function normalizeItem(item) {
  const price = item.price && item.price.amount ? Number(item.price.amount) : Number(item.price) || 0;
  const currency = (item.price && item.price.currency_code) || item.currency || "EUR";
  return {
    id: item.id,
    title: item.title,
    price,
    currency,
    url: `${BASE_URL}/items/${item.id}`,
    photoUrl: item.photo && (item.photo.url || item.photo.full_size_url),
    brand: item.brand_title || null,
    size: item.size_title || null,
    condition: item.status || null,
    sellerCountry: item.user && item.user.country_title,
  };
}

module.exports = { searchVinted };
