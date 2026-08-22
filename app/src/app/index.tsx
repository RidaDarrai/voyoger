import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { Image, Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import sea from '@assets/sea.jpg';
import { color, font } from '@/theme';
import { T } from '@/ui';

export default function Welcome() {
  const router = useRouter();
  const { width, height } = useWindowDimensions();
  const inset = useSafeAreaInsets();
  return (
    <View style={{ flex: 1, backgroundColor: '#0C7F80', alignItems: 'center' }}>
      <Image source={sea} style={{ position: 'absolute', width, height }} />
      <LinearGradient
        colors={['rgba(4,48,54,0.55)', 'rgba(4,48,54,0.38)', 'rgba(4,48,54,0)', 'rgba(4,48,54,0)', 'rgba(4,48,54,0.45)']}
        locations={[0, 0.36, 0.48, 0.72, 1]}
        style={StyleSheet.absoluteFill}
      />
      <Text style={{ marginTop: inset.top + 24, fontFamily: font.logo, fontSize: 34, color: color.white }}>vo.</Text>
      <Text
        role="heading"
        numberOfLines={1}
        adjustsFontSizeToFit
        style={{
          marginTop: height * 0.08,
          paddingHorizontal: 16,
          // Room for the long tails of the y and g
          paddingBottom: 24,
          marginBottom: -24,
          fontFamily: font.script,
          fontSize: Math.min(128, width * 0.328),
          lineHeight: Math.min(154, width * 0.395),
          color: color.white,
        }}>
        voyoger
      </Text>
      <T size={19} w={600} tint={color.white}>
        Plan with ai guidance
      </T>
      <Pressable
        role="button"
        onPress={() => router.replace('/home')}
        style={{
          position: 'absolute',
          bottom: Math.max(72, inset.bottom + 40),
          width: 200,
          height: 56,
          borderRadius: 16,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: '#0B756C',
          boxShadow: '0 6px 20px rgba(2,38,42,0.35)',
        }}>
        <T size={19} w={600} tint={color.white}>
          Explore
        </T>
      </Pressable>
    </View>
  );
}
