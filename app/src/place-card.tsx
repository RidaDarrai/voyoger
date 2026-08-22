import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { Heart, Navigation, Play, Share2 } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { directions, sharePlace, showError } from './actions';
import { api, type Place } from './api';
import { color } from './theme';
import { Picture, Round, T, Title } from './ui';

const glass = 'rgba(20,33,31,0.46)';
const pill = { flexDirection: 'row', alignItems: 'center', backgroundColor: glass } as const;

export function PlaceCard({ place, onChange }: { place: Place; onChange: (place: Place) => void }) {
  const router = useRouter();
  const [index, setIndex] = useState(0);

  async function like() {
    onChange({ ...place, liked: !place.liked });
    try {
      onChange(await api<Place>(`/places/${place.id}`, 'PATCH', { liked: !place.liked }));
    } catch (problem) {
      onChange(place);
      showError(problem);
    }
  }

  const facts = [place.hours?.split('\n')[0], place.price].filter(Boolean).join('\n');
  return (
    <View
      style={{
        height: 330,
        borderRadius: 28,
        overflow: 'hidden',
        backgroundColor: color.ink,
        boxShadow: '0 10px 24px rgba(20,60,70,0.16)',
      }}>
      <Picture photo={place.photos[index]} alt={place.name} style={StyleSheet.absoluteFill} />
      <LinearGradient
        colors={['rgba(10,24,22,0.3)', 'rgba(10,24,22,0)', 'rgba(10,24,22,0)', 'rgba(10,24,22,0.86)']}
        locations={[0, 0.28, 0.45, 0.88]}
        style={StyleSheet.absoluteFill}
      />
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, padding: 14 }}>
        {place.found && (
          <View style={[pill, { height: 44, paddingHorizontal: 14, borderRadius: 22, gap: 7 }]}>
            <Play size={16} color={color.white} />
            <T size={15} w={600} tint={color.white}>
              From your video
            </T>
          </View>
        )}
        <View style={{ flex: 1 }} />
        <Round flat size={44} fill={glass} ink={color.white} icon={Share2} label="Share" onPress={() => sharePlace(place)} />
        <Pressable
          role="button"
          aria-label={place.liked ? 'Remove from favourites' : 'Favourite'}
          onPress={like}
          style={{
            width: 44,
            height: 44,
            borderRadius: 22,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: glass,
          }}>
          <Heart
            size={22}
            color={place.liked ? color.heart : color.white}
            fill={place.liked ? color.heart : 'none'}
          />
        </Pressable>
      </View>
      <View style={{ flex: 1, justifyContent: 'flex-end', padding: 16 }}>
        <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 10 }}>
          <View style={{ flex: 1, gap: 6, alignItems: 'flex-start' }}>
            <Pressable
              role="button"
              onPress={() => directions(place)}
              hitSlop={6}
              style={[pill, { height: 36, paddingLeft: 10, paddingRight: 13, borderRadius: 18, gap: 5 }]}>
              <Navigation size={15} color={color.white} />
              <T size={14} w={600} tint={color.white}>
                Get route
              </T>
            </Pressable>
            <Title size={23} tint={color.white} numberOfLines={2}>
              {place.name}
            </Title>
            {!!facts && (
              <T size={15} tint={color.white} numberOfLines={2}>
                {facts}
              </T>
            )}
          </View>
          <View style={{ alignItems: 'flex-end', gap: 10 }}>
          {place.photos.length > 1 && (
            <View style={{ gap: 10 }}>
              {place.photos.map((photo, i) => (
                <Pressable
                  key={photo.url}
                  role="button"
                  aria-label={`Show photo ${i + 1}`}
                  onPress={() => setIndex(i)}
                  style={{
                    borderWidth: 2.5,
                    borderColor: i === index ? color.yellow : color.white,
                    borderRadius: 14,
                    overflow: 'hidden',
                  }}>
                  <Picture photo={photo} style={{ width: 45, height: 45 }} />
                </Pressable>
              ))}
            </View>
          )}
            <Pressable
              role="button"
              aria-label={`See ${place.name}`}
              onPress={() => router.push(`/place/${place.id}`)}
              style={{
                height: 46,
                paddingHorizontal: 18,
                borderRadius: 23,
                justifyContent: 'center',
                backgroundColor: color.white,
              }}>
              <T w={600}>See place</T>
            </Pressable>
          </View>
        </View>
      </View>
    </View>
  );
}
