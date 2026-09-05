const axios = require("axios");

const VINTED_DOMAIN = process.env.VINTED_DOMAIN || "www.vinted.nl";
const BASE_URL = `https://${VINTED_DOMAIN}`;

let cookieJar = "";

function browserHeaders(extra = {}) {
  return {
    "User-Agent": userAgent(),
    "Accept-Language": "nl-NL,nl;q=0.9,en-US;q=0.8,en;q=0.7",
    Referer: `${BASE_URL}/`,
    "Sec-Fetch-Site": "same-origin",
    "Sec-Fetch-Mode": "cors",
    "Sec-Fetch-Dest": "empty",
    ...extra,
  };
}

// Vinted issues a session cookie (anon_id, v_udt, etc.) on the homepage that
// the catalog API expects on subsequent requests. Re-primed whenever the API
// call comes back unauthenticated, since Vinted rotates/expires it.
async function primeSession({ force = false } = {}) {
  if (cookieJar && !force) return cookieJar;
  const res = await axios.get(BASE_URL, {
    headers: browserHeaders(),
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

async function fetchCatalog(query, { perPage, order }) {
  const url = `${BASE_URL}/api/v2/catalog/items`;
  return axios.get(url, {
    params: { search_text: query, per_page: perPage, order },
    headers: browserHeaders({
      Accept: "application/json, text/plain, */*",
      Cookie: cookieJar,
    }),
    validateStatus: () => true,
  });
}

/**
 * Search Vinted's public catalog search API for a keyword.
 * Uses the same endpoint the Vinted web app calls client-side.
 * No authentication required for public listing search, but Vinted expects
 * a session cookie primed from the homepage and may still rate-limit or
 * bot-check aggressive/automated traffic (see README caveats).
 */
async function searchVinted(query, { perPage = 24, order = "newest_first" } = {}) {
  await primeSession();

  let res = await fetchCatalog(query, { perPage, order });

  // Session cookie expired or was rejected — re-prime once and retry.
  if (res.status === 401 || res.status === 403) {
    await primeSession({ force: true });
    res = await fetchCatalog(query, { perPage, order });
  }

  if (res.status !== 200 || !res.data || !Array.isArray(res.data.items)) {
    const err = new Error(describeFailure(res.status));
    err.status = res.status;
    err.body = res.data;
    throw err;
  }

  return res.data.items.map(normalizeItem);
}

function describeFailure(status) {
  if (status === 401 || status === 403) {
    return `Vinted blocked this request (status ${status}). This usually means their bot/anti-scraping protection kicked in — try again in a bit, from a different network, or reduce request frequency.`;
  }
  if (status === 429) {
    return "Vinted rate-limited this request (status 429). Wait a moment before scanning again.";
  }
  return `Vinted search failed (status ${status}). Vinted may have changed their API.`;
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
