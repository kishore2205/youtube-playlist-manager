import { Link, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import {
  Alert,
  FlatList,
  Image,
  StyleSheet,
  Text,
  TextInput,
  View
} from "react-native";
import { FocusRing } from "../../components";
import { Colors } from "../../constants/theme";
import { searchYouTube } from "../../services/youtube.service";
import { usePlaylistStore, Video } from "../../store/playlistStore";

type YouTubeItem = {
  id: { videoId: string };
  snippet: { title: string; thumbnails: { medium: { url: string } } };
};

export default function SearchScreen() {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<YouTubeItem[]>([]);
  const [loading, setLoading] = useState(false);

  const params = useLocalSearchParams<{ playlistId?: string }>();
  const routePlaylistId = params?.playlistId;
  const addVideo = usePlaylistStore((state) => state.addVideo);
  const playlists = usePlaylistStore((s) => s.playlists);

  const [selectedPlaylistId, setSelectedPlaylistId] = useState<string | undefined>(routePlaylistId ?? playlists[0]?.id);

  // derive selected playlist object for UI
  const selectedPlaylist = playlists.find((p) => p.id === selectedPlaylistId);

  // Update default selection if playlists change and no selection
  useEffect(() => {
    if (!selectedPlaylistId && playlists.length > 0) {
      setSelectedPlaylistId(playlists[0].id);
    }
  }, [playlists, selectedPlaylistId]);

  const handleSearch = async () => {
    if (!query) return;
    try {
      setLoading(true);
      const data = await searchYouTube(query);
      setResults(data);
    } catch {
      Alert.alert("Error", "Search failed");
    } finally {
      setLoading(false);
    }
  };

  const handleAdd = (item: YouTubeItem) => {
    const targetPlaylistId = selectedPlaylistId ?? routePlaylistId;

    if (!targetPlaylistId) {
      Alert.alert("Error", "No playlist selected. Create or select a playlist first.");
      return;
    }

    const exists = playlists
      .find((p) => p.id === targetPlaylistId)
      ?.videosList.some((v) => v.id === item.id.videoId);

    if (exists) {
      Alert.alert("Info", "Video already in playlist");
      return;
    }

    const video: Video = {
      id: item.id.videoId,
      title: item.snippet.title,
      url: `https://youtube.com/watch?v=${item.id.videoId}`,
      watched: false,
      notes: [],
      thumbnail: item.snippet.thumbnails?.medium?.url ?? "",
      progress: 0,
    };

    addVideo(targetPlaylistId, video);
    Alert.alert("Success", "Video added to playlist");
  };

  return (
    <View style={styles.container}>
      <TextInput
        placeholder="Search YouTube..."
        placeholderTextColor="#888"
        style={styles.input}
        value={query}
        onChangeText={setQuery}
        onSubmitEditing={handleSearch}
        accessibilityLabel="youtube-search"
        accessibilityHint="Search YouTube for videos to add to your playlists"
        returnKeyType="search"
      />

      {/* Playlist selector */}
      <View style={styles.playlistSelector}>
        <Text style={{ color: Colors.light.text, marginBottom: 6, fontWeight: '600' }}>Playlist</Text>

        {playlists.length === 0 ? (
          <Link href="/playlists/create" style={{ color: Colors.light.tint }}>Create one</Link>
        ) : (
          <FlatList
            horizontal
            data={playlists}
            keyExtractor={(p) => p.id}
            showsHorizontalScrollIndicator={false}
            renderItem={({ item }) => (
              <FocusRing
                accessible
                accessibilityRole="button"
                accessibilityLabel={`select-playlist-${item.title}`}
                accessibilityHint={`Select ${item.title} as the target playlist`}
                onPress={() => {
                  setSelectedPlaylistId(item.id);
                  Alert.alert("Selected playlist", item.title);
                }}
                style={[
                  styles.playlistChip,
                  selectedPlaylistId === item.id && styles.playlistChipSelected,
                ]}
              >
                <Text style={{ color: selectedPlaylistId === item.id ? Colors.light.background : Colors.light.text }}>{item.title}</Text>
              </FocusRing>
            )}
          />
        )}

        {selectedPlaylist ? (
          <Text style={{ color: Colors.light.muted, marginTop: 8 }}>Selected: {selectedPlaylist.title}</Text>
        ) : null}
      </View>

      {loading ? (
        <Text style={{ color: Colors.light.muted, textAlign: "center", marginTop: 20 }}>
          Searching...
        </Text>
      ) : (
        <FlatList
          data={results}
          keyExtractor={(item) => item.id.videoId}
          renderItem={({ item }) => (
            <View style={styles.card}>
              <Image
                source={{ uri: item.snippet.thumbnails.medium.url }}
                style={styles.thumb}
              />
              <View style={{ flex: 1 }}>
                <Text numberOfLines={2} style={styles.title}>{item.snippet.title}</Text>
                <FocusRing
                  accessible
                  accessibilityRole="button"
                  accessibilityLabel={`add-video-${item.id.videoId}`}
                  accessibilityHint={`Add ${item.snippet.title} to the selected playlist`}
                  style={styles.addBtn}
                  onPress={() => handleAdd(item)}
                >
                  <Text style={styles.addText}>Add</Text>
                </FocusRing>
              </View>
            </View>
          )}
        />
      )} 
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.light.background, padding: 16 },
  input: {
    backgroundColor: Colors.light.card,
    color: Colors.light.text,
    padding: 12,
    borderRadius: 12,
    marginBottom: 12,
  },
  card: {
    flexDirection: "row",
    marginBottom: 12,
    backgroundColor: Colors.light.card,
    padding: 10,
    borderRadius: 12,
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 2,
  },
  thumb: { width: 120, height: 70, borderRadius: 8, marginRight: 12 },
  title: { color: Colors.light.text, fontSize: 14, fontWeight: "600", marginBottom: 6 },
  addBtn: {
    marginTop: 6,
    backgroundColor: Colors.light.tint,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 8,
    alignSelf: "flex-start",
  },
  addText: { color: Colors.light.background, textAlign: "center", fontWeight: "600" },
  playlistSelector: { marginBottom: 12 },
  playlistChip: {
    paddingVertical: 8,
    paddingHorizontal: 12,
    backgroundColor: Colors.light.card,
    marginRight: 8,
    borderRadius: 999,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
    elevation: 1,
  },
  playlistChipSelected: { backgroundColor: Colors.light.tint },
});
