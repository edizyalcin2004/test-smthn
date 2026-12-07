import { useEffect, useMemo, useState } from 'react';
import { View, Text, TextInput, Pressable, ActivityIndicator, FlatList, ScrollView, Linking, StyleSheet } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { T, font } from '../theme/tokens';
import { Header } from '../components/ui';
import SourcePhoto from '../components/SourcePhoto';
import { Icon } from '../components/icons';
import { getDrugstoreComparison } from '../api/client';
import { compareDrugstoreBasket, STORE_NAMES } from '../lib/drugstoreBasket';

const KEY = 'doybi.drugstore-basket.v1';
const money = (cents) => cents == null ? 'Toplam hesaplanamıyor' : (cents / 100).toLocaleString('tr-TR', { style: 'currency', currency: 'TRY' });
const storeUrl = (value) => {
  try { const u = new URL(value); return u.protocol === 'https:' && ['www.rossmann.com.tr', 'www.gratis.com', 'www.watsons.com.tr', 'www.migros.com.tr'].includes(u.hostname) ? u.href : null; } catch { return null; }
};
function Quantity({ qty, onChange, name }) {
  return <View style={s.quantity}>
    {qty > 0 && <Pressable accessibilityRole="button" accessibilityLabel={name + ' azalt'} onPress={() => onChange(qty - 1)} style={s.qtyButton}><Icon name="minus" s={16} c={T.ink} /></Pressable>}
    {qty > 0 && <Text style={s.qtyText}>{qty}</Text>}
    <Pressable accessibilityRole="button" accessibilityLabel={name + ' sepete ekle'} onPress={() => onChange(qty + 1)} style={s.qtyButton}><Icon name="plus" s={16} c={T.ink} />{qty === 0 && <Text style={s.qtyText}>Ekle</Text>}</Pressable>
  </View>;
}
function Product({ item, qty, onChange }) {
  return <View style={s.product}>
    <SourcePhoto uri={item.image_url} label={item.name} width={88} height={88} fit="contain" />
    <View style={s.productText}><Text style={s.brand}>{item.brand || item.category}</Text><Text style={s.name}>{item.name}</Text>
      <Text style={s.meta}>{item.offers.length} mağazada fiyat kaydı</Text>
      <Quantity qty={qty} onChange={onChange} name={item.name} />
    </View>
  </View>;
}
function OfferLink({ offer }) {
  const [error, setError] = useState(false);
  if (!storeUrl(offer?.url)) return null;
  return <View><Pressable accessibilityRole="link" accessibilityLabel={(STORE_NAMES[offer.store] || offer.store) + ' mağazasında ürünü aç'}
    onPress={async () => { try { setError(false); await Linking.openURL(storeUrl(offer.url)); } catch { setError(true); } }} style={s.storeLink}>
    <Text style={s.linkText}>Mağazada gör ↗</Text></Pressable>{error && <Text style={s.error}>Bağlantı açılamadı.</Text>}</View>;
}
export default function DrugstoresScreen({ navigation }) {
  const insets = useSafeAreaInsets();
  const [items, setItems] = useState([]);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [basket, setBasket] = useState({});
  const [memberships, setMemberships] = useState([]);
  const [ready, setReady] = useState(false);
  const [view, setView] = useState('products');
  const [mode, setMode] = useState('split');
  const [now, setNow] = useState(Date.now());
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
  useEffect(() => {
    let active = true;
    setLoading(true); setError(false);
    getDrugstoreComparison().then((data) => { if (active) { setItems(data.items || []); setNow(Date.now()); } })
      .catch(() => { if (active) setError(true); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [attempt]);
  useEffect(() => { const timer = setInterval(() => setNow(Date.now()), 60000); return () => clearInterval(timer); }, []);
  const change = (id, qty) => setBasket((previous) => { const next = { ...previous }; if (qty <= 0) delete next[id]; else next[id] = Math.min(qty, 99); return next; });
  const comparison = useMemo(() => compareDrugstoreBasket(items, basket, memberships, now), [items, basket, memberships, now]);
  const count = Object.values(basket).reduce((total, qty) => total + qty, 0);
  const q = query.trim().toLocaleLowerCase('tr');
  const filtered = items.filter((item) => `${item.name} ${item.brand || ''} ${item.category || ''}`.toLocaleLowerCase('tr').includes(q));
  const openBasket = () => { setNow(Date.now()); setView('basket'); setAttempt((n) => n + 1); };
  const completeStores = comparison.stores.filter((store) => store.complete);
  const summary = <Text style={s.note}>Yalnızca son 7 günde kontrol edilmiş, stokta görünen fiyatlar. Kargo ve sepet kampanyaları dahil değil; ödeme öncesi mağazada doğrula.</Text>;
  return <View style={[s.screen, { paddingTop: insets.top }]}>
    <Header title={view === 'basket' ? 'Bakım sepetim' : 'Kozmetik & bakım'} back onBack={() => view === 'basket' ? setView('products') : navigation.navigate('HubHome')} />
    {view === 'products' && <>
      <Text style={s.intro}>Rossmann · Gratis · Watsons · Mion</Text>
      <View style={s.search}><Icon name="search" s={19} c={T.sub} /><TextInput accessibilityLabel="Ürün veya marka ara" placeholder="Ürün veya marka ara" placeholderTextColor={T.sub} value={query} onChangeText={setQuery} style={s.input} /></View>
    </>}
    {loading || !ready ? <View style={s.state}><ActivityIndicator color={T.ink} /><Text style={s.meta}>Fiyatlar yükleniyor…</Text></View>
      : error ? <View style={s.state}><Text style={s.error}>Fiyatlar şu an yüklenemedi.</Text><Pressable accessibilityRole="button" onPress={() => setAttempt(attempt + 1)} style={s.primary}><Text style={s.linkText}>Tekrar dene</Text></Pressable></View>
      : view === 'products' ? <FlatList data={filtered} keyExtractor={(item) => String(item.barcode)} renderItem={({ item }) => <Product item={item} qty={basket[item.barcode] || 0} onChange={(qty) => change(item.barcode, qty)} />} contentContainerStyle={s.list} keyboardShouldPersistTaps="handled"
        ListHeaderComponent={<Text style={s.count}>{filtered.length} ürün · Sepetine ekle, birlikte karşılaştır</Text>}
        ListEmptyComponent={<View style={s.state}><Text style={s.name}>Ürün bulunamadı</Text><Text style={s.meta}>Başka bir ürün veya marka deneyebilirsin.</Text></View>} />
      : <ScrollView contentContainerStyle={s.list}>
        {!count ? <View style={s.state}><Text style={s.title}>Sepetin henüz boş</Text><Text style={s.meta}>Bakım ürünlerini ekleyerek başlayabilirsin.</Text><Pressable accessibilityRole="button" onPress={() => setView('products')} style={s.primary}><Text style={s.linkText}>Ürünleri keşfet</Text></Pressable></View> : <>
          <Text style={s.count}>{count} ürün · Miktarları buradan değiştirebilirsin</Text>
          {comparison.lines.map((line) => line.item ? <Product key={line.barcode} item={line.item} qty={line.qty} onChange={(qty) => change(line.barcode, qty)} /> : <View key={line.barcode} style={s.box}><Text style={s.name}>Bu ürün artık listede yok</Text><Text style={s.meta}>Barkod: {line.barcode}</Text><Quantity name="Listede olmayan ürün" qty={line.qty} onChange={(qty) => change(line.barcode, qty)} /></View>)}
          <Text style={s.title}>Mağaza kartlarım</Text><Text style={s.note}>Sadece sahip olduğun kartları seç. Seçilmezse normal fiyat kullanılır.</Text>
          <View style={s.chips}>{Object.entries(STORE_NAMES).map(([store, label]) => <Pressable key={store} accessibilityRole="checkbox" accessibilityState={{ checked: memberships.includes(store) }} onPress={() => setMemberships((current) => current.includes(store) ? current.filter((x) => x !== store) : [...current, store])} style={[s.chip, memberships.includes(store) && s.selected]}><Text style={[s.chipText, memberships.includes(store) && s.selectedText]}>{label}</Text></Pressable>)}</View>
          <View style={s.toggle}>{[['split', 'Ürün ürün en ucuz'], ['store', 'Tek mağazadan']].map(([id, label]) => <Pressable key={id} accessibilityRole="radio" accessibilityState={{ checked: mode === id }} onPress={() => setMode(id)} style={[s.toggleItem, mode === id && s.selected]}><Text style={[s.chipText, mode === id && s.selectedText]}>{label}</Text></Pressable>)}</View>
          {mode === 'split' ? <View style={s.box}><Text style={s.title}>Her ürün için en düşük fiyat</Text><Text style={s.total}>{money(comparison.splitCents)}</Text><Text style={s.note}>Ürünler farklı mağazalardan alınabilir.</Text>
            {comparison.lines.map((line) => <View key={line.barcode} style={s.resultLine}><Text style={s.name}>{line.qty} × {line.item?.name || line.barcode}</Text>
              {line.best ? <><Text style={s.store}>{STORE_NAMES[line.best.store]} · {money(line.best.cents * line.qty)}</Text><Text style={s.meta}>{line.best.member ? line.best.member_label || 'Üyelik fiyatı' : 'Normal fiyat'} · {line.offers.length} uygun mağaza</Text><OfferLink offer={line.best} /></> : <Text style={s.error}>Güncel ve stokta fiyat yok. Toplama dahil edilemiyor.</Text>}</View>)}
          </View> : <View><Text style={s.note}>Tüm ürünleri stokta olan mağazalar toplam fiyata göre sıralanır.</Text>
            {!completeStores.length && <Text style={s.error}>Sepetin tamamı için uygun bir mağaza bulunamadı.</Text>}
            {comparison.stores.map((store, index) => <View key={store.store} style={s.box}>
              <Text style={s.title}>{store.name}</Text>{store.complete && index === 0 && completeStores.length > 1 && <Text style={s.best}>En düşük tam sepet toplamı</Text>}
              <Text style={s.total}>{store.complete ? money(store.cents) : 'Sepet tamamlanamıyor'}</Text>
              {!store.complete && <Text style={s.meta}>{store.missing.length} üründe güncel / stokta fiyat yok.</Text>}
              {store.rows.map((line) => <View key={line.barcode} style={s.resultLine}><Text style={s.name}>{line.qty} × {line.item?.name || line.barcode}</Text><Text style={s.meta}>{line.offer ? money(line.offer.cents * line.qty) + (line.offer.member ? ' · ' + (line.offer.member_label || 'Üyelik fiyatı') : ' · Normal fiyat') : 'Uygun fiyat yok'}</Text>{line.offer && <OfferLink offer={line.offer} />}</View>)}
            </View>)}
          </View>}
          {summary}
        </>}
      </ScrollView>}
    {view === 'products' && <View style={s.basketBar}><Pressable accessibilityRole="button" onPress={openBasket} style={s.primary}><Text style={s.basketText}>Bakım sepetim · {count} ürün</Text><Icon name="chevR" s={18} c={T.ink} /></Pressable></View>}
  </View>;
}
const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: T.bg }, intro: { paddingHorizontal: 22, fontFamily: font.bold, fontSize: 11, color: T.sub, marginBottom: 18 },
  search: { marginHorizontal: 20, backgroundColor: T.white, borderRadius: 16, borderWidth: 1, borderColor: T.line, paddingHorizontal: 15, flexDirection: 'row', alignItems: 'center', gap: 10 },
  input: { flex: 1, minWidth: 0, paddingVertical: 16, color: T.ink, fontFamily: font.medium, fontSize: 14 },
  list: { paddingHorizontal: 20, paddingBottom: 28 }, count: { fontFamily: font.medium, fontSize: 11, lineHeight: 18, color: T.sub, marginVertical: 18 },
  product: { flexDirection: 'row', gap: 12, alignItems: 'center', backgroundColor: T.white, borderRadius: 20, borderWidth: 1, borderColor: T.line, marginBottom: 12, padding: 14 },
  productText: { flex: 1, minWidth: 0 }, brand: { fontFamily: font.bold, fontSize: 10, color: T.gold, marginBottom: 5 },
  name: { fontFamily: font.bold, fontSize: 13, lineHeight: 19, color: T.ink }, title: { fontFamily: font.extrabold, fontSize: 18, color: T.ink, marginTop: 8 },
  meta: { fontFamily: font.medium, fontSize: 11, lineHeight: 18, color: T.sub, marginTop: 6 },
  store: { fontFamily: font.extrabold, color: T.ink, fontSize: 13, marginTop: 8 }, total: { fontFamily: font.extrabold, fontSize: 24, color: T.ink, marginTop: 10 },
  note: { fontFamily: font.medium, fontSize: 11, lineHeight: 18, color: T.sub, marginVertical: 10 },
  storeLink: { alignSelf: 'flex-start', paddingVertical: 12 }, linkText: { fontFamily: font.bold, fontSize: 12, color: T.ink },
  state: { padding: 28, alignItems: 'center', gap: 10 }, error: { fontFamily: font.medium, fontSize: 12, lineHeight: 19, color: T.red, marginVertical: 8 },
  primary: { backgroundColor: T.amber, padding: 16, borderRadius: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  basketBar: { paddingHorizontal: 20, paddingTop: 8, paddingBottom: 10 }, basketText: { fontFamily: font.extrabold, color: T.ink, fontSize: 14 },
  quantity: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', gap: 4, backgroundColor: T.cream, borderRadius: 12, marginTop: 10 },
  qtyButton: { minWidth: 40, minHeight: 40, paddingHorizontal: 10, flexDirection: 'row', gap: 4, alignItems: 'center', justifyContent: 'center' }, qtyText: { fontFamily: font.bold, fontSize: 12, color: T.ink },
  box: { backgroundColor: T.white, borderRadius: 20, padding: 18, borderWidth: 1, borderColor: T.line, marginVertical: 10 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginVertical: 8 }, chip: { paddingHorizontal: 12, paddingVertical: 12, borderRadius: 20, borderWidth: 1, borderColor: T.line, backgroundColor: T.white },
  chipText: { fontFamily: font.bold, fontSize: 11, color: T.ink, textAlign: 'center' }, selected: { backgroundColor: T.ink }, selectedText: { color: T.white },
  toggle: { flexDirection: 'row', padding: 4, borderRadius: 16, backgroundColor: T.blueSoft, marginVertical: 18, gap: 4 }, toggleItem: { flex: 1, padding: 13, borderRadius: 12, justifyContent: 'center' },
  resultLine: { borderTopWidth: 1, borderColor: T.line, marginTop: 14, paddingTop: 14 }, best: { color: T.green, fontFamily: font.bold, fontSize: 11, marginTop: 8 },
});
