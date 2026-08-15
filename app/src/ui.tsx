import { useRouter } from 'expo-router';
import { ArrowLeft, ImageIcon, type LucideIcon } from 'lucide-react-native';
import type { ReactNode } from 'react';
import {
  ActivityIndicator,
  Image,
  Pressable,
  Text,
  View,
  type ImageStyle,
  type StyleProp,
  type TextProps,
  type ViewStyle,
} from 'react-native';

import { photoUrl, type Photo } from './api';
import { color, font, shadow } from './theme';

type TProps = TextProps & { size?: number; w?: 400 | 500 | 600 | 700; tint?: string };

export function T({ size = 16, w = 400, tint = color.ink, style, ...rest }: TProps) {
  return (
    <Text
      {...rest}
      style={[{ fontFamily: font[w], fontSize: size, lineHeight: Math.round(size * 1.35), color: tint }, style]}
    />
  );
}

export function Title({ size = 26, tint = color.ink, style, ...rest }: Omit<TProps, 'w'>) {
  return (
    <Text
      role="heading"
      {...rest}
      style={[
        {
          fontFamily: font.title,
          fontSize: size,
          lineHeight: Math.round(size * 1.18),
          letterSpacing: -0.01 * size,
          color: tint,
        },
        style,
      ]}
    />
  );
}
