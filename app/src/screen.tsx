import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Back } from './ui';

type Props = { children: ReactNode; footer?: ReactNode; header?: ReactNode };

/** A page with a back button, scrolling content and a button that stays at the bottom. */
export function Screen({ children, footer, header = <Back /> }: Props) {
  const inset = useSafeAreaInsets();
  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={{ flex: 1, paddingTop: inset.top + 12 }}>
      <View style={{ paddingHorizontal: 20, paddingBottom: 14 }}>{header}</View>
      <ScrollView
        style={{ flex: 1 }}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 24, gap: 16 }}>
        {children}
      </ScrollView>
      <View style={{ paddingHorizontal: 20, paddingBottom: Math.max(inset.bottom, 20) }}>{footer}</View>
    </KeyboardAvoidingView>
  );
}
