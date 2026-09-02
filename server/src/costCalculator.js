/**
 * Estimates the total landed cost of buying a Vinted item and having it
 * shipped to a Netherlands address (default: Roosendaal / "Losden" as given
 * by the user — override via SHIP_TO_COUNTRY env if needed).
 *
 * Vinted's buyer protection fee and shipping prices are not exposed exactly
 * per-item via the public search API, so these are estimates using Vinted's
 * commonly published formulas. Treat as approximate; refine with real
 * checkout data if precision matters.
 */

const SHIP_TO_COUNTRY = process.env.SHIP_TO_COUNTRY || "NL";

// Vinted buyer protection fee: roughly 5% of item price + a small fixed fee.
// (Published formula varies by country/time; this is a reasonable approximation.)
function buyerProtectionFee(price) {
  const percentFee = price * 0.05;
  const fixedFee = 0.7;
  return round2(percentFee + fixedFee);
}

// Flat shipping estimates in EUR, by lane. Real cost depends on parcel size,
// carrier, and seller's chosen shipping option — these are typical averages.
const SHIPPING_ESTIMATES = {
  domestic_NL: 4.5, // seller is also in NL
  intra_EU: 6.0, // seller elsewhere in the EU
  international: 12.0, // seller outside the EU
};

function estimateShipping(sellerCountry) {
  if (!sellerCountry) return SHIPPING_ESTIMATES.intra_EU;
  const country = sellerCountry.trim().toLowerCase();
  if (country === "netherlands" || country === "nederland" || country === SHIP_TO_COUNTRY.toLowerCase()) {
    return SHIPPING_ESTIMATES.domestic_NL;
  }
  const EU_COUNTRIES = [
    "belgium", "germany", "france", "spain", "italy", "poland", "austria",
    "portugal", "sweden", "denmark", "ireland", "czech republic", "hungary",
    "romania", "bulgaria", "greece", "finland", "slovakia", "croatia",
    "lithuania", "latvia", "estonia", "slovenia", "luxembourg",
  ];
  if (EU_COUNTRIES.includes(country)) return SHIPPING_ESTIMATES.intra_EU;
  return SHIPPING_ESTIMATES.international;
}

function round2(n) {
  return Math.round(n * 100) / 100;
}

/**
 * @param {{price: number, sellerCountry?: string}} item
 * @returns {{itemPrice:number, buyerFee:number, shipping:number, totalCost:number}}
 */
function calculateLandedCost(item) {
  const itemPrice = item.price;
  const buyerFee = buyerProtectionFee(itemPrice);
  const shipping = estimateShipping(item.sellerCountry);
  const totalCost = round2(itemPrice + buyerFee + shipping);
  return { itemPrice: round2(itemPrice), buyerFee, shipping, totalCost };
}

module.exports = { calculateLandedCost, buyerProtectionFee, estimateShipping };
