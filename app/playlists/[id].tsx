import { useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import {
    FlatList,
    Image,
    StyleSheet,
    Text,
    TextInput,
    View,
} from "react-native";
import { FocusRing } from "../../components";
import { Colors } from "../../constants/theme";
import { getVideoDetails } from "../../services/youtube.service";
import { usePlaylistStore, Video } from "../../store/playlistStore";
import { showAlert } from "../../utils/alerts";

export default function PlaylistDetails() {
    const { id } = useLocalSearchParams<{ id: string }>();
    const playlists = usePlaylistStore((state) => state.playlists);
    const router = useRouter();

    const addVideo = usePlaylistStore((state) => state.addVideo);
    const markAllWatched = usePlaylistStore((s) => s.markAllWatched);
    const markAllUnwatched = usePlaylistStore((s) => s.markAllUnwatched);

    const playlist = playlists.find((p) => String(p.id) === String(id));
    // normalize videos list for backward compatibility if shape differs
    // ensure we only use `videos` when it is an array (some playlist shapes store `videos` as a number)
    const videosList: Video[] = Array.isArray(playlist?.videosList)
      ? (playlist!.videosList as Video[])
      : Array.isArray((playlist as any)?.videos)
      ? (playlist as any).videos as Video[]
      : [];
    const [videoUrl, setVideoUrl] = useState<string>("");
    const [addLoading, setAddLoading] = useState(false);
    const [filter, setFilter] = useState<'all' | 'watched' | 'unwatched'>('all');
    const [sort, setSort] = useState<'newest' | 'oldest'>('newest');

    if (!playlist) {
        return <Text style={{ color: "#fff" }}>Playlist not found</Text>;
    }

    const extractYouTubeId = (url: string): string | null => {
        const regex =
            /(?:youtube\.com\/watch\?v=|youtu\.be\/)([^&?/]+)/;
        const match = url.match(regex);
        return match ? match[1] : null;
    };


    const handleAddVideo = async () => {
        const videoId = extractYouTubeId(videoUrl);

        if (!videoId) {
            showAlert("Error", "Invalid YouTube link");
            return;
        }

        setAddLoading(true);

        try {
            const details = await getVideoDetails(videoId);
            const title = details?.snippet?.title ?? `Video ${videoId}`;
            const thumbnail = details?.snippet?.thumbnails?.medium?.url ?? details?.snippet?.thumbnails?.default?.url ?? "";

            const newVideo: Video = {
                id: videoId,
                title,
                url: videoUrl,
                watched: false,
                notes: [],
                thumbnail,
                progress: 0,
            };

            addVideo(playlist.id, newVideo);
            setVideoUrl("");
            showAlert("Added", `${title} added to ${playlist.title}`);
        } catch (err: any) {
            console.error('add video error', err);
            showAlert('Error', 'Could not fetch video details. Added with minimal info.');

            const newVideo: Video = {
                id: videoId,
                title: `Video ${videoId}`,
                url: videoUrl,
                watched: false,
                notes: [],
                thumbnail: "",
                progress: 0,
            };
            addVideo(playlist.id, newVideo);
            setVideoUrl("");
        } finally {
            setAddLoading(false);
        }
    };


    const watchedCount = videosList.filter(v => v.watched).length;
    const progress =
        videosList.length === 0
            ? 0
            : Math.round((watchedCount / videosList.length) * 100);

    const displayedVideos = videosList
      .filter((v) => {
        if (filter === 'watched') return v.watched;
        if (filter === 'unwatched') return !v.watched;
        return true;
      })
      .slice()
      .sort((a, b) => {
        // newest first = last-added first (index based on original videosList)
        if (sort === 'newest') return videosList.indexOf(b) - videosList.indexOf(a);
        return videosList.indexOf(a) - videosList.indexOf(b);
      });


    return (
        <View style={styles.container}>
            <Text style={styles.header}>{playlist.title}</Text>

            <TextInput
                placeholder="Paste YouTube link"
                placeholderTextColor="#888"
                style={styles.input}
                value={videoUrl}
                onChangeText={setVideoUrl}
                accessibilityLabel="video-url"
                accessibilityHint="Paste a YouTube link to add to this playlist"
                keyboardType="url"
                returnKeyType="done"
                onSubmitEditing={handleAddVideo}
            />

            <FocusRing
                accessible
                accessibilityRole="button"
                accessibilityLabel="add-video"
                accessibilityHint="Adds the pasted YouTube link to this playlist"
                style={[styles.button, addLoading && { opacity: 0.6 }]}
                onPress={handleAddVideo}
            >
                <Text style={styles.buttonText}>{addLoading ? 'Adding…' : 'Add Video'}</Text>
            </FocusRing>

            {/* Progress bar */}
            <View style={{ marginTop: 12 }}>
                <View style={styles.progressRow}>
                    <Text style={{ color: Colors.light.text }}>Progress</Text>
                    <Text style={{ color: Colors.light.muted }}>{progress}%</Text>
                </View>
                <View style={styles.progressTrack}>
                    <View style={[styles.progressFill, { width: `${progress}%` }]} />
                </View>
            </View>

            {/* Filters */}
            <View style={{ flexDirection: 'row', marginTop: 12, alignItems: 'center' }}>
                <FocusRing style={[styles.chip, filter === 'all' && styles.chipActive]} onPress={() => setFilter('all')} accessibilityRole="button" accessibilityLabel="filter-all">
                    <Text style={[styles.chipText, filter === 'all' && styles.chipTextActive]}>All</Text>
                </FocusRing>

                <FocusRing style={[styles.chip, filter === 'unwatched' && styles.chipActive]} onPress={() => setFilter('unwatched')} accessibilityRole="button" accessibilityLabel="filter-unwatched">
                    <Text style={[styles.chipText, filter === 'unwatched' && styles.chipTextActive]}>Unwatched</Text>
                </FocusRing>

                <FocusRing style={[styles.chip, filter === 'watched' && styles.chipActive]} onPress={() => setFilter('watched')} accessibilityRole="button" accessibilityLabel="filter-watched">
                    <Text style={[styles.chipText, filter === 'watched' && styles.chipTextActive]}>Watched</Text>
                </FocusRing>

                <View style={{ flex: 1 }} />

                <FocusRing style={styles.smallButton} onPress={() => setSort(sort === 'newest' ? 'oldest' : 'newest')} accessibilityRole="button" accessibilityLabel="toggle-sort">
                    <Text style={styles.smallButtonText}>{sort === 'newest' ? 'Newest' : 'Oldest'}</Text>
                </FocusRing>
            </View>

            {/* Batch actions */}
            <View style={{ flexDirection: 'row', marginTop: 10 }}>
                <FocusRing
                    style={[styles.smallButton, { marginRight: 8 }]}
                    onPress={() => {
                        showAlert('Confirm', 'Mark all videos in this playlist as watched?', [
                            { text: 'Cancel', style: 'cancel' },
                            { text: 'Confirm', onPress: () => markAllWatched(playlist.id) },
                        ]);
                    }}
                    accessibilityRole="button"
                    accessibilityLabel="mark-all-watched"
                >
                    <Text style={styles.smallButtonText}>Mark all watched</Text>
                </FocusRing>

                <FocusRing
                    style={styles.smallButton}
                    onPress={() => {
                        showAlert('Confirm', 'Mark all videos in this playlist as unwatched?', [
                            { text: 'Cancel', style: 'cancel' },
                            { text: 'Confirm', onPress: () => markAllUnwatched(playlist.id) },
                        ]);
                    }}
                    accessibilityRole="button"
                    accessibilityLabel="mark-all-unwatched"
                >
                    <Text style={styles.smallButtonText}>Mark all unwatched</Text>
                </FocusRing>
            </View>


            <FlatList
                data={displayedVideos}
                keyExtractor={(item: Video) => item.id}
                ListEmptyComponent={
                    <View style={{ alignItems: 'center', marginTop: 18 }}>
                        <Text style={{ color: Colors.light.muted }}>No videos match your filters.</Text>
                    </View>
                }
                renderItem={({ item }) => (
                    <FocusRing
                        accessible
                        accessibilityRole="button"
                        accessibilityLabel={`open-video-${item.title}`}
                        accessibilityHint={`Open video ${item.title}`}
                        style={styles.videoCard}
                        onPress={() =>
                            router.push({
                                pathname: "/playlists/video",
                                params: {
                                    playlistId: playlist.id,
                                    videoId: item.id,
                                },
                            })
                        }
                    >
                        {item.thumbnail ? (
                            <Image source={{ uri: item.thumbnail }} style={styles.thumb} />
                        ) : (
                            <View style={styles.thumbPlaceholder} />
                        )}
                        <View style={{ flex: 1 }}>
                            <Text style={styles.videoTitle} numberOfLines={2}>{item.title}</Text>
                            <Text style={styles.videoStatus}>
                                {item.watched ? "✅ Watched" : "⏳ Pending"}
                            </Text>
                        </View>
                    </FocusRing>
                )}


            />
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: Colors.light.background, padding: 16 },
    header: { color: Colors.light.text, fontSize: 22, marginBottom: 10, fontWeight: '700' },
    input: {
        backgroundColor: Colors.light.card,
        color: Colors.light.text,
        padding: 12,
        borderRadius: 12,
        marginBottom: 10,
    },
    button: { backgroundColor: Colors.light.tint, padding: 14, borderRadius: 8 },
    buttonText: { color: Colors.light.background, textAlign: "center", fontWeight: '600' },
    videoCard: {
        backgroundColor: Colors.light.card,
        padding: 12,
        borderRadius: 12,
        marginTop: 10,
        alignItems: 'center',
        flexDirection: 'row',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.06,
        shadowRadius: 6,
        elevation: 2,
    },
    thumb: { width: 110, height: 70, borderRadius: 8, marginRight: 12 },
    videoTitle: { color: Colors.light.text, fontWeight: '600' },
    videoStatus: { color: Colors.light.muted },
    progressRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    progressTrack: { height: 8, backgroundColor: Colors.light.card, borderRadius: 99, overflow: 'hidden', marginTop: 6 },
    progressFill: { height: 8, backgroundColor: Colors.light.tint },
    chip: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 999, backgroundColor: Colors.light.card, marginRight: 8 },
    chipActive: { backgroundColor: Colors.light.tint },
    chipText: { color: Colors.light.text },
    chipTextActive: { color: Colors.light.background },
    smallButton: { backgroundColor: Colors.light.tint, paddingVertical: 8, paddingHorizontal: 12, borderRadius: 8 },
    smallButtonText: { color: Colors.light.background, fontWeight: '600' },
    thumbPlaceholder: { width: 110, height: 70, borderRadius: 8, marginRight: 12, backgroundColor: Colors.light.card },
});
