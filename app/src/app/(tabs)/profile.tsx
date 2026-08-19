import { useRouter } from 'expo-router';
import { ChevronRight } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { Image, Pressable, ScrollView } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import avatar from '@assets/avatar.jpg';
import { api, useLoad } from '@/api';
import { Field } from '@/field';
import { color } from '@/theme';
import { Button, Loading, T, Title } from '@/ui';

type ProfileData = { name: string; home: string };

export default function Profile() {
  const router = useRouter();
  const inset = useSafeAreaInsets();
  const { data, setData, error, reload } = useLoad<ProfileData>('/profile');
  const [draft, setDraft] = useState<ProfileData>();
  const [note, setNote] = useState('');
  useEffect(() => setDraft(data), [data]);

  async function save() {
    try {
      setData(await api<ProfileData>('/profile', 'PUT', draft));
      setNote('Saved');
    } catch (problem) {
      setNote((problem as Error).message);
    }
  }
  const edit = (change: Partial<ProfileData>) => {
    setNote('');
    setDraft((now) => now && { ...now, ...change });
  };

  return (
    <ScrollView
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={{ paddingTop: inset.top + 20, paddingHorizontal: 20, paddingBottom: 40, gap: 18 }}>
      <Title size={32}>Profile</Title>
      <Image source={avatar} style={{ width: 88, height: 88, borderRadius: 44 }} />
      {!draft && <Loading error={error} retry={reload} />}
      {draft && (
        <>
          <Field label="Your name" value={draft.name} maxLength={60} onChangeText={(name) => edit({ name })} />
          <Field label="Home city" value={draft.home} maxLength={80} onChangeText={(home) => edit({ home })} />
          <Button
            label="Save"
            disabled={draft.name === data?.name && draft.home === data?.home}
            onPress={save}
          />
          {!!note && (
            <T aria-live="polite" tint={color.muted} style={{ textAlign: 'center' }}>
              {note}
            </T>
          )}
        </>
      )}
      <Pressable
        role="button"
        onPress={() => router.push('/credits')}
        style={{ flexDirection: 'row', alignItems: 'center', minHeight: 56, borderTopWidth: 1, borderColor: color.line }}>
        <T w={600} style={{ flex: 1 }}>
          Photo and map credits
        </T>
        <ChevronRight size={20} color={color.muted} />
      </Pressable>
    </ScrollView>
  );
}
