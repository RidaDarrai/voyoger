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
const agent = process.env.EXPO_PUBLIC_USER_AGENT ?? 'travel-places-app-dev/0.1';
const headers = Platform.OS === 'web' ? undefined : { 'User-Agent': agent };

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

function Tiles({ camera, width, height }: { camera: Camera; width: number; height: number }) {
  const z = clamp(Math.round(camera.zoom) + DETAIL, 0, 19);
  const count = 2 ** z;
  const size = (TILE * 2 ** camera.zoom) / count;
  const left = camera.x * count - width / 2 / size;
  const top = camera.y * count - height / 2 / size;
  const tiles = [];
  for (let x = Math.floor(left); x < left + width / size; x++) {
    for (let y = Math.max(0, Math.floor(top)); y < Math.min(count, top + height / size); y++) {
      const column = ((x % count) + count) % count;
      tiles.push(
        <Image
          key={`${z}/${x}/${y}`}
          source={{ uri: `https://tile.openstreetmap.org/${z}/${column}/${y}.png`, headers }}
          style={{
            position: 'absolute',
            left: Math.round((x - left) * size),
            top: Math.round((y - top) * size),
            width: Math.ceil(size) + 1,
            height: Math.ceil(size) + 1,
          }}
        />,
      );
    }
  }
  return <>{tiles}</>;
}

type Finger = { x: number; y: number };

function fingersOf({ nativeEvent }: GestureResponderEvent): Finger[] {
  const touches = nativeEvent.touches?.length ? nativeEvent.touches : [nativeEvent];
  return touches.slice(0, 2).map((t) => ({ x: t.pageX, y: t.pageY }));
}

const middle = (f: Finger[]) => ({
  x: f.reduce((sum, p) => sum + p.x, 0) / f.length,
  y: f.reduce((sum, p) => sum + p.y, 0) / f.length,
});
const spread = (f: Finger[]) => (f.length < 2 ? 1 : Math.max(1, Math.hypot(f[0].x - f[1].x, f[0].y - f[1].y)));

/** One finger moves the map, two also zoom it. */
function drag(from: Camera, before: Finger[], after: Finger[]): Camera {
  const zoom = clamp(from.zoom + Math.log2(spread(after) / spread(before)), MIN, MAX);
  const scale = TILE * 2 ** zoom;
  const [a, b] = [middle(before), middle(after)];
  return { x: from.x - (b.x - a.x) / scale, y: clamp(from.y - (b.y - a.y) / scale, 0, 1), zoom };
}

type Props = {
  points: LatLng[];
  lines?: Line[];
  markers?: Marker[];
  pad: Padding;
  /** Join markers that would overlap */
  cluster?: boolean;
};

export function Map({ points, lines = [], markers = [], pad, cluster }: Props) {
  const [size, setSize] = useState({ width: 0, height: 0 });
  const [moved, setMoved] = useState<{ key: string; camera: Camera }>();
  const { width, height } = size;
  // A new set of points moves the camera back to show them all
  const key = JSON.stringify([points, width, height, pad]);
  const home = useMemo(() => {
    const [spots, w, h, padding] = JSON.parse(key) as [LatLng[], number, number, Padding];
    return fit(spots.length ? spots : [{ lat: 30, lng: 0 }], w, h, padding);
  }, [key]);
  const camera = moved?.key === key ? moved.camera : home;

  const latest = useRef({ camera, key });
  latest.current = { camera, key };
  const start = useRef<{ camera: Camera; fingers: Finger[] }>(undefined);

  const pan = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, { dx, dy, numberActiveTouches }) =>
        numberActiveTouches > 1 || Math.hypot(dx, dy) > 4,
      onPanResponderGrant: (event) => {
        start.current = { camera: latest.current.camera, fingers: fingersOf(event) };
      },
      onPanResponderMove: (event) => {
        const fingers = fingersOf(event);
        // Start over when a finger is added or lifted, otherwise the map jumps
        if (!start.current || start.current.fingers.length !== fingers.length) {
          start.current = { camera: latest.current.camera, fingers };
          return;
        }
        const { camera: from, fingers: before } = start.current;
        const now = latest.current.key;
        setMoved({ key: now, camera: drag(from, before, fingers) });
      },
    }),
  ).current;

  const scale = TILE * 2 ** camera.zoom;
  const place = (spot: LatLng) => {
    const { x, y } = project(spot);
    return { x: (x - camera.x) * scale + width / 2, y: (y - camera.y) * scale + height / 2 };
  };
  const placed: { marker: Marker; x: number; y: number; count: number }[] = [];
  for (const marker of markers) {
    const { x, y } = place(marker);
    const near = cluster && placed.find((p) => Math.hypot(p.x - x, p.y - y) < marker.size * 0.8);
    if (near) near.count++;
    else placed.push({ marker, x, y, count: 1 });
  }

  return (
    <View
      {...pan.panHandlers}
      onLayout={(event) => setSize(event.nativeEvent.layout)}
      style={{ flex: 1, overflow: 'hidden', backgroundColor: '#E8EFEE' }}>
      {width > 0 && (
        <>
          <Tiles camera={camera} width={width} height={height} />
          <Svg width={width} height={height} style={{ position: 'absolute', pointerEvents: 'none' }}>
            {lines.flatMap(({ points: path, color }, i) => {
              const at = path.map(place).map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
              const shared = { points: at, fill: 'none', strokeLinecap: 'round', strokeLinejoin: 'round' } as const;
              return [
                <Polyline key={`${i}-edge`} {...shared} stroke="#FFFFFF" strokeWidth={8} />,
                <Polyline key={i} {...shared} stroke={color} strokeWidth={5} />,
              ];
            })}
          </Svg>
          {placed.map(({ marker, x, y, count }) => (
            <View
              key={marker.key}
              style={{ position: 'absolute', left: x - marker.size / 2, top: y - marker.size / 2 }}>
              {marker.render(count)}
            </View>
          ))}
        </>
      )}
      <T
        size={11}
        role="link"
        onPress={() => Linking.openURL('https://www.openstreetmap.org/copyright')}
        style={{
          position: 'absolute',
          right: 8,
          bottom: Math.max(8, pad.bottom - 28),
          paddingHorizontal: 6,
          borderRadius: 6,
          overflow: 'hidden',
          backgroundColor: 'rgba(255,255,255,0.88)',
        }}>
        © OpenStreetMap contributors
      </T>
    </View>
  );
}
