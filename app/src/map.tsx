import { useMemo, useRef, useState, type ReactNode } from 'react';
import { Image, Linking, PanResponder, PixelRatio, Platform, View, type GestureResponderEvent } from 'react-native';
import Svg, { Polyline } from 'react-native-svg';

import { T } from './ui';

export type LatLng = { lat: number; lng: number };
export type Marker = LatLng & { key: string; size: number; render: (count: number) => ReactNode };
type Line = { points: LatLng[]; color: string };
type Padding = { top: number; bottom: number; side: number };
type Camera = { x: number; y: number; zoom: number };

const TILE = 256;
const MIN = 3;
const MAX = 18;
// Sharper tiles on dense screens
const DETAIL = PixelRatio.get() > 1.5 ? 1 : 0;
// OpenStreetMap asks native apps to name themselves; browsers do it on their own
const headers = Platform.OS === 'web' ? undefined : { 'User-Agent': 'app.voyoger/1.0' };

/** Web Mercator, with the whole world between 0 and 1. */
export function project({ lat, lng }: LatLng) {
  const sin = Math.sin((lat * Math.PI) / 180);
  return { x: lng / 360 + 0.5, y: 0.5 - Math.log((1 + sin) / (1 - sin)) / (4 * Math.PI) };
}

const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));

/** The camera that shows every point inside the padding. */
export function fit(points: LatLng[], width: number, height: number, pad: Padding): Camera {
  const spots = points.map(project);
  const xs = spots.map((p) => p.x);
  const ys = spots.map((p) => p.y);
  const [left, right] = [Math.min(...xs), Math.max(...xs)];
  const [top, bottom] = [Math.min(...ys), Math.max(...ys)];
  const across = Math.max(40, width - 2 * pad.side) / Math.max(right - left, 1e-9);
  const down = Math.max(40, height - pad.top - pad.bottom) / Math.max(bottom - top, 1e-9);
  const zoom = clamp(Math.log2(Math.min(across, down) / TILE), MIN, 16);
  const shift = (pad.bottom - pad.top) / 2 / (TILE * 2 ** zoom);
  return { x: (left + right) / 2, y: (top + bottom) / 2 + shift, zoom };
}
