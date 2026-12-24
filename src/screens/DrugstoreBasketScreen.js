// Bakım sepetim (UX review #4.3, #5): one swipe card per store, cheapest full
// basket first. "En uygun" only when 2+ stores can price the whole basket and
// one is strictly cheapest. Prices are the loudest thing on each row.
import { useEffect, useMemo, useState } from 'react';
import { View, Text, Pressable, ScrollView, ActivityIndicator, Linking, useWindowDimensions, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { T, font } from '../theme/tokens';
import { Header } from '../components/ui';
import SourcePhoto from '../components/SourcePhoto';
import { Icon } from '../components/icons';
import { compareDrugstoreBasket, basketCards, cardNote, STORE_NAMES } from '../lib/drugstoreBasket';
import { useDrugstore } from '../state/DrugstoreBasket';
import { tl, Quantity } from './DrugstoresScreen';

const HOSTS = ['www.rossmann.com.tr', 'www.gratis.com', 'www.watsons.com.tr', 'www.migros.com.tr'];
const storeUrl = (value) => { try { const u = new URL(value); return u.protocol === 'https:' && HOSTS.includes(u.hostname) ? u.href : null; } catch { return null; } };

function StoreLink({ offer }) {
  const url = storeUrl(offer?.url);
  if (!url) return null;
  return <Pressable accessibilityRole="link" accessibilityLabel={(STORE_NAMES[offer.store] || offer.store) + ' mağazasında ürünü aç'} onPress={() => Linking.openURL(url).catch(() => {})} hitSlop={8}>
    <Text style={s.link}>Mağazada gör ↗</Text></Pressable>;
}

function StoreCard({ card, rank, width }) {
  return <View style={[s.card, { width }, card.best && s.cardBest]}>
    <View style={s.cardHead}>
      <Text style={s.rank}>{rank}.</Text>
      <Text style={s.cardStore}>{card.name}</Text>
      {card.best && <View style={s.bestTag}><Text style={s.bestText}>En uygun</Text></View>}
    </View>
    {card.complete ? <Text style={[s.total, card.best && s.totalBest]}>{tl(card.cents)}</Text>
      : <><Text style={s.incomplete}>Sepet tamamlanamıyor</Text><Text style={s.rowMeta}>{card.missing.length} üründe güncel / stokta fiyat yok</Text></>}
    <Text style={s.totalLabel}>{card.complete ? 'Sepet toplamı' : 'Bu mağazada eksik ürün var'}</Text>
    {cardNote(card.store) && card.rows.some((line) => line.offer) && <Text style={s.cardNote}>Bu fiyatlar için {cardNote(card.store)}</Text>}
    <View style={s.rows}>
      {card.rows.map((line) => <View key={line.barcode} style={s.row}>
        <View style={s.rowText}>
          <Text style={s.rowName} numberOfLines={2}>{line.item?.name || 'Listede olmayan ürün'}</Text>
          <Text style={s.rowMeta}>{line.qty} adet{line.offer?.member ? ' · ' + (line.offer.member_label || 'Kart fiyatı') : ''}</Text>
          {line.offer && <StoreLink offer={line.offer} />}
        </View>
        {line.offer ? <Text style={s.rowPrice}>{tl(line.offer.cents * line.qty)}</Text> : <Text style={s.rowMissing}>Fiyat yok</Text>}
      </View>)}
    </View>
  </View>;
}

export default function DrugstoreBasketScreen({ navigation }) {
  const insets = useSafeAreaInsets();
  const { width: screenW } = useWindowDimensions();
  const { items, loading, error, ready, load, basket, setQty, memberships, count } = useDrugstore();
  const [page, setPage] = useState(0);
  const [now, setNow] = useState(Date.now());
  useEffect(() => { load(true).then(() => setNow(Date.now())); }, []); // fresh prices whenever the basket opens
  const comparison = useMemo(() => compareDrugstoreBasket(items, basket, memberships, now), [items, basket, memberships, now]);
  const cards = useMemo(() => basketCards(comparison), [comparison]);
  const cardW = Math.min(screenW, 480) - 56;
  const gap = 12;
  const toProducts = () => navigation.navigate('Hub', { screen: 'Drugstores' });
  const cardNames = memberships.map((x) => STORE_NAMES[x]).filter(Boolean);

  return <View style={[s.screen, { paddingTop: insets.top }]}>
    <Header title="Bakım sepetim" back onBack={() => navigation.navigate('BasketHome')} />
    {!ready || (loading && !items.length) ? <View style={s.state}><ActivityIndicator color={T.ink} /><Text style={s.meta}>Fiyatlar yükleniyor…</Text></View>
      : error && !items.length ? <View style={s.state}><Text style={s.error}>Fiyatlar şu an yüklenemedi.</Text><Pressable accessibilityRole="button" onPress={() => load(true)} style={s.primary}><Text style={s.primaryText}>Tekrar dene</Text></Pressable></View>
      : !count ? <View style={s.state}><Text style={s.title}>Bakım sepetin boş</Text><Text style={s.meta}>Birden fazla ürün alacaksan sepete ekle; hangi mağazada toplamın en ucuz olduğunu gösterelim.</Text>
          <Pressable accessibilityRole="button" onPress={toProducts} style={s.primary}><Text style={s.primaryText}>Ürünleri keşfet</Text><Icon name="chevR" s={18} c={T.ink} /></Pressable></View>
      : <ScrollView contentContainerStyle={{ paddingBottom: 28 }}>
        <Text style={s.added}>Sepetine {count} ürün eklendi</Text>
        <Text style={s.sub}>En ucuz sepet önce. Diğer mağazalar için kaydır.</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} snapToInterval={cardW + gap} decelerationRate="fast" disableIntervalMomentum
          contentContainerStyle={{ paddingHorizontal: 20, gap }} scrollEventThrottle={32}
          onScroll={(e) => setPage(Math.round(e.nativeEvent.contentOffset.x / (cardW + gap)))}>
          {cards.map((card, i) => <StoreCard key={card.store} card={card} rank={i + 1} width={cardW} />)}
        </ScrollView>
        <View style={s.dots}>{cards.map((card, i) => <View key={card.store} style={[s.dot, i === page && s.dotOn]} />)}</View>

        <Text style={s.section}>Ürünlerin</Text>
        {comparison.lines.map((line) => <View key={line.barcode} style={s.line}>
          <SourcePhoto uri={line.item?.image_url} label={line.item?.name || ''} width={48} height={48} fit="contain" />
          <Text style={s.lineName} numberOfLines={2}>{line.item?.name || 'Listede olmayan ürün · ' + line.barcode}</Text>
          <Quantity qty={line.qty} onChange={(qty) => setQty(line.barcode, qty)} name={line.item?.name || 'Ürün'} />
        </View>)}
        <Pressable accessibilityRole="button" onPress={toProducts} style={s.more}><Icon name="plus" s={16} c={T.ink} /><Text style={s.moreText}>Ürün ekle</Text></Pressable>
        <Text style={s.note}>{cardNames.length ? 'Kartlı fiyatlar: ' + cardNames.join(', ') + '. ' : 'Kart seçilmedi, normal fiyatlar. '}Yalnızca son 7 günde kontrol edilmiş, stokta görünen fiyatlar. Kargo ve sepet kampanyaları dahil değil; ödeme öncesi mağazada doğrula.</Text>
      </ScrollView>}
  </View>;
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: T.bg },
  state: { padding: 28, alignItems: 'center', gap: 12 },
  title: { fontFamily: font.extrabold, fontSize: 18, color: T.ink },
  meta: { fontFamily: font.medium, fontSize: 12, lineHeight: 18, color: T.sub, textAlign: 'center' },
  error: { fontFamily: font.medium, fontSize: 12, color: T.red },
  primary: { backgroundColor: T.amber, paddingVertical: 14, paddingHorizontal: 18, borderRadius: 16, flexDirection: 'row', alignItems: 'center', gap: 10 },
  primaryText: { fontFamily: font.extrabold, color: T.ink, fontSize: 14 },
  added: { fontFamily: font.extrabold, fontSize: 24, letterSpacing: -0.6, color: T.ink, paddingHorizontal: 20, marginTop: 6 },
  sub: { fontFamily: font.medium, fontSize: 12, color: T.sub, paddingHorizontal: 20, marginTop: 4, marginBottom: 14 },
  card: { backgroundColor: T.white, borderRadius: 24, borderWidth: 1, borderColor: T.line, padding: 18 },
  cardBest: { borderColor: T.green, borderWidth: 2 },
  cardHead: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  rank: { fontFamily: font.extrabold, fontSize: 14, color: T.sub },
  cardStore: { fontFamily: font.extrabold, fontSize: 18, color: T.ink },
  bestTag: { backgroundColor: T.green, borderRadius: 7, paddingHorizontal: 8, paddingVertical: 3, marginLeft: 'auto' }, bestText: { fontFamily: font.extrabold, fontSize: 11, color: T.white },
  total: { fontFamily: font.extrabold, fontSize: 34, letterSpacing: -1, color: T.ink, marginTop: 12 }, totalBest: { color: T.green },
  totalLabel: { fontFamily: font.medium, fontSize: 11, color: T.sub, marginTop: 2 },
  cardNote: { fontFamily: font.semibold, fontSize: 12, color: T.ink, marginTop: 6 },
  incomplete: { fontFamily: font.extrabold, fontSize: 20, color: T.red, marginTop: 14 },
  rows: { marginTop: 14 },
  row: { flexDirection: 'row', gap: 12, alignItems: 'flex-start', borderTopWidth: 1, borderColor: T.line, paddingVertical: 12 },
  rowText: { flex: 1, minWidth: 0 },
  rowName: { fontFamily: font.bold, fontSize: 13, lineHeight: 18, color: T.ink },
  rowMeta: { fontFamily: font.medium, fontSize: 11, color: T.sub, marginTop: 3 },
  link: { fontFamily: font.semibold, fontSize: 11, color: T.sub, textDecorationLine: 'underline', marginTop: 6 },
  rowPrice: { fontFamily: font.extrabold, fontSize: 16, color: T.ink },
  rowMissing: { fontFamily: font.semibold, fontSize: 12, color: T.red },
  dots: { flexDirection: 'row', justifyContent: 'center', gap: 6, marginTop: 12 },
  dot: { width: 7, height: 7, borderRadius: 4, backgroundColor: T.line }, dotOn: { backgroundColor: T.ink, width: 18 },
  section: { fontFamily: font.extrabold, fontSize: 16, color: T.ink, paddingHorizontal: 20, marginTop: 24, marginBottom: 6 },
  line: { flexDirection: 'row', alignItems: 'center', gap: 12, marginHorizontal: 20, paddingVertical: 10, borderBottomWidth: 1, borderColor: T.line },
  lineName: { flex: 1, minWidth: 0, fontFamily: font.semibold, fontSize: 13, color: T.ink },
  more: { flexDirection: 'row', alignItems: 'center', gap: 8, marginHorizontal: 20, paddingVertical: 14 }, moreText: { fontFamily: font.bold, fontSize: 13, color: T.ink },
  note: { fontFamily: font.medium, fontSize: 11, lineHeight: 17, color: T.sub, paddingHorizontal: 20, marginTop: 6 },
});
