import { useLocalSearchParams } from 'expo-router';
import { Bookmark, BookmarkCheck, ChevronRight, Clock, MapPin, Navigation, Play, Ticket } from 'lucide-react-native';
import { useState } from 'react';
import { Linking, Pressable, ScrollView, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { directions, evidence, showError } from '@/actions';
import { api, useLoad, type Place } from '@/api';
import { Screen } from '@/screen';
import { color } from '@/theme';
import { Back, Button, Loading, Picture, Sheet, T, Title } from '@/ui';

export default function PlaceScreen() {
  const inset = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const { id, day } = useLocalSearchParams<{ id: string; day?: string }>();
  const { data: place, setData, error, reload } = useLoad<Place>(`/places/${id}`);
  const [shown, setShown] = useState(0);

  if (!place) {
    return (
      <Screen>
        <Loading error={error} retry={reload} />
      </Screen>
    );
  }

  async function save() {
    try {
      setData(await api<Place>(`/places/${id}`, 'PATCH', { saved: !place!.saved }));
    } catch (problem) {
      showError(problem);
    }
  }

  const photo = place.photos[shown];
  const address = place.address ?? [place.area, place.city].filter(Boolean).join(', ');
  const [hours, ...more] = (place.hours ?? '').split('\n');
  const facts = [
    { icon: Clock, text: hours, extra: more.join('\n') },
    { icon: Ticket, text: place.price },
    { icon: MapPin, text: address },
  ].filter((fact) => fact.text);

  return (
    <View style={{ flex: 1 }}>
      <ScrollView>
        <ScrollView
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          onMomentumScrollEnd={(event) => setShown(Math.round(event.nativeEvent.contentOffset.x / width))}>
          {(place.photos.length ? place.photos : [undefined]).map((item, i) => (
            <Picture key={i} photo={item} alt={place.name} style={{ width, height: 340 }} />
          ))}
        </ScrollView>
        {photo && (
          <T
            size={12}
            role="link"
            tint={color.white}
            onPress={() => Linking.openURL(photo.page)}
            style={{
              position: 'absolute',
              top: 284,
              right: 14,
              paddingHorizontal: 8,
              paddingVertical: 2,
              borderRadius: 7,
              overflow: 'hidden',
              backgroundColor: 'rgba(20,33,31,0.72)',
            }}>
            Photo: {photo.author}, {photo.license}
          </T>
        )}
        <Sheet style={{ marginTop: -28, paddingHorizontal: 20, paddingBottom: 20, gap: 14 }}>
          <View style={{ gap: 4 }}>
            <Title size={28}>{place.name}</Title>
            <T tint={color.muted}>{[place.kind, day && `Day ${day}`].filter(Boolean).join(' · ')}</T>
          </View>
          {!!place.about && <T>{place.about}</T>}
          {place.found && place.video_url && (
            <Pressable
              role="link"
              onPress={() => Linking.openURL(place.video_url!)}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 12,
                padding: 10,
                borderRadius: 18,
                backgroundColor: color.tint,
              }}>
              <View
                style={{
                  width: 44,
                  height: 52,
                  borderRadius: 10,
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: color.primary,
                }}>
                <Play size={20} color={color.white} fill={color.white} />
              </View>
              <View style={{ flex: 1 }}>
                <T w={600}>Watch the original video</T>
                <T size={15} tint={color.muted}>
                  {evidence(place.found)}
                </T>
              </View>
              <ChevronRight size={20} color={color.muted} />
            </Pressable>
          )}
          <View>
            {facts.map(({ icon: Icon, text, extra }) => (
              <View key={text} style={{ flexDirection: 'row', gap: 14, paddingVertical: 7 }}>
                <Icon size={22} color={color.primary} />
                <View style={{ flex: 1 }}>
                  <T>{text}</T>
                  {!!extra && (
                    <T size={15} tint={color.muted}>
                      {extra}
                    </T>
                  )}
                </View>
              </View>
            ))}
          </View>
        </Sheet>
      </ScrollView>
      <View style={{ position: 'absolute', top: inset.top + 12, left: 20 }}>
        <Back />
      </View>
      <View
        style={{ flexDirection: 'row', gap: 12, paddingHorizontal: 20, paddingTop: 10, paddingBottom: Math.max(inset.bottom, 20) }}>
        <Button
          outline
          label={place.saved ? 'Saved' : 'Save'}
          icon={place.saved ? BookmarkCheck : Bookmark}
          onPress={save}
          style={{ flex: 1 }}
        />
        <Button label="Directions" icon={Navigation} onPress={() => directions(place)} style={{ flex: 1 }} />
      </View>
    </View>
  );
}
