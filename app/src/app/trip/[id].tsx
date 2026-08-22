import { useLocalSearchParams, useRouter } from 'expo-router';
import { Copy, Footprints, Plus } from 'lucide-react-native';
import { useState } from 'react';
import { Modal, Pressable, ScrollView, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { plural, showError } from '@/actions';
import { api, useLoad, type Day, type Place, type Spot, type Trip } from '@/api';
import { addDays, formatDate } from '@/dates';
import { EditDays } from '@/edit-days';
import { Map, type Marker } from '@/map';
import { PlaceSearch } from '@/place-search';
import { Screen } from '@/screen';
import { color, dayColor, shadow } from '@/theme';
import { Back, Button, Loading, Notice, Picture, Sheet, T, Title } from '@/ui';

const summary = (day: Day) =>
  [plural(day.stops.length, 'stop'), day.walking && `${day.walking} min walking`].filter(Boolean).join(' · ');

export default function TripScreen() {
  const router = useRouter();
  const inset = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data: trip, setData, error, reload } = useLoad<Trip>(`/trips/${id}`);
  const [tab, setTab] = useState(0);
  const [editing, setEditing] = useState(false);
  const [adding, setAdding] = useState(false);

  if (!trip) {
    return (
      <Screen>
        <Loading error={error} retry={reload} />
      </Screen>
    );
  }
  if (editing) {
    return (
      <EditDays
        trip={trip}
        onCancel={() => setEditing(false)}
        onSaved={(next) => {
          setData(next);
          setTab(0);
          setEditing(false);
        }}
      />
    );
  }

  const day = trip.days[tab - 1] as Day | undefined;
  const visible = day ? [day] : trip.days;
  const stops = trip.days.flatMap((d) => d.stops);
  const fromVideo = stops.filter((p) => p.found).length;
  const sheet = height * 0.55;
  const dateOf = (n: number) => trip.start_date && formatDate(addDays(trip.start_date, n - 1));

  async function copy() {
    try {
      const mine = await api<Trip>(`/trips/${id}/copy`, 'POST');
      router.dismissTo('/trips');
      router.push(`/trip/${mine.id}`);
    } catch (problem) {
      showError(problem);
    }
  }

  async function add(spot: Spot) {
    try {
      const place = await api<Place>('/places', 'POST', spot);
      setData(await api<Trip>(`/trips/${id}/places`, 'POST', { place_ids: [place.id], day: tab }));
      setAdding(false);
    } catch (problem) {
      showError(problem);
    }
  }

  const markers: Marker[] = day
    ? day.stops.map((place, i) => ({
        ...pick(place),
        size: 32,
        render: () => (
          <Pressable
            role="button"
            aria-label={place.name}
            onPress={() => router.push({ pathname: '/place/[id]', params: { id: place.id, day: day.day } })}>
            <Badge day={day.day} text={i + 1} ring />
          </Pressable>
        ),
      }))
    : trip.days
        .filter((d) => d.stops.length)
        .map((d) => ({
          key: `day-${d.day}`,
          lat: d.stops.reduce((sum, p) => sum + p.lat, 0) / d.stops.length,
          lng: d.stops.reduce((sum, p) => sum + p.lng, 0) / d.stops.length,
          size: 64,
          render: () => (
            <Pressable
              role="button"
              aria-label={`Show day ${d.day}`}
              onPress={() => setTab(d.day)}
              style={{ width: 64, height: 64, alignItems: 'center', justifyContent: 'center' }}>
              <View
                style={{
                  paddingHorizontal: 12,
                  paddingVertical: 5,
                  borderRadius: 16,
                  borderWidth: 2,
                  borderColor: color.white,
                  backgroundColor: dayColor(d.day).fill,
                }}>
                <T size={14} w={700} tint={dayColor(d.day).ink} numberOfLines={1}>
                  Day {d.day}
                </T>
              </View>
            </Pressable>
          ),
        }));

  return (
    <View style={{ flex: 1 }}>
      <Map
        points={visible.flatMap((d) => d.stops).length ? visible.flatMap((d) => d.stops).map(pick) : [pick(trip)]}
        lines={visible.map((d) => ({
          color: dayColor(d.day).fill,
          points: d.line.map(([lat, lng]) => ({ lat, lng })),
        }))}
        markers={markers}
        pad={{ top: inset.top + 80, bottom: sheet + 20, side: 50 }}
      />
      <View
        style={{
          position: 'absolute',
          top: inset.top + 12,
          left: 20,
          right: 20,
          flexDirection: 'row',
          justifyContent: 'space-between',
        }}>
        <Back />
        {!trip.shared && (
          <Pressable
            role="button"
            onPress={() => setEditing(true)}
            style={[
              { height: 48, paddingHorizontal: 22, borderRadius: 24, justifyContent: 'center' },
              { backgroundColor: color.white },
              shadow.round,
            ]}>
            <T w={600}>Edit</T>
          </Pressable>
        )}
      </View>
      <Sheet style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: sheet }}>
        {!day && (
          <View style={{ paddingHorizontal: 20, paddingTop: 10 }}>
            <Title>
              {plural(trip.days.length, 'day')} in {trip.city}
            </Title>
            <T size={15} tint={color.muted}>
              {[plural(stops.length, 'stop'), fromVideo && `${fromVideo} from your video`].filter(Boolean).join(', ')}
            </T>
          </View>
        )}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={{ flexGrow: 0, flexShrink: 0, borderBottomWidth: 1, borderColor: color.line }}
          contentContainerStyle={{ paddingHorizontal: 12, flexGrow: 1 }}>
          {['Overview', ...trip.days.map((d) => `Day ${d.day}`)].map((label, i) => (
            <Pressable
              key={label}
              role="tab"
              aria-selected={tab === i}
              onPress={() => setTab(i)}
              style={{
                flexGrow: 1,
                height: 48,
                paddingHorizontal: 12,
                alignItems: 'center',
                justifyContent: 'center',
                borderBottomWidth: 3,
                borderColor: tab !== i ? 'transparent' : i ? dayColor(i).fill : color.ink,
              }}>
              <T w={600} tint={tab === i ? color.ink : color.muted}>
                {label}
              </T>
            </Pressable>
          ))}
        </ScrollView>
        <ScrollView
          key={tab}
          contentContainerStyle={{ padding: 20, paddingBottom: inset.bottom + 24, gap: day ? 0 : 12 }}>
          {day ? (
            <DayPlan
              day={day}
              date={dateOf(day.day)}
              onOpen={(place) => router.push({ pathname: '/place/[id]', params: { id: place.id, day: day.day } })}
              onAdd={trip.shared ? undefined : () => setAdding(true)}
            />
          ) : (
            trip.days.map((d) => (
              <DayCard key={d.day} day={d} date={dateOf(d.day)} onPress={() => setTab(d.day)} />
            ))
          )}
          {!!trip.shared && !day && <Button label="Copy this trip" icon={Copy} onPress={copy} />}
        </ScrollView>
      </Sheet>
      <Modal visible={adding} animationType="slide" onRequestClose={() => setAdding(false)}>
        <PlaceSearch
          title={`Add to day ${tab}`}
          near={pick(day?.stops[0] ?? trip)}
          onPick={add}
          onClose={() => setAdding(false)}
        />
      </Modal>
    </View>
  );
}

