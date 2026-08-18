import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useRef, useState } from 'react';
import { Animated, PanResponder, Pressable, StyleSheet, View, useWindowDimensions } from 'react-native';

import type { Photo } from './api';
import { color } from './theme';
import { Picture, T, Title } from './ui';

const STEP = 178;
const CARD = { width: 172, height: 252 };

type Item = { title: string; note: string; photo: Photo };

/** Cards that loop around; the middle one is larger and can be opened. */
export function Carousel<I extends Item>({ items, onOpen }: { items: I[]; onOpen: (item: I) => void }) {
  const { width } = useWindowDimensions();
  const [middle, setMiddle] = useState(0);
  const at = useRef(new Animated.Value(0)).current;
  const latest = useRef(0);
  latest.current = middle;

  // `middle` keeps counting up or down, so the loop never has to jump back
  useEffect(() => {
    Animated.spring(at, { toValue: middle, useNativeDriver: false, speed: 16, bounciness: 4 }).start();
  }, [at, middle]);

  const swipe = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, { dx, dy }) => Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(dy),
      onPanResponderTerminationRequest: () => false,
      onPanResponderMove: (_, { dx }) => at.setValue(latest.current - dx / STEP),
      onPanResponderRelease: (_, { dx }) => {
        const next = latest.current + (dx < -40 ? 1 : dx > 40 ? -1 : 0);
        if (next === latest.current) Animated.spring(at, { toValue: next, useNativeDriver: false }).start();
        setMiddle(next);
      },
    }),
  ).current;

  const reach = Math.ceil(width / 2 / STEP) + 1;
  const slots = Array.from({ length: reach * 2 + 1 }, (_, i) => middle - reach + i);
  return (
    <View {...swipe.panHandlers} style={{ height: 292, overflow: 'hidden' }}>
      {slots.map((slot) => {
        const item = items[((slot % items.length) + items.length) % items.length];
        const on = slot === middle;
        const range = [slot - 1, slot, slot + 1];
        const scale = at.interpolate({ inputRange: range, outputRange: [0.87, 1, 0.87], extrapolate: 'clamp' });
        const left = at.interpolate({ inputRange: range, outputRange: [STEP, 0, -STEP] });
        return (
          <Animated.View
            key={slot}
            style={{
              ...CARD,
              position: 'absolute',
              top: 18,
              left: (width - CARD.width) / 2,
              borderRadius: 34,
              overflow: 'hidden',
              backgroundColor: color.ink,
              transform: [{ translateX: left }, { scale }],
            }}>
            <Pressable
              role="button"
              aria-label={on ? `Plan a trip to ${item.title}` : `Show ${item.title}`}
              onPress={() => (on ? onOpen(item) : setMiddle(slot))}
              style={{ flex: 1 }}>
              <Picture photo={item.photo} style={StyleSheet.absoluteFill} />
              {on && (
                <LinearGradient
                  colors={['rgba(8,24,24,0)', 'rgba(8,24,24,0.82)']}
                  locations={[0.5, 1]}
                  style={{ flex: 1, justifyContent: 'flex-end', paddingHorizontal: 16, paddingBottom: 18 }}>
                  <Title size={19} tint={color.white}>
                    {item.title}
                  </Title>
                  <T size={14} tint={color.white}>
                    {item.note}
                  </T>
                </LinearGradient>
              )}
            </Pressable>
          </Animated.View>
        );
      })}
    </View>
  );
}
