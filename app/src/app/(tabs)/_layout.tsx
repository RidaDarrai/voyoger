import { Tabs, useRouter } from 'expo-router';
import { Compass, House, Luggage, User } from 'lucide-react-native';
import type { ComponentProps } from 'react';
import { Pressable, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';

import { color } from '@/theme';
import { T } from '@/ui';

const tabs = {
  home: { label: 'Home', icon: House },
  explore: { label: 'Explore', icon: Compass },
  trips: { label: 'Trips', icon: Luggage },
  profile: { label: 'Profile', icon: User },
};
type BarProps = Parameters<NonNullable<ComponentProps<typeof Tabs>['tabBar']>>[0];

function Bar({ state }: BarProps) {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const height = 80 + Math.max(useSafeAreaInsets().bottom, 12);
  return (
    <View style={{ height, marginTop: -20 }}>
      <Svg
        width={width}
        height={height}
        viewBox={`0 0 390 ${height}`}
        preserveAspectRatio="none"
        style={{ position: 'absolute', filter: 'drop-shadow(0 -6px 14px rgba(20,60,70,0.16))' }}>
        <Path d={`M0 ${height}V46C0 24 14 17 44 12Q195 -8 346 12C376 17 390 24 390 46V${height}Z`} fill="#FFFFFF" />
      </Svg>
      <View style={{ flexDirection: 'row', paddingHorizontal: 14, paddingTop: 17 }}>
        {state.routes.map((route, i) => {
          const { label, icon: Icon } = tabs[route.name as keyof typeof tabs];
          const on = state.index === i;
          const ink = on ? color.primary : color.muted;
          return (
            <Pressable
              key={route.key}
              role="tab"
              aria-label={label}
              aria-selected={on}
              onPress={() => router.navigate(`/${route.name as keyof typeof tabs}`)}
              style={{ flex: 1, minHeight: 56, alignItems: 'center', justifyContent: 'center', gap: 4 }}>
              <Icon size={26} strokeWidth={1.8} color={ink} fill={on ? color.mint : 'none'} />
              <T size={14} w={on ? 700 : 500} tint={ink}>
                {label}
              </T>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

export default function Layout() {
  return (
    <Tabs
      tabBar={(props) => <Bar {...props} />}
      screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: color.white } }}>
      <Tabs.Screen name="home" />
      <Tabs.Screen name="explore" />
      <Tabs.Screen name="trips" />
      <Tabs.Screen name="profile" />
    </Tabs>
  );
}