const pick = ({ id, lat, lng }: { id: number; lat: number; lng: number }) => ({ key: String(id), lat, lng });

function Badge({ day, text, ring }: { day: number; text: number; ring?: boolean }) {
  const { fill, ink } = dayColor(day);
  return (
    <View
      style={{
        width: 32,
        height: 32,
        borderRadius: 16,
        borderWidth: ring ? 2 : 0,
        borderColor: color.white,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: fill,
      }}>
      <T size={15} w={700} tint={ink}>
        {text}
      </T>
    </View>
  );
}

function DayCard({ day, date, onPress }: { day: Day; date: string | null; onPress: () => void }) {
  return (
    <Pressable
      role="button"
      onPress={onPress}
      style={{ borderWidth: 1, borderColor: color.line, borderRadius: 20, overflow: 'hidden' }}>
      {day.stops.length > 0 && (
        <View style={{ flexDirection: 'row', gap: 2 }}>
          {day.stops.slice(0, 4).map((place) => (
            <Picture key={place.id} photo={place.photos[0]} style={{ flex: 1, height: 62 }} />
          ))}
        </View>
      )}
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10, paddingHorizontal: 14 }}>
        <Badge day={day.day} text={day.day} />
        <View style={{ flex: 1 }}>
          <T size={17} w={600}>
            {day.area ?? 'Free day'}
          </T>
          <T tint={color.muted}>{[date, summary(day)].filter(Boolean).join(' · ')}</T>
        </View>
      </View>
    </Pressable>
  );
}

type PlanProps = { day: Day; date: string | null; onOpen: (place: Place) => void; onAdd?: () => void };

function DayPlan({ day, date, onOpen, onAdd }: PlanProps) {
  return (
    <>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'baseline', columnGap: 12, marginBottom: 14 }}>
        <Title size={24} style={{ flex: 1 }}>
          {[`Day ${day.day}`, day.area].filter(Boolean).join(', ')}
        </Title>
        <T size={15} tint={color.muted}>
          {date ?? (day.walking ? `${day.walking} min walking` : '')}
        </T>
      </View>
      {!day.stops.length && <Notice title="Nothing planned" text="Leave it free, or add a place." />}
      {day.stops.map((place, i) => (
        <View key={place.id}>
          {i > 0 && (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, height: 44, paddingLeft: 44 }}>
              <Footprints size={16} color={color.muted} />
              <T size={14} tint={color.muted}>
                {day.legs[i - 1]} min walk
              </T>
            </View>
          )}
          <Pressable
            role="button"
            onPress={() => onOpen(place)}
            style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <Badge day={day.day} text={i + 1} />
            <Picture photo={place.photos[0]} style={{ width: 76, height: 64, borderRadius: 14 }} />
            <View style={{ flex: 1 }}>
              <T w={600}>{place.name}</T>
              <T tint={color.muted}>{place.kind}</T>
              {place.found && (
                <T w={600} tint={color.primary}>
                  From your video
                </T>
              )}
            </View>
          </Pressable>
        </View>
      ))}
      {onAdd && (
        <Pressable
          role="button"
          onPress={onAdd}
          style={{ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 48, marginTop: 14 }}>
          <Plus size={22} color={color.primary} />
          <T w={600} tint={color.primary}>
            Add a place
          </T>
        </Pressable>
      )}
    </>
  );
}
