import { useRef } from 'react';
import { View, Text, Pressable, Animated, StyleSheet, Platform } from 'react-native';
import { T, font } from '../theme/tokens';
import { TabIcon } from '../components/icons';
import { useCompare } from '../screens/CompareScreen';
import { useDrugstore } from '../state/DrugstoreBasket';

// route name -> design tab-icon glyph
// UX review #2: Compare (food flow) is entered from the Hub, so it has no tab;
// Tasarruf lives inside Hesabım. Sepetim holds both baskets.
const HIDDEN = new Set(['Compare']);
const TAB_ICONS = {
  Hub:     'home',
  Deals:   'deals',
  Basket:  'basket',
  Account: 'account',
};
// Doybi design labels (Turkish), by route name.
const TAB_LABELS = {
  Hub:     'Hub',
  Deals:   'Fırsatlar',
  Basket:  'Sepetim',
  Account: 'Hesabım',
};

function TabItem({ route, isFocused, descriptor, onPress, onLongPress, badge }) {
  const scale = useRef(new Animated.Value(1)).current;
  const { options } = descriptor;
  const label = options.tabBarLabel ?? TAB_LABELS[route.name] ?? options.title ?? route.name;
  const iconName = TAB_ICONS[route.name] ?? 'home';

  const pressIn = () =>
    Animated.spring(scale, { toValue: 0.94, useNativeDriver: true, speed: 50, bounciness: 0 }).start();
  const pressOut = () =>
    Animated.spring(scale, { toValue: 1, useNativeDriver: true, speed: 50, bounciness: 6 }).start();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={isFocused ? { selected: true } : {}}
      accessibilityLabel={options.tabBarAccessibilityLabel}
      onPress={onPress}
      onLongPress={onLongPress}
      onPressIn={pressIn}
      onPressOut={pressOut}
      style={s.pressable}
    >
      <Animated.View style={[s.item, { transform: [{ scale }] }]}>
        <View>
          <TabIcon name={iconName} active={isFocused} />
          {badge > 0 && <View style={s.badge}><Text style={s.badgeText}>{badge > 99 ? '99+' : badge}</Text></View>}
        </View>
        <Text style={[s.label, isFocused ? s.labelActive : s.labelInactive]} numberOfLines={1}>
          {label}
        </Text>
      </Animated.View>
    </Pressable>
  );
}

export default function TabBar({ state, descriptors, navigation, insets }) {
  const { basket } = useCompare();
  const { count: careCount } = useDrugstore();
  const basketCount = Object.values(basket).reduce((n, line) => n + line.qty, 0) + careCount;
  // The food flow (hidden Compare tab) is part of the Hub journey.
  const activeName = HIDDEN.has(state.routes[state.index]?.name) ? 'Hub' : state.routes[state.index]?.name;
  return (
    <View style={[s.outer, { paddingBottom: Math.max(insets.bottom, 10) }]}>
      <View style={s.pill}>
        {state.routes.map((route) => {
          if (HIDDEN.has(route.name)) return null;
          const isFocused = activeName === route.name;
          const descriptor = descriptors[route.key];

          const onPress = () => {
            const event = navigation.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
            if (route.name === 'Hub' && !event.defaultPrevented) {
              navigation.navigate('Hub', { screen: 'HubHome' });
            } else if (route.name === 'Basket' && !event.defaultPrevented) {
              navigation.navigate('Basket', { screen: 'BasketHome' });
            } else if (!isFocused && !event.defaultPrevented) {
              navigation.navigate({ name: route.name, merge: true });
            }
          };
          const onLongPress = () => navigation.emit({ type: 'tabLongPress', target: route.key });

          return (
            <TabItem
              key={route.key}
              route={route}
              isFocused={isFocused}
              descriptor={descriptor}
              onPress={onPress}
              onLongPress={onLongPress}
              badge={route.name === 'Basket' ? basketCount : 0}
            />
          );
        })}
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  outer: {
    backgroundColor: T.bg,
    paddingHorizontal: 14,
    paddingTop: 8,
  },
  pill: {
    backgroundColor: T.navy,
    borderRadius: 23,
    paddingHorizontal: 8,
    paddingTop: 11,
    paddingBottom: 12,
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    ...Platform.select({
      ios: { shadowColor: T.navy, shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.08, shadowRadius: 18 },
      android: { elevation: 12 },
      default: {},
    }),
  },
  pressable: { flex: 1, alignItems: 'center' },
  item: { alignItems: 'center', justifyContent: 'center', paddingVertical: 2, paddingHorizontal: 6, gap: 4 },
  label: { fontSize: 10.5, marginTop: 1 },
  labelActive: { fontFamily: font.semibold, color: '#fff' },
  labelInactive: { fontFamily: font.medium, color: '#AEBBC2' },
  badge: { position: 'absolute', top: -5, right: -10, minWidth: 18, height: 18, borderRadius: 9, paddingHorizontal: 4, backgroundColor: T.yellow, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: T.navy },
  badgeText: { fontFamily: font.extrabold, fontSize: 9.5, color: T.navy },
});
