# Vinted Flip Scanner

Search for a product, scan matching Vinted listings, and see an estimated
profit for each one if bought on Vinted and resold on Marktplaats — landed
cost (item price + Vinted buyer protection fee + estimated shipping to the
Netherlands) vs. estimated Marktplaats resale value.

## Structure

- `server/` — Express API (`/api/scan?query=...`) that fetches Vinted
  listings, estimates landed cost, fetches a Marktplaats resale estimate,
  and returns results sorted by potential profit.
- `client/` — React (Vite) frontend with a Search tab and results table.

## Running locally

```bash
# Terminal 1 — API
cd server
npm install
npm run dev        # http://localhost:4000

# Terminal 2 — UI
cd client
npm install
cp .env.example .env
npm run dev         # http://localhost:5173
```

## Configuration

`server/.env` (optional):
- `PORT` — API port (default `4000`)
- `VINTED_DOMAIN` — Vinted domain to query (default `www.vinted.nl`)
- `SHIP_TO_COUNTRY` — destination country code used for shipping-cost
  estimates (default `NL`)

`client/.env`:
- `VITE_API_BASE` — URL of the running server (default `http://localhost:4000`)

## How the numbers are calculated

- **Buy price** — pulled directly from the Vinted listing.
- **Buyer protection fee** — Vinted's fee estimated as ~5% of item price + €0.70
  fixed. This is an approximation; Vinted doesn't expose the exact formula
  in the public search API.
- **Shipping** — flat estimate based on the seller's country (domestic NL,
  intra-EU, or international). Real shipping cost depends on parcel size
  and the seller's chosen carrier/option.
- **Resale estimate** — median of current Marktplaats listing prices for
  the same search query.
- **Profit / margin** — resale median minus total landed cost.

Treat all of the above as **estimates for triage**, not exact figures —
verify a listing's real shipping cost and condition before buying.

## Important limitations & caveats

- **Vinted has no official public API for third-party apps.** This project
  calls the same internal endpoint Vinted's own website uses
  (`/api/v2/catalog/items`), which is unauthenticated but unofficial —
  Vinted may rate-limit, block, or change this endpoint at any time
  (you may see `403` errors), and doing this at scale may violate
  Vinted's Terms of Service. Keep usage light/personal.
- **Marktplaats** similarly has no official public search API; the scraper
  targets their internal search endpoint and may need updates if it changes.
- Resale estimates are based on *asking* prices of similar listings, not
  confirmed sold prices, so they tend to run a bit high — use as a rough
  signal, not a guarantee.

## Next steps / ideas

- Add category/brand filters to narrow searches.
- Cache Marktplaats lookups per query to reduce request volume.
- Add a "new price" field (manual or via a retail price API) as a third
  comparison point.
- Persist scan results / favorite flips to a database.
