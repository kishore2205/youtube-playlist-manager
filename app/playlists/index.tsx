import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useMemo, useState } from "react";
import {
  FlatList,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { FocusRing } from "../../components";
import { Colors } from "../../constants/theme";
import API, { API_URL } from "../../services/api";
import { usePlaylistStore } from "../../store/playlistStore";
import { showAlert } from "../../utils/alerts";

type Playlist = {
  id: string | number;
  title: string;
  description?: string;
  owner?: string;
  tags?: string[];
  thumbnail?: string;
  videos: number;
};

export default function Playlists() {
  const router = useRouter();

  const storedPlaylists = usePlaylistStore((s) => s.playlists);

  const [playlists, setPlaylists] = useState<Playlist[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [errorDetails, setErrorDetails] = useState<string | null>(null);

  /* ---------- SEARCH & FILTER ---------- */
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedTag, setSelectedTag] = useState<string | null>(null);

  const tags = useMemo(() => {
    const s = new Set<string>();
    playlists.forEach((p) => (p.tags ?? []).forEach((t) => s.add(t)));
    return Array.from(s);
  }, [playlists]);

  const filteredPlaylists = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return playlists.filter((p) => {
      if (selectedTag && !(p.tags ?? []).includes(selectedTag)) return false;
      if (!q) return true;
      return (
        p.title.toLowerCase().includes(q) ||
        (p.tags ?? []).some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [playlists, searchQuery, selectedTag]);

  /* ---------- FETCH PLAYLISTS ---------- */
  const fetchPlaylists = useCallback(async () => {
    setLoading(true);
    setError(null);
    setErrorDetails(null);

    // prepare local-only metadata so we can fall back if the network fails
    const localOnly: Playlist[] = storedPlaylists
      .filter((p) => !p.remoteId)
      .map((p) => ({
        id: p.id,
        title: p.title,
        description: p.description,
        owner: undefined,
        tags: p.tags ?? [],
        thumbnail: p.thumbnail ?? "",
        videos: Array.isArray(p.videosList) ? p.videosList.length : 0,
      }));

    try {
      const res = await API.get("/api/playlists");

      // map server metadata into a consistent shape (videos: number)
      const serverMeta: Playlist[] = (res.data || []).map((p: any) => ({
        id: p.id,
        title: p.title,
        description: p.description,
        owner: p.owner ?? undefined,
        tags: p.tags ?? [],
        thumbnail: p.thumbnail ?? "",
        videos: Array.isArray(p.videosList) ? p.videosList.length : typeof p.videos === 'number' ? p.videos : 0,
      }));

      // avoid duplicate ids (server wins if same id)
      const serverIds = new Set(serverMeta.map((s: Playlist) => String(s.id)));
      const merged = [...localOnly.filter((l: Playlist) => !serverIds.has(String(l.id))), ...serverMeta];

      setPlaylists(merged);
    } catch (err: any) {
      console.error("fetchPlaylists error:", err, err?.response?.data);

      // Network / connection errors (no response object)
      if (!err?.response) {
        const netMsg = `Network error: could not reach server at ${API_URL}`;
        setError(netMsg);
        setErrorDetails(err?.message ?? String(err));
        showAlert("Network error", `${netMsg}\n\nTap 'Ping server' to troubleshoot.`);
        // fallback to local-only items so user still sees their playlists
        setPlaylists(localOnly);
        setLoading(false);
        return;
      }

      // ✅ SILENT 401 (not logged in / expired token)
      if (err?.response?.status === 401) {
        setPlaylists([]);
        setError(null);
        return;
      }

      // Handle validation errors
      const respData = err?.response?.data;
      if (err?.response?.status === 422 && respData) {
        let friendly: string | null = null;

        if (Array.isArray(respData?.detail)) {
          friendly = respData.detail
            .map((d: any) => d?.msg ?? d?.message ?? String(d))
            .join("\n");
        }

        friendly =
          friendly ??
          respData?.detail ??
          respData?.message ??
          "Validation error";

        setError(friendly);
        setErrorDetails(JSON.stringify(respData, null, 2));
        showAlert("Error", friendly);
        return;
      }

      const msg =
        respData?.message ?? err?.message ?? "Failed to fetch playlists";
      setError(msg);
      setErrorDetails(JSON.stringify(respData ?? err?.response, null, 2));
      showAlert("Error", msg);
    } finally {
      setLoading(false);
    }
  }, [storedPlaylists]);

  useFocusEffect(
    useCallback(() => {
      fetchPlaylists();
    }, [fetchPlaylists])
  );

  /* ---------- PING SERVER ---------- */
  const [pingLoading, setPingLoading] = useState(false);
  const [serverStatus, setServerStatus] = useState<string | null>(null);

  const pingServer = useCallback(async () => {
    setPingLoading(true);
    setServerStatus(null);
    const start = Date.now();
    try {
      const res = await API.get("/api/playlists");
      const ms = Date.now() - start;
      setServerStatus(
        `OK — ${Array.isArray(res.data) ? res.data.length : "n/a"} playlists (${ms}ms)`
      );
    } catch (err: any) {
      const msg = err?.message ?? "No response";
      setServerStatus(`Error: ${msg}`);
    } finally {
      setPingLoading(false);
    }
  }, []);

  console.log("API URL:", API_URL);

  /* ---------- UI ---------- */
  return (
    <View style={styles.container}>
      <Text style={styles.header}>My Playlists</Text>

      <View style={{ marginBottom: 12 }}>
        <TextInput
          placeholder="Search playlists or tags"
          placeholderTextColor={Colors.light.muted}
          value={searchQuery}
          onChangeText={setSearchQuery}
          style={styles.searchInput}
        />

        {tags.length > 0 && (
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <FocusRing
              style={[styles.chip, !selectedTag && styles.chipActive]}
              onPress={() => setSelectedTag(null)}
            >
              <Text
                style={[
                  styles.chipText,
                  !selectedTag && styles.chipTextActive,
                ]}
              >
                All
              </Text>
            </FocusRing>

            {tags.map((t) => (
              <FocusRing
                key={t}
                style={[
                  styles.chip,
                  selectedTag === t && styles.chipActive,
                ]}
                onPress={() =>
                  setSelectedTag(selectedTag === t ? null : t)
                }
              >
                <Text
                  style={[
                    styles.chipText,
                    selectedTag === t && styles.chipTextActive,
                  ]}
                >
                  #{t}
                </Text>
              </FocusRing>
            ))}
          </ScrollView>
        )}

        <View style={styles.apiRow}>
          <Text style={styles.apiText}>API: {API_URL}</Text>
          <FocusRing style={styles.smallButton} onPress={pingServer}>
            <Text style={styles.smallButtonText}>
              {pingLoading ? "Pinging…" : "Ping server"}
            </Text>
          </FocusRing>
        </View>

        {serverStatus && (
          <Text style={styles.serverStatus}>{serverStatus}</Text>
        )}
      </View>

      {loading ? (
        <Text style={styles.empty}>Loading…</Text>
      ) : (
        <FlatList
          data={filteredPlaylists}
          keyExtractor={(item) => item.id.toString()}
          ListEmptyComponent={
            error ? (
              <View style={{ alignItems: "center", marginTop: 24 }}>
                <Text style={styles.empty}>{error}</Text>
                <FocusRing
                  style={styles.smallButton}
                  onPress={fetchPlaylists}
                >
                  <Text style={styles.smallButtonText}>Retry</Text>
                </FocusRing>

                {errorDetails && (
                  <FocusRing
                    style={[styles.smallButton, { backgroundColor: "#666" }]}
                    onPress={() =>
                      showAlert("Details", errorDetails)
                    }
                  >
                    <Text style={styles.smallButtonText}>Details</Text>
                  </FocusRing>
                )}
              </View>
            ) : searchQuery || selectedTag ? (
              <Text style={styles.empty}>
                No playlists match your search.
              </Text>
            ) : (
              <Text style={styles.empty}>No playlists yet.</Text>
            )
          }
          renderItem={({ item }) => (
            <FocusRing
              style={styles.card}
              onPress={() => router.push(`/playlists/${item.id}`)}
            >
              <Text style={styles.title}>{item.title}</Text>
              <Text style={styles.subtitle}>
                {Array.isArray((item as any).videos) ? (item as any).videos.length : Number(item.videos ?? 0)} videos
              </Text>

              <View style={{ marginTop: 12, flexDirection: 'row' }}>
                <FocusRing
                  style={[styles.smallButton, { marginRight: 8 }]}
                  onPress={() => router.push(`/playlists/${item.id}`)}
                >
                  <Text style={styles.smallButtonText}>Open</Text>
                </FocusRing>

                <FocusRing
                  style={[styles.smallButton, { backgroundColor: '#d33' }]}
                  onPress={() => {
                    // delete local or remote playlist
                    showAlert(
                      'Delete?',
                      `Delete playlist "${item.title}"? This cannot be undone.`,
                      [
                        {
                          text: 'Cancel',
                          style: 'cancel',
                        },
                        {
                          text: 'Delete',
                          style: 'destructive',
                          onPress: async () => {
                            try {
                              // If remote id exists, try remote delete first
                              if (typeof item.id !== 'string' && typeof item.id !== 'number') return;

                              // Attempt remote delete
                              await API.delete(`/api/playlists/${item.id}`);
                            } catch (err) {
                              console.warn('remote delete failed, falling back to local remove', err);
                            } finally {
                              // ensure local removal
                              // import the store method lazily to avoid circular imports in test env
                              const remove = usePlaylistStore.getState().removePlaylist;
                              remove(String(item.id));
                              showAlert('Deleted', `Playlist "${item.title}" removed.`);
                              fetchPlaylists();
                            }
                          },
                        },
                      ]
                    );
                  }}
                >
                  <Text style={[styles.smallButtonText, { color: '#fff' }]}>Delete</Text>
                </FocusRing>
              </View>
            </FocusRing>
          )}
        />
      )}

      {/* FAB */}
      <FocusRing
        style={styles.fab}
        onPress={() => {
          router.push("/playlists/create");
        }}

      >
        <Text style={styles.fabText}>＋</Text>
      </FocusRing>
    </View>
  );
}

/* ---------- STYLES ---------- */

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#0f0f0f",
    padding: 16,
  },
  header: {
    color: "#fff",
    fontSize: 22,
    marginBottom: 10,
  },
  empty: {
    color: "#888",
    marginTop: 20,
    textAlign: "center",
  },
  card: {
    backgroundColor: "#1c1c1c",
    padding: 16,
    borderRadius: 10,
    marginBottom: 10,
  },
  title: {
    color: "#fff",
    fontSize: 16,
  },
  subtitle: {
    color: "#aaa",
    marginTop: 4,
  },
  fab: {
    position: "absolute",
    right: 20,
    bottom: 20,
    backgroundColor: "#ff0000",
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: "center",
    justifyContent: "center",
  },
  fabText: {
    color: "#fff",
    fontSize: 28,
  },
  smallButton: {
    backgroundColor: Colors.light.tint,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 8,
    marginRight: 8,
    marginTop: 8,
  },
  smallButtonText: {
    color: Colors.light.background,
    fontWeight: "600",
  },
  searchInput: {
    backgroundColor: Colors.light.card,
    color: Colors.light.text,
    padding: 10,
    borderRadius: 8,
  },
  chip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: Colors.light.card,
    marginRight: 8,
    marginTop: 8,
  },
  chipActive: {
    backgroundColor: Colors.light.tint,
  },
  chipText: {
    color: Colors.light.text,
  },
  chipTextActive: {
    color: Colors.light.background,
  },
  apiRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 12,
  },
  apiText: {
    color: Colors.light.muted,
  },
  serverStatus: {
    color: Colors.light.muted,
    marginTop: 8,
  },
});
