import { useRouter } from 'expo-router';
import { Map as MapIcon, Navigation } from 'lucide-react-native';
import { Image, Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import sky from '@assets/sky.jpg';
import { directions, plural } from '@/actions';
import { useLoad, type Destination, type Photo, type Place, type Video } from '@/api';
import { Carousel } from '@/carousel';
import { color, shadow } from '@/theme';
import { Loading, Picture, Round, T, Title } from '@/ui';

type Explore = { destinations: (Destination & { note: string; photo: Photo })[]; places: Place[] };

export default function ExploreScreen() {
  const router = useRouter();
  const inset = useSafeAreaInsets();
  const { data, error, reload } = useLoad<Explore>('/explore');
  const { data: video } = useLoad<Video | null>('/imports/latest');

  return (
    <ScrollView contentContainerStyle={{ paddingBottom: 40 }}>
      <Image source={sky} style={{ position: 'absolute', width: '100%', height: 270 }} />
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          paddingTop: inset.top + 20,
          paddingHorizontal: 20,
        }}>
        <Title size={22}>Trending destinations</Title>
        <Round icon={MapIcon} label="Saved places map" onPress={() => router.push('/saved')} />
      </View>
      {!data && <Loading error={error} retry={reload} />}
      {data && (
        <Carousel
          items={data.destinations.map((d) => ({ ...d, title: d.name }))}
          onOpen={({ name, country, lat, lng }) =>
            router.push({ pathname: '/plan/length', params: { name, country, lat, lng } })
          }
        />
      )}
      <View style={{ paddingHorizontal: 20, gap: 14 }}>
        {!!video?.places.length && (
          <Pressable
            role="button"
            onPress={() => router.push(`/video/${video.id}`)}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 14,
              minHeight: 64,
              paddingHorizontal: 16,
              borderRadius: 20,
              backgroundColor: '#DDF0EC',
            }}>
            <View style={{ flexDirection: 'row' }}>
              {video.places.slice(0, 3).map((place, i) => (
                <Picture
                  key={i}
                  photo={place.photos[0]}
                  style={{
                    width: 38,
                    height: 38,
                    borderRadius: 19,
                    borderWidth: 2,
                    borderColor: color.tint,
                    marginLeft: i ? -12 : 0,
                  }}
                />
              ))}
            </View>
            <T w={500} style={{ flex: 1 }}>
              {plural(video.places.length, 'place')} from your last video
            </T>
          </Pressable>
        )}
        {!!data?.places.length && (
          <Title size={22} style={{ marginTop: 6 }}>
            More places to explore
          </Title>
        )}
        {data?.places.map((place) => (
          <View
            key={place.id}
            style={[
              { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 10, paddingRight: 14 },
              { borderRadius: 22, backgroundColor: color.white },
              shadow.card,
            ]}>
            <Pressable
              role="button"
              onPress={() => router.push(`/place/${place.id}`)}
              style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 16 }}>
              <Picture photo={place.photos[0]} style={{ width: 64, height: 64, borderRadius: 16 }} />
              <View style={{ flex: 1, gap: 2 }}>
                <T size={17} w={600}>
                  {place.name}
                </T>
                <T tint={color.muted}>{[place.kind, place.area].filter(Boolean).join(', ')}</T>
              </View>
            </Pressable>
            <Pressable
              role="button"
              aria-label={`Directions to ${place.name}`}
              onPress={() => directions(place)}
              style={{
                width: 46,
                height: 46,
                borderRadius: 14,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: color.primary,
                boxShadow: '0 6px 14px rgba(11,93,87,0.3)',
              }}>
              <Navigation size={20} color={color.white} />
            </Pressable>
          </View>
        ))}
      </View>
    </ScrollView>
  );
}
