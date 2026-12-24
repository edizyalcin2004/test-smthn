// Drugstore basket shared app-wide (UX review: basket lives in the nav bar,
// the product list and the basket screen read the same state). Catalog loads
// on first use; basket + store cards persist on the device.
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getDrugstoreComparison } from '../api/client';
import { STORE_NAMES } from '../lib/drugstoreBasket';

const KEY = 'doybi.drugstore-basket.v1';
const Ctx = createContext(null);
export const useDrugstore = () => useContext(Ctx);

export function DrugstoreProvider({ children }) {
  const [basket, setBasket] = useState({});
  const [memberships, setMemberships] = useState([]);
  const [ready, setReady] = useState(false);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);
  const [loadedAt, setLoadedAt] = useState(0);
  const inflight = useRef(null);

  useEffect(() => {
    let active = true;
    AsyncStorage.getItem(KEY).then((raw) => {
      if (!active || !raw) return;
      const saved = JSON.parse(raw);
      setBasket(Object.fromEntries(Object.entries(saved.basket || {}).filter(([id, qty]) => /^\d+$/.test(id) && Number.isInteger(qty) && qty > 0 && qty <= 99)));
      setMemberships((saved.memberships || []).filter((store) => STORE_NAMES[store]));
    }).catch(() => {}).finally(() => { if (active) setReady(true); });
    return () => { active = false; };
  }, []);
  useEffect(() => { if (ready) AsyncStorage.setItem(KEY, JSON.stringify({ basket, memberships })).catch(() => {}); }, [basket, memberships, ready]);

  // force=true refetches (e.g. opening the basket) so totals use current prices.
  const load = useCallback((force = false) => {
    if (inflight.current) return inflight.current;
    if (!force && loadedAt) return Promise.resolve();
    setLoading(true); setError(false);
    inflight.current = getDrugstoreComparison()
      .then((data) => { setItems(data.items || []); setLoadedAt(Date.now()); })
      .catch(() => setError(true))
      .finally(() => { setLoading(false); inflight.current = null; });
    return inflight.current;
  }, [loadedAt]);

  const setQty = useCallback((id, qty) => setBasket((prev) => {
    const next = { ...prev };
    if (qty <= 0) delete next[id]; else next[id] = Math.min(qty, 99);
    return next;
  }), []);
  const toggleCard = useCallback((store) => setMemberships((cur) => cur.includes(store) ? cur.filter((x) => x !== store) : [...cur, store]), []);
  const count = Object.values(basket).reduce((total, qty) => total + qty, 0);

  const value = useMemo(() => ({ basket, memberships, ready, items, loading, error, loadedAt, load, setQty, toggleCard, count }),
    [basket, memberships, ready, items, loading, error, loadedAt, load, setQty, toggleCard, count]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
