import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';

import { api, type Video } from '@/api';
import { Field } from '@/field';
import { Screen } from '@/screen';
import { color } from '@/theme';
import { Button, T, Title } from '@/ui';

export default function Import() {
  const router = useRouter();
  const { text = '' } = useLocalSearchParams<{ text?: string }>();
  const [link, setLink] = useState(text);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function start(shared: string) {
    setBusy(true);
    setError('');
    try {
      const video = await api<Video>('/imports', 'POST', { text: shared });
      router.replace(`/video/${video.id}`);
    } catch (problem) {
      setError((problem as Error).message);
      setBusy(false);
    }
  }

  // A link shared from another app starts right away
  const started = useRef('');
  useEffect(() => {
    if (!text || started.current === text) return;
    started.current = text;
    setLink(text);
    start(text);
  });

  return (
    <Screen footer={<Button label="Find the places" busy={busy} disabled={!link.trim()} onPress={() => start(link)} />}>
      <Title size={32}>Import a video</Title>
      <T tint={color.muted}>Paste a link, or tap Share on Instagram or TikTok and choose voyoger.</T>
      <Field
        label="Video link"
        value={link}
        onChangeText={setLink}
        placeholder="https://www.instagram.com/reel/…"
        autoCapitalize="none"
        autoCorrect={false}
        keyboardType="url"
        maxLength={2000}
        onSubmitEditing={() => link.trim() && start(link)}
      />
      {!!error && (
        <T role="alert" tint={color.alert}>
          {error}
        </T>
      )}
    </Screen>
  );
}
