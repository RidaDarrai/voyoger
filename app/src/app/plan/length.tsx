import { useLocalSearchParams, useRouter } from 'expo-router';
import { Minus, Plus } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { plural } from '@/actions';
import { api, useLoad, type Place, type Trip } from '@/api';
import { Calendar } from '@/calendar';
import { countDays, formatDate } from '@/dates';
import { Screen } from '@/screen';
import { color, font } from '@/theme';
import { Button, Round, T, Tick, Title } from '@/ui';

const MOST = 30;

export default function Length() {
  const router = useRouter();
  const params = useLocalSearchParams<{ name: string; country?: string; lat: string; lng: string; ids?: string }>();
  const [lat, lng] = [Number(params.lat), Number(params.lng)];
  const chosen = params.ids ? params.ids.split(',').map(Number) : [];
  const { data: places } = useLoad<Place[]>('/places');
  // About 40 km, the same reach the server uses
  const nearby = places?.filter(
    (p) => Math.hypot(p.lat - lat, (p.lng - lng) * Math.cos((lat * Math.PI) / 180)) * 111 < 40,
  );
  const [exact, setExact] = useState(false);
  const [days, setDays] = useState(3);
  const [range, setRange] = useState<{ from?: string; to?: string }>({});
  const [useSaved, setUseSaved] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const length = exact ? (range.from ? countDays(range.from, range.to ?? range.from) : 0) : days;

  function pick(day: string) {
    if (!range.from || range.to || day < range.from) setRange({ from: day });
    else setRange({ from: range.from, to: day });
  }

  async function build() {
    setBusy(true);
    setError('');
    try {
      const trip = await api<Trip>('/trips', 'POST', {
        city: params.name,
        country: params.country || null,
        lat,
        lng,
        days: length,
        start_date: exact ? range.from : null,
        use_saved: useSaved && !chosen.length,
        place_ids: chosen,
      });
      router.dismissTo('/trips');
      router.push(`/trip/${trip.id}`);
    } catch (problem) {
      setError((problem as Error).message);
      setBusy(false);
    }
  }

  return (
    <Screen
      footer={<Button label="Build my trip" busy={busy} disabled={length < 1 || length > MOST} onPress={build} />}>
      <Title size={32}>How long in {params.name}?</Title>
      <View style={{ flexDirection: 'row', gap: 4, padding: 4, borderRadius: 28, backgroundColor: color.surface }}>
        {(['Number of days', 'Exact dates'] as const).map((label, i) => {
          const on = exact === !!i;
          return (
            <Pressable
              key={label}
              role="tab"
              aria-selected={on}
              onPress={() => setExact(!!i)}
              style={{
                flex: 1,
                height: 48,
                borderRadius: 24,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: on ? color.ink : 'transparent',
              }}>
              <T w={600} tint={on ? color.white : color.ink}>
                {label}
              </T>
            </Pressable>
          );
        })}
      </View>
      {exact ? (
        <>
          <Calendar {...range} onPick={pick} />
          <T tint={length > MOST ? color.alert : color.muted} style={{ textAlign: 'center' }}>
            {!range.from
              ? 'Pick your first and last day.'
              : length > MOST
                ? `Trips can be up to ${MOST} days.`
                : `${formatDate(range.from)}${range.to ? ` to ${formatDate(range.to)}` : ''} · ${plural(length, 'day')}`}
          </T>
        </>
      ) : (
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            paddingVertical: 14,
            paddingHorizontal: 12,
          }}>
          <Round flat size={64} fill={color.mint} icon={Minus} label="One day less" onPress={() => setDays(Math.max(1, days - 1))} />
          <View aria-live="polite" style={{ alignItems: 'center' }}>
            <Text style={{ fontFamily: font.title, fontSize: 92, lineHeight: 100, color: color.ink }}>{days}</Text>
            <T size={17} tint={color.muted}>
              {days === 1 ? 'day' : 'days'}
            </T>
          </View>
          <Round flat size={64} fill={color.mint} icon={Plus} label="One day more" onPress={() => setDays(Math.min(MOST, days + 1))} />
        </View>
      )}
      {!!nearby?.length && !chosen.length && (
        <Pressable
          role="checkbox"
          aria-checked={useSaved}
          onPress={() => setUseSaved(!useSaved)}
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 14,
            paddingVertical: 14,
            paddingHorizontal: 16,
            borderRadius: 20,
            backgroundColor: color.surface,
          }}>
          <Tick on={useSaved} />
          <View style={{ flex: 1, gap: 2 }}>
            <T w={600}>Use my {plural(nearby.length, 'saved place')}</T>
            <T size={15} tint={color.muted}>
              Nearby ones go on the same day.
            </T>
          </View>
        </Pressable>
      )}
      {!!error && (
        <T role="alert" tint={color.alert}>
          {error}
        </T>
      )}
    </Screen>
  );
}
