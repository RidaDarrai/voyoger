import { Linking, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import credits from '@assets/credits.json';
import { color } from '@/theme';
import { Back, T, Title } from '@/ui';

export default function Credits() {
  const inset = useSafeAreaInsets();
  const link = (label: string, url: string, w: 400 | 600 = 400) => (
    <T w={w} role="link" onPress={() => Linking.openURL(url)} style={{ textDecorationLine: 'underline' }}>
      {label}
    </T>
  );
  return (
    <ScrollView contentContainerStyle={{ paddingTop: inset.top + 12, paddingHorizontal: 20, paddingBottom: inset.bottom + 24, gap: 14 }}>
      <Back />
      <Title size={32}>Photo and map credits</Title>
      <T>
        Maps © {link('OpenStreetMap contributors', 'https://www.openstreetmap.org/copyright')}. These photos are from
        Wikimedia Commons, cropped to fit, with the clouds lightened. Other place photos show their credit on the place
        itself. The welcome photo is by Haris khan on Unsplash.
      </T>
      {credits.map((credit) => (
        <View key={credit.page} style={{ paddingVertical: 10, borderTopWidth: 1, borderColor: color.line }}>
          {link(credit.name, credit.page, 600)}
          <T tint={color.muted}>
            {credit.author}, {link(credit.license, credit.licensePage)}
          </T>
        </View>
      ))}
    </ScrollView>
  );
}
