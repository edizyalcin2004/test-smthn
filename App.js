// Doybi on the phone. The screens are the live ones from pryce-backend (web/app),
// so a design change there is on every phone at once and there is one app to look after.
// This file adds what a web page cannot do: the platforms' own apps, vibration, copy,
// the Android back button, the notch, and a screen for when there is no internet.
import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, AppState, BackHandler, Image, Keyboard, Linking, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import * as Haptics from 'expo-haptics';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { initialWindowMetrics, SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { WebView } from 'react-native-webview';

import { version } from './package.json';
import { START, edges, hello, message, where } from './src/links';

SplashScreen.preventAutoHideAsync().catch(() => {});

const STALE = 45 * 60 * 1000; // away longer than this: load fresh prices on return

function Doybi() {
  const { top, bottom } = useSafeAreaInsets();
  const web = useRef(null), canGoBack = useRef(false), left = useRef(0);
  const [state, setState] = useState('loading'); // loading | ready | offline
  const [round, setRound] = useState(0), [keys, setKeys] = useState(0);
  const first = useRef(hello({ os: Platform.OS, version, top, bottom })).current;

  const ready = useCallback(() => { setState('ready'); SplashScreen.hideAsync().catch(() => {}); }, []);
  const offline = useCallback(() => { setState('offline'); SplashScreen.hideAsync().catch(() => {}); }, []);
  const again = useCallback(() => { canGoBack.current = false; setState('loading'); setRound((n) => n + 1); }, []);

  useEffect(() => { web.current?.injectJavaScript(edges({ top, bottom })); }, [top, bottom]);

  // A page that never answers must not leave the splash up for ever.
  useEffect(() => {
    if (state !== 'loading') return undefined;
    const t = setTimeout(offline, 20000);
    return () => clearTimeout(t);
  }, [state, round, offline]);

  useEffect(() => {
    const sub = AppState.addEventListener('change', (s) => {
      if (s !== 'active') { left.current ||= Date.now(); return; }
      const away = left.current ? Date.now() - left.current : 0;
      left.current = 0;
      if (away > STALE) web.current?.reload();
      else web.current?.injectJavaScript("dispatchEvent(new Event('focus'));true;"); // "Sipariş verdin mi?"
    });
    return () => sub.remove();
  }, []);

  useEffect(() => {
    if (Platform.OS !== 'android') return undefined;
    const back = BackHandler.addEventListener('hardwareBackPress', () => {
      if (state !== 'ready' || !canGoBack.current) return false;
      web.current?.goBack();
      return true;
    });
    // Drawn edge to edge, Android no longer makes room for the keyboard by itself.
    const up = Keyboard.addListener('keyboardDidShow', (e) => setKeys(e.endCoordinates.height));
    const down = Keyboard.addListener('keyboardDidHide', () => setKeys(0));
    return () => { back.remove(); up.remove(); down.remove(); };
  }, [state]);

  const route = useCallback((req) => {
    const to = where(req.url);
    if (to === 'open') Linking.openURL(req.url).catch(() => {});
    return to === 'stay';
  }, []);

  const hear = useCallback(({ nativeEvent: e }) => {
    const m = message(e.url, e.data);
    if (!m) return;
    if (m.t === 'ready') ready();
    if (m.t === 'buzz') Haptics.selectionAsync().catch(() => {});
    if (m.t === 'copy') Clipboard.setStringAsync(m.text).catch(() => {});
  }, [ready]);

  return (
    <View style={[s.all, { paddingBottom: keys }]}>
      {state !== 'offline' && (
        <WebView
          key={round}
          ref={web}
          source={{ uri: START }}
          style={s.all}
          originWhitelist={['*']} // `route` below decides; the default would hand unknown schemes to the phone
          injectedJavaScriptBeforeContentLoaded={first}
          onShouldStartLoadWithRequest={route}
          setSupportMultipleWindows={false}
          onMessage={hear}
          onNavigationStateChange={(n) => { canGoBack.current = n.canGoBack; }}
          onError={offline}
          onHttpError={({ nativeEvent: e }) => { if (e.statusCode >= 400 && where(e.url) === 'stay' && e.url.split(/[?#]/)[0] === START) offline(); }}
          onContentProcessDidTerminate={again}
          onRenderProcessGone={again}
          allowsBackForwardNavigationGestures
          contentInsetAdjustmentBehavior="never"
          automaticallyAdjustContentInsets={false}
          decelerationRate="normal"
          hideKeyboardAccessoryView
          overScrollMode="never"
          allowFileAccess={false}
          mixedContentMode="never"
          showsHorizontalScrollIndicator={false}
        />
      )}
      {state === 'loading' && round > 0 && <View style={[StyleSheet.absoluteFill, s.mid]}><ActivityIndicator size="large" color={NAVY} /></View>}
      {state === 'offline' && (
        <View style={[s.all, s.mid, { paddingTop: top, paddingBottom: bottom }]}>
          <Image source={require('./assets/mascot.png')} style={s.mascot} accessibilityIgnoresInvertColors />
          <Text style={s.h}>Bağlanamadık</Text>
          <Text style={s.p}>İnternetini kontrol et, sonra tekrar dene.</Text>
          <Pressable style={({ pressed }) => [s.btn, pressed && { opacity: 0.8 }]} onPress={again} accessibilityRole="button">
            <Text style={s.btnText}>Tekrar dene</Text>
          </Pressable>
        </View>
      )}
      <StatusBar style="dark" />
    </View>
  );
}

export default function App() {
  return <SafeAreaProvider initialMetrics={initialWindowMetrics}><Doybi /></SafeAreaProvider>;
}

const NAVY = '#0a2741';
const s = StyleSheet.create({
  all: { flex: 1, backgroundColor: '#fff' },
  mid: { alignItems: 'center', justifyContent: 'center', paddingHorizontal: 34, backgroundColor: '#fff' },
  mascot: { width: 200, height: 200, resizeMode: 'contain', marginBottom: 18 },
  h: { fontSize: 25, fontWeight: '800', color: NAVY, letterSpacing: -0.6 },
  p: { fontSize: 15, color: '#56677a', textAlign: 'center', marginTop: 8, marginBottom: 24 },
  btn: { minHeight: 54, borderRadius: 27, backgroundColor: NAVY, paddingHorizontal: 32, justifyContent: 'center' },
  btnText: { color: '#fff', fontSize: 16, fontWeight: '800' },
});
