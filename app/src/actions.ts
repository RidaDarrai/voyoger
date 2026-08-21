import { Alert, Linking, Platform, Share } from 'react-native';

import type { Found, Place } from './api';

export const directions = ({ lat, lng }: { lat: number; lng: number }) =>
  Linking.openURL(`https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}&travelmode=walking`);

export function sharePlace(place: Place) {
  const where = [place.name, place.city].filter(Boolean).join(', ');
  const link = `https://www.google.com/maps/search/?api=1&query=${place.lat},${place.lng}`;
  // Closing the share menu counts as an error in browsers
  Share.share({ message: `${where}\n${link}` }).catch(() => {});
}

const clock = (second: number) => `${Math.floor(second / 60)}:${String(second % 60).padStart(2, '0')}`;

/** Where in the video a place came up. */
export function evidence({ where, second }: Found) {
  if (where === 'caption') return 'In the caption';
  const verb = where === 'speech' ? 'Said' : 'On screen';
  return second === null ? `${verb} in the video` : `${verb} at ${clock(second)}`;
}

export const plural = (count: number, one: string, many = `${one}s`) => `${count} ${count === 1 ? one : many}`;

/** React Native's Alert does nothing in browsers. */
export function showError(problem: unknown) {
  const { message } = problem as Error;
  if (Platform.OS === 'web') window.alert(message);
  else Alert.alert("That didn't work", message);
}

export function confirm(title: string, action: string, run: () => void) {
  if (Platform.OS === 'web') {
    if (window.confirm(title)) run();
    return;
  }
  Alert.alert(title, undefined, [
    { text: 'Cancel', style: 'cancel' },
    { text: action, style: 'destructive', onPress: run },
  ]);
}
