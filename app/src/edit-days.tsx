import { useRouter } from 'expo-router';
import { ArrowDown, ArrowUp, Plus, Trash2, X } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { confirm, showError } from './actions';
import { api, type Place, type Trip } from './api';
import { Screen } from './screen';
import { color } from './theme';
import { Button, Round, T, Title } from './ui';

type Props = { trip: Trip; onCancel: () => void; onSaved: (trip: Trip) => void };

/** Reorder stops, move them to another day, or remove them. */
export function EditDays({ trip, onCancel, onSaved }: Props) {
  const router = useRouter();
  const [days, setDays] = useState<Place[][]>(() => trip.days.map((d) => d.stops));
  const [busy, setBusy] = useState(false);

  function remove(day: number, at: number) {
    setDays((all) => all.map((stops, d) => (d === day ? stops.filter((_, i) => i !== at) : stops)));
  }

  /** Past the first or last stop, a place moves on to the next day. */
  function move(day: number, at: number, by: -1 | 1) {
    setDays((all) => {
      const next = all.map((stops) => [...stops]);
      const [place] = next[day].splice(at, 1);
      const to = at + by;
      if (to >= 0 && to <= next[day].length) next[day].splice(to, 0, place);
      else if (by < 0) next[day - 1].push(place);
      else next[day + 1].unshift(place);
      return next;
    });
  }

  async function save() {
    setBusy(true);
    try {
      const body = { days: days.map((stops) => stops.map((p) => p.id)) };
      onSaved(await api<Trip>(`/trips/${trip.id}/days`, 'PUT', body));
    } catch (problem) {
      showError(problem);
      setBusy(false);
    }
  }

  async function discard() {
    try {
      await api(`/trips/${trip.id}`, 'DELETE');
      router.dismissTo('/trips');
    } catch (problem) {
      showError(problem);
    }
  }

  return (
    <Screen
      header={<Round icon={X} label="Cancel" onPress={onCancel} />}
      footer={<Button label="Save changes" busy={busy} onPress={save} />}>
      <Title size={32}>Edit trip</Title>
      {days.map((stops, day) => (
        <View key={day} style={{ gap: 4 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 44 }}>
            <Title size={20}>Day {day + 1}</Title>
            {!stops.length && days.length > 1 && (
              <Pressable
                role="button"
                aria-label={`Remove day ${day + 1}`}
                onPress={() => setDays((all) => all.filter((_, d) => d !== day))}
                style={{ minHeight: 44, justifyContent: 'center' }}>
                <T w={600} tint={color.alert}>
                  Remove day
                </T>
              </Pressable>
            )}
          </View>
          {stops.map((place, at) => {
            const first = day === 0 && at === 0;
            const last = day === days.length - 1 && at === stops.length - 1;
            return (
              <View key={place.id} style={{ flexDirection: 'row', alignItems: 'center' }}>
                <T style={{ flex: 1 }}>{place.name}</T>
                <Round
                  flat
                  icon={ArrowUp}
                  ink={first ? color.line : color.ink}
                  label={`Move ${place.name} up`}
                  onPress={() => !first && move(day, at, -1)}
                />
                <Round
                  flat
                  icon={ArrowDown}
                  ink={last ? color.line : color.ink}
                  label={`Move ${place.name} down`}
                  onPress={() => !last && move(day, at, 1)}
                />
                <Round flat icon={X} label={`Remove ${place.name}`} onPress={() => remove(day, at)} />
              </View>
            );
          })}
        </View>
      ))}
      {days.length < 30 && (
        <Button outline label="Add a day" icon={Plus} onPress={() => setDays((all) => [...all, []])} />
      )}
      <Pressable
        role="button"
        onPress={() => confirm(`Delete ${trip.city}? This can't be undone.`, 'Delete', discard)}
        style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, minHeight: 48 }}>
        <Trash2 size={20} color={color.alert} />
        <T w={600} tint={color.alert}>
          Delete trip
        </T>
      </Pressable>
    </Screen>
  );
}
