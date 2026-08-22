import { useRouter } from 'expo-router';
import { Check } from 'lucide-react-native';
import { useState } from 'react';
import { ActivityIndicator, View } from 'react-native';

import { plural } from './actions';
import { api, type Video } from './api';
import { Field } from './field';
import { Screen } from './screen';
import { color } from './theme';
import { Button, Picture, T, Title } from './ui';

const order = ['caption', 'watching', 'matching', 'ready'];

type Props = { video: Video; onRetry: (video: Video) => void };

/** Progress while a video is read, and a way out when it can't be opened. */
export function Finding({ video, onRetry }: Props) {
  const router = useRouter();
  const [caption, setCaption] = useState('');
  const [error, setError] = useState('');
  const now = order.indexOf(video.status);
  const located = video.places.filter((p) => p.lat !== null).length;
  const steps = [
    ['Opening the video', 'Done'],
    [
      'Reading the caption, speech and on-screen text',
      video.places.length ? `${plural(video.places.length, 'place')} found` : 'Done',
    ],
    ['Matching places on the map', `${located} matched`],
  ];

  async function retry() {
    setError('');
    try {
      onRetry(await api<Video>(`/imports/${video.id}/retry`, 'POST', caption.trim() ? { caption } : {}));
    } catch (problem) {
      setError((problem as Error).message);
    }
  }

  if (video.status === 'failed') {
    return (
      <Screen footer={<Button label="Try again" onPress={retry} />}>
        <Title size={32}>That didn't work</Title>
        <T role="alert">{error || video.error}</T>
      </Screen>
    );
  }
  if (video.status === 'unopened') {
    return (
      <Screen footer={<Button label="Find the places" disabled={!caption.trim()} onPress={retry} />}>
        <Title size={32}>We couldn't read this one</Title>
        <T role="alert">{error || video.error}</T>
        <T tint={color.muted}>You can still get its places: copy the caption and paste it here.</T>
        <Field multiline label="Caption" value={caption} maxLength={5000} onChangeText={setCaption} />
      </Screen>
    );
  }
  return (
    <Screen footer={<Button outline label="Back to home" onPress={() => router.dismissTo('/home')} />}>
      <Title size={32}>Finding the places</Title>
      <T tint={color.muted}>You can leave. It will be waiting under the bell on Home.</T>
      {video.places.length > 0 && (
        <View style={{ flexDirection: 'row', gap: 10 }}>
          {video.places.slice(0, 5).map((place, i) => (
            <Picture key={i} photo={place.photos[0]} style={{ width: 60, height: 60, borderRadius: 16 }} />
          ))}
        </View>
      )}
      <View style={{ gap: 20, marginTop: 8 }}>
        {steps.map(([title, done], i) => (
          <View key={title} style={{ flexDirection: 'row', gap: 14 }}>
            <View
              style={{
                width: 32,
                height: 32,
                borderRadius: 16,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: i < now ? color.primary : color.surface,
              }}>
              {i < now && <Check size={18} strokeWidth={3} color={color.white} />}
              {i === now && <ActivityIndicator size="small" color={color.primary} />}
            </View>
            <View style={{ flex: 1 }}>
              <T size={17} w={600} tint={i > now ? color.muted : color.ink}>
                {title}
              </T>
              <T size={15} tint={color.muted}>
                {i < now ? done : i === now ? 'Working on it' : 'Up next'}
              </T>
            </View>
          </View>
        ))}
      </View>
    </Screen>
  );
}
