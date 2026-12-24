import { useState } from 'react';
import { View, Text, Image } from 'react-native';
import { T, font } from '../theme/tokens';
import { Icon } from './icons';
import { sourceImageUrl } from '../lib/sourceImages';

export default function SourcePhoto({ uri, label, width = 96, height = width, radius = 14, fit = 'cover' }) {
  const [failed, setFailed] = useState(null);
  const blocked = (process.env.EXPO_PUBLIC_DISABLED_IMAGE_HOSTS || '').split(',').map((s) => s.trim());
  const source = process.env.EXPO_PUBLIC_SHOW_IMAGES === '0' ? null : sourceImageUrl(uri, blocked);
  const style = { width, height, borderRadius: radius, backgroundColor: fit === 'contain' ? T.white : T.blueSoft2 };
  if (!source || failed === source) return <View accessibilityLabel="Fotoğraf bulunmuyor" style={[style, { alignItems: 'center', justifyContent: 'center', gap: 6 }]}>
    <Icon name="bag" s={22} c={T.sub} /><Text style={{ fontFamily: font.medium, fontSize: 9, color: T.sub }}>Fotoğraf yok</Text>
  </View>;
  return <View style={[style, { padding: fit === 'contain' ? 8 : 0, overflow: 'hidden' }]}>
    <Image source={{ uri: source }} accessibilityLabel={label} resizeMode={fit} style={{ width: '100%', height: '100%' }} onError={() => setFailed(source)} />
  </View>;
}
