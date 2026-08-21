import { useRouter } from 'expo-router';
import { ArrowLeft, Check, ImageIcon, type LucideIcon } from 'lucide-react-native';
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

type ButtonProps = {
  label: string;
  onPress: () => void;
  icon?: LucideIcon;
  outline?: boolean;
  busy?: boolean;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
};

export function Button({ label, onPress, icon: Icon, outline, busy, disabled, style }: ButtonProps) {
  const ink = outline ? color.ink : color.white;
  return (
    <Pressable
      role="button"
      aria-label={label}
      aria-disabled={disabled || busy}
      disabled={disabled || busy}
      onPress={onPress}
      style={({ pressed }) => [
        {
          height: 54,
          borderRadius: 27,
          paddingHorizontal: 20,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 8,
          backgroundColor: outline ? color.white : pressed ? '#083F3B' : color.primary,
          borderWidth: outline ? 1.5 : 0,
          borderColor: color.ink,
          opacity: disabled ? 0.45 : 1,
        },
        style,
      ]}>
      {busy ? <ActivityIndicator color={ink} /> : Icon && <Icon size={20} color={ink} />}
      <T size={17} w={600} tint={ink}>
        {label}
      </T>
    </Pressable>
  );
}

type RoundProps = {
  icon: LucideIcon;
  label: string;
  onPress: () => void;
  size?: number;
  fill?: string;
  ink?: string;
  flat?: boolean;
  style?: StyleProp<ViewStyle>;
};

export function Round(props: RoundProps) {
  const { icon: Icon, label, onPress, size = 48, fill = color.white, ink = color.ink, flat, style } = props;
  return (
    <Pressable
      role="button"
      aria-label={label}
      onPress={onPress}
      style={[
        { width: size, height: size, borderRadius: size / 2, backgroundColor: fill },
        { alignItems: 'center', justifyContent: 'center' },
        !flat && shadow.round,
        style,
      ]}>
      <Icon size={22} color={ink} />
    </Pressable>
  );
}

export function Back() {
  const router = useRouter();
  const back = () => (router.canGoBack() ? router.back() : router.replace('/home'));
  return <Round icon={ArrowLeft} label="Back" onPress={back} />;
}

/** A place photo, or a quiet placeholder when there isn't one. */
export function Picture({ photo, style, alt }: { photo?: Photo; style: StyleProp<ImageStyle>; alt?: string }) {
  if (photo) return <Image source={{ uri: photoUrl(photo) }} alt={alt} style={style} />;
  return (
    <View
      style={[
        { backgroundColor: color.mint, alignItems: 'center', justifyContent: 'center' },
        style as StyleProp<ViewStyle>,
      ]}>
      <ImageIcon size={22} color={color.primary} />
    </View>
  );
}

export function Sheet({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return (
    <View
      style={[
        { backgroundColor: color.white, borderTopLeftRadius: 28, borderTopRightRadius: 28, paddingTop: 10 },
        shadow.sheet,
        style,
      ]}>
      <View
        style={{ width: 36, height: 4, borderRadius: 2, backgroundColor: color.grabber, alignSelf: 'center' }}
      />
      {children}
    </View>
  );
}

export function Chip({ label, on, onPress }: { label: string; on: boolean; onPress: () => void }) {
  return (
    <Pressable
      role="button"
      aria-label={label}
      aria-selected={on}
      onPress={onPress}
      style={[
        { height: 46, paddingHorizontal: 20, borderRadius: 23, justifyContent: 'center' },
        { backgroundColor: on ? color.primary : color.white },
        { boxShadow: '0 4px 12px rgba(20,60,70,0.12)' },
      ]}>
      <T w={600} tint={on ? color.white : color.ink}>
        {label}
      </T>
    </Pressable>
  );
}

type NoticeProps = { title: string; text?: string; action?: string; onPress?: () => void };

/** Empty and error states. */
export function Notice({ title, text, action, onPress }: NoticeProps) {
  return (
    <View style={{ alignItems: 'center', padding: 28, gap: 8 }}>
      <Title size={20} style={{ textAlign: 'center' }}>
        {title}
      </Title>
      {text && (
        <T tint={color.muted} style={{ textAlign: 'center' }}>
          {text}
        </T>
      )}
      {action && onPress && <Button label={action} onPress={onPress} style={{ marginTop: 10 }} />}
    </View>
  );
}

export function Loading({ error, retry }: { error?: string; retry: () => void }) {
  if (error) return <Notice title="That didn't load" text={error} action="Try again" onPress={retry} />;
  return <ActivityIndicator color={color.primary} style={{ padding: 40 }} />;
}

/** The box of a checkbox; its row handles the press. */
export function Tick({ on }: { on: boolean }) {
  return (
    <View
      style={[
        { width: 24, height: 24, borderRadius: 7, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
        { borderColor: on ? color.primary : color.idle, backgroundColor: on ? color.primary : color.white },
      ]}>
      {on && <Check size={16} strokeWidth={3} color={color.white} />}
    </View>
  );
}
