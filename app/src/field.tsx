import { useState } from 'react';
import { TextInput, View, type TextInputProps } from 'react-native';

import { color, font } from './theme';
import { T } from './ui';

type Props = Omit<TextInputProps, 'ref'> & { label: string; hideLabel?: boolean };

export function Field({ label, hideLabel, style, multiline, ...rest }: Props) {
  const [active, setActive] = useState(false);
  return (
    <View style={{ gap: 6 }}>
      {!hideLabel && (
        <T size={15} w={600}>
          {label}
        </T>
      )}
      <TextInput
        aria-label={label}
        placeholderTextColor={color.muted}
        multiline={multiline}
        {...rest}
        onFocus={() => setActive(true)}
        onBlur={() => setActive(false)}
        style={[
          {
            height: multiline ? 130 : 56,
            paddingHorizontal: 16,
            paddingVertical: multiline ? 14 : 0,
            borderRadius: 18,
            borderWidth: 2,
            borderColor: active ? color.primary : color.line,
            fontFamily: font[400],
            fontSize: 17,
            color: color.ink,
            textAlignVertical: multiline ? 'top' : 'center',
            outlineColor: 'transparent', // browsers add their own ring
          },
          style,
        ]}
      />
    </View>
  );
}
