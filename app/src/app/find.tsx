import { useRouter } from 'expo-router';
import { useState } from 'react';

import { api, type Place, type Spot } from '@/api';
import { PlaceSearch } from '@/place-search';

export default function Find() {
  const router = useRouter();
  const [error, setError] = useState('');
  async function pick(spot: Spot) {
    try {
      const place = await api<Place>('/places', 'POST', spot);
      router.replace(`/place/${place.id}`);
    } catch (problem) {
      setError((problem as Error).message);
    }
  }
  const close = () => (router.canGoBack() ? router.back() : router.replace('/home'));
  return <PlaceSearch title="Add a place" error={error} onPick={pick} onClose={close} />;
}
