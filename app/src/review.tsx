import { Plus } from 'lucide-react-native';
import { useState } from 'react';
import { Modal, Pressable, View } from 'react-native';

import { evidence, plural } from './actions';
import type { Candidate, Spot, Video } from './api';
import { PlaceSearch } from './place-search';
import { Screen } from './screen';
import { color } from './theme';
import { Button, Picture, T, Tick, Title } from './ui';

export type Choice = { picks: { index: number; fixed?: Spot }[]; added: Spot[] };
type Row = { place: Candidate | Spot; index?: number; on: boolean; fixed?: Spot };

const located = (row: Row) => !!row.fixed || row.place.lat !== null;

/** Untick, correct or add places before anything is saved. */
export function Review({ video, onDone }: { video: Video; onDone: (choice: Choice) => void }) {
  const [rows, setRows] = useState<Row[]>(() =>
    video.places.map((place, index) => ({ place, index, on: place.sure && place.lat !== null })),
  );
  // The row being corrected, or 'new'
  const [searching, setSearching] = useState<number | 'new'>();
  const change = (at: number, next: Partial<Row>) =>
    setRows((all) => all.map((row, i) => (i === at ? { ...row, ...next } : row)));
  const count = rows.filter((row) => row.on).length;
  const middle = rows.map((row) => row.fixed ?? row.place).find((p): p is Spot => p.lat !== null);

  function pick(spot: Spot) {
    if (searching === 'new') setRows((all) => [...all, { place: spot, on: true }]);
    else if (searching !== undefined) change(searching, { fixed: spot, on: true });
    setSearching(undefined);
  }

  function done() {
    const on = rows.filter((row) => row.on);
    onDone({
      picks: on.flatMap(({ index, fixed }) => (index === undefined ? [] : [{ index, fixed }])),
      added: on.flatMap(({ index, place }) => (index === undefined ? [place as Spot] : [])),
    });
  }

  return (
    <Screen
      footer={
        <Button
          label={count ? `Save ${plural(count, 'place')}` : 'Continue without saving'}
          onPress={done}
        />
      }>
      <Title size={32}>
        {video.places.length ? `We found ${plural(video.places.length, 'place')}` : 'No places in this one'}
      </Title>
      <T tint={color.muted}>
        {video.places.length ? "Untick anything that's wrong." : 'You can still add the ones you noticed.'}
      </T>
      {rows.map((row, i) => {
        const { place, fixed } = row;
        const known = located(row);
        const unsure = !fixed && 'sure' in place && !place.sure;
        const name = fixed?.name ?? place.name;
        return (
          <View key={i} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <Pressable
              role="checkbox"
              aria-label={name}
              aria-checked={row.on}
              // Without a spot on the map there is nothing to save yet
              onPress={() => (known ? change(i, { on: !row.on }) : setSearching(i))}
              style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 76 }}>
              <Tick on={row.on} />
              <Picture
                photo={'photos' in place ? place.photos[0] : undefined}
                style={{ width: 68, height: 68, borderRadius: 16 }}
              />
              <View style={{ flex: 1 }}>
                <T size={17} w={600}>
                  {name}
                </T>
                <T size={15} tint={color.muted}>
                  {[fixed?.kind ?? place.kind, fixed?.area ?? place.area].filter(Boolean).join(', ')}
                </T>
                <T size={15} tint={color.primary}>
                  {!known
                    ? 'Not found on the map'
                    : unsure
                      ? 'Not sure which one'
                      : 'found' in place
                        ? evidence(place.found)
                        : 'Added by you'}
                </T>
              </View>
            </Pressable>
            {(unsure || !known) && (
              <Pressable
                role="button"
                aria-label={`Fix ${name}`}
                onPress={() => setSearching(i)}
                style={{
                  height: 44,
                  paddingHorizontal: 18,
                  borderRadius: 22,
                  justifyContent: 'center',
                  backgroundColor: color.yellow,
                }}>
                <T w={600}>Fix</T>
              </Pressable>
            )}
          </View>
        );
      })}
      <Pressable
        role="button"
        onPress={() => setSearching('new')}
        style={{ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 48 }}>
        <Plus size={22} color={color.primary} />
        <T w={600} tint={color.primary}>
          Add one we missed
        </T>
      </Pressable>
      <Modal visible={searching !== undefined} animationType="slide" onRequestClose={() => setSearching(undefined)}>
        <PlaceSearch
          title={searching === 'new' ? 'Add a place' : 'Which place is it?'}
          start={typeof searching === 'number' ? rows[searching].place.name : ''}
          near={middle}
          onPick={pick}
          onClose={() => setSearching(undefined)}
        />
      </Modal>
    </Screen>
  );
}
