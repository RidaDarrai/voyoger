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
  status: 'caption' | 'watching' | 'matching' | 'ready' | 'failed';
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
export type Trip = Omit<TripRow, 'days' | 'stops'> & { days: Day[] };
