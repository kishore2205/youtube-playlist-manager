import React from "react";
import { StyleSheet, Text, View } from "react-native";

type Props = {
  percent?: number; // 0-100
  size?: number;
  strokeWidth?: number;
};

// Simple placeholder circular progress (visual can be upgraded later with react-native-svg)
export default function ProgressRing({ percent = 0, size = 48 }: Props) {
  const display = Math.max(0, Math.min(100, Math.round(percent)));
  return (
    <View style={[styles.circle, { width: size, height: size, borderRadius: size / 2 }]}>
      <Text style={styles.text}>{display}%</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  circle: {
    backgroundColor: "#0f0f0f",
    borderWidth: 2,
    borderColor: "#333",
    alignItems: "center",
    justifyContent: "center",
  },
  text: { color: "#fff", fontSize: 12, fontWeight: "600" },
});
