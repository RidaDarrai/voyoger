import { useRouter } from 'expo-router';
import { useIncomingShare } from 'expo-sharing';
import { useEffect } from 'react';

/** Opens the importer when a reel or TikTok is shared to the app. */
export function IncomingShare() {
  const router = useRouter();
  const { sharedPayloads, clearSharedPayloads } = useIncomingShare();
  const text = sharedPayloads[0]?.value;
  useEffect(() => {
    if (!text) return;
    clearSharedPayloads();
    router.navigate({ pathname: '/import', params: { text } });
  }, [text, clearSharedPayloads, router]);
  return null;
}
