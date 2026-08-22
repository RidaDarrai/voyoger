import { useRouter } from 'expo-router';
import { Bookmark, CalendarPlus, Route, X, type LucideIcon } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { plural } from './actions';
import { api, useLoad, type Trip, type TripRow } from './api';
import { formatDate } from './dates';
import { Map, type LatLng } from './map';
import { color } from './theme';
import { Button, Round, Sheet, T, Title } from './ui';

type Props = { ids: number[]; spots: LatLng[]; city: string; country: string; onClose: () => void };
type Option = { id: string; icon: LucideIcon; title: string; text: string; action: string; run: () => Promise<void> | void };

/** The places are saved by now; this decides whether they also go into a trip. */
export function SaveOptions({ ids, spots, city, country, onClose }: Props) {
  const router = useRouter();
  const inset = useSafeAreaInsets();
  const { data: trips } = useLoad<TripRow[]>('/trips');
  const [chosen, setChosen] = useState<string>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const middle = {
    lat: spots.reduce((sum, p) => sum + p.lat, 0) / spots.length,
    lng: spots.reduce((sum, p) => sum + p.lng, 0) / spots.length,
  };

  const options: Option[] = [
    ...(trips ?? [])
      .filter((trip) => trip.city === city)
      .slice(0, 2)
      .map((trip) => ({
        id: `trip-${trip.id}`,
        icon: CalendarPlus,
        title: `${plural(trip.days, 'day')} in ${trip.city}`,
        text: `${trip.start_date ? `From ${formatDate(trip.start_date)}, added` : 'Added'} to the closest days`,
        action: `Add to ${plural(trip.days, 'day')} in ${trip.city}`,
        run: async () => {
          await api<Trip>(`/trips/${trip.id}/places`, 'POST', { place_ids: ids });
          router.dismissTo('/trips');
          router.push(`/trip/${trip.id}`);
        },
      })),
    {
      id: 'new',
      icon: Route,
      title: 'New trip',
      text: 'Plan around these places',
      action: 'Start a new trip',
      run: () => router.push({ pathname: '/plan/length', params: { name: city, country, ...middle, ids: ids.join() } }),
    },
    {
      id: 'keep',
      icon: Bookmark,
      title: 'Just save them',
      text: 'Keep them for later',
      action: 'Save for later',
      run: () => router.dismissTo('/home'),
    },
  ];
  const current = options.find((o) => o.id === chosen) ?? options[0];

  async function go() {
    setBusy(true);
    setError('');
    try {
      await current.run();
    } catch (problem) {
      setError((problem as Error).message);
    }
    setBusy(false);
  }

  return (
    <View style={{ flex: 1 }}>
      <Map points={spots} pad={{ top: 80, bottom: 460, side: 60 }} />
      <View style={{ position: 'absolute', inset: 0, backgroundColor: 'rgba(12,28,26,0.55)', justifyContent: 'flex-end' }}>
        <Sheet style={{ paddingHorizontal: 20, paddingBottom: Math.max(inset.bottom, 20), gap: 12 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <Title style={{ flex: 1 }}>Where should these go?</Title>
            <Round flat icon={X} label="Close" onPress={onClose} />
          </View>
          {options.map(({ id, icon: Icon, title, text }) => {
            const on = id === current.id;
            return (
              <Pressable
                key={id}
                role="radio"
                aria-label={title}
                aria-checked={on}
                onPress={() => setChosen(id)}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 14,
                  padding: 14,
                  borderRadius: 20,
                  borderWidth: 2,
                  borderColor: on ? color.primary : color.line,
                  backgroundColor: on ? color.tint : color.white,
                }}>
                <Icon size={24} color={color.primary} />
                <View style={{ flex: 1 }}>
                  <T size={17} w={600}>
                    {title}
                  </T>
                  <T size={15} tint={color.muted}>
                    {text}
                  </T>
                </View>
              </Pressable>
            );
          })}
          {!!error && (
            <T role="alert" tint={color.alert}>
              {error}
            </T>
          )}
          <Button label={current.action} busy={busy} onPress={go} />
        </Sheet>
      </View>
    </View>
  );
}
