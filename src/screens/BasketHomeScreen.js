// Sepetim tab (UX review, general comments): one place for both baskets.
// Empty basket -> "start a basket for food / cosmetics"; filled -> open it.
import { View, Text, StyleSheet } from 'react-native';
import { T, font } from '../theme/tokens';
import { Screen, Title } from '../components/ui';
import { Icon } from '../components/icons';
import { PressScale } from '../lib/motion';
import { useCompare } from './CompareScreen';
import { useDrugstore } from '../state/DrugstoreBasket';

function BasketCard({ tag, title, line, cta, onPress, tone }) {
  return <PressScale accessibilityRole="button" accessibilityLabel={title + ', ' + cta} onPress={onPress} style={[s.card, tone]}>
    <View style={s.tag}><Text style={s.tagText}>{tag}</Text></View>
    <Text style={s.title}>{title}</Text>
    <Text style={s.line}>{line}</Text>
    <View style={s.cta}><Text style={s.ctaText}>{cta}</Text><Icon name="chevR" s={18} c={T.ink} /></View>
  </PressScale>;
}

export default function BasketHomeScreen({ navigation }) {
  const { restaurant, basket } = useCompare();
  const { count: careCount } = useDrugstore();
  const foodCount = Object.values(basket).reduce((n, line) => n + line.qty, 0);
  const openFood = () => foodCount && restaurant
    ? navigation.navigate('Compare', { screen: 'Basket' })
    : navigation.navigate('Hub', { screen: 'Restaurants' });
  const openCare = () => careCount ? navigation.navigate('DrugstoreBasket') : navigation.navigate('Hub', { screen: 'Drugstores' });
  return <Screen contentStyle={s.page}>
    <View style={s.intro}>
      <Title accent="sepetim">Benim</Title>
      <Text style={s.lead}>Birden fazla ürün alacaksan sepet yap;{'\n'}nerede daha ucuz olduğunu gösterelim.</Text>
    </View>
    <BasketCard tag="YEMEK" tone={s.food}
      title={foodCount ? `${foodCount} ürün · ${restaurant?.name || 'Yemek sepeti'}` : 'Yemek için sepete başla'}
      line={foodCount ? 'Sepetini platformlar arasında karşılaştır.' : 'Restoranını seç, menüden ekle.'}
      cta={foodCount ? 'Yemek sepetini aç' : 'Restoranları keşfet'} onPress={openFood} />
    <BasketCard tag="BAKIM" tone={s.care}
      title={careCount ? `${careCount} ürün · Bakım sepeti` : 'Kozmetik için sepete başla'}
      line={careCount ? 'Toplamın en ucuz olduğu mağazayı gör.' : 'Rossmann · Gratis · Watsons · Mion'}
      cta={careCount ? 'Bakım sepetini aç' : 'Ürünleri keşfet'} onPress={openCare} />
  </Screen>;
}

const s = StyleSheet.create({
  page: { paddingHorizontal: 22, paddingBottom: 28 },
  intro: { marginTop: 18, marginBottom: 18 }, lead: { fontFamily: font.medium, fontSize: 14, lineHeight: 22, color: T.sub, marginTop: 12 },
  card: { borderRadius: 26, padding: 18, marginBottom: 14, borderWidth: 1, borderColor: T.line },
  food: { backgroundColor: T.cream }, care: { backgroundColor: T.white },
  tag: { alignSelf: 'flex-start', backgroundColor: T.amber, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8 },
  tagText: { color: T.ink, fontFamily: font.extrabold, fontSize: 10, letterSpacing: 1 },
  title: { fontFamily: font.extrabold, fontSize: 22, letterSpacing: -0.6, color: T.ink, marginTop: 12 },
  line: { fontFamily: font.medium, fontSize: 13, lineHeight: 20, color: T.sub, marginTop: 6 },
  cta: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 14, paddingTop: 12, borderTopWidth: 1, borderColor: T.line },
  ctaText: { fontFamily: font.extrabold, fontSize: 13, color: T.ink },
});
