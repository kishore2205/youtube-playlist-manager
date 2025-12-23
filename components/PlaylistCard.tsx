import React from "react";
import { Image, StyleSheet, Text, View } from "react-native";
import { FocusRing } from "./FocusRing";
import ProgressRing from "./ProgressRing";

type Props = {
  title: string;
  subtitle?: string;
  progress?: number; // 0-100
  thumbnail?: string;
  onPress?: () => void;
};

export default function PlaylistCard({ title, subtitle, progress = 0, thumbnail, onPress }: Props) {
  return (
    <FocusRing style={styles.card} onPress={onPress}>
      <View style={styles.row}>
        {thumbnail ? (
          <Image source={{ uri: thumbnail }} style={styles.thumb} />
        ) : (
          <View style={styles.thumbPlaceholder} />
        )}

        <View style={{ flex: 1, marginLeft: 10 }}>
          <Text style={styles.title}>{title}</Text>
          {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
        </View>

        <ProgressRing percent={progress} size={48} strokeWidth={6} />
      </View>
    </FocusRing>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: "#1c1c1c",
    padding: 12,
    borderRadius: 10,
    marginBottom: 10,
  },
  row: { flexDirection: "row", alignItems: "center" },
  title: { color: "#fff", fontSize: 16, fontWeight: "600" },
  subtitle: { color: "#aaa", marginTop: 4 },
  thumb: { width: 96, height: 56, borderRadius: 6, backgroundColor: "#000" },
  thumbPlaceholder: { width: 96, height: 56, borderRadius: 6, backgroundColor: "#0f0f0f" },
});
