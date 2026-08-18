import { useRouter } from 'expo-router';
import { Bell, ChevronRight, MapPin, Plus } from 'lucide-react-native';
import { useState } from 'react';
import { Image, Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import avatar from '@assets/avatar.jpg';
import sky from '@assets/sky.jpg';
import { useLoad, type Place, type Video } from '@/api';
import { PlaceCard } from '@/place-card';
import { color } from '@/theme';
import { Chip, Loading, Notice, T, Title } from '@/ui';

const filters = [
  { label: 'All', group: null },
  { label: 'Sights', group: 'sights' },
  { label: 'Food', group: 'food' },
  { label: 'Viewpoints', group: 'views' },
] as const;

export default function Home() {
  const router = useRouter();
  const inset = useSafeAreaInsets();
  const places = useLoad<Place[]>('/places');
  const { data: profile } = useLoad<{ name: string; home: string }>('/profile');
  const { data: video } = useLoad<Video | null>('/imports/latest');
  const [group, setGroup] = useState<(typeof filters)[number]['group']>(null);
  const waiting = !!video && !video.reviewed;
  const shown = places.data?.filter((p) => !group || p.group === group);

  return (
    <ScrollView contentContainerStyle={{ paddingBottom: 40 }}>
      <Image source={sky} style={{ position: 'absolute', width: '100%', height: 270 }} />
      <View style={{ paddingTop: inset.top + 20, paddingHorizontal: 20, gap: 18 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <Pressable role="button" aria-label="Your profile" onPress={() => router.navigate('/profile')}>
            <Image
              source={avatar}
              style={{ width: 48, height: 48, borderRadius: 24, borderWidth: 2, borderColor: color.white }}
            />
          </Pressable>
          <View style={{ flex: 1 }}>
            <T size={15}>{profile?.name ? `Hi, ${profile.name}` : 'Hi there'}</T>
            {!!profile?.home && (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                <MapPin size={16} color={color.primary} />
                <T w={600} numberOfLines={1}>
                  {profile.home}
                </T>
              </View>
            )}
          </View>
          <Pressable
            role="button"
            aria-label={waiting ? 'Your last video is ready' : 'Your last video'}
            onPress={() => (video ? router.push(`/video/${video.id}`) : router.push('/import'))}
            style={{
              width: 48,
              height: 48,
              borderRadius: 24,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: color.white,
              boxShadow: '0 4px 14px rgba(20,60,70,0.1)',
            }}>
            <Bell size={22} color={color.ink} />
            {waiting && (
              <View
                style={{
                  position: 'absolute',
                  top: 11,
                  right: 12,
                  width: 10,
                  height: 10,
                  borderRadius: 5,
                  borderWidth: 1.5,
                  borderColor: color.white,
                  backgroundColor: color.alert,
                }}
              />
            )}
          </Pressable>
        </View>
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            height: 68,
            paddingLeft: 16,
            paddingRight: 11,
            borderRadius: 22,
            backgroundColor: color.white,
            boxShadow: '0 8px 22px rgba(20,60,70,0.12)',
          }}>
          <Pressable role="button" onPress={() => router.push('/plan')} style={{ flex: 1 }}>
            <T w={600}>Pick a destination</T>
            <T size={14} tint={color.muted}>
              Or add places from a video
            </T>
          </Pressable>
          <Pressable
            role="button"
            aria-label="Add a video, trip or place"
            onPress={() => router.push('/add')}
            style={{
              width: 46,
              height: 46,
              borderRadius: 16,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: color.primary,
            }}>
            <Plus size={24} color={color.white} />
          </Pressable>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Title size={22}>Your saved places</Title>
          <Pressable
            role="button"
            onPress={() => router.push('/saved')}
            style={{ flexDirection: 'row', alignItems: 'center', gap: 4, minHeight: 44 }}>
            <T size={15} w={600}>
              See on map
            </T>
            <ChevronRight size={18} color={color.ink} />
          </Pressable>
        </View>
      </View>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ gap: 10, paddingHorizontal: 20, paddingTop: 4, paddingBottom: 16 }}>
        {filters.map((f) => (
          <Chip key={f.label} label={f.label} on={group === f.group} onPress={() => setGroup(f.group)} />
        ))}
      </ScrollView>
      <View style={{ paddingHorizontal: 20, gap: 18 }}>
        {!shown && <Loading error={places.error} retry={places.reload} />}
        {shown?.map((place) => (
          <PlaceCard
            key={place.id}
            place={place}
            onChange={(next) => places.setData((all) => all?.map((p) => (p.id === next.id ? next : p)))}
          />
        ))}
        {places.data?.length === 0 && (
          <Notice
            title="No saved places yet"
            text="Share a reel or TikTok and we'll put its places here."
            action="Import a video"
            onPress={() => router.push('/import')}
          />
        )}
        {!!places.data?.length && shown?.length === 0 && (
          <Notice title="Nothing here yet" text="None of your saved places are of this kind." />
        )}
      </View>
    </ScrollView>
  );
}
