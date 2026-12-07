export const STORE_NAMES = { rossmann: 'Rossmann', gratis: 'Gratis', watsons: 'Watsons', migros: 'Mion' };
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
