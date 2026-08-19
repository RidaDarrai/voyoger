import { useRouter, type Href } from 'expo-router';
import { CalendarDays, ChevronRight, Clapperboard, MapPin, Route, X } from 'lucide-react-native';
import { Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { color } from '@/theme';
import { Round, Sheet, T, Title } from '@/ui';

const choices: { title: string; text: string; icon: typeof X; fill: string; href: Href }[] = [
  { title: 'Import a video', text: 'Get places from a reel or TikTok', icon: Clapperboard, fill: color.yellow, href: '/import' },
  { title: 'Plan a trip', text: 'Choose a place and number of days', icon: CalendarDays, fill: color.mint, href: '/plan' },
  { title: 'Add a place', text: 'Search by name or address', icon: MapPin, fill: color.pink, href: '/find' },
  { title: 'Browse trips', text: 'Copy an itinerary someone shared', icon: Route, fill: color.surface, href: '/browse' },
];

export default function Add() {
  const router = useRouter();
  const inset = useSafeAreaInsets();
  const close = () => (router.canGoBack() ? router.back() : router.replace('/home'));
  return (
    <View style={{ flex: 1, backgroundColor: 'rgba(12,28,26,0.55)' }}>
      <Pressable aria-label="Close" onPress={close} style={{ flex: 1 }} />
      <Sheet style={{ paddingHorizontal: 20, paddingBottom: Math.max(inset.bottom, 20), gap: 6 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Title>Add something</Title>
          <Round flat icon={X} label="Close" onPress={close} />
        </View>
        {choices.map(({ title, text, icon: Icon, fill, href }) => (
          <Pressable
            key={title}
            role="button"
            onPress={() => router.replace(href)}
            style={{ flexDirection: 'row', alignItems: 'center', gap: 16, paddingVertical: 10 }}>
            <View
              style={{
                width: 52,
                height: 52,
                borderRadius: 18,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: fill,
              }}>
              <Icon size={24} color={color.ink} />
            </View>
            <View style={{ flex: 1, gap: 2 }}>
              <T size={17} w={600}>
                {title}
              </T>
              <T size={15} tint={color.muted}>
                {text}
              </T>
            </View>
            <ChevronRight size={20} color={color.muted} />
          </Pressable>
        ))}
      </Sheet>
    </View>
  );
}
