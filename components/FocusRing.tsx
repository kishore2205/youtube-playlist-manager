import React from 'react';
import { Pressable, StyleSheet, ViewStyle, type PressableProps } from 'react-native';
import { Colors } from '../constants/theme';

export type FocusRingProps = PressableProps & {
  style?: ViewStyle | ViewStyle[];
};

export function FocusRing({ style, children, ...props }: FocusRingProps) {
  return (
    <Pressable
      {...props}
      style={(state) => {
        const pressed = (state as any).pressed;
        const focused = (state as any).focused;
        return [
          styles.base,
          focused && styles.focused,
          pressed && styles.pressed,
          style,
        ];
      }}
    >
      {children}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {},
  focused: {
    // web browsers will use outline; native will get a subtle shadow
    outlineWidth: 3,
    outlineColor: Colors.light.tint,
    outlineOffset: 2,
    shadowColor: Colors.light.tint,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.18,
    shadowRadius: 6,
    elevation: 3,
  },
  pressed: {
    opacity: 0.85,
  },
});
