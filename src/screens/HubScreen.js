import { View, Text, StyleSheet } from 'react-native';
import Svg, { Rect, Path, Circle } from 'react-native-svg';
import { T, font } from '../theme/tokens';
import { Screen, Title } from '../components/ui';
import { Mascot } from '../components/Art';
import { Icon } from '../components/icons';
import { PressScale } from '../lib/motion';

function RestaurantArt() {
  return <Svg width={90} height={76} viewBox="0 0 116 98" accessibilityElementsHidden>
    <Circle cx="59" cy="51" r="43" fill={T.paper} />
    <Path d="M30 47c0-17 13-28 29-28s29 11 29 28z" fill={T.amber} stroke={T.ink} strokeWidth="2" strokeLinejoin="round" />
    <Path d="M44 32l3-2M59 27l2 3M72 33l3-1" stroke={T.ink} strokeWidth="2" strokeLinecap="round" />
    <Path d="M28 54l11 5 10-5 10 5 10-5 10 5 11-5" fill={T.blueSoft} stroke={T.ink} strokeWidth="2" strokeLinejoin="round" />
    <Rect x="29" y="61" width="60" height="10" rx="5" fill={T.ink} />
    <Path d="M30 76h58c-1 9-8 12-16 12H46c-8 0-15-3-16-12z" fill={T.amber} stroke={T.ink} strokeWidth="2" strokeLinejoin="round" />
    <Path d="M99 16v10M94 21h10" stroke={T.gold} strokeWidth="2" strokeLinecap="round" />
  </Svg>;
}

function CareArt() {
  return <Svg width={90} height={76} viewBox="0 0 116 98" accessibilityElementsHidden>
    <Circle cx="59" cy="51" r="43" fill={T.blueSoft} />
    <Rect x="20" y="34" width="30" height="51" rx="10" fill={T.white} stroke={T.ink} strokeWidth="2" />
    <Path d="M29 34V22h15v12M36 22v-9h22v7H37" fill={T.amber} stroke={T.ink} strokeWidth="2" strokeLinejoin="round" />
    <Rect x="26" y="49" width="18" height="19" rx="4" fill={T.amber} />
    <Path d="M62 31h31l-4 46H66z" fill={T.paper} stroke={T.ink} strokeWidth="2" strokeLinejoin="round" />
    <Rect x="66" y="77" width="23" height="9" rx="2" fill={T.ink} />
    <Path d="M72 49h11M71 55h13" stroke={T.ink} strokeWidth="2" strokeLinecap="round" />
    <Path d="M99 16v10M94 21h10" stroke={T.gold} strokeWidth="2" strokeLinecap="round" />
  </Svg>;
}

export default function HubScreen({ navigation }) {
  return <Screen contentStyle={s.page}>
    <View style={s.brand}><Text style={s.wordmark}>doybi<Text style={s.dot}>.</Text></Text><Text style={s.eyebrow}>SENİN SEÇİMİN</Text></View>
    <View style={s.intro}>
      <Title accent="başlayalım?">Nereden</Title>
      <Text style={s.lead}>Yemekte de bakımda da,{'\n'}aynı ürün için daha fazlasını ödeme.</Text>
    </View>
    <PressScale accessibilityRole="button" accessibilityLabel="Restoranlar, yemek fiyatlarını karşılaştır" onPress={() => navigation.navigate('Restaurants')} style={[s.card, s.food]}>
      <View style={s.cardTop}><View style={s.tag}><Text style={s.tagText}>YEMEK</Text></View><RestaurantArt /></View>
      <Text style={s.cardTitle}>Restoranlar</Text>
      <Text style={s.description}>Canının çektiğini seç.{'\n'}Sepetini platformlar arasında karşılaştır.</Text>
      <View style={s.cta}><Text style={s.ctaText}>Restoranları keşfet</Text><Icon name="chevR" s={18} c={T.ink} /></View>
    </PressScale>
    <PressScale accessibilityRole="button" accessibilityLabel="Kozmetik ve bakım, Rossmann Gratis Watsons Mion fiyatlarını karşılaştır" onPress={() => navigation.navigate('Drugstores')} style={[s.card, s.care]}>
      <View style={s.cardTop}><View style={[s.tag, s.newTag]}><Text style={s.tagText}>YENİ · BAKIM</Text></View><CareArt /></View>
      <Text style={s.cardTitle}>Kozmetik & bakım</Text>
      <Text style={s.description}>Bakım rutinini seç.{'\n'}Aynı ürünü farklı mağazalarda karşılaştır.</Text>
      <Text style={s.stores}>Rossmann · Gratis · Watsons · Mion</Text>
      <View style={s.cta}><Text style={s.ctaText}>Ürünleri keşfet</Text><Icon name="chevR" s={18} c={T.ink} /></View>
    </PressScale>
    <View style={s.footer}><Mascot size={44} /><Text style={s.footerText}>İyi seçimler, küçük mutluluklar.</Text></View>
  </Screen>;
}
const s = StyleSheet.create({
  page: { paddingHorizontal: 22, paddingBottom: 28 },
  brand: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 12 },
  wordmark: { fontFamily: font.extrabold, fontSize: 30, color: T.ink, letterSpacing: -1.5 },
  dot: { color: T.gold }, eyebrow: { fontFamily: font.bold, fontSize: 9, letterSpacing: 1.5, color: T.sub },
  intro: { marginTop: 18, marginBottom: 18 }, lead: { fontFamily: font.medium, fontSize: 14, lineHeight: 22, color: T.sub, marginTop: 12 },
  card: { borderRadius: 26, padding: 18, marginBottom: 14, borderWidth: 1, borderColor: T.line },
  food: { backgroundColor: T.cream }, care: { backgroundColor: T.white },
  cardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', height: 64 },
  tag: { backgroundColor: T.amber, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8 }, newTag: { backgroundColor: T.blueSoft },
  tagText: { color: T.ink, fontFamily: font.extrabold, fontSize: 10, letterSpacing: 1 },
  cardTitle: { fontFamily: font.extrabold, fontSize: 25, letterSpacing: -0.8, color: T.ink, marginTop: 8 },
  description: { fontFamily: font.medium, fontSize: 13, lineHeight: 21, color: T.sub, marginTop: 8 },
  stores: { fontFamily: font.bold, fontSize: 11, lineHeight: 18, color: T.ink, marginTop: 12 },
  cta: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 14, paddingTop: 12, borderTopWidth: 1, borderColor: T.line },
  ctaText: { fontFamily: font.extrabold, fontSize: 13, color: T.ink },
  footer: { flexDirection: 'row', gap: 10, alignItems: 'center', justifyContent: 'center', marginTop: 4 },
  footerText: { fontFamily: font.medium, fontSize: 11, color: T.sub },
});
