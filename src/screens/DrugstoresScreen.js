// Kozmetik & bakım — search-first product list (UX review #3, #4.4).
// Every card shows each store's current price, cheapest first; "En uygun"
// only when 2+ stores price it and one is strictly cheapest. Store cards are
// asked up front so prices reflect them. The basket is for multi-item trips
// and lives in the Sepetim tab.
import { useEffect, useMemo, useState } from 'react';
import { View, Text, TextInput, Pressable, ActivityIndicator, FlatList, ScrollView, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { T, font } from '../theme/tokens';
import { Header } from '../components/ui';
import SourcePhoto from '../components/SourcePhoto';
import { Icon } from '../components/icons';
import { productOffers, cardNote, STORE_NAMES } from '../lib/drugstoreBasket';
import { useDrugstore } from '../state/DrugstoreBasket';

export const tl = (cents) => (cents / 100).toLocaleString('tr-TR', { style: 'currency', currency: 'TRY' });

export function Checkbox({ checked, label, onPress }) {
  return <Pressable accessibilityRole="checkbox" accessibilityState={{ checked }} accessibilityLabel={label} onPress={onPress} style={s.checkRow}>
    <View style={[s.box, checked && s.boxOn]}>{checked && <Icon name="check" s={14} c={T.white} sw={2.6} />}</View>
    <Text style={s.checkLabel}>{label}</Text>
  </Pressable>;
}

export function Quantity({ qty, onChange, name }) {
  if (!qty) return <Pressable accessibilityRole="button" accessibilityLabel={name + ' sepete ekle'} onPress={() => onChange(1)} style={s.add}>
    <Icon name="plus" s={15} c={T.ink} sw={2.2} /><Text style={s.addText}>Sepete ekle</Text></Pressable>;
  return <View style={s.quantity}>
    <Pressable accessibilityRole="button" accessibilityLabel={name + ' azalt'} onPress={() => onChange(qty - 1)} style={s.qtyButton}><Icon name={qty === 1 ? 'trash' : 'minus'} s={15} c={T.ink} /></Pressable>
    <Text style={s.qtyText}>{qty}</Text>
    <Pressable accessibilityRole="button" accessibilityLabel={name + ' artır'} onPress={() => onChange(qty + 1)} style={s.qtyButton}><Icon name="plus" s={15} c={T.ink} /></Pressable>
  </View>;
}

function Product({ item, qty, onChange, memberships, now }) {
  const rows = productOffers(item, memberships, now);
  return <View style={s.product}>
    <View style={s.productTop}>
      <SourcePhoto uri={item.image_url} label={item.name} width={64} height={64} fit="contain" />
      <View style={s.productText}>
        {!!(item.brand || item.category) && <Text style={s.brand}>{item.brand || item.category}</Text>}
        <Text style={s.name} numberOfLines={3}>{item.name}</Text>
      </View>
    </View>
    {rows.length ? <View style={s.prices}>
      {rows.map((r) => <View key={r.store} style={[s.priceRow, r.best && s.priceRowBest]}>
        <Text style={s.storeName}>{r.name}</Text>
        {r.best && <View style={s.bestTag}><Text style={s.bestText}>En uygun</Text></View>}
        <View style={s.priceCol}>
          <Text style={[s.price, r.best && s.priceBest]}>{tl(r.cents)}</Text>
          {r.member && <Text style={s.priceNote}>{r.member_label || 'Kart fiyatı'}</Text>}
          {!r.member && r.cardCents != null && <Text style={s.priceNote}>Kartla {tl(r.cardCents)}</Text>}
          {!r.member && cardNote(r.store) && <Text style={s.priceNote}>{cardNote(r.store)}</Text>}
        </View>
      </View>)}
    </View> : <Text style={s.noPrice}>Şu an güncel ve stokta fiyat yok.</Text>}
    <View style={s.actions}><Quantity qty={qty} onChange={onChange} name={item.name} /></View>
  </View>;
}

function CardsPrompt({ memberships, toggleCard }) {
  const [open, setOpen] = useState(false);
  const chosen = memberships.map((x) => STORE_NAMES[x]).filter(Boolean);
  return <View style={s.prompt}>
    <Pressable accessibilityRole="button" accessibilityState={{ expanded: open }} onPress={() => setOpen(!open)} style={s.promptHead}>
      <Icon name="card" s={20} c={T.ink} />
      <View style={{ flex: 1 }}>
        <Text style={s.promptTitle}>{chosen.length ? 'Kartlarım: ' + chosen.join(', ') : 'Mağaza kartların var mı?'}</Text>
        {!chosen.length && <Text style={s.promptSub}>Kartlarını seç, kartlı fiyatları gösterelim.</Text>}
      </View>
      <Text style={s.promptLink}>{open ? 'Tamam' : chosen.length ? 'Değiştir' : 'Seç'}</Text>
    </Pressable>
    {open && <View style={s.promptBody}>
      {Object.entries(STORE_NAMES).map(([store, label]) => <Checkbox key={store} label={label + ' kartım var'} checked={memberships.includes(store)} onPress={() => toggleCard(store)} />)}
    </View>}
  </View>;
}

export default function DrugstoresScreen({ navigation }) {
  const insets = useSafeAreaInsets();
  const { items, loading, error, ready, load, basket, setQty, memberships, toggleCard, count } = useDrugstore();
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState(null);
  const [now, setNow] = useState(Date.now());
  useEffect(() => { load(); }, [load]);
  useEffect(() => { const timer = setInterval(() => setNow(Date.now()), 60000); return () => clearInterval(timer); }, []);
  const categories = useMemo(() => {
    const counts = new Map();
    for (const item of items) if (item.category) counts.set(item.category, (counts.get(item.category) || 0) + 1);
    return [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 10).map(([name]) => name);
  }, [items]);
  const q = query.trim().toLocaleLowerCase('tr');
  const filtered = items.filter((item) => (!category || item.category === category)
    && (!q || `${item.name} ${item.brand || ''} ${item.category || ''}`.toLocaleLowerCase('tr').includes(q)));
  const toBasket = () => navigation.getParent()?.navigate('Basket', { screen: 'DrugstoreBasket', initial: false });

  return <View style={[s.screen, { paddingTop: insets.top }]}>
    <Header title="Kozmetik & bakım" sub="Rossmann · Gratis · Watsons · Mion" back onBack={() => navigation.navigate('HubHome')} />
    <View style={s.search}>
      <Icon name="search" s={20} c={T.ink} />
      <TextInput accessibilityLabel="Ürün veya marka ara" placeholder="Ürün veya marka ara (ör. Dove şampuan)" placeholderTextColor={T.sub}
        value={query} onChangeText={setQuery} style={s.input} returnKeyType="search" />
      {!!query && <Pressable accessibilityRole="button" accessibilityLabel="Aramayı temizle" onPress={() => setQuery('')} hitSlop={10}><Icon name="x" s={18} c={T.sub} /></Pressable>}
    </View>
    {categories.length > 0 && <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.cats} style={s.catsWrap}>
      {[null, ...categories].map((c) => <Pressable key={c || 'all'} accessibilityRole="button" accessibilityState={{ selected: category === c }} onPress={() => setCategory(c)} style={[s.cat, category === c && s.catOn]}>
        <Text style={[s.catText, category === c && s.catTextOn]}>{c || 'Tümü'}</Text></Pressable>)}
    </ScrollView>}
    {loading && !items.length || !ready ? <View style={s.state}><ActivityIndicator color={T.ink} /><Text style={s.meta}>Fiyatlar yükleniyor…</Text></View>
      : error && !items.length ? <View style={s.state}><Text style={s.error}>Fiyatlar şu an yüklenemedi.</Text><Pressable accessibilityRole="button" onPress={() => load(true)} style={s.primary}><Text style={s.primaryText}>Tekrar dene</Text></Pressable></View>
      : <FlatList data={filtered} keyExtractor={(item) => String(item.barcode)} keyboardShouldPersistTaps="handled" contentContainerStyle={s.list}
          renderItem={({ item }) => <Product item={item} qty={basket[item.barcode] || 0} onChange={(qty) => setQty(item.barcode, qty)} memberships={memberships} now={now} />}
          ListHeaderComponent={<>
            <CardsPrompt memberships={memberships} toggleCard={toggleCard} />
            {!count && <Text style={s.hint}>Birden fazla ürün mü alacaksın? Sepete ekle; toplamın en ucuz olduğu mağazayı gösterelim.</Text>}
            <Text style={s.count}>{filtered.length} ürün{q || category ? '' : ' · fiyatlar son 7 gün, stokta olanlar'}</Text>
          </>}
          ListEmptyComponent={<View style={s.state}><Text style={s.name}>Ürün bulunamadı</Text><Text style={s.meta}>Başka bir ürün veya marka deneyebilirsin.</Text></View>} />}
    {count > 0 && <View style={s.basketBar}><Pressable accessibilityRole="button" onPress={toBasket} style={s.primary}>
      <Text style={s.primaryText}>Sepetim · {count} ürün</Text><Text style={s.primarySub}>En ucuz sepeti gör</Text><Icon name="chevR" s={18} c={T.ink} />
    </Pressable></View>}
  </View>;
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: T.bg },
  search: { marginHorizontal: 20, marginTop: 4, backgroundColor: T.white, borderRadius: 18, borderWidth: 2, borderColor: T.ink, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', gap: 10 },
  input: { flex: 1, minWidth: 0, paddingVertical: 17, color: T.ink, fontFamily: font.semibold, fontSize: 15, outlineWidth: 0 },
  catsWrap: { flexGrow: 0, flexShrink: 0, marginTop: 12 }, cats: { paddingHorizontal: 20, gap: 6 },
  cat: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 14, borderWidth: 1, borderColor: T.line, backgroundColor: T.white },
  catOn: { backgroundColor: T.ink, borderColor: T.ink }, catText: { fontFamily: font.semibold, fontSize: 11, color: T.sub }, catTextOn: { color: T.white },
  list: { paddingHorizontal: 20, paddingBottom: 28 },
  prompt: { backgroundColor: T.cream, borderRadius: 18, marginTop: 14, overflow: 'hidden' },
  promptHead: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14 },
  promptTitle: { fontFamily: font.extrabold, fontSize: 13, color: T.ink }, promptSub: { fontFamily: font.medium, fontSize: 11, color: T.sub, marginTop: 2 },
  promptLink: { fontFamily: font.extrabold, fontSize: 12, color: T.ink, textDecorationLine: 'underline' },
  promptBody: { paddingHorizontal: 14, paddingBottom: 8 },
  checkRow: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 44 },
  box: { width: 22, height: 22, borderRadius: 6, borderWidth: 2, borderColor: T.ink, alignItems: 'center', justifyContent: 'center', backgroundColor: T.white },
  boxOn: { backgroundColor: T.ink }, checkLabel: { fontFamily: font.semibold, fontSize: 13, color: T.ink },
  hint: { fontFamily: font.medium, fontSize: 12, lineHeight: 18, color: T.sub, marginTop: 12 },
  count: { fontFamily: font.medium, fontSize: 11, color: T.sub, marginTop: 14, marginBottom: 10 },
  product: { backgroundColor: T.white, borderRadius: 20, borderWidth: 1, borderColor: T.line, marginBottom: 12, padding: 14 },
  productTop: { flexDirection: 'row', gap: 12, alignItems: 'center' }, productText: { flex: 1, minWidth: 0 },
  brand: { fontFamily: font.bold, fontSize: 10, letterSpacing: 0.4, color: T.gold, marginBottom: 3, textTransform: 'uppercase' },
  name: { fontFamily: font.bold, fontSize: 14, lineHeight: 19, color: T.ink },
  prices: { marginTop: 12, gap: 2 },
  priceRow: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 8, paddingHorizontal: 10, borderRadius: 12 },
  priceRowBest: { backgroundColor: T.sage },
  storeName: { fontFamily: font.semibold, fontSize: 13, color: T.ink },
  bestTag: { backgroundColor: T.green, borderRadius: 6, paddingHorizontal: 6, paddingVertical: 2 }, bestText: { fontFamily: font.extrabold, fontSize: 9.5, color: T.white, letterSpacing: 0.3 },
  priceCol: { marginLeft: 'auto', alignItems: 'flex-end' },
  price: { fontFamily: font.extrabold, fontSize: 16, color: T.ink }, priceBest: { color: T.green, fontSize: 17 },
  priceNote: { fontFamily: font.medium, fontSize: 10, color: T.sub, marginTop: 1 },
  noPrice: { fontFamily: font.medium, fontSize: 12, color: T.sub, marginTop: 12 },
  actions: { flexDirection: 'row', justifyContent: 'flex-end', marginTop: 10 },
  add: { flexDirection: 'row', alignItems: 'center', gap: 6, borderRadius: 12, borderWidth: 1.5, borderColor: T.ink, paddingHorizontal: 12, minHeight: 40 },
  addText: { fontFamily: font.bold, fontSize: 12, color: T.ink },
  quantity: { flexDirection: 'row', alignItems: 'center', gap: 2, backgroundColor: T.amber, borderRadius: 12 },
  qtyButton: { minWidth: 40, minHeight: 40, alignItems: 'center', justifyContent: 'center' }, qtyText: { fontFamily: font.extrabold, fontSize: 13, color: T.ink, minWidth: 16, textAlign: 'center' },
  state: { padding: 28, alignItems: 'center', gap: 10 }, meta: { fontFamily: font.medium, fontSize: 11, lineHeight: 18, color: T.sub },
  error: { fontFamily: font.medium, fontSize: 12, lineHeight: 19, color: T.red },
  primary: { backgroundColor: T.amber, paddingVertical: 15, paddingHorizontal: 16, borderRadius: 16, flexDirection: 'row', alignItems: 'center', gap: 10 },
  primaryText: { fontFamily: font.extrabold, color: T.ink, fontSize: 14 }, primarySub: { fontFamily: font.semibold, color: T.ink, fontSize: 12, marginLeft: 'auto' },
  basketBar: { paddingHorizontal: 20, paddingTop: 8, paddingBottom: 10 },
});
