import { BricolageGrotesque_700Bold } from '@expo-google-fonts/bricolage-grotesque';
import { ComforterBrush_400Regular } from '@expo-google-fonts/comforter-brush';
import {
  Figtree_400Regular,
  Figtree_500Medium,
  Figtree_600SemiBold,
  Figtree_700Bold,
} from '@expo-google-fonts/figtree';
import { Poppins_700Bold } from '@expo-google-fonts/poppins';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Platform } from 'react-native';

import { IncomingShare } from '@/incoming-share';
import { color } from '@/theme';

export default function Layout() {
  const [ready, failed] = useFonts({
    BricolageGrotesque_700Bold,
    ComforterBrush_400Regular,
    Figtree_400Regular,
    Figtree_500Medium,
    Figtree_600SemiBold,
    Figtree_700Bold,
    Poppins_700Bold,
  });
  if (!ready && !failed) return null;
  return (
    <>
      <StatusBar style="auto" />
      {Platform.OS === 'android' && <IncomingShare />}
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: color.white } }}>
        <Stack.Screen
          name="add"
          options={{
            presentation: 'transparentModal',
            animation: 'fade',
            contentStyle: { backgroundColor: 'transparent' },
          }}
        />
      </Stack>
    </>
  );
}
