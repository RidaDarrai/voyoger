import Constants from 'expo-constants';
import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

export type Photo = { url: string; author: string; license: string; page: string };
export type Kind = string;
export type Spot = {
  name: string;
  kind: Kind;
  lat: number;
  lng: number;
  area?: string | null;
  city?: string | null;
  country?: string | null;
  address?: string | null;
  hours?: string | null;
};
export type Found = { where: 'caption' | 'speech' | 'screen'; second: number | null };
export type Place = Spot & {
  id: number;
  group: 'sights' | 'food' | 'views' | 'nightlife';
  price: string | null;
  about: string | null;
  photos: Photo[];
  video_url: string | null;
  found: Found | null;
  saved: boolean;
  liked: boolean;
};
export type Candidate = Omit<Spot, 'lat' | 'lng'> & {
  lat: number | null;
  lng: number | null;
  photos: Photo[];
  found: Found;
  sure: boolean;
};
export type Video = {
  id: number;
  status: 'caption' | 'watching' | 'matching' | 'ready' | 'failed' | 'unopened';
  error: string | null;
  city: string | null;
  country: string | null;
  places: Candidate[];
  reviewed: number;
};
export type Destination = {
  name: string;
  country: string | null;
  region?: string | null;
  lat: number;
  lng: number;
  saved?: number;
};
export type Day = {
  day: number;
  area: string | null;
  stops: Place[];
  walking: number;
  legs: number[];
  line: [number, number][];
};
export type TripRow = {
  id: number;
  city: string;
  country: string | null;
  lat: number;
  lng: number;
  days: number;
  start_date: string | null;
  stops: number;
};
export type Trip = Omit<TripRow, 'days' | 'stops'> & { days: Day[]; shared: number };

// While developing, the server runs on the same computer as Expo.
const host = Constants.expoConfig?.hostUri?.split(':')[0] ?? 'localhost';
const server = process.env.EXPO_PUBLIC_API_URL ?? `http://${host}:8000`;

export const photoUrl = (photo: Photo) => (photo.url.startsWith('/') ? server + photo.url : photo.url);

export async function api<T>(path: string, method = 'GET', body?: unknown): Promise<T> {
  let reply: Response;
  try {
    reply = await fetch(server + path, {
      method,
      headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new Error("We can't reach the server. Check your connection and try again.");
  }
  if (reply.status === 204) return undefined as T;
  const data = await reply.json().catch(() => null);
  if (!reply.ok) {
    throw new Error(typeof data?.detail === 'string' ? data.detail : 'Something went wrong. Try again.');
  }
  return data;
}

/** Loads a path every time its screen comes into view. */
export function useLoad<T>(path: string) {
  const [data, setData] = useState<T>();
  const [error, setError] = useState<string>();
  const reload = useCallback(() => {
    let current = true;
    api<T>(path).then(
      (fresh) => {
        if (!current) return;
        setData(fresh);
        setError(undefined);
      },
      (problem: Error) => current && setError(problem.message),
    );
    return () => {
      current = false;
    };
  }, [path]);
  useFocusEffect(reload);
  return { data, setData, error, reload };
}
