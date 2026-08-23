import { getSharedPayloads } from 'expo-sharing';

/** Android opens voyoger://expo-sharing when a reel or TikTok is shared to the app. */
export function redirectSystemPath({ path }: { path: string; initial: boolean }) {
  if (!path.includes('://expo-sharing')) return path;
  const text = getSharedPayloads()[0]?.value;
  return text ? `/import?text=${encodeURIComponent(text)}` : '/import';
}
