import React from "react";
import { StyleSheet, Text, View } from "react-native";

type Props = {
  xp: number;
  nextLevelXp: number;
};

export default function XPBar({ xp, nextLevelXp }: Props) {
  const pct = Math.min(100, Math.round((xp / nextLevelXp) * 100));
  return (
    <View style={styles.container}>
      <View style={styles.row}>
        <Text style={styles.label}>XP: {xp}/{nextLevelXp}</Text>
        <Text style={styles.pct}>{pct}%</Text>
      </View>
      <View style={styles.barBackground}>
        <View style={[styles.barFill, { width: `${pct}%` }]} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { marginVertical: 8 },
  row: { flexDirection: "row", justifyContent: "space-between", marginBottom: 6 },
  label: { color: "#fff" },
  pct: { color: "#aaa" },
  barBackground: { height: 10, backgroundColor: "#222", borderRadius: 6, overflow: "hidden" },
  barFill: { height: 10, backgroundColor: "#ff0000" },
});
