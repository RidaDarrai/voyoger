import { useRouter } from 'expo-router';
import { Plus } from 'lucide-react-native';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useLoad, type TripRow } from '@/api';
import { TripList } from '@/trip-list';
import { color } from '@/theme';
import { Loading, Notice, Round, Title } from '@/ui';

export default function Trips() {
  const router = useRouter();
  const inset = useSafeAreaInsets();
  const { data, error, reload } = useLoad<TripRow[]>('/trips');
  return (
    <ScrollView contentContainerStyle={{ paddingTop: inset.top + 20, paddingHorizontal: 20, paddingBottom: 40, gap: 16 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Title size={32}>Your trips</Title>
        <Round
          flat
          icon={Plus}
          label="Plan a trip"
          fill={color.primary}
          ink={color.white}
          onPress={() => router.push('/plan')}
        />
      </View>
      {!data && <Loading error={error} retry={reload} />}
      {data && <TripList trips={data} onOpen={(trip) => router.push(`/trip/${trip.id}`)} />}
      {data?.length === 0 && (
        <Notice
          title="No trips yet"
          text="Choose a city and we'll put your saved places into days."
          action="Plan a trip"
          onPress={() => router.push('/plan')}
        />
      )}
    </ScrollView>
  );
}
