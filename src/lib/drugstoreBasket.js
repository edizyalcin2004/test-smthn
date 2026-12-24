export const STORE_NAMES = { rossmann: 'Rossmann', gratis: 'Gratis', watsons: 'Watsons', migros: 'Mion' };
// Watsons' public pages show one price and do not say whether it needs the
// Watsons card (founder 2026-12-24): it counts as the base price, always noted.
export const CARD_NOTES = { watsons: 'Watsons kart gerekebilir' };
export const cardNote = (store) => CARD_NOTES[store] || null;
const positive = (n) => typeof n === 'number' && Number.isFinite(n) && n > 0;

// Compare only dated, in-stock offers. A member price requires that store's card.
export function eligiblePrice(offer, memberships = [], now = Date.now()) {
  const at = Date.parse(offer.scraped_at);
  if (offer.in_stock !== true || !Number.isFinite(at) || at > now || now - at > 7 * 86400000) return null;
  const regular = positive(offer.price) ? offer.price : null;
  const member = memberships.includes(offer.store) && positive(offer.member_price) ? offer.member_price : null;
  if (member != null && (regular == null || member < regular)) return { cents: Math.round(member * 100), member: true };
  return regular == null ? null : { cents: Math.round(regular * 100), member: false };
}

export function compareDrugstoreBasket(items, quantities, memberships = [], now = Date.now()) {
  const catalog = new Map(items.map((item) => [String(item.barcode), item]));
  const lines = Object.entries(quantities).filter(([, qty]) => Number.isInteger(qty) && qty > 0).map(([barcode, qty]) => {
    const item = catalog.get(barcode);
    const offers = (item?.offers || []).map((offer) => {
      const price = eligiblePrice(offer, memberships, now);
      return price ? { ...offer, ...price } : null;
    }).filter(Boolean).sort((a, b) => a.cents - b.cents || a.store.localeCompare(b.store));
    return { barcode, qty, item, offers, best: offers[0] || null };
  });
  const splitComplete = lines.length > 0 && lines.every((line) => line.best);
  const stores = Object.entries(STORE_NAMES).map(([store, name]) => {
    const rows = lines.map((line) => ({ ...line, offer: line.offers.find((o) => o.store === store) || null }));
    const missing = rows.filter((line) => !line.offer);
    const complete = lines.length > 0 && missing.length === 0;
    return { store, name, rows, missing, complete, cents: complete ? rows.reduce((total, line) => total + line.offer.cents * line.qty, 0) : null };
  }).sort((a, b) => Number(b.complete) - Number(a.complete) || (a.cents ?? Infinity) - (b.cents ?? Infinity) || a.name.localeCompare(b.name));
  return { lines, splitComplete, splitCents: splitComplete ? lines.reduce((total, line) => total + line.best.cents * line.qty, 0) : null, stores };
}

// Per-store prices for one product card (UX review #3). Only fresh, in-stock
// offers are listed; the "best" flag appears only when 2+ stores have a price
// and that store is the strict minimum (ties and single-store items get none).
// cardCents: a cheaper member price the user could unlock with that store's card.
export function productOffers(item, memberships = [], now = Date.now()) {
  const rows = [];
  for (const offer of item?.offers || []) {
    const price = eligiblePrice(offer, memberships, now);
    if (!price) continue;
    const card = !memberships.includes(offer.store) && positive(offer.member_price) && Math.round(offer.member_price * 100) < price.cents
      ? eligiblePrice(offer, [offer.store], now) : null;
    rows.push({ ...offer, ...price, name: STORE_NAMES[offer.store] || offer.store, cardCents: card?.member ? card.cents : null });
  }
  rows.sort((a, b) => a.cents - b.cents || a.name.localeCompare(b.name));
  if (rows.length > 1 && rows[0].cents < rows[1].cents) rows[0] = { ...rows[0], best: true };
  return rows;
}

// Whole-basket cards for the swipe view (UX review #5): complete stores ranked
// by total; "best" only when 2+ stores can price the full basket and one is the
// strict minimum. Incomplete stores follow and never get a badge.
export function basketCards(comparison) {
  const stores = comparison?.stores || [];
  const complete = stores.filter((s) => s.complete);
  const min = complete.length ? Math.min(...complete.map((s) => s.cents)) : null;
  const atMin = complete.filter((s) => s.cents === min).length;
  return stores.map((s) => ({ ...s, best: complete.length > 1 && atMin === 1 && s.complete && s.cents === min }));
}
