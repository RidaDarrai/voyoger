import { MapPin, X } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, View } from 'react-native';

import { api, type Spot } from './api';
import { Field } from './field';
import { Screen } from './screen';
import { color } from './theme';
import { Round, T, Title } from './ui';

/** Runs a search once typing pauses, and drops answers that arrive too late. */
export function useSearch<R>(path: string, text: string) {
  const [state, setState] = useState<{ for: string; results?: R[]; error?: string }>({ for: '' });
  const query = text.trim();
  useEffect(() => {
    if (query.length < 2) return;
    let current = true;
    const timer = setTimeout(() => {
      api<R[]>(`${path}${path.includes('?') ? '&' : '?'}q=${encodeURIComponent(query)}`).then(
        (results) => current && setState({ for: query, results }),
        (problem: Error) => current && setState({ for: query, error: problem.message }),
      );
    }, 450);
    return () => {
      current = false;
      clearTimeout(timer);
    };
  }, [path, query]);
  const settled = state.for === query;
  return {
    results: query.length < 2 ? undefined : state.results,
    error: settled ? state.error : undefined,
    busy: query.length >= 2 && !settled,
  };
}

export function SearchStatus({ busy, error, empty }: { busy: boolean; error?: string; empty: boolean }) {
  if (busy) return <ActivityIndicator color={color.primary} />;
  if (error) return <T role="alert" tint={color.alert}>{error}</T>;
  return empty ? <T tint={color.muted}>No matches. Try another spelling.</T> : null;
}

type RowProps = { title: string; text: string; onPress: () => void };

export function ResultRow({ title, text, onPress }: RowProps) {
  return (
    <Pressable
      role="button"
      onPress={onPress}
      style={{ flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 60 }}>
      <View
        style={{
          width: 44,
          height: 44,
          borderRadius: 14,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: color.surface,
        }}>
        <MapPin size={20} color={color.primary} />
      </View>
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
}

type Props = {
  title: string;
  start?: string;
  /** Prefer places around here */
  near?: { lat: number; lng: number };
  onPick: (spot: Spot) => void;
  onClose: () => void;
  error?: string;
};

export function PlaceSearch({ title, start = '', near, onPick, onClose, error }: Props) {
  const [text, setText] = useState(start);
  const search = useSearch<Spot>(near ? `/search/places?lat=${near.lat}&lng=${near.lng}` : '/search/places', text);
  return (
    <Screen header={<Round icon={X} label="Close" onPress={onClose} />}>
      <Title size={32}>{title}</Title>
      <Field
        hideLabel
        autoFocus
        label="Name or address"
        placeholder="Name or address"
        value={text}
        maxLength={200}
        onChangeText={setText}
      />
      {!!error && (
        <T role="alert" tint={color.alert}>
          {error}
        </T>
      )}
      <SearchStatus busy={search.busy} error={search.error} empty={search.results?.length === 0} />
      <View>
        {search.results?.map((spot, i) => (
          <ResultRow
            key={i}
            title={spot.name}
            text={[spot.kind, spot.area, spot.city, spot.country].filter(Boolean).join(', ')}
            onPress={() => onPick(spot)}
          />
        ))}
      </View>
    </Screen>
  );
}
