import { ChevronRight } from 'lucide-react-native';
import { Pressable, View } from 'react-native';

import { plural } from './actions';
import type { TripRow } from './api';
import { formatDate } from './dates';
import { color } from './theme';
import { T, Title } from './ui';

type Props = { trips: TripRow[]; onOpen: (trip: TripRow) => void };

export function TripList({ trips, onOpen }: Props) {
  return trips.map((trip) => (
    <Pressable
      key={trip.id}
      role="button"
      onPress={() => onOpen(trip)}
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 14,
        padding: 14,
        borderWidth: 1,
        borderColor: color.line,
        borderRadius: 20,
      }}>
      <View
        style={{
          width: 52,
          height: 52,
          borderRadius: 18,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: color.mint,
        }}>
        <Title size={22} tint={color.primary}>
          {trip.days}
        </Title>
      </View>
      <View style={{ flex: 1, gap: 2 }}>
        <T size={17} w={600}>
          {plural(trip.days, 'day')} in {trip.city}
        </T>
        <T size={15} tint={color.muted}>
          {[plural(trip.stops, 'stop'), trip.start_date && `from ${formatDate(trip.start_date)}`]
            .filter(Boolean)
            .join(' · ')}
        </T>
      </View>
      <ChevronRight size={20} color={color.muted} />
    </Pressable>
  ));
}
