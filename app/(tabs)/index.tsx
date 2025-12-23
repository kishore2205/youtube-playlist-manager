import { useRouter } from "expo-router";
import React, { useEffect, useMemo, useState } from "react";
import { FlatList, StyleSheet, Text, View } from "react-native";
import { FocusRing, PlaylistCard, XPBar } from "../../components";
import API from "../../services/api";
import { useAuthStore } from "../../store/authStore";
import { usePlaylistStore } from "../../store/playlistStore";



export default function Dashboard() {
  const router = useRouter();
  const allPlaylists = usePlaylistStore((s) => s.playlists);
  const streak = useAuthStore((s: any) => s.streak ?? 0);

  // XP and continue videos should only be computed from playlists that actually have videos
  const playlistsWithVideos = useMemo(() => allPlaylists.filter(p => Array.isArray((p as any).videosList) && (p as any).videosList.length > 0), [allPlaylists]);

  const xp = useMemo(() => {
    return playlistsWithVideos.reduce((acc, p) => acc + p.videosList.filter((v) => v.watched).length * 10, 0);
  }, [playlistsWithVideos]);

  const nextLevelXp = 500;

  const continueVideos = useMemo(() => {
    const items: { id: string; title: string; playlistId: string; progress: number; thumbnail?: string }[] = [];
    for (const p of playlistsWithVideos) {
      for (const v of p.videosList) {
        if (!v.watched) {
          items.push({ id: v.id, title: v.title, playlistId: p.id, progress: v.progress ?? 0, thumbnail: v.thumbnail ?? "" });
        }
        if (items.length >= 6) break;
      }
      if (items.length >= 6) break;
    }
    return items;
  }, [playlistsWithVideos]);

  // Recommended should be fetched from server metadata and include local playlists so they are visible on Home
  const [recommended, setRecommended] = useState<{ id: string | number; title: string; subtitle: string; progress: number }[]>([]);

  useEffect(() => {
    let mounted = true;
    const fetchRecommended = async () => {
      // compute local metadata first so it's available even if server fails
      const localMeta = allPlaylists.map((p: any) => {
        const total = Array.isArray(p.videosList) ? p.videosList.length : (typeof p.videos === 'number' ? p.videos : 0);
        const watched = Array.isArray(p.videosList) ? p.videosList.filter((v: any) => v.watched).length : 0;
        const progress = total === 0 ? 0 : Math.round((watched / total) * 100);
        return { id: p.id, title: p.title, subtitle: `${total} videos`, progress };
      });

      try {
        const res = await API.get('/api/playlists');
        if (!mounted) return;
        const serverMeta = (res.data || []).map((p: any) => {
          const total = Array.isArray(p.videosList) ? p.videosList.length : (typeof p.videos === 'number' ? p.videos : 0);
          const watched = Array.isArray(p.videosList) ? p.videosList.filter((v: any) => v.watched).length : 0;
          const progress = total === 0 ? 0 : Math.round((watched / total) * 100);
          return { id: p.id, title: p.title, subtitle: `${total} videos`, progress };
        });

        // Merge local first, then server items that are not duplicates by id
        const merged = [
          ...localMeta,
          ...serverMeta.filter((s: any) => !localMeta.some((l: any) => String(l.id) === String(s.id))),
        ];

        setRecommended(merged);
      } catch (err) {
        console.error('fetch recommended error', err);
        // fallback to local if server unavailable
        if (mounted) setRecommended(localMeta);
      }
    };

    fetchRecommended();
    return () => { mounted = false; };
  }, [allPlaylists]);

  // Use a single FlatList as the main vertical container to avoid nesting VirtualizedLists
  return (
    <FlatList
      style={styles.container}
      contentContainerStyle={{ padding: 16 }}
      data={recommended}
      keyExtractor={(item) => String(item.id)}
      ListHeaderComponent={() => (
        <>
          <Text style={styles.header}>Good morning 👋</Text>

          <View style={{ marginBottom: 12 }}>
            <XPBar xp={xp} nextLevelXp={nextLevelXp} />
            <Text style={{ color: "#aaa" }}>🔥 Streak: {streak} day{streak === 1 ? "" : "s"}</Text>
          </View>

          <Text style={styles.sectionTitle}>Continue Watching</Text>

          {continueVideos.length === 0 ? (
            <Text style={{ color: "#888", marginBottom: 12 }}>Nothing to continue — start a playlist!</Text>
          ) : (
            <FlatList
              horizontal
              data={continueVideos}
              keyExtractor={(item) => item.id}
              showsHorizontalScrollIndicator={false}
              renderItem={({ item }) => (
                <View style={{ width: 260, marginRight: 10 }}>
                  <PlaylistCard
                    title={item.title}
                    subtitle="Continue"
                    progress={item.progress}
                    thumbnail={item.thumbnail}
                    onPress={() => router.push({ pathname: "/playlists/video", params: { playlistId: item.playlistId, videoId: item.id } })}
                  />
                </View>
              )}
              style={{ marginBottom: 16 }}
            />
          )}

          <Text style={styles.sectionTitle}>Recommended for you</Text>
        </>
      )}
      renderItem={({ item }) => (
        <PlaylistCard
          title={item.title}
          subtitle={item.subtitle}
          progress={item.progress}
          onPress={() => router.push(`/playlists/${item.id}`)}
        />
      )}
      ListFooterComponent={() => (
        <FocusRing onPress={() => router.push("/playlists/create")} style={{ marginTop: 20 }}>
          <Text style={{ color: "#ff0000" }}>+ Create Playlist</Text>
        </FocusRing>
      )}
    />
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#0f0f0f" },
  header: { color: "#fff", fontSize: 22, marginBottom: 10, fontWeight: "600" },
  sectionTitle: { color: "#fff", marginBottom: 8, marginTop: 6, fontWeight: "600" },
});
