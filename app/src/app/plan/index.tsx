import { useRouter } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { plural } from '@/actions';
import type { Destination } from '@/api';
import { Field } from '@/field';
import { ResultRow, SearchStatus, useSearch } from '@/place-search';
import { Screen } from '@/screen';
import { color } from '@/theme';
import { T, Title } from '@/ui';

export default function PickDestination() {
  const router = useRouter();
  const [text, setText] = useState('');
  const search = useSearch<Destination>('/search/destinations', text);
  return (
    <Screen>
      <T size={15} tint={color.muted}>
        Step 1 of 2
      </T>
      <Title size={32}>Where are you going?</Title>
      <Field
        hideLabel
        autoFocus
        label="City, region or country"
        placeholder="City, region or country"
        value={text}
        maxLength={100}
        onChangeText={setText}
      />
      <SearchStatus busy={search.busy} error={search.error} empty={search.results?.length === 0} />
      <View>
        {search.results?.map(({ name, region, country, lat, lng, saved }, i) => (
          <ResultRow
            key={i}
            title={name}
            text={[
              [region !== name && region, country !== name && country].filter(Boolean).join(', '),
              saved && plural(saved, 'saved place'),
            ]
              .filter(Boolean)
              .join(' · ')}
            onPress={() =>
              router.push({ pathname: '/plan/length', params: { name, country: country ?? '', lat, lng } })
            }
          />
        ))}
      </View>
    </Screen>
  );
}
