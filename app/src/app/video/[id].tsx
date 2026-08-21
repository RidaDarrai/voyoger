import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, Platform, View } from 'react-native';

import { api, useLoad, type Spot, type Video } from '@/api';
import { Finding } from '@/finding';
import { Review, type Choice } from '@/review';
import { SaveOptions } from '@/save-options';
import { Screen } from '@/screen';
import { Loading } from '@/ui';

type Saved = { ids: number[]; spots: Spot[] };

export default function VideoScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data: video, setData, error, reload } = useLoad<Video>(`/imports/${id}`);
  const [saved, setSaved] = useState<Saved>();
  const working = !!video && video.status !== 'ready' && video.status !== 'failed';

  useEffect(() => {
    if (!working) return;
    const timer = setInterval(reload, 1500);
    return () => clearInterval(timer);
  }, [working, reload]);

  async function save({ picks, added }: Choice) {
    try {
      const ids = await api<number[]>(`/imports/${id}/save`, 'POST', { picks, added });
      if (!ids.length) return router.dismissTo('/home');
      const spots = [...picks.map((p) => p.fixed ?? (video!.places[p.index] as Spot)), ...added];
      setSaved({ ids, spots });
    } catch (problem) {
      const { message } = problem as Error;
      if (Platform.OS === 'web') window.alert(message);
      else Alert.alert("That didn't save", message);
    }
  }

  if (!video) {
    return (
      <Screen>
        <Loading error={error} retry={reload} />
      </Screen>
    );
  }
  if (video.status !== 'ready') return <Finding video={video} onRetry={setData} />;
  const spot = saved?.spots.find((s) => s.city);
  return (
    <View style={{ flex: 1 }}>
      {/* Stays mounted so going back keeps every tick and correction */}
      <View style={{ flex: 1, display: saved ? 'none' : 'flex' }}>
        <Review key={video.id} video={video} onDone={save} />
      </View>
      {saved && (
        <SaveOptions
          {...saved}
          city={video.city ?? spot?.city ?? saved.spots[0].name}
          country={video.country ?? spot?.country ?? ''}
          onClose={() => setSaved(undefined)}
        />
      )}
    </View>
  );
}
