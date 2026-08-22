import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, TextInput, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { plural } from '@/actions';
import { useLoad, type Place } from '@/api';
import { Map } from '@/map';
import { color, font, shadow } from '@/theme';
import { Back, Chip, Loading, Notice, Picture, Sheet, T, Title } from '@/ui';

const filters = [
  { label: 'All', group: null },
  { label: 'Sights', group: 'sights' },
  { label: 'Food', group: 'food' },
  { label: 'Nightlife', group: 'nightlife' },
] as const;

const plain = (text: string) => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

export default function Saved() {
  const router = useRouter();
  const inset = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const { data, error, reload } = useLoad<Place[]>('/places');
  const [group, setGroup] = useState<(typeof filters)[number]['group']>(null);
  const [text, setText] = useState('');
  const shown = (data ?? []).filter(
    (p) =>
      // Viewpoints are sights too; only Home has a filter of their own
      (!group || p.group === group || (group === 'sights' && p.group === 'views')) &&
      plain([p.name, p.area, p.city].join(' ')).includes(plain(text.trim())),
  );
  const cities = [...new Set(shown.map((p) => p.city))];
  const sheet = height * 0.56;
  const open = (place: Place) => router.push(`/place/${place.id}`);

  return (
    <View style={{ flex: 1 }}>
      <Map
        cluster
        points={shown}
        pad={{ top: inset.top + 100, bottom: sheet + 20, side: 50 }}
        markers={shown.map((place) => ({
          key: String(place.id),
          lat: place.lat,
          lng: place.lng,
          size: 46,
          render: (count) => (
            <Pressable role="button" aria-label={place.name} onPress={() => open(place)}>
              <Picture
                photo={place.photos[0]}
                style={{ width: 46, height: 46, borderRadius: 23, borderWidth: 3, borderColor: color.white }}
              />
              {count > 1 && (
                <View
                  aria-label={`${count} places here`}
                  style={{
                    position: 'absolute',
                    top: -6,
                    right: -8,
                    width: 22,
                    height: 22,
                    borderRadius: 11,
                    alignItems: 'center',
                    justifyContent: 'center',
                    backgroundColor: color.primary,
                  }}>
                  <T size={13} w={700} tint={color.white}>
                    {count}
                  </T>
                </View>
              )}
            </Pressable>
          ),
        }))}
      />
      <View
        style={{ position: 'absolute', top: inset.top + 12, left: 20, right: 20, flexDirection: 'row', gap: 10 }}>
        <Back />
        <TextInput
          aria-label="Search saved places"
          placeholder="Search saved places"
          placeholderTextColor={color.muted}
          value={text}
          onChangeText={setText}
          style={[
            { flex: 1, height: 48, paddingHorizontal: 18, borderRadius: 24, backgroundColor: color.white },
            { fontFamily: font[400], fontSize: 16, color: color.ink },
            shadow.round,
          ]}
        />
      </View>
      <Sheet style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: sheet }}>
        <ScrollView contentContainerStyle={{ paddingTop: 10, paddingBottom: inset.bottom + 24, gap: 14 }}>
          <View
            style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', paddingHorizontal: 20 }}>
            <Title>Saved places</Title>
            {shown.length > 0 && (
              <T size={15} tint={color.muted}>
                {cities.length === 1 && cities[0]
                  ? `${shown.length} in ${cities[0]}`
                  : `${plural(shown.length, 'place')}`}
              </T>
            )}
          </View>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ gap: 8, paddingHorizontal: 20, paddingVertical: 4 }}>
            {filters.map((f) => (
              <Chip key={f.label} label={f.label} on={group === f.group} onPress={() => setGroup(f.group)} />
            ))}
          </ScrollView>
          {!data && <Loading error={error} retry={reload} />}
          {data && !shown.length && (
            <Notice title={data.length ? 'No matches' : 'No saved places yet'} />
          )}
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: 14, rowGap: 14 }}>
            {shown.map((place) => (
              <Pressable
                key={place.id}
                role="button"
                onPress={() => open(place)}
                style={{ width: '50%', paddingHorizontal: 6, gap: 7 }}>
                <Picture photo={place.photos[0]} style={{ width: '100%', height: 108, borderRadius: 22 }} />
                <View>
                  <T size={15} w={600} numberOfLines={1}>
                    {place.name}
                  </T>
                  <T size={14} tint={color.muted} numberOfLines={1}>
                    {place.area ?? place.city ?? place.kind}
                  </T>
                </View>
              </Pressable>
            ))}
          </View>
        </ScrollView>
      </Sheet>
    </View>
  );
}
