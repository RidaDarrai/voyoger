import { useRouter } from 'expo-router';

import { useLoad, type TripRow } from '@/api';
import { Screen } from '@/screen';
import { color } from '@/theme';
import { TripList } from '@/trip-list';
import { Loading, Notice, T, Title } from '@/ui';

export default function Browse() {
  const router = useRouter();
  const { data, error, reload } = useLoad<TripRow[]>('/trips?shared=true');
  return (
    <Screen>
      <Title size={32}>Browse trips</Title>
      <T tint={color.muted}>Open one to look around, then copy it to make it yours.</T>
      {!data && <Loading error={error} retry={reload} />}
      {data && <TripList trips={data} onOpen={(trip) => router.push(`/trip/${trip.id}`)} />}
      {data?.length === 0 && <Notice title="Nothing shared yet" />}
    </Screen>
  );
}
